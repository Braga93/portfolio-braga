// A queda (B7; sessão 4, docs/portfolio/queda/Plano da sessão 4.md). A cidade é a do
// site original (render/cidade/cidade.js): o cânion de prédios em que a
// câmera cai em reta e inclina de lado, devagar, com a rua se torcendo ao
// longe. Por cima dela, o nosso roteiro (render/queda/roteiro.js): primeiro só
// a cidade; depois o escolhido entra caindo pela borda, passa rente à câmera,
// que o acompanha, e cai à frente dela. A cidade vai para o escuro e ele é a
// única luz. No fim a luz dele apaga em pulsos e fica uma brasa. O escolhido e a
// chuva caem junto com a câmera, na direção em que a cidade passa (o grupo
// "frente" acompanha a câmera e o giro da rua onde ele está, que vem da cidade).
//
// Quem o persegue é o Devorador (docs/portfolio/queda/Perseguidores.md): um bicho feito
// dos prédios que arranca (render/queda/devorador.js), que sai do buraco que
// ele come na imagem (render/pos/erro.js). Os de antes (os homens de terno, as mãos, a
// sombra da mão e as máscaras dos clarões) estão na tag queda-pronta do Git.
//
// A queda anda no relógio (QUEDA_VIVA, no roteiro): a cidade passa por ele
// sem parar e a rolagem acelera. A história (onde ele está, a pose, a luz, a
// câmera) é função da rolagem. Com reduzir movimento nada anda sozinho: fica
// a história, com a câmera parada, sem câmera lenta, sem clarão nem pulsos.
//
// Cores do roteiro (data/cores.js): a cidade sob chuva, na névoa da atmosfera,
// e relâmpagos de fundo de vez em quando. O escolhido é a única luz verde
// (VERDE_CODIGO, igual em qualquer roteiro).
//
// As imagens vêm de public/queda (render/recursos.js):
// - escolhido.glb: ele em 3D (A última luz, Q3): a queda por física gravada no
//   Blender (tools/queda_corpo_solto.py, tools/gerar_escolhido.mjs), um laço de
//   18,5 s de corpo mole com as abas do sobretudo, a lapela, o punho e os dedos.
//   O laço anda no relógio (QUEDA_VIVA, no roteiro), e o corpo rola com a câmera.
//   Aceso por dentro, com a borda mais forte (LUZ_3D);
// - devorador.glb: os pedaços de prédio do Devorador (tools/devorador_pecas.py);
// - escolhido.webp: os quadros dele num atlas (tools/queda_atlas.py). Só a
//   forma: a cor é a luz dele. É ele quando o 3D está desligado (a opção
//   "escolhido" do ?debug) ou não carregou;
// - quadros.json: onde fica cada quadro do atlas.
// Sem um desses arquivos, a peça dele não aparece e a cena continua.
//
// O roteiro (a blocagem, aprovada no portão da E2 em 2026-12-14): a câmera
// olha para de onde ele vem, o acompanha na passagem e fecha a lente; o mundo
// desacelera em três trechos; a luz dele
// apaga em pulsos e fica uma brasa (com o portal da cidade ligado, a brasa
// vira o portal).
//
// Um clarão marcado (CLAROES, no roteiro, que diz o que se vê em cada um):
// 1. dispara quando a rolagem cruza o ponto, descendo ou subindo, e toca pelo
//    relógio. Parado no ponto, não repete: é preciso sair e cruzar outra vez.
//    Um salto que cruza mais de um ponto dispara só o último;
// 2. são dois golpes em menos de 0,6 s (GOLPES), os do relâmpago de fundo;
// 3. no golpe a imagem vira dois tons (o passo "clarao" de pos/cadeia.js, que
//    recebe a força daqui);
// 4. nunca há mais de 3 golpes em 1 s, somando os marcados e os de fundo: um
//    clarão marcado espera a vez (e só some se a rolagem já foi para longe do
//    ponto dele) e o de fundo cede a vez a ele;
// 5. com reduzir movimento não há clarão nenhum, nem marcado nem de fundo;
// 6. se a cena fica mais de 1 s sem ser desenhada (a rolagem saiu da queda), o
//    clarão que tocava ou esperava a vez é esquecido: nada toca na volta.

import * as THREE from 'three/webgpu';
import {
  cameraFar,
  cameraNear,
  cameraProjectionMatrix,
  float,
  floor,
  Fn,
  mix,
  mod,
  normalView,
  positionView,
  positionViewDirection,
  smoothstep,
  step,
  texture,
  uniform,
  uv,
  varyingProperty,
  vec2,
  vec3,
  vec4,
  viewZToPerspectiveDepth,
} from 'three/tsl';
import {
  alturaDele,
  cabecaNaTela,
  SUBIDA_DA_CABECA,
  suave,
  trecho,
} from './queda-coreografia.js';
import {
  AGARRADO,
  APAGAR,
  ARCO,
  atraso,
  BRASA,
  brasaEm,
  chaves,
  CLAROES,
  devoradorEm,
  ENGOLIU,
  erroEm,
  LENTE,
  LUZ_NA_PAREDE,
  luzNoApagar,
  PASSAGEM,
  PASSAGEM_POR_FORMATO,
  QUEDA_VIVA,
  ritmo,
  TOMBO_ADIANTADO,
} from '../queda/roteiro.js';
import { entradaEm } from '../queda/entrada.js';
import { criarCamera, criarTrilho } from './trilho.js';
import { criarParticulas } from './particulas.js';
import { criarCidade } from '../cidade/cidade.js';
import { criarDevorador } from '../queda/devorador.js';
import { ALFA_DELE } from '../pos/erro.js';
import { amortecer, criarRelogio, Mola } from '../animacao/amortecer.js';
import { maisSuave } from '../animacao/eases.js';
import { ruido1d, ruidoFractal } from '../animacao/ruido.js';
import { VERDE_CODIGO } from '../../data/cores.js';
import { SECOES } from '../../data/secoes.js';

// A câmera da cidade, como no original: campo de visão de 60,655 (o mesmo do
// corredor), parada na origem. No fim quem aproxima é o avanço até o portal
// (cidade.js); o zoom nosso que fechava a lente no escolhido saiu (pedido do
// Braga, 2026-11-29).
const FOV_CIDADE = 60.655;

