// O roteiro da queda (docs/queda/Plano da sessão 4.md, E2: a blocagem): o que a
// câmera e o tempo fazem em cada ponto da rolagem, em funções puras (sem
// three), como a coreografia do escolhido (scenes/queda-coreografia.js).
// scenes/queda.js desenha com elas quando a opção "blocagem" do ?debug está
// ligada. Os números são ponto de partida: quem acerta o tempo é o olho do
// Braga, na bancada.
//
// Progresso de 0 a 1 na seção. Os planos, para quem lê e para o painel:
export const PLANOS = [
  { nome: 'P1 · O vazio', de: 0, ate: 0.1 },
  { nome: 'P2 · A luz antes dele', de: 0.1, ate: 0.18 },
  { nome: 'P3 · A passagem', de: 0.18, ate: 0.3 },
  { nome: 'P4 · A deriva', de: 0.3, ate: 0.42 },
  { nome: 'P5 · A sombra antes do dono', de: 0.42, ate: 0.52 },
  { nome: 'P6 · O dono', de: 0.52, ate: 0.6 },
  { nome: 'P7 · O cerco', de: 0.6, ate: 0.68 },
  { nome: 'P8 · O quase', de: 0.68, ate: 0.74 },
  { nome: 'P9 · O aperto', de: 0.74, ate: 0.8 },
  { nome: 'P10 · O apagar', de: 0.8, ate: 0.9 },
  { nome: 'P11 · O silêncio', de: 0.9, ate: 0.93 },
  // Sem o portal (fora do site desde 2026-12-13), o silêncio segue até o fim.
  { nome: 'P12 · O despertar', de: 0.93, ate: 1 },
];

// O plano em que o progresso p está.
export function planoEm(p) {
  for (let i = PLANOS.length - 1; i > 0; i -= 1) if (p >= PLANOS[i].de) return PLANOS[i];
  return PLANOS[0];
}

// Uma curva por chaves [progresso, valor]: parada em cada chave e suave entre
// elas (a velocidade e a aceleração chegam juntas a zero: sem quina, sem
// tranco). Nos quadros-alvo a câmera para; o acento é do personagem
// (docs/animation/camera-language.md, regra 7). Fora das chaves, o valor da
// ponta.
export function chaves(pontos, p) {
  if (p <= pontos[0][0]) return pontos[0][1];
  for (let i = 1; i < pontos.length; i += 1) {
    const [x1, y1] = pontos[i];
    if (p <= x1) {
      const [x0, y0] = pontos[i - 1];
      const u = (p - x0) / (x1 - x0);
      return y0 + (y1 - y0) * u * u * u * (u * (6 * u - 15) + 10);
    }
  }
  return pontos[pontos.length - 1][1];
}

// A lente, em graus (campo de visão vertical): aberta como a da cidade do
// original até o dono chegar; daí fecha devagar, com a ameaça, em dois
// movimentos longos que se encostam (uma pausa curta em 0,76, antes do
// agarrar), até a luz dele no apagar. Em 0,65 ela está perto de 52° e em 0,71,
// de 45°. No escuro do silêncio ela reabre, sem ninguém ver: o fim (o avanço
// até o portal, cidade.js) foi feito para a lente aberta, e com ela fechada o
// portal abriria fora da tela.
// (Cada movimento da câmera dura pelo menos 0,14 de rolagem: mais curto que
// isso, a checagem de fluidez acusa parada abrupta, e na tela ele vira um
// balanço. A primeira versão fechava a lente em três degraus de 0,06 a 0,10.)
export const LENTE_ABERTA = 60.655;
export const LENTE = [
  [0.54, LENTE_ABERTA],
  [0.76, 44],
  [0.9, 30],
  [0.93, LENTE_ABERTA],
];

