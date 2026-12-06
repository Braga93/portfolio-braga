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
//
// Os clones (F2b do plano, docs/queda/Plano da queda.md) são uma massa só:
// dezenove corpos com esqueleto, animados no Blender (tools/queda_massa.py) em
// dois clipes de public/queda/massa.glb. O da história é levado pela rolagem e
// o laço de dentro, pelo relógio. O enxame da F2 fica guardado como saída da
// F2b e se troca no ?debug: planos com os quadros do nado num atlas
// (tools/queda_atlas.py: public/queda/clones.webp e quadros.json). Sem a massa
// e sem o atlas, voltam as cápsulas provisórias.

import * as THREE from 'three/webgpu';
import {
  attribute,
  float,
  floor,
  lights,
  max,
  mix,
  mod,
  normalViewGeometry,
  sRGBTransferEOTF,
  sRGBTransferOETF,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
} from 'three/tsl';
import { criarCamera, criarTrilho } from './trilho.js';
import { criarParticulas } from './particulas.js';
import { criarCidade } from '../cidade/cidade.js';
import { amortecer, criarRelogio } from '../animacao/amortecer.js';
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

// Os planos dos clones: 2 m por unidade do grupo "frente", como no animatic
// da F1 (tools/queda_animatic.py).
const METROS_POR_UNIDADE = 2;
// O relógio dos ciclos dos clones, trocado no ?debug (o Braga escolhe na F2):
// - A · relógio: o ciclo anda sozinho, no qps do atlas;
// - B · rolagem: o quadro vem da posição da rolagem (QUADROS_POR_TELA por
//   tela); para quando a rolagem para e anda para trás quando ela sobe;
// - C · vento: o relógio nunca para e acelera com a velocidade da rolagem,
//   até TETO_VENTO vezes a uma tela por segundo, amortecido em TAU_VENTO.
// Com reduzir movimento (e na captura "parada"), cada clone fica parado no
// quadro da sua fase. Só o ciclo muda de relógio: posições e roteiro seguem o
// progresso.
const RELOGIOS = ['A', 'B', 'C'];
const QUADROS_POR_TELA = 30;
const TETO_VENTO = 2;
const TAU_VENTO = 0.3; // segundos
// A luz de trás (o canal B do atlas), trocada no ?debug:
// - "animatic": como no animatic aprovado na F1, o canal B soma LUZ_DE_TRAS da
//   cor de recorte o tempo todo e, no relâmpago, sobe até 1 na cor de pico;
// - "plano": como o plano escreve, o canal B soma a cor de recorte vezes a
//   força do relâmpago (fora dele, o clone é só sombra);
// - "forte": a do animatic com a força cheia o tempo todo. Entrou na F2b para
//   comparar: contra os prédios escuros, de 0,60 em diante, a massa só se lê
//   pelo fio de luz de trás.
const LUZES = ['animatic', 'plano', 'forte'];
const LUZ_DE_TRAS = 0.55;
// Na massa a luz de trás se calcula no site, com os mesmos três sóis que a
// gravaram nos quadros da F1 (tools/queda_poses.py): dois de trás, um de cada
// lado, e um de cima. "para" aponta da figura para o sol, no quadro das
// figuras (x para a direita, y para cima, z para a câmera); "forca" é a do sol
// no Blender dividida por π, que é o que uma superfície fosca devolve.
const SOIS_DE_TRAS = [
  { para: [-0.64, 0.2, -0.77], forca: 3 / Math.PI },
  { para: [0.64, 0.2, -0.77], forca: 3 / Math.PI },
  { para: [0, 0.94, -0.35], forca: 2.5 / Math.PI },
];
// Os clones, trocados no ?debug: a massa da F2b ou o enxame em atlas da F2.
const QUAIS_CLONES = ['massa', 'atlas'];
// Cada clone mergulha de cabeça para o escolhido, com um desvio de até 14°.
const DESVIO = THREE.MathUtils.degToRad(14);
const EIXO_Z = new THREE.Vector3(0, 0, 1);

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

