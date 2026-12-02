// ENSAIO da queda (B7, etapa 1 do plano "Cinematografia da queda e bonecos").
// Só entra com ?ensaio na URL (gerenciador.js); sem isso, a queda é a de
// queda.js, intacta. Aqui se testam os tempos, os caminhos e a forma da
// pirâmide com bonecos de cápsulas, antes de qualquer modelo novo. A cidade,
// a chuva e o céu são os mesmos de queda.js.
//
// O que vem das referências aprovadas (aba "Etapa 0 — Referências" do plano):
// - o escolhido entra girando, rola junto com a rua e, antes dos "quase",
//   entra num giro chato que acelera até uma volta por segundo, com o eixo no
//   abdômen e os braços abertos pela força (o salto do Red Bull Stratos);
// - ao ser pego, para de girar e se fecha (O Juízo Final, Michelangelo);
// - os clones são uma massa viva de mãos que já chega formada, densa como
//   carne, fluida, toda ela tentando alcançá-lo (correção de 30/11 na aba
//   "Coreografia dos clones"; a pirâmide de camadas ficou só na reserva);
// - o movimento da ponta corre até a base com atraso, como uma onda (a
//   revoada de estorninhos), e a pirâmide pende na diagonal (Rubens);
// - nos "quase", a ponta se estica, erra, um clone é arremessado e a
//   pirâmide se refaz;
// - o relâmpago é feito de golpes curtos, de 20 a 50 ms (NOAA, HyperPhysics);
// - no clímax, a luz dele pisca três vezes, cada vez mais fraca e mais curta,
//   e apaga em 0,90; um relâmpago cai no alcance (0,80), não no apagar.

import * as THREE from 'three/webgpu';
import { lights } from 'three/tsl';
import { criarCamera, criarTrilho } from './trilho.js';
import { criarParticulas } from './particulas.js';
import { criarCidade } from '../cidade/cidade.js';
import { VERDE_CODIGO } from '../../data/cores.js';

const FOV_CIDADE = 60.655;
const ESCALA_FIGURAS = 6 / 16;
const LUGAR_ESCOLHIDO = [0, -2.5, -16];
const FORCA_ESCOLHIDO = 6;

// Os momentos da decupagem (em progresso da seção).
const ESCOLHIDO = [0.1, 0.42]; // entra e freia
const CLONES = [0.12, 0.4]; // entram espalhados e fecham a pirâmide
const GIRO_CHATO = [0.6, 0.79]; // o giro sem controle acelera
const QUASE = [0.65, 0.71, 0.77]; // a ponta erra por pouco
const ALCANCE = 0.8; // a primeira mão
const PISCAS = 0.86; // a luz luta
const APAGA = 0.9; // a luz apaga
// Relâmpagos marcados: o enxame inteiro pela primeira vez, as silhuetas
// congeladas no meio dos "quase" e o alcance.
const RELAMPAGOS = [0.3, 0.71, ALCANCE];

const DE_ONDE_CAI_ESCOLHIDO = 18;
const DE_ONDE_CAEM_CLONES = 14;
const DISTANCIA_INICIAL = 4;
const DISTANCIA_FINAL = 0.45;

// O enxame gravado no Blender (public/queda/enxame.glb, tools/gerar_enxame.mjs,
// de tools/clone_massa_ensaio.py): a massa viva de mãos, 20 clones com
// esqueleto e a coreografia inteira quadro a quadro: desce já formada,
// escala-se e estende os braços para ele, investe e erra (ele foge), e no
// fim o agarra e se fecha em volta. O scroll escolhe o quadro: cada marco da
// decupagem cai no quadro em que a gravação o faz. Sem o arquivo, volta a
// pirâmide de cápsulas abaixo (a forma antiga, só como reserva).
const MARCOS_ENXAME = [
  [CLONES[0], 0],
  [CLONES[1], 130],
  [QUASE[0], 250],
  [QUASE[1], 300],
  [QUASE[2], 345],
  [ALCANCE, 375],
  [0.88, 420],
  [APAGA, 440],
];
// Metros do Blender para as unidades daqui: o escolhido provisório do ensaio
// (1,8 m) fica do tamanho do de cápsulas (0,9), e os clones (1,85 m) também.
const ESCALA_ENXAME = 0.5;

