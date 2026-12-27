// O corredor do original, mais leve (docs/portfolio/Desempenho.md): parte do arquivo do site de
// Dominik Fojcik (com a permissão do autor e o crédito no site), guardado como veio em
// material/corredor-original/robot-arm-tile.glb (fora do Git; também está no histórico
// dele), e escreve public/corredor/original/robot-arm-tile.glb:
// - para cada malha, duas listas de triângulos mais curtas, "<malha>_Medio" e
//   "<malha>_Longe", sobre os mesmos vértices. O braço tem 12.777 triângulos e aparece
//   64 vezes, quase todas pequenas e na névoa: os pares de longe usam as listas curtas
//   (render/corredor/original.js, LEVEZA);
// - comprimido com Meshopt. Antes, os números perdem as casas que não se veem (CASAS).
//   Continuam números de 32 bits: o shader do corredor usa as malhas cruas.
// As texturas, os ossos e o clipe ficam como vieram.
//
// Uso: node tools/gerar_corredor_leve.mjs

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { reorder } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const raizDoProjeto = join(dirname(fileURLToPath(import.meta.url)), '..');
const entrada = join(raizDoProjeto, 'material', 'corredor-original', 'robot-arm-tile.glb');
const saida = join(raizDoProjeto, 'public', 'corredor', 'original', 'robot-arm-tile.glb');

// O erro aceito em cada lista, em unidades do pedaço (o passo entre os pares é 0,56).
const LISTAS = [
  { nome: 'Medio', erro: 0.002 },
  { nome: 'Longe', erro: 0.006 },
];
// Em quantas partes se divide uma unidade: no par mais perto, uma unidade ocupa uns
// 2.700 pixels.
const CASAS = { POSITION: 65536, NORMAL: 1024, TEXCOORD_0: 32768, TEXCOORD_1: 32768 };
// Quanto pesam a normal, os dois lugares na textura e o osso (as peças do braço giram
// umas contra as outras: nunca se juntam).
const PESOS = [0.1, 0.1, 0.1, 0.2, 0.2, 0.2, 0.2, 1];

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(entrada);
const raiz = doc.getRoot();
await doc.transform(reorder({ encoder: MeshoptEncoder }));

for (const [nome, casas] of Object.entries(CASAS)) {
  const acessores = new Set(raiz.listMeshes().flatMap((m) => m.listPrimitives().map((p) => p.getAttribute(nome))));
  for (const acessor of acessores) acessor.setArray(acessor.getArray().map((x) => Math.round(x * casas) / casas));
}

const buffer = raiz.listBuffers()[0];
const cena = raiz.listScenes()[0];
for (const malha of raiz.listMeshes()) {
  for (const { nome, erro } of LISTAS) {
    const curta = doc.createMesh(`${malha.getName()}_${nome}`);
    for (const primitiva of malha.listPrimitives()) {
      const ler = (atributo) => primitiva.getAttribute(atributo).getArray();
      const posicoes = new Float32Array(ler('POSITION'));
      const n = posicoes.length / 3;
      const [normal, uv, uv1] = ['NORMAL', 'TEXCOORD_0', 'TEXCOORD_1'].map(ler);
      const ossos = primitiva.getAttribute('JOINTS_0')?.getArray();
      const atributos = new Float32Array(n * 8);
      for (let i = 0; i < n; i += 1) {
        atributos.set([...normal.subarray(i * 3, i * 3 + 3), ...uv.subarray(i * 2, i * 2 + 2), ...uv1.subarray(i * 2, i * 2 + 2), ossos ? ossos[i * 4] : 0], i * 8);
      }
      const indices = new Uint32Array(primitiva.getIndices().getArray());
      const escala = MeshoptSimplifier.getScale(posicoes, 3);
      const [curtos] = MeshoptSimplifier.simplifyWithAttributes(indices, posicoes, 3, atributos, 8, PESOS, null, 0, erro / escala, ['Permissive', 'Prune']);
      const nova = doc
        .createPrimitive()
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint16Array.from(curtos)).setBuffer(buffer))
        .setMaterial(primitiva.getMaterial());
      // Os mesmos vértices, sem copiar: só muda a lista de triângulos.
      primitiva.listSemantics().forEach((atributo) => nova.setAttribute(atributo, primitiva.getAttribute(atributo)));
      curta.addPrimitive(nova);
      console.log(`${malha.getName()} · ${primitiva.getMaterial().getName()} · ${nome}: ${indices.length / 3} → ${curtos.length / 3} triângulos`);
    }
    cena.addChild(doc.createNode(curta.getName()).setMesh(curta));
  }
}

doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(saida, doc);
