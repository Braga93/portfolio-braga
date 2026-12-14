// Partículas soltas no ar: a chuva da queda e a poeira do corredor.
//
// Cada partícula é um retângulo fino (comprido em y), parado numa posição
// sorteada dentro de uma caixa que acompanha a câmera. Todas andam juntas na
// mesma velocidade e, ao sair por um lado da caixa, voltam pelo outro. A conta
// é feita na placa de vídeo, por partícula: o processador só avança o tempo e
// move a caixa. Perto das bordas da caixa elas somem aos poucos, para a volta
// não aparecer.

import * as THREE from 'three/webgpu';
import { instanceIndex, hash, positionLocal, uniform, vec3, fract, smoothstep, abs, float, varying } from 'three/tsl';

// caixa: [x, y, z] em unidades da cena; velocidade: [x, y, z] por segundo;
// largura e comprimento: medidas de cada partícula.
export function criarParticulas({ quantidade, caixa, velocidade, largura, comprimento, opacidade = 0.5, semente = 0 }) {
  const tempo = uniform(0);
  const centro = uniform(new THREE.Vector3());
  const forca = uniform(opacidade);
  // Quantas vezes mais comprida cada partícula fica (o risco da chuva estica
  // com a velocidade da queda, scenes/queda.js). 1: o comprimento de sempre.
  const estica = uniform(1);

  const tamanho = vec3(...caixa);
  const id = instanceIndex.toFloat().mul(3).add(semente * 100003);
  const sorteada = vec3(hash(id), hash(id.add(1)), hash(id.add(2)));
  // Posição de 0 a 1 dentro da caixa.
  const f = fract(sorteada.add(vec3(...velocidade).div(tamanho).mul(tempo)));

  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  material.positionNode = positionLocal.mul(vec3(1, estica, 1)).add(f.sub(0.5).mul(tamanho).add(centro));
  const borda = abs(f.sub(0.5));
  const some = (v) => float(1).sub(smoothstep(0.38, 0.5, v));
  material.opacityNode = forca.mul(varying(some(borda.x).mul(some(borda.y)).mul(some(borda.z))));

  const malha = new THREE.InstancedMesh(new THREE.PlaneGeometry(largura, comprimento), material, quantidade);
  // As posições saem do shader; a esfera de recorte da geometria não vale.
  malha.frustumCulled = false;

  let anterior = null;

  return {
    malha,
    cor: material.color,
    forca,
    estica,
    centro: centro.value,
    // Com reduzir movimento, as partículas ficam paradas no lugar. "ritmo": a
    // quantas vezes a velocidade de sempre elas andam neste quadro (a câmera
    // lenta da queda).
    atualizar(segundos, reduzirMovimento, ritmo = 1) {
      const dt = anterior === null ? 0 : Math.min(segundos - anterior, 0.1);
      anterior = segundos;
      if (!reduzirMovimento) tempo.value += dt * ritmo;
    },
  };
}
