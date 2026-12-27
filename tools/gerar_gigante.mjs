// Comprime o gigante da entrada das pílulas para o site: public/pilulas/gigante.glb
// (docs/portfolio/pilulas/Roteiro da entrada.md, E5). A entrada vem de tools/gigante_exportar.py,
// que tira do Blender a entrada aprovada na E4 num glTF cru (material/pilulas/modelo/gigante-cru.glb).
// Como o escolhido da queda (tools/gerar_escolhido.mjs): tira as chaves que uma reta já explica e
// comprime geometria e animação com Meshopt.
//
// Uso: node tools/gerar_gigante.mjs [entrada.glb] [saida.glb]
// Imprime o que foi: as malhas (pontos, triângulos, alvos de forma), a animação e o peso do arquivo.

import { mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, resample, meshopt, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const [entradaArg, saidaArg] = process.argv.slice(2);
const entrada = entradaArg ? resolve(entradaArg) : join(raiz, 'material/pilulas/modelo/gigante-cru.glb');
const saida = saidaArg ? resolve(saidaArg) : join(raiz, 'public/pilulas/gigante.glb');

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const doc = await io.read(entrada);
const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;
console.log(`entrada: ${entrada} (${kb(statSync(entrada).size)})`);
for (const malha of doc.getRoot().listMeshes()) {
  const prims = malha.listPrimitives();
  const pontos = prims.reduce((s, p) => s + p.getAttribute('POSITION').getCount(), 0);
  const tris = prims.reduce((s, p) => s + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0);
  const alvos = prims[0]?.listTargets().length ?? 0;
  console.log(`  malha ${malha.getName()}: ${pontos} pontos, ${tris} triângulos${alvos ? `, ${alvos} alvos de forma` : ''}`);
}
for (const camera of doc.getRoot().listCameras()) {
  console.log(`  câmera ${camera.getName()}: ${((camera.getYFov() * 180) / Math.PI).toFixed(2)}° na vertical, aspecto ${camera.getAspectRatio()?.toFixed(4)}`);
}

// O punho esquerdo é o direito espelhado (tools/gigante_entrada.py o monta assim, e as chaves de forma
// dele são as do direito, espelhadas, só que 0,125 s depois). Vai uma malha só: o nó da esquerda usa a da
// direita com a escala -1 em x, e guarda a trilha própria dos pesos (o atraso). Antes, confere que é isso
// mesmo, ponto a ponto, no repouso e em cada alvo de forma.
const nos = Object.fromEntries(doc.getRoot().listNodes().map((n) => [n.getName(), n]));
const [direita, esquerda] = [nos['Punho.R'].getMesh(), nos['Punho.L'].getMesh()];
// (A direita tem pontos a mais, repetidos nas costuras da textura: os pares se acham pelo lugar.)
let desvio = 0;
direita.listPrimitives().forEach((pd, i) => {
  const pe = esquerda.listPrimitives()[i];
  const [da, db] = [pd.getAttribute('POSITION'), pe.getAttribute('POSITION')];
  const chave = (x, y, z) => [x, y, z].map((v) => Math.round(v * 1e6)).join();
  const naDireita = new Map();
  for (let k = 0; k < da.getCount(); k += 1) naDireita.set(chave(...da.getElement(k, [])), k);
  const pares = [[da, db], ...pd.listTargets().map((td, j) => [td.getAttribute('POSITION'), pe.listTargets()[j].getAttribute('POSITION')])];
  for (let k = 0; k < db.getCount(); k += 1) {
    const [x, y, z] = db.getElement(k, []);
    const par = naDireita.get(chave(-x, y, z));
    if (par === undefined) throw new Error('o punho esquerdo tem um ponto que o direito não tem');
    for (const [a, b] of pares) {
      const [va, vb] = [a.getElement(par, []), b.getElement(k, [])];
      desvio = Math.max(desvio, Math.abs(va[0] + vb[0]), Math.abs(va[1] - vb[1]), Math.abs(va[2] - vb[2]));
    }
  }
});
if (desvio > 1e-4) throw new Error(`o punho esquerdo não é o direito espelhado (desvio ${desvio})`);
nos['Punho.L'].setMesh(direita).setScale([-1, 1, 1]);
console.log(`  o punho esquerdo é o direito espelhado (desvio máximo ${desvio.toExponential(1)}): uma malha só`);

// Só o que o site lê: sem as cores por ponto; as coordenadas de textura são da mão (o mapa dos vincos); as sombras assadas
// ("_AO", tools/gigante_assar.py) cabem em um byte por canal; e as normais dos alvos de forma não vão:
// o site as refaz (a compressão as cortava em 1).
const daMao = new Set(direita.listPrimitives());
for (const malha of doc.getRoot().listMeshes()) {
  for (const prim of malha.listPrimitives()) {
    for (const nome of prim.listSemantics()) {
      const serve = nome === 'TEXCOORD_0' ? daMao.has(prim) : !/^(TEXCOORD|COLOR)/.test(nome);
      if (!serve) prim.setAttribute(nome, null);
    }
    for (const alvo of prim.listTargets()) alvo.setAttribute('NORMAL', null);
    const sombra = prim.getAttribute('_AO');
    if (sombra && !sombra.getNormalized()) {
      sombra.setArray(Uint8Array.from(sombra.getArray(), (v) => Math.round(Math.min(Math.max(v, 0), 1) * 255))).setNormalized(true);
    }
  }
}
if (!direita.listPrimitives().every((p) => p.getAttribute('_AO') && p.getAttribute('TEXCOORD_0'))) {
  throw new Error('a mão veio sem as sombras ou sem as coordenadas de textura: exporte de novo (tools/gigante_exportar.py)');
}

await doc.transform(
  weld(),
  dedup(),
  resample({ tolerance: 1e-4 }),
  prune({ keepAttributes: true }),
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
);
for (const malha of doc.getRoot().listMeshes()) {
  for (const prim of malha.listPrimitives()) {
    console.log(`  ${malha.getName()} leva ${prim.listSemantics().join(', ')} (${prim.getAttribute('POSITION').getCount()} pontos)`);
  }
}

for (const animacao of doc.getRoot().listAnimations()) {
  const canais = animacao.listChannels();
  const fim = Math.max(...animacao.listSamplers().map((s) => s.getInput().getMax([])[0]));
  console.log(`  animação ${animacao.getName()}: ${canais.length} trilhas, ${fim.toFixed(3)} s`);
  for (const canal of canais) {
    const chaves = canal.getSampler().getInput().getCount();
    console.log(`    ${canal.getTargetNode()?.getName()}.${canal.getTargetPath()}: ${chaves} chaves`);
  }
}
mkdirSync(dirname(saida), { recursive: true });
await io.write(saida, doc);
console.log(`saída: ${saida} (${kb(statSync(saida).size)})`);
