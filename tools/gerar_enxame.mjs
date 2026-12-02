// Comprime o enxame gravado do Blender (tools/clone_enxame_exportar.py) para
// o site: public/queda/enxame.glb. Junta o que se repete (os 20 clones usam
// a mesma malha), tira as chaves de animação que uma reta já explica e
// comprime geometria e animação com Meshopt (o mesmo do braço do corredor).
//
// O clone é o "Low Poly Male Character" de alicewithalex (CC BY 4.0, crédito
// na página de créditos); o crédito e as modificações vão em asset.extras.
//
// Uso: node tools/gerar_enxame.mjs [entrada.glb]

import { mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, resample, meshopt, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const entrada = process.argv[2] ?? join(raiz, 'material/bonecos/clone-agente/enxame-bruto.glb');
const saida = join(raiz, 'public/queda/enxame.glb');

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(entrada);

doc.getRoot().getAsset().extras = {
  author: 'alicewithalex (https://sketchfab.com/alicewithalex)',
  license: 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)',
  source: 'https://sketchfab.com/3d-models/low-poly-male-character-free-download-634469944b1f4778940da77b72deb439',
  title: 'Low Poly Male Character [Free Download]',
  modifications:
    'Para o portfólio do Braga: roupa preta pintada por região, pele cinza, cabelo preto; rig refeito em metros; ' +
    'animações do clone e a coreografia da massa viva (20 clones) gravadas quadro a quadro.',
};

// Para a cena (scenes/ensaio-queda.js), nos extras da cena: o ritmo da
// gravação e as fugas do escolhido ([quadro de início, de fim, quanto anda em
// x, em metros do Blender]), as mesmas de tools/clone_enxame_exportar.py.
doc.getRoot().getDefaultScene().setExtras({
  enxame: {
    fps: 30,
    quadros: 440,
    fugas: [
      [240, 250, 0.45],
      [290, 298, -0.5],
      [335, 343, 0.2],
    ],
  },
});

await doc.transform(weld(), dedup(), resample({ tolerance: 1e-4 }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));

mkdirSync(dirname(saida), { recursive: true });
await io.write(saida, doc);
const malhas = doc.getRoot().listMeshes().length;
const anims = doc.getRoot().listAnimations().map((a) => `${a.getName()} (${a.listChannels().length} canais)`);
console.log('ok', saida, `${(statSync(saida).size / 1024).toFixed(0)} KB`, 'malhas', malhas, 'animações', anims.join(', '));
