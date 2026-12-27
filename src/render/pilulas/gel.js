// A pílula de gel (docs/portfolio/pilulas/Roteiro da entrada.md, "A pílula de gel"): uma peça só, translúcida, como na imagem que
// o Braga mandou em 2026-12-23. Ela não brilha por fora: a luz de muito alto entra por cima, atravessa o gel e se junta
// do outro lado, que acende; o miolo, por onde a luz passa menos, fica escuro; e um reflexo curto marca a ponta que
// olha para a luz.
//
// Não há malha com espessura nem segunda passada: a forma é uma cápsula perfeita (um segmento com raio), e a placa acha
// na conta por onde o olhar entra, como ele dobra e por onde sai. O molde é a pílula que o Blender anima.

import * as THREE from 'three/webgpu';
import { Fn, abs, cameraPosition, clamp, cross, dot, exp, float, length, max, mix, normalize, positionWorld, pow, reflect, refract, select, sin, smoothstep, sqrt, step, uniform, vec2, vec3 } from 'three/tsl';

const RAIO = 0.19; // com o comprimento 1

export const GEL = {
  dobra: 1.38, // o índice do gel
  // De onde a luz vem, na tela: para a direita, para cima, para quem olha. Ela está no alto, no meio, entre as duas mãos:
  // corre pelo comprimento delas e se junta na ponta de fora, que é também a última que o escuro leva no fim do clique.
  luz: { R: [0.76, 0.64, 0.12], L: [-0.76, 0.64, 0.12] },
  // O que o gel come do vermelho, do verde e do azul por um raio de caminho, e a cor da luz que entra.
  come: { R: [0.2, 1.45, 2], L: [2.9, 1.75, 0.95] },
  cor: { R: [1.3, 1, 0.55], L: [0.9, 4.4, 5.6] },
  caminho: 1.3, // o quanto o caminho pesa nisso
  foco: { larga: 1.7, forca: 1.7, fina: 14, fio: 3.2 }, // a luz que se junta do outro lado: a mancha e o fio
  volta: 1.6, // o quanto a volta da ponta se espalha pelo corpo
  macia: 0.8, // a virada do lado reto para a ponta, em raios
  onda: 0.13, // a irregularidade do gel, presa a ela: gira com a pílula
  miolo: 0.035, // a luz que se espalha por dentro, por igual
  reflexo: { forca: 1.4, largo: 0.1, alto: 0.16, miolo: 0.45 }, // o reflexo curto, na ponta
  perto: 3.4, // a que distância está a luz do reflexo, em raios
  borda: { R: 0.12, L: 0.8 }, // o fio de luz que escapa na beira de baixo
  beirada: 0.05, // o do vazio na beira
};

function medirMolde(capsula, corpo) {
  capsula.updateMatrixWorld(true);
  const m = new THREE.Matrix4().copy(capsula.matrixWorld).invert().multiply(corpo.matrixWorld);
  const p = corpo.geometry.getAttribute('position');
  const pontos = Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m));
  const maisLonge = (de) => pontos.reduce((a, b) => (b.distanceToSquared(de) > a.distanceToSquared(de) ? b : a));
  const a = maisLonge(pontos[0]);
  const b = maisLonge(a);
  return { meio: a.clone().add(b).multiplyScalar(0.5), comprimento: a.distanceTo(b), eixo: b.clone().sub(a).normalize() };
}

