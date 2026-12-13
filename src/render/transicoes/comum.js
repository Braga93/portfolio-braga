// Peças comuns das transições.
//
// Toda transição recebe as duas cenas: A, a que sai, e B, a que entra, e as
// duas texturas de apoio. Ela monta a imagem final na tela a partir do
// progresso t, de 0 (só A) a 1 (só B). Como t vem do scroll, rolar para cima
// desfaz a transição pelo mesmo caminho.

import * as THREE from 'three/webgpu';
import { uv, vec2, float, cos, sin } from 'three/tsl';

export { suave } from '../scenes/trilho.js';

// Progresso de t dentro do trecho [inicio, fim], de 0 a 1.
export const trecho = (t, inicio, fim) => Math.min(Math.max((t - inicio) / (fim - inicio), 0), 1);

// Coordenadas de tela centradas, com y para cima e x corrigido pela proporção
// da tela, para que formas e giros não se deformem. O uv do QuadMesh tem
// y para baixo.
export function centroDaTela(aspecto) {
  return vec2(uv().x.sub(0.5).mul(aspecto), float(0.5).sub(uv().y));
}

// Volta das coordenadas centradas para o uv do QuadMesh.
export function paraUv(p, aspecto) {
  return vec2(p.x.div(aspecto).add(0.5), float(0.5).sub(p.y));
}

export function girar(p, angulo) {
  const c = cos(angulo);
  const s = sin(angulo);
  return vec2(p.x.mul(c).sub(p.y.mul(s)), p.x.mul(s).add(p.y.mul(c)));
}

// Metade da diagonal da tela, nas coordenadas centradas: uma forma com essa
// "meia medida" em todas as direções cobre a tela inteira, girada ou não.
export function meiaDiagonal(aspecto) {
  return Math.hypot(aspecto / 2, 0.5);
}

// Quadro de tela cheia que só desenha cor, sem profundidade. Com "comAlfa", o
// alfa do nó vai para o destino como está (um material opaco grava sempre 1):
// a fila do pós leva nele o recorte das silhuetas da queda (pos/cadeia.js).
export function criarQuadro(colorNode, { comAlfa = false } = {}) {
  const material = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  if (comAlfa) {
    material.transparent = true;
    material.blending = THREE.NoBlending;
  }
  material.colorNode = colorNode;
  return new THREE.QuadMesh(material);
}

// Para as transições que misturam imagens: desenha A e B nas texturas de apoio.
export function desenharAmbas({ a, b, alvoA, alvoB, desenhar }) {
  desenhar(a, alvoA);
  desenhar(b, alvoB);
}
