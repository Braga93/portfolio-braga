import { defineConfig } from 'astro/config';
import { integracaoDecodificadores } from './tools/copiar-decodificadores.mjs';

// No GitHub Pages o site fica numa subpasta (BASE_SITE=/portfolio-braga, definida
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
    // Só no `npm run dev`: estas pastas têm uns 50 mil arquivos que o site não usa, e vigiar todos fazia a
    // primeira página levar 30 s para abrir (sem eles, 6 s).
    server: { watch: { ignored: ['**/material/**', '**/videos_pilulas/**', '**/dist/**', '**/.venv-retrato/**', '**/_to_delete/**', '**/bonecos/**', '**/docs/**'] } },
  },
});
