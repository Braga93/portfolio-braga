// A queda (B7). A cidade é a do site original (render/cidade/cidade.js): o
// cânion de prédios em que a câmera cai em reta e, só no fim, avança e rola,
// com a rua se torcendo ao longe. Por cima dela, o nosso roteiro: primeiro só
// a cidade; depois o escolhido entra caindo pela borda, e o enxame logo atrás
// dele (GIRO, ESCOLHIDO e CLONES, abaixo), até alcançá-lo no fim, quando o
// portal da cidade cobre a tela (por enquanto, o fim do site). O escolhido, os
// clones e a chuva caem junto com a câmera, na direção em que a cidade passa
// (o grupo "frente" acompanha a câmera e o giro da cidade).
//
// Cores do roteiro (data/cores.js): a cidade sob chuva, na névoa da atmosfera,
// e relâmpagos de vez em quando. O escolhido é a única luz verde
// (VERDE_CODIGO, igual em qualquer roteiro); os clones são sombras escuras.

import * as THREE from 'three/webgpu';
import { lights } from 'three/tsl';
import { criarCamera, criarTrilho } from './trilho.js';
import { criarParticulas } from './particulas.js';
import { criarCidade } from '../cidade/cidade.js';
import { VERDE_CODIGO } from '../../data/cores.js';

// A câmera da cidade, como no original: campo de visão de 60,655 (o mesmo do
// corredor), parada na origem. No fim quem aproxima é o avanço até o portal
// (cidade.js); o zoom nosso que fechava a lente no escolhido saiu (pedido do
// Braga, 2026-11-29).
const FOV_CIDADE = 60.655;

// Roteiro das figuras, em progresso (0 a 1):
// - até ESCOLHIDO[0], só a cidade;
// - o escolhido já está caindo logo além da borda da tela (sempre visível,
//   nunca surge do nada) e entra por ela, freando até parar à frente da câmera
//   em ESCOLHIDO[1]; a luz dele estoura por um instante ao chegar;
// - os clones vêm logo atrás (CLONES), também de fora da borda, numa
//   velocidade média, até ficarem logo acima dele;
// - daí até o fim, o enxame acelera até alcançá-lo.
const ESCOLHIDO = [0.1, 0.42];
const CLONES = [0.12, 0.4];
// Quanto acima eles estão no começo: o bastante para ficarem só um pouco além
// da borda da tela.
const DE_ONDE_CAI_ESCOLHIDO = 18;
// Somado a DISTANCIA_INICIAL. O enxame tem 4 de altura e se espalha para os
// lados e para a câmera; com menos que isto, a ponta dele já aparecia na
// borda antes de qualquer scroll.
const DE_ONDE_CAEM_CLONES = 14;
const trecho = (p, inicio, fim) => Math.min(Math.max((p - inicio) / (fim - inicio), 0), 1);
const QUANTIDADE_CLONES = 120;
const DISTANCIA_INICIAL = 4; // do enxame ao escolhido quando ele acaba de entrar (dentro da tela)
const DISTANCIA_FINAL = 0.45; // encosta no escolhido: o alcança no fim
// Onde fica o escolhido em relação à câmera (à frente e um pouco abaixo).
const LUGAR_ESCOLHIDO = [0, -2.5, -16];
// As figuras e a chuva são encolhidas em volta da câmera: na tela ficam
// iguais, mas o escolhido fica a 6 em vez de 16, à frente do portal (a 10,5) e
// dos prédios que a torção traz para perto (lá ele sumia depois de 0,75).
const ESCALA_FIGURAS = 6 / 16;
// A que distância da câmera as figuras ficam (6): a cidade usa para saber
// quanto elas inclinam enquanto a câmera gira (cidade.js, GIRO).
const FUNDO_FIGURAS = -LUGAR_ESCOLHIDO[2] * ESCALA_FIGURAS;

// Quanto passam do branco: só o que passa de 1 vaza em bloom (pos/cadeia.js).
const FORCA_ESCOLHIDO = 6;
// Relâmpagos: no máximo um por ciclo, com dois clarões em menos de 0,6 s.
const CICLO_RELAMPAGO = 7; // segundos

