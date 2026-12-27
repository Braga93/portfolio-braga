// Hero (B2): o retrato do Braga em blocos sobre a grade, portado do protótipo
// testes/retrato para a placa de vídeo. O que entra aqui:
// - o retrato em blocos com relevo (pinos), pixelado num quadriculado alinhado
//   à cabeça, tocando o vídeo da cabeça em loop (vai e volta);
// - a grade sobre a tela inteira, que se subdivide perto da silhueta e nos
//   detalhes do rosto (a aura; o mapa vem de retrato/analise.js);
// - a faixa de interferência, que atravessa a tela rasgando as linhas, some e
//   volta no sentido contrário: passou para o filtro de TV (pos/cadeia.js),
//   sobre a tela toda; daqui sai só quando ela pode começar (depois da
//   introdução).
// - a introdução, quando o preloader some, como no código do original (lido com
//   a permissão do autor; tempos em INTRO): a grade já está inteira (no
//   original ela começa ainda no LOADING); um limiar de profundidade desce de 1
//   (mais perto) a 0,2 em 3 s, e cada bloco aparece quando a profundidade dele
//   passa do limiar, com um brilho na borda: o rosto primeiro, depois a beirada
//   da cabeça, o pescoço e os ombros (o longe, abaixo de 0,35, aparece junto).
//   A profundidade vem do gerador (tools/gerar_retrato.py). A grade vai da cor
//   da introdução à normal e a imagem treme, como uma TV pegando (o tremor é
//   nosso, da gravação). A cabeça já está girando quando o portão abre; o
//   mouse vale da metade em diante.
// - o mouse desintegrando o retrato (B4): o cursor abre um buraco que mostra a
//   grade (retrato/buraco.js) e move os blocos, que são pinos 3D: inclinam,
//   ficam furta-cor e brilham quando se movem, abrem um buraco que mostra a
//   grade e voltam ao lugar. Numa chicotada, o mouse deixa riscos horizontais
//   na altura dele.
// O tom vem do roteiro de cor (data/cores.js, "Código fonte").
//
// São duas camadas, nas coordenadas da tela (a câmera do trilho existe só para
// o gerenciador): um quadro que cobre a área da câmera inteira (com a margem
// da lente) com o fundo, a grade com a aura, o brilho da introdução e o escuro
// das frestas atrás dos blocos; e por cima os blocos do retrato, um pino 3D
// por bloco, desenhados todos de uma vez (com o brilho somado também neles). As contas de cor são feitas em sRGB,
// como no protótipo (canvas), e convertidas no fim.

import * as THREE from 'three/webgpu';
import {
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
  float,
  floor,
  fract,
  mod,
  abs,
  min,
  max,
  mix,
  step,
  clamp,
  length,
  hash,
  exp2,
  fwidth,
  sin,
  cos,
  pow,
  dot,
  cross,
  normalize,
  reflect,
  smoothstep,
  varying,
  instanceIndex,
  positionGeometry,
  normalGeometry,
  sRGBTransferEOTF,
} from 'three/tsl';
import { criarCamera, criarTrilho } from './trilho.js';
import { sortearEm } from '../animacao/ruido.js';
import { analisarRetrato, PARAMETROS } from '../retrato/analise.js';
import { criarBuraco, agitacaoDoRastro, soltoDoBloco } from '../retrato/buraco.js';
import { MARGEM, buscarNaTela } from '../pos/lente.js';
import { APARELHO } from '../aparelho.js';
import { SAIDA_HERO } from '../../data/secoes.js';

const RELEVO = 0.85; // força do relevo de cada bloco, de 0 a 1
// Fresta entre blocos, em fração do bloco. Como na referência, a junta de
// baixo marca e a dos lados quase some (material/medicao/pinos-zoom6.png).
const FRESTA_X = 0.04;
const FRESTA_Y = 0.16;
// O relevo escurece de cima para baixo; o quanto ele também escurece da
// esquerda para a direita (0 = só de cima para baixo).
const RELEVO_LADO = 0.25;
// Tom do retrato na tela: escuro como na referência (o rosto na sombra, só as
// partes claras acendem; o cabelo escuro ainda mostra os pinos). Sai da luz
// do quadro, sem o contraste da análise (que estoura a pele em branco chapado):
// a luz vai de PRETO a BRANCO (0 a 1) e vira PISO + (TETO - PISO) × luz^GAMA.
// Medido no rosto parado da referência, de 0 a 255: mediana ~24, 75% ~70,
// 90% ~110, 98% ~135 (material/medicao/cmp-2a-repouso.jpg).
const TOM_PRETO = 0.05;
const TOM_BRANCO = 0.75;
const TOM_PISO = 0.05;
const TOM_TETO = 0.63;
const TOM_GAMA = 2.1;
const ESPESSURA_GRADE = 1.3; // em pixels da tela
const COR_GRADE = '#e8eef2';
const ALFA_GRADE = 0.82;

// Introdução, em segundos desde que o preloader some, como no código do
// original (scene: sm, po, Ad, Ed; Ve.cutoff).
const INTRO = {
  revelar: 3, // o limiar de profundidade desce (entrada e saída quárticas)...
  limiar: [1, 0.2], // ...de 1 a 0,2
  faixa: 0.03, // meia largura da borda em volta do limiar
  corte: 0.35, // a profundidade de cada bloco conta no mínimo isto (o longe aparece junto)
  brilho: [0.94, 0.06], // o brilho da borda vale com o limiar entre estes (0,06 de rampa)
  corGrade: [0.65, 0.43], // a grade vai da cor da introdução à normal
  tremor: 0.7, // a imagem treme do limiar 0,7 até o escuro aparecer (nosso)
  mouse: 0.5, // fração da revelação em que o mouse passa a valer
};
const quartica = (x) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2);
const degrau = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
// O limiar de profundidade no instante s da introdução.
const limiarEm = (s) => INTRO.limiar[0] + (INTRO.limiar[1] - INTRO.limiar[0]) * quartica(Math.min(Math.max(s / INTRO.revelar, 0), 1));
// O vídeo da cabeça começa antes do portão, como no original (quando os
// shaders ficam prontos, ainda no LOADING): a virada do vídeo de volta pelo
// primeiro quadro cai 6,85 s depois do portão na gravação
// (gravacao-site-original.mp4), com o clipe de 7,1 s.
const VIDEO_ANTES = 0.2;
// O vídeo só anda com o hero em vista, como no original (scene: o relógio do
// vídeo avança só com controller.isInView, que é a abertura do painel do hero
// maior que zero). A abertura cai a zero nas primeiras SAIDA_HERO.fechar telas
// de rolagem; dali em diante a cabeça fica parada no quadro em que estava, e
// volta a andar dali quando o hero reabre. PASSO_VIDEO_MAX: o maior passo do
// relógio do vídeo num quadro (a cena volta a ser desenhada depois de um tempo
// sem aparecer).
const PASSO_VIDEO_MAX = 0.1;
const FORCA_BRILHO = 1.2; // chega perto do branco; só os pontos mais claros vazam em bloom