// A passagem (P3): ele entra rente à câmera, grande, e se afasta caindo à
// frente dela, até o tamanho de sempre. O número é quantas vezes maior que o
// tamanho de sempre. Ele segue grande enquanto atravessa o alto da tela (de
// 0,20 a 0,27, na câmera lenta 1) e chega ao tamanho de sempre em 0,34, já na
// deriva. (Com as chaves em 0,16 e 0,30 ele só era grande fora da tela.)
export const PASSAGEM = [
  [0.2, 2.6],
  [0.34, 1],
];
// Maior, ele alcançava a borda de cima da tela mais cedo e aparecia em 0,12,
// antes da luz dele (P2). Por isso ele sobe este tanto (unidades da cena da
// frente) por vez a mais de tamanho. De quebra, enquanto se afasta ele desce
// mais depressa na tela, como quem passa perto. Com 1,4 ele entrava em 0,18,
// como sempre, mas ficava grande só colado na borda de cima; com 0,8 entra
// perto de 0,15 e atravessa o alto do quadro ainda grande.
export const PASSAGEM_SOBE = 0.8;

// Para onde a câmera olha, em graus para cima: sobe devagar antes de ele
// aparecer (P1 e P2: o olhar chega antes do personagem), espera ele entrar e
// desce com ele na passagem (P3), atrasada.
export const OLHAR = [
  [0.03, 0],
  [0.17, 10],
  [0.21, 10],
  [0.35, 0],
];

// A órbita da deriva (P4), em graus: a câmera dá uma volta lenta em torno dele,
// sozinho na cidade que apaga, e para quando a sombra chega (P5: a câmera
// parada, o acento é da sombra). Volta tão devagar, ao longo do cerco, que não
// se nota. Com 32° o vão claro da rua, que fica atrás dele, ia parar na borda
// direita da tela; com 22° ele fica no quadro.
// (A primeira versão ia e voltava em 0,13 de rolagem: um balanço, não uma
// órbita.)
export const ORBITA = [
  [0.3, 0],
  [0.44, 22],
  [0.68, 0],
];

// O mapa do tempo: quanto o mundo já andou em cada ponto da rolagem. Fora das
// câmeras lentas, o mundo anda com a rolagem (tempo = progresso). Em cada
// câmera lenta ele atrasa "atraso" até o "fundo" e recupera até "ate": devagar,
// depois o tempo solta e acelera, e volta a andar junto. A rolagem nunca é
// presa: é o mundo que desacelera. Com "de" a "fundo" de 0,075 e atraso de
// 0,03, o mundo chega a andar a um quarto da rolagem.
// - a passagem dele (P3);
// - o quase (P8), que solta no aperto (P9);
// - o apagar (P10), que recupera no escuro do silêncio (P11): de 0,93 em
//   diante o tempo é o progresso de novo, e o portal fica onde a rua pede.
export const CAMERAS_LENTAS = [
  { de: 0.19, fundo: 0.265, ate: 0.34, atraso: 0.03 },
  { de: 0.68, fundo: 0.725, ate: 0.79, atraso: 0.018 },
  { de: 0.81, fundo: 0.885, ate: 0.93, atraso: 0.03 },
];

const suave5 = (u) => u * u * u * (u * (6 * u - 15) + 10);
const inclinacao5 = (u) => 30 * u * u * (1 - u) * (1 - u);

// O quanto o mundo está atrasado em relação à rolagem em p (0 fora das
// câmeras lentas). "lentas": as câmeras lentas que valem (as do efeito
// escolhido; sem isso, as de base).
export function atraso(p, lentas = CAMERAS_LENTAS) {
  let soma = 0;
  for (let i = 0; i < lentas.length; i += 1) {
    const c = lentas[i];
    if (p <= c.de || p >= c.ate) continue;
    soma += c.atraso * (p < c.fundo ? suave5((p - c.de) / (c.fundo - c.de)) : 1 - suave5((p - c.fundo) / (c.ate - c.fundo)));
  }
  return soma;
}

