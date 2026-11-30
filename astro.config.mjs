import { defineConfig } from 'astro/config';
import { integracaoDecodificadores } from './tools/copiar-decodificadores.mjs';

// No GitHub Pages o site fica numa subpasta (BASE_SITE=/repo_vazio, definida
// em .github/workflows/pages.yml). No computador fica na raiz, como sempre.
const BASE = process.env.BASE_SITE || '/';

export default defineConfig({
  site: process.env.ENDERECO_SITE || undefined,
  base: BASE,
  // Copia os decodificadores do three.js (Draco e Basis) para public/.
  integrations: [integracaoDecodificadores()],
  vite: {
    // O render usa import dinâmico dentro do worker, o que exige módulos ES.
    worker: { format: 'es' },
    build: { target: 'es2022' },
  },
});
