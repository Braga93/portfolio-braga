// A cidade da queda (B7), copiada do site original (Dominik Fojcik, lido com a
// permissão do autor; material/medicao/b6-original-dados.md, "Cidade"). O
// bloco é o mesmo prédio de lá ("LOW POLY - ASIAN TOWER BLOCK", de
// Colin.Greenall, CC BY 4.0, crédito na página de créditos), deitado
// (tools/bloco_cidade.py, public/cidade/bloco.glb).
//
// Como lá:
// - Os blocos formam duas paredes, uma de frente para a outra, com a rua no
//   meio (FILAS): colunas ao longo de x, andares ao longo de y. Cada bloco tem
//   um tamanho um pouco diferente e um giro de 0° ou ±90° no próprio eixo.
// - O grupo é posto para a câmera ver do OLHO dele, numa escala de 0,1. A
//   câmera fica parada; a cidade é que anda: primeiro desliza ao longo da rua
//   (a queda) e depois avança na direção do olhar, enquanto rola um quarto de
//   volta (AVANCO e ROLAR). Aqui, o avanço e o giro ficam só no trecho final
//   (FINAL): até lá a câmera cai em reta.
// - No fim, um portal se abre na rua, à frente, e a câmera avança até ele
//   cobrir a tela (PORTAL). Lá ele mostra a cena seguinte; aqui, a chuva de
//   código (transicoes/codigo.js), que por enquanto é o fim do site (o
//   despertar para as pílulas está guardado).
// - A rua se torce ao longe (TORCAO), mais e mais conforme se avança, e os
//   blocos de cada parede vão e vêm devagar (DERIVA).
// - Névoa por distância, céu e névoa que escurecem até a noite (lá, de 0,20 a
//   0,68 da viagem; aqui, mais cedo: TOM), e as janelas acendendo uma a uma,
//   piscando, quando escurece.
// Nosso: as cores, que vêm da paleta da seção (as do original, com a mesma
// claridade e o tom do nosso tema), e o que não dá para copiar (o mapa de
// sombra de contato que ele assou no bloco).

import * as THREE from 'three/webgpu';
import {
  Fn,
  float,
  vec2,
  vec3,
  uniform,
  positionLocal,
  positionView,
  normalLocal,
  normalView,
  materialColor,
  materialRoughness,
  attribute,
  cameraProjectionMatrix,
  vec4,
  mx_noise_float,
  smoothstep,
  step,
  cos,
  sin,
  mix,
  uv,
  texture,
  abs,
  floor,
  min,
  hash,
  fwidth,
  remapClamp,
  varyingProperty,
  lights,
  screenUV,
} from 'three/tsl';
import { telaDaBusca } from '../pos/lente.js';
import { ruido1d } from '../animacao/ruido.js';
import { APARELHO, soltarDepoisDeSubir } from '../aparelho.js';
import { corDoCodigo, avancarCodigo, DENSIDADE_DO_PORTAL } from '../transicoes/codigo.js';

// Unidades do original (a cena = × OLHO.escala).
const COLUNA = 14.044;
const ANDAR = 13.435;
const FUNDO = 26.8015;
const FILAS = [25.401, -25.401];
const GRADE = { acima: 16, abaixo: 20, andares: 24 };
const VARIA = 0.25; // quanto o tamanho de cada bloco varia
const PIVO = 6.7175; // a altura do eixo em que cada bloco gira
const RAIO_BLOCO = Math.hypot(COLUNA, ANDAR, FUNDO) / 2;
// A esteira (nossa; a queda no relógio, scenes/queda.js): para a cidade passar
// sem fim, as colunas que saem por cima voltam por baixo. O laço tem o
// comprimento das colunas todas; começa em "de" (em x, unidades do original),
// posto para as duas emendas caírem longe e fora da tela: com a câmera rolada
// 90° e a rua torcida, elas só chegam aos cantos a mais de 200 da câmera, já
// na névoa. Perto da emenda o bloco encolhe até sumir ("margem"), para não
// piscar ao trocar de ponta.
const COLUNAS = GRADE.acima + GRADE.abaixo;
// "aspereza": com a esteira, as vidraças lisas passam uma atrás da outra pelo
// ponto em que refletem o sol, e o reflexo piscava em branco num lugar fixo da
// tela (medido em 0,22 e 0,30: acendia e apagava de um quadro para o outro).
// Com este piso de aspereza o reflexo se espalha e deixa de estourar.
const ESTEIRA = { periodo: COLUNAS * COLUNA, de: -227.5, margem: 20, aspereza: 0.6 };
// Onde fica, no laço, o que estava em x e andou "andou" para cima (−x).
const noLaco = (x, andou) => {
  const r = x - andou - ESTEIRA.de;
  return r - ESTEIRA.periodo * Math.floor(r / ESTEIRA.periodo);
};
const OLHO = { olho: [-48, 4, 0], frente: [0.45, 1.5, 0], cima: [-1.5, 0.45, 0], escala: 0.1 };
const APERTO = 0.35; // o quanto a torção estreita a rua
const DERIVA = 13.18;
const NEVOA = { inicio: 45, fim: 340 };
const TORCAO = { quanto: -Math.PI, fundo: 430, de: 0.24, ate: 1 };
// O tom da queda (docs/portfolio/queda/Plano da sessão 4.md, E1), nosso: a cidade vai
// para o escuro e só a luz do escolhido age nela. A noite fecha antes da do
// original (com a de lá, de 0,20 a 0,68, em 0,45 ela ainda está pela metade, e
// o fundo da rua é claro). O resto do tom vem de quem chama (ajustarTom).
const TOM = { noite: [0.14, 0.42], teto: 1.25 };
// Nosso (F0b, docs/portfolio/queda/Plano da queda.md): no original o avanço, o giro e o
// portal começam em 0,45 da viagem. Aqui a câmera só cai, em reta, até FINAL;
// dali até 1 acontece tudo isso, nas proporções de lá (noFim leva um ponto do
// trecho de 0,45 a 1 do original para o trecho de FINAL a 1).
const FINAL = 0.9;
const noFim = (v) => FINAL + ((v - 0.45) / (1 - 0.45)) * (1 - FINAL);
// O fim (o avanço, o giro e o portal), no trecho de FINAL a 1. Saiu em
// 2026-12-02, a pedido do Braga; voltou em 2026-12-13, com as pílulas (decisão
// D2 do Plano da sessão 4), e saiu de novo no mesmo dia: o Braga viu e disse
// que o portal atrapalha enquanto a queda não está pronta. Com false, a
// câmera cai em reta até o fim.
const COM_FIM = false;
// O giro da câmera (nosso, F0b, pedido do Braga em 2026-12-02): ela inclina de
// lado, devagar, do começo ao fim, no ritmo da torção da rua. Na tela a cidade
// gira para o mesmo lado em que a rua torce (o anti-horário, como no giro do
// original; o primeiro teste girava ao contrário, e o Braga pediu este). Ao
// fim da seção ela girou GIRO.angulo: os 90° que o Braga escolheu no teste,
// entre 0° e 90°.
const GIRO = { angulo: Math.PI / 2 };
const AVANCO = { de: FINAL, ate: 1, distancia: 10 };
const ROLAR = { de: FINAL, ate: noFim(0.9), angulo: Math.PI / 2 };
const AMORTECER = 5.66;
// O portal do fim (o "ue" do original). Fica a "fundo" da origem, atravessando
// a rua de parede a parede (a altura), e se abre de abre[0] a abre[1]: a
// largura vai de 0 a "proporcao" da altura (out cubic). A câmera passa a
// avançar em "avanco" e, em "fim", o portal cobre a tela ("sobra" 1: na
// medida). O avanço mistura a trilha normal com a que cobre, com o peso
// m^entra / (m^entra + (1 − m)^sai). O quadro final também acerta o giro (o
// "rollFrom" de lá). Lá ele abre de 0,63 a 0,9 e a câmera passa a avançar em
// 0,56; aqui, os mesmos pontos dentro do trecho final (noFim).
const PORTAL = {
  abre: [noFim(0.63), noFim(0.9)],
  avanco: noFim(0.56),
  entra: 2,
  sai: 1.5,
  sobra: 1,
  fim: 1,
  fundo: 105,
  proporcao: 4 / 3,
};
// Os cantos do portal, em frações da meia largura e da meia altura.
const CANTOS = [
  [-1, 1],
  [1, 1],
  [1, -1],
  [-1, -1],
];

const limitar = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const trecho = (v, a, b) => limitar((v - a) / (b - a));
const suaveSeno = (v) => -(Math.cos(Math.PI * v) - 1) / 2;
const degrau = (v, a, b) => {
  const x = trecho(v, a, b);
  return x * x * (3 - 2 * x);
};
const sorteio = (s, e) => {
  const t = Math.sin(s * 12.9898 + e) * 43758.5453;
  return t - Math.floor(t);
};