// A pirâmide: CAMADAS camadas triangulares (1, 3, 6...), ESPACO entre
// vizinhos, ALTURA_CAMADA entre camadas; pende INCLINA para o lado por unidade
// de altura; a onda leva ATRASO segundos de uma camada à seguinte.
const CAMADAS = 8;
const ESPACO = 0.55;
const ALTURA_CAMADA = 0.5;
const INCLINA = 0.3;
const ATRASO = 0.14;
const ARREMESSADOS = QUASE.length;

const trecho = (p, inicio, fim) => Math.min(Math.max((p - inicio) / (fim - inicio), 0), 1);
const suave = (x) => x * x * (3 - 2 * x);
const sino = (p, centro, meia) => Math.sin(Math.PI * trecho(p, centro - meia, centro + meia));

// O quadro da gravação em que o enxame está, no progresso p (reto entre os
// marcos).
function quadroDoEnxame(p) {
  if (p <= MARCOS_ENXAME[0][0]) return MARCOS_ENXAME[0][1];
  for (let i = 1; i < MARCOS_ENXAME.length; i += 1) {
    const [p1, q1] = MARCOS_ENXAME[i];
    if (p <= p1) {
      const [p0, q0] = MARCOS_ENXAME[i - 1];
      return q0 + (q1 - q0) * trecho(p, p0, p1);
    }
  }
  return MARCOS_ENXAME[MARCOS_ENXAME.length - 1][1];
}

// O enxame do GLB: a casca (clones com esqueleto) e o miolo (instâncias) na
// mesma escala e com o mesmo tipo de luz dos de cápsulas, e um misturador
// com as animações (uma por corpo) que o scroll leva ao quadro certo. As
// fugas do escolhido vêm dos extras da cena.
function montarEnxame(modelo, luz, claro) {
  if (!modelo?.scene || !modelo.animations?.length) return null;
  const grupo = modelo.scene;
  grupo.scale.setScalar(ESCALA_ENXAME);
  const materiais = new Map();
  grupo.traverse((objeto) => {
    if (!objeto.isMesh) return;
    objeto.frustumCulled = false;
    objeto.renderOrder = 20;
    const original = objeto.material;
    if (!materiais.has(original.name)) {
      const material = claro
        ? new THREE.MeshBasicNodeMaterial()
        : new THREE.MeshStandardNodeMaterial({ roughness: original.roughness, metalness: 0 });
      if (!claro) material.lightsNode = lights([luz]);
      materiais.set(original.name, { material, cor: original.color.clone(), pele: original.name.includes('pele') });
    }
    objeto.material = materiais.get(original.name).material;
  });
  // O miolo da massa: os vazios "miolo-NN" trazem a posição e o giro de cada
  // corpo de dentro, e a malha parada "miolo-corpo-*" (a pose do mergulho,
  // com a pele aplicada) vira instâncias que seguem os vazios: 80 corpos
  // pelo preço de 3 malhas.
  const vazios = [];
  const corposMiolo = [];
  grupo.traverse((objeto) => {
    if (/^miolo-\d+$/.test(objeto.name)) vazios.push(objeto);
    else if (objeto.isMesh && objeto.name.startsWith('miolo-corpo')) corposMiolo.push(objeto);
  });
  const instancias = corposMiolo.map((corpo) => {
    const instancia = new THREE.InstancedMesh(corpo.geometry, corpo.material, vazios.length);
    instancia.frustumCulled = false;
    instancia.renderOrder = 20;
    corpo.removeFromParent();
    grupo.add(instancia);
    return instancia;
  });
  const misturador = new THREE.AnimationMixer(grupo);
  modelo.animations.forEach((clipe) => misturador.clipAction(clipe).play());
  const { fps = 30, quadros = 440, fugas = [] } = grupo.userData.enxame ?? {};
  return {
    grupo,
    materiais: [...materiais.values()],
    // Leva os clones ao quadro (sem passar do último, que é onde ficam) e
    // pousa as instâncias do miolo onde os vazios estão.
    irPara(quadro) {
      misturador.setTime(Math.min(quadro, quadros - 0.01) / fps);
      vazios.forEach((vazio, k) => {
        vazio.updateMatrix();
        instancias.forEach((instancia) => instancia.setMatrixAt(k, vazio.matrix));
      });
      instancias.forEach((instancia) => {
        instancia.instanceMatrix.needsUpdate = true;
      });
    },
    // Quanto o escolhido já fugiu para o lado no quadro (nas unidades daqui).
    fuga(quadro) {
      return fugas.reduce((soma, [de, ate, quanto]) => soma + quanto * suave(trecho(quadro, de, ate)), 0) * ESCALA_ENXAME;
    },
  };
}

