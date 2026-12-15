// A emenda do laço da gravação dele, medida como o site a toca: o corpo de
// public/queda/escolhido.glb no AnimationMixer do three.js, no ritmo da rolagem
// parada, por duas voltas. Compara o maior solavanco (mudança de velocidade de
// um quadro para o outro) das pontas do corpo perto da emenda com o maior do
// resto do laço. (tools/gerar_escolhido.mjs já mede as rotações, osso a osso;
// aqui é o resultado delas somado, nas mãos, nos pés e na cabeça.)
//
// Uso: node tools/medicao/emenda-do-laco.mjs
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { QUEDA_VIVA } from '../../src/render/queda/roteiro.js';

globalThis.self ??= globalThis;
const PONTAS = { 'mão esquerda': /^(DEF-)?hand.*L$/, 'mão direita': /^(DEF-)?hand.*R$/, 'pé esquerdo': /^(DEF-)?foot.*L$/, 'pé direito': /^(DEF-)?foot.*R$/, cabeça: /^DEF-spine\.?006$/ };
const arquivo = await readFile(new URL('../../public/queda/escolhido.glb', import.meta.url));
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(arquivo.buffer.slice(arquivo.byteOffset, arquivo.byteOffset + arquivo.byteLength), '');
const nos = [];
gltf.scene.traverse((o) => nos.push(o));
const limpo = (nome) => nome.replace(/[._]/g, '');
const pontas = Object.entries(PONTAS).map(([nome, regra]) => [nome, nos.find((o) => regra.test(o.name) || new RegExp(regra.source.replace(/\\?[._]/g, '')).test(limpo(o.name)))]);
const faltam = pontas.filter(([, o]) => !o).map(([nome]) => nome);
if (faltam.length) {
  console.error('não achei', faltam.join(', '), 'entre', nos.filter((o) => o.isBone || /hand|foot|head/i.test(o.name)).map((o) => o.name).join(' '));
  process.exit(1);
}
const misturador = new THREE.AnimationMixer(gltf.scene);
const acoes = gltf.animations.map((clipe) => misturador.clipAction(clipe).play());
const volta = gltf.scene.userData.escolhido.segundos;
const FPS = 60;
const ritmo = QUEDA_VIVA.corpo.parado;
const n = Math.ceil((2 * volta * FPS) / ritmo);
const p = new THREE.Vector3();
let pior = 0;
for (const [nome, osso] of pontas) {
  const pos = [];
  for (let i = 0; i < n; i += 1) {
    const t = Math.min((i * ritmo) / FPS % volta, volta - 0.001);
    acoes.forEach((a) => (a.time = t));
    misturador.update(0);
    osso.updateWorldMatrix(true, false);
    pos.push(p.setFromMatrixPosition(osso.matrixWorld).clone());
  }
  let naEmenda = 0;
  let noResto = 0;
  for (let i = 1; i < n - 1; i += 1) {
    const salto = pos[i + 1].clone().addScaledVector(pos[i], -2).add(pos[i - 1]).length() * FPS; // m/s por quadro
    const instante = (i * ritmo) / FPS % volta;
    const perto = Math.min(instante, volta - instante) < 0.05;
    if (perto) naEmenda = Math.max(naEmenda, salto);
    else noResto = Math.max(noResto, salto);
  }
  pior = Math.max(pior, naEmenda / noResto);
  console.log(`${nome.padEnd(13)} (${osso.name}): na emenda ${(naEmenda * 1000).toFixed(2)} mm/s por quadro; no resto, até ${(noResto * 1000).toFixed(2)}`);
}
console.log(`a emenda ${pior <= 1 ? 'PASSA' : 'FALHA'}: o pior é ${(pior * 100).toFixed(0)}% do maior solavanco do resto do laço (${volta.toFixed(1)} s)`);
process.exitCode = pior <= 1 ? 0 : 1;
