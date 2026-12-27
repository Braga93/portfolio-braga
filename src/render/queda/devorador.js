// O Devorador: quem persegue o escolhido na queda (docs/portfolio/queda/Perseguidores.md).
// Um bicho só, feito dos prédios que ele arranca: uma garganta de andares que
// vem do alto, de onde ele caiu, e acaba numa boca em anel de torres. A boca
// abre atrás dele e, no fim, fecha em volta dele, com a luz dele dentro.
//
// - As peças (public/queda/devorador.glb, tools/devorador_pecas.py) são dez
//   pedaços de prédio com a textura da cidade, cada um na versão inteira e na
//   "Leve" (o aparelho leve só baixa as leves). Cada tipo é uma malha em instâncias. São rígidas: um prédio não dobra, quem dobra é a espinha.
// - A espinha desliza por uma curva que vem do fundo da rua, por dentro da fresta
//   por onde ele cai (CAMINHO, no roteiro), no espaço da câmera e no quadro da
//   queda: +y é de onde ele vem (a câmera rola, e o bicho rola junto), +z é para
//   quem olha. Uma unidade tem o tamanho dele (1,8 m na gravação): perto de 1 da
//   cena. A rua abre para ele passar (cidade/cidade.js, morder).
// - As matrizes são feitas aqui, por quadro, em vetores que já existem (a
//   cidade faz o mesmo com 1.728 blocos). O roteiro (DEVORADOR, em roteiro.js)
//   diz onde está a boca, a grossura, a abertura e o quanto dele existe. Na chegada ele se
//   arrasta pela fresta (entrada.js): aperta, engrossa contra as paredes e força a passagem.
// - A luz é uma só, a dele: cada peça a recebe de onde ele está. O corpo é de concreto claro
//   (NO_DEVORADOR, scenes/queda.js), e o verde dela só o tinge de perto; verde como a rua, ele
//   sumia nela. As janelas são o que ele engoliu: acendem de dentro.
// - Um forro preto por dentro das peças fecha os vãos: é ele que faz a silhueta
//   ser uma forma só, e não entulho. Depois da mordida, a luz dele passa um
//   pouco por ele (NAS_FRESTAS).
// - No alfa da cena ele grava 0: o que ele come é a imagem (pos/erro.js), nunca
//   ele mesmo.

import * as THREE from 'three/webgpu';
import {
  attribute,
  cameraProjectionMatrix,
  cos,
  Fn,
  float,
  floor,
  fwidth,
  hash,
  mix,
  normalView,
  positionGeometry,
  positionView,
  smoothstep,
  step,
  texture,
  uniform,
  uv,
  varyingProperty,
  vec3,
  vec4,
} from 'three/tsl';
import { amortecer, Mola } from '../animacao/amortecer.js';
import { maisSuave } from '../animacao/eases.js';
import { respirar, ruido1d, sorteador, sortearEm } from '../animacao/ruido.js';
import { torcaoNaRua } from '../cidade/cidade.js';
import { APARELHO } from '../aparelho.js';
import { ENTRADA } from './entrada.js';
import { CAMINHO, faltaEm, semParar } from './roteiro.js';

// No teste de profundidade, perto dele, ela conta como se estivesse a esta fração
// da distância, como o escolhido (scenes/queda.js): os dois ficam na frente dos
// prédios, e um na frente do outro na ordem certa. De "de" a "ate" (unidades da
// câmera) a conta passa para a distância de verdade: dali para trás ela está dentro
// da rua, e as paredes a escondem. (Antes valia para o corpo todo, e ela parecia
// sair do nada, por cima da cidade.)
const PERTO_DOS_PREDIOS = 0.25;
const NA_RUA = { de: 6.2, ate: 7.6 };
// O mesmo que o escolhido faz por pixel, aqui no vértice: a posição na tela é a
// de verdade e só a profundidade é a de quem está mais perto (perto, ela anda
// com 1/z e a conta sai exata no meio do triângulo; longe, as peças são pequenas
// e o erro não se vê). Por pixel, a placa não sabia o que
// estava escondido antes de pintar, e pintava todas as camadas de prédios: em
// 0,80, 63% a mais de tempo por quadro (medido em 2026-12-15).
// (A posição de verdade vai à parte para o pixel, em "vista": com a do vértice
// trocada, o three refaz positionView a partir dela, e a luz dele sumia.)
const vista = varyingProperty('vec3', 'vVistaDoDevorador');
const maisPerto = Fn(() => {
  const v = positionView.toVar();
  vista.assign(v);
  const naTela = cameraProjectionMatrix.mul(vec4(v, 1));
  const longe = v.z.negate();
  const conta = longe.mul(mix(float(PERTO_DOS_PREDIOS), float(1), smoothstep(NA_RUA.de, NA_RUA.ate, longe))).toVar();
  const z = cameraProjectionMatrix.mul(vec4(v.xy, conta.negate(), 1)).z.mul(longe).div(conta);
  return vec4(naTela.xy, z, naTela.w);
});
// Antes da cidade: quem ele esconde nem se pinta. Opaco e sem mistura, para o
// alfa 0 chegar à cena (um material opaco comum grava sempre 1).
const OPACO = { transparent: false, blending: THREE.NoBlending, side: THREE.DoubleSide };
const ORDEM = -1;

// Daqui para trás (em q) as peças são as leves: ficam sempre longe. No celular, todas.
const LEVE_DEPOIS = 3;
// Quanto corpo existe, em unidades, da boca para trás.
const COMPRIMENTO = 17;
const AMOSTRAS = 72; // da espinha, uma a cada COMPRIMENTO / AMOSTRAS
const FORRO = { aneis: 44, lados: 16, raio: 0.9 };

// A grossura ao longo do corpo, em raios da boca: a coroa, um pescoço mais fino
// atrás dela, que é o que separa a cabeça do resto, e o corpo engrossando para
// trás.
const PERFIL = [
  [0, 1],
  [0.9, 0.88],
  [2.6, 0.78],
  [6, 0.84],
  [10, 1.1],
  [17, 1.5],
];

// Em que altura da torre da pétala a da ponta está presa (a torre tem 2,7).
const PRENDE = 1.7;
const ANEIS_DA_GARGANTA = 7;
// O corpo em esferas, para a rua abrir na medida dele (cidade/cidade.js, morder): as
// do tronco, com "escamas" (em raios) a mais para as pontas dos prédios, e as da
// coroa.
const ESFERAS = { tronco: 20, escamas: 0.3, coroa: 2 };
const ANEL = { de: 0.78, passo: 0.66 }; // onde cada um está na espinha
const DENTRO_BRILHA = 1.5; // as janelas da garganta, sobre as de fora
const GOELA_ESCURA = 0.3; // quanto as de dentro somem, por unidade para o fundo
// As janelas acesas: a chance em quase todo prédio, a chance nos acesos e a fração dos
// que não são acesos.
const JANELAS = { poucas: 0.07, muitas: 0.62, predios: 0.72 };
const NAS_FRESTAS = 0.3; // a luz dele nos vãos entre as peças, sobre a das janelas
const FECHADA = 3; // quanto o resto de luz cresce com a boca fechada: é o que desenha o bicho
const VIDRO_FOSCO = 0.2; // o vidro apagado, sobre a parede: preto, virava grade vazada
const TONS = [0.6, 1.12]; // cada prédio é de um concreto
const CHAMA = 0.4; // o que sobra das luzes da borda enquanto ela vem
const RODA = { de: 14, ate: 19, forca: 9, borda: 0.8 }; // as luzes da garganta ao longe (unidades da câmera)
const VIDRO_TORTO = 0.16;
const BRILHO_DO_VIDRO = 0.8;
const NORMAL_DAS_JANELAS = 0.22; // a força das de fora (NO_DEVORADOR.janelas, scenes/queda.js)

// A fome: o que ele faz sozinho, no relógio (com reduzir movimento, nada disto).
// Pouco, e cada coisa com um motivo (a segunda rodada: "repetitiva demais"):
// - respira: a boca abre e fecha devagar (graus), e a imagem cede junto
//   (pos/erro.js);
// - engole: a pulsação, um inchaço que corre da boca para trás. Antes dele o
//   corpo aperta um pouco ("aperta"); por onde passa as escamas levantam, os
//   anéis da garganta abrem e as janelas acendem. Nos pontos do roteiro (PULSOS
//   e a mordida) e, parado, de tempos em tempos ("intervalo", segundos). Nunca
//   duas iguais ("varia": a força, a velocidade) nem coladas ("descansa");
// - garganta: os anéis de dentro abrem e fecham um depois do outro, puxando para
//   o fundo ("graus"), e torcem de leve, um para cada lado ("torce"); as janelas
//   de cada um clareiam quando ele abre ("janelas"). A força
//   vai e vem devagar ("calma", segundos): tem hora que quase para;
// - ondula: o tronco nada atrás da boca, mais quanto mais longe dela;
// - mastiga: as torres da boca nunca ficam iguais (graus);
// - segue: ele vai atrás do escolhido com atraso ("tau", segundos) e, quando a
//   rolagem acelera a queda, fica um pouco para trás ("foge") e o alcança.
const FOME = {
  respira: { graus: 5, periodo: 5.2 },
  engole: { intervalo: [9, 15], descansa: 2.6, velocidade: 3.3, varia: 0.22, largura: 0.7, aperta: 0.35, incha: 0.22, escamas: 18, abre: 26, janelas: 0.45 },
  garganta: { graus: 13, periodo: 3.7, atraso: 0.17, torce: 6, calma: 6.5, janelas: 0.5 },
  ondula: { amplitude: 0.8, comprimento: 3.2, periodo: 4.4 },
  mastiga: { graus: 1.6, periodo: 1.9 },
  segue: { tau: 0.3, foge: 0.5, mola: { frequencia: 0.75, amortecimento: 0.6 } },
  baque: { frequencia: 3.2, amortecimento: 0.32 },
};