// O tempo do mundo em p.
export const tempo = (p, lentas = CAMERAS_LENTAS) => p - atraso(p, lentas);

// O ritmo do mundo em p: a derivada do tempo (1 = junto com a rolagem; menos
// de 1 = câmera lenta; mais de 1 = recuperando). A chuva cai neste ritmo.
export function ritmo(p, lentas = CAMERAS_LENTAS) {
  let r = 1;
  for (let i = 0; i < lentas.length; i += 1) {
    const c = lentas[i];
    if (p <= c.de || p >= c.ate) continue;
    r -= p < c.fundo
      ? (c.atraso * inclinacao5((p - c.de) / (c.fundo - c.de))) / (c.fundo - c.de)
      : -(c.atraso * inclinacao5((p - c.fundo) / (c.ate - c.fundo))) / (c.ate - c.fundo);
  }
  return r;
}

const limitar = (x) => Math.min(Math.max(x, 0), 1);
const trecho = (p, de, ate) => limitar((p - de) / (ate - de));

// As figuras (eles): poses seguradas, sem animação de mãos. São as máscaras do
// arranjo sino (public/queda/sino.webp e sino-b.webp), presas a ele.
// - chega: de onde a onde a figura entra. "deriva" é de onde ela vem, em
//   unidades do grupo dele, no quadro em que a máscara foi desenhada (x para a
//   direita, y para cima): ela chega desacelerando, e some na entrada (fusão);
// - sai: de onde a onde ela some. Sem clarão por perto, é uma fusão com a que
//   chega; com clarão, a troca fica escondida no pico dele (as janelas de 0,71
//   e de 0,80 são curtas e centradas no clarão);
// - aperto: o tamanho da figura em volta dele, do começo ao fim da vida dela.
//   Menos de 1 no fim: as mãos fecham sobre ele. No quase (071) ela não se
//   mexe: a garra para a um vão dele.
// (Com ele preso à cidade, desde 2026-12-14, elas chegam de onde ele caiu: de
// cima da queda, que na tela é o alto e a esquerda. A deriva da primeira mão
// vinha reto de cima, [0,5, 2,6]; agora vem pela direção da queda.)
export const FIGURAS = [
  { mascara: '045', recurso: 'queda-sino', chega: [0.52, 0.595], sai: [0.6, 0.645], deriva: [-0.95, 2.45], aperto: [1, 1] },
  { mascara: '065', recurso: 'queda-sino', chega: [0.6, 0.67], sai: [0.705, 0.715], deriva: [-2.4, 1.5], aperto: [1.04, 1] },
  { mascara: '071', recurso: 'queda-sino-b', chega: [0.705, 0.715], sai: [0.795, 0.805], deriva: [0, 0], aperto: [1, 0.95] },
  { mascara: '085', recurso: 'queda-sino', chega: [0.795, 0.805], sai: [0.9, 0.906], deriva: [0, 0], aperto: [1.04, 0.9] },
];
// Com reduzir movimento não há clarão para esconder a troca: ela vira uma
// fusão desta largura (em progresso), para os dois lados do ponto.
export const FUSAO_SEM_CLARAO = 0.02;

