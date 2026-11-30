// Gera o braço robótico do corredor (B6), public/corredor/braco.glb: o braço
// do original (o "6 Axis Industrial Robot Arm" de Jayson Stauffer, CC BY 4.0),
// cortado nos elos e com a ferramenta modelada no Blender por
// tools/braco_original.py, que exporta material/blender/braco-original.glb.
//
// Os elos são os nós com "repouso" nos extras; as malhas de cada elo entram
// nele, juntadas por material, que vira uma cor da cena ("corpo", "junta",
// "preto" e, na ferramenta, "placa", "ripa", "pino", "etiqueta", "laranja" e os
// cabos). Cada elo com junta guarda nos extras { eixo, junta: índice }. O último
// elo traz "ponta" nos extras (a ponta do espigão, no referencial dele), que
// vira um nó "fimFerramenta" dentro dele. O arquivo é comprimido com Meshopt.
// O Blender exporta z para cima; o nó raiz gira para o y para cima do three.js.
//
// A pose de descanso vai nos extras da raiz, com o alcance, para a cena pôr
// todos no mesmo tamanho: { alcance, pose: [ângulo de cada junta], frente:
// ângulo em volta do eixo vertical para onde o braço aponta }.
//
// Uso: node tools/gerar_braco.mjs

import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { weld, meshopt, prune, dedup } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const destino = join(raiz, 'public', 'corredor');
mkdirSync(destino, { recursive: true });

// Erro aceito na simplificação (fração do tamanho da peça) e o ângulo acima do
// qual a quina fica marcada (normais).
const ERRO = 0.004;
const QUINA = Math.PI / 6;

// O braço: o arquivo do Blender (em material/), a fração de triângulos que fica
// (o modelo já é leve, ~8 mil triângulos: não simplifica) e a pose de
// descanso, dada, como no original parado (gravação nova, 14 s): o braço em pé
// (do ombro ao cotovelo na vertical), o antebraço para a frente (+y do modelo,
// para onde ele aponta na pose do FBX), descendo ~15°, e a ferramenta na
// vertical, para baixo. Provisória, até a captura.
const BRACO = {
  saida: 'braco.glb',
  glb: 'blender/braco-original.glb',
  sobra: 1,
  pose: [0, -0.695, -0.056, -0.82, 0, 0],
};

// Solda pela posição, simplifica e refaz as normais (quinas marcadas).
function simplificar(posicoes, sobra) {
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posicoes, 3));
  geo = mergeVertices(geo, 1e-5);
  const indices = new Uint32Array(geo.index.array);
  const alvo = Math.max(3, Math.floor((indices.length * sobra) / 3) * 3);
  const [novos] = MeshoptSimplifier.simplify(indices, new Float32Array(geo.attributes.position.array), 3, alvo, ERRO);
  geo.setIndex(new THREE.BufferAttribute(novos, 1));
  return toCreasedNormals(geo, QUINA);
}

// A cadeia de elos exportada do Blender (z para cima, metros do modelo):
// [{ nome, pos, quat (x, y, z, w), eixo, ponta, malhas: [{ cor, posicoes }] }],
// do primeiro ao último (o braço é uma corrente só).
async function lerCadeia(config) {
  const doc = await io.read(join(raiz, 'material', config.glb));
  const elos = doc.getRoot().listNodes().filter((no) => no.getExtras()?.repouso);
  const ehElo = new Set(elos);
  const paiDe = new Map();
  for (const no of doc.getRoot().listNodes()) for (const filho of no.listChildren()) paiDe.set(filho, no);
  let atual = elos.find((no) => !ehElo.has(paiDe.get(no)));
  const cadeia = [];
  while (atual) {
    const extras = atual.getExtras();
    const elo = { nome: atual.getName(), pos: atual.getTranslation(), quat: atual.getRotation(), eixo: extras.eixo ?? null, ponta: extras.ponta ?? null, malhas: [] };
    const porCor = {};
    // As malhas dos filhos que não são elos, na base do elo.
    const visitar = (no, matriz) => {
      const malha = no.getMesh();
      if (malha) {
        for (const primitiva of malha.listPrimitives()) {
          const cor = primitiva.getMaterial()?.getName() ?? 'corpo';
          const posicoes = primitiva.getAttribute('POSITION').getArray();
          const indices = primitiva.getIndices()?.getArray() ?? posicoes.map((_, i) => i).filter((i) => i < posicoes.length / 3);
          const v = new THREE.Vector3();
          porCor[cor] ??= [];
          for (const i of indices) {
            v.fromArray(posicoes, i * 3).applyMatrix4(matriz);
            porCor[cor].push(v.x, v.y, v.z);
          }
        }
      }
      for (const filho of no.listChildren()) {
        if (ehElo.has(filho)) continue;
        visitar(filho, matriz.clone().multiply(new THREE.Matrix4().fromArray(filho.getMatrix())));
      }
    };
    visitar(atual, new THREE.Matrix4());
    elo.malhas = Object.entries(porCor).map(([cor, posicoes]) => ({ cor, posicoes }));
    cadeia.push(elo);
    atual = atual.listChildren().find((filho) => ehElo.has(filho));
  }
  return cadeia;
}

// --- pose de descanso ------------------------------------------------------------

