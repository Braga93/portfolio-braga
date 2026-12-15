// O roteiro da queda (docs/queda/Plano da sessão 4.md, E2: a blocagem): o que a
// câmera e o tempo fazem em cada ponto da rolagem, em funções puras (sem
// three), como a coreografia do escolhido (scenes/queda-coreografia.js).
// scenes/queda.js desenha com elas. Os números são ponto de partida: quem
// acerta o tempo é o olho do Braga, na bancada.
//
// É um roteiro só, o que o Braga aprovou no portão da E2 (2026-12-14). O que
// foi comparado até lá e saiu na limpeza do portão (a câmera de base, com o
// olhar e a órbita; os efeitos de dolly zoom, bullet time e paralaxe; a
// câmera que mergulhava depois da passagem; a chuva em função da rolagem; a
// queda sem o relógio) está em docs/Tentativas.md e na tag queda-e2 do Git.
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
// de 45°. A última chave é do fim com o portal (cidade.js, COM_FIM): o avanço
// até ele foi feito para a lente aberta, e ela reabre no escuro do silêncio,
// sem ninguém ver. Sem o portal, a lente fica onde estava no corte
// (scenes/queda.js).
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

// A câmera acompanha a passagem dele (P1 a P3): olha para cima, de onde ele
// vem, e desce com ele até vê-lo de lado, como quem vê alguém cair de um prédio
// e passar. "Arco" é de onde ela o vê, em graus: positivo é de baixo (ele vem
// de cima, e aparecem as costas), zero é de lado (o perfil). O corpo gira o
// mesmo tanto ao contrário, então é ele que muda na tela, e não só o fundo. É
// um movimento só, numa direção só: sobe antes de ele aparecer (o olhar chega
// antes do personagem), desce com ele e fica de perfil, caindo ao lado dele,
// até o fim. Daí em diante só a lente fecha e a rua gira.
// (Até 2026-12-14 ela seguia descendo depois do perfil, até vê-lo 40° de cima
// em 0,50, e voltava em 0,64, com uma órbita de 22° por baixo: o Braga viu
// "uma curva muito estranha". Um eixo por vez, e sem desfazer:
// docs/aprendizado/Câmera do site e geometria.md, que também diz até onde a
// cidade deixa a câmera ir.)
export const ARCO = [
  [0.03, 0],
  [0.17, 50],
  [0.2, 50],
  [0.36, 0],
];

// A passagem (P3): quantas vezes maior que o tamanho de sempre ele está. Chega
// pequeno, é maior quando passa rente à câmera (0,32) e encolhe ao se afastar,
// até o tamanho de sempre em 0,50.
// O pico é 3,4 desde 2026-12-14 (era 2,6): o Braga o escolheu na imagem parada,
// entre 2,6, 3,4 e 4,2, e rolando ("sim, fica em 3,4"). Em 16:9 ele ocupa 27%
// da largura em 0,32 (22% com 2,6) e ainda tem folga no alto do quadro; com
// 4,2 os pés ficavam rentes à borda de cima.
export const PASSAGEM = [
  [0.17, 1.3],
  [0.32, 3.4],
  [0.5, 1],
];
// A passagem não pode passar da largura da tela. Ele deitado ocupa, da largura,
// perto de 0,146 × o tamanho ÷ o formato da tela (largura sobre altura; medido
// em 16:9: 22% com 2,6 e 27% com 3,4). Com a tela em pé (0,46) e 3,4 vezes ele
// passava das duas bordas. O pico é limitado a este tanto vezes o formato (em
// pé, 2,6, o pico de antes; deitada, não limita), e a curva inteira encolhe
// na mesma proporção, sem patamar.
export const PASSAGEM_POR_FORMATO = 5.65;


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
// câmeras lentas). "lentas": outras câmeras lentas, para testar; sem isso, as
// do roteiro.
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