// O esforço dele na fresta, para quem para de rolar (ENTRADA.esforco): uma tentativa, de 0 a 1
// do tempo dela. Junta o corpo devagar, dá o bote, segura no quase-toque (e ainda cede para a
// frente) e escorrega: um tranco, e o resto devagar. Indo e voltando na mesma velocidade, lia-se
// como respiração.
const TENTATIVA = semParar([[0, 0], [0.34, -0.3], [0.5, 1], [0.64, 1.06], [0.73, 0.52], [0.93, 0.04], [1, 0]]);
// Uma fila de tentativas, cada uma com o seu tempo e a sua força, que recomeça a cada uns 4
// minutos: o esforço é função do relógio, e não do que veio antes.
const TENTATIVAS = Array.from({ length: 64 }, (_, k) => ({ de: 0, ate: 0, forca: 0.72 + 0.28 * sortearEm(k, 103) }));
TENTATIVAS.forEach((tentativa, k) => {
  const [de, ate] = ENTRADA.esforco.periodo;
  tentativa.de = k === 0 ? 0 : TENTATIVAS[k - 1].ate;
  tentativa.ate = tentativa.de + de + (ate - de) * sortearEm(k, 101);
});
const FILA = TENTATIVAS[TENTATIVAS.length - 1].ate;

// Quanto as torres da frente ficam recolhidas com a boca aberta (graus).
const TAMPA = 62;
const RAD = Math.PI / 180;
const limitar = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const misturar = (a, b, t) => a + (b - a) * t;
const luzDe = (cor) => 0.2126 * cor.r + 0.7152 * cor.g + 0.0722 * cor.b;

function reta(pontos, x) {
  if (x <= pontos[0][0]) return pontos[0][1];
  for (let i = 1; i < pontos.length; i += 1) {
    if (x <= pontos[i][0]) {
      const [x0, y0] = pontos[i - 1];
      return y0 + ((pontos[i][1] - y0) * (x - x0)) / (pontos[i][0] - x0);
    }
  }
  return pontos[pontos.length - 1][1];
}

// As camadas do corpo. Cada peça: o tipo; "q", onde a raiz dela está na espinha
// (0 na boca, crescendo para trás); "volta", o ângulo em volta dela; "raio", em
// raios do corpo; "tam", a escala; "abre", o quanto a ponta se afasta do eixo
// (graus), fixo; "anel", em qual anel da garganta ela está (0: nenhum); "boca", o quanto ela obedece à abertura da boca; "elo", de
// qual pétala ela é a ponta (-1: nenhuma); "dentro", se a fachada dela olha
// para a garganta.
function montarCorpo(semente = 7) {
  const r = sorteador(semente);
  const entre = (a, b) => a + (b - a) * r();
  const escolher = (lista) => lista[Math.floor(r() * lista.length)];
  const pecas = [];
  const por = (dados) =>
    pecas.push({ boca: 0, elo: -1, anel: 0, dentro: false, curta: 1, gira: entre(-5, 5), tomba: 0, sorte: r(), ...dados }) - 1;

  // A boca: doze pétalas, cada uma uma torre (a raiz no anel) e, presa perto da
  // ponta dela, outra. São largas e se encostam: torre fina lê como dedo. A de
  // trás, entre elas, fecha os vãos: com a boca fechada ele some de vez, e a luz
  // dele só sai pelas janelas e, um pouco, pelas frestas.
  // As do lado de quem olha ("tampa") ficam recolhidas com a boca aberta, para
  // a garganta aparecer, e descem por último.
  // (Tamanhos diferentes: quatro torres grandes e o resto menor. Todas iguais, a
  // borda era a de um estádio.)
  const PETALAS = 12;
  const FRENTE = 3; // a 90 graus, o lado da câmera
  const PORTE = [1.14, 0.9, 1.0, 0.92, 0.88, 1.16, 0.92, 1.04, 1.18, 0.9, 1.0, 0.88];
  for (let i = 0; i < PETALAS; i += 1) {
    const volta = ((i + entre(-0.1, 0.1)) / PETALAS) * 360;
    const porte = PORTE[i];
    const tampa = i === FRENTE ? 1 : Math.abs(i - FRENTE) === 1 ? 0.55 : 0;
    const raiz = por({ tipo: ['Torre', 'Canto', 'Torre', 'Parede'][i % 4], q: 0.02, volta, raio: 1, tam: 0.62 * porte, abre: entre(-4, 4), boca: 1, tampa });
    por({ tipo: ['Torre', 'Dente', 'Parede', 'Dente'][i % 4], q: 0, volta: volta + entre(-3, 3), raio: 1, tam: 0.55 * porte, abre: entre(-3, 3), boca: 2, elo: raiz, tampa });
  }
  for (let i = 0; i < PETALAS; i += 1) {
    por({ tipo: escolher(['Torre', 'Agulha', 'Parede', 'Lajes']), q: 0.34, volta: ((i + 0.5) / PETALAS) * 360, raio: 1.05, tam: entre(0.55, 0.78), abre: 8, boca: 0.7, tampa: i === FRENTE || i === FRENTE - 1 ? 0.9 : 0 });
  }
  // A primeira fileira de presas: lascas de prédio apontadas para o meio e para a
  // frente. É a borda da garganta.
  const PRESAS = 19;
  for (let i = 0; i < PRESAS; i += 1) {
    por({ tipo: 'Presa', q: entre(0.12, 0.26), volta: ((i + entre(-0.22, 0.22)) / PRESAS) * 360, raio: 0.9, tam: entre(0.26, 0.5), abre: entre(-56, -40), boca: 0.5, dentro: true, gira: entre(-22, 22) });
  }
  // O corpo, em anéis: escamas de prédio, com as pontas para a boca. Um anel em cada
  // três é a costela: peças grandes, levantadas; os outros dois ficam deitados na
  // sombra dela. É o que dá os gomos.
  const ESPACO = 0.52;
  for (let k = 0; k < 17; k += 1) {
    const q = 0.62 + k * ESPACO;
    const costela = k % 3 === 0;
    const n = (costela ? 8 : 11) + (k > 8 ? 1 : 0);
    for (let i = 0; i < n; i += 1) {
      const volta = ((i + (k % 2) * 0.5 + entre(-0.16, 0.16)) / n) * 360;
      // Do lado de quem olha, os primeiros anéis são curtos com a boca aberta:
      // as pontas deles passavam da borda e tapavam a garganta. Com ela fechada
      // voltam ao tamanho, e não sobra vão entre a cabeça e o pescoço.
      const naBeira = k < 3 && Math.abs(volta - 90) < 75;
      por({
        tipo: escolher(costela ? ['Torre', 'Canto', 'Bloco', 'Torre', 'Canto'] : ['Torre', 'Lajes', 'Agulha', 'Parede', 'Torre', 'Parede', 'Bloco']),
        q: q + entre(-0.12, 0.12),
        volta,
        raio: naBeira ? 1.04 : costela ? entre(1.0, 1.07) : entre(0.9, 0.98),
        tam: (costela ? entre(0.74, 0.98) : entre(0.44, 0.64)) * reta(PERFIL, q),
        curta: naBeira ? 0.36 + 0.16 * k : 1,
        abre: costela ? entre(13, 24) : entre(2, 9),
      });
    }
  }
  // O resto do tronco, que só se vê de longe: menos peças, e maiores.
  for (let k = 0; k < 9; k += 1) {
    const q = 9.5 + k * 0.85;
    const costela = k % 2 === 0;
    for (let i = 0; i < 8; i += 1) {
      por({
        tipo: escolher(['Torre', 'Canto', 'Torre', 'Bloco', 'Lajes']),
        q: q + entre(-0.2, 0.2),
        volta: ((i + (k % 2) * 0.5 + entre(-0.14, 0.14)) / 8) * 360,
        raio: costela ? entre(1.0, 1.08) : entre(0.92, 1),
        tam: entre(0.72, 0.98) * reta(PERFIL, q) * (costela ? 1.12 : 0.92),
        abre: costela ? entre(13, 22) : entre(3, 9),
      });
    }
  }
  // As que escapam da linha: quebram o contorno.
  for (let i = 0; i < 16; i += 1) {
    const q = entre(0.9, 8);
    por({ tipo: escolher(['Agulha', 'Torre', 'Lajes']), q, volta: entre(0, 360), raio: 1, tam: entre(0.45, 0.72), abre: entre(24, 48), tomba: entre(-14, 14) });
  }
  // O miúdo, encaixado entre as grandes.
  for (let i = 0; i < 52; i += 1) {
    por({ tipo: escolher(['Caco', 'Bloco', 'Caco']), q: entre(0.3, 8.6), volta: entre(0, 360), raio: entre(1.0, 1.1), tam: entre(0.14, 0.27), abre: entre(-40, 60), tomba: entre(-60, 60) });
  }
  // As fileiras de dentro: presas cada vez mais viradas para o fundo, um anel atrás do
  // outro. Puxam para dentro (FOME.garganta) e somem no preto: a garganta não tem fundo.
  for (let k = 0; k < ANEIS_DA_GARGANTA; k += 1) {
    const n = 17 - k;
    const q = ANEL.de + k * ANEL.passo;
    for (let i = 0; i < n; i += 1) {
      por({
        tipo: 'Presa',
        q: q + entre(-0.06, 0.06),
        volta: ((i + (k % 2) * 0.5 + entre(-0.12, 0.12)) / n) * 360,
        raio: 0.88,
        tam: entre(0.28, 0.44) * reta(PERFIL, q),
        abre: -66 - 7 * k + entre(-5, 5),
        gira: entre(-16, 16),
        dentro: true,
        anel: k + 1,
      });
    }
  }
  // A parede da garganta: anéis inteiros de andares virados para dentro, sem nada
  // fora do lugar. É o que dá o "não tem fundo".
  const VAOS = 9;
  for (let k = 0; k < 8; k += 1) {
    const q = 0.95 + k * 0.78;
    const tam = (0.84 * 2 * Math.PI * reta(PERFIL, q)) / VAOS;
    for (let i = 0; i < VAOS; i += 1) {
      por({ tipo: 'Andar', q, volta: ((i + (k % 2) * 0.5) / VAOS) * 360, raio: 0.86, tam, abre: -3, gira: 0, dentro: true });
    }
  }
  return pecas;
}