// O avanço na direção do olhar (xo) e o deslize ao longo da rua (os).
function avanco(s) {
  if (!COM_FIM) return 0;
  const o = trecho(s, AVANCO.de, AVANCO.ate);
  return (AVANCO.ate - AVANCO.de) * (o ** 3 - o ** 4 / 2) + Math.max(s - AVANCO.ate, 0);
}
const deslize = (s) => s - avanco(s);
const progressoTorcao = (s) => suaveSeno(trecho(s, TORCAO.de, TORCAO.ate));
// Quanto a rua já torceu a "fundo" da origem, na viagem v: o ângulo na tela,
// no sentido anti-horário.
const torcaoEm = (fundo, v) => -limitar(fundo / TORCAO.fundo) * TORCAO.quanto * progressoTorcao(v);

// O mesmo, para quem anda dentro da rua (queda/devorador.js): o ângulo, no sentido
// anti-horário, a "distancia" da câmera (unidades da cena), com a torção em
// "torcida" (o que atualizar devolve).
export const torcaoNaRua = (distancia, torcida) => limitar(distancia / (TORCAO.fundo * OLHO.escala)) * -TORCAO.quanto * torcida;

// O desabamento (a queda; docs/portfolio/queda/Perseguidores.md, "O Erro é a rua"): o que o
// Devorador faz com a cidade. Distâncias em unidades do original (a cena × 10).
// - A rua abre para ele passar: cada prédio se afasta para o lado só o quanto falta
//   para o corpo dele não o atravessar, com "folga" de sobra, e os vizinhos cedem
//   junto, cada vez menos, até "alcance" além do corpo.
// - Perto da boca os prédios se soltam, giram e voam para dentro dela, passando
//   pela frente, e somem lá dentro. Só uma parte deles ("soltos"), e só os que ainda
//   não chegaram à altura dela: soltam-se até "longe" abaixo dela, e o voo acaba,
//   sempre, antes de a rua os trazer até ela (dura "dura" de rua). "espalha" é
//   quanto a hora de cada um varia. Os que estão mais para o fundo ou para a frente
//   dela que "perto" se soltam menos, e além de "fim" não. "some": quanto acima
//   dela o lugar deles fica vazio.
// - Na engolida vai a rua inteira, um depois do outro ("todos").
// - "pedaco" é o que sobra do tamanho de cada um ao se soltar: inteiros, tapavam a
//   fera. Até "contorna" do voo eles dão a volta no corpo dele; só entram pela boca.
// - "naBorda" e "naGoela": a fração da distância com que contam na ordem, para
//   passar por cima da borda da boca antes de sumir dentro dela (a fera também conta
//   como mais perto: queda/devorador.js); nunca menos que "atrasDele", em unidades
//   da cena. "cabem": quantos voam ao mesmo tempo, no máximo.
// - "respiro": o vazio em volta dele na tela (unidades da cena, à distância dele). Quem
//   ia passar atrás dele dá a volta: a silhueta fica limpa.
const ABRIR = { folga: 7, alcance: 34, bloco: 8 };
// Enquanto ele se arrasta pela fresta (queda/entrada.js), a rua cede pouco e em cima da hora.
// Quem tem de andar mais começa de mais longe, senão dava um tranco: "zona" é de quão longe,
// por unidade a andar. E o prédio em que ele encosta estremece, um ou outro de cada vez:
// "contato" é de que distância do corpo, "vez" e "treme" são o ritmo (vezes por segundo).
const FRESTA = { zona: 2, contato: 6, vez: 0.9, treme: 6 };
const ARRANCAR = { soltos: 0.24, longe: 90, dura: 44, espalha: 30, perto: 34, fim: 62, some: 60, todos: 130, contorna: 0.5, pedaco: 0.44, naBorda: 0.2, naGoela: 0.36, atrasDele: 1.6, cabem: 420, respiro: 1.25 };
// A luz dele nos que voam alcança mais que nas paredes (a força, sobre a delas, e o
// raio, em unidades da cena): no escuro em volta da boca, são eles que se veem.
// Cada um acende aos poucos, até "acende" do voo: senão surgia do escuro de uma vez.
const LUZ_NOS_SOLTOS = { ganho: 0.85, raio: 2.3, acende: 0.4 };

// O peso da cidade (docs/portfolio/Desempenho.md). Cada prédio tem 2.956 triângulos, e a rua
// mostra mais de mil de uma vez: de 3 a 4 milhões por quadro, quase todos longe, na
// névoa, menores que um pixel. Dois cuidados, que não mudam a imagem:
// - cada um usa a malha da distância dele (tools/gerar_lod_bloco.mjs): até "medio" da
//   câmera, o prédio inteiro; depois, a simplificada; além de "longe", a mínima
//   (unidades do original);
// - são desenhados do mais perto para o mais longe (em "degraus" faixas de distância),
//   e a placa pula o que os da frente tapam, em vez de pintar por cima.
const LEVEZA = { medio: 110, longe: 260, degraus: 96, ate: 480 };
// Num aparelho leve, as malhas simples começam mais perto: metade dos triângulos (com o sim do Braga, 2026-12-23, que viu
// lado a lado; só no celular). "folga": um prédio na divisa só troca de malha quando passa dela por esta fração, e não
// fica indo e voltando.
const LEVEZA_LEVE = { medio: 50, longe: 140, folga: 0.05 };

// Os eixos da rua: a origem (o olho), o eixo (para onde se olha), o "através"
// (para cima na tela) e o lado; a rua desce ao longo de −x.
const origem = new THREE.Vector3(...OLHO.olho);
const eixo = new THREE.Vector3(...OLHO.frente).normalize();
const atraves = new THREE.Vector3(...OLHO.cima).projectOnPlane(eixo).normalize();
const lado = eixo.clone().cross(atraves);
const RUA = new THREE.Vector3(-1, 0, 0).divideScalar(OLHO.escala);

// A torção de um ponto (no lugar), com o progresso dela (St do original).
const ate = new THREE.Vector3();
function torcer(p, progresso) {
  ate.subVectors(p, origem);
  const n = ate.dot(eixo);
  const r = ate.dot(atraves);
  const a = ate.dot(lado);
  const i = limitar(n / TORCAO.fundo) * progresso;
  const c = i * TORCAO.quanto;
  const l = a * (1 - i * APERTO);
  return p
    .copy(origem)
    .addScaledVector(eixo, n)
    .addScaledVector(atraves, r * Math.cos(c) - l * Math.sin(c))
    .addScaledVector(lado, r * Math.sin(c) + l * Math.cos(c));
}

// A matriz do bloco s (Um do original).
function matrizDoBloco(s) {
  const colunas = GRADE.acima + GRADE.abaixo;
  const fila = s % FILAS.length;
  const coluna = (Math.floor(s / FILAS.length) % colunas) - GRADE.acima;
  const andar = Math.floor(s / (FILAS.length * colunas));
  const tamanho = 1 + (sorteio(s, 78.233) - 0.5) * VARIA;
  const giro = Math.floor(sorteio(s, 0) * 3);
  const m = new THREE.Matrix4().makeTranslation((coluna + 0.5) * COLUNA, andar * ANDAR, FILAS[fila]);
  m.multiply(new THREE.Matrix4().makeRotationY(fila >= FILAS.length / 2 ? Math.PI : 0));
  m.multiply(
    new THREE.Matrix4()
      .makeTranslation(0, PIVO, 0)
      .multiply(new THREE.Matrix4().makeRotationZ((giro - 1) * (Math.PI / 2)))
      .multiply(new THREE.Matrix4().makeScale(tamanho, tamanho, tamanho))
      .multiply(new THREE.Matrix4().makeTranslation(0, -PIVO, 0)),
  );
  return { matriz: m, tamanho };
}

// O grupo posto para a câmera (na origem, olhando para −z) ver do OLHO.
const colocacao = (() => {
  const olho = new THREE.Vector3(...OLHO.olho);
  const olhar = new THREE.Matrix4().lookAt(olho, olho.clone().add(new THREE.Vector3(...OLHO.frente)), new THREE.Vector3(...OLHO.cima)).setPosition(olho);
  return new THREE.Matrix4().makeScale(OLHO.escala, OLHO.escala, OLHO.escala).multiply(olhar.invert());
})();

// O movimento: o giro (rolar) e o avanço, no espaço da câmera. "cobre": o
// avanço que, no fim, deixa o portal cobrindo a tela (avancoQueCobre).
const movimento = new THREE.Matrix4();
// O giro da câmera na viagem v: o que vai com a torção da rua, para o mesmo
// lado, e, com o fim, o que deixa o portal de pé.
const giroEm = (v, angulo) =>
  -Math.sign(TORCAO.quanto) * GIRO.angulo * progressoTorcao(v) + (COM_FIM ? angulo * degrau(v, ROLAR.de, ROLAR.ate) : 0);
