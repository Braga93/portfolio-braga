// Comprime a queda do escolhido gravada no Blender para o site:
// public/queda/escolhido.glb. Desde 2026-12-14 a gravação do site é a da E3,
// em arco e com o ar das costas (tools/queda_e3_ele.py, variante "arco", que
// roda a física de tools/ultima_luz_q3_queda.py, a da v7, e exporta por
// exportar_glb). Tira as chaves de animação que uma reta já
// explica e comprime geometria e animação com Meshopt (o mesmo do enxame).
//
// A gravação: 24 s a 30 quadros, o corpo mole por física (corpos rígidos com
// molas, o ar de baixo e a turbulência), as mãos e as abas do sobretudo
// colidindo com o corpo, a física mínima nos dedos (chaves de forma), na lapela
// e no punho. Nos extras da cena vai o ritmo da gravação, para a cena
// (scenes/queda.js) levar a rolagem ao quadro certo.
//
// Uso: node tools/gerar_escolhido.mjs [entrada.glb] [saida.glb]
// Sem argumentos: a gravação do site. Com entrada e saída: uma gravação de
// teste, para comparar (a v7 bruta está em
// material/queda/ultima-luz/q3/escolhido-bruto.glb).

import { mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, resample, meshopt, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const entrada = process.argv[2] ?? join(raiz, 'material/queda/e3-1-passagem/escolhido-bruto-arco.glb');
const saida = process.argv[3] ? resolve(process.argv[3]) : join(raiz, 'public/queda/escolhido.glb');

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(entrada);

doc.getRoot().getAsset().extras = {
  title: 'O escolhido, a queda',
  modifications:
    'Para o portfólio do Braga: a queda dele por física (A última luz, Q3), com as abas do sobretudo, ' +
    'a lapela, o punho e os dedos, gravada quadro a quadro.',
};

// O exportador do Blender, só com os ossos de deformação, deixa um osso de
// controle do Rigify (spine_fk.002, que leva o peito, os ombros e os braços)
// fora da cena: sem pai e sem estar nela. O three.js não alcança o que está
// fora da cena, então esses ossos não andavam e iam para a origem (o corpo
// virava um borrão gigante). As trilhas e a posição dele já estão no espaço do
// rig: basta pendurá-lo de volta no rig.
const raizDaCena = doc.getRoot().getDefaultScene();
const naCena = new Set();
raizDaCena.traverse((n) => naCena.add(n));
const temPai = new Set(doc.getRoot().listNodes().flatMap((n) => n.listChildren()));
const rig = doc.getRoot().listNodes().find((n) => n.listChildren().some((c) => c.getSkin()));
const soltos = doc.getRoot().listNodes().filter((n) => !naCena.has(n) && !temPai.has(n));
soltos.forEach((n) => rig.addChild(n));
if (soltos.length) console.log('pendurados de volta no rig:', soltos.map((n) => n.getName()).join(', '));

const fps = 30;
const animacao = doc.getRoot().listAnimations()[0];
const fim = Math.max(...animacao.listSamplers().map((s) => s.getInput().getMax([])[0]));
doc.getRoot().getDefaultScene().setExtras({ escolhido: { fps, segundos: Number(fim.toFixed(3)) } });

await doc.transform(weld(), dedup(), resample({ tolerance: 1e-4 }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));

mkdirSync(dirname(saida), { recursive: true });
await io.write(saida, doc);
const root = doc.getRoot();
const alvos = root.listMeshes().reduce((n, m) => n + Math.max(0, ...m.listPrimitives().map((p) => p.listTargets().length)), 0);
const canais = root.listAnimations().map((a) => `${a.getName()} (${a.listChannels().length} canais)`);
console.log(
  'ok',
  saida,
  `${(statSync(saida).size / 1024).toFixed(0)} KB`,
  'malhas',
  root.listMeshes().length,
  'ossos',
  root.listSkins()[0]?.listJoints().length,
  'alvos de forma',
  alvos,
  'animações',
  canais.join(', '),
  `${fim.toFixed(2)} s`,
);