// A partir de "PERTO" (unidades da câmera), com a distância: o corpo vai para a
// cor da névoa (a dele, escura) e as janelas brilham mais, cada um com a sua
// medida.
const PERTO = 9;
const LUZ_NO_PESCOCO = { forca: 0.24, alcance: 16 };
const SOME = { corpo: 17, janelas: 9 };
const NEVOA = 0.012;

// As peças vêm comprimidas (posições em 16 bits, com a escala no nó): aqui voltam a
// números de verdade, no tamanho delas. Uma peça sem o que o material lê (um arquivo antigo,
// guardado no navegador) não serve: devolve null.
function aberta(malha) {
  if (!['position', 'normal', 'uv', 'color'].every((nome) => malha.geometry.hasAttribute(nome))) return null;
  const g = malha.geometry.clone();
  ['position', 'normal', 'uv', 'color'].forEach((nome) => {
    const de = g.getAttribute(nome);
    const para = new THREE.BufferAttribute(new Float32Array(de.count * de.itemSize), de.itemSize);
    for (let i = 0; i < de.count; i += 1) for (let k = 0; k < de.itemSize; k += 1) para.setComponent(i, k, de.getComponent(i, k));
    g.setAttribute(nome, para);
  });
  g.applyMatrix4(malha.matrixWorld);
  return g;
}

