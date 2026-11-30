// O corredor de máquinas, copiado do site original (Dominik Fojcik, lido com a
// permissão do autor; material/medicao/b6-original-dados.md). O pedaço dele
// (PEDACO) se repete a cada par de braços:
// - a esteira estreita, de ripas, com a guia do meio, os trilhos prateados dos
//   lados e os chips (moldura clara, almofada verde e a pastilha no meio);
// - o LED da luz da conexão;
// - o pilar com a placa verde embaixo de cada pino;
// - os postes baixos e altos;
// - o feixe de cabos;
// - o degrau sob os braços;
// - o chão de chapa furada e o teto com duas faixas de luz.
// A esteira fica parada. A câmera desce até a esteira, sempre olhando para
// baixo, e se inclina de leve para o lado do mouse (CAMERA).
//
// Além das paredes do original, máquinas altas somem na névoa. Cores do roteiro
// (data/cores.js): a névoa é a atmosfera, escurecida.

import * as THREE from 'three/webgpu';
import {
  uv,
  length,
  smoothstep,
  float,
  int,
  uniform,
  uniformArray,
  positionWorld,
  normalWorld,
  cameraPosition,
  materialColor,
  fract,
  vec2,
  vec3,
  dot,
  max,
  pow,
  mix,
  instanceIndex,
  texture,
  step,
} from 'three/tsl';
import { criarCamera, criarTrilho, suave as suaveLinha } from './trilho.js';
import { criarParticulas } from './particulas.js';
import { criarFileira } from '../corredor/braco.js';
import { CICLO } from '../corredor/ciclo.js';
import { desenharTampoChip, desenharPlaca } from '../corredor/texturas.js';
import { ABERTURA_CORREDOR } from '../../data/secoes.js';

const INICIO = 14; // a pista começa atrás da câmera (z = 6), para nunca se ver a ponta
// Longe o bastante para o fim sumir na névoa: as máquinas não acabam.
const FIM = -220;
const COMPRIMENTO = INICIO - FIM;
const MEIO = (INICIO + FIM) / 2;
const TORRES_POR_LADO = 36;
// Os chips acendem até o branco, sem passar: passando de 1 vazavam em bloom
// (pos/cadeia.js) e o halo deles virava faixas claras pelo chão, por cima dos
// braços (B6, material/medicao/6b-faixas.jpg). No original não brilham.
const FORCA_CHIPS = 1;
// Braços robóticos (B6; render/corredor/braco.js), em fileira de cada lado,
// virados para a esteira, como no site original (Dominik Fojcik), lido com a
// permissão do autor (material/medicao/b6-original-dados.md). O braço de lá é o
// mesmo modelo do nosso, então tudo sai das unidades dele vezes ORIGINAL (o
// tamanho do nosso braço por unidade de lá: do ombro ao cotovelo, 1,697 aqui e
// 0,5015 lá). Lá: 32 pares, um a cada 0,56 ao longo do corredor; o ombro a
// 1,2458 do meio e 0,3673 acima do chão; os dois lados alinhados e um o espelho
// do outro (LADO_ESPELHADO: 1 = direita, -1 = esquerda), com as tampas viradas
// para a câmera. BRACO_X e BRACO_Y: o pé do nosso braço (o ombro fica 0,0122
// mais para dentro e 0,9118 acima dele). Ao longo do corredor, a ponta da
// ferramenta do par j fica a (1,0759 − 0,56·j − 0,17)·ORIGINAL à frente da
// câmera (0,17: onde fica o olho no pedaço de corredor de lá); FERRAMENTA_Z: a
// ponta da nossa, à frente do pé.
const ORIGINAL = 1.697 / 0.5015;
const BRACO_X = 1.2458 * ORIGINAL + 0.0122;
const BRACO_Y = 0.3673 * ORIGINAL - 0.9118;
const FERRAMENTA_Z = 0.062;
const ESPACO_BRACOS = 0.56 * ORIGINAL;
const PARES_BRACOS = 32;
const LADO_ESPELHADO = 1;
// O pedaço de corredor do original (material/medicao/b6-original-dados.md,
// "Estruturas do pedaço de corredor"), em unidades de lá (vezes ORIGINAL na
// cena), x a partir do meio e y a partir do chão. Há um pedaço por par de
// braços, com 0,56 ao longo do corredor; o meio do pedaço fica doPino mais
// perto da câmera que a ponta do pino. Os dois lados são espelhos em x.
// - esteira: meia largura, altura, a guia do meio (meia largura, altura), o
//   passo das ripas, o trilho prateado de fora (largura, altura) e a marca
//   escura dele (comprimento, uma por pedaço).
// - chips: x do centro, tamanho (x, y, z), onde começam (y) e a pastilha do
//   meio (lado, altura); um a cada 0,28 ao longo do corredor. O desenho do
//   tampo está em corredor/texturas.js.
// - led: a luz da conexão, junto da borda da esteira (a fonte fica "acima").
// - degrau: embaixo dos braços.
// - pilar: embaixo do pino, com a placa preta e, sobre os espaçadores, a
//   placa verde de circuito (chapa) e os componentes dela.
// - postes baixos e altos: dois de cada por pedaço.
// - cabos: o feixe do chão, cinco cabos finos.
// - teto: a altura e as faixas de luz (x e largura; a largura é nossa).
// Os furos do chão, as ripas e os trilhos da esteira e os desenhos dos chips e
// da placa verde foram vistos nos quadros (lá estão na textura); o resto foi
// lido no modelo.
const PEDACO = {
  doPino: 0.0441,
  esteira: { meia: 0.11, altura: 0.028, guia: [0.004, 0.05], ripa: 0.04, trilho: [0.03, 0.004], marca: 0.012 },
  chips: { x: 0.057, tamanho: [0.075, 0.012, 0.07], y: 0.034, pastilha: [0.012, 0.0025] },
  led: { x: 0.1225, y: 0.073, z: 0.02, tamanho: [0.011, 0.006, 0.022], acima: 0.02 },
  degrau: { de: 1.04, ate: 1.46, altura: 0.1 },
  pilar: {
    x: 0.3605,
    z: -0.0425,
    base: [0.13, 0.02],
    baixo: { raio: 0.036, ate: 0.13 },
    anel: { raio: 0.0375, de: 0.07, ate: 0.078 },
    alto: { lado: 0.075, ate: 0.222 },
    placa: [0.12, 0.006, 0.15],
    espacadores: { dx: 0.047, dz: 0.062, lado: 0.006, altura: 0.01 },
    chapa: [0.11, 0.002, 0.14],
    // Componentes em cima da chapa, a partir do centro da placa (dx positivo
    // é para o lado da parede): os chips [dx, dz, largura, altura, fundura], o
    // conector branco (idem) e os capacitores [dx, dz, raio, altura], pretos
    // com o tampo prateado (tampa: raio e altura).
    chips: [
      [0.028, 0.0295, 0.016, 0.003, 0.016],
      [-0.0265, -0.0365, 0.024, 0.004, 0.024],
    ],
    conector: [0.018, -0.0585, 0.034, 0.009, 0.008],
    cilindros: [
      [-0.0205, 0.0395, 0.0048, 0.011],
      [-0.0345, 0.0395, 0.0048, 0.011],
    ],
    tampa: [0.004, 0.0004],
  },
  postesBaixos: { x: 0.21, z: [-0.14, 0.14], lado: 0.05, altura: 0.1, tampa: [0.017, 0.025] },
  postesAltos: { x: 0.62, z: [-0.14, 0.14], raio: 0.04, altura: 0.14, tampa: [0.033, 0.018], pino: [0.012, 0.03] },
  cabos: { x: [0.93, 0.895, 0.86, 0.825, 0.79], raio: 0.006, y: 0.022, cores: ['#2f8f4e', '#d9dedc', '#8a5a1c', '#2f8f4e', '#1d2022'] },
  teto: { altura: 2.4, faixas: 0.75, largura: 0.05, parede: 1.8 },
};
// Na cena: o topo da esteira, os chips (um a cada ESPACO_CHIPS em cada lado da
// guia do meio), o teto e as paredes (onde começam as máquinas de fundo).
const ESTEIRA_TOPO = PEDACO.esteira.altura * ORIGINAL;
const ESPACO_CHIPS = 0.28 * ORIGINAL;
const FILAS_CHIPS = Math.floor(COMPRIMENTO / ESPACO_CHIPS);
const CHIP = { fundo: PEDACO.chips.tamanho[2] * ORIGINAL };
const TETO_Y = PEDACO.teto.altura * ORIGINAL;
const PAREDE_X = PEDACO.teto.parede * ORIGINAL;
// O chão de chapa furada: um furo a cada "espaco" da cena, com "raio" (fração
// da célula); de longe os furos somem (de "some[0]" a "some[1]" da câmera) para
// não tremerem na imagem.
const FURO = { espaco: 0.12, raio: 0.2, some: [5, 12] };
const COR_PLACA = '#1f5a34';
const COR_CHIP = '#3f9b61';
const COR_BRACO = '#eef3f4'; // branco gelo: a luz fria do corredor tinge o resto
// A ferramenta na ponta dos braços (tools/braco_original.py): caixa preta,
// placa escura com ripas, espigão prateado e quatro cabos nas cores do feixe do
// chão (verde, branco e dois âmbar; vermelho e azul são das pílulas).
const FERRAMENTA = { cabos: ['#2f8f4e', '#d9dedc', '#8a5a1c', '#8a5a1c'] };
// O movimento dos braços: o clipe do original (CICLO, corredor/ciclo.js), em
// laço, igual a cada 5 s. O par j o toca ATRASO_POR_PAR·j segundos atrasado,
// os dois lados juntos, contando do par mais perto da câmera, como lá.
const ATRASO_POR_PAR = 0.125;
// A luz da conexão: como no original, cheia do começo do toque até o pino
// sair (CICLO.luz) e depois apagando devagar, em cascata pelo corredor. A fonte
// fica no LED do pedaço (PEDACO.led), junto da borda da esteira. alcance:
// distância em que a força cai à metade; limite: além dele, nada; piso: o
// quanto ela clareia mesmo as superfícies pretas; especular e dureza: os
// reflexos.
const LUZ = {
  forca: 0.8,
  alcance: 1.2,
  limite: 3.2,
  piso: 0.03,
  especular: 2,
  dureza: 40,
};
// Quanto a luz de uma placa está acesa (0 a 1) no tempo t do ciclo (em laço).
function luzDaPlaca(t) {
  const { de, cheia, apagar } = CICLO.luz;
  const s = (((t - de) % CICLO.periodo) + CICLO.periodo) % CICLO.periodo;
  return Math.exp(-Math.max(s - cheia, 0) / apagar);
}

