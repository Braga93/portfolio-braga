// O Devorador: quem persegue o escolhido na queda (docs/queda/Perseguidores.md).
// Um bicho só, feito dos prédios que ele arranca: uma garganta de andares que
// vem do alto, de onde ele caiu, e acaba numa boca em anel de torres. A boca
// abre atrás dele e, no fim, fecha em volta dele, com a luz dele dentro.
//
// - As peças (public/queda/devorador.glb, tools/devorador_pecas.py) são nove
//   pedaços de prédio com a textura da cidade. Cada tipo é uma malha em
//   instâncias. São rígidas: um prédio não dobra, quem dobra é a espinha.
// - A espinha desliza por uma curva que vem do fundo da rua, por dentro da fresta
//   por onde ele cai (CAMINHO, no roteiro), no espaço da câmera e no quadro da
//   queda: +y é de onde ele vem (a câmera rola, e o bicho rola junto), +z é para
//   quem olha. Uma unidade tem o tamanho dele (1,8 m na gravação): perto de 1 da
//   cena. A rua abre para ele passar (cidade/cidade.js, morder).
// - As matrizes são feitas aqui, por quadro, em vetores que já existem (a
//   cidade faz o mesmo com 1.728 blocos). O roteiro (DEVORADOR, em roteiro.js)
//   diz onde está a boca, a grossura, a abertura e o quanto dele existe.
// - A luz é uma só, a dele: cada peça a recebe de onde ele está, e o resto é
//   preto. As janelas são o que ele engoliu: acendem de dentro.
// - Um forro preto por dentro das peças fecha os vãos: é ele que faz a silhueta
//   ser uma forma só, e não entulho.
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
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { amortecer, Mola } from '../animacao/amortecer.js';
import { maisSuave } from '../animacao/eases.js';
import { respirar, ruido1d, sorteador, sortearEm } from '../animacao/ruido.js';
import { torcaoNaRua } from '../cidade/cidade.js';
import { CAMINHO } from './roteiro.js';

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
const DENTRO_BRILHA = 1.9; // as janelas da garganta, sobre as de fora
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