// O tombo adiantado: ele já entra caindo de costas (Braga, 2026-12-14: "a
// câmera no começo pega o escolhido em uma posição não natural de queda, ela
// pega ele totalmente em pé"). O tombo (queda-coreografia.js, TOMBO, de 0,11 a
// 0,33) foi feito para o plano aberto, em que ele entra pequeno, em pé na
// tela, e tomba. Com a câmera que acompanha ele entra mais cedo (0,16), maior
// e visto de baixo; e, com a rolagem andando, o tombo, que segue o caminho
// amortecido da cidade, atrasa em relação à descida: ele aparecia de pé.
// Por isso o tombo anda este tanto de rolagem à frente: acaba acima da tela, e
// ele fica de costas para onde cai enquanto aparece. Com reduzir movimento não
// vale: a câmera é a do plano aberto, e ele tomba na tela.
// (Até 2026-12-14 a gravação dele também se adiantava, para esconder a pose de
// pé da v7, e o adianto se desfazia até 0,67. A gravação da E3 já começa com
// ele caindo de costas: anda junto com o mundo do começo ao fim.)
export const TOMBO_ADIANTADO = 0.24;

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
  // A primeira mão fica até a mão maior do cerco (065) parar por cima dela: só
  // então sai, preta atrás de preto (E3.3; o Braga a escolheu em 2026-12-14). Ela
  // saía de 0,60 a 0,645, e em 0,62 não havia mão nenhuma perto dele.
  { mascara: '045', recurso: 'queda-sino', chega: [0.52, 0.595], sai: [0.66, 0.69], deriva: [-0.95, 2.45], aperto: [1, 1] },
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
  if (figura.soNoClarao) {
    // Fora do clarão dela, não existe.
    estadoDaFigura.forca = 0;
    estadoDaFigura.falta = 0;
    estadoDaFigura.tamanho = 1;
    return estadoDaFigura;
  }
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
// - 0,33: a massa longe, do lado de onde eles vão vir: doze corpos inteiros
//   caindo (MASSA), que só existem neste clarão (E3.3; o Braga a escolheu em
//   2026-12-15). "tamanho" e "desvio" (em unidades do grupo dele, na tela: x
//   para a direita, y para cima) põem a massa; "emPe", com a tela em pé, em que
//   não há lugar à esquerda dele. (Até 2026-12-15 era a figura do cerco
//   reduzida, em 0,30: os corpos cortados viravam faixas pretas até a borda, e
//   ele ainda estava cortado pelo alto da tela.)
// - 0,71: quem vem atrás. É a figura do quase (071), que no escuro quase não se
//   vê e no clarão aparece inteira;
// - 0,80: o agarrar, a imagem aprovada da F2c (claroes.webp).
export const MASSA = { mascara: 'massa', recurso: 'queda-massa', deriva: [0, 0], soNoClarao: true };
export const CLAROES = [
  {
    ponto: 0.33,
    figura: 'massa',
    tamanho: 1,
    desvio: [0.05, 0.3],
    emPe: { tamanho: 0.45, desvio: [0.9, -0.95] },
  },
  { ponto: 0.71, figura: '071' },
  { ponto: 0.8, mascara: '080' },
];

// O agarrar no corpo dele (E3.2; o Braga escolheu rolando, em 2026-12-14:
// "pende, no relógio"). De "ponto" em diante as mãos o seguram: o clipe dele
// pendendo (public/queda/escolhido-agarrado.glb: 5 s, do quadro em que o
// seguram até os membros assentarem) entra por cima do laço da queda.
// Ao cruzar o ponto, o clipe toca uma vez, no tempo real, como os clarões: o
// peso de uma queda é o tempo dela, e a rolagem o esticaria ou encolheria.
// Voltando para antes do ponto, desfaz-se "volta" vezes mais depressa.
// "entra" e "sai": o tempo (s) da mistura com o laço.
// Com reduzir movimento: a pose assentada entra em fusão ("fusaoParado", para
// os dois lados do ponto), sem tocar o clipe.
// (Comparados no ?debug e deixados de fora: o clipe preso à rolagem, 3 s por
// tela, que parava os membros no ar com a rolagem parada; e um tranco de mola
// no quadro ao ser agarrado.)
export const AGARRADO = {
  ponto: 0.8,
  entra: 0.12,
  sai: 0.2,
  volta: 2.5,
  fusaoParado: 0.02,
};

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

