// Comprime a massa de clones gravada do Blender (tools/queda_massa_exportar.py)
// para o site: public/queda/massa.glb, com os clipes 'laco' e 'historia'.
// No modelo de tools/gerar_enxame.mjs, com três mudanças que fazem o arquivo
// caber no limite de download da queda (medidas em 2026-12-04):
// - todos os corpos usam a malha e as matrizes inversas do primeiro. O Blender
//   grava os vértices de cada cópia no lugar em que ela está no quadro 0, e as
//   matrizes inversas desfazem isso; o produto é o mesmo em todas, então uma
//   malha serve a todos;
// - canal que não muda sai da animação e vira o valor do próprio nó (dedos em
//   meia garra, ossos que o clipe não mexe). Cada corpo está num clipe só, então
//   o valor parado vale sempre;
// - sem resample: sobre uma chave por quadro ele tira pouco e cria um acessor de
//   tempo por canal, o que deixa o arquivo maior.
//
// O clone é o "Low Poly Male Character" de alicewithalex (CC BY 4.0, crédito
// na página de créditos); o crédito e as modificações vão em asset.extras.
//
// Uso: node tools/gerar_massa.mjs [entrada.glb]

import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, meshopt, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const entrada = process.argv[2] ?? join(raiz, 'material/queda/massa/massa-bruta.glb');
const saida = join(raiz, 'public/queda/massa.glb');

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(entrada);
const base = doc.getRoot();

base.getAsset().extras = {
  author: 'alicewithalex (https://sketchfab.com/alicewithalex)',
  license: 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)',
  source: 'https://sketchfab.com/3d-models/low-poly-male-character-free-download-634469944b1f4778940da77b72deb439',
  title: 'Low Poly Male Character [Free Download]',
  modifications:
    'Para o portfólio do Braga: rig refeito em metros; as partes do corpo juntas numa malha de um material só; ' +
    'a massa de clones da queda (19 corpos) animada em dois clipes.',
};

// Para a cena (src/render/scenes/queda.js): a taxa, os quadros de cada clipe e
// os marcos que ligam a história ao progresso da seção, como o Blender gravou.
const numeros = JSON.parse(readFileSync(entrada.replace(/\.glb$/, '.json'), 'utf8'));
base.getDefaultScene().setExtras({ massa: numeros });

// 1. A mesma malha e as mesmas matrizes inversas para todos os corpos.
const centro = base.getDefaultScene().listChildren().find((no) => no.getName() === 'massa');
const comMalha = centro.listChildren().flatMap((corpo) => corpo.listChildren().filter((no) => no.getMesh()));
const [primeiro, ...outros] = comMalha;
for (const no of outros) {
  no.setMesh(primeiro.getMesh());
  no.getSkin().setInverseBindMatrices(primeiro.getSkin().getInverseBindMatrices());
}

// 2. Canais parados (duas chaves iguais) viram o valor do nó.
let parados = 0;
for (const animacao of base.listAnimations()) {
  for (const canal of animacao.listChannels()) {
    const amostrador = canal.getSampler();
    if (amostrador.getInput().getCount() !== 2) continue;
    const a = amostrador.getOutput().getElement(0, []);
    const b = amostrador.getOutput().getElement(1, []);
    if (a.some((valor, i) => Math.abs(valor - b[i]) > 1e-6)) continue;
    const no = canal.getTargetNode();
    const caminho = canal.getTargetPath();
    if (caminho === 'translation') no.setTranslation(a);
    else if (caminho === 'rotation') no.setRotation(a);
    else if (caminho === 'scale') no.setScale(a);
    else continue;
    canal.dispose();
    parados += 1;
  }
  for (const amostrador of animacao.listSamplers()) {
    if (!amostrador.listParents().some((pai) => pai.propertyType === 'AnimationChannel')) amostrador.dispose();
  }
}

await doc.transform(weld(), dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizationVolume: 'scene' }));

// 3. Matrizes inversas de conteúdo igual num acessor só (o dedup não as compara).
const porConteudo = new Map();
for (const pele of base.listSkins()) {
  const matrizes = pele.getInverseBindMatrices();
  const dados = matrizes.getArray();
  const chave = Buffer.from(dados.buffer, dados.byteOffset, dados.byteLength).toString('base64');
  if (porConteudo.has(chave)) pele.setInverseBindMatrices(porConteudo.get(chave));
  else porConteudo.set(chave, matrizes);
}
await doc.transform(prune());

mkdirSync(dirname(saida), { recursive: true });
await io.write(saida, doc);
const animacoes = base.listAnimations().map((a) => `${a.getName()} (${a.listChannels().length} canais)`);
console.log(
  'ok',
  saida,
  `${(statSync(saida).size / 1024).toFixed(0)} KB;`,
  comMalha.length,
  'corpos;',
  base.listMeshes().length,
  'malha(s);',
  porConteudo.size,
  'jogo(s) de matrizes; canais parados tirados:',
  parados,
  '; animações:',
  animacoes.join(', '),
);