// Pinos (os blocos 3D) e o que o movimento faz com eles.
// O pino mexido vira um traço, como na referência (~1 a 1,2 bloco de comprido
// e 0,4 a 0,5 de largo, material/medicao/2b-pinos-orig.png): ele afina (a
// seção vai a ENCOLHER do bloco) e, inclinado, mostra o comprimento. Parado,
// só a frente aparece.
const PROFUNDIDADE = 1; // do pino, em blocos
const ENCOLHER = 0.45;
const VELOCIDADE_INCLINA = 40; // blocos por segundo para inclinar por inteiro
const DESLOCAMENTO_INCLINA = 6; // blocos fora do lugar para inclinar por inteiro
const INCLINACAO_MAXIMA = 1.2; // radianos
// Cor do pino mexido, a partir da paleta: corpo no recorte escurecido, lado da
// luz furta-cor (o matiz do recorte, variando MATIZ_VARIACAO graus para cada
// lado: no verde do código, do verde-amarelado ao ciano) e a ponta no pico,
// quase branca.
const MATIZ_VARIACAO = 40;
const CORPO = 0.18; // quanto do recorte fica no corpo do pino
const SATURACAO_FURTA_COR = 0.85;
// Pinos voltando ao lugar: quanto do claro e do reflexo sobra (a massa escura
// com faíscas atrás do cursor, na referência).
const VOLTANDO_CLARO = 0.35;
const VOLTANDO_FAISCA = 0.6;
// Blocos soltos no miolo do buraco (retrato/buraco.js): quanto do claro e do
// reflexo sobra, para a borda continuar sendo a parte mais clara.
const SOLTO_CLARO = 0.8;
const SOLTO_FAISCA = 0.75;
// Pino agitado (o mouse passou há pouco), mesmo de volta ao lugar: o quanto
// ele inclina, no máximo (de 0 a 1, como o "quanto" do movimento).
const AGITADO_INCLINA = 0.6;
const RAIO_AGITADO = 11; // blocos do caminho do mouse até onde os pinos ficam agitados
const FAISCA_AGITADO = 0.7; // reflexo dos pinos agitados no lugar
// Linha fina na beirada de dentro do buraco (na referência, um contorno liso
// do branco ao ciano; aqui do pico ao brilho e ao recorte da paleta).
const LINHA_LARGURA = 11; // em pixels da tela, para dentro do buraco
const LINHA_FORCA = 1.1;
const LINHA_ATE = 45; // blocos por segundo do mouse até onde a linha aparece inteira (some no dobro)
// Blocos por segundo do mouse para abrir buraco (cheio no dobro disto),
// medidos na velocidade suavizada (SUAVIZAR_MOUSE segundos): um tremor de
// poucos pixels para todo lado se anula e não abre. O buraco abre em
// ABRIR_BURACO segundos e, parado o mouse, deixa de ser aberto em FECHAR_BURACO.
const VELOCIDADE_ABRIR = 5;
const SUAVIZAR_MOUSE = 0.08;
const TOQUE_QUE_FICA = 0.12; // segundos de dedo na tela até ele valer como mouse
const ABRIR_BURACO = 0.06;
const FECHAR_BURACO = 0.25;
const ASSENTA = 2; // segundos depois do último toque: todo bloco já voltou (AGITACAO e VOLTAR, em retrato/buraco.js)
// Riscos horizontais do mouse.
// Na referência, até ~2,3 alturas de tela por segundo a grade fica limpa; só
// nas chicotadas (bem mais rápido, o cursor borrado) aparece uma faixa de ~45 px
// na altura do cursor, atravessando a tela, com as linhas tremidas e tracinhos
// finos, que dura 0,5 a 0,9 s (material/medicao/2f-chicote-zoom.jpg).
const ALTURA_RISCOS = 0.024; // em alturas de tela, para cima e para baixo do cursor
const FORCA_RISCOS = 0.008; // deslocamento máximo de cada tira, em larguras de tela
const RISCOS_DESDE = 3; // alturas de tela por segundo em que os riscos começam
const RISCOS_CHEIOS = 6; // ...e em que ficam cheios
const DURACAO_RISCOS = 0.3; // segundos (cai com exp(−t / isto): some em ~0,7 s)
const TRACINHOS = 0.07; // quantos tracinhos claros na faixa (0 a 1)

const limitar = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Uma cor em sRGB, [r, g, b] de 0 a 1, sem conversão para linear.
function emSrgb(hex) {
  const c = new THREE.Color(hex).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
  return [c.r, c.g, c.b];
}

