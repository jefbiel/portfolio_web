/*
 * Portfólio — Gabriel Mendonça
 * Interações e transições (Vite: este arquivo é o ponto de entrada).
 */
import { translations, ui, languages } from './i18n.js';

const body = document.body;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const prefersMotion = () => !reducedMotion.matches;

/* ---------- Ano no rodapé ---------- */
document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Ao abrir/recarregar, a página sempre começa no topo (hero) ---------- */
// Os links do menu deixam "#sobre" etc. no endereço; ao recarregar isso faria a página
// pular para a seção. Limpamos o "#" e voltamos ao topo.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

function restoreScroll() {
    if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ---------- Intro: contador 000 → 100, depois as colunas sobem ---------- */
function startPage() {
    if (body.classList.contains('is-ready')) return;
    body.classList.remove('is-loading');
    body.classList.add('is-ready');
    restoreScroll();
    window.setTimeout(() => body.classList.add('intro-done'), prefersMotion() ? 1600 : 0);
}

function runIntro() {
    const count = document.getElementById('introCount');
    const bar = document.getElementById('introBar');
    const word = document.getElementById('introWord');
    document.getElementById('introYear').textContent = new Date().getFullYear();

    const words = ['Web', 'Mobile', 'IoT', 'IA', '3D', 'Games', 'Gabriel'];
    // Primeira visita da sessão: intro completa. Recarregou? Versão rápida.
    const seen = sessionStorage.getItem('introSeen') === '1';
    sessionStorage.setItem('introSeen', '1');
    const duration = seen ? 700 : 2000;

    let fontsReady = false;
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { fontsReady = true; });

    const start = performance.now();
    let shown = 0;
    let wordIndex = -1;

    const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        // Sem as fontes prontas, o contador segura em 92
        const target = fontsReady ? eased * 100 : Math.min(eased * 100, 92);
        shown += (target - shown) * 0.35;
        if (target === 100 && 100 - shown < 0.5) shown = 100;

        const value = Math.round(shown);
        count.textContent = String(value).padStart(3, '0');
        bar.style.transform = `scaleX(${shown / 100})`;

        const nextWord = Math.min(words.length - 1, Math.floor((shown / 100) * words.length));
        if (nextWord !== wordIndex) {
            wordIndex = nextWord;
            word.textContent = words[wordIndex] === 'IA' && currentLang === 'en' ? 'AI' : words[wordIndex];
            word.classList.remove('is-flash');
            void word.offsetWidth; // reinicia a animação
            word.classList.add('is-flash');
        }

        if (value >= 100) {
            window.setTimeout(startPage, 100);
        } else {
            window.requestAnimationFrame(tick);
        }
    };
    window.requestAnimationFrame(tick);
    window.setTimeout(startPage, 5000); // nunca deixa a página presa no carregamento
}

restoreScroll();
if (prefersMotion()) {
    runIntro();
} else {
    startPage();
}

/* ---------- Foto: mostra um espaço vazio se a imagem não existir ---------- */
const heroPhoto = document.getElementById('heroPhoto');
const heroImg = heroPhoto?.querySelector('img');
if (heroImg) {
    const markEmpty = () => heroPhoto.classList.add('is-empty');
    heroImg.addEventListener('error', markEmpty);
    if (heroImg.complete && heroImg.naturalWidth === 0) markEmpty();
}

/* ---------- Cabeçalho, barra de progresso e frase "scrub" ---------- */
const header = document.getElementById('header');
const progressBar = document.getElementById('progressBar');
let lastY = window.scrollY;
let ticking = false;

/* ---------- Idiomas (PT / EN / ES) ---------- */
// O português vem do próprio HTML: guardamos o original antes de trocar qualquer texto.
const tidy = (s) => s.replace(/\s+/g, ' ').trim();
const i18nText = [...document.querySelectorAll('[data-i18n]')].map((el) => ({ el, key: el.dataset.i18n, pt: tidy(el.textContent) }));
const i18nHtml = [...document.querySelectorAll('[data-i18n-html]')].map((el) => ({ el, key: el.dataset.i18nHtml, pt: el.innerHTML }));
const i18nAttr = [...document.querySelectorAll('[data-i18n-attr]')].flatMap((el) =>
    el.dataset.i18nAttr.split(';').map((pair) => {
        const [attr, key] = pair.split(':').map((s) => s.trim());
        return { el, attr, key, pt: el.getAttribute(attr) };
    }));