const giro = new THREE.Quaternion();
function posar(nos, angulos) {
  let k = 0;
  for (const no of nos) {
    if (!no.userData.eixo) continue;
    giro.setFromAxisAngle(no.userData.eixo, angulos[k] ?? 0);
    no.quaternion.copy(no.userData.repouso).multiply(giro);
    k += 1;
  }
}

// O alcance (da base à ponta, na pose zero) e para onde a pose dada aponta.
function medirPose(cadeia, pontaLocal, pose) {
  const topo = new THREE.Object3D();
  const nos = [];
  let pai = topo;
  for (const elo of cadeia) {
    const no = new THREE.Object3D();
    no.position.fromArray(elo.pos);
    no.quaternion.fromArray(elo.quat);
    no.userData = { repouso: no.quaternion.clone(), eixo: elo.eixo && new THREE.Vector3().fromArray(elo.eixo) };
    pai.add(no);
    nos.push(no);
    pai = no;
  }
  topo.updateMatrixWorld(true);
  const ultimo = nos[nos.length - 1];
  const ponta = () => pontaLocal.clone().applyMatrix4(ultimo.matrixWorld);
  const alcance = ponta().length();
  posar(nos, pose);
  topo.updateMatrixWorld(true);
  const pt = ponta();
  return { alcance, pose: [...pose], frente: Math.atan2(pt.y, pt.x) };
}

// --- saída -----------------------------------------------------------------------

await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
// As cores só valem para ver o arquivo fora do site (lá cada material tem a
// sua): o corpo, as juntas, o preto e, na ferramenta, a placa, as ripas dela, o
// prateado (anel, espigão, parafusos), a etiqueta, a marca laranja e os cabos.
const CORES = {
  corpo: [0.85, 0.85, 0.85, 1],
  junta: [0.35, 0.35, 0.35, 1],
  preto: [0.03, 0.03, 0.03, 1],
  placa: [0.08, 0.09, 0.09, 1],
  ripa: [0.22, 0.24, 0.25, 1],
  pino: [0.72, 0.74, 0.76, 1],
  etiqueta: [0.9, 0.9, 0.88, 1],
  laranja: [0.85, 0.42, 0.08, 1],
  cabo0: [0.18, 0.56, 0.31, 1],
  cabo1: [0.85, 0.87, 0.86, 1],
  cabo2: [0.54, 0.35, 0.11, 1],
  cabo3: [0.54, 0.35, 0.11, 1],
};

{
  const config = BRACO;
  const cadeia = await lerCadeia(config);
  const doc = new Document();
  const buffer = doc.createBuffer();
  const cena = doc.createScene(config.saida);
  const materiais = {};
  const material = (nome) => {
    materiais[nome] ??= doc.createMaterial(nome).setBaseColorFactor(CORES[nome]).setRoughnessFactor(0.6).setMetallicFactor(0);
    return materiais[nome];
  };
  const topo = doc.createNode('braco').setRotation([-Math.SQRT1_2, 0, 0, Math.SQRT1_2]);
  cena.addChild(topo);

  let pai = topo;
  let antes = 0;
  let depois = 0;
  let indiceJunta = 0;
  let pontaLocal = new THREE.Vector3();
  for (const elo of cadeia) {
    const no = doc.createNode(elo.nome).setTranslation(elo.pos).setRotation(elo.quat);
    if (elo.eixo) no.setExtras({ eixo: elo.eixo, junta: indiceJunta++ });
    const porCor = {};
    for (const { posicoes, cor } of elo.malhas) {
      antes += posicoes.length / 9;
      porCor[cor] ??= [];
      for (let i = 0; i < posicoes.length; i += 1) porCor[cor].push(posicoes[i]);
    }
    // A ponta do espigão.
    if (elo === cadeia[cadeia.length - 1]) {
      if (!elo.ponta) throw new Error(`${config.glb}: o último elo não traz "ponta" nos extras`);
      pontaLocal = new THREE.Vector3().fromArray(elo.ponta);
      no.addChild(doc.createNode('fimFerramenta').setTranslation(elo.ponta));
    }
    const malha = doc.createMesh(elo.nome);
    for (const [cor, posicoes] of Object.entries(porCor)) {
      const geo = simplificar(posicoes, config.sobra);
      depois += geo.attributes.position.count / 3;
      malha.addPrimitive(
        doc
          .createPrimitive()
          .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(geo.attributes.position.array)).setBuffer(buffer))
          .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(geo.attributes.normal.array)).setBuffer(buffer))
          .setMaterial(material(cor)),
      );
    }
    if (malha.listPrimitives().length) no.setMesh(malha);
    pai.addChild(no);
    pai = no;
  }
  const { alcance, pose, frente } = medirPose(cadeia, pontaLocal, config.pose);
  topo.setExtras({ alcance, pose, frente });

  doc.createExtension(KHRMeshQuantization).setRequired(true);
  // keepLeaves: o nó da ponta (fimFerramenta) não tem malha.
  await doc.transform(weld(), dedup(), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const arquivo = join(destino, config.saida);
  await io.write(arquivo, doc);
  console.log(
    `${config.saida}: ${Math.round(antes)} → ${Math.round(depois)} triângulos, ${(readFileSync(arquivo).length / 1024).toFixed(0)} KB, alcance ${alcance.toFixed(2)} m, pose ${pose.map((a) => a.toFixed(2)).join(' ')}`,
  );
}