// Os clones como planos instanciados, todos com o atlas do nado. Cada
// instância tem o seu "jeito": a fase no ciclo (de 0 ao número de quadros,
// contínua, para os clones não trocarem de quadro juntos) e o espelho (0 ou
// 1). O atlas guarda a luz de trás multiplicada pelo alfa (tools/queda_atlas.py);
// o shader divide de volta. As cores são em sRGB, como no animatic, e viram
// lineares no fim.
function criarPlanos(bitmap, dados, quantidade) {
  const { largura, altura, celula, colunas, sequencias } = dados;
  const nado = sequencias.nado;
  const atlas = new THREE.Texture(bitmap);
  atlas.colorSpace = THREE.NoColorSpace; // as contas de cor são em sRGB
  atlas.flipY = false; // a linha de cima do atlas é v = 0
  atlas.needsUpdate = true;

  const lado = nado.metros / METROS_POR_UNIDADE;
  const geometria = new THREE.PlaneGeometry(lado, lado);
  // A âncora (o abdômen) fica na origem: o meio da célula está "centro" acima.
  geometria.translate(0, nado.centro[1] * lado, 0);
  const jeito = new THREE.InstancedBufferAttribute(new Float32Array(quantidade * 2), 2);
  geometria.setAttribute('jeito', jeito);

  const u = {
    quadro: uniform(0),
    corClone: uniform(new THREE.Color()),
    corTras: uniform(new THREE.Color()),
    forca: uniform(LUZ_DE_TRAS),
  };
  const deCadaUm = attribute('jeito', 'vec2');
  const lugar = floor(mod(u.quadro.add(deCadaUm.x), nado.quadros)).add(nado.inicio);
  // O espelho troca só o u: a âncora está no meio da célula na horizontal.
  const s = mix(uv().x, float(1).sub(uv().x), deCadaUm.y);
  // Meio texel para dentro, para o filtro não pegar a célula vizinha.
  const naCelula = vec2(s, float(1).sub(uv().y)).mul(celula - 1).add(0.5);
  const ponto = vec2(mod(lugar, colunas), floor(lugar.div(colunas))).mul(celula).add(naCelula);
  const amostra = texture(atlas, ponto.div(vec2(largura, altura)));
  const tras = amostra.b.div(max(amostra.a, 1 / 255));

  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, alphaTest: 0.02 });
  material.colorNode = sRGBTransferEOTF(u.corClone.add(u.corTras.mul(tras.mul(u.forca))).clamp(0, 1));
  material.opacityNode = amostra.a;
  return { malha: new THREE.InstancedMesh(geometria, material, quantidade), jeito, u, nado };
}

