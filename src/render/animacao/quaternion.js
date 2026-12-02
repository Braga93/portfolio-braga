// Rotações contínuas: slerp sempre no mesmo hemisfério (o caminho curto),
// giro amortecido e "olhar para" como quaternion. Ver docs/animation/organic-motion.md.

import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { fator } from './amortecer.js';

const matriz = new Matrix4();
const CIMA = new Vector3(0, 1, 0);

// q e -q são a mesma rotação; para interpolar pelo caminho curto, o alvo fica
// no hemisfério da referência.
export function alinharHemisferio(q, referencia) {
  if (q.dot(referencia) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
  return q;
}

// slerp de "atual" para "meta" (meta é alinhada no lugar).
export function slerpContinuo(atual, meta, t) {
  alinharHemisferio(meta, atual);
  return atual.slerp(meta, t);
}

export const amortecerGiro = (atual, meta, tau, dt) => slerpContinuo(atual, meta, fator(tau, dt));

// A rotação que, em "de", olha "para". Como câmera (−Z para o alvo, o padrão)
// ou como objeto (+Z para o alvo). Escreve em "saida".
export function olharQuaternion(de, para, saida, { cima = CIMA, camera = true } = {}) {
  if (camera) matriz.lookAt(de, para, cima);
  else matriz.lookAt(para, de, cima);
  return saida.setFromRotationMatrix(matriz);
}

// Ângulo entre duas rotações, em radianos, sempre o caminho curto (um ângulo
// perto de 360° é quase zero).
export function anguloEntre(a, b) {
  const d = Math.min(1, Math.abs(a.dot(b)));
  return 2 * Math.acos(d);
}

export { Quaternion };