export function criarDevorador(modelo, cidade) {
  const malhaDaCidade = cidade?.scene?.getObjectByProperty('isMesh', true);
  if (!modelo?.scene || !malhaDaCidade) return null;
  const formas = {};
  modelo.scene.updateMatrixWorld(true);
  modelo.scene.traverse((o) => {
    const forma = o.isMesh ? aberta(o) : null;
    if (forma) formas[o.name] = forma;
  });
  // Cada peça tem a versão inteira e a "Leve" (as janelas rentes, sem ferros): de longe, e num
  // aparelho leve, que só baixa essas, vai a leve.
  const formaDe = ({ tipo, q }) => {
    const leve = `${tipo}Leve`;
    return formas[leve] && (APARELHO.leve || q > LEVE_DEPOIS || !formas[tipo]) ? leve : tipo;
  };
  const pecas = montarCorpo().filter((peca) => formas[formaDe(peca)]);
  if (pecas.length === 0) return null;

  const u = {
    ele: uniform(new THREE.Vector3(0, 0, -6)), // onde a luz está, na vista da câmera
    cor: uniform(new THREE.Color()),
    // A cor do corpo (NO_DEVORADOR, scenes/queda.js).
    corpo: uniform(new THREE.Color()),
    verde: uniform(new THREE.Vector2(1, 7)), // de onde até onde a luz dele o tinge
    perto: uniform(1),
    resta: uniform(0),
    borda: uniform(1),
    goela: uniform(1),
    forca: uniform(0),
    raioInverso2: uniform(1),
    ambiente: uniform(0.012),
    janelas: uniform(0.05),
    existe: uniform(1), // 0 depois do corte da luz: nem a névoa fica
    fecha: uniform(0),
    aro: uniform(0),
    acende: uniform(1),
    sombraDeFora: uniform(0.9),
    sombraDeDentro: uniform(0.4),
    vaza: uniform(0), // a luz dele saindo pelas janelas (a boca fechada)
    corJanela: uniform(new THREE.Color(0.42, 1, 0.55)),
    garganta: uniform(new THREE.Vector2(0, 0)), // a onda dos anéis: a fase (0 a 1) e a força
    engole: uniform(new THREE.Vector4(-9, 0, -9, 0)), // as duas últimas engolidas: onde e a força
  };

  // O material das peças: a fachada da cidade, com a luz dele e as janelas. A
  // luz é dura (Lambert): a face que não olha para ele é preta.
  const original = malhaDaCidade.material;
  const material = new THREE.MeshBasicNodeMaterial(OPACO);
  material.fog = false;
  material.vertexNode = maisPerto();
  const dados = attribute('dados', 'vec4'); // q, sorte, dentro, quanto existe
  // A poça de luz em volta dele quando a boca fecha (d2: a distância até ele, ao quadrado).
  const poca = (d2) => {
    const perto = float(1).div(d2.mul(0.8).add(1));
    return perto.mul(perto).mul(smoothstep(1.4, 4.6, d2.sqrt()).oneMinus());
  };
  const luzEm = (dureza) => {
    const ate = u.ele.sub(vista);
    const d2 = ate.dot(ate).max(1e-4);
    const frente = normalView.dot(ate).mul(d2.inverseSqrt());
    const lambert = frente.add(dureza).div(1 + dureza).max(0);
    return u.forca.mul(lambert).div(d2.mul(u.raioInverso2).add(1));
  };
  // O que cada ponto da peça é (tools/devorador_pecas.py): r, a sombra do canto; g,
  // concreto, ferro ou vidro; b, o sorteio da janela; a, o andar.
  const tinta = attribute('color', 'vec4');
  material.colorNode = (() => {
    const ehVidro = step(0.75, tinta.g);
    const ehFerro = step(0.25, tinta.g).sub(ehVidro);
    const canto = tinta.r;
    const pintura = original.map ? texture(original.map, uv()).rgb : vec3(0.5);
    // O corpo faz sombra nele mesmo: a boca tapa a luz para o que está atrás
    // dela, e para dentro da garganta a luz some depressa: o fundo é preto. A raiz de
    // cada peça, enfiada debaixo das outras, é escura.
    const tapado = mix(dados.x.mul(u.sombraDeFora), dados.x.mul(u.sombraDeDentro), dados.z).negate().exp();
    const raizEscura = smoothstep(0.1, 1.3, positionGeometry.y).mul(0.82).add(0.18);
    // Um resto de ambiente, de cima e de frente, só para a forma não virar mancha.
    // (No pescoço, mais: a luz dele não chega lá, e é o corpo que diz o tamanho.)
    const doPescoco = smoothstep(0.8, 3, dados.x).mul(dados.z.oneMinus()).add(1);
    const faceta = normalView.dot(vec3(-0.42, 0.74, 0.52)).max(0).mul(0.85).add(0.15);
    // A luz dele que chega ao pescoço: fraca, de longe e de um lado só, o que
    // está virado para ele. É o que dá volume ao corpo na vinda.
    const ate = u.ele.sub(vista);
    const d2 = ate.dot(ate).max(1e-4);
    const paraEle = ate.mul(d2.inverseSqrt());
    // O concreto dele, claro; perto do escolhido, tingido pela luz; na garganta, mais escuro.
    const longeDele = smoothstep(u.verde.x, u.verde.y, d2.sqrt()).mul(u.resta.oneMinus()).add(u.resta);
    const pele = mix(u.cor.mul(u.perto), u.corpo, longeDele).mul(mix(float(1), u.goela, dados.z));
    // (Com a boca fechada ela não sai mais por ali: só pelas janelas e pelas frestas.)
    const noPescoco = normalView.dot(paraEle).max(0).mul(u.forca).mul(u.fecha.mul(0.9).oneMinus()).mul(LUZ_NO_PESCOCO.forca).div(d2.div(LUZ_NO_PESCOCO.alcance ** 2).add(1));
    // (Na vinda, também a borda da boca, "aro": é ela que se lê primeiro, e não o pescoço.)
    const naCoroa = smoothstep(0.3, 0.8, dados.x).oneMinus().mul(dados.z.oneMinus());
    const direta = luzEm(0.08).mul(tapado).add(noPescoco.mul(doPescoco.sub(1).add(naCoroa.mul(u.aro))));
    const deFundo = u.ambiente.mul(mix(float(1), float(FECHADA), u.fecha)).mul(doPescoco).mul(faceta).mul(mix(float(1), tapado, dados.z));
    const claro = direta.mul(canto.mul(0.85).add(0.15)).add(deFundo.mul(canto.mul(canto))).mul(raizEscura);
    const concreto = pintura.mul(pintura.add(0.25)).mul(mix(float(1), float(0.55), ehFerro)).mul(mix(float(TONS[0]), float(TONS[1]), hash(floor(dados.y.mul(977)).add(29)))).mul(pele).mul(mix(float(1), u.borda, naCoroa)).mul(claro);

    // O vidro. Apagado, é escuro e devolve a luz dele num brilho, cada vidro um pouco
    // torto para um lado: quando o corpo se mexe, os brilhos andam por ele.
    const w = uv();
    const alto = w.y.oneMinus(); // (no arquivo o V cresce para baixo)
    const largura = fwidth(w).max(1e-4);
    const esquadria = smoothstep(0.03, largura.x.add(0.035), w.x.sub(0.5).abs());
    const n1 = hash(floor(tinta.b.mul(255).add(0.5)).add(floor(dados.y.mul(977)).mul(257)));
    const n2 = hash(floor(tinta.b.mul(255).add(0.5)).mul(3).add(floor(dados.y.mul(977)).mul(131)).add(7));
    const torto = normalView.add(vec3(n1.sub(0.5), n2.sub(0.5), 0).mul(VIDRO_TORTO)).normalize();
    const meio = paraEle.sub(vista.normalize()).normalize();
    const brilho = torto.dot(meio).max(0).pow(48).mul(u.forca).mul(BRILHO_DO_VIDRO).mul(tapado).mul(n1.mul(n1).mul(1.2).add(0.1)).mul(esquadria.mul(0.8).add(0.2)).div(d2.mul(u.raioInverso2).mul(0.35).add(1));
    // Aceso: poucos prédios têm luz, e esses têm bastante. Uma janela tem a lâmpada no
    // alto, às vezes a persiana a meio caminho, e a esquadria no meio.
    const doPredio = hash(floor(dados.y.mul(977)).add(3));
    const chance = mix(float(JANELAS.poucas), float(JANELAS.muitas), smoothstep(JANELAS.predios, JANELAS.predios + 0.12, doPredio));
    const nitido = smoothstep(0.25, 0.7, largura.x.max(largura.y)).oneMinus();
    const persiana = step(alto, float(1).sub(n2.mul(1.5).sub(0.6).clamp(0, 0.8))).mul(0.62).add(0.38);
    const dentro = alto.mul(0.75).add(0.35).mul(persiana).mul(esquadria.mul(0.85).add(0.15)).mul(mix(float(0.35), float(1.25), n2));
    // De longe, a média delas: uma a uma, menores que um pixel, elas piscariam.
    const acesa = mix(chance.mul(0.45), step(n1, chance).mul(dentro), nitido);
    // A onda de engolir passa acendendo as janelas.
    const ondaEm = (onde, forca) => {
      const longe = dados.x.sub(onde).div(FOME.engole.largura);
      return longe.mul(longe).negate().exp().mul(forca);
    };
    const onda = ondaEm(u.engole.x, u.engole.y).add(ondaEm(u.engole.z, u.engole.w));
    // Com a boca fechada, a luz dele sai pelas janelas de quem está perto.
    const vaza = u.cor.mul(u.vaza.mul(poca(d2)).mul(n1.mul(n1).mul(n1).mul(1.9).add(0.1)).mul(dentro));
    // Em volta dele as janelas do bicho se calam: a luz ali é a dele.
    const calma = smoothstep(1.2, 3, d2.sqrt()).mul(0.85).add(0.15).mul(mix(float(1), float(0.14), u.fecha));
    // As da garganta clareiam com o anel que está abrindo, e o fundo as apaga.
    const noAnel = dados.x.sub(ANEL.de).div(ANEL.passo).add(1).mul(FOME.garganta.atraso);
    const aberto = cos(u.garganta.x.sub(noAnel).sub(0.32).mul(2 * Math.PI)).mul(0.5).add(0.5);
    // De longe a boca é uma roda de luzes, como qualquer janela; quando ela vem, as
    // luzes se apagam e sobra o buraco.
    const aoLonge = smoothstep(RODA.de, RODA.ate, vista.length()).mul(RODA.forca).add(1);
    const daGarganta = aberto.mul(aberto).mul(u.garganta.y).mul(FOME.garganta.janelas / NORMAL_DAS_JANELAS).add(DENTRO_BRILHA).mul(dados.x.mul(-GOELA_ESCURA).exp()).mul(aoLonge);
    const jaAcendeu = smoothstep(u.acende.mul(4).sub(0.6), u.acende.mul(4), positionGeometry.y).oneMinus();
    const daqui = mix(mix(float(1), jaAcendeu.max(CHAMA).max(aoLonge.sub(1).mul(RODA.borda)), naCoroa), daGarganta, dados.z);
    const janela = u.corJanela.mul(acesa).mul(calma).mul(u.janelas.mul(daqui).add(onda)).add(vaza).mul(ehVidro);
    // (O vidro apagado é parede como as outras: some na névoa com elas.)
    const apagado = pele.mul(brilho.add(claro.mul(esquadria).mul(VIDRO_FOSCO))).mul(ehVidro);
    const cor = concreto.mul(ehVidro.mul(0.9).oneMinus()).add(apagado);
    // Ao longe o corpo some numa névoa escura, e o que se vê são as janelas: uma
    // fileira de luzes pequenas, que diz o tamanho dele antes da forma.
    const longe = vista.length().sub(PERTO).max(0);
    const naNevoa = longe.div(-SOME.corpo).exp();
    const brilham = longe.div(SOME.janelas).add(1);
    return vec4(mix(pele.mul(NEVOA), cor, naNevoa).mul(u.existe).add(janela.mul(brilham)), 0);
  })();
  material.opacityNode = float(0);

  const grupo = new THREE.Group();
  grupo.matrixAutoUpdate = false;
  const malhas = [];
  Object.entries(formas).forEach(([tipo, geometria]) => {
    const lista = [];
    pecas.forEach((peca, i) => {
      if (formaDe(peca) !== tipo) return;
      peca.malha = malhas.length;
      peca.lugar = lista.length;
      lista.push(i);
    });
    if (lista.length === 0) return;
    const g = geometria.clone();
    const atributo = new THREE.InstancedBufferAttribute(new Float32Array(lista.length * 4), 4);
    lista.forEach((i, n) => atributo.setXYZW(n, pecas[i].q, pecas[i].sorte, pecas[i].dentro ? 1 : 0, 1));
    g.setAttribute('dados', atributo);
    const malha = new THREE.InstancedMesh(g, material, lista.length);
    malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    malha.frustumCulled = false; // as instâncias andam: a caixa da malha não diz onde elas estão
    malha.renderOrder = ORDEM;
    grupo.add(malha);
    malhas.push(malha);
  });

  // O forro: um tubo preto por dentro das peças.
  const { aneis, lados } = FORRO;
  const posicoesForro = new THREE.BufferAttribute(new Float32Array((aneis + 1) * lados * 3), 3);
  const indices = [];
  for (let a = 0; a < aneis; a += 1) {
    for (let l = 0; l < lados; l += 1) {
      const i = a * lados + l;
      const j = a * lados + ((l + 1) % lados);
      indices.push(i, j, i + lados, j, j + lados, i + lados);
    }
  }
  const geometriaForro = new THREE.BufferGeometry();
  geometriaForro.setAttribute('position', posicoesForro);
  geometriaForro.setIndex(indices);
  const materialForro = new THREE.MeshBasicNodeMaterial(OPACO);
  materialForro.fog = false;
  materialForro.vertexNode = maisPerto();
  // Preto; com a boca fechada, a luz dele o acende por trás das peças e sai pelas frestas.
  materialForro.colorNode = (() => {
    const ate = u.ele.sub(vista);
    return vec4(u.cor.mul(u.vaza.mul(poca(ate.dot(ate))).mul(NAS_FRESTAS)), 0);
  })();
  materialForro.opacityNode = float(0);
  const forro = new THREE.Mesh(geometriaForro, materialForro);
  forro.frustumCulled = false;
  forro.renderOrder = ORDEM;
  grupo.add(forro);

  // A espinha, em amostras igualmente espaçadas: o ponto e os três eixos (f,
  // para a boca; n e b, em volta).
  const N = AMOSTRAS + 1;
  // (E "k": o quanto ele afina ali, de 0 no horizonte a 1. Na entrada, também: "d", a que
  // distância da boca ele está na curva; "lado", para onde está a parede ali; "largo" e "alto",
  // o quanto ele alarga para as paredes e no outro sentido; "apoio", o quanto empurra.)
  const esp = {
    k: new Float32Array(N),
    p: new Float32Array(N * 3),
    f: new Float32Array(N * 3),
    n: new Float32Array(N * 3),
    b: new Float32Array(N * 3),
    r: new Float32Array(N),
    d: new Float32Array(N),
    lado: new Float32Array(N * 3),
    largo: new Float32Array(N).fill(1),
    alto: new Float32Array(N).fill(1),
    apoio: new Float32Array(N),
  };
  // A entrada deste quadro (entradaEm, em entrada.js), ou null: aí ele é o de sempre.
  let entrada = null;
  const boca = new THREE.Vector3();
  const frente = new THREE.Vector3();
  // O caminho (CAMINHO, no roteiro): a boca, os dois pontos logo atrás dela e os fixos.
  const fixos = CAMINHO.pontos.map(() => new THREE.Vector3());
  const atrasDaBoca = new THREE.Vector3();
  const junta = new THREE.Vector3();
  const caminho = new THREE.CatmullRomCurve3([boca, atrasDaBoca, junta, ...fixos], false, 'centripetal');
  // Para onde ele continua, passado o horizonte.
  const ultimo = fixos[fixos.length - 1];
  const alem = new THREE.Vector3();
  // O caminho (dentro da rua) no quadro da queda: cada ponto torcido como a rua está
  // àquela distância, neste quadro.
  function porNaRua(aspecto, torcida, fundo) {
    const { pontos, torce } = entrada ?? CAMINHO;
    const perto = limitar(aspecto / CAMINHO.cabe, CAMINHO.menos, 1);
    for (let i = 0; i < fixos.length; i += 1) {
      const acima = pontos[i][0];
      const distancia = pontos[i][1];
      const a = torcaoNaRua(distancia, Math.min(torcida, torce));
      fixos[i].set(-acima * perto * Math.sin(a), acima * perto * Math.cos(a), fundo - distancia);
    }
    alem.copy(ultimo).sub(fixos[fixos.length - 2]).normalize();
  }
  const ponto = new THREE.Vector3();
  const antes = new THREE.Vector3();
  const eixoF = new THREE.Vector3();
  const eixoN = new THREE.Vector3();
  const eixoB = new THREE.Vector3();
  // A vida dele: o relógio, o quanto se mexe (0 com reduzir movimento), as duas
  // últimas engolidas (quando cada uma começou), onde ele está em relação ao
  // escolhido e o baque da mordida.
  const vida = {
    t: 0,
    move: 0,
    engolidas: [-99, -99],
    forcas: [1, 1],
    ritmos: [1, 1],
    pulsos: 0,
    proxima: 0,
    quantas: 0,
    onde: new THREE.Vector3(),
    giro: 0,
    estica: 0,
    novo: true,
    mordida: false,
    desceu: 0, // quanto a rua já passou por ele
    calma: 1, // rolando depressa ele se esforça menos: quem o leva é a rolagem
    atraso: new Mola(FOME.segue.mola),
    baque: new Mola(FOME.baque),
  };
  function engolir(forca = 1) {
    vida.engolidas[1] = vida.engolidas[0];
    vida.forcas[1] = vida.forcas[0];
    vida.ritmos[1] = vida.ritmos[0];
    const { varia } = FOME.engole;
    vida.engolidas[0] = vida.t;
    vida.forcas[0] = forca * (1 - varia * sortearEm(vida.quantas, 89));
    vida.ritmos[0] = 1 + varia * (2 * sortearEm(vida.quantas, 97) - 1);
    marcarProxima();
  }
  function marcarProxima() {
    const [de, ate] = FOME.engole.intervalo;
    vida.quantas += 1;
    vida.proxima = vida.t + misturar(de, ate, sortearEm(vida.quantas, 83));
  }
  // Onde a engolida k está e a força dela, que se gasta para trás.
  const ondeVai = (k) => (vida.t - vida.engolidas[k]) * FOME.engole.velocidade * vida.ritmos[k] - 0.6;
  const forcaDaEngolida = (k) => {
    const x = ondeVai(k);
    return x > COMPRIMENTO + 1 ? 0 : vida.move * vida.forcas[k] * limitar((x + 0.6) / 1.5) * (1 - 0.55 * limitar(x / COMPRIMENTO));
  };
  // O quanto o corpo está inchado em q (0 a 1; um pouco negativo logo adiante do
  // inchaço, onde ele aperta antes de abrir).
  function incha(q) {
    let soma = 0;
    for (let k = 0; k < 2; k += 1) {
      const d = (q - ondeVai(k)) / FOME.engole.largura;
      if (d > -3 && d < 5) soma += forcaDaEngolida(k) * (Math.exp(-d * d) - FOME.engole.aperta * Math.exp(-((d - 2.1) ** 2)));
    }
    return soma;
  }

  // Um quadro da vida. "e": segundos e dt (o relógio), reduzir, vento (a
  // velocidade da queda, 0 a 1), mordeu (a boca está fechada numa mordida) e
  // prende (0 a 1: já fechou em volta dele, e não pode mais ficar para trás).
  function viver(e) {
    const { dt } = e;
    vida.t = e.segundos;
    vida.desceu = e.reduzir ? 0 : e.desceu;
    vida.calma = amortecer(vida.calma, 1 - 0.65 * e.vento, 0.45, dt);
    vida.giro = e.giro;
    vida.move = e.reduzir ? 0 : 1;
    if (e.reduzir || vida.novo) {
      vida.onde.copy(e.ele);
      vida.atraso.fixar(0);
      vida.baque.fixar(0);
      vida.mordida = e.mordeu;
      vida.pulsos = e.pulsos;
      vida.novo = false;
      marcarProxima();
      return;
    }
    const tau = FOME.segue.tau * (1 - e.prende) + 1e-3;
    vida.onde.x = amortecer(vida.onde.x, e.ele.x, tau, dt);
    vida.onde.y = amortecer(vida.onde.y, e.ele.y, tau, dt);
    vida.onde.z = e.ele.z;
    vida.atraso.passo(FOME.segue.foge * e.vento * (1 - e.prende), dt);
    // O baque: a boca bate e o corpo inteiro sente.
    if (e.mordeu && !vida.mordida) {
      vida.baque.velocidade += 14;
      engolir(1.15);
    } else if (e.pulsos > vida.pulsos && vida.t - vida.engolidas[0] > FOME.engole.descansa) engolir();
    vida.pulsos = e.pulsos;
    vida.mordida = e.mordeu;
    vida.baque.passo(0, dt);
    // (O relógio de fora pode voltar, numa captura com instante fixo.)
    if (vida.t < vida.engolidas[0]) vida.engolidas.fill(-99);
    if (vida.t >= vida.proxima) engolir();
    else if (vida.proxima - vida.t > FOME.engole.intervalo[1]) marcarProxima();
  }

  // O esforço no trecho q do corpo, agora: de -0,7 (juntou o corpo) a 1,1 (esticado);
  // entre uma tentativa e outra, -0,3. Cada trecho sente depois do da frente.
  let tentativa = 0;
  function esforcoEm(q) {
    if (vida.move === 0 || entrada.esforca === 0) return 0;
    const t = vida.t - ENTRADA.esforco.atraso * q;
    const x = t - FILA * Math.floor(t / FILA);
    if (x < TENTATIVAS[tentativa].de || x >= TENTATIVAS[tentativa].ate) {
      tentativa = 0;
      while (tentativa < TENTATIVAS.length - 1 && x >= TENTATIVAS[tentativa].ate) tentativa += 1;
    }
    const { de, ate, forca } = TENTATIVAS[tentativa];
    return entrada.esforca * vida.calma * (1.3 * forca * TENTATIVA((x - de) / (ate - de)) - 0.3);
  }
  // Quanto o trecho q está atrás (positivo) ou adiante do lugar dele na curva.
  function foraDoLugar(q) {
    const { puxa, ate } = ENTRADA.esforco;
    const atraso = entrada.segue > 0 ? faltaEm(entrada.p - entrada.segue * q) - faltaEm(entrada.p) : 0;
    return atraso - puxa * (0.08 + 0.92 * Math.exp(-((q / ate) ** 2))) * esforcoEm(q);
  }

  // A curva do caminho (CAMINHO, no roteiro), em pontos, da boca para longe, e
  // quanto se andou até cada um.
  const PASSOS = 160;
  const trilha = new Float32Array((PASSOS + 1) * 3);
  const andado = new Float32Array(PASSOS + 1);

  function montarEspinha(e) {
    const a = e.olhar * RAD;
    const l = e.mira * RAD;
    boca.set(e.lado, e.atras, e.fundo);
    frente.set(Math.sin(l) * Math.cos(a), -Math.cos(l) * Math.cos(a), Math.sin(a));
    atrasDaBoca.copy(boca).addScaledVector(frente, -CAMINHO.pescoco);
    junta.lerpVectors(atrasDaBoca, fixos[0], CAMINHO.junta);
    for (let i = 0; i <= PASSOS; i += 1) {
      caminho.getPoint(i / PASSOS, ponto);
      andado[i] = i === 0 ? 0 : andado[i - 1] + ponto.distanceTo(antes);
      ponto.toArray(trilha, i * 3);
      antes.copy(ponto);
    }
    // Cada amostra do corpo no lugar dela na curva: o que falta para a boca
    // chegar, mais o pescoço até ali. O fim do corpo fica preso no horizonte
    // (um pouco além, onde ele já é um fio): quanto mais a boca avança, mais o
    // pescoço estica. Quase tudo lá longe (o cubo): perto dela as peças ficam
    // encostadas, senão se soltavam.
    const total = andado[PASSOS];
    const falta = e.falta + vida.atraso.valor;
    vida.estica = Math.max(((total + 4 - falta) / e.raio - COMPRIMENTO) / (COMPRIMENTO * COMPRIMENTO), 0);
    const cubo = vida.estica / COMPRIMENTO;
    const espaco = COMPRIMENTO / AMOSTRAS;
    const { afina } = entrada ?? CAMINHO;
    let passo = 1;
    for (let n = 0; n < N; n += 1) {
      const q = n * espaco;
      const d = falta + e.raio * (q + cubo * q * q * q) + (entrada ? foraDoLugar(q) : 0);
      const u = limitar((total + 2 - d) / afina);
      esp.k[n] = u * u * (3 - 2 * u);
      esp.d[n] = d;
      if (d >= total) {
        ponto.copy(ultimo).addScaledVector(alem, d - total);
      } else {
        while (passo < PASSOS && andado[passo] < d) passo += 1;
        const t = limitar((d - andado[passo - 1]) / Math.max(andado[passo] - andado[passo - 1], 1e-5));
        for (let k = 0; k < 3; k += 1) ponto.setComponent(k, misturar(trilha[(passo - 1) * 3 + k], trilha[passo * 3 + k], t));
      }
      ponto.toArray(esp.p, n * 3);
    }
    // O tronco nada: ondas que correm da boca para trás, dos dois lados da espinha.
    if (vida.move > 0) {
      const { comprimento, periodo } = FOME.ondula;
      const amplitude = FOME.ondula.amplitude * (entrada ? 1 - 0.55 * entrada.apoia : 1); // apoiado, nada menos
      for (let i = 1; i < N; i += 1) {
        const q = (i / AMOSTRAS) * COMPRIMENTO;
        const a = amplitude * vida.move * limitar((q - 0.6) / 4) * e.raio;
        esp.p[i * 3] += a * ruido1d(q / comprimento - vida.t / periodo, 61);
        esp.p[i * 3 + 2] += a * 0.8 * ruido1d(q / comprimento - vida.t / periodo, 67);
      }
    }
    // A cabeça procura o escolhido (a origem), de rosto para quem olha.
    if (entrada) {
      paraEle.set(-esp.p[0], -esp.p[1], -esp.p[2]).normalize();
      paraOnde.set(0, 0, 1).sub(paraEle).multiplyScalar(entrada.paraQuemOlha).add(paraEle).normalize().multiplyScalar(entrada.busca * ENTRADA.inclina);
      for (let i = 0; i < N; i += 1) {
        const w = Math.max(1 - (i * espaco) / 4.5, 0) ** 2;
        esp.p[i * 3] += paraOnde.x * w;
        esp.p[i * 3 + 1] += paraOnde.y * w;
        esp.p[i * 3 + 2] += paraOnde.z * w;
      }
    }
    // Os eixos, levados de um ponto ao outro sem torcer.
    eixoN.set(1, 0, 0);
    for (let i = 0; i < N; i += 1) {
      const i0 = Math.max(i - 1, 0) * 3;
      const i1 = Math.min(i + 1, N - 1) * 3;
      eixoF.set(esp.p[i0] - esp.p[i1], esp.p[i0 + 1] - esp.p[i1 + 1], esp.p[i0 + 2] - esp.p[i1 + 2]).normalize();
      eixoN.addScaledVector(eixoF, -eixoN.dot(eixoF)).normalize();
      eixoB.crossVectors(eixoF, eixoN);
      eixoF.toArray(esp.f, i * 3);
      eixoN.toArray(esp.n, i * 3);
      eixoB.toArray(esp.b, i * 3);
      const q = (i / AMOSTRAS) * COMPRIMENTO;
      esp.r[i] = reta(PERFIL, q) * (1 + FOME.engole.incha * incha(q));
      if (entrada) apertar(i, q, e);
    }
  }
  // A forma da amostra i entre as paredes. O volume é o mesmo: onde ele encurtou, engrossa;
  // onde esticou, afina. E onde se apoia, alarga contra elas.
  function apertar(i, q, e) {
    // De que lado estão as paredes ali: a rua torcida àquela distância, no plano do anel.
    const a = torcaoNaRua(-e.ele.z - esp.p[i * 3 + 2], e.torcida);
    const c = Math.cos(a);
    const s = Math.sin(a);
    ladoDaRua.set(c, s, 0).addScaledVector(eixoF, -(c * eixoF.x + s * eixoF.y)).normalize().toArray(esp.lado, i * 3);
    const j = Math.max(i, 1);
    const passo = (esp.d[j] - esp.d[j - 1]) / (e.raio * (COMPRIMENTO / AMOSTRAS));
    const deSempre = 1 + (3 * vida.estica * q * q) / COMPRIMENTO;
    const muda = entrada.engrossa * (Math.sqrt(deSempre / Math.max(passo, 0.2)) - 1);
    // (No máximo 16% mais grosso e 32% mais fino: além disso a cabeça estufava ao escorregar.)
    const ate = muda > 0 ? 0.16 : 0.32;
    const grosso = 1 + ate * Math.tanh(muda / ate);
    // O apoio (-1 a 1) é da rua, que passa por ele.
    const { largo, alto, passo: deQuanto } = ENTRADA.apoios;
    const apoio = entrada.apoia * limitar(q / 1.2) * ruido1d((esp.d[i] - vida.desceu) / deQuanto, 107) * 1.6;
    esp.apoio[i] = Math.max(apoio, 0);
    esp.largo[i] = entrada.largura * grosso * (1 + largo * apoio);
    esp.alto[i] = entrada.altura * grosso * (1 - alto * apoio);
  }

  // Uma amostra da espinha em q, em "am". Na entrada, também para onde estão a parede ("lado")
  // e o outro sentido ("cima"), o quanto ele alarga em cada um e a meia largura que cabe ali.
  const am = {
    p: new THREE.Vector3(),
    f: new THREE.Vector3(),
    n: new THREE.Vector3(),
    b: new THREE.Vector3(),
    r: 1,
    k: 1,
    lado: new THREE.Vector3(),
    cima: new THREE.Vector3(),
    largo: 1,
    alto: 1,
    vao: 0,
  };
  function amostrar(q) {
    const x = limitar(q / COMPRIMENTO) * AMOSTRAS;
    const i = Math.min(Math.floor(x), AMOSTRAS - 1);
    const t = x - i;
    const a = i * 3;
    const b = a + 3;
    for (let k = 0; k < 3; k += 1) {
      am.p.setComponent(k, misturar(esp.p[a + k], esp.p[b + k], t));
      am.f.setComponent(k, misturar(esp.f[a + k], esp.f[b + k], t));
      am.n.setComponent(k, misturar(esp.n[a + k], esp.n[b + k], t));
      am.b.setComponent(k, misturar(esp.b[a + k], esp.b[b + k], t));
    }
    am.r = misturar(esp.r[i], esp.r[i + 1], t);
    am.k = misturar(esp.k[i], esp.k[i + 1], t);
    if (!entrada) return;
    am.largo = misturar(esp.largo[i], esp.largo[i + 1], t);
    am.alto = misturar(esp.alto[i], esp.alto[i + 1], t);
    am.vao = entrada.vao * (1 + ENTRADA.apoios.empurra * misturar(esp.apoio[i], esp.apoio[i + 1], t));
    for (let k = 0; k < 3; k += 1) am.lado.setComponent(k, misturar(esp.lado[a + k], esp.lado[b + k], t));
    am.cima.crossVectors(am.f, am.lado);
  }

  const radial = new THREE.Vector3();
  const eixoX = new THREE.Vector3();
  const eixoY = new THREE.Vector3();
  const eixoZ = new THREE.Vector3();
  const raiz = new THREE.Vector3();
  const matriz = new THREE.Matrix4();
  const giro = new THREE.Matrix4();
  const paraEle = new THREE.Vector3();
  const paraOnde = new THREE.Vector3();
  const ladoDaRua = new THREE.Vector3();
  // Do centro do anel até a pele, numa direção: 1, ou, na entrada, o corpo alargado ali.
  const pele = new THREE.Vector3();
  function ateAPele(direcao) {
    pele.copy(direcao);
    if (entrada) pele.addScaledVector(am.lado, direcao.dot(am.lado) * (am.largo - 1)).addScaledVector(am.cima, direcao.dot(am.cima) * (am.alto - 1));
    return pele;
  }
  // Quem passa do vão é achatado na direção das paredes, na medida dele: o de dentro fica como
  // está. Devolve a fração que cabe.
  const noVao = (meiaLargura) => 1 / (1 + (meiaLargura / am.vao) ** 4) ** 0.25;
  // O centro e a meia medida de cada forma, para saber até onde a peça vai sem olhar os cantos.
  const caixas = malhas.map(({ geometry }) => {
    geometry.computeBoundingBox();
    return { centro: geometry.boundingBox.getCenter(new THREE.Vector3()), meia: geometry.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5).toArray() };
  });
  const meioDaPeca = new THREE.Vector3();
  function achatar(matrizDela, { centro, meia }) {
    const { x, y, z } = am.lado;
    const el = matrizDela.elements;
    let largo = Math.abs(meioDaPeca.copy(centro).applyMatrix4(matrizDela).sub(am.p).dot(am.lado));
    for (let k = 0; k < 3; k += 1) largo += meia[k] * Math.abs(el[k * 4] * x + el[k * 4 + 1] * y + el[k * 4 + 2] * z);
    const tira = noVao(largo) - 1;
    for (let k = 0; k < 16; k += 4) {
      const quanto = tira * (k < 12 ? el[k] * x + el[k + 1] * y + el[k + 2] * z : (el[12] - am.p.x) * x + (el[13] - am.p.y) * y + (el[14] - am.p.z) * z);
      el[k] += x * quanto;
      el[k + 1] += y * quanto;
      el[k + 2] += z * quanto;
    }
  }
  // As esferas do corpo, para a rua ceder: o centro (x, y, z), o raio (w) e, na entrada, a
  // medida exata do que há nela: até onde vai para a parede do lado "lado" ("largo"), para a
  // outra ("outro") e no outro sentido ("alto").
  const esferaNova = () => ({ x: 0, y: 0, z: 0, w: 0, largo: 0, outro: 0, alto: 0, lado: new THREE.Vector3() });
  const esferas = Array.from({ length: ESFERAS.tronco + ESFERAS.coroa }, esferaNova);
  function porEsfera(i, onde, raio) {
    const esfera = esferas[i];
    esfera.x = onde.x;
    esfera.y = onde.y;
    esfera.z = onde.z;
    esfera.w = raio;
    esfera.largo = 0;
    esfera.outro = 0;
    esfera.alto = 0;
    esfera.lado.copy(am.lado);
  }
  // Cada peça conta sempre na mesma esfera: trocando a cada quadro, a parede estalava.
  pecas.forEach((peca) => {
    if (peca.boca > 0) peca.esfera = ESFERAS.tronco + (peca.boca === 2 ? 1 : 0);
    else peca.esfera = Math.min(Math.round((peca.q / COMPRIMENTO) * (ESFERAS.tronco - 1)), ESFERAS.tronco - 1);
  });
  const doMeio = new THREE.Vector3();
  const ladosDaPeca = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  // A medida exata, pelos cantos das peças: "para a parede" é o centro mais as três metades;
  // no outro sentido, o canto mais longe (o que sobra tirando o que vai para a parede).
  function medirEsferas() {
    for (let i = 0; i < pecas.length; i += 1) {
      const peca = pecas[i];
      const esfera = esferas[peca.esfera];
      const { centro, meia } = caixas[peca.malha];
      malhas[peca.malha].getMatrixAt(peca.lugar, matriz);
      doMeio.copy(centro).applyMatrix4(matriz);
      doMeio.set(doMeio.x - esfera.x, doMeio.y - esfera.y, doMeio.z - esfera.z);
      const para = doMeio.dot(esfera.lado);
      doMeio.addScaledVector(esfera.lado, -para);
      let mais = 0;
      let soma = doMeio.lengthSq();
      for (let k = 0; k < 3; k += 1) {
        const eixo = ladosDaPeca[k].fromArray(matriz.elements, k * 4).multiplyScalar(meia[k]);
        const paraLa = eixo.dot(esfera.lado);
        mais += Math.abs(paraLa);
        soma += eixo.addScaledVector(esfera.lado, -paraLa).lengthSq();
      }
      const [a, b, c] = ladosDaPeca;
      const ma = doMeio.dot(a);
      const mb = doMeio.dot(b);
      const mc = doMeio.dot(c);
      const ab = a.dot(b);
      const ac = a.dot(c);
      const bc = b.dot(c);
      const cantos = Math.max(
        Math.abs(ma + mb + mc) + ab + ac + bc,
        Math.abs(ma + mb - mc) + ab - ac - bc,
        Math.abs(ma - mb + mc) - ab + ac - bc,
        Math.abs(ma - mb - mc) - ab - ac + bc,
      );
      esfera.largo = Math.max(esfera.largo, para + mais);
      esfera.outro = Math.max(esfera.outro, mais - para);
      esfera.alto = Math.max(esfera.alto, Math.sqrt(Math.max(soma + 2 * cantos, 0)));
    }
  }
  const coroa = { raio: 1, adiante: 1 }; // até onde as torres da boca chegam, agora
  const tomDoCorpo = new THREE.Color();
  const corDosSoltos = new THREE.Color(); // a dos prédios arrancados, a caminho dele (cidade.js)
  let corLida = null;
  const doEixo = new THREE.Vector3();
  const pontas = new Float32Array(pecas.length * 3); // onde prender a peça da ponta de cada pétala

  // Um quadro. "e": o estado do roteiro (devoradorEm, em roteiro.js), mais:
  // ele (onde está o escolhido, na vista da câmera), giro (a câmera rolada, em
  // radianos), camera, cor e forca da luz dele, e o que "viver" pede.
  function atualizar(e) {
    grupo.visible = e.existe > 0;
    if (!grupo.visible) {
      vida.novo = true;
      return;
    }
    entrada = e.entrada ?? null;
    viver(e);
    porNaRua(e.camera.aspect, e.torcida, -e.ele.z);
    montarEspinha(e);
    const R = e.raio * (1 + 0.05 * vida.baque.valor);
    // A garganta puxa: com que força agora, e onde a onda dela está.
    const { garganta } = FOME;
    const puxando = vida.move * (0.35 + 0.65 * maisSuave(0.5 + 0.5 * ruido1d(vida.t / garganta.calma, 73)));
    const folego = vida.move * FOME.respira.graus * (respirar(vida.t, FOME.respira.periodo) - 0.4) * (1 - e.fecha);
    const abreMais = entrada ? ENTRADA.esforco.abre * esforcoEm(0) : 0;
    const apertado = entrada !== null && entrada.vao < 12;
    coroa.raio = R;
    coroa.adiante = 0;
    for (let i = 0; i < pecas.length; i += 1) {
      const peca = pecas[i];
      amostrar(peca.q);
      let volta = peca.volta * RAD;
      if (entrada) volta += ENTRADA.esforco.torce * RAD * Math.exp(-peca.q / 4) * esforcoEm(peca.q);
      if (peca.anel > 0) volta += puxando * garganta.torce * RAD * (peca.anel % 2 ? 1 : -1) * ruido1d(vida.t / (garganta.periodo * 1.6) + peca.anel * 0.3, 79);
      radial.copy(am.n).multiplyScalar(Math.cos(volta)).addScaledVector(am.b, Math.sin(volta)).normalize();
      // O quanto a ponta se afasta do eixo: o fixo dela e a boca.
      let abre = peca.abre;
      if (peca.boca === 2) abre += e.ponta + folego;
      else if (peca.boca > 0) abre += (e.petala + folego + abreMais) * peca.boca;
      if (peca.tampa) abre += TAMPA * peca.tampa * (1 - e.fecha) * (entrada ? entrada.tampa : 1);
      if (vida.move > 0) {
        // As torres da boca mastigam, cada uma no seu tempo, e abrem com o
        // baque; as escamas levantam quando a engolida passa.
        if (peca.boca > 0) {
          abre += FOME.mastiga.graus * ruido1d(vida.t / FOME.mastiga.periodo + peca.sorte * 50, 71) * (1 - 0.6 * e.fecha) + 9 * vida.baque.valor;
        } else if (peca.anel > 0) {
          // Abrem depressa e fecham devagar, um anel depois do outro.
          abre += puxando * garganta.graus * (2 * respirar(vida.t, garganta.periodo, 0.32, -peca.anel * garganta.atraso) - 1) + FOME.engole.abre * incha(peca.q);
        } else if (!peca.dentro) abre += FOME.engole.escamas * Math.max(incha(peca.q), 0);
      }
      const c = Math.cos(abre * RAD);
      const s = Math.sin(abre * RAD);
      eixoY.copy(am.f).multiplyScalar(c).addScaledVector(radial, s).normalize();
      eixoZ.copy(radial).multiplyScalar(c).addScaledVector(am.f, -s).normalize();
      if (peca.dentro && peca.anel === 0) eixoZ.negate();
      eixoX.crossVectors(eixoY, eixoZ).normalize();
      ateAPele(radial);
      if (peca.elo >= 0) raiz.fromArray(pontas, peca.elo * 3);
      else raiz.copy(am.p).addScaledVector(pele, peca.raio * am.r * am.k * R);
      let t = peca.tam * R * am.k * misturar(peca.curta, 1, e.fecha);
      let estica = 1;
      if (entrada) {
        // A peça acompanha a grossura; e a torre do lado dele estica primeiro.
        t *= misturar(1, pele.length(), peca.boca > 0 ? 0.6 : 0.95);
        if (peca.boca > 0) estica += entrada.busca * ENTRADA.alcanca * Math.max(radial.dot(paraEle), 0) - entrada.encolhe * (peca.tampa ?? 0);
      }
      // As do pescoço esticam um pouco com ele; o resto da distância são vãos.
      const comprida = peca.boca > 0 || peca.dentro ? 1 : Math.min(1 + (vida.estica * peca.q * peca.q) / COMPRIMENTO, 2.6);
      const alto = (peca.boca === 2 ? t * e.alonga : t * comprida) * estica;
      if (peca.boca === 2 && !peca.tampa) {
        doEixo.copy(raiz).addScaledVector(eixoY, alto * 2.2).sub(am.p);
        const adiante = doEixo.dot(am.f);
        coroa.adiante = Math.max(coroa.adiante, adiante);
        coroa.raio = Math.max(coroa.raio, Math.sqrt(Math.max(doEixo.lengthSq() - adiante * adiante, 0)));
      }
      matriz.makeBasis(eixoX.multiplyScalar(t), eixoY, eixoZ.multiplyScalar(t));
      if (peca.boca === 1) doEixo.copy(raiz).addScaledVector(eixoY, t * PRENDE).toArray(pontas, i * 3);
      matriz.elements[4] *= alto;
      matriz.elements[5] *= alto;
      matriz.elements[6] *= alto;
      matriz.setPosition(raiz);
      if (peca.gira !== 0) matriz.multiply(giro.makeRotationY(peca.gira * RAD));
      if (peca.tomba !== 0) matriz.multiply(giro.makeRotationZ(peca.tomba * RAD));
      if (apertado) achatar(matriz, caixas[peca.malha]);
      malhas[peca.malha].setMatrixAt(peca.lugar, matriz);
    }
    malhas.forEach((malha) => {
      malha.instanceMatrix.needsUpdate = true;
    });
    // O forro.
    for (let a = 0; a <= aneis; a += 1) {
      const q = 0.08 + (a / aneis) * (COMPRIMENTO - 0.1);
      amostrar(q);
      const raio = am.r * am.k * R * FORRO.raio;
      for (let l = 0; l < lados; l += 1) {
        const g = (l / lados) * 2 * Math.PI;
        radial.copy(am.n).multiplyScalar(Math.cos(g)).addScaledVector(am.b, Math.sin(g));
        ateAPele(radial);
        if (apertado) {
          const paraLa = pele.dot(am.lado);
          pele.addScaledVector(am.lado, paraLa * (noVao(raio * Math.abs(paraLa)) - 1));
        }
        posicoesForro.setXYZ(a * lados + l, am.p.x + pele.x * raio, am.p.y + pele.y * raio, am.p.z + pele.z * raio);
      }
    }
    posicoesForro.needsUpdate = true;
    // As esferas do corpo, no espaço dele (corpoNaVista as leva para a vista).
    for (let i = 0; i < ESFERAS.tronco; i += 1) {
      amostrar((i / (ESFERAS.tronco - 1)) * COMPRIMENTO);
      let raio = am.r + ESFERAS.escamas;
      if (entrada) raio = entrada.gordo * (am.r * am.largo + ESFERAS.escamas * misturar(1, am.largo, 0.6));
      porEsfera(i, am.p, R * am.k * raio);
    }
    amostrar(0);
    for (let i = 0; i < ESFERAS.coroa; i += 1) {
      const u = (i + 1) / ESFERAS.coroa;
      doEixo.copy(am.p).addScaledVector(am.f, coroa.adiante * (u - 0.3));
      porEsfera(ESFERAS.tronco + i, doEixo, misturar(R, coroa.raio, u) * (entrada ? am.largo : 1));
    }
    if (entrada && entrada.naMedida > 0) medirEsferas();

    // No lugar: em volta dele, no espaço da câmera, rolado com ela.
    grupo.matrix.makeRotationZ(e.giro).setPosition(vida.onde);
    grupo.matrix.premultiply(e.camera.matrixWorld);
    grupo.matrixWorldNeedsUpdate = true;
    u.ele.value.copy(e.ele);
    u.cor.value.copy(e.cor);
    // A cor dele: o tom de "corpo", com a claridade do verde da luz.
    if (corLida !== e.corpo) {
      corLida = e.corpo;
      tomDoCorpo.set(e.corpo);
    }
    const claridade = luzDe(e.cor) / Math.max(luzDe(tomDoCorpo), 1e-6);
    u.corpo.value.copy(tomDoCorpo).multiplyScalar(claridade * e.claro);
    corDosSoltos.copy(tomDoCorpo).multiplyScalar(claridade * e.soltos);
    u.verde.value.fromArray(e.verde);
    u.perto.value = e.perto;
    u.resta.value = e.resta;
    u.borda.value = e.borda;
    u.goela.value = e.goela;
    u.forca.value = e.forca;
    u.raioInverso2.value = 1 / (e.alcance * e.alcance);
    u.janelas.value = e.janelas;
    u.existe.value = e.sobra;
    u.garganta.value.set((vida.t / garganta.periodo) % 1, puxando);
    u.ambiente.value = e.ambiente;
    u.vaza.value = e.vaza;
    u.fecha.value = e.fecha;
    u.aro.value = e.aro;
    u.acende.value = e.acende;
    u.sombraDeFora.value = e.sombraDeFora;
    u.sombraDeDentro.value = e.sombraDeDentro;
    const { janelas } = FOME.engole;
    u.engole.value.set(ondeVai(0), forcaDaEngolida(0) * janelas * e.sobra, ondeVai(1), forcaDaEngolida(1) * janelas * e.sobra);
  }

  // Onde está a boca, na vista da câmera (depois de atualizar), e o fôlego dela
  // agora, de 0 a 1 (pos/erro.js: a imagem cede junto).
  function ondeEstaABoca(saida) {
    return saida.fromArray(esp.p).applyMatrix4(giro.makeRotationZ(vida.giro)).add(vida.onde);
  }
  // Um ponto "adiante" da boca, para onde ela olha (negativo: dentro da garganta).
  function adianteDaBoca(adiante, saida) {
    return saida.fromArray(esp.f).multiplyScalar(adiante).add(ponto.fromArray(esp.p)).applyMatrix4(giro.makeRotationZ(vida.giro)).add(vida.onde);
  }
  // O corpo em esferas (esferaNova, acima), na vista da câmera, em "saida".
  function corpoNaVista(saida = esferas.map(esferaNova)) {
    giro.makeRotationZ(vida.giro);
    for (let i = 0; i < esferas.length; i += 1) {
      const esfera = esferas[i];
      const la = saida[i];
      ponto.set(esfera.x, esfera.y, esfera.z).applyMatrix4(giro).add(vida.onde);
      la.x = ponto.x;
      la.y = ponto.y;
      la.z = ponto.z;
      la.w = esfera.w;
      la.largo = esfera.largo;
      la.outro = esfera.outro;
      la.alto = esfera.alto;
      la.lado.copy(esfera.lado).applyMatrix4(giro);
    }
    return saida;
  }
  const respiro = () => vida.move * respirar(vida.t, FOME.respira.periodo);

  return { grupo, atualizar, ondeEstaABoca, adianteDaBoca, corpoNaVista, corDosSoltos, respiro, u, quantas: pecas.length };
}