const langButtons = [...document.querySelectorAll('.lang__btn')];
let currentLang = 'pt';
const t = (key) => ui[currentLang][key];

function detectLang() {
    const saved = localStorage.getItem('lang');
    if (saved && languages[saved]) return saved;
    const nav = (navigator.language || 'pt').toLowerCase();
    if (nav.startsWith('es')) return 'es';
    if (nav.startsWith('en')) return 'en';
    return 'pt';
}

function applyLang(lang) {
    currentLang = lang;
    const dict = translations[lang] || {};
    const pick = (item) => (lang === 'pt' ? item.pt : dict[item.key] ?? item.pt);

    i18nText.forEach((item) => { item.el.textContent = pick(item); });
    i18nHtml.forEach((item) => { item.el.innerHTML = pick(item); });
    i18nAttr.forEach((item) => { item.el.setAttribute(item.attr, pick(item)); });

    document.documentElement.lang = languages[lang].htmlLang;
    document.title = t('title');
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('description'));
    langButtons.forEach((b) => {
        const active = b.dataset.lang === lang;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
    });
    const toggle = document.getElementById('navToggle');
    toggle?.setAttribute('aria-label', toggle.getAttribute('aria-expanded') === 'true' ? t('menuClose') : t('menuOpen'));

    splitScrub();
    updateScrub();
}

function setLang(lang) {
    if (lang === currentLang) return;
    localStorage.setItem('lang', lang);
    if (!prefersMotion()) {
        applyLang(lang);
        return;
    }
    // Transição: o texto sai, troca o idioma e volta
    body.classList.add('lang-out');
    window.setTimeout(() => {
        applyLang(lang);
        body.classList.remove('lang-out');
    }, 280);
}

langButtons.forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

// Divide a frase do "Sobre" em palavras para acendê-las conforme a rolagem
let scrubEls = [];
function splitScrub() {
    scrubEls = [...document.querySelectorAll('[data-scrub]')].map((el) => {
        const words = el.textContent.trim().split(/\s+/);
        el.textContent = '';
        const spans = words.map((word, i) => {
            const span = document.createElement('span');
            span.className = 'word';
            span.textContent = word;
            el.append(span);
            if (i < words.length - 1) el.append(' ');
            return span;
        });
        return { el, spans };
    });
}

function updateScrub() {
    const vh = window.innerHeight;
    scrubEls.forEach(({ el, spans }) => {
        if (!prefersMotion()) {
            spans.forEach((s) => { s.style.opacity = ''; });
            return;
        }
        const rect = el.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / (rect.height + vh * 0.3)));
        const lit = progress * spans.length;
        spans.forEach((s, i) => {
            const amount = Math.min(1, Math.max(0, lit - i));
            s.style.opacity = String(0.16 + amount * 0.84);
        });
    });
}

function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    header.classList.toggle('is-scrolled', y > 40);
    const menuOpen = header.classList.contains('menu-open');
    if (!menuOpen) header.classList.toggle('is-hidden', y > 240 && y > lastY);
    lastY = y;

    updateScrub();
    ticking = false;
}

window.addEventListener('scroll', () => {
    if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(onScroll);
    }
}, { passive: true });
window.addEventListener('resize', onScroll);
applyLang(detectLang());
onScroll();

/* ---------- Menu mobile ---------- */
const navToggle = document.getElementById('navToggle');
const navList = document.getElementById('navList');

function setMenu(open) {
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? t('menuClose') : t('menuOpen'));
    navList.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    header.classList.remove('is-hidden');
    body.style.overflow = open ? 'hidden' : '';
}

navToggle.addEventListener('click', () => setMenu(navToggle.getAttribute('aria-expanded') !== 'true'));
navList.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navList.classList.contains('is-open')) {
        setMenu(false);
        navToggle.focus();
    }
});

/* ---------- Tema claro/escuro por seção + link ativo ---------- */
const themeMeta = document.querySelector('meta[name="theme-color"]');
const navLinks = [...document.querySelectorAll('.nav__link')];
const sections = [...document.querySelectorAll('main > section')];