function sorteador(semente) {
  let s = semente;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Um relâmpago de verdade: golpes curtos (20 a 50 ms entre eles), cada um
// caindo depressa. d: segundos desde o começo.
const GOLPES = [
  [0, 1],
  [0.05, 0.6],
  [0.09, 0.85],
  [0.16, 0.45],
];
function relampago(d) {
  if (d < 0 || d > 0.5) return 0;
  return GOLPES.reduce((soma, [quando, forca]) => {
    const x = d - quando;
    return x < 0 ? soma : Math.max(soma, forca * Math.exp(-x / 0.022));
  }, 0);
}

// Os de fundo, fracos, em ciclos de 7 s (um em três fica sem), como antes.
const CICLO = 7;
function relampagoDeFundo(t) {
  const ciclo = Math.floor(t / CICLO);
  const acaso = Math.abs((Math.sin(ciclo * 12.9898) * 43758.5453) % 1);
  if (acaso < 0.33) return 0;
  return 0.5 * relampago(t - ciclo * CICLO - (1 + acaso * (CICLO - 2.5)));
}

// A luz do escolhido no clímax, d segundos depois de PISCAS: três voltas,
// cada uma mais fraca e mais curta, e depois nada.
const VOLTAS = [
  [0, 0.35, 1],
  [0.5, 0.75, 0.6],
  [0.95, 1.07, 0.3],
];
function luzQueLuta(d) {
  const volta = VOLTAS.find(([de, ate]) => d >= de && d < ate);
  return volta ? volta[2] : 0;
}

// O boneco de cápsulas, com a origem no abdômen e a cabeça para +y.
const CORPO = {
  tronco: { raio: 0.085, comprimento: 0.2, centro: [0, 0.12, 0] },
  cabeca: { raio: 0.065, centro: [0, 0.39, 0] },
  braco: { raio: 0.032, comprimento: 0.26, ombro: [0.11, 0.27, 0] },
  perna: { raio: 0.042, comprimento: 0.33, quadril: [0.05, -0.04, 0] },
};

// Desenha "quantidade" bonecos com instâncias: um tronco, uma cabeça, dois
// braços e duas pernas cada. pousar(i, corpo, pose): corpo é a matriz do
// abdômen; pose dá a direção de cada membro (no espaço do corpo) e a
// largura dos ombros.
function criarBonecos(quantidade, material) {
  const { tronco, cabeca, braco, perna } = CORPO;
  const fazer = (geometria, n) => {
    const malha = new THREE.InstancedMesh(geometria, material, n);
    malha.frustumCulled = false;
    malha.renderOrder = 20;
    return malha;
  };
  const partes = {
    tronco: fazer(new THREE.CapsuleGeometry(tronco.raio, tronco.comprimento, 4, 8), quantidade),
    cabeca: fazer(new THREE.SphereGeometry(cabeca.raio, 10, 8), quantidade),
    bracos: fazer(new THREE.CapsuleGeometry(braco.raio, braco.comprimento, 3, 6), quantidade * 2),
    pernas: fazer(new THREE.CapsuleGeometry(perna.raio, perna.comprimento, 3, 6), quantidade * 2),
  };
  const local = new THREE.Matrix4();
  const saida = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const um = new THREE.Vector3(1, 1, 1);
  const cima = new THREE.Vector3(0, 1, 0);
  const pousarParte = (malha, indice, corpo, matriz) => malha.setMatrixAt(indice, saida.multiplyMatrices(corpo, matriz));
  const membro = (malha, indice, corpo, [x, y, z], direcao, comprimento) => {
    q.setFromUnitVectors(cima, direcao);
    p.set(x, y, z).addScaledVector(direcao, comprimento / 2);
    pousarParte(malha, indice, corpo, local.compose(p, q, um));
  };
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);

  return {
    partes: Object.values(partes),
    pousar(i, corpo, pose) {
      const largura = pose.largura ?? 1;
      pousarParte(partes.tronco, i, corpo, local.makeTranslation(...tronco.centro).scale(p.set(largura, 1, 1)));
      pousarParte(partes.cabeca, i, corpo, local.makeRotationZ(pose.cabeca ?? 0).setPosition(...cabeca.centro));
      const [ox, oy, oz] = braco.ombro;
      const [qx, qy, qz] = perna.quadril;
      const total = (n) => n.comprimento + 2 * n.raio;
      membro(partes.bracos, 2 * i, corpo, [-ox * largura, oy, oz], pose.bracoE, total(braco) - 2 * braco.raio);
      membro(partes.bracos, 2 * i + 1, corpo, [ox * largura, oy, oz], pose.bracoD, total(braco) - 2 * braco.raio);
      membro(partes.pernas, 2 * i, corpo, [-qx, qy, qz], pose.pernaE, total(perna) - 2 * perna.raio);
      membro(partes.pernas, 2 * i + 1, corpo, [qx, qy, qz], pose.pernaD, total(perna) - 2 * perna.raio);
    },
    esconder(i) {
      [partes.tronco, partes.cabeca].forEach((m) => m.setMatrixAt(i, zero));
      [partes.bracos, partes.pernas].forEach((m) => {
        m.setMatrixAt(2 * i, zero);
        m.setMatrixAt(2 * i + 1, zero);
      });
    },
    marcar() {
      Object.values(partes).forEach((m) => {
        m.instanceMatrix.needsUpdate = true;
      });
    },
  };
}