// Quanto da figura está na tela (0 a 1), o quanto falta da chegada dela (1 fora,
// 0 no lugar) e o tamanho dela, no progresso p. "semMovimento": sem a deriva, e
// com as trocas curtas alargadas (FUSAO_SEM_CLARAO).
const estadoDaFigura = { forca: 0, falta: 0, tamanho: 1 };
export function figuraEm(figura, p, semMovimento = false) {
  let [c0, c1] = figura.chega;
  let [s0, s1] = figura.sai;
  if (semMovimento) {
    if (c1 - c0 < 2 * FUSAO_SEM_CLARAO) [c0, c1] = [(c0 + c1) / 2 - FUSAO_SEM_CLARAO, (c0 + c1) / 2 + FUSAO_SEM_CLARAO];
    if (s1 - s0 < 2 * FUSAO_SEM_CLARAO) [s0, s1] = [(s0 + s1) / 2 - FUSAO_SEM_CLARAO, (s0 + s1) / 2 + FUSAO_SEM_CLARAO];
  }
  const entrou = trecho(p, c0, c1);
  // A fusão da entrada cabe no primeiro terço da chegada: o resto é só deriva.
  const aparece = suave5(Math.min(entrou * 3, 1));
  estadoDaFigura.forca = aparece * (1 - suave5(trecho(p, s0, s1)));
  // Chega desacelerando (a freada é mais longa que a arrancada, que acontece
  // fora da tela).
  estadoDaFigura.falta = semMovimento ? 0 : (1 - entrou) ** 3;
  estadoDaFigura.tamanho = figura.aperto[0] + (figura.aperto[1] - figura.aperto[0]) * suave5(trecho(p, c0, s1));
  return estadoDaFigura;
}

// Os clarões marcados: o ponto da rolagem e o que cada um mostra.
// - 0,30: a massa inteira, longe, do lado de onde eles vão vir. É a figura do
//   cerco (065) pequena e afastada dele: "tamanho" e "desvio" (em unidades do
//   grupo dele, na tela: x para a direita, y para cima);
// - 0,71: quem vem atrás. É a figura do quase (071), que no escuro quase não se
//   vê e no clarão aparece inteira;
// - 0,80: o agarrar, a imagem aprovada da F2c (claroes.webp).
// "sempre": o clarão que existe também fora da blocagem.
export const CLAROES = [
  { ponto: 0.3, figura: '065', tamanho: 0.45, desvio: [-2.6, -0.4] },
  { ponto: 0.71, figura: '071' },
  { ponto: 0.8, mascara: '080', sempre: true },
];

// O apagar (P10): a luz dele cai em três pulsos (cada um mais fundo: [o meio,
// a largura, quanto some]) e corta em "corte". Entre os pulsos ela volta
// inteira: em 0,85 vale o quadro aprovado. Devolve o que sobra da luz, de 0 a
// 1. "semPulsos" (reduzir movimento): só uma queda lenta, de "lenta".
export const APAGAR = {
  pulsos: [
    [0.825, 0.02, 0.5],
    [0.862, 0.02, 0.65],
    [0.885, 0.016, 0.8],
  ],
  corte: [0.893, 0.9],
  lenta: [0.86, 0.9],
};
export function luzNoApagar(p, semPulsos = false) {
  const [de, ate] = semPulsos ? APAGAR.lenta : APAGAR.corte;
  let sobra = 1 - suave5(trecho(p, de, ate));
  if (semPulsos) return sobra;
  for (let i = 0; i < APAGAR.pulsos.length; i += 1) {
    const [meio, largura, some] = APAGAR.pulsos[i];
    const u = (p - meio) / (largura / 2);
    if (u > -1 && u < 1) sobra *= 1 - some * (1 - u * u) ** 2;
  }
  return sobra;
}