export function criarCapsula({ capsula, corpo, lado, direitaDaTela, cimaDaTela, finalizar }) {
  const { meio, eixo, comprimento } = medirMolde(capsula, corpo);
  const { foco, reflexo } = GEL;
  const u = {
    centro: uniform(new THREE.Vector3()),
    eixo: uniform(new THREE.Vector3(1, 0, 0)),
    deLado: uniform(new THREE.Vector3(0, 1, 0)),
    raio: uniform(1),
    // (O que muda de uma pílula para a outra também entra por fora: assim as duas usam o mesmo programa na placa.)
    luz: uniform(new THREE.Vector3(...GEL.luz[lado])),
    come: uniform(new THREE.Vector3(...GEL.come[lado])),
    cor: uniform(new THREE.Vector3(...GEL.cor[lado])),
    borda: uniform(GEL.borda[lado]),
  };
  const MEIA = (0.5 - RAIO) / RAIO; // meio segmento, em raios
  const macia2 = GEL.macia ** 2;
  const noMeio = Math.sqrt(macia2 + MEIA ** 2) - MEIA;
  const noPolo = Math.sqrt(macia2 + 1) + 1;

  // Em que metade: por comparação. Com sign(), na reserva WebGL uma das pontas sai virada.
  const ladoDe = (v) => select(v.lessThan(0), float(-1), float(1));

  const pele = new THREE.MeshBasicNodeMaterial();
  pele.outputNode = Fn(() => {
    // Tudo em raios, a partir do meio dela.
    const p0 = positionWorld.sub(u.centro).div(u.raio).toVar();
    const y0 = dot(p0, u.eixo).toVar();
    const noEixo = clamp(y0, -MEIA, MEIA);
    const p = u.eixo.mul(noEixo).add(normalize(p0.sub(u.eixo.mul(noEixo)))).toVar();
    // Do lado reto à ponta a curva muda de uma vez, e o que se vê por dentro quebraria ali: a normal vira antes.
    const passaDoReto = abs(y0).sub(MEIA);
    // (Zero no meio dela, onde as duas metades se encontram sem vinco, e um no polo.)
    const daPontaEmN = clamp(passaDoReto.add(sqrt(passaDoReto.mul(passaDoReto).add(macia2))).sub(noMeio).div(noPolo - noMeio), 0, 1).toVar();
    const paraFora = p0.sub(u.eixo.mul(y0));
    const n = normalize(paraFora.div(max(length(paraFora), 1e-4)).mul(sqrt(max(daPontaEmN.mul(daPontaEmN).oneMinus(), 0))).add(u.eixo.mul(ladoDe(y0)).mul(daPontaEmN))).toVar();
    const d = normalize(positionWorld.sub(cameraPosition)).toVar();
    const daLuz = normalize(direitaDaTela.mul(u.luz.x).add(cimaDaTela.mul(u.luz.y)).add(cross(direitaDaTela, cimaDaTela).mul(u.luz.z))).toVar();
    // O olhar entra e dobra; daí à parede de trás: a do cilindro ou, passando dele, a da ponta.
    const t = refract(d, n, float(1 / GEL.dobra)).toVar();
    const pe = dot(p, u.eixo).toVar();
    const te = dot(t, u.eixo).toVar();
    const pv = p.sub(u.eixo.mul(pe)).toVar();
    const tv = t.sub(u.eixo.mul(te)).toVar();
    const a = max(dot(tv, tv), 1e-5);
    const b = dot(pv, tv);
    const noTubo = b.negate().add(sqrt(max(b.mul(b).sub(a.mul(dot(pv, pv).sub(1))), 0))).div(a);
    const y = pe.add(te.mul(noTubo)).toVar();
    const daPonta = p.sub(u.eixo.mul(ladoDe(y).mul(MEIA))).toVar();
    const bp = dot(daPonta, t);
    const naPonta = bp.negate().add(sqrt(max(bp.mul(bp).sub(dot(daPonta, daPonta).sub(1)), 0)));
    const caminho = select(abs(y).lessThanEqual(MEIA), noTubo, naPonta).toVar();
    const saida = p.add(t.mul(caminho)).toVar();
    // A parede de trás, vista pela luz: a volta da ponta começa antes, ao longo do corpo, e o aceso não faz degrau.
    const s = dot(saida, u.eixo).div(MEIA + 1).toVar();
    // E o gel não é perfeito: duas ondas largas, presas a ela, entortam um pouco o que se junta ali.
    const x = s.mul(MEIA + 1);
    const v = dot(saida, u.deLado).toVar();
    const w = dot(saida, cross(u.eixo, u.deLado)).toVar();
    const torto = u.deLado.mul(sin(x.mul(1.7).add(w.mul(2.3)).add(0.6))).add(cross(u.eixo, u.deLado).mul(sin(x.mul(1.1).sub(v.mul(2.9)).add(1.9)))).mul(GEL.onda);
    const nSaida = normalize(saida.sub(u.eixo.mul(dot(saida, u.eixo))).add(u.eixo.mul(s.mul(s).mul(s).mul(GEL.volta))).add(torto));
    // A luz que o gel juntou na parede de trás, do lado oposto ao dela: uma mancha larga e um fio.
    const oposto = max(dot(nSaida, daLuz).negate(), 0).toVar();
    const junta = pow(oposto, foco.larga).mul(foco.forca).add(pow(oposto, foco.fina).mul(foco.fio)).add(GEL.miolo);
    const passa = exp(u.come.mul(caminho.mul(GEL.caminho)).negate());
    // E o eco: a luz de cima, vista na parede de trás, por dentro.
    const eco = pow(max(dot(reflect(t, nSaida), daLuz), 0), 26);
    const deDentro = u.cor.mul(passa).mul(junta.add(passa.mul(eco)));
    // O reflexo: curto, preso à luz. Numa cápsula, ele mora na ponta que olha para o meio caminho entre a luz e o olhar.
    // A luz do reflexo está perto dela: no lado reto, o reflexo dura um trecho, e não a pílula inteira.
    const h = normalize(normalize(daLuz.mul(GEL.perto).sub(p)).sub(d)).toVar();
    const deLado = normalize(cross(h, d)).toVar();
    const deCima = cross(deLado, h);
    const noReflexo = vec2(dot(n, deLado).div(reflexo.alto), dot(n, deCima).div(reflexo.largo));
    const brilho = smoothstep(reflexo.miolo, 1, length(noReflexo)).oneMinus().mul(step(0, dot(n, h))).mul(reflexo.forca);
    // A beirada: o vazio da sala, que clareia para o alto.
    const deFrente = clamp(dot(n, d).negate(), 0, 1);
    const sala = smoothstep(-0.3, 1, dot(reflect(d, n), daLuz));
    const beira = pow(deFrente.oneMinus(), 4).mul(0.94).add(0.03).mul(sala).mul(GEL.beirada);
    // E o fio: na beira oposta à luz, ela escapa sem atravessar o gel.
    const fio = pow(max(dot(n, daLuz).negate(), 0), 2).mul(pow(deFrente.oneMinus(), 3)).mul(u.borda);
    // Na beira a luz passou por pouco gel, mas passou: sem isto a da vermelha sai bege.
    const corDaBeira = u.cor.mul(exp(u.come.mul(-0.6))).toVar();
    return finalizar(
      deDentro
        .add(normalize(corDaBeira).mul(fio))
        .add(vec3(0.92, 0.97, 1).mul(brilho))
        .add(mix(corDaBeira, vec3(1, 1, 1), 0.35).mul(beira)),
    );
  })();

  const malha = new THREE.Mesh(new THREE.CapsuleGeometry(RAIO, 1 - 2 * RAIO, 14, 48).rotateZ(-Math.PI / 2), pele);
  malha.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), eixo);
  malha.position.copy(meio);
  malha.scale.setScalar(comprimento);
  capsula.add(malha);

  return {
    meio,
    eixo,
    tamanho: comprimento * capsula.scale.x,
    nucleo: eixo.clone().multiplyScalar(comprimento * (0.5 - RAIO)),
    // A cada quadro: onde ela está e para onde aponta, no mundo.
    andar() {
      malha.updateWorldMatrix(true, false);
      const { elements: e } = malha.matrixWorld;
      u.eixo.value.set(e[0], e[1], e[2]);
      u.raio.value = u.eixo.value.length() * RAIO;
      u.eixo.value.normalize();
      u.deLado.value.set(e[4], e[5], e[6]).normalize();
      u.centro.value.setFromMatrixPosition(malha.matrixWorld);
    },
  };
}