function matrizDoMovimento(viagem, angulo, saida, cobre = 0) {
  const d = AVANCO.distancia;
  const m = trecho(viagem, PORTAL.avanco, PORTAL.fim);
  const peso = COM_FIM ? m ** PORTAL.entra / (m ** PORTAL.entra + (1 - m) ** PORTAL.sai) : 0;
  const p = THREE.MathUtils.lerp(avanco(viagem) * d, avanco(PORTAL.fim) * d + cobre, peso);
  const g = giroEm(viagem, angulo);
  movimento.makeRotationZ(g).setPosition(0, 0, p);
  return saida.multiplyMatrices(movimento, colocacao);
}

// O quadro do portal na viagem v (frameFrom do original): no meio da rua, a
// PORTAL.fundo da origem, andando com a rua e torcido com ela; y aponta para a
// parede, z para o fundo. Devolve a meia altura (do meio à parede).
const centroPortal = new THREE.Vector3();
const paredePortal = new THREE.Vector3();
const ladoPortal = new THREE.Vector3();
function quadroDoPortal(v, saida) {
  const progresso = progressoTorcao(v);
  const n = (deslize(v) - deslize(PORTAL.fim)) * AVANCO.distancia;
  centroPortal.copy(origem).addScaledVector(eixo, PORTAL.fundo).addScaledVector(RUA, n);
  paredePortal.copy(centroPortal).addScaledVector(lado, FILAS[0] - FUNDO / 2);
  torcer(centroPortal, progresso);
  torcer(paredePortal, progresso).sub(centroPortal);
  const meiaAltura = paredePortal.length();
  paredePortal.normalize();
  ladoPortal.crossVectors(paredePortal, eixo);
  saida.makeBasis(ladoPortal, paredePortal, eixo).setPosition(centroPortal);
  return meiaAltura;
}

// O avanço a mais que, no fim, põe o portal na medida da tela, já girado
// (coverDollyFrom do original). A câmera fica na origem.
const auxiliar = new THREE.Matrix4();
function avancoQueCobre(meiaAltura, quadroFinal, angulo, camera) {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const l = matrizDoMovimento(PORTAL.fim, angulo, auxiliar).multiply(quadroFinal).elements;
  const u = Math.hypot(l[0], l[1]);
  const [d, m, , , h, p] = l.map((v) => Math.abs(v) / u);
  const g = Math.max((camera.aspect * d + m) / PORTAL.proporcao, camera.aspect * h + p);
  const x = (meiaAltura * u) / (t * g * PORTAL.sobra);
  return -l[14] - x;
}

// O giro que deixa a rua de pé no fim (rollFrom do original).
function anguloDoGiro(quadroFinal) {
  const m = matrizDoMovimento(PORTAL.fim, ROLAR.angulo, new THREE.Matrix4()).multiply(quadroFinal).elements;
  const sinal = Math.sign(ROLAR.angulo) || 1;
  const n = ROLAR.angulo - Math.atan(m[1] / m[0]);
  return Math.sign(n) === sinal ? n : n + sinal * Math.PI;
}

// A mesma claridade da cor do original, no tom de uma cor nossa.
function tingir(original, tom, saida = new THREE.Color()) {
  const claridade = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const alvo = claridade(new THREE.Color(...original));
  saida.copy(tom);
  return saida.multiplyScalar(alvo / Math.max(claridade(tom), 1e-6));
}

// Onde a palma fica na imagem da sombra (public/queda/sombra.webp), em uv.
const PALMA_NA_SOMBRA = [0.48, 0.64];