// A brasa (P11 e P12): o que sobra da luz dele. Acende depois que a luz corta,
// com um instante de preto no meio: antes (de 0,893 a 0,90, junto com o corte)
// ela aparecia sobre a palma com as pernas dele ainda acesas (E4, 2026-12-15).
// - Com o portal (cidade.js, COM_FIM): cai para longe, da posição dele até
//   onde o portal vai abrir (de "viaja"), e some dentro dele (de "some").
// - Sem o portal (como está desde 2026-12-13): fica onde ele estava e encolhe
//   devagar até o fim da seção (de "encolhe"), sem sumir. A queda acaba no
//   preto, com ela e a frase do fim.
// "tamanho": o diâmetro na tela, em frações da altura, no começo e no fim.
export const BRASA = {
  acende: [0.903, 0.912],
  viaja: [0.912, 0.934],
  some: [0.936, 0.956],
  encolhe: [0.912, 1],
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

// A sombra antes do dono (P5; o Braga a escolheu em 2026-12-14, E3.3: "a A, só
// nas fachadas"): a sombra de uma mão aberta, maior que um prédio, vem pela
// parede antes de a mão aparecer. Ela só tira a luz dele das fachadas
// (cidade.js): ele e o brilho dele ficam inteiros. A luz é ele, então a sombra
// aponta sempre para ele e cresce enquanto chega. "lado": para onde ela fica, a
// partir dele, em graus na tela (0 para a direita, 90 para baixo); vem da
// esquerda porque do alto ela caía no vão da rua, que já é escuro, e sumia.
// "distancia": dele até a palma, e "tamanho": o lado da imagem da mão, os dois
// em alturas de tela (com a tela em pé, o caminho é outro: SOMBRA_EM_PE).
export const SOMBRA = {
  de: 0.42,
  ate: 0.56,
  entra: 0.03,
  sai: 0.04,
  forca: 1,
  // (O caminho leva 0,14 de rolagem, como os movimentos da câmera: com 0,11 a
  // checagem de fluidez acusava parada abrupta.)
  lado: [
    [0.405, 176],
    [0.545, 188],
  ],
  distancia: [
    [0.405, 0.78],
    [0.545, 0.36],
  ],
  tamanho: [
    [0.405, 1.25],
    [0.545, 1.7],
  ],
  // Sombra só se vê em parede acesa: a luz dele abre na cidade enquanto ela
  // passa ("aberta", de 0 a 1), até o raio e a força daqui, e os raios baixam.
  aberta: [
    [0.37, 0],
    [0.465, 1],
    [0.505, 1],
    [0.6, 0],
  ],
  raioNaTela: 0.42,
  pintada: 1.5,
  raios: 0.5,
};
// Com a tela em pé não há parede à esquerda dele: a sombra desce do alto, pela
// parede da direita (bem do alto, ela cairia no vão escuro da rua), menor.
const SOMBRA_EM_PE = {
  lado: [
    [0.405, 292],
    [0.545, 284],
  ],
  distancia: [
    [0.405, 0.6],
    [0.545, 0.25],
  ],
  tamanho: [
    [0.405, 0.75],
    [0.545, 1],
  ],
};
const estadoDaSombra = { forca: 0, lado: 0, distancia: 1, tamanho: 1, aberta: 0 };
export function sombraEm(p, formato = 16 / 9, semMovimento = false) {
  const s = estadoDaSombra;
  s.forca = SOMBRA.forca * suave5(trecho(p, SOMBRA.de, SOMBRA.de + SOMBRA.entra)) * (1 - suave5(trecho(p, SOMBRA.ate - SOMBRA.sai, SOMBRA.ate)));
  // Sem movimento, ela fica parada no fim do caminho e só entra e sai.
  const q = semMovimento ? SOMBRA.distancia[SOMBRA.distancia.length - 1][0] : p;
  const caminho = formato < 1 ? SOMBRA_EM_PE : SOMBRA;
  s.lado = chaves(caminho.lado, q);
  s.distancia = chaves(caminho.distancia, q);
  s.tamanho = chaves(caminho.tamanho, q);
  s.aberta = chaves(SOMBRA.aberta, p);
  return s;
}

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
//   vezes na velocidade máxima) e a gravação dele anda sozinha, em laço
//   ("corpo", abaixo).
// Com reduzir movimento, nada disso: a queda volta a ser só a da rolagem.
export const QUEDA_VIVA = {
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
  // O corpo no relógio (Braga, 2026-12-14: "sim, vá de A" e, rolando, "o de
  // 0,3"): a gravação dele, em laço, anda sozinha, como a cidade e a chuva. Ela
  // não tem história dentro (são 19 s da mesma queda), então não precisa da
  // rolagem; o que é história (onde ele está, o tombo, a luz, as mãos) segue
  // nela. "parado": o ritmo com a rolagem parada, em vezes o tempo real;
  // "ganho": quanto a rolagem acelera (por seção por segundo: a uma tela por
  // segundo, 0,75 a mais); "maximo" e "minimo": os tetos (negativo: rolando
  // para cima, o corpo anda para trás); "naLenta": o quanto as câmeras lentas
  // do roteiro seguram o corpo (0,5: no fundo delas, onde o mundo anda a um
  // quarto, o corpo anda a 0,625 do ritmo), dentro dos limites de "lenta".
  // (Até 2026-12-14 o instante da gravação era a posição da rolagem, e parado
  // ele só oscilava 0,12 s. Comparados no ?debug: 0,2, 0,3 e 0,45.)
  corpo: {
    parado: 0.3,
    ganho: 7.5,
    maximo: 1.7,
    minimo: -1.2,
    naLenta: 0.5,
    lenta: [0.5, 1.3],
  },
};