// Roteiro do escolhido: a descida dele (chegada) e o giro dele na tela
// (cabecaNaTela) estão em queda-coreografia.js, em funções puras, para a
// checagem de fluidez (tools/medicao/fluidez.mjs) e o Blender usarem as mesmas.
// A luz dele acende enquanto ele entra (LUZ_ACENDE, como quando ele parava em
// 0,42) e estoura por um instante no fim dela.
const LUZ_ACENDE = [0.1, 0.42];
// Onde fica o escolhido em relação à câmera (à frente e um pouco abaixo).
const LUGAR_ESCOLHIDO = [0, -2.5, -16];
// As figuras e a chuva são encolhidas em volta da câmera: na tela ficam
// iguais, mas o escolhido fica a 6 em vez de 16, à frente do portal (a 10,5) e
// dos prédios que a torção traz para perto (lá ele sumia depois de 0,75).
const ESCALA_FIGURAS = 6 / 16;
// A que distância da câmera as figuras ficam (6): a cidade usa para saber
// quanto elas inclinam enquanto a câmera gira (cidade.js, GIRO).
const FUNDO_FIGURAS = -LUGAR_ESCOLHIDO[2] * ESCALA_FIGURAS;
// As imagens das figuras: 2 m por unidade do grupo "frente", como no animatic
// da F1 (tools/queda_animatic.py).
const METROS_POR_UNIDADE = 2;
// A pose dele fora dos clarões, no atlas. Com o 3D, só sem o GLB.
const POSE_DELE = 'desfalecido-a';
// A gravação 3D dele é um laço que anda no relógio, no ritmo da queda
// (QUEDA_VIVA.corpo, no roteiro). Com reduzir movimento, fica o primeiro
// quadro do laço.
// O giro dele na tela (cabecaNaTela, queda-coreografia.js): entra em pé e
// tomba de costas. Daí em diante fica preso à cidade e não gira mais: a
// câmera rola 90° e ele termina em pé, de costas para onde cai (Braga,
// 2026-12-14; o giro de 270° de antes saiu). Para a cabeça entrar pela direita
// sem ele ficar de bruços, o corpo dá meia volta em volta do "para cima" dele
// (mostra o outro lado); daí em diante é só giro no plano da tela.
// O eixo do corpo na gravação, dos pés para a cabeça (a cabeça vai para -x e um
// pouco para cima, a "cabeca" da pose da F1), e para onde a cabeça aponta na
// tela depois da meia volta (graus).
const EIXO_DELE = new THREE.Vector3(-1, SUBIDA_DA_CABECA, 0).normalize();
const CABECA_NA_MEIA_VOLTA = THREE.MathUtils.radToDeg(Math.atan2(EIXO_DELE.y, -EIXO_DELE.x));
// Os blocos das paredes vão e vêm pela rua (DERIVA, cidade.js) e alguns passam
// à mesma distância da câmera que ele: com a profundidade de verdade, cortavam
// o corpo dele no meio da seção, como se ele entrasse nos prédios (Braga,
// 2026-12-08). Ele fica onde está (a luz dele e o tamanho na tela não mudam),
// mas no teste de profundidade conta como se estivesse a esta fração da
// distância: na frente dos prédios, e o corpo dele continua escondendo a si
// mesmo na ordem certa.
const PERTO_DOS_PREDIOS = 0.25;
// A luz do 3D: ele acende por dentro, com as facetas visíveis, e a borda é a
// parte mais forte; só ela passa de 1 e vaza no brilho. Antes ele era uma cor
// só, a 6 vezes o branco: o brilho engolia a forma e o movimento (Braga,
// 2026-12-06). "base" e "faceta" ficam abaixo de 1; "borda" é o contorno.
const LUZ_3D = { forca: 1.4, base: 0.12, faceta: 1.0, borda: 3.0 };
// A direção da luz que desenha as facetas, no espaço da câmera (de cima, à
// esquerda, de frente).
const LUZ_FACETAS = new THREE.Vector3(-0.35, 0.8, 0.5).normalize();
// O tom da queda (docs/portfolio/queda/Plano da sessão 4.md, E1; aprovado pelo Braga em
// 2026-12-13, com a prancha testes/queda/sessao4-e1-tom.png): a cidade vai
// para o escuro e só a luz dele age nela (cidade.js, ajustarTom). Ele é a
// única luz que muda na noite: acende as paredes em volta, e os raios saem
// dele na tela (o passo "raios" de pos/cadeia.js). Tudo acende enquanto ele
// entra (LUZ_ACENDE) e some no clarão branco. (O tom de antes, com uma luz
// pontual que estourava num ponto branco nas fachadas lisas, saiu na limpeza
// do portão da E2.)
// As curvas são [progresso, valor]:
// - resto: quanto sobra do sol e do ambiente da noite (a curva é reta no
//   logaritmo: o valor cai por fatores). Medido nas pranchas aprovadas da Q1:
//   longe dele, a cidade tem 0,06, 0,05 e 0,01 de claridade em 0,45, 0,65 e
//   0,85, contra 0,22, 0,15 e 0,15 do site antes deste tom;
// - luz: a força da luz difusa dele nas fachadas; cai no fim, quando as mãos a
//   cobrem (nas pranchas, perto dele a claridade vai de 0,47 a 0,11);
// - raio e alcance: a distância em que ela cai à metade e a distância em que
//   acaba, em unidades da cena (a rua tem 5 de largura);
// - chuva: quanto sobra da chuva quando nada sobra do ambiente.
const TOM = {
  resto: [
    [0.14, 1],
    [0.42, 0.06],
    [0.65, 0.025],
    [0.85, 0.004],
  ],
  // O apagar (E3.2, 2026-12-14; o Braga o escolheu rolando, contra o tom de
  // antes): de 0,80 em diante a cidade apaga até o escuro da prancha de 0,85, e
  // o que fica é a luz atrás das mãos. A chave de 0,80 de cada curva é o valor
  // que ela tinha lá, quando ia em reta até 0,85 (luz 0,5, pintada 0,3, ele 0,8,
  // raios 1,4): até ali, nada mudou. Os pulsos e o corte (roteiro.js,
  // APAGAR) multiplicam tudo isto.
  // A luz dele na cidade vai a zero em 0,85: longe dele, só a chuva e as
  // janelas.
  // Antes disso, o cerco (E3.3; o Braga o escolheu em 2026-12-14): de 0,58 a
  // 0,65 a luz dele encolhe e fica assim até 0,80. Ela alcança um terço da
  // cidade, e a pintada fica mais forte e mais junta dele: os corpos caem no
  // escuro e só as mãos entram no claro, como na prancha de 0,65.
  luz: [
    [0.58, 2],
    [0.65, 0.8],
    [0.8, 0.875],
    [0.82, 0.2],
    [0.85, 0],
  ],
  raio: 1.0,
  alcance: [
    [0.58, 6],
    [0.65, 2],
  ],
  // A luz pintada: a força ([progresso, valor]) e o raio em alturas de tela. Cai
  // com a distância a ele na tela, e é ela que põe claro atrás das mãos pretas,
  // como nas pranchas. No apagar ela cai, mas não some, e o raio abre: mão
  // preta sobre cidade apagada não se lê (a lição da E1), e as mãos são
  // maiores na tela que as da prancha. (Com a pintada em zero a claridade
  // batia com a prancha, 0,10 · 0,06 · 0,03, e as mãos sumiam de 0,875 em
  // diante.)
  pintada: [
    [0.58, 1.5],
    [0.65, 2.2],
    [0.74, 1.5],
    [0.8, 0.6],
    [0.82, 0.2],
    [0.85, 0.12],
    [0.875, 0.1],
    [0.888, 0.07],
  ],
  raioNaTela: [
    [0.58, 0.14],
    [0.65, 0.1],
    [0.74, 0.11],
    [0.8, 0.14],
    [0.82, 0.14],
    [0.85, 0.2],
  ],
  // O brilho do corpo dele: cai quando as mãos tomam a luz, até o último pulso.
  ele: [
    [0.74, 1],
    [0.8, 0.891],
    [0.82, 0.8],
    [0.85, 0.7],
    [0.875, 0.5],
    [0.888, 0.3],
  ],
  // Os raios em volta dele: o claro atrás das mãos pretas (nas pranchas, perto
  // dele a claridade é 0,47; sem isto, o site ficava em 0,30). Caem com o
  // apagar.
  raios: [
    [0.42, 0.9],
    [0.65, 1.3],
    [0.8, 1.375],
    [0.82, 0.9],
    [0.85, 0.55],
    [0.875, 0.4],
    [0.888, 0.25],
  ],
  // Quanto sobra das janelas acesas quando nada sobra do ambiente: no escuro
  // elas viravam pontos brancos que disputavam com ele.
  janelas: 0.04,
  chuva: 0.22,
  // Quanto um relâmpago de fundo acende a cidade de volta (o marcado acende
  // inteira).
  relampagoDeFundo: 0.3,
};
// A que distância da câmera a chuva mais próxima conta quando ele está em cena: de
// longe, a primeira; com a boca já nele, a segunda (atrás dela, que conta com a
// distância de verdade: queda/devorador.js).
const GOTA_ATRAS_DELE = [3.8, 9.5];
// Para onde os prédios arrancados voam (cidade.js, morder): passam pela frente da
// boca e acabam no fundo da goela, em unidades a partir do anel dela.
const GOELA = { frente: 2.2, fundo: 4 };
// A que distância da câmera fica a boca quando ela chega nele.
const DISTANCIA_DA_CHEGADA = 8.1;
// Quanto a imagem cede a mais quando ele puxa o ar (fração do puxão).
const CEDE_COM_O_FOLEGO = 0.16;
// Quanto o Devorador se contrai em cada pulso do apagar (fração do raio).
const APERTO_NO_PULSO = 0.16;
// O Devorador: a luz dele nele (a força e a distância em que cai à metade), o
// pouco de ambiente, que deixa o tronco se ler no escuro, e as janelas.
// A cor é a de concreto claro, que o Braga escolheu em 2026-12-23 (docs/portfolio/queda/Entrada na
// fresta.md): pintado com o verde da luz dele, como a rua, o bicho sumia nela.
// - "corpo" diz só o tom; a claridade é a do verde dele, vezes "claro";
// - "verde": a luz dele ainda o tinge de perto (de onde a onde, em unidades), "perto" vezes
//   mais fraca, e mesmo ali fica um "resta" de concreto;
// - "borda" e "goela": a claridade da borda da boca e a do lado de dentro;
// - "soltos": a dos prédios arrancados, que perdem o verde a caminho dela.
const NO_DEVORADOR = {
  corpo: '#9cab9f',
  claro: 1.55,
  verde: [1.1, 7],
  perto: 0.62,
  resta: 0.2,
  borda: 1.2,
  goela: 0.5,
  soltos: 0.55,
  luz: 3.8,
  alcance: 0.64,
  ambiente: 0.07,
  janelas: 0.22,
  // O quanto ele faz sombra nele mesmo, por unidade para trás da boca.
  sombraDeFora: 0.55,
  sombraDeDentro: 0.8,
  vaza: 22,
};
const RESTO_NO_LOG = TOM.resto.map(([x, y]) => [x, Math.log(y)]);
// Quanto a luz dele passa do branco: só o que passa de 1 vaza em bloom
// (pos/cadeia.js).
const FORCA_ESCOLHIDO = 6;

// Relâmpagos de fundo: no máximo um por ciclo, e um ciclo em cada três fica
// sem. Fracos e sem figura, como sempre foram.
const CICLO_RELAMPAGO = 7; // segundos
// Os golpes de um relâmpago, de fundo ou marcado: quando cada um começa
// (segundos depois do disparo) e quanto dura.
const GOLPES = [
  [0, 0.09],
  [0.2, 0.14],
];
const DURACAO = GOLPES[1][0] + GOLPES[1][1];
// No de fundo, o segundo golpe é mais fraco.
const SEGUNDO_GOLPE_DE_FUNDO = 0.6;
// Quanto o céu e a névoa vão para a cor de pico no relâmpago de fundo e no
// clarão marcado, em que o fundo estoura.
const FUNDO_NO_RELAMPAGO = 0.14;
const FUNDO_NO_CLARAO = 1;

// Os clarões marcados estão no roteiro (CLAROES, render/queda/roteiro.js).
// Quanto sobra do céu e da névoa da noite quando a luz dele apaga.
const CEU_NO_ESCURO = 0.15;
// A que distância da câmera fica a brasa (a mesma dele) e de quanto em quanto
// tempo ela oscila, em segundos (um ruído, não uma senoide).
const BRASA_NA_CENA = { distancia: 6, periodo: 0.7, oscila: 0.15, borda: 0.92 };
// A vida da brasa (a força dela, que oscila devagar) e o balanço dele no ar (QUEDA_VIVA), no grupo da
// frente. Aqui fora porque as pílulas, que continuam a brasa, fazem a mesma conta (brasaDoFim, abaixo).
const vidaDaBrasa = (segundos, reduzir) =>
  reduzir ? 1 : 1 - BRASA_NA_CENA.oscila * (0.5 + 0.5 * ruidoFractal(segundos / BRASA_NA_CENA.periodo, 7));
