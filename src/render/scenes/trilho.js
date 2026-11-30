// Trilho da câmera: uma curva para a posição e outra para o ponto que a câmera olha,
// percorridas pelo progresso da seção (0 a 1). Opcionalmente, duas trilhas de
// valores em pontos de progresso escolhidos:
//   giro: [[progresso, radianos], ...]  gira a imagem em torno da direção do olhar
//   fov:  [[progresso, graus], ...]     campo de visão; menor = lente mais fechada (zoom)
// Entre dois pontos dessas trilhas, o valor acelera e freia bem suave.

import * as THREE from 'three/webgpu';

export const FOV_PADRAO = 50;

const paraVetores = (pontos) => pontos.map(([x, y, z]) => new THREE.Vector3(x, y, z));
const limitar = (v) => Math.min(Math.max(v, 0), 1);
export const suave = (v) => {
  const x = limitar(v);
  return x * x * (3 - 2 * x);
};
// Como suave, mas com a partida e a chegada ainda mais macias.
export const maisSuave = (v) => {
  const x = limitar(v);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

// Valor de uma trilha [[progresso, valor], ...] no progresso p.
function lerTrilha(trilha, p, padrao) {
  if (!trilha?.length) return padrao;
  if (p <= trilha[0][0]) return trilha[0][1];
  for (let i = 1; i < trilha.length; i += 1) {
    const [p1, v1] = trilha[i];
    if (p <= p1) {
      const [p0, v0] = trilha[i - 1];
      return v0 + (v1 - v0) * maisSuave((p - p0) / (p1 - p0));
    }
  }
  return trilha[trilha.length - 1][1];
}

export function criarTrilho({ posicoes, alvos, giro, fov }) {
  const curvaPosicao = new THREE.CatmullRomCurve3(paraVetores(posicoes));
  const curvaAlvo = new THREE.CatmullRomCurve3(paraVetores(alvos));
  const alvo = new THREE.Vector3();

  return function posicionar(camera, progresso) {
    const p = limitar(progresso);
    curvaPosicao.getPoint(p, camera.position);
    curvaAlvo.getPoint(p, alvo);
    camera.lookAt(alvo);
    camera.rotateZ(lerTrilha(giro, p, 0));

    const campo = lerTrilha(fov, p, FOV_PADRAO);
    if (camera.fov !== campo) {
      camera.fov = campo;
      camera.updateProjectionMatrix();
    }
  };
}

// Câmera comum a todas as cenas.
export function criarCamera() {
  return new THREE.PerspectiveCamera(FOV_PADRAO, 1, 0.1, 400);
}