// A brasa (P11 e P12): o que sobra da luz dele. Acende quando a luz corta.
// - Com o portal (cidade.js, COM_FIM): cai para longe, da posição dele até
//   onde o portal vai abrir (de "viaja"), e some dentro dele (de "some").
// - Sem o portal (como está desde 2026-12-13): fica onde ele estava e encolhe
//   devagar até o fim da seção (de "encolhe"), sem sumir. A queda acaba no
//   preto, com ela e a frase do fim.
// "tamanho": o diâmetro na tela, em frações da altura, no começo e no fim.
export const BRASA = {
  acende: [0.893, 0.9],
  viaja: [0.9, 0.93],
  some: [0.936, 0.956],
  encolhe: [0.9, 1],
  tamanho: [0.07, 0.022],
  tamanhoSemPortal: [0.07, 0.035],
  forca: 1.8,
};
const estadoDaBrasa = { forca: 0, viagem: 0, tamanho: 0 };
export function brasaEm(p, comPortal = true) {
  const acesa = suave5(trecho(p, BRASA.acende[0], BRASA.acende[1]));
  if (comPortal) {
    estadoDaBrasa.forca = acesa * (1 - suave5(trecho(p, BRASA.some[0], BRASA.some[1])));
    estadoDaBrasa.viagem = suave5(trecho(p, BRASA.viaja[0], BRASA.viaja[1]));
    estadoDaBrasa.tamanho = BRASA.tamanho[0] + (BRASA.tamanho[1] - BRASA.tamanho[0]) * estadoDaBrasa.viagem;
  } else {
    estadoDaBrasa.forca = acesa;
    estadoDaBrasa.viagem = 0;
    estadoDaBrasa.tamanho =
      BRASA.tamanhoSemPortal[0] +
      (BRASA.tamanhoSemPortal[1] - BRASA.tamanhoSemPortal[0]) * suave5(trecho(p, BRASA.encolhe[0], BRASA.encolhe[1]));
  }
  return estadoDaBrasa;
}

// A sombra antes do dono (P5): a sombra de uma mão, maior que um andar, cruza
// a parede acesa antes de a mão aparecer. Vem de cima e da esquerda, de onde a
// mão vai entrar em 0,52, e passa por cima dele: a parede só está acesa em
// volta dele, e é ali que a sombra se vê (por cima ou ao lado, ela cai no
// escuro e some). As chaves são [progresso, x, y, giro em graus] da palma, na
// tela, em unidades do grupo dele (ele é o 0, 0). "forca": quanto ela
// escurece; entra e sai em fusão.
export const SOMBRA = {
  de: 0.42,
  ate: 0.525,
  fusao: 0.025,
  forca: 0.9,
  caminho: [
    [0.42, -2.4, 2.4, -60],
    [0.47, -0.4, 0.3, -46],
    [0.525, 2.4, -1.5, -30],
  ],
};
const estadoDaSombra = { forca: 0, x: 0, y: 0, giro: 0 };
export function sombraEm(p, semMovimento = false) {
  const s = estadoDaSombra;
  s.forca = SOMBRA.forca * suave5(trecho(p, SOMBRA.de, SOMBRA.de + SOMBRA.fusao)) * (1 - suave5(trecho(p, SOMBRA.ate - SOMBRA.fusao, SOMBRA.ate)));
  // Sem movimento, ela fica parada no meio do caminho e só entra e sai.
  const q = semMovimento ? SOMBRA.caminho[1][0] : limitar((p - SOMBRA.de) / (SOMBRA.ate - SOMBRA.de)) * (SOMBRA.ate - SOMBRA.de) + SOMBRA.de;
  const c = SOMBRA.caminho;
  let i = 1;
  while (i < c.length - 1 && q > c[i][0]) i += 1;
  // Reta entre as chaves, com a velocidade do trecho inteiro suave nas pontas
  // (ela já vem andando de fora da tela e sai andando).
  const u = limitar((q - c[i - 1][0]) / (c[i][0] - c[i - 1][0]));
  s.x = c[i - 1][1] + (c[i][1] - c[i - 1][1]) * u;
  s.y = c[i - 1][2] + (c[i][2] - c[i - 1][2]) * u;
  s.giro = c[i - 1][3] + (c[i][3] - c[i - 1][3]) * u;
  return s;
}

// A viagem da câmera: o quanto ela sai da origem, em unidades da cena, uma
// curva por eixo: x atravessa a rua, y vai ao longo dela (para baixo na tela, a
// cidade passa mais depressa), z é a profundidade (negativo é para dentro do
// vão). Na base ela não sai do lugar.
export const VIAGEM = { x: [[0, 0]], y: [[0, 0]], z: [[0, 0]] };

