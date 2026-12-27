// A pílula solta (docs/portfolio/pilulas/Roteiro da entrada.md, "O clique nas pílulas", "A pílula que flutua"): com o mouse na mão,
// a pílula dela se ergue da palma e fica no ar. Escolhida, mergulha um nada, larga a mão e vem, girando devagar em volta
// de si, até tomar o espaço que o escuro deixa. Nenhum dedo a segura: quem a leva é a mesma força que já a fazia pairar.
//
// O caminho se conta na tela e na distância (em logaritmo: assim ela cresce por igual para quem olha), e cada parte tem o
// seu tempo: primeiro sobe, depois vem para o meio, e por último acaba de crescer.

import * as THREE from 'three/webgpu';
import { ruido1d } from '../animacao/ruido.js';

const GRAU = Math.PI / 180;
const FLUTUA = {
  ergue: 0.02, // metros acima do repouso, com o mouse
  paira: { quanto: 0.0042, tempo: 1.6, balanca: 5 }, // o vai e vem dela no ar, e o quanto balança (graus)
  inclina: 7, // graus: mostra-se um pouco mais a quem olha
  toma: { deitada: 0.33, empe: 0.56 }, // da largura da tela, no fim
  segue: 0.07, // a parte do crescimento que ela guarda para o fim: sozinha no escuro, ainda vem
  gira: 160, // graus em volta de si, no caminho todo
  tomba: { roda: 30, vira: 44 }, // graus: no ar, ela tomba e se mostra de lado, e se endireita ao chegar
  fim: { roda: 13, vira: 16 }, // graus: como ela fica no meio da tela, para não parecer um desenho (a vermelha; a azul é o espelho)
  palma: 0.11, // metros a que a cor dela na palma cai à metade
  folga: 0.0115, // metros que ela paira sobre a palma no repouso (a altura 1 da sombra)
};
const ACIMA = new THREE.Vector3(0, 0.84, 0.542); // para fora da palma

export function criarFlutuacao({ frente, cima, direita, camera }) {
  const centro = new THREE.Vector3();
  const onde = new THREE.Vector3();
  const v = new THREE.Vector3();
  const eixo = new THREE.Vector3();
  const alvo = new THREE.Vector3();
  const gira = new THREE.Quaternion();
  const deita = new THREE.Quaternion();
  const parte = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const doPai = new THREE.Matrix4();
  const volta = new THREE.Matrix4();
  const escala = new THREE.Vector3();
  return {
    // O que resta da cor dela na palma, com ela a essa distância.
    naPalma: (saiu) => 1 / (1 + saiu.lengthSq() / FLUTUA.palma ** 2),
    // "ergue": 0 no repouso, 1 com o mouse; "vem": o caminho (escolha.js), ou null; "t": o relógio da espera;
    // "meiaLargura": da tela, a um metro. Chamar com a mão e a pílula já no lugar da espera.
    por({ lado, lugarDaMao, lugarDaPilula, capsula, pilula, deste }, { ergue, vem, t, meiaLargura, empe }) {
      lugarDaMao.updateWorldMatrix(true, true);
      centro.copy(pilula.meio).applyMatrix4(capsula.matrixWorld);
      eixo.copy(pilula.eixo).transformDirection(capsula.matrixWorld);
      const s = lado === 'R' ? 3 : 8;
      const { paira } = FLUTUA;
      const solta = (ruido1d(t / paira.tempo, s) + 0.8 * ruido1d(t / (paira.tempo * 0.57) + 0.5, s + 1)) / 1.4; // desencontrados: num só, ela parava a cada virada
      const alto = FLUTUA.ergue * ergue + paira.quanto * solta * ergue;
      onde.copy(centro).addScaledVector(ACIMA, alto);
      gira.setFromAxisAngle(direita, (FLUTUA.inclina + paira.balanca * ruido1d(t / (paira.tempo * 1.3), s + 2)) * ergue * GRAU);
      if (vem) {
        v.subVectors(onde, camera);
        const z = v.dot(frente);
        const largura = 2 * meiaLargura * (FLUTUA.toma.deitada + (FLUTUA.toma.empe - FLUTUA.toma.deitada) * empe);
        const fim = pilula.tamanho / largura;
        const perto = z * (fim / z) ** (vem.z * (1 - FLUTUA.segue) + vem.segue * FLUTUA.segue);
        const x = (v.dot(direita) / z) * (1 - vem.x);
        const y = (v.dot(cima) / z) * (1 - vem.y);
        onde.copy(camera).addScaledVector(frente, perto).addScaledVector(direita, x * perto).addScaledVector(cima, y * perto);
        // Do eixo dela na mão ao do fim, e a volta em torno de si.
        const espelho = lado === 'R' ? -1 : 1;
        const noAr = Math.sin(Math.PI * vem.gira) ** 2;
        const roda = (FLUTUA.fim.roda + FLUTUA.tomba.roda * noAr) * GRAU;
        const vira = (FLUTUA.fim.vira + FLUTUA.tomba.vira * noAr) * GRAU;
        alvo
          .copy(direita)
          .multiplyScalar(Math.cos(roda) * Math.cos(vira))
          .addScaledVector(cima, espelho * Math.sin(roda))
          .addScaledVector(frente, -espelho * Math.sin(vira))
          .normalize();
        if (alvo.dot(eixo) < 0) alvo.negate();
        eixo.applyQuaternion(gira);
        deita.setFromUnitVectors(eixo, alvo);
        gira.premultiply(parte.identity().slerp(deita, vem.x));
        eixo.lerp(alvo, vem.x).normalize();
        gira.premultiply(deita.setFromAxisAngle(eixo, espelho * FLUTUA.gira * vem.gira * GRAU));
      }
      deste.saiu.value.subVectors(onde, centro);
      deste.acima.value = (vem ? deste.saiu.value.length() : alto) / FLUTUA.folga;
      // Gira em volta do meio dela, no mundo, e volta às contas do nó.
      doPai.copy(lugarDaMao.matrixWorld);
      m.compose(onde, gira, escala.set(1, 1, 1)).multiply(volta.makeTranslation(-centro.x, -centro.y, -centro.z));
      m.multiply(doPai).multiply(lugarDaPilula.matrix).premultiply(doPai.invert());
      m.decompose(lugarDaPilula.position, lugarDaPilula.quaternion, escala);
    },
  };
}