function balancoNaFrente(segundos, vento, alvo) {
  const b = QUEDA_VIVA.balanco;
  const tb = segundos / QUEDA_VIVA.balancoPeriodo;
  return alvo.set(b.x * vento * ruidoFractal(tb, 11, 2), b.y * vento * ruidoFractal(tb * 1.31, 13, 2), 0);
}
// O golpe marcado fica um tempo no pico, para a imagem se ler: a força chega a
// 1 quando o golpe (um meio seno, de 0 a 1) passa de PLATO, e fica em 1 até
// ele voltar a PLATO.
const PLATO = 0.6;
// O limite: nunca mais de 3 golpes em 1 s. Cada relâmpago tem dois golpes, a
// GOLPES[1][0] um do outro: dois relâmpagos seguidos só cabem no limite se
// começarem a ESPERA um do outro (1 s menos esse intervalo, com folga).
const ESPERA = 1 - GOLPES[1][0] + 0.05;
// Se a cena fica mais que isto sem ser desenhada (a rolagem saiu da queda, a
// aba ficou escondida), o clarão que tocava ou esperava a vez fica para trás:
// nada toca na volta. Em segundos; com 1 s, os golpes de antes já saíram da
// conta do limite.
const PAUSA = 1;
// Até que distância do ponto dele (em rolagem) um clarão que esperou a vez ainda
// toca.
const LONGE_DO_PONTO = 0.05;
// Um golpe: sobe e desce em "duracao" segundos a partir de "inicio".
function golpe(t, inicio, duracao) {
  const x = (t - inicio) / duracao;
  return x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0;
}

// Os dois golpes de um relâmpago que começou há d segundos, de 0 a 1; o
// segundo com "segundo" vezes a força do primeiro.
function doisGolpes(d, segundo) {
  return Math.max(golpe(d, GOLPES[0][0], GOLPES[0][1]), segundo * golpe(d, GOLPES[1][0], GOLPES[1][1]));
}

// Uma imagem como textura de dados, lida como está: a configuração do retrato
// do hero (scenes/hero.js), que sai igual em WebGPU e em WebGL.
function criarTextura(bitmap) {
  const textura = new THREE.Texture(bitmap);
  textura.colorSpace = THREE.NoColorSpace;
  textura.flipY = false; // a linha de cima da imagem é v = 0
  textura.generateMipmaps = false;
  textura.minFilter = THREE.LinearFilter;
  textura.magFilter = THREE.LinearFilter;
  textura.needsUpdate = true;
  return textura;
}

// O escolhido: um plano com os quadros dele num atlas (tools/queda_atlas.py).
// O atlas só tem a forma, no alfa: a cor é uma só, a luz dele, então não há
// cor de textura para vazar na borda. "quadros" diz o lugar de cada pose.
function criarEscolhido(bitmap, dados) {
  const { largura, altura, celula, colunas, metros, quadros } = dados;
  const atlas = criarTextura(bitmap);
  const u = { quadro: uniform(0), cor: uniform(new THREE.Color()) };
  // Meio texel para dentro, para o filtro não pegar a célula vizinha.
  const naCelula = vec2(uv().x, float(1).sub(uv().y)).mul(celula - 1).add(0.5);
  const ponto = vec2(mod(u.quadro, colunas), floor(u.quadro.div(colunas))).mul(celula).add(naCelula);
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, alphaTest: 0.02 });
  material.colorNode = u.cor;
  material.opacityNode = texture(atlas, ponto.div(vec2(largura, altura))).a;
  // A âncora (o abdômen) é o meio da célula.
  const lado = metros / METROS_POR_UNIDADE;
  const malha = new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), material);
  // Depois do portal (cidade.js) e da chuva.
  malha.renderOrder = 22;
  malha.position.set(...LUGAR_ESCOLHIDO);
  return { malha, u, quadros };
}