// Os efeitos de mudança de perspectiva (a D1 reformulada em 2026-12-13;
// docs/queda/Mudança de perspectiva.md). A opção "efeito" do ?debug troca entre
// eles, para o Braga comparar rolando. Cada um é o roteiro de base com algumas
// curvas trocadas. Ele cai do mesmo jeito em todos: quem muda é a câmera e o ar.
//
// A primeira leva (dolly zoom, bullet time, paralaxe e uma mistura) saiu: o
// Braga não sentiu nada com nenhum deles. Três só mexiam no fundo, que é quase
// preto de 0,40 em diante (mudavam de 6% a 14% da imagem), e nada neles dizia
// que ele cai depressa. Os de agora mexem nele (a câmera muda de ângulo e o
// corpo aparece de outro lado) e no ar (a chuva).
//
// Até onde a cidade deixa (medido em 2026-12-13,
// material/queda/e2-efeitos/folha-teste-camera.png, -2.png e -3.png):
// - órbita de -35° a +50°. Passando disso aparece o vazio atrás da câmera; a
//   conta é órbita + metade da lente na horizontal até uns 92°;
// - olhar de baixo até 60° e de cima até 45° (com 60° o vazio aparece embaixo);
// - lente até 100° sem órbita;
// - x até 0,6 para cada lado (as paredes ficam a 1,2 do meio da rua);
// - y até -10 (com -20 a cidade acaba); z até -8 (para trás, com +8, também).
// Isso vale até a deriva. Dali em diante a rua torce e estreita ao longe, e o
// que está à frente gira para cima do caminho: com z em -6 a câmera entrava
// numa parede em 0,74. A viagem (x, y, z) e o "compensa" (o dolly zoom) ficaram
// na cena, sem uso, até a limpeza do portão.
const SEM_ARCO = [[0, 0]];
// O ar: a quantas vezes a velocidade de sempre a chuva anda. 1 é a chuva
// caindo; 0, parada no ar; negativo, subindo (ele cai mais depressa que ela).
const CHUVA_CAINDO = [[0, 1]];
const BASE = {
  lente: LENTE,
  olhar: OLHAR,
  orbita: ORBITA,
  arco: SEM_ARCO,
  passagem: PASSAGEM,
  sobe: PASSAGEM_SOBE,
  lentas: CAMERAS_LENTAS,
  viagem: VIAGEM,
  compensa: false,
  ar: CHUVA_CAINDO,
  adianta: null,
};

// Uma subida de 0 a 1 em ritmo quase constante: a velocidade cresce no
// primeiro "borda" do trecho, fica igual no meio e morre no último "borda",
// sem quina. O pico é 1 / (1 - borda): com 0,2, um quarto acima da média (a
// curva das chaves, que para em cada ponta, passa de 1,9 vezes a média).
function rampa(u, borda = 0.2) {
  const pico = 1 / (1 - borda);
  const area = (x) => x * x * x - (x * x * x * x) / 2;
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (u < borda) return pico * borda * area(u / borda);
  if (u > 1 - borda) return 1 - pico * borda * area((1 - u) / borda);
  return pico * (borda / 2 + (u - borda));
}

// O corpo adiantado: quanto, em rolagem, a gravação dele e o tombo estão à
// frente do ponto da rolagem. Vale "quanto" até "de" e se desfaz até "ate", em
// ritmo quase constante (a gravação segue andando, mais devagar). Sem "a",
// zero.
export function adiantoEm(p, a) {
  return a ? a.quanto * (1 - rampa(trecho(p, a.de, a.ate))) : 0;
}