const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const dark = entry.target.dataset.theme === 'dark';
        body.classList.toggle('theme-dark', dark);
        themeMeta?.setAttribute('content', dark ? '#111111' : '#F4F2EE');

        const id = entry.target.id;
        navLinks.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`));
    });
}, { rootMargin: '-50% 0px -50% 0px' });

sections.forEach((s) => sectionObserver.observe(s));

/* ---------- Revelação ao rolar ---------- */
const revealEls = [...document.querySelectorAll('[data-reveal], .contact__title')];

// Pequeno atraso em cascata entre irmãos (grades e listas)
revealEls.forEach((el) => {
    const siblings = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
    const index = siblings.indexOf(el);
    if (index > 0) el.style.transitionDelay = `${(index % 4) * 90}ms`;
});

const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
    });
}, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

revealEls.forEach((el) => revealObserver.observe(el));

/* ---------- Projetos: acordeão ---------- */
document.querySelectorAll('.work__head').forEach((head) => {
    head.addEventListener('click', () => {
        const open = head.getAttribute('aria-expanded') === 'true';
        head.setAttribute('aria-expanded', String(!open));
        if (cursorLabel && head.matches(':hover')) cursorLabel.textContent = open ? t('cursorOpen') : t('cursorClose');
    });
});

/* ---------- Projetos: filtros (com View Transitions quando houver) ---------- */
const filters = [...document.querySelectorAll('.filter')];
const works = [...document.querySelectorAll('.work')];

function applyFilter(value) {
    works.forEach((work, i) => {
        const cats = work.dataset.cat.split(' ');
        const show = value === 'all' || cats.includes(value);
        work.classList.toggle('is-hidden', !show);
        work.style.viewTransitionName = `work-${i}`;
    });
}

filters.forEach((btn) => {
    btn.addEventListener('click', () => {
        filters.forEach((b) => {
            const active = b === btn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
        });
        const value = btn.dataset.filter;
        if (document.startViewTransition && prefersMotion()) {
            document.startViewTransition(() => applyFilter(value));
        } else {
            applyFilter(value);
        }
    });
});

/* ---------- Vídeos: carrega o player só ao clicar ---------- */
document.querySelectorAll('.video__frame[data-video]').forEach((btn) => {
    btn.addEventListener('click', () => {
        const frame = document.createElement('div');
        frame.className = 'video__frame';
        const iframe = document.createElement('iframe');
        iframe.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.video}?autoplay=1&rel=0`;
        iframe.title = btn.closest('.video').querySelector('.video__title').textContent;
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
        iframe.allowFullscreen = true;
        frame.append(iframe);
        btn.replaceWith(frame);
        iframe.focus();
    });
});

/* ---------- Cursor e botões magnéticos (só com mouse) ---------- */
const cursor = document.getElementById('cursor');
const cursorLabel = document.getElementById('cursorLabel');

if (finePointer.matches && cursor) {
    let x = -100, y = -100, cx = -100, cy = -100;
    let running = false;

    const loop = () => {
        const ease = prefersMotion() ? 0.2 : 1;
        cx += (x - cx) * ease;
        cy += (y - cy) * ease;
        cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
        if (Math.abs(x - cx) > 0.1 || Math.abs(y - cy) > 0.1) {
            window.requestAnimationFrame(loop);
        } else {
            running = false;
        }
    };

    window.addEventListener('pointermove', (e) => {
        x = e.clientX;
        y = e.clientY;
        cursor.classList.add('is-visible');
        if (!running) {
            running = true;
            window.requestAnimationFrame(loop);
        }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => cursor.classList.remove('is-visible'));

    document.addEventListener('pointerover', (e) => {
        const work = e.target.closest('.work__head');
        const video = e.target.closest('.video__frame[data-video]');
        const link = e.target.closest('a, button');
        cursor.classList.remove('is-link', 'is-label');
        if (work) {
            cursor.classList.add('is-label');
            cursorLabel.textContent = work.getAttribute('aria-expanded') === 'true' ? t('cursorClose') : t('cursorOpen');
        } else if (video) {
            cursor.classList.add('is-label');
            cursorLabel.textContent = t('cursorPlay');
        } else if (link) {
            cursor.classList.add('is-link');
        }
    });

    document.querySelectorAll('[data-magnetic]').forEach((el) => {
        el.addEventListener('pointermove', (e) => {
            if (!prefersMotion()) return;
            const r = el.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2);
            const dy = e.clientY - (r.top + r.height / 2);
            el.style.transform = `translate(${dx * 0.22}px, ${dy * 0.3}px)`;
        });
        el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
}