// Quanto as torres da frente ficam recolhidas com a boca aberta (graus).
const TAMPA = 62;
const RAD = Math.PI / 180;
const limitar = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const misturar = (a, b, t) => a + (b - a) * t;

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
  // dele só sai pelas janelas.
  // As do lado de quem olha ("tampa") ficam recolhidas com a boca aberta, para
  // a garganta aparecer, e descem por último.
  const PETALAS = 12;
  const FRENTE = 3; // a 90 graus, o lado da câmera
  for (let i = 0; i < PETALAS; i += 1) {
    const volta = ((i + entre(-0.08, 0.08)) / PETALAS) * 360;
    const raiz = por({ tipo: 'Torre', q: 0.02, volta, raio: 1, tam: entre(0.6, 0.66), abre: 0, boca: 1, tampa: i === FRENTE ? 1 : Math.abs(i - FRENTE) === 1 ? 0.55 : 0 });
    por({ tipo: ['Torre', 'Dente', 'Parede', 'Torre'][i % 4], q: 0, volta: volta + entre(-3, 3), raio: 1, tam: entre(0.52, 0.6), abre: 0, boca: 2, elo: raiz, tampa: i === FRENTE ? 1 : Math.abs(i - FRENTE) === 1 ? 0.55 : 0 });
  }
  for (let i = 0; i < PETALAS; i += 1) {
    por({ tipo: escolher(['Torre', 'Agulha', 'Parede']), q: 0.34, volta: ((i + 0.5) / PETALAS) * 360, raio: 1.05, tam: entre(0.6, 0.7), abre: 6, boca: 0.7, tampa: i === FRENTE || i === FRENTE - 1 ? 0.9 : 0 });
  }
  // Os dentes de dentro: menores, apontados para o meio.
  for (let i = 0; i < 18; i += 1) {
    por({ tipo: 'Dente', q: entre(0.12, 0.26), volta: ((i + entre(-0.15, 0.15)) / 18) * 360, raio: 0.88, tam: entre(0.2, 0.29), abre: -30, boca: 0.5, dentro: true });
  }
  // O corpo, em anéis: escamas de prédio, com as pontas para a boca.
  const ESPACO = 0.52;
  for (let k = 0; k < 17; k += 1) {
    const q = 0.62 + k * ESPACO;
    const n = 10 + (k > 8 ? 1 : 0);
    for (let i = 0; i < n; i += 1) {
      const volta = ((i + (k % 2) * 0.5 + entre(-0.14, 0.14)) / n) * 360;
      // Do lado de quem olha, os primeiros anéis são curtos com a boca aberta:
      // as pontas deles passavam da borda e tapavam a garganta. Com ela fechada
      // voltam ao tamanho, e não sobra vão entre a cabeça e o pescoço.
      const naBeira = k < 3 && Math.abs(volta - 90) < 75;
      por({
        tipo: escolher(['Torre', 'Torre', 'Canto', 'Bloco', 'Lajes', 'Agulha', 'Parede', 'Torre']),
        q: q + entre(-0.14, 0.14),
        volta,
        raio: naBeira ? 1.04 : entre(0.96, 1.06),
        tam: entre(0.5, 0.74) * reta(PERFIL, q),
        curta: naBeira ? 0.36 + 0.16 * k : 1,
        abre: entre(5, 15),
      });
    }
  }
  // O resto do tronco, que só se vê de longe: menos peças, e maiores.
  for (let k = 0; k < 9; k += 1) {
    const q = 9.5 + k * 0.85;
    for (let i = 0; i < 8; i += 1) {
      por({
        tipo: escolher(['Torre', 'Canto', 'Torre', 'Bloco', 'Lajes']),
        q: q + entre(-0.2, 0.2),
        volta: ((i + (k % 2) * 0.5 + entre(-0.14, 0.14)) / 8) * 360,
        raio: entre(0.96, 1.06),
        tam: entre(0.72, 0.98) * reta(PERFIL, q),
        abre: entre(5, 15),
      });
    }
  }
  // As que escapam da linha: quebram o contorno.
  for (let i = 0; i < 18; i += 1) {
    const q = entre(0.9, 8);
    por({ tipo: escolher(['Agulha', 'Torre', 'Lajes']), q, volta: entre(0, 360), raio: 1, tam: entre(0.45, 0.72), abre: entre(22, 46), tomba: entre(-14, 14) });
  }
  // O miúdo, encaixado entre as grandes.
  for (let i = 0; i < 64; i += 1) {
    por({ tipo: escolher(['Caco', 'Bloco', 'Caco']), q: entre(0.3, 8.6), volta: entre(0, 360), raio: entre(1.04, 1.16), tam: entre(0.14, 0.27), abre: entre(-40, 60), tomba: entre(-60, 60) });
  }
  // Os anéis da garganta: fileiras de torres que saem da parede para o meio, um
  // anel atrás do outro, cada um deixando ver o de trás. São o que vive lá dentro
  // (FOME.garganta). Só com a parede, de frente as lajes tapavam as janelas, e a
  // boca virava um tubo liso.
  for (let k = 0; k < ANEIS_DA_GARGANTA; k += 1) {
    const n = 15;
    for (let i = 0; i < n; i += 1) {
      por({
        tipo: k % 2 ? 'Parede' : 'Bloco',
        q: ANEL.de + k * ANEL.passo,
        volta: ((i + (k % 2) * 0.5) / n) * 360,
        raio: 0.84,
        tam: (k % 2 ? 0.27 : 0.33) * entre(0.97, 1.05) * reta(PERFIL, ANEL.de + k * ANEL.passo),
        abre: -64,
        gira: 0,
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

const LIMIAR_JANELA = [0.3, 0.75];
// A partir de "PERTO" (unidades da câmera), com a distância: o corpo vai para a
// cor da névoa (a dele, escura) e as janelas brilham mais, cada um com a sua
// medida.
const PERTO = 9;
const LUZ_NO_PESCOCO = { forca: 0.24, alcance: 16 };
const SOME = { corpo: 30, janelas: 7 };
const NEVOA = 0.012;

export function criarDevorador(modelo, cidade) {
  const malhaDaCidade = cidade?.scene?.getObjectByProperty('isMesh', true);
  if (!modelo?.scene || !malhaDaCidade) return null;
  const formas = {};
  modelo.scene.traverse((o) => {
    if (o.isMesh) formas[o.name] = o.geometry;
  });
  const pecas = montarCorpo().filter(({ tipo }) => formas[tipo]);

  const u = {
    ele: uniform(new THREE.Vector3(0, 0, -6)), // onde a luz está, na vista da câmera
    cor: uniform(new THREE.Color()),
    forca: uniform(0),
    raioInverso2: uniform(1),
    ambiente: uniform(0.012),
    janelas: uniform(0.05),
    existe: uniform(1), // 0 depois do corte da luz: nem a névoa fica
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
  const luzEm = (dureza) => {
    const ate = u.ele.sub(vista);
    const d2 = ate.dot(ate).max(1e-4);
    const frente = normalView.dot(ate).mul(d2.inverseSqrt());
    const lambert = frente.add(dureza).div(1 + dureza).max(0);
    return u.forca.mul(lambert).div(d2.mul(u.raioInverso2).add(1));
  };
  material.colorNode = (() => {
    const pintura = original.map ? texture(original.map, uv()).rgb : vec3(0.5);
    // O corpo faz sombra nele mesmo: a boca tapa a luz para o que está atrás
    // dela, e para dentro da garganta a luz some mais devagar. A raiz de cada
    // peça, enfiada debaixo das outras, é escura.
    const tapado = mix(dados.x.mul(u.sombraDeFora), dados.x.mul(u.sombraDeDentro), dados.z).negate().exp();
    const raizEscura = smoothstep(0.1, 1.1, positionGeometry.y).mul(0.75).add(0.25);
    // Um resto de ambiente, de cima e de frente, só para a forma não virar mancha.
    // (No pescoço, mais: a luz dele não chega lá, e é o corpo que diz o tamanho.)
    const doPescoco = smoothstep(0.8, 3, dados.x).mul(dados.z.oneMinus()).add(1);
    const faceta = normalView.dot(vec3(-0.42, 0.74, 0.52)).max(0).mul(0.85).add(0.15);
    // A luz dele que chega ao pescoço: fraca, de longe e de um lado só, o que
    // está virado para ele. É o que dá volume ao corpo na vinda.
    const atePescoco = u.ele.sub(vista);
    const d2 = atePescoco.dot(atePescoco).max(1e-4);
    const noPescoco = normalView.dot(atePescoco).mul(d2.inverseSqrt()).max(0).mul(u.forca).mul(LUZ_NO_PESCOCO.forca).div(d2.div(LUZ_NO_PESCOCO.alcance ** 2).add(1));
    const claro = luzEm(0.08).mul(tapado).add(noPescoco.mul(doPescoco.sub(1))).mul(raizEscura).add(u.ambiente.mul(doPescoco).mul(faceta).mul(raizEscura));
    const cor = pintura.mul(pintura.add(0.25)).mul(u.cor).mul(claro);
    // As janelas (as mesmas da textura da cidade, cidade.js).
    const k = uv();
    const regiao = step(0.682, k.x).mul(step(k.x, 0.938)).mul(step(k.y, 0.668));
    const px = k.mul(1024).sub(vec2(698, 2.5));
    const numero = floor(px.x.div(52)).add(floor(px.y.div(56.8)).mul(17)).add(floor(dados.y.mul(977)).mul(131));
    const vidro = original.metalnessMap ? smoothstep(LIMIAR_JANELA[0], LIMIAR_JANELA[1], texture(original.metalnessMap, k).b) : float(1);
    // De longe, a média delas: uma a uma, menores que um pixel, elas piscariam.
    const passo = fwidth(px).div(vec2(52, 56.8));
    const nitido = smoothstep(0.3, 0.7, passo.x.max(passo.y)).oneMinus();
    const acesa = mix(float(0.25), step(0.62, hash(numero)).mul(mix(float(0.3), float(1), hash(numero.add(31)))), nitido);
    // A onda de engolir passa acendendo as janelas.
    const ondaEm = (onde, forca) => {
      const longe = dados.x.sub(onde).div(FOME.engole.largura);
      return longe.mul(longe).negate().exp().mul(forca);
    };
    const onda = ondaEm(u.engole.x, u.engole.y).add(ondaEm(u.engole.z, u.engole.w));
    // Com a boca fechada, a luz dele sai pelas janelas de quem está perto.
    const ate = u.ele.sub(vista);
    const perto = float(1).div(ate.dot(ate).mul(0.8).add(1));
    const vaza = u.cor.mul(u.vaza.mul(perto.mul(perto)).mul(mix(float(0.25), float(1), hash(numero.add(77))))).mul(regiao.mul(vidro));
    // As da garganta são mais acesas, e clareiam com o anel que está abrindo.
    const noAnel = dados.x.sub(ANEL.de).div(ANEL.passo).add(1).mul(FOME.garganta.atraso);
    const aberto = cos(u.garganta.x.sub(noAnel).sub(0.32).mul(2 * Math.PI)).mul(0.5).add(0.5);
    const daqui = mix(float(1), aberto.mul(aberto).mul(u.garganta.y).mul(FOME.garganta.janelas / NORMAL_DAS_JANELAS).add(DENTRO_BRILHA), dados.z);
    const janela = u.corJanela.mul(regiao.mul(vidro).mul(acesa)).mul(u.janelas.mul(daqui).add(onda)).add(vaza);
    // Ao longe o corpo some numa névoa escura, e o que se vê são as janelas: uma
    // fileira de luzes pequenas, que diz o tamanho dele antes da forma.
    const longe = vista.length().sub(PERTO).max(0);
    const naNevoa = longe.div(-SOME.corpo).exp();
    const brilham = longe.div(SOME.janelas).add(1);
    return vec4(mix(u.cor.mul(NEVOA), cor, naNevoa).mul(u.existe).add(janela.mul(brilham)), 0);
  })();
  material.opacityNode = float(0);

  const grupo = new THREE.Group();
  grupo.matrixAutoUpdate = false;
  const malhas = [];
  Object.entries(formas).forEach(([tipo, geometria]) => {
    const lista = [];
    pecas.forEach((peca, i) => {
      if (peca.tipo !== tipo) return;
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
  materialForro.colorNode = vec4(0, 0, 0, 0);
  materialForro.opacityNode = float(0);
  const forro = new THREE.Mesh(geometriaForro, materialForro);
  forro.frustumCulled = false;
  forro.renderOrder = ORDEM;
  grupo.add(forro);

  // A espinha, em amostras igualmente espaçadas: o ponto e os três eixos (f,
  // para a boca; n e b, em volta).
  const N = AMOSTRAS + 1;
  // (E "k": o quanto ele afina ali, de 0 no horizonte a 1.)
  const esp = { k: new Float32Array(N), p: new Float32Array(N * 3), f: new Float32Array(N * 3), n: new Float32Array(N * 3), b: new Float32Array(N * 3), r: new Float32Array(N) };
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
    const perto = limitar(aspecto / CAMINHO.cabe, CAMINHO.menos, 1);
    for (let i = 0; i < fixos.length; i += 1) {
      const [acima, distancia] = CAMINHO.pontos[i];
      const a = torcaoNaRua(distancia, Math.min(torcida, CAMINHO.torce));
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
    let passo = 1;
    for (let n = 0; n < N; n += 1) {
      const q = n * espaco;
      const d = falta + e.raio * (q + cubo * q * q * q);
      const u = limitar((total + 2 - d) / CAMINHO.afina);
      esp.k[n] = u * u * (3 - 2 * u);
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
      const { amplitude, comprimento, periodo } = FOME.ondula;
      for (let i = 1; i < N; i += 1) {
        const q = (i / AMOSTRAS) * COMPRIMENTO;
        const a = amplitude * vida.move * limitar((q - 0.6) / 4) * e.raio;
        esp.p[i * 3] += a * ruido1d(q / comprimento - vida.t / periodo, 61);
        esp.p[i * 3 + 2] += a * 0.8 * ruido1d(q / comprimento - vida.t / periodo, 67);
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
    }
  }

  // Uma amostra da espinha em q, em "am".
  const am = { p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3(), r: 1, k: 1 };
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
  }

  const radial = new THREE.Vector3();
  const eixoX = new THREE.Vector3();
  const eixoY = new THREE.Vector3();
  const eixoZ = new THREE.Vector3();
  const raiz = new THREE.Vector3();
  const matriz = new THREE.Matrix4();
  const giro = new THREE.Matrix4();
  const esferas = Array.from({ length: ESFERAS.tronco + ESFERAS.coroa }, () => new THREE.Vector4());
  const coroa = { raio: 1, adiante: 1 }; // até onde as torres da boca chegam, agora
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
    viver(e);
    porNaRua(e.camera.aspect, e.torcida, -e.ele.z);
    montarEspinha(e);
    const R = e.raio * (1 + 0.05 * vida.baque.valor);
    // A garganta puxa: com que força agora, e onde a onda dela está.
    const { garganta } = FOME;
    const puxando = vida.move * (0.35 + 0.65 * maisSuave(0.5 + 0.5 * ruido1d(vida.t / garganta.calma, 73)));
    const folego = vida.move * FOME.respira.graus * (respirar(vida.t, FOME.respira.periodo) - 0.4) * (1 - e.fecha);
    coroa.raio = R;
    coroa.adiante = 0;
    for (let i = 0; i < pecas.length; i += 1) {
      const peca = pecas[i];
      amostrar(peca.q);
      let volta = peca.volta * RAD;
      if (peca.anel > 0) volta += puxando * garganta.torce * RAD * (peca.anel % 2 ? 1 : -1) * ruido1d(vida.t / (garganta.periodo * 1.6) + peca.anel * 0.3, 79);
      radial.copy(am.n).multiplyScalar(Math.cos(volta)).addScaledVector(am.b, Math.sin(volta)).normalize();
      // O quanto a ponta se afasta do eixo: o fixo dela e a boca.
      let abre = peca.abre;
      if (peca.boca === 2) abre += e.ponta + folego;
      else if (peca.boca > 0) abre += (e.petala + folego) * peca.boca;
      if (peca.tampa) abre += TAMPA * peca.tampa * (1 - e.fecha);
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
      if (peca.elo >= 0) raiz.fromArray(pontas, peca.elo * 3);
      else raiz.copy(am.p).addScaledVector(radial, peca.raio * am.r * am.k * R);
      const t = peca.tam * R * am.k * misturar(peca.curta, 1, e.fecha);
      // As do pescoço esticam um pouco com ele; o resto da distância são vãos.
      const comprida = peca.boca > 0 || peca.dentro ? 1 : Math.min(1 + (vida.estica * peca.q * peca.q) / COMPRIMENTO, 2.6);
      const alto = peca.boca === 2 ? t * e.alonga : t * comprida;
      if (peca.boca === 2 && !peca.tampa) {
        doEixo.copy(raiz).addScaledVector(eixoY, alto * 2.2).sub(am.p);
        const adiante = doEixo.dot(am.f);
        coroa.adiante = Math.max(coroa.adiante, adiante);
        coroa.raio = Math.max(coroa.raio, Math.sqrt(Math.max(doEixo.lengthSq() - adiante * adiante, 0)));
      }
      matriz.makeBasis(eixoX.multiplyScalar(t), eixoY, eixoZ.multiplyScalar(t));
      if (peca.boca === 1) pontas.set([raiz.x + eixoY.x * t * PRENDE, raiz.y + eixoY.y * t * PRENDE, raiz.z + eixoY.z * t * PRENDE], i * 3);
      matriz.elements[4] *= alto;
      matriz.elements[5] *= alto;
      matriz.elements[6] *= alto;
      matriz.setPosition(raiz);
      if (peca.gira !== 0) matriz.multiply(giro.makeRotationY(peca.gira * RAD));
      if (peca.tomba !== 0) matriz.multiply(giro.makeRotationZ(peca.tomba * RAD));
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
        posicoesForro.setXYZ(a * lados + l, am.p.x + radial.x * raio, am.p.y + radial.y * raio, am.p.z + radial.z * raio);
      }
    }
    posicoesForro.needsUpdate = true;
    // As esferas do corpo, no espaço dele (corpoNaVista as leva para a vista).
    for (let i = 0; i < ESFERAS.tronco; i += 1) {
      amostrar((i / (ESFERAS.tronco - 1)) * COMPRIMENTO);
      esferas[i].set(am.p.x, am.p.y, am.p.z, R * am.k * (am.r + ESFERAS.escamas));
    }
    amostrar(0);
    for (let i = 0; i < ESFERAS.coroa; i += 1) {
      const u = (i + 1) / ESFERAS.coroa;
      doEixo.copy(am.p).addScaledVector(am.f, coroa.adiante * (u - 0.3));
      esferas[ESFERAS.tronco + i].set(doEixo.x, doEixo.y, doEixo.z, misturar(R, coroa.raio, u));
    }

    // No lugar: em volta dele, no espaço da câmera, rolado com ela.
    grupo.matrix.makeRotationZ(e.giro).setPosition(vida.onde);
    grupo.matrix.premultiply(e.camera.matrixWorld);
    grupo.matrixWorldNeedsUpdate = true;
    u.ele.value.copy(e.ele);
    u.cor.value.copy(e.cor);
    u.forca.value = e.forca;
    u.raioInverso2.value = 1 / (e.alcance * e.alcance);
    u.janelas.value = e.janelas;
    u.existe.value = e.sobra;
    u.garganta.value.set((vida.t / garganta.periodo) % 1, puxando);
    u.ambiente.value = e.ambiente;
    u.vaza.value = e.vaza;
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
  // O corpo em esferas (x, y, z e raio), na vista da câmera, em "saida".
  function corpoNaVista(saida) {
    giro.makeRotationZ(vida.giro);
    for (let i = 0; i < esferas.length; i += 1) {
      const { x, y, z, w } = esferas[i];
      ponto.set(x, y, z).applyMatrix4(giro).add(vida.onde);
      saida[i].set(ponto.x, ponto.y, ponto.z, w);
    }
    return saida;
  }
  const respiro = () => vida.move * respirar(vida.t, FOME.respira.periodo);

  return { grupo, atualizar, ondeEstaABoca, adianteDaBoca, corpoNaVista, quantasEsferas: esferas.length, respiro, u, quantas: pecas.length };
}