// A câmera acompanha a passagem: olha para cima, de onde ele vem, e desce com
// ele até vê-lo de lado, como quem vê alguém cair de um prédio e passar. "arco"
// é de onde ela o vê, em graus: positivo é de baixo (ele vem de cima, e
// aparecem as costas), zero é de lado (o perfil), negativo é de cima. O corpo
// gira o mesmo tanto ao contrário, então é ele que muda na tela, e não só o
// fundo. É um movimento só, numa direção só: sobe antes de ele aparecer, desce
// com ele e fica de perfil, caindo ao lado dele, até o fim.
// Ele chega pequeno, é maior quando passa (0,32) e encolhe ao se afastar.
//
// (Até 2026-12-14 ela seguia descendo depois do perfil, até vê-lo 40° de cima
// em 0,50, e voltava ao perfil em 0,64; por baixo disso a órbita da base ia a
// 22° em 0,44 e voltava. O Braga viu "uma curva muito estranha": o olhar
// parava em 0,36 no meio da descida, bem quando a órbita andava mais depressa,
// e a volta desfazia o que a descida tinha feito; com o giro da rua por cima,
// eram três eixos em tempos diferentes. Na tela, de 0,42 a 0,54 a cidade virava
// uma massa na diagonal e ele, visto de cima, uma mancha. Além disso, o
// mergulho era de uma câmera parada no ar vendo-o se afastar, e desde a queda
// no relógio a câmera cai com ele. O caminho de antes fica em ACOMPANHA_ANTES,
// para comparar, até a limpeza do portão.)
const ACOMPANHA = {
  olhar: [[0, 0]],
  arco: [
    [0.03, 0],
    [0.17, 50],
    [0.2, 50],
    [0.36, 0],
  ],
  orbita: [[0, 0]],
  passagem: [
    [0.17, 1.3],
    [0.32, 2.6],
    [0.5, 1],
  ],
  sobe: 0,
  // Ele já entra caindo (Braga, 2026-12-14: "a câmera no começo pega o
  // escolhido em uma posição não natural de queda, ela pega ele totalmente em
  // pé"). A gravação começa com ele na pose de pé, como quem cai de costas de
  // um prédio: o corpo reto, as pernas juntas e os braços colados até 0,14, e
  // só solto de todo em 0,30 (tools/ultima_luz_q3_queda.py, DE_PE). Isso foi
  // feito para o plano aberto, em que ele entra pequeno, em pé na tela, e
  // tomba. Com esta câmera ele entra mais cedo (0,16), maior, visto de baixo e
  // já quase deitado na tela, bem na câmera lenta: de 0,18 a 0,28 era um
  // boneco de pé posto de lado no ar. Agora o corpo anda adiantado: quando ele
  // aparece (0,16), a gravação já está em 0,40 e o tombo já acabou; a pose de
  // pé e o tombo acontecem acima da tela. (Com 0,14 de adianto ele entrava em
  // 0,30, recém-solto: ainda reto, as pernas juntas. Os braços e os joelhos só
  // sobem com o ar perto de 0,40 da gravação.) O adianto fica inteiro na
  // câmera lenta da passagem e se desfaz dali até 0,67, antes da câmera lenta
  // do quase: nesse trecho a gravação anda a um quarto da rolagem, o mesmo
  // piso das câmeras lentas, e de 0,67 em diante tudo está onde estava (as
  // mãos do quase e do agarrar foram desenhadas para as poses de lá).
  adianta: { quanto: 0.24, de: 0.265, ate: 0.67 },
};
const ACOMPANHA_ANTES = {
  ...ACOMPANHA,
  adianta: null,
  arco: [
    [0.03, 0],
    [0.17, 50],
    [0.2, 50],
    [0.36, 0],
    [0.5, -40],
    [0.64, 0],
  ],
  orbita: ORBITA,
};
// A chuva segue a queda: cai enquanto a cidade está vazia; para no ar quando
// ele passa (a câmera lenta 1); sobe cada vez mais depressa na deriva e no
// cerco, porque ele cai mais rápido que ela; e volta a cair de uma vez quando
// as mãos o agarram (0,80) e a queda para. As câmeras lentas seguram tudo isso.
const AR_DA_QUEDA = [
  [0.1, 1],
  [0.25, 0],
  [0.42, -2.5],
  [0.79, -2.5],
  [0.83, 1],
];