// Números pseudoaleatórios fixos, para a cena ser igual a cada carga.
function sorteador(semente) {
  let s = semente;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Um clarão: sobe e desce em "duracao" segundos a partir de "inicio".
function clarao(t, inicio, duracao) {
  const x = (t - inicio) / duracao;
  return x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0;
}

// Força do relâmpago no instante t, de 0 a 1. Um ciclo em cada três fica sem.
function relampago(t) {
  const ciclo = Math.floor(t / CICLO_RELAMPAGO);
  const sorte = (Math.sin(ciclo * 12.9898) * 43758.5453) % 1;
  const acaso = Math.abs(sorte);
  if (acaso < 0.33) return 0;
  const inicio = 1 + acaso * (CICLO_RELAMPAGO - 2.5);
  const d = t - ciclo * CICLO_RELAMPAGO;
  return Math.max(clarao(d, inicio, 0.09), 0.6 * clarao(d, inicio + 0.2, 0.14));
}

export function criarQueda({ recursos = {} } = {}) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color();
  const cidade = criarCidade(recursos.cidade);
  // A névoa por distância do original (de 4,5 a 34 da cena).
  cena.fog = new THREE.Fog(new THREE.Color(), cidade?.nevoa.perto ?? 4.5, cidade?.nevoa.longe ?? 34);
  if (cidade) cena.add(cidade.grupo);

  const sortear = sorteador(7);
  const matriz = new THREE.Matrix4();
  const escala = new THREE.Vector3();
  const posicao = new THREE.Vector3();
  const rotacao = new THREE.Quaternion();

  // O que cai junto com a câmera: o escolhido, o enxame e a chuva.
  const frente = new THREE.Group();
  frente.scale.setScalar(ESCALA_FIGURAS);
  cena.add(frente);
  const luzFigura = new THREE.HemisphereLight('#ffffff', '#000000', 1.4);
  frente.add(luzFigura);

  // O escolhido acende: é a única luz verde da cena.
  const corEscolhido = new THREE.Color(VERDE_CODIGO);
  const escolhido = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.18, 0.5, 4, 8),
    new THREE.MeshBasicNodeMaterial({ color: corEscolhido.clone().multiplyScalar(FORCA_ESCOLHIDO) }),
  );
  // Depois do portal, que é desenhado por cima da cidade (cidade.js).
  escolhido.renderOrder = 20;
  frente.add(escolhido);

  // Posição de cada clone em relação ao centro do enxame.
  const enxame = new THREE.InstancedMesh(
    new THREE.CapsuleGeometry(0.14, 0.4, 4, 8),
    new THREE.MeshLambertNodeMaterial(),
    QUANTIDADE_CLONES,
  );
  const relativas = Array.from({ length: QUANTIDADE_CLONES }, () => {
    const raio = Math.sqrt(sortear()) * 2.2;
    const angulo = sortear() * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angulo) * raio, sortear() * 4, Math.sin(angulo) * raio * 0.6);
  });
  // A luz das figuras só acende o enxame (a cidade tem o sol e o ambiente).
  enxame.material.lightsNode = lights([luzFigura]);
  // As posições mudam a cada quadro, então a esfera de recorte calculada
  // na primeira vez ficaria errada.
  enxame.frustumCulled = false;
  enxame.renderOrder = 20;
  frente.add(enxame);

  // A chuva cai em volta do escolhido, numa caixa que cai com ele.
  const chuva = criarParticulas({
    quantidade: 3200,
    caixa: [28, 30, 30],
    velocidade: [0, -24, 0],
    largura: 0.018,
    comprimento: 0.7,
    opacidade: 0.32,
    semente: 1,
  });
  chuva.malha.frustumCulled = false;
  chuva.malha.renderOrder = 20;
  frente.add(chuva.malha);

  const camera = criarCamera();
  const posicionar = criarTrilho({
    posicoes: [
      [0, 0, 0],
      [0, 0, 0],
    ],
    alvos: [
      [0, 0, -1],
      [0, 0, -1],
    ],
    fov: [
      [0, FOV_CIDADE],
      [1, FOV_CIDADE],
    ],
  });

  const corFundo = new THREE.Color();
  const corNevoa = new THREE.Color();
  const corPico = new THREE.Color();
  let tons = null;

  function atualizar(segundos, progresso, estado) {
    const movimento = estado.reduzirMovimento ? 0 : 1;
    const { noite = 0, giro = 0 } = cidade
      ? cidade.atualizar(progresso, segundos, camera, estado.reduzirMovimento, FUNDO_FIGURAS)
      : {};

    // As figuras acompanham a câmera; o giro delas vem da cidade (o da câmera
    // menos o que a rua torce onde elas estão).
    frente.position.copy(camera.position);
    frente.quaternion.copy(camera.quaternion);
    frente.rotateZ(giro);
    const [lx, ly, lz] = LUGAR_ESCOLHIDO;

    // O escolhido cai de fora da borda: rápido ao entrar, freando ao chegar.
    // A luz dele estoura quando chega.
    const chegada = 1 - (1 - trecho(progresso, ...ESCOLHIDO)) ** 2;
    escolhido.position.set(lx, ly + DE_ONDE_CAI_ESCOLHIDO * (1 - chegada), lz);
    escolhido.rotation.z = Math.sin(segundos * 2) * 0.2 * movimento;
    const estouro = Math.sin(Math.PI * trecho(progresso, ESCOLHIDO[1] - 0.03, ESCOLHIDO[1] + 0.07));
    escolhido.material.color.copy(corEscolhido).multiplyScalar(FORCA_ESCOLHIDO * (1 + 1.5 * estouro));

    // Os clones entram logo depois, de fora da borda, em velocidade média; e
    // depois aceleram até alcançá-lo (a mesma curva do escolhido).
    const descida = DE_ONDE_CAEM_CLONES * (1 - trecho(progresso, ...CLONES)) ** 2;
    const aproximacao = trecho(progresso, CLONES[1], 1) ** 1.5;
    const distancia = descida + DISTANCIA_INICIAL + (DISTANCIA_FINAL - DISTANCIA_INICIAL) * aproximacao;
    rotacao.identity();
    escala.set(1, 1, 1);
    relativas.forEach((relativa, i) => {
      const balanco = Math.sin(segundos * 3 + i) * 0.08 * movimento;
      posicao.set(lx + relativa.x + balanco, ly + distancia + relativa.y, lz + relativa.z);
      enxame.setMatrixAt(i, matriz.compose(posicao, rotacao, escala));
    });
    enxame.instanceMatrix.needsUpdate = true;

    chuva.centro.set(lx, ly, lz + 11);
    chuva.atualizar(segundos, estado.reduzirMovimento);

    // O céu e a névoa do original, indo para a noite; com reduzir movimento,
    // sem relâmpagos.
    const luz = estado.reduzirMovimento ? 0 : relampago(segundos);
    if (tons) {
      corFundo.copy(tons.ceuDia).lerp(tons.ceuNoite, noite);
      corNevoa.copy(tons.nevoaDia).lerp(tons.nevoaNoite, noite);
    }
    cena.background.copy(corFundo).lerp(corPico, 0.14 * luz);
    cena.fog.color.copy(corNevoa).lerp(corPico, 0.14 * luz);
    luzFigura.intensity = 1.4 * (1 + 2.2 * luz);
    chuva.forca.value = 0.32 * (1 + 1.5 * luz);
  }

  function pintar(paleta) {
    const { cores } = paleta;
    const sombra = new THREE.Color(cores.sombra);
    const recorte = new THREE.Color(cores.recorte);
    corPico.set(cores.pico);
    if (cidade) tons = cidade.pintar(paleta);
    luzFigura.color.copy(recorte);
    luzFigura.groundColor.copy(sombra);
    enxame.material.color.copy(sombra).lerp(recorte, 0.12);
    chuva.cor.copy(recorte);
  }

  return { cena, camera, posicionar, atualizar, pintar };
}
