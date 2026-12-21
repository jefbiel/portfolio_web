import { defineConfig } from 'vite';

// base './' gera caminhos relativos: o build funciona no GitHub Pages
// (https://jefbiel.github.io/portfolio_web/) e em qualquer outro host.
export default defineConfig({
  base: './',
});