// "sombra": a textura de uma sombra na parede, ou nada: sem ela o material não
// ganha conta nenhuma. Sem uso desde 2026-12-15, quando a sombra da mão saiu
// com os perseguidores antigos (a do Devorador foi cortada na P2:
// docs/portfolio/queda/Perseguidores.md).
export function criarCidade(modelo, { sombra = null } = {}) {
  const grupo = new THREE.Group();
  grupo.matrixAutoUpdate = false;
  const malhaOriginal = modelo?.scene?.getObjectByProperty('isMesh', true);
  if (!malhaOriginal) return null;

  const total = (GRADE.acima + GRADE.abaixo) * FILAS.length * GRADE.andares;
  const blocos = Array.from({ length: total }, (_, s) => {
    const { matriz, tamanho } = matrizDoBloco(s);
    const centro = new THREE.Vector3(0, PIVO, 0).applyMatrix4(matriz);
    // "meio": o x do meio da coluna dele (o pivô), para a esteira.
    return { matriz, centro, raio: RAIO_BLOCO * tamanho, meio: centro.x, tamanho };
  });

  const viagem = uniform(0);
  const relogio = uniform(0);
  const pisca = uniform(1); // 0: as janelas acendem uma a uma, sem piscar (um celular que pede menos movimento)
  const noite = uniform(0);
  const deslizeRua = uniform(0);
  // A esteira: ligada (1) ou não (0), e quanto a cidade já andou nela (em
  // unidades do original, já dentro de um laço).
  const esteira = uniform(0);
  const andouNaEsteira = uniform(0);
  const asperezaMinima = uniform(0);
  const corJanela = uniform(new THREE.Color());

  // Cada cópia guarda o número do bloco (a deriva e as janelas dependem dele) e quanto
  // a parede se afastou ali, para o Devorador passar (morder).
  const bloco = attribute('bloco', 'float');
  const afasta = attribute('afasta', 'vec3');

  // A posição: a cópia no lugar dela, o deslize ao longo da rua, a deriva de
  // cada parede, e a torção (vh do original), que também vira a normal.
  const semTorcer = varyingProperty('vec3', 'vPosicaoSemTorcer');
  const normalSemTorcer = varyingProperty('vec3', 'vNormalSemTorcer');
  const vOrigem = vec3(...origem.toArray());
  const vEixo = vec3(...eixo.toArray());
  const vAtraves = vec3(...atraves.toArray());
  const vLado = vec3(...lado.toArray());
  const quantoTorce = remapClamp(viagem, TORCAO.de, TORCAO.ate).mul(Math.PI).cos().oneMinus().mul(0.5);
  const fila = bloco.mod(FILAS.length).sub((FILAS.length - 1) / 2).sign();
  const onda = mx_noise_float(vec2(bloco.mul(0.93), relogio.mul(0.25)));
  // A esteira, por bloco (todos os vértices de um bloco andam juntos): o pivô
  // dele (matrizDoBloco), onde o pivô fica no laço e quanto o bloco encolhe
  // perto da emenda. Desligada, vale o deslize de sempre e o tamanho inteiro.
  const colunaDoBloco = floor(bloco.div(FILAS.length)).mod(COLUNAS).sub(GRADE.acima);
  const andarDoBloco = floor(bloco.div(FILAS.length * COLUNAS));
  const meioDoBloco = colunaDoBloco.add(0.5).mul(COLUNA);
  const pivoDoBloco = vec3(
    meioDoBloco,
    andarDoBloco.mul(ANDAR).add(PIVO),
    mix(float(FILAS[0]), float(FILAS[1]), bloco.mod(FILAS.length)),
  );
  const resto = meioDoBloco.sub(andouNaEsteira).sub(ESTEIRA.de);
  const lugarNoLaco = resto.sub(floor(resto.div(ESTEIRA.periodo)).mul(ESTEIRA.periodo));
  const inteiro = smoothstep(float(0), float(ESTEIRA.margem), lugarNoLaco).mul(
    smoothstep(float(0), float(ESTEIRA.margem), float(ESTEIRA.periodo).sub(lugarNoLaco)),
  );
  const andouEmX = mix(deslizeRua.mul(RUA.x), lugarNoLaco.add(ESTEIRA.de).sub(meioDoBloco), esteira);
  const tamanhoNaEsteira = mix(float(1), inteiro, esteira);
  const posicao = Fn(() => {
    const s = pivoDoBloco
      .add(positionLocal.sub(pivoDoBloco).mul(tamanhoNaEsteira))
      .add(vec3(andouEmX, 0, 0))
      .add(vec3(0, 0, fila.mul(onda).mul(DERIVA).mul(viagem)))
      .toVar();
    const t = normalLocal.toVar();
    const e = s.sub(vOrigem).toVar();
    const o = e.dot(vEixo).toVar();
    const n = o.div(TORCAO.fundo).toVar();
    const r = n.clamp(0, 1).mul(quantoTorce).toVar();
    const a = step(0, n).mul(step(n, 1)).mul(quantoTorce).div(TORCAO.fundo);
    const i = r.mul(APERTO).oneMinus().toVar();
    const c = r.mul(TORCAO.quanto).toVar();
    const cs = cos(c).toVar();
    const sn = sin(c).toVar();
    const girar = (v) => vec2(cs.mul(v.x).sub(sn.mul(v.y)), sn.mul(v.x).add(cs.mul(v.y)));
    const m = vec2(e.dot(vAtraves), e.dot(vLado)).toVar();
    const h = vec2(t.dot(vAtraves), t.dot(vLado)).toVar();
    const p = a.mul(
      float(TORCAO.quanto).mul(m.y).mul(i.mul(i)).mul(h.x).add(m.y.mul(APERTO).sub(float(TORCAO.quanto).mul(m.x)).mul(h.y)),
    );
    semTorcer.assign(s);
    normalSemTorcer.assign(t);
    const hn = girar(h.mul(vec2(i, 1)));
    normalLocal.assign(vEixo.mul(t.dot(vEixo).mul(i).add(p)).add(vAtraves.mul(hn.x)).add(vLado.mul(hn.y)).normalize());
    const mn = girar(m.mul(vec2(1, i)));
    return vOrigem.add(vEixo.mul(o)).add(vAtraves.mul(mn.x)).add(vLado.mul(mn.y)).add(afasta);
  })();

  // A luz de contato (o Dh do original): as faces viradas para a rua claras,
  // as que ficam fundas entre os blocos escuras. O mapa assado de lá não veio.
  const deFrente = normalSemTorcer.normalize().z.mul(semTorcer.z.sign().negate()).mul(0.5).add(0.5);
  const raso = smoothstep(9, 15, abs(semTorcer.z)).oneMinus();
  const contato = mix(0.12, 1, deFrente.mul(raso));

  // As janelas (Yh do original): na região das janelas da textura, cada uma
  // acende num instante da noite, piscando enquanto acende; de longe, a média.
  const original = malhaOriginal.material;
  [original.map, original.normalMap, original.roughnessMap, original.metalnessMap].forEach(soltarDepoisDeSubir);
  const janelas = (() => {
    if (!original.metalnessMap) return vec3(0);
    const k = uv();
    const regiao = step(vec2(0.682, 0.003), k).mul(step(k, vec2(0.938, 0.668)));
    const px = k.mul(1024).sub(vec2(698, 2.5));
    const coluna = px.x.div(104).floor();
    const linha = px.y.sub(step(2, coluna).mul(6)).div(56.8).floor();
    const passo = fwidth(px).div(vec2(104, 56.8));
    const nitido = smoothstep(0.5, 0.25, min(passo.x, passo.y));
    const n = coluna.add(linha.mul(17)).add(bloco.mul(131));
    const acesa = step(1 - 0.4, hash(n));
    const forca = mix(0.35, 1, hash(n.add(104729)));
    const quando = hash(n.add(65537)).mul(float(0.08).oneMinus());
    const ligando = noite.sub(quando).div(0.08).saturate();
    const piscar = step(ligando.oneMinus(), hash(n.add(floor(relogio.mul(pisca).mul(12)).mul(7919))));
    const vidro = texture(original.metalnessMap).b.remapClamp(0.04, 0.62);
    return corJanela.mul(piscar).mul(regiao.x.mul(regiao.y)).mul(vidro).mul(mix(0.4 * 0.675, acesa.mul(forca), nitido));
  })();

  // O tom (TOM): "resto" é quanto sobra do sol e do ambiente (1 = a noite do
  // original); a luz do escolhido é difusa, sem reflexo, calculada aqui a
  // partir de onde ele está na vista da câmera. (Até a E1 ela era uma luz
  // pontual, que refletia nas fachadas lisas: o brilho estourava o reflexo num
  // ponto branco que disputava com ele.) A força cai com 1/(1+(d/raio)²) até o alcance; a face de lado ainda
  // pega um resto de luz (meio Lambert ao quadrado), e o fundo entre os blocos
  // fica escuro (a luz de contato).
  const tom = {
    resto: uniform(1),
    posicao: uniform(new THREE.Vector3()),
    cor: uniform(new THREE.Color()),
    corDosSoltos: uniform(new THREE.Color()), // a do Devorador: quem voa para ele perde o verde da rua
    forca: uniform(0),
    // 1/raio² e 1/alcance²: as divisões ficam fora do shader.
    raioInverso2: uniform(1),
    alcanceInverso2: uniform(0.01),
    janelas: uniform(1),
    // A luz pintada: onde ele está na tela (uv, y para baixo), a força, e a
    // escala que leva o uv a raios da luz (a proporção da tela sobre o raio em
    // x, 1 sobre o raio em y; o raio em alturas de tela).
    centro: uniform(new THREE.Vector2(0.5, 0.5)),
    pintada: uniform(0),
    escalaNaTela: uniform(new THREE.Vector2(1, 1)),
    // A sombra de uma mão nas fachadas: a força, e o que leva o uv da tela, a
    // partir dele, ao uv da imagem da mão.
    sombra: uniform(0),
    sombraU: uniform(new THREE.Vector3(1, 0, 0.5)),
    sombraV: uniform(new THREE.Vector3(0, 1, 0.5)),
  };
  // A conta é feita na vista da câmera, com a posição e a normal que o material
  // já tem para a névoa e as luzes (positionView e normalView). Medido na E1,
  // por eliminação, em WebGPU: a cidade tem milhões de triângulos pequenos, e
  // cada dado a mais passado do vértice para a fachada custa caro. Com a
  // posição no mundo (positionWorld), a cidade perdia 9% dos qps; com posição
  // e normal próprias, 14%; assim, com o que já existe, o custo some.
  const pintura = materialColor.rgb;
  const luzDifusa = (() => {
    const ate = tom.posicao.sub(positionView);
    const d2 = ate.dot(ate).max(1e-6);
    const meio = normalView.dot(ate).mul(d2.inverseSqrt()).mul(0.5).add(0.5);
    // Além de "alcance" a luz não chega: sem o corte, a cauda de 1/d² ainda
    // acendia as fachadas das bordas da tela, e o escuro não fechava.
    const x = d2.mul(tom.alcanceInverso2);
    const corte = x.mul(x).oneMinus().saturate();
    const queda = corte.mul(corte).div(d2.mul(tom.raioInverso2).add(1));
    return tom.forca.mul(meio.mul(meio)).mul(queda);
  })();
  // A luz pintada: cai com a distância a ele na tela, não no mundo. A luz
  // difusa não alcança as paredes que ele, na prática, não toca; nas pranchas
  // aprovadas, o claro atrás das mãos pretas foi pintado assim, na tela.
  const luzPintada = (() => {
    const ate = screenUV.sub(tom.centro).mul(tom.escalaNaTela);
    // 1/(1 + d²) elevado a 1,5: só com 1/(1 + d²) a cauda ainda clareava as bordas.
    const q = float(1).div(ate.dot(ate).add(1));
    return tom.pintada.mul(q).mul(q.sqrt());
  })();
  // Com teto: uma fachada colada nele somava as duas luzes, passava muito do
  // branco, e o passo de cor a desbotava num ponto branco.
  const semSombra = sombra
    ? (() => {
        const ate = vec3(screenUV.sub(tom.centro), 1);
        return texture(sombra, vec2(ate.dot(tom.sombraU), ate.dot(tom.sombraV))).r.mul(tom.sombra).oneMinus();
      })()
    : float(1);
  const luzDoEscolhido = pintura.mul(tom.cor).mul(luzDifusa.add(luzPintada).min(TOM.teto).mul(contato).mul(semSombra));

  // O material da cidade: o do original, com as janelas, a esteira e a luz do
  // escolhido. (Com 0, a aspereza do material como ela é.)
  const material = new THREE.MeshStandardNodeMaterial();
  material.copy(original);
  material.positionNode = posicao;
  material.emissiveNode = janelas.mul(tom.janelas).add(luzDoEscolhido);
  material.aoNode = contato;
  material.roughnessNode = materialRoughness.max(asperezaMinima);

  // Uma malha de cópias por distância (LEVEZA), com o mesmo material. Sem as versões
  // leves no arquivo, todas usam o prédio inteiro.
  const versoes = [null, 'Medio', 'Longe'].map((nome) => {
    const geometria = ((nome && modelo.scene.getObjectByName(nome)) || malhaOriginal).geometry.clone();
    const numeros = new THREE.InstancedBufferAttribute(new Float32Array(total), 1);
    const afastes = new THREE.InstancedBufferAttribute(new Float32Array(total * 3), 3);
    numeros.setUsage(THREE.DynamicDrawUsage);
    afastes.setUsage(THREE.DynamicDrawUsage);
    geometria.setAttribute('bloco', numeros);
    geometria.setAttribute('afasta', afastes);
    const malha = new THREE.InstancedMesh(geometria, material, total);
    malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    malha.frustumCulled = false; // cada cópia é escolhida aqui (escolherVisiveis)
    grupo.add(malha);
    return { malha, numeros, afastes, n: 0 };
  });
  // Só a parte usada de cada lista vai para a placa.
  function enviar(atributo, quantos) {
    atributo.clearUpdateRanges();
    atributo.addUpdateRange(0, quantos * atributo.itemSize);
    atributo.needsUpdate = true;
  }

  // Os prédios arrancados, numa malha à parte: voam rígidos, com a matriz feita aqui,
  // a luz dele e mais nada. A ordem deles (ARRANCAR.naBorda) não mexe na luz, que é
  // calculada com a posição de verdade.
  const geometriaSolta = malhaOriginal.geometry.clone();
  const ordens = new THREE.InstancedBufferAttribute(new Float32Array(ARRANCAR.cabem * 3).fill(1), 3); // a ordem, o quanto já acendeu e o quanto já tem a cor dele
  ordens.setUsage(THREE.DynamicDrawUsage);
  geometriaSolta.setAttribute('ordem', ordens);
  // (Sem mistura e com alfa 0, como a fera: o puxão da engolida, pos/erro.js, não os
  // come.)
  const materialSolto = new THREE.MeshBasicNodeMaterial({ transparent: false, blending: THREE.NoBlending });
  materialSolto.opacityNode = float(0);
  materialSolto.fog = false;
  const ordem = attribute('ordem', 'vec3');
  const vistaDoSolto = varyingProperty('vec3', 'vVistaDoSolto');
  materialSolto.vertexNode = Fn(() => {
    const v = positionView.toVar();
    vistaDoSolto.assign(v);
    const longe = v.z.negate();
    const conta = longe.mul(ordem.x).max(ARRANCAR.atrasDele).min(longe).toVar();
    const naTela = cameraProjectionMatrix.mul(vec4(v, 1));
    return vec4(naTela.xy, cameraProjectionMatrix.mul(vec4(v.xy, conta.negate(), 1)).z.mul(longe).div(conta), naTela.w);
  })();
  materialSolto.colorNode = (() => {
    const cor = original.map ? texture(original.map, uv()).rgb : vec3(0.5);
    const ate = tom.posicao.sub(vistaDoSolto);
    const d2 = ate.dot(ate).max(1e-6);
    const meio = normalView.dot(ate).mul(d2.inverseSqrt()).mul(0.5).add(0.5);
    const luz = tom.forca.mul(LUZ_NOS_SOLTOS.ganho).mul(meio.mul(meio)).div(d2.div(LUZ_NOS_SOLTOS.raio ** 2).add(1));
    return vec4(cor.mul(mix(tom.cor, tom.corDosSoltos, ordem.z)).mul(luz.min(TOM.teto)).mul(ordem.y), 0);
  })();
  const soltos = new THREE.InstancedMesh(geometriaSolta, materialSolto, ARRANCAR.cabem);
  soltos.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  soltos.frustumCulled = false; // as matrizes mudam a cada quadro
  // Sempre um, do tamanho de nada: o shader fica pronto antes do primeiro voo.
  const nada = new THREE.Matrix4().makeScale(0, 0, 0);
  soltos.setMatrixAt(0, nada);
  soltos.count = 1;
  grupo.add(soltos);

  // O sol e a luz ambiente, como lá (as cores no tom do tema, em pintar).
  const sol = new THREE.DirectionalLight('#ffffff', 0.4);
  sol.position.set(-0.3215, 0.9186, 0.2297);
  const ambiente = new THREE.AmbientLight('#ffffff', 0.88 * Math.PI);
  grupo.add(sol, sol.target, ambiente);
  // Só essas duas acendem os prédios; a noite fica escura como lá, e a luz
  // do escolhido (luzDoEscolhido, na emissão) é a única que muda nela.
  material.lightsNode = lights([sol, ambiente]);

  const quadroFinal = new THREE.Matrix4();
  const meiaAlturaFinal = quadroDoPortal(PORTAL.fim, quadroFinal);
  const angulo = anguloDoGiro(quadroFinal);

  // O portal: um retângulo no quadro dele, desenhado por cima da cidade (sem
  // profundidade), como a janela do original, que cobre tudo o que fica na área
  // dele na tela. Dentro, a chuva de código na tela, sobre o preto.
  const cantosPortal = new THREE.BufferAttribute(new Float32Array(CANTOS.length * 3), 3);
  const geometriaPortal = new THREE.BufferGeometry();
  geometriaPortal.setAttribute('position', cantosPortal);
  geometriaPortal.setIndex([0, 1, 2, 0, 2, 3]);
  const densidadePortal = uniform(0);
  const materialPortal = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  materialPortal.fog = false;
  const telaPortal = telaDaBusca(screenUV.sub(0.5).mul(2)).mul(0.5).add(0.5);
  materialPortal.colorNode = corDoCodigo(telaPortal, { densidade: densidadePortal, forca: float(1) });
  const portal = new THREE.Mesh(geometriaPortal, materialPortal);
  portal.frustumCulled = false;
  portal.renderOrder = 10; // depois dos prédios; as figuras vêm depois dele
  portal.visible = false;
  grupo.add(portal);
  const quadro = new THREE.Matrix4();
  const canto = new THREE.Vector3();

  // A cada quadro: o portal no lugar e o quanto ele já abriu.
  function abrirPortal(v) {
    const abertura = COM_FIM ? 1 - (1 - trecho(v, ...PORTAL.abre)) ** 3 : 0;
    portal.visible = abertura > 0;
    if (!portal.visible) return;
    const meiaAltura = quadroDoPortal(v, quadro);
    const meiaLargura = meiaAltura * PORTAL.proporcao * abertura;
    CANTOS.forEach(([x, y], i) => {
      canto.set(x * meiaLargura, y * meiaAltura, 0).applyMatrix4(quadro);
      cantosPortal.setXYZ(i, canto.x, canto.y, canto.z);
    });
    cantosPortal.needsUpdate = true;
    // A chuva engrossa enquanto o portal abre, até a densidade de onde o
    // despertar continua.
    densidadePortal.value = 0.12 + (DENSIDADE_DO_PORTAL - 0.12) * degrau(v, PORTAL.abre[0], PORTAL.fim);
  }
  const estado = { viagem: 0, camera: 0, antes: null };
  const tela = new THREE.Frustum();
  const vista = new THREE.Matrix4();
  const centro = new THREE.Vector3();
  const esfera = new THREE.Sphere();

  // A fome do Devorador (morder): onde a boca está na rua, sem a torção (acima do
  // olho, distância dele), quanto ela arranca e engole, e o corpo dele em esferas;
  // em unidades do original.
  const fome = { arranca: 0, engole: 0, acima: 0, distancia: 0, corpo: [], rua: null };
  const olhoDaVista = new THREE.Vector3();
  const paraEle = new THREE.Vector3();
  let ateEle = 0;
  const bocaDele = new THREE.Vector3();
  const frenteDaBoca = new THREE.Vector3();
  const daVista = new THREE.Matrix4();
  const lugar = new THREE.Vector3();
  // Um ponto do mundo da cidade, destorcido (o contrário de torcer, acima).
  function naRua(ponto, saida) {
    lugar.copy(ponto).sub(origem);
    saida.n = lugar.dot(eixo);
    const r = lugar.dot(atraves);
    const l = lugar.dot(lado);
    const i = limitar(saida.n / TORCAO.fundo) * progressoTorcao(estado.viagem);
    const c = i * TORCAO.quanto;
    saida.r = r * Math.cos(c) + l * Math.sin(c);
    saida.l = (l * Math.cos(c) - r * Math.sin(c)) / (1 - i * APERTO);
    return saida;
  }
  const daBoca = { n: 0, r: 0, l: 0 };
  const doLadoDele = { n: 0, r: 0, l: 0 };
  // O que o Devorador faz com a rua neste quadro, ou nada. Tudo na vista da câmera e
  // em unidades da cena: "boca" e "frente", o fundo dela e um ponto na frente;
  // "ele", o escolhido, em volta de quem os prédios soltos passam;
  // "corpo", as esferas dele (devorador.js, corpoNaVista); "arranca", de 0 a 1; "engole", até
  // onde a engolida já chegou; "cor", a dos prédios que voam para ele; "rua", como ela cede
  // na entrada (queda/entrada.js), ou null: aí é ABRIR. Vale para escolherPredios, a seguir.
  function morder(camera, dele = null) {
    fome.arranca = dele?.arranca ?? 0;
    fome.engole = (dele?.engole ?? 0) / OLHO.escala;
    fome.corpo.length = 0;
    fome.rua = dele?.rua ?? null;
    if (!dele) return;
    tom.corDosSoltos.value.copy(dele.cor);
    daVista.copy(grupo.matrixWorld).invert().multiply(camera.matrixWorld);
    bocaDele.copy(dele.boca).applyMatrix4(daVista);
    frenteDaBoca.copy(dele.frente).applyMatrix4(daVista);
    olhoDaVista.set(0, 0, 0).applyMatrix4(daVista);
    paraEle.copy(dele.ele).applyMatrix4(daVista).sub(olhoDaVista);
    ateEle = paraEle.length();
    paraEle.divideScalar(Math.max(ateEle, 1e-3));
    naRua(bocaDele, daBoca);
    fome.distancia = daBoca.n;
    fome.acima = daBoca.r;
    for (let i = 0; i < dele.corpo.length; i += 1) {
      const { x, y, z, w, largo, outro, alto, lado: paraLa } = dele.corpo[i];
      corpos[i] ??= { n: 0, r: 0, l: 0, raio: 0, ate: [0, 0], cheio: 0, alto: 0, peso: 0, longe2: 0, onde: new THREE.Vector3() };
      const c = corpos[i];
      naRua(c.onde.set(x, y, z).applyMatrix4(daVista), c);
      const raio = w / OLHO.escala;
      c.raio = raio; // (o prédio que voa para a boca dá a volta nele por aqui: voar)
      // Até onde ele vai para cada lado da rua ("ate"), no outro sentido ("alto"), e onde a
      // parede já cedeu de todo ("cheio"): uma esfera.
      c.ate[0] = raio;
      c.ate[1] = raio;
      c.cheio = raio * 0.6;
      c.alto = raio;
      const naMedida = fome.rua?.naMedida ?? 0;
      if (naMedida > 0) {
        // Ou a medida exata dele, desfeito o aperto da rua. "largo" é para o lado "paraLa".
        const aperto = 1 - limitar(c.n / TORCAO.fundo) * progressoTorcao(estado.viagem) * APERTO;
        lugarDele.set(x, y, z).addScaledVector(paraLa, 0.1).applyMatrix4(daVista);
        const trocado = naRua(lugarDele, doLadoDele).l <= c.l;
        c.ate[0] += ((trocado ? largo : outro) / OLHO.escala / aperto - raio) * naMedida;
        c.ate[1] += ((trocado ? outro : largo) / OLHO.escala / aperto - raio) * naMedida;
        c.cheio += (alto / OLHO.escala - c.cheio) * naMedida;
        c.alto += (alto / OLHO.escala - raio) * naMedida;
      }
      c.peso = degrau(w, 0.08, 0.35); // (o rabo, que é um fio, não empurra ninguém)
      // O mais longe que ela pode mexer com um prédio, ao quadrado: além disso, nem se faz a conta.
      const maisAndaria = Math.abs(c.l) + Math.max(c.ate[0], c.ate[1]) + (fome.rua ?? ABRIR).folga - maisDentro;
      const larga = Math.max((fome.rua ?? ABRIR).alcance, fome.rua?.cede > 0 ? maisAndaria * c.peso * FRESTA.zona : 0);
      c.longe2 = (c.alto + larga + ABRIR.bloco) ** 2;
      if (w > 0.05) fome.corpo.push(c);
    }
  }
  const corpos = [];
  // A face de dentro mais perto do meio da rua, de todos os prédios.
  const maisDentro = blocos.reduce((menor, { centro: c, tamanho }) => Math.min(menor, Math.abs(lugar.subVectors(c, origem).dot(lado)) - (FUNDO / 2) * tamanho), Infinity);
  const lugarDele = new THREE.Vector3();
  // Quanto do voo do bloco já foi: 0, na parede; 1, engolido. "n" e "r": onde ele
  // está em relação à boca, para o fundo e para cima, sem a torção.
  function arrancado(n, r, s) {
    const h = sorteio(s, 31.7);
    const naFrente = Math.abs(n) * (n > 0 ? 1 : 0.7);
    let foi = 0;
    if (h < ARRANCAR.soltos && fome.arranca > 0) {
      const quanto = fome.arranca * (1 - degrau(naFrente, ARRANCAR.perto, ARRANCAR.fim));
      const solta = (ARRANCAR.longe - (h / ARRANCAR.soltos) * ARRANCAR.espalha) * quanto;
      if (quanto > 0.12 && r < 0) foi = limitar((solta + r) / (ARRANCAR.dura * quanto));
      else if (quanto > 0.12 && r < ARRANCAR.some * trecho(quanto, 0.3, 1)) foi = 1;
    }
    if (fome.engole > 0) foi = Math.max(foi, limitar((fome.engole - Math.hypot(Math.max(-r, 0), naFrente) - h * ARRANCAR.todos) / ARRANCAR.dura));
    return foi;
  }
  // Quanto a parede se afasta ali (unidades do original): o que falta para o corpo
  // dele passar sem atravessar o bloco. "n", "r" e "l": o centro do bloco na rua.
  function afastado(n, r, l, tamanho, s) {
    const { rua } = fome;
    const folga = rua ? rua.folga : ABRIR.folga;
    const alcance = rua ? rua.alcance : ABRIR.alcance;
    const cede = rua ? rua.cede : 0;
    const raspa = rua ? rua.raspa : 0;
    const para = Math.sign(l);
    const paraLa = l > 0 ? 1 : 0;
    const dentro = Math.abs(l) - (FUNDO / 2) * tamanho;
    let falta = 0;
    let encosta = 0;
    for (let i = 0; i < fome.corpo.length; i += 1) {
      const c = fome.corpo[i];
      // (São uns 38 mil pares por quadro, e quase nenhum está perto: a raiz só para esses.)
      const dn = n - c.n;
      const dr = r - c.r;
      const ao2 = dn * dn + dr * dr;
      if (ao2 > c.longe2) continue;
      // O que ela andaria com ele bem ali.
      const tudo = para * c.l + c.ate[paraLa] + folga - dentro;
      if (tudo <= 0 || (tudo <= falta && raspa === 0)) continue;
      const larga = cede > 0 ? Math.max(alcance, tudo * c.peso * FRESTA.zona) : alcance;
      const ate = c.alto + larga + ABRIR.bloco;
      if (ao2 > ate * ate) continue;
      const longe = Math.max(Math.sqrt(ao2) - ABRIR.bloco, 0);
      let precisa = cede < 1 ? tudo * (1 - degrau(longe, c.cheio, c.alto + alcance)) : 0;
      if (cede > 0) precisa += cede * (tudo * c.peso * (1 - degrau(longe, c.cheio, c.alto + larga)) - precisa);
      if (precisa > falta) falta = precisa;
      // (O maior contato, e não o de quem mais empurra: o tremor pulava quando ele trocava.)
      if (raspa > 0) encosta = Math.max(encosta, (1 - degrau(longe, c.cheio, c.cheio + FRESTA.contato)) * degrau(tudo, 0, 3));
    }
    if (raspa > 0 && encosta > 0) {
      const vez = degrau(ruido1d(rua.segundos * FRESTA.vez + s * 3.7, 109), 0.02, 0.35);
      falta += raspa * encosta * vez * (0.6 + ruido1d(rua.segundos * FRESTA.treme + s * 9.1, 113));
    }
    return falta;
  }
  const paraOLado = new THREE.Vector3();
  // A matriz de um que voa: solta devagar e acelera para a boca, pela frente dela;
  // gira, cada um para um lado; perde tamanho ao se soltar (ARRANCAR.pedaco), cruza a
  // borda assim e some lá dentro. "onde": o centro dele na parede, já torcido; "gira": a torção da rua ali.
  const voo = new THREE.Matrix4();
  const pedaco = new THREE.Matrix4();
  const eixoDoGiro = new THREE.Vector3();
  const lugarDoVoo = new THREE.Vector3();
  const desvio = new THREE.Vector3();
  const rumo = new THREE.Vector3();
  const deLado = new THREE.Vector3();
  const lados = new Int8Array(total); // por onde cada um dá a volta nele (0: na parede, ou já engolido)
  function voar(s, foi, onde, gira) {
    const anda = foi * foi * (0.55 + 0.45 * foi);
    const volta = 1 - anda;
    lugarDoVoo
      .copy(onde)
      .multiplyScalar(volta * volta)
      .addScaledVector(frenteDaBoca, 2 * anda * volta)
      .addScaledVector(bocaDele, anda * anda);
    // Contorna o corpo dele: só entra nele pela boca, no fim do voo.
    const porFora = 1 - degrau(foi, ARRANCAR.contorna, ARRANCAR.contorna + 0.25);
    for (let i = 0; porFora > 0 && i < fome.corpo.length; i += 1) {
      const c = fome.corpo[i];
      const longe = lugarDoVoo.distanceTo(c.onde);
      const falta = (c.raio + ABRIR.bloco - longe) * porFora;
      if (falta > 0) lugarDoVoo.addScaledVector(desvio.subVectors(lugarDoVoo, c.onde).divideScalar(Math.max(longe, 1e-3)), falta);
    }
    // E dá a volta nele, na tela: em volta da reta que vai do olho até ele.
    // De que lado ele passa se escolhe ao se soltar e não muda mais ("lados"): escolhido a cada
    // quadro, quem ia passar bem atrás dele estalava de um lado para o outro.
    const respira = degrau(foi, 0.03, 0.2) * (1 - degrau(foi, 0.85, 1));
    const adiante = desvio.subVectors(lugarDoVoo, olhoDaVista).dot(paraEle);
    if (respira > 0 && adiante > 0) {
      const largura = (ARRANCAR.respiro * adiante) / Math.max(ateEle * OLHO.escala, 1e-3);
      // Na tela, em volta dele: "rumo", do lugar de onde saiu para a boca, e "deLado", o outro eixo.
      desvio.addScaledVector(paraEle, -adiante);
      rumo.subVectors(bocaDele, onde);
      rumo.addScaledVector(paraEle, -rumo.dot(paraEle)).normalize();
      deLado.crossVectors(paraEle, rumo);
      const v = desvio.dot(deLado);
      if (lados[s] === 0) lados[s] = v < 0 ? -1 : 1;
      const u = desvio.dot(rumo) / (largura * 2);
      const cede = Math.abs(u) < 1 ? (1 - u * u) ** 2 : 0;
      const falta = largura - v * lados[s];
      if (falta > 0) lugarDoVoo.addScaledVector(deLado, falta * lados[s] * cede * respira);
    }
    eixoDoGiro.set(sorteio(s, 23.1) - 0.5, sorteio(s, 37.7) - 0.5, sorteio(s, 51.3) - 0.5).normalize();
    voo.makeRotationAxis(eixoDoGiro, foi * (0.3 + 0.7 * foi) * (0.9 + 2.2 * sorteio(s, 11.9)));
    voo.multiply(pedaco.makeRotationAxis(eixo, gira));
    const tamanho = THREE.MathUtils.lerp(1, ARRANCAR.pedaco, degrau(foi, 0, 0.4)) * (1 - foi ** 4);
    voo.multiply(pedaco.makeScale(tamanho, tamanho, tamanho)).setPosition(lugarDoVoo);
    const { matriz, centro: c } = blocos[s];
    return voo.multiply(pedaco.makeTranslation(-c.x, -c.y, -c.z)).multiply(matriz);
  }

  // Só as cópias que caem na tela (com a torção e uma folga para a deriva). As que
  // voam para a boca dele vão para a outra malha; as engolidas, para nenhuma. As outras
  // vão, do perto para o longe, para a malha da distância delas (LEVEZA).
  const teste = { leve: true, ordenada: true }; // ?debug: __medicao.opcao('queda', { cidade: 'cheia' })
  const de = new THREE.Vector3();
  const escolhidos = new Int32Array(total);
  const distancias = new Float32Array(total);
  const faixas = new Int32Array(LEVEZA.degraus + 1);
  const { medio, longe: fim, folga = 0 } = APARELHO.leve ? LEVEZA_LEVE : LEVEZA;
  const versaoDe = folga ? new Int8Array(blocos.length).fill(-1) : null; // a malha que cada um tinha
  const versaoEm = (longe) => (longe < medio ? 0 : longe < fim ? 1 : 2);
  function escolherVersao(s, longe) {
    if (!versaoDe) return versaoEm(longe);
    const tinha = versaoDe[s];
    if (tinha < 0 || (versaoEm(longe / (1 + folga)) !== tinha && versaoEm(longe / (1 - folga)) !== tinha)) versaoDe[s] = versaoEm(longe);
    return versaoDe[s];
  }
  const ordenados = new Int32Array(total);
  const afastados = new Float32Array(total * 3);
  function escolherVisiveis(camera) {
    vista.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(grupo.matrixWorld);
    tela.setFromProjectionMatrix(vista);
    const progresso = progressoTorcao(estado.viagem);
    const folga = DERIVA * estado.viagem;
    const passo = deslizeRua.value;
    const naEsteira = esteira.value > 0;
    const comFome = fome.arranca > 0 || fome.engole > 0;
    const a = progresso / TORCAO.fundo;
    // A caixa em volta do corpo inteiro: a parede fora dela não se afasta, e nem se pergunta a cada pedaço dele.
    let fundoDe = Infinity;
    let fundoAte = -Infinity;
    let rDe = Infinity;
    let rAte = -Infinity;
    for (let i = 0; i < fome.corpo.length; i += 1) {
      const pedaco = fome.corpo[i];
      const alcanca = Math.sqrt(pedaco.longe2) + 0.001;
      fundoDe = Math.min(fundoDe, pedaco.n - alcanca);
      fundoAte = Math.max(fundoAte, pedaco.n + alcanca);
      rDe = Math.min(rDe, pedaco.r - alcanca);
      rAte = Math.max(rAte, pedaco.r + alcanca);
    }
    let n = 0;
    let voando = 0;
    faixas.fill(0);
    for (let s = 0; s < total; s += 1) {
      const { centro: c, raio, meio, tamanho } = blocos[s];
      centro.copy(c);
      if (naEsteira) centro.x += noLaco(meio, andouNaEsteira.value) + ESTEIRA.de - meio;
      else centro.addScaledVector(RUA, passo);
      // A esfera cresce com o quanto a torção pode mover o bloco (Gm de lá).
      de.subVectors(centro, origem);
      const r = de.dot(atraves);
      const l = de.dot(lado);
      const fundo = de.dot(eixo);
      const foi = comFome ? arrancado(fundo - fome.distancia, r - fome.acima, s) : 0;
      if (foi === 0 || foi >= 1) lados[s] = 0; // (engolido, volta por onde a rua estiver agora)
      if (foi >= 1) continue;
      const perto = fundo > fundoDe && fundo < fundoAte && r > rDe && r < rAte;
      const abre = perto ? afastado(fundo, r, l, tamanho, s) * Math.sign(l) : 0;
      // Para o lado, no ângulo em que a rua está ali.
      const gira = limitar(fundo / TORCAO.fundo) * progresso * TORCAO.quanto;
      if (abre === 0) paraOLado.set(0, 0, 0);
      else paraOLado.copy(lado).multiplyScalar(abre * Math.cos(gira)).addScaledVector(atraves, -abre * Math.sin(gira));
      torcer(centro, progresso).add(paraOLado);
      if (foi > 0) {
        if (voando < ARRANCAR.cabem) {
          soltos.setMatrixAt(voando, voar(s, foi, centro, gira));
          // Só passa à frente da fera depois de aceso: apagado, era um buraco preto.
          const naFrente = THREE.MathUtils.lerp(1, ARRANCAR.naBorda, degrau(foi, 0.2, LUZ_NOS_SOLTOS.acende));
          ordens.setXYZ(
            voando,
            THREE.MathUtils.lerp(naFrente, ARRANCAR.naGoela, degrau(foi, 0.5, 0.8)),
            0.12 + 0.88 * degrau(foi, 0, LUZ_NOS_SOLTOS.acende),
            degrau(foi, 0.05, 0.45),
          );
          voando += 1;
        }
        continue;
      }
      const cresce = Math.abs(TORCAO.quanto) * a * (Math.hypot(r, l) + raio) + APERTO * a * (Math.abs(l) + raio);
      esfera.set(centro, (raio + folga) * (1 + cresce));
      if (!tela.intersectsSphere(esfera)) continue;
      const longe = Math.hypot(fundo, r, l);
      distancias[s] = longe;
      afastados[s * 3] = paraOLado.x;
      afastados[s * 3 + 1] = paraOLado.y;
      afastados[s * 3 + 2] = paraOLado.z;
      escolhidos[n] = s;
      n += 1;
      faixas[degrauDe(longe) + 1] += 1;
    }
    // Do perto para o longe: conta quantos há em cada faixa e põe cada um no lugar.
    for (let i = 1; i <= LEVEZA.degraus; i += 1) faixas[i] += faixas[i - 1];
    for (let i = 0; i < n; i += 1) {
      const s = escolhidos[i];
      const faixa = degrauDe(distancias[s]);
      ordenados[faixas[faixa]] = s;
      faixas[faixa] += 1;
    }
    versoes.forEach((v) => (v.n = 0));
    for (let i = 0; i < n; i += 1) {
      const s = teste.ordenada ? ordenados[i] : escolhidos[i];
      const longe = distancias[s];
      const v = versoes[teste.leve ? escolherVersao(s, longe) : 0];
      v.malha.setMatrixAt(v.n, blocos[s].matriz);
      v.numeros.array[v.n] = s;
      v.afastes.setXYZ(v.n, afastados[s * 3], afastados[s * 3 + 1], afastados[s * 3 + 2]);
      v.n += 1;
    }
    for (const { malha, numeros, afastes, n: quantos } of versoes) {
      malha.count = quantos;
      // (Ao menos um, mesmo vazia: sem dizer quanto mandar, o three manda a lista inteira a cada quadro.)
      enviar(malha.instanceMatrix, Math.max(quantos, 1));
      enviar(numeros, Math.max(quantos, 1));
      enviar(afastes, Math.max(quantos, 1));
    }
    if (voando === 0) soltos.setMatrixAt(0, nada);
    if (voando > 0 || soltos.count > 1 || !semVoo) {
      soltos.count = Math.max(voando, 1);
      enviar(soltos.instanceMatrix, soltos.count);
      enviar(ordens, soltos.count);
    }
    semVoo = voando === 0;
  }
  let semVoo = false;
  let mostra = true;
  const degrauDe = (longe) => Math.min(Math.floor((longe / LEVEZA.ate) * LEVEZA.degraus), LEVEZA.degraus - 1);

  // viagem: 0 a 1 ao longo da seção (abaixo de 0 na cortina que vem do
  // corredor); segundos: o relógio da página.
  // fundoDasFiguras: a que distância da câmera ficam as figuras de quem chama,
  // em unidades da cena. O giro devolvido é o delas: o da câmera menos o que a
  // rua torce onde elas estão (a 6 da câmera, a rua torce 25° ao fim, e as
  // figuras inclinam 65° dos 90° da câmera). Sem a distância (0), giram junto
  // com a câmera. Devolve também "caminho", o progresso amortecido da câmera,
  // e "giroCamera", o giro da câmera inteiro (a chuva da queda gira com ele).
  // atrasoDoMundo: o quanto o deslize da rua está atrasado em relação a v (a
  // câmera lenta da queda, render/queda/roteiro.js). Só o deslize atrasa: o
  // giro, a torção, a noite e o portal seguem v.
  // caiuAMais: com um número, liga a esteira, e a cidade anda esse tanto a
  // mais (em unidades da cena) além do deslize da rolagem: é a queda que
  // anda no relógio (scenes/queda.js). Com null, a cidade de sempre.
  function atualizar(v, segundos, camera, reduzirMovimento = false, fundoDasFiguras = 0, atrasoDoMundo = 0, caiuAMais = null, calmo = false) {
    const primeiro = estado.antes === null;
    const dt = primeiro ? 0 : limitar(segundos - estado.antes, 0, 0.1);
    estado.antes = segundos;
    estado.viagem = v;
    // No primeiro quadro (a cena começa a aparecer na cortina), a câmera já
    // está onde a rolagem pede, sem vir do 0.
    if (primeiro) estado.camera = v;
    // A câmera segue a rolagem amortecida (o uCameraTravel de lá).
    const k = reduzirMovimento ? 1 : 1 - Math.exp(-AMORTECER * dt);
    estado.camera += (v - estado.camera) * k;
    if (Math.abs(v - estado.camera) < 0.001) estado.camera = v;
    viagem.value = v;
    relogio.value += reduzirMovimento ? 0 : dt;
    pisca.value = calmo ? 0 : 1;
    noite.value = degrau(v, ...TOM.noite);
    deslizeRua.value = deslize(v - atrasoDoMundo) * AVANCO.distancia;
    esteira.value = caiuAMais === null ? 0 : 1;
    asperezaMinima.value = caiuAMais === null ? 0 : ESTEIRA.aspereza;
    // Guardado já dentro de um laço: o número não cresce com o tempo.
    const andou = caiuAMais === null ? 0 : (deslizeRua.value + caiuAMais) * -RUA.x;
    andouNaEsteira.value = andou - ESTEIRA.periodo * Math.floor(andou / ESTEIRA.periodo);
    const cobre = COM_FIM ? avancoQueCobre(meiaAlturaFinal, quadroFinal, angulo, camera) : 0;
    matrizDoMovimento(estado.camera, angulo, grupo.matrix, cobre);
    abrirPortal(v);
    avancarCodigo(segundos, reduzirMovimento);
    grupo.matrixWorldNeedsUpdate = true;
    grupo.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    // O sol e o ambiente vão para a noite e, com o tom novo, para o escuro. O
    // sol apaga de todo antes do ambiente (com 0,1 de resto já é zero): mesmo
    // fraco, o reflexo dele numa vidraça lisa é um ponto que estoura em branco
    // e disputa com o escolhido (o "ponto branco" da linha de base).
    sol.intensity = (0.4 + (0.46 - 0.4) * noite.value) * Math.max(0, (tom.resto.value - 0.1) / 0.9);
    ambiente.intensity = (0.88 * Math.PI + (0.51 - 0.88 * Math.PI) * noite.value) * tom.resto.value;
    const giroCamera = giroEm(estado.camera, angulo);
    const giro = giroCamera - torcaoEm(fundoDasFiguras / OLHO.escala, estado.camera);
    // "caminho": o progresso da câmera, com o amortecimento dela, para quem
    // quiser andar no mesmo ritmo (o giro do escolhido, scenes/queda.js);
    // "torcida": quanto a rua já torceu, de 0 a 1 (torcaoNaRua).
    return { noite: noite.value, giro, giroCamera, caminho: estado.camera, torcida: progressoTorcao(v) };
  }

  // As cores do original com a claridade dele, no tom da paleta. Devolve o
  // céu e a névoa do dia e da noite, para a cena misturar.
  const tons = {};
  function pintar({ cores }) {
    const recorte = new THREE.Color(cores.recorte);
    const pico = new THREE.Color(cores.pico);
    const sombra = new THREE.Color(cores.sombra);
    tons.ceuDia = tingir([0.3 * 1.5, 0.64 * 1.5, 1 * 1.5], recorte);
    tons.ceuNoite = tingir([0.0052, 0.0044, 0.0044], sombra);
    tons.nevoaDia = tingir([0.32 * 1.6, 0.62 * 1.6, 1 * 1.6], recorte);
    tons.nevoaNoite = new THREE.Color(0, 0, 0);
    tingir([0.8714 * 0.5, 0.8632 * 0.5, 0.855 * 0.5], pico, corJanela.value);
    tingir([0.8, 0.9, 1], pico, sol.color);
    tingir([0.3, 0.64, 1], recorte, ambiente.color);
    return tons;
  }

  // O tom deste quadro (scenes/queda.js): { resto, janelas, posicao, cor,
  // forca, raio, alcance, naTela, aspecto, pintada, raioNaTela }: quanto sobra
  // do sol e do ambiente e quanto sobra das janelas acesas (1 = como no
  // original); a luz difusa (a posição dele na vista da câmera, a cor em luz
  // linear, a força, e o raio e o alcance em unidades da cena); e a luz
  // pintada (onde ele está na tela, { x, y } em uv com y para baixo, a
  // proporção da tela, a força e o raio em alturas de tela). Vale a partir do
  // quadro seguinte.
  function ajustarTom(novo) {
    tom.resto.value = novo.resto;
    tom.janelas.value = novo.janelas;
    tom.forca.value = novo.forca;
    tom.pintada.value = novo.pintada;
    tom.centro.value.set(novo.naTela.x, novo.naTela.y);
    tom.escalaNaTela.value.set(novo.aspecto / novo.raioNaTela, 1 / novo.raioNaTela);
    tom.posicao.value.copy(novo.posicao);
    tom.cor.value.copy(novo.cor);
    tom.raioInverso2.value = 1 / (novo.raio * novo.raio);
    tom.alcanceInverso2.value = 1 / (novo.alcance * novo.alcance);
    // A sombra: na imagem, os dedos apontam para baixo e a palma fica em
    // PALMA_NA_SOMBRA. Na tela, apontam para ele.
    const s = novo.sombra;
    tom.sombra.value = s ? s.forca : 0;
    if (s && s.forca > 0) {
      const a = THREE.MathUtils.degToRad(s.lado);
      const px = Math.cos(a) * s.distancia;
      const py = Math.sin(a) * s.distancia;
      // Para onde os dedos apontam: de volta para ele.
      const dx = -Math.cos(a);
      const dy = -Math.sin(a);
      const k = 1 / s.tamanho;
      tom.sombraU.value.set(dy * k * novo.aspecto, -dx * k, PALMA_NA_SOMBRA[0] - (px * dy - py * dx) * k);
      tom.sombraV.value.set(dx * k * novo.aspecto, dy * k, PALMA_NA_SOMBRA[1] - (px * dx + py * dy) * k);
    }
  }

  // Onde fica o meio do portal na cena, neste quadro, mesmo antes de ele abrir
  // (depois de atualizar). A brasa da queda vai até lá (scenes/queda.js).
  function ondeAbreOPortal(saida) {
    quadroDoPortal(estado.viagem, quadro);
    return saida.setFromMatrixPosition(quadro).applyMatrix4(grupo.matrixWorld);
  }

  return {
    grupo,
    atualizar,
    pintar,
    tons,
    nevoa: { perto: NEVOA.inicio * OLHO.escala, longe: NEVOA.fim * OLHO.escala },
    noite,
    ajustarTom,
    morder,
    // A cena saiu da tela: na volta, a câmera nasce onde a rolagem pede. Depois de um salto (o nome no topo, o menu), a
    // cidade entrava deitada e girava até o lugar.
    esquecer: () => (estado.antes = null),
    // Os prédios que se veem, e onde: uma vez por quadro, depois de atualizar e de morder (antes
    // dela, a parede abria um quadro atrasada em relação ao Devorador).
    escolherPredios: (camera) => {
      if (mostra) escolherVisiveis(camera);
    },
    // Esconde só os prédios (quando o Devorador já comeu a tela inteira,
    // scenes/queda.js). O grupo todo, não: as luzes estão nele, e sem elas o
    // three refaz os shaders da cena, uma travada de meio segundo.
    // (Antes de "escolherPredios": escondidos, ninguém os escolhe.)
    mostrarPredios: (visivel) => {
      mostra = visivel;
      versoes.forEach(({ malha }) => (malha.visible = visivel));
      soltos.visible = visivel;
    },
    // Só ?debug: sem as malhas leves ou sem a ordem, para comparar.
    testar: (novo) => Object.assign(teste, novo),
    ondeAbreOPortal,
    // Se a cidade tem o fim (o portal): a brasa da queda só vai até ele se ele
    // existe.
    temFim: COM_FIM,
  };
}