// A pose do ciclo (CICLO) no tempo t (segundos, em laço), na amostra de
// 1/CICLO.amostras s em que t cai (como o original toca), em saida:
// [base, ombro, cotovelo, punho 1, punho 2, punho 3].
function poseDoCiclo(t, saida) {
  const { periodo, passo, amostras, poses } = CICLO;
  const amostra = Math.floor((((t % periodo) + periodo) % periodo) * amostras) / amostras;
  const f = amostra / passo;
  const k = Math.floor(f) % poses.length;
  const a = f - Math.floor(f);
  const de = poses[k];
  const ate = poses[(k + 1) % poses.length];
  saida[0] = 0;
  saida[1] = de[0] + (ate[0] - de[0]) * a;
  saida[2] = de[1] + (ate[1] - de[1]) * a;
  saida[3] = de[2] + (ate[2] - de[2]) * a;
  saida[4] = 0;
  saida[5] = 0;
  return saida;
}

// Um número fixo de 0 a 1 para cada n (e cada sorteio, pela semente).
function ruido(n, semente) {
  const s = Math.sin(n * 12.9898 + semente * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

// A câmera (6d; material/medicao/6d-antes.jpg e 6d-depois.jpg, do
// site-completo.mp4 a 18–27 s, e 7-passagem.jpg, 7-passagem-chave.jpg, da
// sessao_bracos.mp4 a 21,5–25,3 s): no original ela olha bem para baixo o tempo
// todo (o ponto de fuga fica no topo da tela) e desce, enquanto se rola, do alto
// dos braços até entre os postes, quando a cidade começa a subir por baixo
// (transicoes/chao.js). O mouse a inclina para o lado dele e a faz deslizar um
// pouco para lá (os braços de perto andam mais que os de longe).
//
// Na passagem (sessao_bracos.mp4, 23,5–25,7 s; material/medicao/
// 7t-faixas-orig-a.jpg, 7t-faixas-orig-b.jpg, 7t-fim-linha.jpg e
// 7t-fim-topo.jpg): o chão do corredor fica colado na linha da cidade. Em todo
// quadro, os chips logo acima da linha têm o mesmo tamanho (~11,5% da largura
// da tela), e a câmera desce até ficar rente à esteira: as guias dos lados, que
// cruzam a linha a ~46% da largura no começo, se abrem até as bordas da tela
// quando a linha passa de ~85% da altura (a câmera chega à altura do topo delas)
// e, no fim, os chips aparecem quase de lado. Para isso, a cada altura da
// linha, a câmera fica onde o ponto da esteira embaixo da linha está sempre à
// mesma profundidade (PASSAGEM.fundo), com a mesma inclinação: quanto mais alta
// a linha, mais baixa e um pouco mais para trás. Conferido com a lente de TV
// (pos/lente.js) na conta, que estreita as guias perto do topo da tela.
//
// Os números do original (material/medicao/b6-original-dados.md, fase 1): campo
// de visão vertical FOV_CORREDOR; o olho no meio do corredor, olhando para baixo
// OLHAR (0,45 para baixo a cada 1,5 para a frente) e sem andar ao longo dele.
// Com a rolagem, só desce: a altura do olho acima do chão é
// (0,7 − (2·viagem + DESVIO))·ORIGINAL, com a viagem indo de 0 a 1 entre
// VIAGEM.aproximacao telas antes do começo da cena e VIAGEM.fim telas depois.
// Aqui: a entrada (a folha) é a aproximação, a seção vai até a cortina para a
// cidade (VIAGEM.cortina, em telas) e a passagem é a cortina.
const FOV_CORREDOR = 60.655;
const OLHAR = Math.atan2(0.45, 1.5);
const OLHO_Z = 6;
// Onde fica, ao longo do corredor, a placa verde do par de braços "par" (a
// ponta da ferramenta no toque); BRACOS_ATE: meio vão além do último par.
const placaDoPar = (par) => OLHO_Z + (1.0759 - 0.56 * par - 0.17) * ORIGINAL;
const BRACOS_ATE = placaDoPar(PARES_BRACOS - 1) - ESPACO_BRACOS / 2;
// A marca escura do trilho prateado da esteira: uma por pedaço, no meio dele.
const MARCA_Z = placaDoPar(0) + PEDACO.doPino * ORIGINAL;
const VIAGEM = { aproximacao: 1.6, fim: 3, cortina: [1.18125, 2.1] };
const viagem = (telas) => Math.min(Math.max((telas + VIAGEM.aproximacao) / (VIAGEM.fim + VIAGEM.aproximacao), 0), 1);
const DESVIO = VIAGEM.cortina[1] / VIAGEM.fim - 2 * viagem(VIAGEM.cortina[1]);
const alturaDoOlho = (telas) => (0.7 - (2 * viagem(telas) + DESVIO)) * ORIGINAL;
const CAMERA = {
  // inclinacao: radianos para baixo, no começo da seção (de) e no fim dela e na
  // passagem (ate).
  inclinacao: { de: OLHAR, ate: OLHAR },
  // de: no começo da seção (o fim da aproximação).
  de: [0, alturaDoOlho(0), OLHO_Z],
  // ate: no começo da cortina (a altura sai de PASSAGEM, para a passagem
  // começar de onde a seção parou).
  // O mouse, com o cursor na borda da tela: quanto a câmera gira para o lado e
  // para cima ou para baixo (radianos), quanto desliza para o lado e para cima
  // ou para baixo (unidades da cena) e em quantos segundos ela chega lá. Para o
  // lado, ela vai junto com o cursor; na vertical, ao contrário, como no
  // original (visto pelo Braga): com o cursor embaixo, a câmera sobe e olha um
  // pouco para cima, e a cena desce na tela; com o cursor em cima, o contrário.
  girar: 0.105,
  erguer: 0.06,
  deslizar: [0.5, 0.25],
  suavizar: 0.4,
};

// O balanço que a gravação mostrava (duas ondas, de 6 s e de 4 s, que se
// repetem a cada 12 s) é o da câmera na mão do original, que fica na lente, na
// tela inteira (pos/lente.js); a câmera da cena não balança.

// A entrada (projetos → corredor; transicoes/na-cena.js), dentro da folha que
// sobe: a "queda mais alta" (pedido do Braga; o original não tem). A câmera
// começa logo abaixo do teto (ENTRADA.altura) e olhando mais para baixo
// (ENTRADA.inclinacao), para o chão parecer bem longe, e cai rápido no começo e
// freando no fim, até chegar ao começo do trilho (CAMERA.de) já na velocidade
// com que a seção segue descendo (sem parar nem dar tranco). saida: quanto
// ela ainda desce por tela de rolagem ao chegar (a da seção, alturaDoOlho);
// arranque: quantas vezes a queda média ela desce no começo. (O painel do
// carrossel mostra a imagem inteira desta cena, sem levar a câmera junto como
// a janela do original: o Braga preferiu assim.)
// de: a queda começa quando o painel começa a se abrir (ABERTURA_CORREDOR,
// como a viagem do original) e dura as "abrir" telas da abertura.
const ENTRADA = {
  de: ABERTURA_CORREDOR.linear / (ABERTURA_CORREDOR.linear + ABERTURA_CORREDOR.abrir),
  altura: TETO_Y - 0.7,
  inclinacao: 0.5,
  giro: 0,
  lateral: 0,
  saida: (alturaDoOlho(0) - alturaDoOlho(1)) * ABERTURA_CORREDOR.abrir,
  arranque: 1.9,
};

// A passagem: chao, a altura da esteira; minimo, a altura mais baixa da câmera
// (pouco acima dos chips, para não entrar neles quando sobra só uma fresta do
// corredor); fim, onde a câmera para na seção (x e z; a altura sai daqui);
// fundo, a profundidade (ao longo do olhar) do ponto da esteira embaixo da
// linha da cidade, escolhida para a passagem começar na altura do olho no
// começo da cortina.
const METADE_FOV = (FOV_CORREDOR / 2) * (Math.PI / 180);
const PASSAGEM = { chao: ESTEIRA_TOPO, minimo: 0.07 * ORIGINAL, fim: [0, OLHO_Z] };
PASSAGEM.fundo = ((alturaDoOlho(VIAGEM.cortina[0]) - PASSAGEM.chao) * Math.cos(METADE_FOV)) / Math.sin(OLHAR + METADE_FOV);
// Onde fica a câmera com a linha da cidade a "linha" da altura da tela (0 no
// pé, 1 no topo): altura e distância, ao longo do corredor, até o ponto da
// esteira embaixo da linha, que fica sempre à profundidade PASSAGEM.fundo.
function cameraNaLinha(linha) {
  const metade = METADE_FOV;
  const olhar = CAMERA.inclinacao.ate;
  const { fundo, chao, minimo } = PASSAGEM;
  // O raio que passa pela linha, em ângulo abaixo do horizonte; não deixa a
  // câmera descer além do mínimo.
  const raso = Math.asin(((minimo - chao) * Math.cos(olhar)) / fundo);
  const raio = Math.max(olhar - Math.atan((2 * linha - 1) * Math.tan(metade)), raso);
  const k = fundo / Math.cos(raio - olhar);
  return { altura: chao + k * Math.sin(raio), distancia: k * Math.cos(raio) };
}
const NO_COMECO = cameraNaLinha(0);
CAMERA.ate = [PASSAGEM.fim[0], NO_COMECO.altura, PASSAGEM.fim[1]];
// O ponto da esteira embaixo da linha da cidade, parado durante a passagem.
const PONTO_NA_LINHA = PASSAGEM.fim[1] - NO_COMECO.distancia;
// No original, em todo quadro da passagem há uma fileira de chips inteira logo
// acima da linha (material/medicao/7t-faixas-orig-a.jpg e -b.jpg, a ~meio chip
// dela). As fileiras ficam alinhadas a esse ponto: a borda da fileira mais
// perto fica CHIP_ANTES_DA_LINHA à frente dele (contando que, com a câmera
// alta, o topo dos chips cruza a linha um pouco antes da esteira).
const CHIP_ANTES_DA_LINHA = 0.14;
const CHIP_NA_LINHA = PONTO_NA_LINHA - CHIP_ANTES_DA_LINHA - CHIP.fundo / 2;
const PRIMEIRO_CHIP = CHIP_NA_LINHA + Math.floor((INICIO - 2 - CHIP_NA_LINHA) / ESPACO_CHIPS) * ESPACO_CHIPS;

// O ponto que a câmera olha, de uma posição, com uma inclinação (para baixo).
const olharDe = ([x, y, z], inclinacao) => [x, y - Math.tan(inclinacao) * 20, z - 20];

// Números pseudoaleatórios fixos, para a cena ser igual a cada carga.
function sorteador(semente) {
  let s = semente;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function criarCorredor({ recursos = {} } = {}) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color();
  // Névoa exponencial, como no original (densidade 0,17 por unidade de lá).
  cena.fog = new THREE.FogExp2(new THREE.Color(), 0.17 / ORIGINAL);
  const ambiente = new THREE.HemisphereLight('#ffffff', '#000000', 0.7);
  // Luz de cima e de frente, rasante, para os trilhos e os braços: forte, para
  // os braços brancos serem a parte mais clara, como no original (o chão e as
  // pistas são escuros, então quase não clareiam).
  const chave = new THREE.DirectionalLight('#ffffff', 1.6);
  chave.position.set(1, 6, 3);
  cena.add(ambiente, chave);

  const matriz = new THREE.Matrix4();
  const posicao = new THREE.Vector3();
  const escala = new THREE.Vector3();
  const rotacao = new THREE.Quaternion();
  const caixa = new THREE.BoxGeometry(1, 1, 1);

  // Chão de chapa furada (FURO), em y = 0, como no original.
  const materialChao = new THREE.MeshLambertNodeMaterial();
  const celula = fract(vec2(positionWorld.x, positionWorld.z).div(FURO.espaco)).sub(0.5);
  const longe = smoothstep(FURO.some[0], FURO.some[1], length(positionWorld.sub(cameraPosition)));
  const furo = mix(smoothstep(FURO.raio, FURO.raio + 0.08, length(celula)), 0.8, longe);
  const corChao = uniform(new THREE.Color());
  materialChao.colorNode = corChao.mul(furo.mul(0.7).add(0.3));
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(60, COMPRIMENTO), materialChao);
  chao.rotation.x = -Math.PI / 2;
  chao.position.set(0, 0, MEIO);
  cena.add(chao);

  // Uma caixa ao longo de todo o corredor: x e y do centro, largura e altura
  // (unidades do original).
  const K = ORIGINAL;
  const aoLongo = (material, x, y, largura, altura) => {
    const peca = new THREE.Mesh(caixa, material);
    peca.scale.set(largura * K, altura * K, COMPRIMENTO);
    peca.position.set(x * K, y * K, MEIO);
    cena.add(peca);
    return peca;
  };

  // A esteira: escura, feita de ripas (uma junta escura a cada "ripa", que
  // some de longe como os furos do chão), com a guia do meio e, do lado de
  // fora, o trilho prateado, que tem uma marca escura por pedaço.
  const materialPista = new THREE.MeshLambertNodeMaterial();
  const materialTrilho = new THREE.MeshLambertNodeMaterial();
  const materialTrilhoFora = new THREE.MeshLambertNodeMaterial();
  const { meia, altura: alturaEsteira, guia, ripa, trilho, marca } = PEDACO.esteira;
  const posRipa = fract(positionWorld.z.div(ripa * K));
  const junta = smoothstep(0, 0.08, posRipa).mul(smoothstep(1, 0.92, posRipa));
  materialPista.colorNode = materialColor.mul(mix(junta.mul(0.55).add(0.45), 0.8, longe));
  const posMarca = fract(positionWorld.z.sub(MARCA_Z).div(ESPACO_BRACOS));
  const naMarca = smoothstep(0, 0.004, posMarca).mul(smoothstep(marca / 0.56, marca / 0.56 - 0.004, posMarca));
  materialTrilhoFora.colorNode = materialColor.mul(float(1).sub(naMarca.mul(0.8)));
  aoLongo(materialPista, 0, alturaEsteira / 2, meia * 2, alturaEsteira);
  [-1, 1].forEach((lado) => aoLongo(materialTrilhoFora, lado * (meia + trilho[0] / 2), trilho[1] / 2, trilho[0], trilho[1]));
  aoLongo(materialTrilho, 0, guia[1] / 2, guia[0] * 2, guia[1]);

  // Chips parados dos dois lados da guia: o corpo, o tampo desenhado (moldura,
  // vão e a almofada, que acende verde) e a pastilha escura no meio.
  const desenhoChip = desenharTampoChip();
  const molduras = new THREE.InstancedMesh(caixa, new THREE.MeshLambertNodeMaterial(), FILAS_CHIPS * 2);
  const materialTampo = new THREE.MeshLambertNodeMaterial();
  const corTampo = uniform(new THREE.Color());
  const corAlmofada = uniform(new THREE.Color());
  materialTampo.colorNode = texture(desenhoChip.albedo).rgb.mul(corTampo);
  const almofada = texture(desenhoChip.mascara).r;
  const tampoPlano = new THREE.PlaneGeometry(1, 1);
  tampoPlano.rotateX(-Math.PI / 2);
  const tampos = new THREE.InstancedMesh(tampoPlano, materialTampo, FILAS_CHIPS * 2);
  const pastilhas = new THREE.InstancedMesh(caixa, new THREE.MeshStandardNodeMaterial({ roughness: 0.35, metalness: 0.4 }), FILAS_CHIPS * 2);
  const { x: chipX, tamanho: [chipL, chipA, chipF], y: chipY, pastilha } = PEDACO.chips;
  for (let i = 0; i < FILAS_CHIPS; i += 1) {
    const z = PRIMEIRO_CHIP - i * ESPACO_CHIPS;
    [-1, 1].forEach((lado, k) => {
      posicao.set(lado * chipX * K, (chipY + chipA / 2) * K, z);
      molduras.setMatrixAt(i * 2 + k, matriz.compose(posicao, rotacao, escala.set(chipL * K, chipA * K, chipF * K)));
      posicao.y = (chipY + chipA) * K + 0.001;
      tampos.setMatrixAt(i * 2 + k, matriz.compose(posicao, rotacao, escala.set(chipL * K, 1, chipF * K)));
      posicao.y = (chipY + chipA + pastilha[1] / 2) * K;
      pastilhas.setMatrixAt(i * 2 + k, matriz.compose(posicao, rotacao, escala.set(pastilha[0] * K, pastilha[1] * K, pastilha[0] * K)));
    });
  }
  cena.add(molduras, tampos, pastilhas);

  // O degrau embaixo dos braços.
  const materialTrilhoBracos = new THREE.MeshLambertNodeMaterial();
  const { de: degrauDe, ate: degrauAte, altura: alturaDegrau } = PEDACO.degrau;
  [-1, 1].forEach((lado) => aoLongo(materialTrilhoBracos, (lado * (degrauDe + degrauAte)) / 2, alturaDegrau / 2, degrauAte - degrauDe, alturaDegrau));

  // O feixe de cabos do chão: cinco tubos finos de cada lado.
  const cabo = new THREE.CylinderGeometry(1, 1, 1, 8);
  cabo.rotateX(Math.PI / 2);
  const materiaisCabos = PEDACO.cabos.cores.map((cor) => new THREE.MeshStandardNodeMaterial({ color: cor, roughness: 0.55, metalness: 0 }));
  [-1, 1].forEach((lado) => {
    PEDACO.cabos.x.forEach((x, k) => {
      const tubo = new THREE.Mesh(cabo, materiaisCabos[k % materiaisCabos.length]);
      tubo.scale.set(PEDACO.cabos.raio * K, PEDACO.cabos.raio * K, COMPRIMENTO);
      tubo.position.set(lado * x * K, PEDACO.cabos.y * K, MEIO);
      cena.add(tubo);
    });
  });

  // O teto, como no original: escuro, com duas faixas de luz ao longo dele.
  const materialTeto = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide });
  const teto = new THREE.Mesh(new THREE.PlaneGeometry(40, COMPRIMENTO), materialTeto);
  teto.rotation.x = Math.PI / 2;
  teto.position.set(0, TETO_Y, MEIO);
  cena.add(teto);
  const materialFaixas = new THREE.MeshBasicNodeMaterial();
  [-1, 1].forEach((lado) => {
    const faixa = new THREE.Mesh(caixa, materialFaixas);
    faixa.scale.set(PEDACO.teto.largura * K, 0.02, COMPRIMENTO);
    faixa.position.set(lado * PEDACO.teto.faixas * K, TETO_Y - 0.02, MEIO);
    cena.add(faixa);
  });


  // Máquinas altas atrás dos braços, que somem na névoa. Baixas o bastante
  // para, por cima delas, o abismo e os colossos lá do fundo aparecerem.
  const sortear = sorteador(11);
  const torres = new THREE.InstancedMesh(caixa, new THREE.MeshLambertNodeMaterial(), TORRES_POR_LADO * 2);
  for (let i = 0; i < TORRES_POR_LADO; i += 1) {
    [-1, 1].forEach((lado, k) => {
      const largura = 2.5 + sortear() * 2;
      posicao.set(lado * (PAREDE_X + largura / 2 + sortear() * 1.5), TETO_Y / 2, INICIO - 4 - i * 6.5 - sortear() * 2);
      torres.setMatrixAt(i * 2 + k, matriz.compose(posicao, rotacao, escala.set(largura, TETO_Y, 2.5 + sortear() * 2)));
    });
  }
  cena.add(torres);

  // Sem luz no fim: o corredor não termina, só afunda no escuro. A única luz
  // são os chips, que somem aos poucos na névoa escura (a fila de luzes
  // indo embora é o que dá o infinito).

  // O abismo atrás do corredor (medo do mar fundo e de coisas gigantes): longe,
  // um clarão fraco no escuro, como luz que chega ao fundo do oceano, e na
  // frente dele estruturas colossais, só um pouco mais escuras que a água.
  // Não aparecem inteiras: se adivinham pela silhueta e por umas poucas luzes
  // apagadas, pequenas demais para o tamanho delas. Ficam fora da névoa da
  // cena (fog: false), com a cor já escolhida para quase sumirem.
  const corClarao = uniform(new THREE.Color());
  const clarao = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 520),
    new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false }),
  );
  const meioClarao = float(1).sub(smoothstep(0, 0.5, length(uv().sub(vec2(0.5, 0.42)))));
  clarao.material.colorNode = corClarao;
  clarao.material.opacityNode = meioClarao.mul(meioClarao).mul(0.7);
  // Antes do limite de visão da câmera (400 unidades).
  clarao.position.set(0, 40, -385);
  clarao.renderOrder = -1;
  cena.add(clarao);

  const materialColosso = new THREE.MeshBasicNodeMaterial({ fog: false });
  const colossos = new THREE.Group();
  // Pilares gigantes dos dois lados, cada um do tamanho de um prédio de cem andares.
  [[-70, -200, 18], [-120, -300, 26], [-45, -330, 14], [62, -230, 20], [115, -290, 24], [40, -360, 16]].forEach(([x, z, raio]) => {
    const pilar = new THREE.Mesh(new THREE.CylinderGeometry(raio, raio * 1.15, 500, 24), materialColosso);
    pilar.position.set(x, 150, z);
    colossos.add(pilar);
  });
  // Vigas que cruzam lá no alto, de um lado ao outro.
  [[95, -260, 0.04], [150, -320, -0.06]].forEach(([y, z, giro]) => {
    const viga = new THREE.Mesh(new THREE.BoxGeometry(420, 12, 16), materialColosso);
    viga.position.set(0, y, z);
    viga.rotation.z = giro;
    colossos.add(viga);
  });
  cena.add(colossos);
  // Luzes minúsculas nos pilares: dão a medida do tamanho deles.
  const pontos = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.2, 1.2),
    new THREE.MeshBasicNodeMaterial({ fog: false }),
    72,
  );
  const sortearPontos = sorteador(23);
  colossos.children.slice(0, 6).forEach((pilar, k) => {
    const raio = pilar.geometry.parameters.radiusTop;
    for (let i = 0; i < 12; i += 1) {
      posicao.set(
        pilar.position.x + (sortearPontos() - 0.5) * raio * 1.4,
        5 + sortearPontos() * 170,
        pilar.position.z + raio + 0.5,
      );
      pontos.setMatrixAt(k * 12 + i, matriz.compose(posicao, rotacao, escala.set(1, 1, 1)));
    }
  });
  cena.add(pontos);

  // Os braços: corpo branco fosco, parafusos cinza, partes pretas e a
  // ferramenta (placa escura com ripas, prateado, etiqueta e a marca laranja).
  const materiaisBraco = {
    corpo: new THREE.MeshStandardNodeMaterial({ color: COR_BRACO, roughness: 0.62, metalness: 0 }),
    junta: new THREE.MeshStandardNodeMaterial({ color: '#9aa3a6', roughness: 0.45, metalness: 0.2 }),
    preto: new THREE.MeshStandardNodeMaterial({ color: '#16191a', roughness: 0.5, metalness: 0.2 }),
    placa: new THREE.MeshStandardNodeMaterial({ color: '#141718', roughness: 0.55, metalness: 0.2 }),
    ripa: new THREE.MeshStandardNodeMaterial({ color: '#3d4346', roughness: 0.5, metalness: 0.3 }),
    pino: new THREE.MeshStandardNodeMaterial({ color: '#b8bec2', roughness: 0.3, metalness: 0.8 }),
    etiqueta: new THREE.MeshStandardNodeMaterial({ color: '#dfe2e0', roughness: 0.6, metalness: 0 }),
    laranja: new THREE.MeshStandardNodeMaterial({ color: '#d0701c', roughness: 0.6, metalness: 0 }),
    cabos: FERRAMENTA.cabos.map((cor) => new THREE.MeshStandardNodeMaterial({ color: cor, roughness: 0.5, metalness: 0 })),
  };
  const modeloBraco = recursos.braco;
  const lugaresBracos = [];
  [-1, 1].forEach((lado) => {
    // Os dois lados alinhados, como no original; placa: onde fica a placa verde
    // do braço (embaixo da ponta do pino); par: o número do par, que dá o atraso.
    for (let par = 0; par < PARES_BRACOS; par += 1) {
      const placa = placaDoPar(par);
      lugaresBracos.push({ x: lado * BRACO_X, y: BRACO_Y, z: placa - FERRAMENTA_Z, placa, par, angulo: lado > 0 ? Math.PI : 0, espelho: lado === LADO_ESPELHADO });
    }
  });
  const fileira = modeloBraco ? criarFileira(modeloBraco, materiaisBraco, lugaresBracos) : null;
  if (fileira) cena.add(fileira.grupo);

  // A força da luz da placa de cada braço (0 a 1), lida pelos materiais: acende
  // quando o pino entra no chip (CICLO.luz), na vez de cada braço.
  const forcasLuz = uniformArray(lugaresBracos.map(() => 0), 'float');

  // Cada braço no ciclo, atrasado ATRASO_POR_PAR por par. Com reduzir
  // movimento, todos parados no meio da injeção (pino no chip) e as luzes
  // apagadas. Com a pose fixa do banco de comparação (?debug: ângulos ou null),
  // ela no lugar do ciclo.
  const repouso = poseDoCiclo((CICLO.toque + CICLO.sai) / 2, []);
  const poses = lugaresBracos.map(() => []);
  let bracosParados = false;
  let poseFixa = null;
  function moverBracos(segundos, reduzirMovimento) {
    if (!fileira) return;
    if (poseFixa) {
      fileira.atualizar(() => poseFixa);
      bracosParados = false;
      return;
    }
    if (reduzirMovimento) {
      if (!bracosParados) {
        fileira.atualizar(() => repouso);
        forcasLuz.array.fill(0);
      }
      bracosParados = true;
      return;
    }
    bracosParados = false;
    lugaresBracos.forEach((lugar, i) => {
      const t = segundos - lugar.par * ATRASO_POR_PAR;
      poseDoCiclo(t, poses[i]);
      forcasLuz.array[i] = luzDaPlaca(t);
    });
    fileira.atualizar((i) => poses[i]);
  }

  // Embaixo de cada pino, o pilar do original: base, coluna redonda com um anel
  // prateado, coluna quadrada, a placa preta, os espaçadores, a placa verde de
  // circuito (chapa, com o desenho de corredor/texturas.js) e os componentes:
  // dois chips, o conector branco e dois capacitores pretos de tampo prateado.
  // Tudo instanciado: cada parte, uma vez por braço.
  const materialPoste = new THREE.MeshStandardNodeMaterial({ roughness: 0.4, metalness: 0.3 });
  const materialPlaca = new THREE.MeshStandardNodeMaterial({ color: COR_PLACA, roughness: 0.6 });
  const materialPrata = new THREE.MeshStandardNodeMaterial({ color: '#b8bec2', roughness: 0.3, metalness: 0.8 });
  const cilindro = new THREE.CylinderGeometry(1, 1, 1, 18);
  // O meio do pedaço de cada braço, ao longo do corredor.
  const meioDoPedaco = (lugar) => lugar.placa + PEDACO.doPino * K;
  // Peças instanciadas: [x, y, z, sx, sy, sz] em unidades do original, a partir
  // do meio do pedaço, para o lado de cada braço (o direito é o espelho em x).
  // Na ordem dos braços, para instanceIndex / pecas.length dar o braço.
  function instanciar(geometria, material, pecas) {
    const malha = new THREE.InstancedMesh(geometria, material, Math.max(pecas.length * lugaresBracos.length, 1));
    let n = 0;
    lugaresBracos.forEach((lugar) => {
      const lado = Math.sign(lugar.x);
      const z0 = meioDoPedaco(lugar);
      pecas.forEach(([x, y, z, sx, sy, sz]) => {
        posicao.set(lado * x * K, y * K, z0 + z * K);
        malha.setMatrixAt(n++, matriz.compose(posicao, rotacao, escala.set(sx * K, sy * K, sz * K)));
      });
    });
    malha.count = n;
    cena.add(malha);
    return malha;
  }
  const P = PEDACO.pilar;
  const topoPlaca = P.alto.ate + P.placa[1];
  const topoChapa = topoPlaca + P.espacadores.altura + P.chapa[1];
  instanciar(caixa, materialPoste, [
    [P.x, P.base[1] / 2, P.z, P.base[0], P.base[1], P.base[0]],
    [P.x, (P.baixo.ate + P.alto.ate) / 2, P.z, P.alto.lado, P.alto.ate - P.baixo.ate, P.alto.lado],
    [P.x, P.alto.ate + P.placa[1] / 2, P.z, P.placa[0], P.placa[1], P.placa[2]],
  ]);
  instanciar(cilindro, materialPoste, [[P.x, (P.base[1] + P.baixo.ate) / 2, P.z, P.baixo.raio, P.baixo.ate - P.base[1], P.baixo.raio]]);
  instanciar(cilindro, materialPrata, [
    [P.x, (P.anel.de + P.anel.ate) / 2, P.z, P.anel.raio, P.anel.ate - P.anel.de, P.anel.raio],
    ...P.cilindros.map(([dx, dz, , a]) => [P.x + dx, topoChapa + a + P.tampa[1] / 2, P.z + dz, P.tampa[0], P.tampa[1], P.tampa[0]]),
  ]);
  instanciar(
    caixa,
    materialPrata,
    [-1, 1].flatMap((i) => [-1, 1].map((j) => [P.x + i * P.espacadores.dx, topoPlaca + P.espacadores.altura / 2, P.z + j * P.espacadores.dz, P.espacadores.lado, P.espacadores.altura, P.espacadores.lado])),
  );
  // Os chips da placa e os capacitores: pretos, com um pouco de brilho.
  const materialComponente = new THREE.MeshStandardNodeMaterial({ roughness: 0.35, metalness: 0.3 });
  instanciar(caixa, materialComponente, P.chips.map(([dx, dz, l, a, f]) => [P.x + dx, topoChapa + a / 2, P.z + dz, l, a, f]));
  instanciar(cilindro, materialComponente, P.cilindros.map(([dx, dz, r, a]) => [P.x + dx, topoChapa + a / 2, P.z + dz, r, a, r]));
  const materialConector = new THREE.MeshStandardNodeMaterial({ color: '#dfe3e0', roughness: 0.6 });
  const [cx, cz, cl, ca, cf] = P.conector;
  instanciar(caixa, materialConector, [[P.x + cx, topoChapa + ca / 2, P.z + cz, cl, ca, cf]]);
  // A placa de circuito: o desenho no tampo, virado no lado direito (o espelho
  // do esquerdo); os lados da chapa ficam no verde escuro da beirada. Em
  // fração da placa, x da beirada do lado da parede e z da beirada de perto.
  const [chL, , chF] = P.chapa;
  const naPlaca = ([dx, dz, l, , f]) => [
    (chL / 2 - dx - l / 2) / chL,
    (chF / 2 - dz - f / 2) / chF,
    (chL / 2 - dx + l / 2) / chL,
    (chF / 2 - dz + f / 2) / chF,
  ];
  // O pino entra a PEDACO.doPino + P.z do meio da placa, mais longe da câmera.
  const desenhoPlaca = desenharPlaca({
    pecas: P.chips.map(naPlaca),
    pino: [0.5, 0.5 + (PEDACO.doPino + P.z) / chF],
  });
  // (o canvas chega virado em y: a linha de cima dele fica em v = 1).
  const uvPlaca = vec2(mix(uv().x, float(1).sub(uv().x), step(0, positionWorld.x)), float(1).sub(uv().y));
  const naFace = smoothstep(0.5, 0.9, normalWorld.y);
  materialPlaca.colorNode = mix(materialColor, texture(desenhoPlaca, uvPlaca).rgb, naFace);
  instanciar(caixa, materialPlaca, [[P.x, topoChapa - P.chapa[1] / 2, P.z, P.chapa[0], P.chapa[1], P.chapa[2]]]);

  // O LED de cada pedaço, junto da borda da esteira: acende com a luz da placa.
  const L = PEDACO.led;
  const materialLed = new THREE.MeshBasicNodeMaterial();

  // A luz das placas (LUZ), somada à cor dos materiais de perto do chão: cada
  // braço tem uma luz pontual no LED do pedaço dele, junto da borda da esteira,
  // com a força em forcasLuz. Os braços de um lado ficam a intervalos iguais ao
  // longo do corredor, então cada ponto da cena soma só as luzes dos três mais
  // perto de cada lado (as outras não chegam).
  const corLuz = uniform(new THREE.Color('#ffffff'));
  materialLed.colorNode = mix(vec3(0.05), vec3(1.1), forcasLuz.element(instanceIndex));
  instanciar(caixa, materialLed, [[L.x, L.y + L.tamanho[1] / 2, L.z, ...L.tamanho]]);
  const ladosLuz = [-1, 1]
    .map((lado) => {
      const indices = lugaresBracos.map((lugar, i) => i).filter((i) => Math.sign(lugaresBracos[i].x) === lado);
      const primeiro = lugaresBracos[indices[0]];
      if (!primeiro) return null;
      return {
        x: lado * L.x * K,
        y: (L.y + L.tamanho[1] + L.acima) * K,
        z: meioDoPedaco(primeiro) + L.z * K,
        base: indices[0],
        quantidade: indices.length,
      };
    })
    .filter(Boolean);
  function luzDasPlacas(corBase) {
    const olho = cameraPosition.sub(positionWorld).normalize();
    let soma = vec3(0);
    ladosLuz.forEach(({ x, y, z, base, quantidade }) => {
      const maisPerto = float(z).sub(positionWorld.z).div(ESPACO_BRACOS).round();
      [-1, 0, 1].forEach((passo) => {
        const k = maisPerto.add(passo).clamp(0, quantidade - 1);
        const forca = forcasLuz.element(int(k).add(int(base)));
        const ate = vec3(x, y, float(z).sub(k.mul(ESPACO_BRACOS))).sub(positionWorld);
        const distancia2 = dot(ate, ate);
        const direcao = ate.normalize();
        const cai = forca
          .div(distancia2.div(LUZ.alcance * LUZ.alcance).add(1))
          .mul(float(1).sub(smoothstep(LUZ.limite * 0.5, LUZ.limite, distancia2.sqrt())));
        const difuso = max(dot(normalWorld, direcao), 0).mul(corBase.add(LUZ.piso));
        const reflexo = pow(max(dot(normalWorld, direcao.add(olho).normalize()), 0), LUZ.dureza).mul(LUZ.especular);
        soma = soma.add(difuso.add(reflexo).mul(cai));
      });
    });
    return soma.mul(corLuz).mul(LUZ.forca);
  }
  const iluminar = (material, corBase = materialColor) => {
    if (ladosLuz.length) material.emissiveNode = luzDasPlacas(corBase);
  };

  // Os postes do pedaço: dois baixos (quadrados, com tampa redonda prateada) e
  // dois altos (redondos, com tampa e pino prateados).
  const B = PEDACO.postesBaixos;
  const A = PEDACO.postesAltos;
  instanciar(caixa, materialPoste, B.z.map((z) => [B.x, B.altura / 2, z, B.lado, B.altura, B.lado]));
  instanciar(cilindro, materialPoste, A.z.map((z) => [A.x, A.altura / 2, z, A.raio, A.altura, A.raio]));
  instanciar(cilindro, materialPrata, [
    ...B.z.map((z) => [B.x, B.altura + B.tampa[1] / 2, z, B.tampa[0], B.tampa[1], B.tampa[0]]),
    ...A.z.map((z) => [A.x, A.altura + A.tampa[1] / 2, z, A.tampa[0], A.tampa[1], A.tampa[0]]),
    ...A.z.map((z) => [A.x, A.altura + A.tampa[1] + A.pino[1] / 2, z, A.pino[0], A.pino[1], A.pino[0]]),
  ]);

  // O que a luz das placas alcança: o chão, a esteira e o que está nela, os
  // trilhos, os cabos, os pilares, as placas e os postes.
  iluminar(materialChao, materialChao.colorNode);
  [
    materialPista,
    materialTrilho,
    materialTrilhoFora,
    molduras.material,
    materialTampo,
    pastilhas.material,
    materialTrilhoBracos,
    materialPoste,
    materialPlaca,
    materialPrata,
    materialComponente,
    materialConector,
    ...materiaisCabos,
  ].forEach((material) => iluminar(material));
  // A almofada dos chips acende verde (a luz que vai sumindo na névoa).
  const luzAlmofada = corAlmofada.mul(almofada);
  materialTampo.emissiveNode = materialTampo.emissiveNode ? materialTampo.emissiveNode.add(luzAlmofada) : luzAlmofada;

  const poeira = criarParticulas({
    quantidade: 600,
    caixa: [14, 9, 40],
    velocidade: [0.2, 0.08, 0.5],
    largura: 0.03,
    comprimento: 0.03,
    opacidade: 0.5,
    semente: 2,
  });
  poeira.centro.set(0, 3.5, -12);
  cena.add(poeira.malha);

  const camera = criarCamera();
  const posicionar = criarTrilho({
    posicoes: [CAMERA.de, CAMERA.ate],
    alvos: [olharDe(CAMERA.de, CAMERA.inclinacao.de), olharDe(CAMERA.ate, CAMERA.inclinacao.ate)],
    fov: [
      [0, FOV_CORREDOR],
      [1, FOV_CORREDOR],
    ],
  });

  // A inclinação pelo mouse, suavizada; sem ela com reduzir movimento, no toque
  // e com o cursor fora da tela. Vem depois do trilho (gerenciador.js chama
  // posicionar e depois atualizar).
  const mouse = { x: 0, y: 0, antes: null };
  function seguirMouse(segundos, { ponteiro, reduzirMovimento }, deslize = 1) {
    const dentro = !reduzirMovimento && ponteiro?.dentro && !ponteiro.toque;
    const dt = mouse.antes === null ? 0 : Math.min(Math.max(segundos - mouse.antes, 0), 0.1);
    mouse.antes = segundos;
    const k = 1 - Math.exp(-dt / CAMERA.suavizar);
    mouse.x += ((dentro ? ponteiro.x : 0) - mouse.x) * k;
    mouse.y += ((dentro ? ponteiro.y : 0) - mouse.y) * k;
    camera.translateX(mouse.x * CAMERA.deslizar[0] * deslize);
    camera.translateY(-mouse.y * CAMERA.deslizar[1] * deslize);
    camera.rotateY(-mouse.x * CAMERA.girar);
    camera.rotateX(-mouse.y * CAMERA.erguer);
  }

  // Na passagem para a cidade (transicao.saida, 0 a 1), a câmera desce colada
  // à linha da cidade (cameraNaLinha), que sobe como em transicoes/chao.js. O
  // ponto da esteira embaixo da linha (PONTO_NA_LINHA) fica parado; a câmera
  // anda em volta dele. Devolve quanto a linha subiu (0 a 1).
  function descerNaPassagem(saida = 0) {
    if (saida <= 0) return 0;
    const linha = suaveLinha(saida);
    const { altura, distancia } = cameraNaLinha(linha);
    camera.position.y = altura;
    camera.position.z = PONTO_NA_LINHA + distancia;
    return linha;
  }

  // Na entrada (transicao.entrada, 0 a 1), a câmera vem do alto (ENTRADA) até o
  // começo do trilho, onde posicionar a deixou.
  function descerNaEntrada(entrada) {
    if (entrada === undefined || entrada >= 1) return;
    const x = Math.min(Math.max((entrada - ENTRADA.de) / (1 - ENTRADA.de), 0), 1);
    const suave = x * x * (3 - 2 * x);
    const [fimX, fimY, fimZ] = CAMERA.de;
    // A queda: uma curva cúbica (Hermite) da altura do começo à do trilho, que
    // sai com "arranque" vezes a queda média e chega com a descida da seção.
    const queda = ENTRADA.altura - fimY;
    const h00 = 2 * x ** 3 - 3 * x ** 2 + 1;
    const h01 = 1 - h00;
    const h10 = x ** 3 - 2 * x ** 2 + x;
    const h11 = x ** 3 - x ** 2;
    const altura = ENTRADA.altura * h00 + fimY * h01 - queda * ENTRADA.arranque * h10 - ENTRADA.saida * h11;
    camera.position.set(ENTRADA.lateral + (fimX - ENTRADA.lateral) * suave, altura, fimZ);
    // A inclinação acompanha a queda: de olhar para o fundo a OLHAR.
    const caiu = (ENTRADA.altura - altura) / queda;
    const inclinacao = ENTRADA.inclinacao + (CAMERA.inclinacao.de - ENTRADA.inclinacao) * caiu;
    camera.rotation.set(-inclinacao, ENTRADA.giro * (1 - suave), 0, 'YXZ');
  }

  function atualizar(segundos, progresso, estado, transicao = {}) {
    poeira.atualizar(segundos, estado.reduzirMovimento);
    moverBracos(segundos, estado.reduzirMovimento);
    descerNaEntrada(transicao.entrada);
    const linha = descerNaPassagem(transicao.saida);
    // Rente à esteira, o mouse não pode empurrar a câmera para dentro dela.
    seguirMouse(segundos, estado, 1 - linha);
  }

  function pintar({ cores }) {
    const sombra = new THREE.Color(cores.sombra);
    const recorte = new THREE.Color(cores.recorte);
    // O fundo e a névoa mais escuros que a atmosfera: o escuro do mar fundo.
    // O clarão lá atrás é um pouco mais claro, e os colossos ficam entre os dois.
    const fundo = new THREE.Color(cores.atmosfera).lerp(sombra, 0.55);
    corClarao.value.set(cores.atmosfera).lerp(recorte, 0.12);
    materialColosso.color.copy(fundo).lerp(sombra, 0.7);
    pontos.material.color.set(cores.pico).multiplyScalar(0.45);
    cena.background.copy(fundo);
    cena.fog.color.copy(fundo);
    ambiente.color.copy(recorte);
    ambiente.groundColor.copy(sombra);
    chave.color.set(cores.pico);
    corChao.value.copy(sombra).lerp(recorte, 0.25);
    materialPista.color.copy(sombra).lerp(recorte, 0.08);
    materialTrilho.color.copy(recorte).lerp(new THREE.Color(cores.pico), 0.35);
    molduras.material.color.copy(sombra).lerp(recorte, 0.25);
    corTampo.value.copy(recorte).lerp(new THREE.Color(cores.pico), 0.4);
    corAlmofada.value.set(COR_CHIP).multiplyScalar(FORCA_CHIPS);
    pastilhas.material.color.copy(sombra).lerp(recorte, 0.06);
    materialComponente.color.copy(sombra).lerp(recorte, 0.04);
    materialTrilhoFora.color.copy(materialTrilho.color);
    materialTrilhoBracos.color.copy(sombra).lerp(recorte, 0.15);
    materialPoste.color.copy(sombra).lerp(recorte, 0.2);
    materialTeto.color.copy(sombra).lerp(recorte, 0.05);
    materialFaixas.color.set(cores.pico).multiplyScalar(0.9);
    torres.material.color.copy(sombra).lerp(recorte, 0.12);
    poeira.cor.set(cores.pico);
  }

  // Banco de comparação (?debug): a pose fixa e, em opcoes.dz, quanto as bases
  // andam ao longo do corredor (testar FERRAMENTA_Z sem recarregar).
  const fixarPose = (a, opcoes = {}) => {
    poseFixa = a ?? null;
    if (opcoes.dz !== undefined) {
      lugaresBracos.forEach((lugar) => {
        lugar.z = lugar.placa - FERRAMENTA_Z - opcoes.dz;
      });
      bracosParados = false;
    }
  };
  return { cena, camera, posicionar, atualizar, pintar, fixarPose };
}