// Uma direção de membro: de "baixo" (pendurado) a "cima" (esticado acima da
// cabeça), aberta para o lado em "abre" e para a frente em "frente".
function direcao(saida, lado, sobe, abre, frente = 0) {
  const a = sobe * Math.PI;
  return saida.set(lado * (Math.sin(a) * 0.25 + abre), -Math.cos(a), frente).normalize();
}

// As posições da pirâmide: camada k (0 = a ponta) tem (k + 1)(k + 2)/2
// clones numa grade triangular, centrada no eixo.
function montarPiramide() {
  const lugares = [];
  for (let k = 0; k < CAMADAS; k += 1) {
    const cx = (k * ESPACO) / 2;
    const cz = (k * ESPACO * Math.sqrt(3)) / 6;
    for (let i = 0; i <= k; i += 1) {
      for (let j = 0; j <= k - i; j += 1) {
        lugares.push({
          camada: k,
          base: new THREE.Vector3(ESPACO * (i + j / 2) - cx, k * ALTURA_CAMADA, ((ESPACO * j * Math.sqrt(3)) / 2 - cz) * 0.6),
        });
      }
    }
  }
  return lugares;
}

// ?ensaio=claro: a versão de leitura, com os clones claros, para ver a
// coreografia contra o preto do portal. Não é a luz final (etapa 8).
export function criarEnsaioQueda({ recursos = {}, ensaio = true } = {}) {
  const claro = ensaio === 'claro';
  const cena = new THREE.Scene();
  cena.background = new THREE.Color();
  const cidade = criarCidade(recursos.cidade);
  cena.fog = new THREE.Fog(new THREE.Color(), cidade?.nevoa.perto ?? 4.5, cidade?.nevoa.longe ?? 34);
  if (cidade) cena.add(cidade.grupo);

  const sortear = sorteador(7);
  const frente = new THREE.Group();
  frente.scale.setScalar(ESCALA_FIGURAS);
  cena.add(frente);
  const luzFigura = new THREE.HemisphereLight('#ffffff', '#000000', 1.4);
  frente.add(luzFigura);

  // O escolhido: um boneco, todo da luz verde (a forma da luz é da etapa 8).
  const corEscolhido = new THREE.Color(VERDE_CODIGO);
  const materialEscolhido = new THREE.MeshBasicNodeMaterial({ color: corEscolhido.clone().multiplyScalar(FORCA_ESCOLHIDO) });
  const escolhido = criarBonecos(1, materialEscolhido);
  escolhido.partes.forEach((parte) => frente.add(parte));

  // Os clones: a pirâmide mais os que são arremessados nos "quase".
  const lugares = montarPiramide();
  const total = lugares.length + ARREMESSADOS;
  const materialClones = claro ? new THREE.MeshBasicNodeMaterial() : new THREE.MeshLambertNodeMaterial();
  if (!claro) materialClones.lightsNode = lights([luzFigura]);
  const clones = criarBonecos(total, materialClones);
  // O enxame gravado, quando o arquivo veio; senão, as cápsulas.
  const enxame = montarEnxame(recursos.enxame, luzFigura, claro);
  if (enxame) frente.add(enxame.grupo);
  else clones.partes.forEach((parte) => frente.add(parte));
  // Cada clone é um pouco diferente: altura, ombros, cabeça, fase, e de onde
  // vem espalhado antes de a pirâmide se formar.
  const jeitos = Array.from({ length: total }, () => ({
    altura: 0.8 * (1 + (sortear() - 0.5) * 0.12),
    largura: 1 + (sortear() - 0.5) * 0.25,
    cabeca: (sortear() - 0.5) * 0.5,
    fase: sortear() * Math.PI * 2,
    ritmo: 0.85 + sortear() * 0.3,
    espalhado: new THREE.Vector3((sortear() - 0.5) * 7, sortear() * 6, (sortear() - 0.5) * 3),
    // Fora da grade: ninguém fica no lugar exato (sem "papel de parede").
    desvio: new THREE.Vector3((sortear() - 0.5) * 0.6 * ESPACO, (sortear() - 0.5) * 0.5 * ALTURA_CAMADA, (sortear() - 0.5) * 0.6 * ESPACO),
  }));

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

  // O que depende do tempo e não só do scroll.
  const relogio = { antes: null, giro: 0, progresso: 0, raios: RELAMPAGOS.map(() => null), luta: null };
  const corpo = new THREE.Matrix4();
  const posicao = new THREE.Vector3();
  const rotacao = new THREE.Quaternion();
  const escala = new THREE.Vector3();
  const eixo = new THREE.Vector3();
  const giroChato = new THREE.Quaternion();
  const deitado = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -1.1);
  const fechado = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.25);
  const lugarEscolhido = new THREE.Vector3();
  const alvo = new THREE.Vector3();
  const baixo = new THREE.Vector3(0, -1, 0);
  const cima = new THREE.Vector3(0, 1, 0);
  const pose = {
    bracoE: new THREE.Vector3(),
    bracoD: new THREE.Vector3(),
    pernaE: new THREE.Vector3(),
    pernaD: new THREE.Vector3(),
  };
  const ponta = new THREE.Vector3();

  // A onda: o deslocamento da ponta no instante t.
  const onda = (t, saida) => saida.set(Math.sin(t * 1.3) * 0.3 + Math.sin(t * 0.47) * 0.2, 0, Math.cos(t * 0.9) * 0.2);
  const deslocamento = new THREE.Vector3();

  function atualizar(segundos, progresso, estado) {
    const reduzir = estado.reduzirMovimento;
    const movimento = reduzir ? 0 : 1;
    const dt = relogio.antes === null ? 0 : Math.min(Math.max(segundos - relogio.antes, 0), 0.1);
    relogio.antes = segundos;
    const { noite = 0, giro = 0 } = cidade ? cidade.atualizar(progresso, segundos, camera, reduzir) : {};

    frente.position.copy(camera.position);
    frente.quaternion.copy(camera.quaternion);
    frente.rotateZ(giro);
    const [lx, ly, lz] = LUGAR_ESCOLHIDO;

    // Relâmpagos marcados: disparam ao passar pelo ponto rolando para baixo;
    // ao voltar para antes dele, se rearmam.
    RELAMPAGOS.forEach((ponto, i) => {
      if (progresso < ponto - 0.01) relogio.raios[i] = null;
      else if (relogio.raios[i] === null && relogio.progresso < ponto && progresso >= ponto) relogio.raios[i] = segundos;
    });
    // A luta da luz: começa ao passar por PISCAS; ao voltar, a luz volta.
    if (progresso < PISCAS - 0.02) relogio.luta = null;
    else if (relogio.luta === null && progresso >= PISCAS) relogio.luta = segundos;
    relogio.progresso = progresso;

    // --- O escolhido ---
    const chegada = 1 - (1 - trecho(progresso, ...ESCOLHIDO)) ** 2;
    const pego = suave(trecho(progresso, ALCANCE, ALCANCE + 0.04));
    // Velocidade do giro (voltas por segundo × 2π): entra girando e freia; rola
    // devagar com a rua; acelera no giro chato até uma volta por segundo;
    // para ao ser pego.
    const entrando = 1.4 * (1 - chegada);
    const chato = trecho(progresso, ...GIRO_CHATO) ** 1.6 * Math.PI * 2;
    const velocidade = (Math.max(entrando, 0.35) + chato) * (1 - pego) * movimento;
    relogio.giro += velocidade * dt;

    // Nos "quase", ele se torce para o lado contrário de cada vez. Com o
    // enxame gravado, as fugas são as da gravação (ele foge um pouco antes de
    // cada bote e fica lá): é assim que as mãos erram.
    const quadro = quadroDoEnxame(progresso);
    let foge = 0;
    if (enxame) foge = enxame.fuga(quadro);
    else {
      QUASE.forEach((q, i) => {
        foge += (i % 2 ? -1 : 1) * sino(progresso, q + 0.005, 0.02);
      });
      foge *= 0.6 * movimento;
    }
    lugarEscolhido.set(lx + foge, ly + DE_ONDE_CAI_ESCOLHIDO * (1 - chegada) + 0.35 * pego, lz);

    // Atitude: um eixo que passeia (sem controle), quase deitado no giro chato.
    const g = relogio.giro;
    eixo.set(Math.sin(g * 0.31) * 0.6, 1, Math.cos(g * 0.23) * 0.5).normalize();
    giroChato.setFromAxisAngle(eixo, g);
    rotacao.identity().slerp(deitado, trecho(progresso, GIRO_CHATO[0] - 0.05, GIRO_CHATO[0] + 0.05)).premultiply(giroChato);
    rotacao.slerp(fechado, pego);
    corpo.compose(lugarEscolhido, rotacao, escala.set(1, 1, 1));

    // Membros: abertos pela força do giro e se debatendo; ao ser pego, se
    // fecha (braços no peito, joelhos juntos, cabeça baixa).
    const forcaGiro = Math.min(velocidade / (Math.PI * 2), 1);
    const debate = (fase) => Math.sin(segundos * (3 + 4 * forcaGiro) + fase) * (0.12 + 0.1 * forcaGiro) * movimento;
    const abreBraco = 0.15 + 0.35 * forcaGiro;
    direcao(pose.bracoE, -1, 0.45 + 0.25 * forcaGiro + debate(0), abreBraco, 0.2);
    direcao(pose.bracoD, 1, 0.45 + 0.25 * forcaGiro + debate(1.7), abreBraco, 0.2);
    direcao(pose.pernaE, -1, 0.06 * forcaGiro + debate(2.9) * 0.4, 0.08 + 0.25 * forcaGiro, 0.1);
    direcao(pose.pernaD, 1, 0.06 * forcaGiro + debate(4.1) * 0.4, 0.08 + 0.25 * forcaGiro, -0.1);
    pose.bracoE.lerp(alvo.set(0.6, 0.1, 0.8).normalize(), pego).normalize();
    pose.bracoD.lerp(alvo.set(-0.6, 0.1, 0.8).normalize(), pego).normalize();
    pose.pernaE.lerp(alvo.set(0, -1, 0.35).normalize(), pego).normalize();
    pose.pernaD.lerp(alvo.set(0, -1, 0.35).normalize(), pego).normalize();
    pose.cabeca = 0.5 * pego;
    pose.largura = 1;
    escolhido.pousar(0, corpo, pose);
    escolhido.marcar();

    // A luz dele: estoura ao chegar; luta e apaga no clímax.
    const estouro = Math.sin(Math.PI * trecho(progresso, ESCOLHIDO[1] - 0.03, ESCOLHIDO[1] + 0.07));
    let luz = 1 + 1.5 * estouro;
    if (relogio.luta !== null) luz = reduzir ? 1 - trecho(progresso, PISCAS, APAGA) : luzQueLuta(segundos - relogio.luta);
    if (progresso >= APAGA) luz = 0;
    materialEscolhido.color.copy(corEscolhido).multiplyScalar(FORCA_ESCOLHIDO * luz);
    escolhido.partes.forEach((parte) => {
      parte.visible = luz > 0;
    });

    // --- O enxame gravado ---
    // Preso ao escolhido (sem a fuga: as mãos erram porque ele foge), no
    // quadro que o scroll pede.
    if (enxame) {
      enxame.grupo.position.set(lugarEscolhido.x - foge, lugarEscolhido.y, lugarEscolhido.z);
      enxame.irPara(quadro);
    }

    // --- A pirâmide de cápsulas (sem o enxame gravado) ---
    if (!enxame) atualizarPiramide(segundos, progresso, movimento);

    // A chuva cai com eles; depois que a luz apaga, fica mais fraca.
    chuva.centro.set(lx, ly, lz + 11);
    chuva.atualizar(segundos, reduzir);

    // Os relâmpagos: os marcados, e os de fundo fracos (nenhum depois que a
    // luz apaga).
    let raio = 0;
    if (!reduzir) {
      relogio.raios.forEach((inicio) => {
        if (inicio !== null) raio = Math.max(raio, relampago(segundos - inicio));
      });
      if (progresso < APAGA) raio = Math.max(raio, relampagoDeFundo(segundos));
    }
    if (tons) {
      corFundo.copy(tons.ceuDia).lerp(tons.ceuNoite, noite);
      corNevoa.copy(tons.nevoaDia).lerp(tons.nevoaNoite, noite);
    }
    cena.background.copy(corFundo).lerp(corPico, 0.18 * raio);
    cena.fog.color.copy(corNevoa).lerp(corPico, 0.18 * raio);
    luzFigura.intensity = 1.4 * (1 + 2.5 * raio);
    const silencio = 1 - 0.4 * trecho(progresso, APAGA, APAGA + 0.03);
    chuva.forca.value = 0.32 * (1 + 1.5 * raio) * silencio;
  }

  function atualizarPiramide(segundos, progresso, movimento) {
    const [lx, ly, lz] = LUGAR_ESCOLHIDO;
    const descida = DE_ONDE_CAEM_CLONES * (1 - trecho(progresso, ...CLONES)) ** 2;
    const aproximacao = trecho(progresso, CLONES[1], ALCANCE) ** 1.5;
    const distancia = descida + DISTANCIA_INICIAL + (DISTANCIA_FINAL - DISTANCIA_INICIAL) * aproximacao;
    const junta = suave(trecho(progresso, CLONES[0] + 0.05, CLONES[1]));
    // A ponta se estica nos "quase" e se aperta no alcance.
    let estica = 0;
    QUASE.forEach((q) => {
      estica += sino(progresso, q, 0.02);
    });
    const aperta = suave(trecho(progresso, ALCANCE, ALCANCE + 0.08));
    ponta.set(lx, ly + distancia * (1 - aperta) + 0.35 * aperta, lz);

    lugares.forEach(({ camada, base }, i) => {
      const jeito = jeitos[i];
      // A onda chega a cada camada com atraso.
      onda((segundos - camada * ATRASO) * movimento, deslocamento).multiplyScalar(movimento);
      // Esticar: as camadas da frente descem para ele; apertar: a pirâmide
      // encurta.
      const alturaCamada = ALTURA_CAMADA * (1 + 0.5 * estica * Math.max(0, 1 - camada / 3)) * (1 - 0.35 * aperta);
      posicao.set(base.x, camada * alturaCamada, base.z).add(jeito.desvio);
      // Cada um se mexe um pouco por conta própria.
      const proprio = segundos * jeito.ritmo + jeito.fase;
      posicao.x += 0.08 * Math.sin(proprio * 0.9) * movimento;
      posicao.y += 0.06 * Math.sin(proprio * 0.7 + 1) * movimento;
      // O corpo da pirâmide se curva como um tentáculo: mais na base.
      posicao.x += Math.sin(segundos * 0.8 - camada * 0.6) * 0.1 * camada * movimento;
      posicao.z += Math.cos(segundos * 0.6 - camada * 0.5) * 0.06 * camada * movimento;
      posicao.x += INCLINA * posicao.y;
      posicao.add(deslocamento).add(ponta);
      if (camada === 0) posicao.y -= estica * 0.5;
      // Antes de juntar, espalhados.
      posicao.lerp(alvo.copy(jeito.espalhado).add(ponta).addScaledVector(cima, 1.5), 1 - junta);

      // O corpo mergulha de cabeça para ele (os de trás, mais para baixo).
      alvo.copy(lugarEscolhido).sub(posicao).normalize();
      alvo.lerp(baixo, Math.min(camada / CAMADAS, 0.7)).normalize();
      rotacao.setFromUnitVectors(cima, alvo);
      corpo.compose(posicao, rotacao, escala.setScalar(jeito.altura));

      // Os da frente nadam para ele, um braço de cada vez; os de trás seguram
      // os da frente, com pouco movimento. As pernas vêm atrás, em tesoura.
      const t = segundos * 2.2 * jeito.ritmo + jeito.fase;
      const frente2 = camada <= 1;
      const bracada = frente2 ? 0.25 : 0.08;
      direcao(pose.bracoE, -1, 0.82 + bracada * Math.sin(t) * movimento + (frente2 ? 0.1 * estica : 0), 0.05, 0.15);
      direcao(pose.bracoD, 1, 0.82 + bracada * Math.sin(t + Math.PI) * movimento + (frente2 ? 0.1 * estica : 0), 0.05, 0.15);
      direcao(pose.pernaE, -1, 0.04 * Math.sin(t * 0.7) * movimento, 0.04, 0.05);
      direcao(pose.pernaD, 1, 0.04 * Math.sin(t * 0.7 + 2) * movimento, 0.04, -0.05);
      pose.cabeca = jeito.cabeca;
      pose.largura = jeito.largura;
      clones.pousar(i, corpo, pose);
    });

    // Os arremessados: em cada "quase", um clone sai da ponta e é jogado para
    // trás, rodando, até sumir.
    QUASE.forEach((q, n) => {
      const i = lugares.length + n;
      const voo = trecho(progresso, q, q + 0.07);
      if (voo <= 0 || voo >= 1 || progresso < CLONES[1]) {
        clones.esconder(i);
        return;
      }
      const jeito = jeitos[i];
      const lado = n % 2 ? -1 : 1;
      posicao.copy(ponta).add(alvo.set(lado * 3 * voo, 5 * voo * voo + 0.3, 1.5 * voo));
      rotacao.setFromAxisAngle(eixo.set(0.3, 0.2, 1).normalize(), lado * voo * 9);
      corpo.compose(posicao, rotacao, escala.setScalar(jeito.altura));
      direcao(pose.bracoE, -1, 0.7, 0.4);
      direcao(pose.bracoD, 1, 0.3, 0.4);
      direcao(pose.pernaE, -1, 0.2, 0.3);
      direcao(pose.pernaD, 1, 0.05, 0.2);
      pose.cabeca = 0;
      pose.largura = jeito.largura;
      clones.pousar(i, corpo, pose);
    });
    clones.marcar();
  }

  function pintar(paleta) {
    const { cores } = paleta;
    const sombra = new THREE.Color(cores.sombra);
    const recorte = new THREE.Color(cores.recorte);
    corPico.set(cores.pico);
    if (cidade) tons = cidade.pintar(paleta);
    luzFigura.color.copy(recorte);
    luzFigura.groundColor.copy(sombra);
    materialClones.color.copy(sombra).lerp(recorte, claro ? 0.55 : 0.12);
    // O enxame gravado: as cores do modelo (roupa preta, pele cinza); no claro,
    // claras como as cápsulas, com a pele um pouco mais clara que a roupa.
    enxame?.materiais.forEach(({ material, cor, pele }) => {
      if (claro) material.color.copy(sombra).lerp(recorte, pele ? 0.75 : 0.5);
      else material.color.copy(cor);
    });
    chuva.cor.copy(recorte);
  }

  return { cena, camera, posicionar, atualizar, pintar };
}
