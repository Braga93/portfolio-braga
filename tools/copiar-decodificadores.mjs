// Copia os decodificadores que vêm com o three.js para public/decodificadores/,
// de onde o worker de render os baixa: Basis (texturas KTX2). O decodificador do
// Meshopt é um módulo e entra no código, sem arquivo à parte. (O de Draco saiu em
// 2026-12-15: nenhum modelo do site usa.)
//
// Roda sozinho no começo de "astro dev" e "astro build" (astro.config.mjs).
// A pasta de destino fica fora do git: sai sempre da versão do three.js
// instalada.

import { cpSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const libs = join(raiz, 'node_modules', 'three', 'examples', 'jsm', 'libs');
const destino = join(raiz, 'public', 'decodificadores');

const ARQUIVOS = {
  basis: ['basis_transcoder.wasm', 'basis_transcoder.js'],
};

export function copiarDecodificadores() {
  for (const [pasta, nomes] of Object.entries(ARQUIVOS)) {
    mkdirSync(join(destino, pasta), { recursive: true });
    for (const nome of nomes) cpSync(join(libs, pasta, nome), join(destino, pasta, nome));
  }
}

// Para o Astro: copia ao configurar o projeto, no dev e no build.
export function integracaoDecodificadores() {
  return {
    name: 'decodificadores-three',
    hooks: {
      'astro:config:setup': () => copiarDecodificadores(),
    },
  };
}
