import { defineConfig } from 'astro/config';
import { integracaoDecodificadores } from './tools/copiar-decodificadores.mjs';

export default defineConfig({
  // Copia os decodificadores do three.js (Draco e Basis) para public/.
  integrations: [integracaoDecodificadores()],
  vite: {
    // O render usa import dinâmico dentro do worker, o que exige módulos ES.
    worker: { format: 'es' },
    build: { target: 'es2022' },
  },
});