export function criarHero({ recursos = {} } = {}) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color('#010703');
  const camera = criarCamera();
  const posicionar = criarTrilho({
    posicoes: [[0, 0, 8], [0, 0, 8]],
    alvos: [[0, 0, 0], [0, 0, 0]],
  });

  const quadros = recursos['retrato-quadros'];
  const dados = recursos['retrato-dados'];
  // Sem os arquivos do retrato, o hero fica só no fundo (o site abre do mesmo jeito).
  if (!quadros || !dados) {
    return { cena, camera, posicionar, atualizar() {}, pintar: ({ cores }) => cena.background.set(cores.sombra) };
  }

  const mapaPerto = dados.profundidade ? (recursos['retrato-profundidade'] ?? null) : null;
  const analise = analisarRetrato(quadros, dados, mapaPerto);
  const { BX, BY, bloco, celulaA, celulaL, margem, larguraMapa, alturaMapa } = analise;

  const atlas = new THREE.Texture(quadros);
  atlas.colorSpace = THREE.NoColorSpace; // as contas de cor são em sRGB, como no protótipo
  atlas.flipY = false;
  atlas.generateMipmaps = false;
  atlas.minFilter = THREE.LinearFilter;
  atlas.magFilter = THREE.LinearFilter;
  atlas.needsUpdate = true;

  const mapa = new THREE.DataTexture(
    new Uint8Array(larguraMapa * alturaMapa),
    larguraMapa,
    alturaMapa,
    THREE.RedFormat,
    THREE.UnsignedByteType,
  );
  mapa.minFilter = THREE.NearestFilter;
  mapa.magFilter = THREE.NearestFilter;
  mapa.needsUpdate = true;

  // Introdução, um valor por bloco, calculado no processador a cada quadro
  // enquanto ela dura: quanto o retrato já apareceu (sem suavizar, como os
  // blocos) e o brilho (suavizado entre blocos, como o borrão do protótipo).
  const criarCamada = (filtro) => {
    const camada = new THREE.DataTexture(new Uint8Array(BX * BY), BX, BY, THREE.RedFormat, THREE.UnsignedByteType);
    camada.minFilter = filtro;
    camada.magFilter = filtro;
    camada.needsUpdate = true;
    return camada;
  };
  const revelado = criarCamada(THREE.NearestFilter);
  const brilho = criarCamada(THREE.LinearFilter);

  const u = {
    aspecto: uniform(16 / 9),
    quadroA: uniform(0),
    quadroB: uniform(0),
    fracao: uniform(0),
    tempo: uniform(0),
    fundo: uniform(new THREE.Color()),
    luz: uniform(new THREE.Color()),
    gradeIntro: uniform(new THREE.Color()),
    corBrilho: uniform(new THREE.Color()),
    estabilizado: uniform(1), // 0 = grade da introdução, 1 = grade normal
    surgir: uniform(1), // a cena saindo do preto
    tremor: uniform(0), // a TV pegando, no fim da introdução
    escurecer: uniform(1),
    riscoY: uniform(-10), // altura do cursor na tela (0 no topo)
    riscoForca: uniform(0),
    linha: uniform(1), // 0 a 1: a linha da beirada (some com o mouse rápido)
    recorte: uniform(new THREE.Color()),
    pico: uniform(new THREE.Color()),
    matiz: uniform(0.4), // do recorte, de 0 a 1
  };
  // As cores ficam em sRGB (r, g, b de 0 a 1), sem conversão.
  const definirCor = (alvo, hex) => alvo.setRGB(...emSrgb(hex), THREE.NoColorSpace);

  // --- coordenadas -----------------------------------------------------------
  // Ponto da área desenhada (com a margem da lente), y para baixo, e o ponto
  // correspondente da tela visível.
  const t = vec2(uv().x, float(1).sub(uv().y));
  const margemLente = uniform(new THREE.Vector2(MARGEM.x, MARGEM.y)); // atualizada a cada quadro
  const tela = t.sub(0.5).mul(margemLente).add(0.5);

  // Desvio horizontal das linhas numa altura y da tela (0 no topo): o tremor
  // do fim da introdução (tiras de 1/80) e os riscos que o mouse deixa numa
  // chicotada (tiras finas perto da altura dele). Sorteados de novo a cada
  // quadro. Vale para o fundo e para os blocos.
  const desvioEm = (y) => {
    const quadroAtual = floor(u.tempo.mul(60));
    const tira = floor(y.mul(80));
    const tremor = step(hash(tira.add(quadroAtual.mul(97))), u.tremor.mul(0.05))
      .mul(hash(tira.mul(3).add(quadroAtual)).sub(0.5))
      .mul(u.aspecto.mul(0.05));
    const tiraRisco = floor(y.mul(420));
    const perto = clamp(float(1).sub(abs(y.sub(u.riscoY)).div(ALTURA_RISCOS)), 0, 1);
    const risco = step(hash(tiraRisco.mul(13).add(quadroAtual.mul(71))), u.riscoForca.mul(perto).mul(0.7))
      .mul(hash(tiraRisco.add(quadroAtual.mul(5))).sub(0.5))
      .mul(u.aspecto.mul(FORCA_RISCOS));
    return tremor.add(risco);
  };
  const desvio = desvioEm(tela.y);

  // Em alturas de tela, e depois em blocos do retrato, a partir do canto dele.
  const s = vec2(tela.x.mul(u.aspecto).add(desvio), tela.y);
  const canto = vec2(
    u.aspecto.mul(0.5).sub(dados.cabeca.centroX * BX * bloco),
    float(PARAMETROS.CENTRO_CABECA_Y - dados.cabeca.centroY * BY * bloco),
  );
  const b = s.sub(canto).div(bloco);

  // --- grade com a aura ---------------------------------------------------------
  const g = b.add(margem);
  const noMapa = step(0, g.x).mul(step(g.x, larguraMapa)).mul(step(0, g.y)).mul(step(g.y, alturaMapa));
  const nivel = floor(texture(mapa, floor(g).add(0.5).div(vec2(larguraMapa, alturaMapa))).r.mul(255).add(0.5)).mul(noMapa);
  const tamanhoCelula = vec2(celulaL, celulaA).div(exp2(nivel));
  const naCelula = mod(b, tamanhoCelula);
  const ateBorda = min(naCelula, tamanhoCelula.sub(naCelula));
  const blocosPorPixel = fwidth(b);
  const distanciaPx = min(ateBorda.x.div(blocosPorPixel.x), ateBorda.y.div(blocosPorPixel.y));
  const linha = clamp(float(ESPESSURA_GRADE * 0.5 + 0.5).sub(distanciaPx), 0, 1);
  // A grade normal é tingida pela luz, como o retrato; na introdução, é verde.
  const corGrade = mix(u.gradeIntro, vec3(...emSrgb(COR_GRADE)).mul(u.luz), u.estabilizado);
  const fundoComGrade = mix(u.fundo, corGrade, linha.mul(ALFA_GRADE));

  // --- retrato ---------------------------------------------------------------------
  const buraco = criarBuraco({ BX, BY });
  // (Do quadro, e não do arquivo: num aparelho leve ele é menor.)
  const tamanhoAtlas = vec2(dados.colunas * dados.ladoX, Math.ceil(dados.total / dados.colunas) * dados.ladoY);
  // O tom e o alfa de um bloco (uvBloco = o centro dele no quadro), misturando
  // os dois quadros vizinhos do vídeo como o protótipo: o seguinte por cima,
  // com a fração. Nível 0 fixo: serve também no vértice.
  const amostrarRetrato = (uvBloco) => {
    const noAtlas = (q) =>
      vec2(mod(q, dados.colunas), floor(q.div(dados.colunas)))
        .add(uvBloco)
        .mul(vec2(dados.ladoX, dados.ladoY))
        .div(tamanhoAtlas);
    const cA = texture(atlas, noAtlas(u.quadroA), 0);
    const cB = texture(atlas, noAtlas(u.quadroB), 0);
    const alfaB = cB.a.mul(u.fracao);
    const alfa = alfaB.add(cA.a.mul(float(1).sub(alfaB)));
    const rgb = cB.rgb.mul(alfaB).add(cA.rgb.mul(cA.a).mul(float(1).sub(alfaB))).div(max(alfa, 1e-4));
    const lum = rgb.dot(vec3(0.2126, 0.7152, 0.0722));
    const claro = clamp(lum.sub(TOM_PRETO).div(TOM_BRANCO - TOM_PRETO), 0, 1);
    const tom = pow(claro, TOM_GAMA).mul(TOM_TETO - TOM_PISO).add(TOM_PISO);
    return { alfa, tom };
  };

  // No fundo: o escuro das frestas atrás dos blocos que estão no lugar. Onde o
  // bloco saiu, a grade aparece (o buraco).
  const ij = floor(b);
  const noRetrato = step(0, b.x).mul(step(b.x, BX)).mul(step(0, b.y)).mul(step(b.y, BY));
  const noQuadro = ij.add(0.5).div(vec2(BX, BY));
  const estadoNoFundo = texture(new THREE.Texture(), noQuadro, 0);
  const retratoNoFundo = amostrarRetrato(noQuadro);
  const ocupado = step(0.5, retratoNoFundo.alfa)
    .mul(noRetrato)
    .mul(texture(revelado, noQuadro, 0).r)
    // Só vira buraco onde o bloco saiu de verdade (inclinado no lugar, ainda cobre).
    .mul(float(1).sub(smoothstep(1.5, 3, length(estadoNoFundo.xy))));
  const fresta = vec3(retratoNoFundo.tom).mul(u.luz).mul(0.19);
  const comFrestas = mix(fundoComGrade, fresta, ocupado);
  // O brilho da introdução e a cena saindo do preto.
  const brilhoAqui = texture(brilho, b.div(vec2(BX, BY))).r.mul(noRetrato);
  // A linha da beirada do buraco: onde a abertura (em blocos) acabou de passar
  // de zero; mais clara na beirada, indo para o recorte para dentro.
  // O mapa é por bloco: quatro amostras em volta arredondam a beirada, e a
  // largura é medida em pixels (fwidth), para a linha ficar fina em toda parte.
  const leiturasAbertura = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [-0.5, 0.5],
    [0.5, 0.5],
  ].map(([ox, oy]) => texture(new THREE.Texture(), b.add(vec2(ox, oy)).div(vec2(BX, BY))));
  const profundidade = leiturasAbertura.reduce((soma, l) => soma.add(l.r), float(0)).mul(0.25);
  const valeAqui = leiturasAbertura.reduce((soma, l) => soma.add(l.g), float(0)).mul(0.25);
  const raioAqui = leiturasAbertura.reduce((soma, l) => soma.add(l.b), float(0)).mul(0.25);
  const pxDentro = profundidade.div(max(fwidth(profundidade), 1e-4));
  const naLinha = pxDentro.div(LINHA_LARGURA);
  const linhaBorda = smoothstep(0.05, 0.25, naLinha)
    .mul(float(1).sub(smoothstep(0.65, 1, naLinha)))
    .mul(smoothstep(0.5, 0.9, valeAqui))
    // Só num buraco de verdade: o rastro fechando (raio pequeno) não tem linha.
    .mul(smoothstep(4, 7, raioAqui))
    .mul(u.linha)
    .mul(noRetrato)
    // Só onde havia retrato (não desenha a beirada sobre a grade em volta).
    .mul(smoothstep(0.3, 0.7, retratoNoFundo.alfa));
  const corLinha = mix(mix(u.pico, u.corBrilho, smoothstep(0.2, 0.55, naLinha)), u.recorte, smoothstep(0.55, 1, naLinha));
  const comLinha = mix(comFrestas, corLinha.mul(LINHA_FORCA), linhaBorda);
  // Tracinhos claros na faixa dos riscos: tiras finas cortadas em pedaços de
  // ~1/60 da tela, sorteados a cada quadro.
  const tiraTracinho = floor(tela.y.mul(420));
  const pedaco = floor(tela.x.mul(60));
  const pertoTracinho = clamp(float(1).sub(abs(tela.y.sub(u.riscoY)).div(ALTURA_RISCOS)), 0, 1);
  const tracinho = step(
    hash(tiraTracinho.mul(17).add(pedaco.mul(131)).add(floor(u.tempo.mul(60)).mul(7))),
    u.riscoForca.mul(pertoTracinho).mul(TRACINHOS),
  );
  const comTracinhos = mix(comLinha, u.pico.mul(0.8), tracinho);
  const corFundo = comTracinhos.add(u.corBrilho.mul(brilhoAqui).mul(FORCA_BRILHO)).mul(u.surgir).mul(u.escurecer);

  const material = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  material.vertexNode = vec4(positionGeometry.xy, 0, 1);
  material.colorNode = sRGBTransferEOTF(corFundo);
  const quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quadro.frustumCulled = false;
  quadro.renderOrder = 0;

  // --- pinos: um bloco 3D por bloco do retrato --------------------------------------
  const indice = instanceIndex.toFloat();
  const pi = mod(indice, BX);
  const pj = floor(indice.div(BX));
  const uvPino = vec2(pi, pj).add(0.5).div(vec2(BX, BY));
  const estadoNoPino = texture(new THREE.Texture(), uvPino, 0);
  const desloc = estadoNoPino.xy;
  const velPino = estadoNoPino.zw;
  const rastroNoPino = texture(new THREE.Texture(), uvPino, 0);
  const agitado = agitacaoDoRastro(rastroNoPino.r).mul(float(1).sub(smoothstep(RAIO_AGITADO * 0.6, RAIO_AGITADO, rastroNoPino.g)));
  const retratoNoPino = amostrarRetrato(uvPino);
  const reveladoNoPino = texture(revelado, uvPino, 0).r;
  const existe = step(0.5, retratoNoPino.alfa).mul(step(0.5, reveladoNoPino));

  // Inclinação: em volta do eixo de lado ao movimento (ou ao deslocamento,
  // com o bloco parado fora do lugar, na borda do buraco), mais quanto mais
  // rápido e quanto mais longe do lugar.
  // Agitado no lugar, inclina para um lado sorteado perto do lado do rastro.
  const rapidez = length(velPino);
  const anguloAgitado = hash(indice.mul(2.71)).mul(6.2832);
  const ladoAgitado = mix(vec2(cos(anguloAgitado), sin(anguloAgitado)), rastroNoPino.ba, 0.5);
  const sentido = velPino.add(desloc.mul(8)).add(ladoAgitado.mul(agitado.mul(2)));
  const direcao = sentido.div(max(length(sentido), 1e-3));
  const eixo = vec3(direcao.y.negate(), direcao.x, 0);
  const quantoMovimento = clamp(rapidez.div(VELOCIDADE_INCLINA).add(length(desloc).div(DESLOCAMENTO_INCLINA)), 0, 1);
  const quanto = max(quantoMovimento, agitado.mul(AGITADO_INCLINA));
  const angulo = quanto.mul(INCLINACAO_MAXIMA);
  const girar = (v) =>
    v
      .mul(cos(angulo))
      .add(cross(eixo, v).mul(sin(angulo)))
      .add(eixo.mul(dot(eixo, v)).mul(float(1).sub(cos(angulo))));
  // O pino na geometria: x para a direita, y para cima; nas contas, y para baixo.
  const afinar = mix(float(1), float(ENCOLHER), smoothstep(0.02, 0.35, quanto));
  const local = vec3(
    positionGeometry.x.mul(1 - FRESTA_X).mul(afinar),
    positionGeometry.y.mul(1 - FRESTA_Y).mul(afinar).negate(),
    positionGeometry.z,
  ).mul(existe);
  const girado = girar(local);
  const centroPino = vec2(pi, pj).add(vec2(0.5 + FRESTA_X / 2, 0.5 + FRESTA_Y / 2)).add(desloc);
  const sPino = canto.add(centroPino.add(girado.xy).mul(bloco));
  const telaPino = vec2(sPino.x.add(desvioEm(canto.y.add(centroPino.y.mul(bloco)))).div(u.aspecto), sPino.y);
  const tPino = telaPino.sub(0.5).div(margemLente).add(0.5);
  // Profundidade: o que está fora do lugar fica por cima do que está parado.
  const zPino = float(0.5).sub(girado.z.mul(0.004)).sub(quanto.mul(0.05));
  const materialPinos = new THREE.MeshBasicNodeMaterial();
  materialPinos.vertexNode = vec4(tPino.x.mul(2).sub(1), float(1).sub(tPino.y.mul(2)), zPino, 1);

  // Cor. Frente parada: o tom com o relevo (luz em cima, sombra embaixo, um
  // pouco mais à direita; cantos arredondados). Mexido: corpo escuro, o lado
  // da luz furta-cor, e a ponta da frente (a que vai para onde foi empurrado)
  // e o reflexo quase brancos.
  const normalGirada = varying(girar(vec3(normalGeometry.x, normalGeometry.y.negate(), normalGeometry.z)));
  const naFrente = varying(step(0.5, normalGeometry.z));
  const naFace = varying(vec2(positionGeometry.x.add(0.5), float(0.5).sub(positionGeometry.y)));
  const tomPino = varying(retratoNoPino.tom);
  const quantoV = varying(quanto);
  const quantoMovimentoV = varying(quantoMovimento);
  const agitadoV = varying(agitado);
  const sorteio = varying(hash(indice.mul(1.37)));
  const aoLongo = varying(positionGeometry.z.div(PROFUNDIDADE).add(0.5)); // 0 atrás, 1 na frente
  const base = vec3(tomPino).mul(u.luz);
  const descida = clamp(naFace.x.mul(RELEVO_LADO).add(naFace.y.mul(1 - RELEVO_LADO)), 0, 1);
  const degrade = mix(
    mix(float(205 / 255), float(140 / 255), descida.div(0.45)),
    mix(float(140 / 255), float(62 / 255), descida.sub(0.45).div(0.55)),
    step(0.45, descida),
  );
  const qc = abs(naFace.sub(0.5)).sub(0.5 - 0.22);
  const foraDoCanto = step(0, length(max(qc, vec2(0))).sub(0.22));
  const relevo = mix(degrade, float(128 / 255), foraDoCanto);
  const sobreposto = mix(
    base.mul(relevo).mul(2),
    float(1).sub(float(1).sub(base).mul(float(1).sub(relevo)).mul(2)),
    step(0.5, base),
  );
  const frente = mix(base, sobreposto, RELEVO);
  const luzDir = normalize(vec3(-0.6, -0.7, 0.8));
  const n = normalize(normalGirada);
  const difusa = clamp(dot(n, luzDir).div(0.8), 0.25, 1.6);
  const parado = mix(base.mul(0.55), frente, naFrente).mul(mix(float(1), difusa, quantoV));
  const matiz = u.matiz.add(sin(n.x.mul(4).add(n.y.mul(3)).add(sorteio.mul(6.283))).mul(MATIZ_VARIACAO / 360));
  const puro = clamp(abs(fract(vec3(matiz).add(vec3(0, 2 / 3, 1 / 3))).mul(6).sub(3)).sub(1), 0, 1);
  const furtaCor = mix(vec3(1), puro, SATURACAO_FURTA_COR);
  const corpo = u.recorte.mul(CORPO);
  // Na referência a borda do buraco (os pinos mais inclinados) acende em toda
  // a volta: o claro vem do quanto o pino inclinou e da ponta da frente; a
  // direção da luz só varia um pouco de um lado para o outro. Os que voltam ao
  // lugar (velocidade contra o deslocamento) ficam escuros, com faíscas.
  const lado = clamp(dot(n, luzDir).mul(0.5).add(0.5), 0, 1);
  const inclinado = smoothstep(0.15, 0.9, quantoMovimentoV);
  // Escuros: os que voltam (velocidade contra o deslocamento) e os agitados já
  // perto do lugar.
  const voltandoV = varying(
    max(
      clamp(dot(velPino, desloc).negate().div(max(length(velPino).mul(length(desloc)), 1e-4)), 0, 1).mul(smoothstep(1, 6, length(velPino))),
      agitado.mul(float(1).sub(smoothstep(1, 4, length(desloc)))).mul(0.5),
    ),
  );
  const soltoV = varying(soltoDoBloco(vec2(pi, pj)));
  const claro = clamp(
    aoLongo
      .mul(0.6)
      .add(lado.mul(0.4))
      .mul(mix(float(0.2), float(1.15), inclinado))
      .mul(mix(float(1), float(VOLTANDO_CLARO), voltandoV))
      .mul(mix(float(1), float(SOLTO_CLARO), soltoV)),
    0,
    1,
  );
  const especular = pow(clamp(dot(reflect(luzDir.negate(), n), vec3(0, 0, 1)), 0, 1), 12).mul(1.2);
  const ponta = mix(furtaCor, u.pico, 0.75);
  const movendo = mix(
    mix(corpo, furtaCor.mul(0.9), smoothstep(0.15, 0.6, claro)),
    ponta,
    clamp(
      especular
        .mul(inclinado)
        .mul(mix(float(1), float(VOLTANDO_FAISCA), voltandoV))
        .mul(mix(float(1), float(SOLTO_FAISCA), soltoV))
        .add(smoothstep(0.6, 0.95, claro)),
      0,
      1,
    ),
  );
  const faisca = u.pico.mul(especular.mul(agitadoV).mul(FAISCA_AGITADO));
  const corPino = mix(parado.add(faisca), movendo, smoothstep(0.05, 0.45, quantoMovimentoV));
  // O brilho da introdução é somado também por cima dos blocos que já
  // apareceram, como no original (o composto soma o brilho sobre tudo): a parte
  // do corpo que está aparecendo fica acesa inteira, e não só nas frestas.
  const brilhoNoPino = varying(texture(brilho, uvPino, 0).r);
  const pinoComBrilho = corPino.add(u.corBrilho.mul(brilhoNoPino).mul(FORCA_BRILHO));
  materialPinos.colorNode = sRGBTransferEOTF(pinoComBrilho.mul(u.surgir).mul(u.escurecer));
  const pinos = new THREE.Mesh(new THREE.BoxGeometry(1, 1, PROFUNDIDADE), materialPinos);
  pinos.count = BX * BY;
  pinos.frustumCulled = false;
  pinos.renderOrder = 1;
  cena.add(quadro, pinos);

  // Num aparelho leve, com os blocos no lugar, a cena se desenha sem nada do que é do toque: dos blocos só a frente (de
  // frente é tudo o que se vê, e são 47 mil vértices em vez de 283 mil), sem inclinar nem brilhar, e o fundo sem o buraco,
  // a linha da beirada e os riscos, que ali valem zero. A imagem é a mesma. A caixa e o resto voltam no quadro do toque.
  let emRepouso = null;
  if (APARELHO.leve) {
    const ocupadoQuieto = step(0.5, retratoNoFundo.alfa).mul(noRetrato).mul(texture(revelado, noQuadro, 0).r);
    const fundoQuieto = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
    fundoQuieto.colorNode = sRGBTransferEOTF(
      mix(fundoComGrade, fresta, ocupadoQuieto).add(u.corBrilho.mul(brilhoAqui).mul(FORCA_BRILHO)).mul(u.surgir).mul(u.escurecer),
    );
    const fundo = new THREE.Mesh(quadro.geometry, fundoQuieto);
    const centro = vec2(pi, pj).add(vec2(0.5 + FRESTA_X / 2, 0.5 + FRESTA_Y / 2));
    const ponta = positionGeometry.xy.mul(vec2(1 - FRESTA_X, -(1 - FRESTA_Y))).mul(existe);
    const sFrente = canto.add(centro.add(ponta).mul(bloco));
    const telaFrente = vec2(sFrente.x.add(desvioEm(canto.y.add(centro.y.mul(bloco)))).div(u.aspecto), sFrente.y);
    const tFrente = telaFrente.sub(0.5).div(margemLente).add(0.5);
    const frenteQuieta = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
    frenteQuieta.vertexNode = vec4(tFrente.x.mul(2).sub(1), float(1).sub(tFrente.y.mul(2)), 0.5, 1);
    // (A frente dos blocos primeiro, e o fundo só onde nenhum tapa: eles cobrem mais da metade dele.)
    fundoQuieto.vertexNode = vec4(material.vertexNode.xy, 1, 1);
    fundoQuieto.depthTest = frenteQuieta.depthTest = frenteQuieta.depthWrite = true;
    frenteQuieta.colorNode = sRGBTransferEOTF(frente.add(u.corBrilho.mul(brilhoNoPino).mul(FORCA_BRILHO)).mul(u.surgir).mul(u.escurecer));
    const frentes = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), frenteQuieta);
    Object.assign(fundo, { frustumCulled: false, renderOrder: 1, visible: false });
    Object.assign(frentes, { count: pinos.count, frustumCulled: false, renderOrder: 0, visible: false });
    cena.add(fundo, frentes);
    emRepouso = { fundo, frentes };
  }
  let mexidoEm = -Infinity; // quando algo abriu os blocos pela última vez, em segundos
  let noLugar = false; // nenhum bloco fora do lugar
  let emVista = true; // o hero de frente, e não como painel do carrossel: é quando a cabeça se move
  let dedoEm = -Infinity; // quando o dedo encostou, em segundos

  // As leituras do estado dos blocos apontam para a textura mais nova.
  const lerEstado = () => {
    estadoNoFundo.value = buraco.estado;
    estadoNoPino.value = buraco.estado;
    rastroNoPino.value = buraco.rastro;
    leiturasAbertura.forEach((leitura) => {
      leitura.value = buraco.abertura;
    });
  };
  lerEstado();

  // --- mouse ----------------------------------------------------------------------
  // A posição do mouse em blocos do retrato. A tela visível é curva (a lente):
  // o ponto do mouse é levado ao mesmo ponto da cena, como a lente faz.
  const mouse = { x: 0, y: 0, vx: 0, vy: 0, ativo: false, telaY: 0, antes: new THREE.Vector2(), agora: new THREE.Vector2() };
  let mouseAnterior = null;
  let segundosAnteriores = null;
  let riscos = 0;
  let linhaVisivel = 1;
  const passoMouse = { a: new THREE.Vector2(), b: new THREE.Vector2(), ativo: 0, rapidez: 0 };
  const velocidadeSuave = new THREE.Vector2(); // blocos por segundo
  let ativoSuave = 0;
  // noPainel: com o hero como painel do carrossel, o ponto da imagem dele em
  // que o cursor cai (scenes/projetos.js, apontarHero); sem ele, o cursor na
  // tela, com o hero na tela inteira.
  function lerMouse(ponteiro, dt, noPainel = null) {
    // y para baixo; o ponto da imagem com margem e, dele, o da tela sem margem.
    const [bx, by] = noPainel ? [noPainel.bx, noPainel.by] : buscarNaTela(ponteiro.x, -ponteiro.y);
    const dentro = noPainel ? true : ponteiro.dentro;
    const telaX = 0.5 + 0.5 * bx * MARGEM.x;
    const telaY = 0.5 + 0.5 * by * MARGEM.y;
    const aspecto = camera.aspect;
    const x = (telaX * aspecto - (aspecto * 0.5 - dados.cabeca.centroX * BX * bloco)) / bloco;
    const y = (telaY - (PARAMETROS.CENTRO_CABECA_Y - dados.cabeca.centroY * BY * bloco)) / bloco;
    if (mouseAnterior && dentro && dt > 0 && (x !== mouseAnterior.x || y !== mouseAnterior.y)) {
      const passo = Math.max(dt, 0.008);
      mouse.vx = mouse.vx * 0.35 + ((x - mouseAnterior.x) / passo) * 0.65;
      mouse.vy = mouse.vy * 0.35 + ((y - mouseAnterior.y) / passo) * 0.65;
    } else {
      // Mouse parado deixa de empurrar.
      mouse.vx *= Math.exp(-8 * dt);
      mouse.vy *= Math.exp(-8 * dt);
    }
    mouse.antes.copy(mouseAnterior ?? { x, y });
    mouse.agora.set(x, y);
    // Um salto grande (o cursor voltando à página) não vira um traço.
    if (mouse.antes.distanceTo(mouse.agora) > 40) mouse.antes.copy(mouse.agora);
    mouse.x = x;
    mouse.y = y;
    mouse.telaY = telaY;
    mouse.ativo = dentro;
    mouseAnterior = { x, y };
  }

  // Com o hero como painel do carrossel, o gerenciador diz a cada quadro onde
  // o cursor cai na imagem dele (ou null, fora do painel). Como no original
  // (scene: o raio do cursor vale enquanto o portal do hero aparece), o mouse
  // desmancha o retrato também no painel.
  let apontadoNoPainel = null;
  function apontarNoPainel(ponto) {
    apontadoNoPainel = ponto ? { bx: ponto.bx, by: ponto.by } : null;
  }

  // --- tempo -------------------------------------------------------------------------
  let principalAtual = -1;
  let inicioIntro = null; // segundos em que a introdução começou
  let introAcabou = false;
  let doPreto = 0; // segundos em que a cena sai do preto (sem o preloader por cima)
  // O relógio do vídeo da cabeça: anda só com o hero em vista (VIDEO_ANTES).
  let relogioVideo = VIDEO_ANTES;
  let segundosVideo = null;

  // Cada bloco aparece quando a profundidade dele (no mínimo INTRO.corte) passa do
  // limiar; o brilho fica na borda, onde ele está aparecendo.
  function prepararIntro(s, q) {
    const { alfa, perto } = analise.blocosDoQuadro(q);
    const rev = revelado.image.data;
    const bri = brilho.image.data;
    const limiar = limiarEm(s);
    const [b0, b1] = INTRO.brilho;
    const comBrilho = degrau(0, b1, limiar) * degrau(1, b0, limiar);
    for (let k = 0; k < rev.length; k += 1) {
      if (alfa[k] === 0) {
        rev[k] = 0;
        bri[k] = 0;
        continue;
      }
      // Como no original: o bloco aparece pela profundidade com o corte (o
      // longe aparece junto); o brilho usa a profundidade crua.
      const p = perto[k];
      rev[k] = Math.round(degrau(limiar - INTRO.faixa, limiar + INTRO.faixa, Math.max(p * (alfa[k] / 255), INTRO.corte)) * 255);
      const r = degrau(limiar - INTRO.faixa, limiar + INTRO.faixa, p);
      bri[k] = Math.round(limitar(4 * r * (1 - r)) * comBrilho * (alfa[k] / 255) * 255 * 0.8);
    }
    revelado.needsUpdate = true;
    brilho.needsUpdate = true;
  }

  function encerrarIntro() {
    introAcabou = true;
    revelado.image.data.fill(255);
    brilho.image.data.fill(0);
    revelado.needsUpdate = true;
    brilho.needsUpdate = true;
    u.estabilizado.value = 1;
    u.surgir.value = 1;
    u.tremor.value = 0;
    u.escurecer.value = 1;
  }

  function atualizar(segundos, progresso, estado, transicao, renderer) {
    u.aspecto.value = camera.aspect;
    u.tempo.value = segundos;
    margemLente.value.set(MARGEM.x, MARGEM.y);

    // A introdução começa no primeiro quadro desenhado (o preloader some junto).
    if (inicioIntro === null) {
      inicioIntro = segundos;
      introAcabou = false;
      relogioVideo = VIDEO_ANTES;
      segundosVideo = null;
    }
    const s = segundos - inicioIntro;

    // Com reduzir movimento, só a cena saindo do preto, sem brilho nem tremor.
    if (estado.reduzirMovimento) {
      if (!introAcabou) encerrarIntro();
      u.surgir.value = limitar(s / 0.4);
    } else if (s < INTRO.revelar) {
      introAcabou = false;
      const limiar = limiarEm(s);
      u.surgir.value = doPreto > 0 ? degrau(0, doPreto, s) : 1;
      u.estabilizado.value = degrau(INTRO.corGrade[0], INTRO.corGrade[1], limiar);
      const estabilizando = !estado.calmo && limiar <= INTRO.tremor && limiar > INTRO.corte - INTRO.faixa;
      u.tremor.value = estabilizando ? 1 : 0;
      // O piscar da TV pegando: um sorteio por passo de 1/60 s do relógio da
      // introdução, com semente (igual em qualquer máquina e taxa de quadros).
      u.escurecer.value = estabilizando && sortearEm(Math.floor(s * 60), 17) < 0.3 ? 0.82 : 1;
    } else if (!introAcabou) {
      encerrarIntro();
    }

    // A cabeça toca o roteiro do vídeo em loop (do fim para o começo e de
    // volta, como no original), já andando quando o portão abre; com reduzir
    // movimento, fica parada. Só anda com o hero em vista (PASSO_VIDEO_MAX):
    // fora dele, como painel do carrossel, a cabeça fica parada.
    const passoVideo = segundosVideo === null ? 0 : Math.min(Math.max(segundos - segundosVideo, 0), PASSO_VIDEO_MAX);
    segundosVideo = segundos;
    emVista = (estado.scroll?.telas ?? 0) < SAIDA_HERO.fechar;
    if (emVista) relogioVideo += passoVideo;
    const n = dados.roteiro.length;
    const posicao = estado.reduzirMovimento ? 0 : (relogioVideo * dados.fps) % n;
    const k = Math.floor(posicao);
    const fracao = posicao - k;
    u.quadroA.value = dados.roteiro[k];
    u.quadroB.value = dados.roteiro[(k + 1) % n];
    u.fracao.value = fracao;
    // O mapa da aura (e a introdução) seguem o quadro que mais aparece.
    const principal = fracao < 0.5 ? dados.roteiro[k] : dados.roteiro[(k + 1) % n];
    if (principal !== principalAtual) {
      principalAtual = principal;
      mapa.image.data.set(analise.mapaDaAura(principal));
      mapa.needsUpdate = true;
    }
    if (!introAcabou) prepararIntro(s, principal);

    // O mouse desintegra o retrato: só com o hero na tela (não como painel dos
    // projetos), depois da introdução e sem "reduzir movimento". O buraco
    // continua andando sempre, para os blocos voltarem ao lugar.
    const dt = segundosAnteriores === null ? 0 : Math.min(Math.max(segundos - segundosAnteriores, 0), 1 / 30);
    segundosAnteriores = segundos;
    const naTela = (estado.scroll.secao ?? 0) <= 0 && (estado.scroll.transicoes?.[0] ?? 0) <= 0;
    const noPainel = naTela ? null : apontadoNoPainel;
    const { ponteiro } = estado;
    // No toque, só arrastando (como no original), e só o dedo que fica: o que encosta para rolar a página abria o rosto
    // por um instante, bem na hora em que ela começa a andar.
    if (!ponteiro.toque || !ponteiro.pressionado) dedoEm = segundos;
    const toque = ponteiro.toque && segundos - dedoEm < TOQUE_QUE_FICA;
    if (toque) {
      // O dedo chega noutro ponto da tela: isso não é um movimento.
      mouseAnterior = null;
      mouse.vx = mouse.vy = 0;
    }
    lerMouse(ponteiro, dt, noPainel);
    const ativa = (naTela || noPainel !== null) && s >= INTRO.revelar * INTRO.mouse && !estado.reduzirMovimento && mouse.ativo && !toque;
    const rapidez = Math.hypot(mouse.vx, mouse.vy);
    // Abre buraco com qualquer movimento de verdade. A velocidade e a força são
    // suavizadas: movimentos pequenos para todo lado se anulam, e o buraco não
    // cresce e encolhe a cada quadro.
    velocidadeSuave.lerp({ x: mouse.vx, y: mouse.vy }, 1 - Math.exp(-dt / SUAVIZAR_MOUSE));
    const rapidezSuave = velocidadeSuave.length();
    const alvoAtivo = ativa ? limitar((rapidezSuave - VELOCIDADE_ABRIR) / VELOCIDADE_ABRIR) : 0;
    const tempoAtivo = alvoAtivo > ativoSuave ? ABRIR_BURACO : FECHAR_BURACO;
    ativoSuave += (alvoAtivo - ativoSuave) * (1 - Math.exp(-dt / tempoAtivo));
    passoMouse.a.copy(mouse.antes);
    passoMouse.b.copy(mouse.agora);
    passoMouse.ativo = ativoSuave;
    passoMouse.rapidez = rapidezSuave;
    if (alvoAtivo > 0 || ativoSuave > 1e-3) mexidoEm = segundos;
    noLugar = segundos - mexidoEm > ASSENTA;
    if (renderer && !(noLugar && emRepouso?.frentes.visible)) {
      // (Assentados: zerados uma vez, e o passo para até o próximo toque.)
      if (noLugar && emRepouso) buraco.zerar();
      buraco.passo(renderer, dt, passoMouse);
      lerEstado();
    }
    if (emRepouso) {
      emRepouso.frentes.visible = emRepouso.fundo.visible = noLugar;
      pinos.visible = quadro.visible = !noLugar;
    }
    // Riscos: sobem com a rapidez do mouse e somem em ~0,2 s.
    const alvoRiscos = ativa && !estado.calmo ? limitar((rapidez * bloco - RISCOS_DESDE) / (RISCOS_CHEIOS - RISCOS_DESDE)) : 0;
    // A faixa fica na altura em que nasceu mais forte.
    if (alvoRiscos > 0 && alvoRiscos >= riscos) u.riscoY.value = mouse.telaY;
    riscos = Math.max(alvoRiscos, riscos * Math.exp(-dt / DURACAO_RISCOS));
    if (riscos < 1e-3) riscos = 0;
    u.riscoForca.value = riscos;
    // A linha da beirada: rápido, as passadas se cruzam e o contorno sairia
    // por dentro do buraco.
    const alvoLinha = 1 - limitar((rapidezSuave - LINHA_ATE) / LINHA_ATE);
    // Some rápido (0,04 s) e volta devagar (0,15 s).
    const tempoLinha = alvoLinha < linhaVisivel ? 0.04 : 0.15;
    linhaVisivel += (alvoLinha - linhaVisivel) * (1 - Math.exp(-dt / tempoLinha));
    u.linha.value = linhaVisivel;
  }

  // Começa a introdução de novo no próximo quadro (o painel ?debug, e a volta das pílulas ao começo). Com "acende",
  // em segundos, a grade sai do preto.
  function reiniciarIntro(acende = 0) {
    inicioIntro = null;
    doPreto = acende;
    buraco.zerar();
  }

  // Para o banco de comparação: blocos no lugar e mouse esquecido.
  function zerarMouse() {
    buraco.zerar();
    mouseAnterior = null;
    mouse.vx = 0;
    mouse.vy = 0;
    velocidadeSuave.set(0, 0);
    ativoSuave = 0;
    riscos = 0;
  }

  // Para a captura de quadros: põe a introdução no instante t (segundos), para
  // medir sem depender do tempo que a mensagem leva até o worker.
  function irParaIntro(t, segundos) {
    inicioIntro = segundos - t;
    introAcabou = false;
    relogioVideo = VIDEO_ANTES + t;
    segundosVideo = null;
  }

  // Cores do roteiro (data/cores.js): o fundo é a sombra, e a luz que tinge o
  // retrato e a grade é o pico, um branco esverdeado.
  function pintar({ cores }) {
    cena.background.set(cores.sombra);
    definirCor(u.fundo.value, cores.sombra);
    definirCor(u.luz.value, cores.pico);
    // Na introdução: a grade no verde do código, um pouco clareado, e o brilho
    // no verde do brilho.
    const pico = new THREE.Color().setRGB(...emSrgb(cores.pico), THREE.NoColorSpace);
    definirCor(u.gradeIntro.value, cores.recorte);
    u.gradeIntro.value.lerp(pico, 0.3).multiplyScalar(0.85);
    definirCor(u.corBrilho.value, cores.brilho);
    // O pino mexido: corpo e furta-cor a partir do recorte, ponta no pico.
    definirCor(u.recorte.value, cores.recorte);
    definirCor(u.pico.value, cores.pico);
    u.matiz.value = new THREE.Color(cores.recorte).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).h;
  }

  // Com a abertura feita e os blocos no lugar, nada aqui passa do branco: o brilho somaria zero.
  const semHalo = () => introAcabou && noLugar;
  // Num aparelho leve: a imagem é a mesma do quadro anterior (como painel do carrossel, a cabeça não se move).
  const congelado = () => emRepouso !== null && introAcabou && noLugar && !emVista && riscos === 0;

  return { cena, camera, posicionar, atualizar, pintar, reiniciarIntro, irParaIntro, zerarMouse, apontarNoPainel, semHalo, parado: congelado };
}
