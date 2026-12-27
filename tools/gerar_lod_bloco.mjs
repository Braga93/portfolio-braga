// As versões leves do prédio da cidade da queda, dentro de public/cidade/bloco.glb
// (o prédio de Colin.Greenall, CC BY 4.0; tools/bloco_cidade.py), para a cidade pesar
// menos sem mudar a imagem (docs/portfolio/Desempenho.md): "Medio" e "Longe", simplificados, para
// os que estão longe. A cidade troca de um para o outro pela distância
// (render/cidade/cidade.js, LEVEZA). A malha original continua no arquivo, a primeira:
// é a dos prédios de perto e a dos que o Devorador arranca.
// (Tirar as faces que dão para fora da rua, que pareciam nunca se ver, não serve: quando
// o Devorador abre a rua, as costas de alguns prédios aparecem.)
//
// Para comprimir, os números perdem as casas que não se veem (CASAS) e o arquivo passa
// pelo Meshopt. Continuam números inteiros de 32 bits: a cidade usa a geometria como ela
// vem, sem a transformação do nó.
//
// Uso: node tools/gerar_lod_bloco.mjs   (depois de tools/bloco_cidade.py)

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const arquivo = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'cidade', 'bloco.glb');
// Triângulos de cada versão.
const VERSOES = [
  { nome: 'Medio', alvo: 900 },
  { nome: 'Longe', alvo: 320 },
];
// Em quantas partes se divide uma unidade. O prédio tem 27 unidades, e de perto uma
// unidade ocupa uns 60 pixels.
const CASAS = { POSITION: 4096, NORMAL: 1024, TEXCOORD_0: 32768 };
// O quanto pesam, na simplificação, as normais e o lugar na textura (as janelas
// acendem por ele).
const PESOS = [0.5, 0.5, 0.5, 1.5, 1.5];

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(arquivo);
const raiz = doc.getRoot();

// Refeito do zero a cada vez: as versões de antes saem.
raiz.listNodes().filter((no) => VERSOES.some(({ nome }) => nome === no.getName())).forEach((no) => {
  no.getMesh()?.dispose();
  no.dispose();
});
const [malha] = raiz.listMeshes();
const [inteira] = malha.listPrimitives();
const ler = (nome) => new Float32Array(inteira.getAttribute(nome).getArray());
const posicoes = ler('POSITION');
const normais = ler('NORMAL');
const uvs = ler('TEXCOORD_0');
const indices = new Uint32Array(inteira.getIndices().getArray());

const atributos = new Float32Array((posicoes.length / 3) * 5);
for (let i = 0; i < posicoes.length / 3; i += 1) {
  atributos.set([normais[i * 3], normais[i * 3 + 1], normais[i * 3 + 2], uvs[i * 2], uvs[i * 2 + 1]], i * 5);
}

const buffer = raiz.listBuffers()[0];
const cena = raiz.listScenes()[0];
console.log('inteira', indices.length / 3, 'triângulos,', posicoes.length / 3, 'vértices');
for (const { nome, alvo } of VERSOES) {
  const [usados, erro] = MeshoptSimplifier.simplifyWithAttributes(indices, posicoes, 3, atributos, 5, PESOS, null, alvo * 3, 1, ['Permissive', 'Prune']);
  // Só os vértices que sobraram.
  const novo = new Map();
  const ordem = [];
  const idx = Uint16Array.from(usados, (i) => {
    if (!novo.has(i)) {
      novo.set(i, ordem.length);
      ordem.push(i);
    }
    return novo.get(i);
  });
  const acessor = (tipo, origem, n) =>
    doc.createAccessor().setType(tipo).setArray(Float32Array.from(ordem.flatMap((i) => [...origem.subarray(i * n, i * n + n)]))).setBuffer(buffer);
  const primitiva = doc
    .createPrimitive()
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(idx).setBuffer(buffer))
    .setAttribute('POSITION', acessor('VEC3', posicoes, 3))
    .setAttribute('NORMAL', acessor('VEC3', normais, 3))
    .setAttribute('TEXCOORD_0', acessor('VEC2', uvs, 2))
    .setMaterial(inteira.getMaterial());
  cena.addChild(doc.createNode(nome).setMesh(doc.createMesh(nome).addPrimitive(primitiva)));
  console.log(nome, idx.length / 3, 'triângulos,', ordem.length, 'vértices, erro', (erro * MeshoptSimplifier.getScale(posicoes, 3)).toFixed(2), 'unidades');
}

await doc.transform(prune(), reorder({ encoder: MeshoptEncoder }));
for (const { nome, casas } of Object.entries(CASAS).map(([nome, casas]) => ({ nome, casas }))) {
  const acessores = new Set(raiz.listMeshes().flatMap((m) => m.listPrimitives().map((p) => p.getAttribute(nome))));
  for (const acessor of acessores) acessor.setArray(acessor.getArray().map((x) => Math.round(x * casas) / casas));
}
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(arquivo, doc);