// Uma curva por pontos [x, y], reta entre eles e parada fora deles.
function curva(pontos, x) {
  if (x <= pontos[0][0]) return pontos[0][1];
  for (let i = 1; i < pontos.length; i += 1) {
    const [x1, y1] = pontos[i];
    if (x <= x1) {
      const [x0, y0] = pontos[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return pontos[pontos.length - 1][1];
}

// O escolhido em 3D (tools/gerar_escolhido.mjs): as malhas com esqueleto e as
// chaves dos dedos, todas num material só, a luz dele; um misturador com a
// gravação (uma animação para os ossos, outra para os dedos), que anda no
// relógio. A origem é o abdômen, como a âncora do atlas, e a
// gravação está em metros: a mesma escala das imagens (METROS_POR_UNIDADE).
// O maior valor da curva da passagem (para ela caber na largura da tela).
const PICO_DA_PASSAGEM = Math.max(...PASSAGEM.map(([, v]) => v));

function criarEscolhido3d(modelo, agarrado = null) {
  if (!modelo?.scene || !modelo.animations?.length) return null;
  const u = { cor: uniform(new THREE.Color()) };
  // A luz dele (LUZ_3D): o fundo aceso, as facetas pela luz de cima e a borda
  // (onde a superfície se vira de lado para a câmera) bem mais forte.
  const virada = normalView.dot(positionViewDirection).abs();
  const borda = float(1).sub(virada).pow(2);
  const faceta = normalView.dot(vec3(...LUZ_FACETAS.toArray())).max(0);
  // Marcado como transparente (segue opaco na imagem) para entrar na ordem dos
  // transparentes: um material opaco é desenhado antes de todos eles. Assim a
  // chuva (ordem 20) não risca por cima dele, e quem tiver ordem menor que 22
  // fica atrás dele, e maior, na frente.
  // No alfa ele grava ALFA_DELE, sem mistura (a cor é a mesma): o que o
  // Devorador come é a imagem em volta, nunca ele (pos/erro.js).
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.NoBlending });
  material.opacityNode = float(ALFA_DELE);
  material.depthNode = viewZToPerspectiveDepth(positionView.z.mul(PERTO_DOS_PREDIOS), cameraNear, cameraFar);
  material.colorNode = u.cor.mul(float(LUZ_3D.base).add(faceta.mul(LUZ_3D.faceta)).add(borda.mul(LUZ_3D.borda)));
  const gravacao = modelo.scene;
  gravacao.traverse((objeto) => {
    if (!objeto.isMesh) return;
    objeto.material = material;
    // A caixa de um corpo com esqueleto é a da pose de descanso: não serve.
    objeto.frustumCulled = false;
    objeto.renderOrder = 22;
  });
  // O grupo leva a escala e o giro na tela; dentro dele, o corpo dá a meia
  // volta em volta do abdômen (a origem da gravação).
  const corpo = new THREE.Group();
  corpo.add(gravacao);
  // A meia volta em volta do "para cima" dele (cabecaNaTela): deitado de costas,
  // de perfil, com a cabeça para o outro lado.
  corpo.rotation.y = Math.PI;
  const grupo = new THREE.Group();
  grupo.add(corpo);
  grupo.scale.setScalar(1 / METROS_POR_UNIDADE);
  const misturador = new THREE.AnimationMixer(gravacao);
  // As duas gravações tocam no mesmo esqueleto, cada uma no seu instante, e se
  // misturam por peso: o laço da queda e, se veio, o clipe dele ao ser
  // agarrado (o mesmo rig, exportado igual: as trilhas acham os ossos pelo
  // nome).
  const doLaco = modelo.animations.map((clipe) => misturador.clipAction(clipe).play());
  const doAgarrar = (agarrado?.animations ?? []).map((clipe) => misturador.clipAction(clipe).play());
  doAgarrar.forEach((acao) => acao.setEffectiveWeight(0));
  const { segundos = 24 } = gravacao.userData.escolhido ?? {};
  const segundosDoAgarrar = agarrado?.scene?.userData.escolhido?.segundos ?? 0;
  const eixoDaTela = new THREE.Vector3(0, 0, 1);
  const eixoDaVolta = new THREE.Vector3();
  const eixoDoArco = new THREE.Vector3();
  const giroNaTela = new THREE.Quaternion();
  const voltaNoAr = new THREE.Quaternion();
  return {
    grupo,
    u,
    // Leva o laço ao instante t (em segundos, sem passar do último quadro) e,
    // por cima dele, com "peso" (0 a 1), o clipe do agarrar ao instante dele.
    irPara(t, noAgarrar = 0, peso = 0) {
      const noLaco = Math.min(Math.max(t, 0), segundos - 0.001);
      const comPeso = doAgarrar.length > 0 ? Math.min(Math.max(peso, 0), 1) : 0;
      for (let i = 0; i < doLaco.length; i += 1) {
        doLaco[i].time = noLaco;
        doLaco[i].setEffectiveWeight(1 - comPeso);
      }
      const instante = Math.min(Math.max(noAgarrar, 0), Math.max(segundosDoAgarrar - 0.001, 0));
      for (let i = 0; i < doAgarrar.length; i += 1) {
        doAgarrar[i].time = instante;
        doAgarrar[i].setEffectiveWeight(comPeso);
      }
      misturador.update(0);
    },
    segundosDoAgarrar,
    // Gira o corpo "angulo" radianos no plano da tela, em volta do abdômen.
    // "arco": a câmera o vê de baixo (positivo) ou de cima, e o corpo, que anda
    // com ela, aparece virado o mesmo tanto para o outro lado, em volta do
    // "para o lado" da câmera: assim ele e a cidade giram juntos, como se a
    // câmera subisse ou descesse em volta dele (ARCO, no roteiro). "volta": o
    // mesmo em volta do "para cima" da câmera (o balanço dele no ar).
    // "inclinacao": o quanto o grupo da frente está inclinado na tela (o giro
    // da rua).
    virar(angulo, volta = 0, inclinacao = 0, arco = 0) {
      giroNaTela.setFromAxisAngle(eixoDaTela, angulo);
      eixoDaVolta.set(Math.sin(inclinacao), Math.cos(inclinacao), 0);
      eixoDoArco.set(Math.cos(inclinacao), -Math.sin(inclinacao), 0);
      voltaNoAr.setFromAxisAngle(eixoDaVolta, -volta);
      grupo.quaternion.setFromAxisAngle(eixoDoArco, -arco).multiply(voltaNoAr).multiply(giroNaTela);
    },
    segundos,
  };
}

// A brasa (P11 e P12 da blocagem): o que sobra da luz dele quando ela corta.
// Um ponto de luz redondo, somado à imagem, sempre de frente para a câmera e
// por cima de tudo.
function criarBrasa() {
  const u = { cor: uniform(new THREE.Color(0, 0, 0)) };
  const doMeio = uv().sub(0.5).length().mul(2); // 0 no meio, 1 na borda
  const material = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  material.fog = false;
  material.colorNode = u.cor;
  material.opacityNode = float(1).sub(doMeio).saturate().pow(3);
  const malha = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  malha.renderOrder = 24;
  return { malha, u };
}

// A cortina do corredor para a cidade (transicoes/chao.js): no original, a
// viagem da cidade começa no começo da cortina (render-app: TL), então a
// cidade já anda enquanto a linha sobe. Aqui o progresso da seção começa no
// fim da cortina; durante ela, a viagem da cidade vem de antes do 0, no mesmo
// passo da seção: CORTINA telas, a 1/TELAS_DA_QUEDA por tela (o percurso de
// uma seção é a altura menos a transição da seguinte, ou menos uma tela se
// ela é a última, como em scripts/scroll.js).
const INDICE_DA_QUEDA = SECOES.findIndex(({ nome }) => nome === 'queda');
const SECAO_QUEDA = SECOES[INDICE_DA_QUEDA];
const CORTINA = SECAO_QUEDA?.transicao ?? 0;
const TELAS_DA_QUEDA = parseFloat(SECAO_QUEDA?.altura ?? '1100') / 100 - (SECOES[INDICE_DA_QUEDA + 1]?.transicao ?? 1);
const antesDaSecao = (entrada) => (entrada === undefined || entrada >= 1 ? 0 : ((1 - entrada) * CORTINA) / TELAS_DA_QUEDA);

export function criarQueda({ recursos = {} } = {}) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color();
  const cidade = criarCidade(recursos.cidade);
  // A névoa por distância do original (de 4,5 a 34 da cena).
  cena.fog = new THREE.Fog(new THREE.Color(), cidade?.nevoa.perto ?? 4.5, cidade?.nevoa.longe ?? 34);
  if (cidade) cena.add(cidade.grupo);

  // O que cai junto com a câmera: a chuva e ele.
  const frente = new THREE.Group();
  frente.scale.setScalar(ESCALA_FIGURAS);
  cena.add(frente);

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
  // Com o Devorador em cena, a chuva não risca por cima dele: no teste de
  // profundidade, a gota mais perto que "gotaMaisPerto" conta como se estivesse
  // ali, atrás dele (que conta como muito perto: queda/devorador.js) e ainda na
  // frente da cidade. E as coladas na câmera, que viram faixas claras na tela
  // toda, somem. Sem ele (0), nada muda.
  const gotaMaisPerto = uniform(0);
  const longeDaGota = varyingProperty('float', 'vLongeDaGota');
  const comEle = step(0.001, gotaMaisPerto);
  chuva.malha.material.vertexNode = Fn(() => {
    const v = positionView.toVar();
    longeDaGota.assign(v.z.negate());
    const naTela = cameraProjectionMatrix.mul(vec4(v, 1));
    const z = v.z.min(gotaMaisPerto.negate());
    const empurrada = cameraProjectionMatrix.mul(vec4(v.xy, z, 1)).z.mul(v.z).div(z);
    return vec4(naTela.xy, mix(naTela.z, empurrada, comEle), naTela.w);
  })();
  chuva.malha.material.opacityNode = chuva.malha.material.opacityNode.mul(mix(float(1), smoothstep(1.4, 2.4, longeDaGota), comEle));
  chuva.malha.frustumCulled = false;
  chuva.malha.renderOrder = 20;
  frente.add(chuva.malha);

  // Ele, num grupo que fica onde ele está: o tamanho dele na tela (a opção
  // "tamanho" do ?debug) cresce em volta dele.
  const figura = new THREE.Group();
  frente.add(figura);

  const dados = recursos['queda-quadros'];
  const brasa = criarBrasa();
  brasa.malha.scale.setScalar(0.001);
  cena.add(brasa.malha);

  // O escolhido acende: é a única luz verde da cena.
  const corEscolhido = new THREE.Color(VERDE_CODIGO);
  const escolhido =
    recursos['queda-escolhido'] && dados?.escolhido ? criarEscolhido(recursos['queda-escolhido'], dados.escolhido) : null;
  if (escolhido) {
    escolhido.malha.position.set(0, 0, 0);
    figura.add(escolhido.malha);
  }
  const escolhido3d = criarEscolhido3d(recursos['queda-escolhido-3d'], recursos['queda-escolhido-agarrado'] ?? null);
  if (escolhido3d) figura.add(escolhido3d.grupo);
  const quadroDele = escolhido?.quadros[POSE_DELE] ?? 0;

  // Quem o persegue (render/queda/devorador.js).
  const devorador = criarDevorador(recursos['queda-devorador'], recursos.cidade);
  if (devorador) cena.add(devorador.grupo);

  const camera = criarCamera();
  const parada = {
    posicoes: [
      [0, 0, 0],
      [0, 0, 0],
    ],
    alvos: [
      [0, 0, -1],
      [0, 0, -1],
    ],
  };
  // O plano aberto de sempre: a lente fixa.
  const trilhoAberto = criarTrilho({
    ...parada,
    fov: [
      [0, FOV_CIDADE],
      [1, FOV_CIDADE],
    ],
  });
  // A câmera do roteiro (render/queda/roteiro.js): olha para de onde ele vem e
  // o acompanha na passagem (ARCO), e a lente fecha com a ameaça (LENTE). Ela
  // continua na origem: só gira e troca de lente; quem anda é o mundo.
  // As curvas neste ponto da rolagem: as do roteiro ou, com a bancada aberta
  // (?bancada, só no desenvolvimento: scripts/bancada.js), as que o Braga está
  // desenhando nela, que chegam em opcoes.bancada.
  // "arco": de onde a câmera o vê (graus; de baixo é positivo); "passagem":
  // quantas vezes maior ele está; "atraso" e "ritmo": as câmeras lentas.
  const curvas = { lente: FOV_CIDADE, arco: 0, passagem: 1, atraso: 0, ritmo: 1 };
  const antesNaBancada = { progresso: null, atraso: 0 };
  function lerCurvas(progresso) {
    const b = opcoes.bancada;
    // A lente reabria no escuro do silêncio, para o portal. Sem o portal ela
    // fica onde estava no corte: as janelas ainda passam no escuro, e a volta
    // de 30° em 0,03 de rolagem aparecia como um salto.
    curvas.lente = b?.lente ?? chaves(LENTE, cidade?.temFim ? progresso : Math.min(progresso, APAGAR.corte[1]));
    curvas.arco = b?.arco ?? chaves(ARCO, progresso);
    if (Number.isFinite(b?.passagem)) {
      curvas.passagem = b.passagem;
    } else {
      // O pico cabe na largura da tela (PASSAGEM_POR_FORMATO): a curva inteira
      // encolhe na mesma proporção.
      const cabe = Math.min(1, Math.max(PASSAGEM_POR_FORMATO * camera.aspect - 1, 0) / (PICO_DA_PASSAGEM - 1));
      curvas.passagem = 1 + (chaves(PASSAGEM, progresso) - 1) * cabe;
    }
    if (b && Number.isFinite(b.atraso)) {
      // Da bancada só chega o atraso deste ponto: o ritmo (a inclinação dele) é
      // medido de um quadro para o outro, enquanto a rolagem anda.
      const andou = antesNaBancada.progresso === null ? 0 : progresso - antesNaBancada.progresso;
      if (Math.abs(andou) > 1e-5) curvas.ritmo = Math.min(Math.max(1 - (b.atraso - antesNaBancada.atraso) / andou, 0), 3);
      curvas.atraso = b.atraso;
      antesNaBancada.progresso = progresso;
      antesNaBancada.atraso = b.atraso;
    } else {
      curvas.atraso = atraso(progresso);
      curvas.ritmo = ritmo(progresso);
      antesNaBancada.progresso = null;
    }
    return curvas;
  }
  // A queda no relógio (os números e o porquê estão em
  // render/queda/roteiro.js, QUEDA_VIVA). É estado que evolui no tempo, com dt
  // limitado: a velocidade da rolagem, a da queda, quanto a cidade já passou e
  // o que a câmera sente. Com reduzir movimento, tudo zera.
  const dtDaQueda = criarRelogio();
  const viva = {
    ligada: false,
    progresso: null, // a rolagem no quadro anterior
    rolagem: 0, // a velocidade da rolagem, amortecida (seções por segundo)
    velocidade: 0, // a da queda (unidades da cena por segundo)
    caiu: 0, // quanto a cidade já passou por ele, além do deslize da rolagem
    forca: 0, // 0 no repouso, 1 na velocidade máxima
    afunda: new Mola(QUEDA_VIVA.mola),
    lente: 0, // quanto a lente abre (graus)
    giro: 0, // o tremor do quadro (radianos)
    olharX: 0,
    olharY: 0,
    ritmoDoCorpo: 0, // o corpo no relógio: quantas vezes o tempo real
    gravacao: 0, // e onde a gravação em laço está (segundos, sem dar a volta)
    dt: 0, // o passo deste quadro (para quem mais anda no relógio)
  };
  // Ele agarrado (roteiro.js, AGARRADO): onde o clipe está (segundos) e o quanto a
  // mistura já andou (0 a 1). "novo": ainda não houve quadro; quem já entra depois do
  // ponto o encontra amolecido, e não vê o ar sumir sem causa.
  const pendura = { instante: 0, entrou: 0, novo: true };
  const entre = (v, a, b) => Math.min(Math.max(v, a), b);
  // Um quadro da queda. Devolve quanto a cidade caiu a mais (para a esteira de
  // cidade.js) ou null, com reduzir movimento. "ritmoDoMundo": a câmera lenta
  // segura a queda junto com o resto.
  function avancarQueda(segundos, progresso, reduzir, ritmoDoMundo, calmo) {
    const dt = dtDaQueda(segundos);
    const q = QUEDA_VIVA;
    viva.dt = dt;
    viva.ligada = !reduzir;
    if (!viva.ligada) {
      viva.progresso = null;
      viva.rolagem = 0;
      viva.velocidade = 0;
      viva.forca = 0;
      viva.afunda.fixar(0);
      viva.lente = 0;
      viva.giro = 0;
      viva.olharX = 0;
      viva.olharY = 0;
      viva.ritmoDoCorpo = 0;
      return null;
    }
    const bruta = viva.progresso === null || dt <= 0 ? 0 : (progresso - viva.progresso) / dt;
    viva.progresso = progresso;
    viva.rolagem = amortecer(viva.rolagem, entre(bruta, -q.rolagemMaxima, q.rolagemMaxima), q.tauRolagem, dt);
    const cruzeiro = q.repouso * chaves(q.entrada, progresso) * ritmoDoMundo;
    const meta = entre(cruzeiro + q.ganho * viva.rolagem, q.minimo, q.maximo);
    // Arranca depressa e freia devagar.
    viva.velocidade = amortecer(viva.velocidade, meta, Math.abs(meta) > Math.abs(viva.velocidade) ? q.acelera : q.freia, dt);
    viva.caiu += viva.velocidade * dt;
    viva.forca = entre((Math.abs(viva.velocidade) - q.repouso) / (q.maximo - q.repouso), 0, 1);
    // O corpo no relógio: anda devagar com a rolagem parada, a rolagem
    // acelera (para cima, anda para trás) e as câmeras lentas o seguram.
    const c = q.corpo;
    const lenta = entre(1 - c.naLenta * (1 - ritmoDoMundo), c.lenta[0], c.lenta[1]);
    // (Parado, o ar vem e vai: "rajada", a fração, em "rajadaPeriodo" segundos.)
    const ar = 1 + c.rajada * ruido1d(segundos / c.rajadaPeriodo, 43);
    const ritmoMeta = entre(c.parado * ar * lenta + c.ganho * viva.rolagem, c.minimo, c.maximo);
    viva.ritmoDoCorpo = amortecer(viva.ritmoDoCorpo, ritmoMeta, Math.abs(ritmoMeta) > Math.abs(viva.ritmoDoCorpo) ? q.acelera : q.freia, dt);
    viva.gravacao += viva.ritmoDoCorpo * dt;
    // O que a câmera sente: ele afunda no quadro e volta com sobra (a mola), a
    // lente abre, e o quadro treme de leve, só quando a queda é rápida.
    viva.afunda.passo(q.afunda * viva.forca, dt);
    viva.lente = q.lente * viva.forca;
    const treme = calmo ? 0 : viva.forca ** 1.5;
    const t = segundos / q.tremorPeriodo;
    viva.giro = THREE.MathUtils.degToRad(q.tremor.giro) * treme * ruidoFractal(t, 31, 2);
    viva.olharX = THREE.MathUtils.degToRad(q.tremor.olhar) * treme * ruidoFractal(t, 37, 2);
    viva.olharY = THREE.MathUtils.degToRad(q.tremor.olhar) * treme * ruidoFractal(t, 41, 2);
    return viva.caiu;
  }

  // Com reduzir movimento, vale o plano aberto (a câmera parada, a lente
  // fixa). Quem sabe disso é atualizar, que roda depois de posicionar: a
  // câmera é posta com o que valia no quadro anterior (cameraNaBlocagem) e, se
  // mudou, atualizar a põe de novo.
  // "naBlocagem": o que do roteiro se mexe (a câmera, as câmeras lentas, o
  // tombo adiantado) está valendo; é falso só com reduzir movimento.
  let naBlocagem = false;
  let cameraNaBlocagem = false;
  function posicionar(cam, progresso) {
    cameraNaBlocagem = naBlocagem;
    let lente = FOV_CIDADE;
    if (!naBlocagem) {
      trilhoAberto(cam, progresso);
    } else {
      const c = lerCurvas(progresso);
      cam.position.set(0, 0, 0);
      cam.rotation.set(THREE.MathUtils.degToRad(c.arco), 0, 0, 'YXZ');
      lente = c.lente;
    }
    // A queda no relógio (o quadro anterior de avancarQueda): a lente abre com
    // a velocidade e o quadro treme de leve. Ele e a chuva andam com a câmera:
    // na tela, quem treme é a cidade.
    if (viva.ligada) {
      lente += viva.lente;
      cam.rotateX(viva.olharX);
      cam.rotateY(viva.olharY);
      cam.rotateZ(viva.giro);
    }
    if (cam.fov !== lente) {
      cam.fov = lente;
      cam.updateProjectionMatrix();
    }
  }

  const corFundo = new THREE.Color();
  const corNevoa = new THREE.Color();
  const corPico = new THREE.Color();
  let tons = null;

  // A luz dele para a fila do pós (os raios, pos/cadeia.js): força e onde ele
  // está na tela, em uv (y para baixo).
  const luzNaTela = { forca: 0, x: 0.5, y: 0.5 };
  const ondeEle = new THREE.Vector3();
  const naTela = new THREE.Vector3();
  const ondePortal = new THREE.Vector3();
  const ondeBrasa = new THREE.Vector3();
  // A brasa no fim, para as pílulas (scenes/pilulas.js), que fazem dela o olho do gigante: o que elas
  // precisam para desenhá-la igual e no mesmo lugar, sem a queda rodar. "onde" dá o lugar dela na tela
  // (de −1 a 1) num instante qualquer: o lugar dele sem o balanço ("base", no grupo da frente), o
  // balanço no relógio, vezes "balanco" (de 0 a 1), e a câmera como estava no último quadro da queda (a
  // projeção é a de agora, que acompanha a janela). Sem a brasa acesa, "acesa" é 0.
  const pontoDaBrasa = new THREE.Vector3();
  const brasaDoFim = {
    acesa: 0,
    cor: new THREE.Color(), // em luz linear, sem a vida
    raio: 0, // o raio dela na tela, na medida de −1 a 1 da vertical
    vento: 0,
    base: new THREE.Vector3(),
    balanco: new THREE.Vector3(),
    frente: new THREE.Matrix4(),
    vista: new THREE.Matrix4(),
    vida: vidaDaBrasa,
    onde(segundos, alvo, balanco = 1) {
      if (this.vento > 0) balancoNaFrente(segundos, this.vento * balanco, pontoDaBrasa);
      else pontoDaBrasa.set(0, 0, 0);
      pontoDaBrasa.add(this.base).applyMatrix4(this.frente).applyMatrix4(this.vista).applyMatrix4(camera.projectionMatrix);
      return alvo.set(pontoDaBrasa.x, pontoDaBrasa.y);
    },
  };
  // O tom novo deste quadro, para a cidade (cidade.js, ajustarTom).
  // (A posição dele vai na vista da câmera: é onde a cidade faz a conta.)
  const ondeNaVista = new THREE.Vector3();
  const tomDaCidade = {
    resto: 1,
    janelas: 1,
    forca: 0,
    raio: TOM.raio,
    alcance: TOM.alcance[0][1],
    posicao: ondeNaVista,
    cor: corEscolhido,
    naTela: luzNaTela,
    aspecto: 16 / 9,
    pintada: 0,
    raioNaTela: TOM.raioNaTela[0][1],
  };

  // O que a fila do pós precisa para os dois tons (pos/cadeia.js,
  // ajustarClarao): a força deste quadro e as duas cores da paleta.
  const clarao = { forca: 0, sombra: new THREE.Color(), pico: new THREE.Color() };
  // Se há silhueta na tela neste quadro: o pós liga o recorte delas
  // (pos/cadeia.js, ajustarRecorte). Nenhuma: o Devorador é opaco e tem corpo.
  const recorte = { ligado: false };
  // O que o Devorador come da imagem (pos/erro.js).
  const buraco = { ligado: false, estado: null };
  const ondeBoca = new THREE.Vector3();
  const fomeDele = {
    boca: new THREE.Vector3(),
    frente: new THREE.Vector3(),
    corpo: devorador?.corpoNaVista() ?? [],
    cor: devorador?.corDosSoltos,
    arranca: 0,
    engole: 0,
    rua: null,
  };
  // Opções de teste (painel ?debug): "preso" segura o clarão no pico, para a
  // captura sair igual em toda rodada.
  // "escolhido" troca a peça dele: '3d' (a gravação) ou 'atlas' (só o atlas,
  // como antes). "tamanho" é quantas
  // vezes maior ele fica na tela: 1 era o tamanho da F1, e
  // ficava pequeno demais (Braga, 2026-12-06); a 3, o brilho e a fita do
  // passo de TV já não apagam os braços, as pernas e o sobretudo.
  // "luz": a luz dele na cidade e os raios, para comparar ligada e desligada,
  // também nos qps.
  // "ajusteTom" troca na hora os números do tom, para acertá-los contra as
  // pranchas sem recarregar: { resto, janelas, forca, raio, alcance, pintada,
  // raioNaTela, raios, ele }, ou null.
  // "bancada": as curvas do roteiro vindas da bancada (lerCurvas), ou null.
  // (As opções que só comparavam com o que veio antes saíram na limpeza do
  // portão da E2, em 2026-12-14: o tom antigo, a blocagem desligada, os
  // efeitos, o corpo deitado até o fim ou girando 270°, a queda sem o relógio
  // e o arranjo "fiel" das figuras. Estão na tag queda-e2 do Git.)
  const opcoes = {
    clarao: 'solto',
    escolhido: '3d',
    tamanho: '3',
    luz: 'ligada',
    ajusteTom: null,
    ajusteDevorador: null,
    bancada: null,
  };
  function ajustar(novas = {}) {
    if ('bancada' in novas) opcoes.bancada = novas.bancada && typeof novas.bancada === 'object' ? { ...novas.bancada } : null;
    if (novas.clarao === 'solto' || novas.clarao === 'preso') opcoes.clarao = novas.clarao;
    if (novas.luz === 'ligada' || novas.luz === 'desligada') opcoes.luz = novas.luz;
    if ('ajusteTom' in novas) opcoes.ajusteTom = novas.ajusteTom && typeof novas.ajusteTom === 'object' ? { ...novas.ajusteTom } : null;
    if ('ajusteDevorador' in novas) opcoes.ajusteDevorador = novas.ajusteDevorador && typeof novas.ajusteDevorador === 'object' ? { ...novas.ajusteDevorador } : null;
    if (novas.escolhido === '3d' || novas.escolhido === 'atlas') opcoes.escolhido = novas.escolhido;
    if (Number(novas.tamanho) > 0) opcoes.tamanho = String(novas.tamanho);
    // Só para medir (__medicao): a cidade sem as malhas leves, ou sem a ordem.
    if (novas.cidade) cidade?.testar({ leve: novas.cidade !== 'cheia' && novas.cidade !== 'antes', ordenada: novas.cidade !== 'antes' });
  }
  // Para o painel ?debug: quantos golpes caíram no último segundo, o máximo
  // que esse número já alcançou e a força do clarão marcado agora.
  // (e "queda": a velocidade da queda no relógio, em unidades por segundo.)
  // (e "corpo": o ritmo do corpo no relógio, em vezes o tempo real.)
  const medidas = { golpes: 0, maximo: 0, forca: 0, queda: 0, corpo: 0 };

  // O relógio dos clarões anda com o dt limitado: não salta quando a aba volta
  // de escondida nem anda para trás numa captura com instante fixo.
  const dtDe = criarRelogio();
  const linha = {
    agora: 0, // o relógio dos clarões, em segundos
    segundos: null, // o relógio de fora no quadro anterior
    progresso: null, // o progresso do quadro anterior
    fila: new Int8Array(CLAROES.length), // os clarões marcados que esperam a vez, na ordem
    naFila: 0,
    tocando: -1, // o clarão marcado que toca agora (-1 = nenhum)
    inicio: 0, // quando ele começou
    preso: false, // o clarão está preso no pico (?debug)
    ultimo: -Infinity, // quando começou o último relâmpago, marcado ou de fundo
    ciclo: -1, // o ciclo do relâmpago de fundo que já foi decidido
    fundo: false, // se o relâmpago de fundo desse ciclo toca
    golpes: new Float64Array(8).fill(-Infinity), // quando cai cada um dos últimos golpes
    proximo: 0,
  };
  // O resultado de cada quadro: a força do clarão marcado e a do relâmpago de
  // fundo (0 a 1) e qual clarão marcado está na tela.
  const toque = { forca: 0, fundo: 0, clarao: 0 };

  // Anota os golpes de um relâmpago que começa em "inicio".
  function marcarGolpes(inicio, quantos = GOLPES.length) {
    for (let k = 0; k < quantos; k += 1) {
      linha.golpes[linha.proximo] = inicio + GOLPES[k][0];
      linha.proximo = (linha.proximo + 1) % linha.golpes.length;
    }
  }

  function esquecerClaroes() {
    linha.naFila = 0;
    linha.tocando = -1;
    linha.preso = false;
    linha.fundo = false;
  }

  // Esquece também a rolagem e os golpes de antes: é como abrir a cena de novo.
  function recomecar() {
    esquecerClaroes();
    linha.progresso = null;
    linha.ultimo = -Infinity;
    linha.ciclo = -1;
    linha.golpes.fill(-Infinity);
  }

  // O clarão marcado mais perto de onde a rolagem está.
  function maisPerto(progresso) {
    let perto = -1;
    for (let k = 0; k < CLAROES.length; k += 1) {
      if (perto < 0 || Math.abs(CLAROES[k].ponto - progresso) < Math.abs(CLAROES[perto].ponto - progresso)) perto = k;
    }
    return Math.max(perto, 0);
  }

  // Um quadro dos clarões: dispara, põe na fila, dá a vez e calcula as forças
  // (em "toque"). "segundos" é o relógio de fora, que rege o relâmpago de fundo.
  // "silencio": as pílulas já contam a história delas sobre a brasa, e nenhum relâmpago de fundo começa.
  function tocarClaroes(segundos, progresso, reduzir, silencio) {
    linha.agora += dtDe(segundos);
    const { agora } = linha;
    // A cena ficou sem ser desenhada, ou o relógio de fora voltou (uma captura
    // com instante fixo): o que tocava ou esperava a vez fica para trás, e
    // nada dispara pela rolagem de antes.
    const parou = linha.segundos !== null && (segundos < linha.segundos || segundos - linha.segundos > PAUSA);
    linha.segundos = segundos;
    if (parou) recomecar();
    const antes = linha.progresso;
    linha.progresso = progresso;
    toque.forca = 0;
    toque.fundo = 0;

    // Com reduzir movimento, nenhum clarão: nem os que esperavam a vez.
    if (reduzir) {
      esquecerClaroes();
      medidas.golpes = 0;
      return;
    }

    const prender = opcoes.clarao === 'preso' && CLAROES.length > 0;
    if (!prender) linha.preso = false;

    // O disparo: a rolagem cruzou o ponto, num sentido ou no outro. Se cruzou
    // mais de um, vale o último: o mais perto de onde ela está.
    if (antes !== null && !prender) {
      let cruzado = -1;
      for (let k = 0; k < CLAROES.length; k += 1) {
        const { ponto } = CLAROES[k];
        if (!((antes < ponto && progresso >= ponto) || (antes > ponto && progresso <= ponto))) continue;
        if (cruzado < 0 || Math.abs(ponto - progresso) < Math.abs(CLAROES[cruzado].ponto - progresso)) cruzado = k;
      }
      // Entra na fila, a não ser que já esteja nela.
      let jaEspera = false;
      for (let k = 0; k < linha.naFila; k += 1) jaEspera ||= linha.fila[k] === cruzado;
      if (cruzado >= 0 && !jaEspera) {
        linha.fila[linha.naFila] = cruzado;
        linha.naFila += 1;
      }
    }

    // A vez: um relâmpago só começa a ESPERA do começo do anterior.
    if (linha.tocando >= 0 && agora - linha.inicio >= DURACAO) linha.tocando = -1;
    const livre = linha.tocando < 0 && agora >= linha.ultimo + ESPERA;
    // Quem esperou demais e ficou longe do seu ponto não toca: cada clarão
    // conta o que acontece ali.
    while (linha.naFila > 0 && Math.abs(CLAROES[linha.fila[0]].ponto - progresso) > LONGE_DO_PONTO) {
      linha.naFila -= 1;
      for (let k = 0; k < linha.naFila; k += 1) linha.fila[k] = linha.fila[k + 1];
    }
    if (prender) {
      // Preso no pico: conta como um golpe só, quando acende.
      linha.naFila = 0;
      if (!linha.preso && livre) {
        linha.preso = true;
        linha.ultimo = agora;
        marcarGolpes(agora, 1);
      }
    } else if (livre && linha.naFila > 0) {
      linha.tocando = linha.fila[0];
      linha.naFila -= 1;
      for (let k = 0; k < linha.naFila; k += 1) linha.fila[k] = linha.fila[k + 1];
      linha.inicio = agora;
      linha.ultimo = agora;
      marcarGolpes(agora);
    }

    // O relâmpago de fundo deste ciclo, como sempre foi; a decisão de tocar é
    // tomada uma vez, quando ele começa: só se nenhum marcado toca nem espera
    // a vez, e se o limite deixa.
    const ciclo = Math.floor(segundos / CICLO_RELAMPAGO);
    const acaso = Math.abs((Math.sin(ciclo * 12.9898) * 43758.5453) % 1);
    const inicioFundo = ciclo * CICLO_RELAMPAGO + 1 + acaso * (CICLO_RELAMPAGO - 2.5);
    if (acaso >= 0.33 && segundos >= inicioFundo) {
      if (linha.ciclo !== ciclo) {
        linha.ciclo = ciclo;
        // Quando ele começou, no relógio dos clarões.
        const comecou = agora - (segundos - inicioFundo);
        linha.fundo =
          !silencio &&
          !linha.preso &&
          linha.tocando < 0 &&
          linha.naFila === 0 &&
          comecou >= linha.ultimo + ESPERA &&
          segundos - inicioFundo < DURACAO;
        if (linha.fundo) {
          linha.ultimo = comecou;
          marcarGolpes(comecou);
        }
      }
      if (linha.fundo) toque.fundo = doisGolpes(segundos - inicioFundo, SEGUNDO_GOLPE_DE_FUNDO);
    }

    // A força do marcado.
    if (linha.preso) {
      toque.forca = 1;
      toque.clarao = maisPerto(progresso);
    } else if (linha.tocando >= 0) {
      const d = agora - linha.inicio;
      toque.forca = suave(trecho(doisGolpes(d, 1), 0, PLATO));
      toque.clarao = linha.tocando;
    }

    // O contador: os golpes que caíram no último segundo.
    let golpes = 0;
    for (let k = 0; k < linha.golpes.length; k += 1) {
      if (linha.golpes[k] <= agora && linha.golpes[k] > agora - 1) golpes += 1;
    }
    medidas.golpes = golpes;
    if (golpes > medidas.maximo) medidas.maximo = golpes;
  }

  // No primeiro quadro a brasa é desenhada, minúscula: o shader dela fica pronto
  // antes da hora.
  let aquecido = false;

  function atualizar(segundos, progresso, estado, transicao = {}) {
    const reduzir = estado.reduzirMovimento;
    const { calmo = false } = estado; // vive, mas sem clarões, tremores nem luz que pisca (um celular que pede menos movimento)
    const viagem = progresso - antesDaSecao(transicao.entrada);
    // Com reduzir movimento fica a história do roteiro (o apagar e a brasa),
    // sem o que se mexe: a câmera que acompanha (em posicionar, a
    // partir do quadro seguinte), a câmera lenta, que atrasa o mundo sem
    // prender a rolagem, e os pulsos da luz.
    naBlocagem = !reduzir;
    if (cameraNaBlocagem !== naBlocagem) posicionar(camera, progresso);
    const atrasoDoMundo = naBlocagem ? curvas.atraso : 0;
    // A queda no relógio: a cidade passa por ele mesmo com a rolagem parada.
    const caiu = avancarQueda(segundos, progresso, reduzir, naBlocagem ? curvas.ritmo : 1, calmo);
    const quedaViva = viva.ligada ? QUEDA_VIVA : null;
    // Engolida a imagem, a cidade e a chuva não aparecem: não se desenham.
    const comeuTudo = Boolean(devorador) && progresso >= ENGOLIU;
    cidade?.mostrarPredios(!comeuTudo);
    medidas.queda = viva.velocidade;
    medidas.corpo = viva.ritmoDoCorpo;
    const {
      noite = 0,
      giro = 0,
      giroCamera = giro,
      caminho = progresso,
      torcida = 0,
    } = cidade ? cidade.atualizar(viagem, segundos, camera, reduzir, FUNDO_FIGURAS, atrasoDoMundo, caiu, calmo) : {};
    // O tempo do mundo para ele: a descida, o tombo, o giro e a gravação
    // desaceleram juntos.
    const noTempo = progresso - atrasoDoMundo;
    const caminhoNoTempo = naBlocagem ? caminho - (opcoes.bancada ? curvas.atraso : atraso(caminho)) : caminho;
    // O tombo adiantado (roteiro.js, TOMBO_ADIANTADO): com a câmera que
    // acompanha a passagem, o tombo acaba acima da tela, e ele já entra caindo
    // de costas. A gravação anda junto com o mundo (desde a da E3, que já
    // começa com ele caindo). A descida dele na tela não muda.
    const tomboNoTempo = caminhoNoTempo + (naBlocagem ? TOMBO_ADIANTADO : 0);

    // As figuras acompanham a câmera; o giro delas vem da cidade (o da câmera
    // menos o que a rua torce onde elas estão).
    frente.position.copy(camera.position);
    frente.quaternion.copy(camera.quaternion);
    frente.rotateZ(giro);
    const lx = LUGAR_ESCOLHIDO[0];
    const lz = LUGAR_ESCOLHIDO[2];

    tocarClaroes(segundos, progresso, reduzir || calmo, transicao.silencio);
    // O "raio" (CLAROES, no roteiro) não é dois tons: é um relâmpago como os de
    // fundo, só que no lugar marcado.
    if (toque.forca > 0 && CLAROES[toque.clarao].tipo === 'raio') {
      toque.fundo = Math.max(toque.fundo, toque.forca);
      toque.forca = 0;
    }
    clarao.forca = toque.forca;
    medidas.forca = toque.forca;

    // O escolhido cai reto de fora da borda, freando devagar até parar. A luz
    // dele acende enquanto ele entra e estoura no fim de LUZ_ACENDE.
    // (alturaDele: a descida e, no fim, o meio da tela.)
    const ly = LUGAR_ESCOLHIDO[1] + alturaDele(noTempo);
    const acendeu = 1 - (1 - trecho(progresso, LUZ_ACENDE[0], LUZ_ACENDE[1])) ** 2;
    const estouro = Math.sin(Math.PI * trecho(progresso, LUZ_ACENDE[1] - 0.03, LUZ_ACENDE[1] + 0.07));
    figura.position.set(lx, ly, lz);
    // Na queda no relógio ele nunca fica parado: balança no ar (mais com o
    // vento da velocidade) e afunda no quadro quando a queda acelera. Ruído
    // suave, nunca uma senoide só. (Os membros e o sobretudo andam com a
    // gravação, no relógio.)
    let balancoGiro = 0;
    let balancoVolta = 0;
    let balancoArco = 0;
    brasaDoFim.balanco.set(0, 0, 0);
    brasaDoFim.vento = 0;
    if (quedaViva) {
      const b = quedaViva.balanco;
      const vento = 1 + (quedaViva.balancoComVento - 1) * viva.forca;
      balancoNaFrente(segundos, vento, brasaDoFim.balanco);
      brasaDoFim.vento = vento;
      figura.position.x += brasaDoFim.balanco.x;
      figura.position.y += brasaDoFim.balanco.y - viva.afunda.valor;
      const tg = segundos / quedaViva.giroPeriodo;
      balancoGiro = THREE.MathUtils.degToRad(b.giro) * vento * ruidoFractal(tg * 0.79, 17, 2);
      balancoVolta = THREE.MathUtils.degToRad(b.volta) * vento * ruidoFractal(tg * 0.62, 19, 2);
      balancoArco = THREE.MathUtils.degToRad(b.arco) * vento * ruidoFractal(tg * 0.71, 23, 2);
    }
    // Ele agarrado: de AGARRADO.ponto em diante, o clipe dele
    // pendendo entra por cima do laço. Toca uma vez ao cruzar o ponto, no
    // relógio, e se desfaz voltando.
    const temAgarrar = (escolhido3d?.segundosDoAgarrar ?? 0) > 0;
    let noAgarrar = 0;
    let pesoDoAgarrar = 0;
    if (!temAgarrar) {
      pendura.instante = 0;
      pendura.entrou = 0;
    } else if (reduzir) {
      // Sem movimento: a pose assentada, em fusão em volta do ponto.
      pendura.instante = 0;
      pendura.entrou = 0;
      noAgarrar = escolhido3d.segundosDoAgarrar;
      pesoDoAgarrar = AGARRADO.pesa * suave(trecho(progresso, AGARRADO.ponto - AGARRADO.fusaoParado, AGARRADO.ponto + AGARRADO.fusaoParado));
    } else {
      const dentro = progresso >= AGARRADO.ponto;
      if (pendura.novo) {
        pendura.instante = dentro ? escolhido3d.segundosDoAgarrar : 0;
        pendura.entrou = dentro ? 1 : 0;
      }
      // (O aquecimento desenha a cena atrás da tela de carregamento: não conta.)
      if (!estado.aquecendo) pendura.novo = false;
      pendura.instante = dentro
        ? Math.min(pendura.instante + viva.dt * AGARRADO.ritmo, escolhido3d.segundosDoAgarrar)
        : Math.max(pendura.instante - viva.dt * AGARRADO.volta, 0);
      pendura.entrou = entre(pendura.entrou + (dentro ? viva.dt / AGARRADO.entra : -viva.dt / AGARRADO.sai), 0, 1);
      noAgarrar = pendura.instante;
      pesoDoAgarrar = AGARRADO.pesa * maisSuave(pendura.entrou);
    }
    // Ele entra rente à câmera e se afasta (PASSAGEM).
    figura.scale.setScalar((Number(opcoes.tamanho) || 1) * (naBlocagem ? curvas.passagem : 1));

    // A luz dele: onde ele está no mundo (o grupo da frente segue a câmera) e
    // na tela; acende enquanto ele entra e some no clarão branco.
    frente.updateMatrixWorld();
    figura.getWorldPosition(ondeEle);
    // No apagar (P10), a luz dele cai em pulsos e corta.
    const daBancada = naBlocagem ? opcoes.bancada?.sobra : undefined;
    const sobra = Number.isFinite(daBancada) ? daBancada : luzNoApagar(progresso, reduzir || calmo);
    const acesa = opcoes.luz === 'ligada' ? acendeu * (1 - toque.forca) * sobra : 0;
    // O tom: a cidade recebe o escuro e a luz difusa dele (TOM).
    const ajuste = opcoes.ajusteTom;
    // O relâmpago acende a cidade de volta: no clarão marcado, inteira (o fundo
    // tem de estourar, como na imagem aprovada da F2c); no de fundo, um pouco.
    const relampago = Math.max(toque.forca, TOM.relampagoDeFundo * toque.fundo);
    const resto = ajuste?.resto ?? Math.exp(curva(RESTO_NO_LOG, progresso));
    tomDaCidade.resto = resto + (1 - resto) * relampago;
    // As janelas apagam junto com o ambiente, até TOM.janelas.
    tomDaCidade.janelas = ajuste?.janelas ?? TOM.janelas + (1 - TOM.janelas) * tomDaCidade.resto;
    tomDaCidade.forca = (ajuste?.forca ?? curva(TOM.luz, progresso)) * acesa;
    tomDaCidade.raio = ajuste?.raio ?? TOM.raio;
    tomDaCidade.alcance = ajuste?.alcance ?? curva(TOM.alcance, progresso);
    tomDaCidade.pintada = (ajuste?.pintada ?? curva(TOM.pintada, progresso)) * acesa;
    tomDaCidade.raioNaTela = ajuste?.raioNaTela ?? curva(TOM.raioNaTela, progresso);
    tomDaCidade.aspecto = camera.aspect;
    ondeNaVista.copy(ondeEle).applyMatrix4(camera.matrixWorldInverse);
    naTela.copy(ondeEle).project(camera);
    const naFrente = naTela.z < 1;
    luzNaTela.x = (naTela.x + 1) / 2;
    luzNaTela.y = (1 - naTela.y) / 2;
    luzNaTela.forca = naFrente ? acesa * (ajuste?.raios ?? curva(TOM.raios, progresso)) : 0;
    // A luz dele abre na parede por um trecho, e os raios baixam (LUZ_NA_PAREDE).
    const aberta = chaves(LUZ_NA_PAREDE.aberta, progresso);
    if (aberta > 0 && !ajuste) {
      tomDaCidade.raioNaTela += (LUZ_NA_PAREDE.raioNaTela - tomDaCidade.raioNaTela) * aberta;
      tomDaCidade.pintada += (LUZ_NA_PAREDE.pintada * acesa - tomDaCidade.pintada) * aberta;
      luzNaTela.forca += (LUZ_NA_PAREDE.raios * (naFrente ? acesa : 0) - luzNaTela.forca) * aberta;
    }
    if (cidade) cidade.ajustarTom(tomDaCidade);
    // Com o 3D, o atlas não aparece.
    const em3d = escolhido3d && opcoes.escolhido === '3d';
    // Sem luz, ele some (a tela está preta: ninguém vê a saída).
    const aceso = sobra > 0.001;
    if (escolhido3d) {
      escolhido3d.grupo.visible = em3d && aceso;
      // O corpo no relógio: onde o laço da gravação está (avancarQueda), dando
      // a volta nos dois sentidos. Com reduzir movimento, o primeiro quadro.
      const volta = escolhido3d.segundos;
      escolhido3d.irPara(quedaViva ? ((viva.gravacao % volta) + volta) % volta : 0, noAgarrar, pesoDoAgarrar);
      // O tombo dele (cabecaNaTela, sem o giro de 270° de antes). O grupo da
      // frente já gira "giro" com a rua: o dele desconta isso, para a cabeça
      // apontar onde a tela pede. Preso à cidade, ele soma o giro da câmera
      // inteiro, o mesmo da chuva: não se mexe em relação aos prédios e termina
      // em pé na tela. O arco da câmera gira o corpo junto com ela.
      const cabeca = cabecaNaTela(tomboNoTempo, 0);
      escolhido3d.virar(
        THREE.MathUtils.degToRad(cabeca - CABECA_NA_MEIA_VOLTA) - giro + giroCamera + balancoGiro,
        balancoVolta,
        giro,
        (naBlocagem ? THREE.MathUtils.degToRad(curvas.arco) : 0) + balancoArco,
      );
      const brilhoDele = (ajuste?.ele ?? curva(TOM.ele, progresso)) * sobra;
      escolhido3d.u.cor.value.copy(corEscolhido).multiplyScalar(LUZ_3D.forca * (1 + 1.5 * estouro) * brilhoDele);
    }
    if (escolhido) {
      escolhido.malha.visible = !em3d && aceso;
      escolhido.u.quadro.value = quadroDele;
      escolhido.u.cor.value.copy(corEscolhido).multiplyScalar(FORCA_ESCOLHIDO * (1 + 1.5 * estouro));
    }

    // O Devorador: onde o roteiro o põe, em volta dele, na vista da câmera.
    if (devorador) {
      const e = devoradorEm(progresso);
      e.entrada = entradaEm(progresso);
      e.ele = ondeNaVista;
      e.giro = giroCamera;
      e.torcida = torcida;
      e.camera = camera;
      e.segundos = segundos;
      e.dt = viva.dt;
      e.reduzir = reduzir;
      e.vento = viva.forca;
      e.desceu = progresso * 10 + (caiu ?? 0); // quanto a rua já passou por ele
      e.sobra = sobra;
      e.prende = e.fecha;
      // Cada pulso da luz dele é um aperto do bicho: ele se contrai, e ela cai.
      e.raio *= 1 - APERTO_NO_PULSO * e.fecha * (1 - sobra);
      e.cor = corEscolhido;
      Object.assign(e, NO_DEVORADOR, opcoes.ajusteDevorador);
      // A luz que ele dá ao bicho cai com a do corpo dele (TOM.ele), até apagar.
      const daLuz = acesa * curva(TOM.ele, progresso);
      e.forca = e.luz * daLuz;
      e.vaza *= e.fecha * daLuz;
      // No corte da luz some tudo junto: as janelas e o pouco de ambiente.
      e.janelas *= sobra;
      if (e.entrada) e.ambiente = opcoes.ajusteDevorador?.ambiente ?? e.entrada.ambiente;
      e.ambiente *= sobra;
      devorador.atualizar(e);
      // A rua abre para ela passar, e os prédios em volta da boca voam para dentro.
      if (e.existe > 0) {
        devorador.adianteDaBoca(-GOELA.fundo, fomeDele.boca);
        devorador.adianteDaBoca(GOELA.frente, fomeDele.frente);
        devorador.corpoNaVista(fomeDele.corpo);
        fomeDele.ele = ondeNaVista;
        fomeDele.arranca = e.arranca;
        fomeDele.engole = e.engole;
        fomeDele.rua = null;
        if (e.entrada) {
          fomeDele.rua = e.entrada.rua;
          fomeDele.rua.naMedida = e.entrada.naMedida;
          fomeDele.rua.segundos = segundos;
          fomeDele.rua.raspa *= reduzir || calmo ? 0 : 0.45 + 0.55 * viva.forca;
        }
        cidade?.morder(camera, fomeDele);
      } else cidade?.morder(camera);
      // O que ela come da imagem (pos/erro.js), na direção da boca dela.
      // O puxão cresce com a proximidade: de longe ela mal mexe na cidade.
      const b = erroEm(progresso);
      const proximidade = Math.min(DISTANCIA_DA_CHEGADA / Math.max(-devorador.ondeEstaABoca(ondeBoca).z, 1), 1);
      ondeBoca.applyMatrix4(camera.projectionMatrix);
      b.bocaX = (ondeBoca.x + 1) / 2;
      b.bocaY = (1 - ondeBoca.y) / 2;
      b.puxa *= proximidade * (1 + CEDE_COM_O_FOLEGO * devorador.respiro());
      b.alcance *= proximidade;
      buraco.ligado = b.ligado;
      buraco.estado = b;
      chuva.malha.visible = !comeuTudo;
      gotaMaisPerto.value = e.existe > 0 ? GOTA_ATRAS_DELE[0] + (GOTA_ATRAS_DELE[1] - GOTA_ATRAS_DELE[0]) * suave(trecho(proximidade, 0.5, 0.95)) : 0;
    }

    cidade?.escolherPredios(camera);

    // A brasa: acende onde ele está quando a luz corta. Com o portal, cai para
    // longe até onde ele vai abrir e some dentro dele; sem, fica até o fim.
    const comPortal = cidade?.temFim ?? false;
    const b = brasaEm(progresso, comPortal);
    brasa.malha.visible = b.forca > 0 || !aquecido;
    if (b.forca > 0) {
      let bx = naTela.x;
      let by = naTela.y;
      if (cidade && comPortal) {
        cidade.ondeAbreOPortal(ondePortal).project(camera);
        if (ondePortal.z < 1) {
          const { borda } = BRASA_NA_CENA;
          bx += (Math.min(Math.max(ondePortal.x, -borda), borda) - bx) * b.viagem;
          by += (Math.min(Math.max(ondePortal.y, -borda), borda) - by) * b.viagem;
        }
      }
      ondeBrasa.set(bx, by, 0.5).unproject(camera).sub(camera.position).setLength(BRASA_NA_CENA.distancia).add(camera.position);
      brasa.malha.position.copy(ondeBrasa);
      brasa.malha.quaternion.copy(camera.quaternion);
      // O diâmetro na tela (fração da altura) vira tamanho na cena.
      brasa.malha.scale.setScalar(2 * BRASA_NA_CENA.distancia * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * b.tamanho);
      const vida = vidaDaBrasa(segundos, reduzir);
      brasa.u.cor.value.copy(corEscolhido).multiplyScalar(BRASA.forca * b.forca * vida);
      // Para as pílulas: o lugar dele sem o balanço, a câmera e o tamanho da brasa na tela.
      brasaDoFim.acesa = comPortal ? 0 : b.forca;
      brasaDoFim.cor.copy(corEscolhido).multiplyScalar(BRASA.forca * b.forca);
      brasaDoFim.base.copy(figura.position).sub(brasaDoFim.balanco);
      brasaDoFim.frente.copy(frente.matrixWorld);
      brasaDoFim.vista.copy(camera.matrixWorldInverse);
      ondeBrasa.applyMatrix4(camera.matrixWorldInverse);
      brasaDoFim.raio = (camera.projectionMatrix.elements[5] * brasa.malha.scale.x) / 2 / -ondeBrasa.z;
    } else {
      brasaDoFim.acesa = 0;
    }
    aquecido = true;

    chuva.centro.set(lx, LUGAR_ESCOLHIDO[1], lz + 11);
    // A chuva gira com a câmera inteira, não com a rua onde ele está: o grupo
    // da frente gira "giro" (o da câmera menos a torção da rua), e a chuva
    // soma de volta a torção. Com os 90° da câmera, ela termina caindo da
    // esquerda para a direita (Braga, 2026-12-08; giroDaCamera).
    chuva.malha.rotation.z = giroCamera - giro;
    // Na queda no relógio a chuva anda em relação a ele: quase parada no ar
    // com a queda em repouso, subindo e esticando quando ele cai mais depressa.
    // (Com reduzir movimento, chuva.atualizar a deixa parada.)
    let ritmoDaChuva = 1;
    let risco = 1;
    if (quedaViva) {
      ritmoDaChuva = Math.max(1 - viva.velocidade / quedaViva.chuvaPara, -6);
      risco = Math.min(1 + quedaViva.risco * Math.max(Math.abs(ritmoDaChuva) - 1, 0), quedaViva.riscoMaximo);
    }
    chuva.atualizar(segundos, reduzir, ritmoDaChuva);
    chuva.estica.value = risco;

    // O céu e a névoa do original, indo para a noite, e a luz dos relâmpagos:
    // fraca no de fundo; no clarão marcado, o fundo estoura.
    const luz = Math.max(toque.fundo, toque.forca);
    const estoura = Math.max(FUNDO_NO_RELAMPAGO * toque.fundo, FUNDO_NO_CLARAO * toque.forca);
    if (tons) {
      corFundo.copy(tons.ceuDia).lerp(tons.ceuNoite, noite);
      corNevoa.copy(tons.nevoaDia).lerp(tons.nevoaNoite, noite);
    }
    // No apagar, o céu e a névoa escurecem junto com a luz dele: sem isto, com
    // a cidade já preta, o vão da rua ao fundo ficava como uma mancha pálida ao
    // lado da brasa.
    const ceu = CEU_NO_ESCURO + (1 - CEU_NO_ESCURO) * sobra;
    cena.background.copy(corFundo).multiplyScalar(comeuTudo ? 0 : ceu).lerp(corPico, estoura);
    cena.fog.color.copy(corNevoa).multiplyScalar(ceu).lerp(corPico, estoura);
    // A chuva escurece junto com a cidade, sem sumir.
    const restoDaChuva = TOM.chuva + (1 - TOM.chuva) * tomDaCidade.resto ** 0.25;
    chuva.forca.value = 0.32 * (1 + 1.5 * luz) * restoDaChuva;
  }

  function pintar(paleta) {
    const { cores } = paleta;
    corPico.set(cores.pico);
    if (cidade) tons = cidade.pintar(paleta);
    chuva.cor.set(cores.recorte);
    clarao.sombra.set(cores.sombra);
    clarao.pico.set(cores.pico);
  }

  function saiuDaTela() {
    cidade?.esquecer();
    viva.progresso = null; // (um salto não é rolagem)
  }

  return { cena, camera, posicionar, atualizar, pintar, ajustar, saiuDaTela, opcoes, medidas, clarao, luz: luzNaTela, recorte, buraco, brasaDoFim };
}