// A massa de clones do GLB (tools/gerar_massa.mjs): os corpos em metros, com o
// escolhido na origem, e dois clipes que não tocam nos mesmos ossos. Cada um
// tem o seu misturador: o da história vai ao quadro que o progresso pede (os
// marcos vêm nos extras da cena) e o do laço segue o relógio. O material é um
// só para todos: a cor do clone e a luz de trás, na mesma conta dos planos.
function criarMassa(modelo) {
  const numeros = modelo?.scene?.userData.massa;
  const laco = modelo && THREE.AnimationClip.findByName(modelo.animations, 'laco');
  const historia = modelo && THREE.AnimationClip.findByName(modelo.animations, 'historia');
  if (!numeros || !laco || !historia) return null;
  const grupo = modelo.scene;
  grupo.scale.setScalar(1 / METROS_POR_UNIDADE);

  const u = {
    corClone: uniform(new THREE.Color()),
    corTras: uniform(new THREE.Color()),
    forca: uniform(LUZ_DE_TRAS),
    sois: SOIS_DE_TRAS.map(() => uniform(new THREE.Vector3())),
  };
  let tras = float(0);
  SOIS_DE_TRAS.forEach(({ forca }, k) => {
    tras = tras.add(max(normalViewGeometry.dot(u.sois[k]), 0).mul(forca));
  });
  // No atlas a luz de trás vem gravada com a curva sRGB do render; aqui ela é
  // calculada em linear, então passa pela mesma curva antes de entrar na conta.
  const gravada = sRGBTransferOETF(vec3(tras.clamp(0, 1))).x;
  const material = new THREE.MeshBasicNodeMaterial();
  material.colorNode = sRGBTransferEOTF(u.corClone.add(u.corTras.mul(gravada.mul(u.forca))).clamp(0, 1));
  grupo.traverse((objeto) => {
    if (!objeto.isMesh) return;
    objeto.material = material;
    // As posições saem dos ossos a cada quadro: a esfera de recorte da malha
    // em descanso não vale.
    objeto.frustumCulled = false;
    objeto.renderOrder = 20;
  });

  const misturaLaco = new THREE.AnimationMixer(grupo);
  misturaLaco.clipAction(laco).play();
  const misturaHistoria = new THREE.AnimationMixer(grupo);
  misturaHistoria.clipAction(historia).play();
  const { fps, marcos } = numeros;
  const duracaoLaco = numeros.laco / fps;
  let quadroPosto = -1;
  let lacoPosto = -1;

  // O quadro da história no progresso p: reto entre os marcos.
  function quadroDaHistoria(p) {
    if (p <= marcos[0][0]) return marcos[0][1];
    for (let i = 1; i < marcos.length; i += 1) {
      if (p <= marcos[i][0]) {
        const [p0, q0] = marcos[i - 1];
        return q0 + (marcos[i][1] - q0) * trecho(p, p0, marcos[i][0]);
      }
    }
    return marcos[marcos.length - 1][1];
  }

  return {
    grupo,
    u,
    // "giro" é a inclinação das figuras na tela: a luz de trás inclina junto,
    // como nos quadros do atlas. Com "parado", o laço fica no primeiro quadro.
    atualizar(progresso, segundos, giro, parado) {
      // Só quando muda (a rolagem parada não refaz a pose), e sem chegar ao
      // fim do clipe, que voltaria ao quadro 0.
      const quadro = Math.min(quadroDaHistoria(progresso), numeros.historia - 0.01);
      if (quadro !== quadroPosto) {
        misturaHistoria.setTime(quadro / fps);
        quadroPosto = quadro;
      }
      const tempo = parado ? 0 : segundos % duracaoLaco;
      if (tempo !== lacoPosto) {
        misturaLaco.setTime(tempo);
        lacoPosto = tempo;
      }
      const c = Math.cos(giro);
      const s = Math.sin(giro);
      for (let k = 0; k < SOIS_DE_TRAS.length; k += 1) {
        const [x, y, z] = SOIS_DE_TRAS[k].para;
        u.sois[k].value.set(x * c - y * s, x * s + y * c, z);
      }
    },
  };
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
  const relativas = Array.from({ length: QUANTIDADE_CLONES }, () => {
    const raio = Math.sqrt(sortear()) * 2.2;
    const angulo = sortear() * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angulo) * raio, sortear() * 4, Math.sin(angulo) * raio * 0.6);
  });
  const dados = recursos['queda-quadros']?.clones;
  const planos =
    recursos['queda-clones'] && dados?.sequencias?.nado
      ? criarPlanos(recursos['queda-clones'], dados, QUANTIDADE_CLONES)
      : null;
  let enxame;
  let luzFigura = null;
  if (planos) {
    enxame = planos.malha;
  } else {
    // Sem o atlas: as cápsulas provisórias, acesas só pela luz das figuras
    // (a cidade tem o sol e o ambiente).
    luzFigura = new THREE.HemisphereLight('#ffffff', '#000000', 1.4);
    frente.add(luzFigura);
    enxame = new THREE.InstancedMesh(
      new THREE.CapsuleGeometry(0.14, 0.4, 4, 8),
      new THREE.MeshLambertNodeMaterial(),
      QUANTIDADE_CLONES,
    );
    enxame.material.lightsNode = lights([luzFigura]);
  }
  // De trás para a frente (o mais longe da câmera primeiro): os planos são
  // transparentes e saem na ordem das instâncias. A profundidade de cada clone
  // no grupo não muda, então a ordem vale para a seção toda.
  const ordem = relativas.map((_, i) => i).sort((a, b) => relativas[a].z - relativas[b].z);
  // Fase, espelho e desvio de cada clone, de um sorteio próprio (o das
  // posições continua o mesmo de antes).
  const sortearJeito = sorteador(11);
  const jeitos = relativas.map(() => ({
    fase: sortearJeito() * (planos?.nado.quadros ?? 1),
    espelho: sortearJeito() < 0.5 ? 1 : 0,
    desvio: (sortearJeito() * 2 - 1) * DESVIO,
  }));
  if (planos) ordem.forEach((i, k) => planos.jeito.setXY(k, jeitos[i].fase, jeitos[i].espelho));
  // As posições mudam a cada quadro, então a esfera de recorte calculada
  // na primeira vez ficaria errada.
  enxame.frustumCulled = false;
  enxame.renderOrder = 20;
  frente.add(enxame);

  // A massa fica no lugar do escolhido: o clipe da história traz a altura dela
  // acima dele.
  const massa = criarMassa(recursos['queda-massa']);
  if (massa) {
    massa.grupo.position.set(...LUGAR_ESCOLHIDO);
    frente.add(massa.grupo);
  }
  // Quem recebe a cor do clone e a luz de trás.
  const pintados = [planos?.u, massa?.u].filter(Boolean);

  // Opções de teste (painel ?debug): os clones, o relógio dos ciclos do atlas
  // e a luz de trás.
  const opcoes = { clones: massa ? 'massa' : 'atlas', relogio: 'A', luz: 'animatic' };
  function ajustar(novas = {}) {
    if (QUAIS_CLONES.includes(novas.clones) && (massa || novas.clones === 'atlas')) opcoes.clones = novas.clones;
    if (RELOGIOS.includes(novas.relogio)) opcoes.relogio = novas.relogio;
    if (LUZES.includes(novas.luz)) opcoes.luz = novas.luz;
  }

  // O quadro do ciclo dos clones (ver RELOGIOS), fracionário: o shader soma a
  // fase de cada um e arredonda para baixo. O relógio C anda sempre, para a
  // troca no ?debug não saltar.
  const dtDe = criarRelogio();
  let vento = 1; // quantas vezes o qps o relógio C anda agora
  let cicloVento = 0;
  function quadroDoCiclo(segundos, estado, dt) {
    const { qps, quadros } = planos.nado;
    const { posicao: rolado = 0, telas = 0, velocidade = 0 } = estado.scroll;
    // A altura da tela em px, exata: telas é a posição dividida por ela.
    const alturaTela = telas > 0 ? rolado / telas : 0;
    const rapidez = alturaTela > 0 ? Math.min(Math.abs(velocidade) / alturaTela, 1) : 0;
    vento = amortecer(vento, 1 + (TETO_VENTO - 1) * rapidez, TAU_VENTO, dt);
    cicloVento = (cicloVento + dt * qps * vento) % quadros;
    if (estado.reduzirMovimento) return 0;
    if (opcoes.relogio === 'B') return (telas * QUADROS_POR_TELA) % quadros;
    if (opcoes.relogio === 'C') return cicloVento;
    return (segundos * qps) % quadros;
  }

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
  // A cor de recorte e a de pico em sRGB, para a luz de trás dos clones.
  const recorteSrgb = new THREE.Color();
  const picoSrgb = new THREE.Color();
  const corTras = new THREE.Color();
  let tons = null;

  function atualizar(segundos, progresso, estado) {
    const dt = dtDe(segundos);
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

    // Os clones: a massa ou, se ela não veio (ou pelo ?debug), o enxame.
    const comMassa = Boolean(massa) && opcoes.clones === 'massa';
    if (massa) massa.grupo.visible = comMassa;
    enxame.visible = !comMassa;
    if (comMassa) {
      massa.atualizar(progresso, segundos, giro, estado.reduzirMovimento);
    } else {
      // O enxame entra logo depois do escolhido, de fora da borda, em velocidade
      // média; e depois acelera até alcançá-lo (a mesma curva do escolhido).
      const descida = DE_ONDE_CAEM_CLONES * (1 - trecho(progresso, ...CLONES)) ** 2;
      const aproximacao = trecho(progresso, CLONES[1], 1) ** 1.5;
      const distancia = descida + DISTANCIA_INICIAL + (DISTANCIA_FINAL - DISTANCIA_INICIAL) * aproximacao;
      rotacao.identity();
      escala.set(1, 1, 1);
      for (let k = 0; k < ordem.length; k += 1) {
        const i = ordem[k];
        const relativa = relativas[i];
        const balanco = Math.sin(segundos * 3 + i) * 0.08 * movimento;
        posicao.set(lx + relativa.x + balanco, ly + distancia + relativa.y, lz + relativa.z);
        // O alto do quadro (a cabeça) aponta para o escolhido: mergulham de cabeça.
        if (planos) {
          const angulo = Math.atan2(ly - posicao.y, lx - posicao.x) - Math.PI / 2 + jeitos[i].desvio;
          rotacao.setFromAxisAngle(EIXO_Z, angulo);
        }
        enxame.setMatrixAt(k, matriz.compose(posicao, rotacao, escala));
      }
      enxame.instanceMatrix.needsUpdate = true;
      if (planos) planos.u.quadro.value = quadroDoCiclo(segundos, estado, dt);
    }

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
    const doPlano = opcoes.luz === 'plano';
    corTras.copy(recorteSrgb);
    if (!doPlano) corTras.lerp(picoSrgb, luz);
    for (let k = 0; k < pintados.length; k += 1) {
      pintados[k].forca.value = doPlano ? luz : opcoes.luz === 'forte' ? 1 : LUZ_DE_TRAS + (1 - LUZ_DE_TRAS) * luz;
      pintados[k].corTras.value.copy(corTras);
    }
    if (luzFigura) luzFigura.intensity = 1.4 * (1 + 2.2 * luz);
    chuva.forca.value = 0.32 * (1 + 1.5 * luz);
  }

  function pintar(paleta) {
    const { cores } = paleta;
    const sombra = new THREE.Color(cores.sombra);
    const recorte = new THREE.Color(cores.recorte);
    corPico.set(cores.pico);
    if (cidade) tons = cidade.pintar(paleta);
    // Em sRGB, como no animatic: o clone é a sombra com 12% do recorte.
    recorteSrgb.set(cores.recorte).convertLinearToSRGB();
    picoSrgb.set(cores.pico).convertLinearToSRGB();
    pintados.forEach((u) => u.corClone.value.set(cores.sombra).convertLinearToSRGB().lerp(recorteSrgb, 0.12));
    if (luzFigura) {
      luzFigura.color.copy(recorte);
      luzFigura.groundColor.copy(sombra);
      enxame.material.color.copy(sombra).lerp(recorte, 0.12);
    }
    chuva.cor.copy(recorte);
  }

  return { cena, camera, posicionar, atualizar, pintar, ajustar, opcoes };
}