export const EFEITOS = {
  nenhum: BASE,
  acompanha: { ...BASE, ...ACOMPANHA },
  ar: { ...BASE, ar: AR_DA_QUEDA },
  tudo: { ...BASE, ...ACOMPANHA, ar: AR_DA_QUEDA },
  // O efeito "os dois" como na tag queda-e2 (a câmera com o mergulho e a
  // órbita, e ele entrando na pose de pé), só para comparar.
  tudoAntes: { ...BASE, ...ACOMPANHA_ANTES, ar: AR_DA_QUEDA },
};
// As curvas do efeito "nome" (as de base, se o nome não existe).
export const curvasDoEfeito = (nome) => EFEITOS[nome] ?? BASE;

// A queda no relógio (Braga, 2026-12-14: "repense a forma e tente uma nova
// abordagem para estes efeitos"). As três rodadas de efeitos mexeram na câmera
// e na chuva em função da rolagem, e nenhuma passou sensação: com a rolagem
// parada o mundo parava, e rolando a cidade andava 10 unidades na seção
// inteira (um bloco a cada tela e meia). Aqui é o contrário: a queda acontece
// sozinha, no relógio, e a rolagem é o acelerador dela.
// - A cidade passa por ele sem parar (a esteira de cidade.js). Parado, o mundo
//   anda em câmera lenta ("repouso", em unidades da cena por segundo: um bloco
//   tem 1,4); rolando, acelera com a velocidade da rolagem ("ganho": unidades
//   por segundo para cada seção por segundo de rolagem), até "maximo". Rolar
//   para trás desfaz a queda (até "minimo").
// - A velocidade sobe depressa e desce devagar ("acelera" e "freia", as
//   constantes de tempo em segundos: a freada mais longa que a arrancada).
// - "entrada": a fração da velocidade ao longo da seção. A câmera começa quase
//   parada, vendo a cidade, e passa a cair com ele enquanto ele chega.
// - A chuva anda em relação a ele: parada no ar quando a queda está em
//   "chuvaPara"; mais rápido que isso ela sobe, e o risco estica ("risco": por
//   vez a mais de velocidade, até "riscoMaximo").
// - A câmera sente a velocidade: a lente abre ("lente", graus no máximo), ele
//   afunda no quadro e volta com sobra ("afunda", em unidades da cena da
//   frente; "mola": frequência em Hz e amortecimento) e o quadro treme de leve
//   ("tremor": graus de giro e de olhar no máximo; "tremorPeriodo", segundos).
// - O corpo dele nunca fica parado: balança no ar ("balanco": x, y em unidades
//   da frente e graus de giro, de volta e de arco; cresce "balancoComVento"
//   vezes na velocidade máxima) e a gravação respira em volta do ponto da
//   rolagem ("folego", segundos de gravação).
// Com reduzir movimento, nada disso: a queda volta a ser só a da rolagem.
// "constante": a mesma queda sem o acelerador, para comparar.
const VIVA = {
  repouso: 2.2,
  ganho: 66,
  maximo: 12,
  minimo: -6,
  rolagemMaxima: 0.3,
  tauRolagem: 0.12,
  acelera: 0.25,
  freia: 0.9,
  entrada: [
    [0.1, 0.3],
    [0.45, 1],
  ],
  chuvaPara: 2.6,
  risco: 0.5,
  riscoMaximo: 3.2,
  lente: 9,
  afunda: 0.9,
  mola: { frequencia: 1.1, amortecimento: 0.55 },
  tremor: { giro: 0.35, olhar: 0.12 },
  tremorPeriodo: 0.23,
  balanco: { x: 0.1, y: 0.14, giro: 2.5, volta: 4, arco: 3 },
  balancoPeriodo: 2.3,
  balancoComVento: 1.8,
  folego: 0.12,
};
export const QUEDA_VIVA = {
  rolagem: VIVA,
  constante: { ...VIVA, repouso: 5, ganho: 0 },
};
