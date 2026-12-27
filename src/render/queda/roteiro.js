// O roteiro da queda (docs/portfolio/queda/Plano da sessão 4.md, E2: a blocagem): o que a
// câmera e o tempo fazem em cada ponto da rolagem, em funções puras (sem
// three), como a coreografia do escolhido (scenes/queda-coreografia.js).
// scenes/queda.js desenha com elas. Os números são ponto de partida: quem
// acerta o tempo é o olho do Braga, na bancada.
//
// É um roteiro só, o que o Braga aprovou no portão da E2 (2026-12-14). O que
// foi comparado até lá e saiu na limpeza do portão (a câmera de base, com o
// olhar e a órbita; os efeitos de dolly zoom, bullet time e paralaxe; a
// câmera que mergulhava depois da passagem; a chuva em função da rolagem; a
// queda sem o relógio) está em docs/portfolio/Tentativas.md e na tag queda-e2 do Git.
//
// Quem o persegue é o Devorador (docs/portfolio/queda/Perseguidores.md), desde
// 2026-12-15: as curvas dele são DEVORADOR, CAMINHO, MORDIDA e ERRO_DA_TELA. Os de
// antes (os homens de terno, as mãos, a sombra da mão e as máscaras dos
// clarões), que o Braga reprovou, estão na tag queda-pronta do Git.
//
// Progresso de 0 a 1 na seção. Os planos, para quem lê e para o painel:
export const PLANOS = [
  { nome: 'P1 · O vazio', de: 0, ate: 0.1 },
  { nome: 'P2 · A luz antes dele', de: 0.1, ate: 0.18 },
  { nome: 'P3 · A passagem', de: 0.18, ate: 0.3 },
  { nome: 'P4 · A deriva', de: 0.3, ate: 0.42 },
  { nome: 'P5 · A falta', de: 0.42, ate: 0.52 },
  { nome: 'P6 · O corpo', de: 0.52, ate: 0.6 },
  { nome: 'P7 · A perseguição', de: 0.6, ate: 0.68 },
  { nome: 'P8 · O quase', de: 0.68, ate: 0.74 },
  { nome: 'P9 · A mordida', de: 0.74, ate: 0.8 },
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
// O mesmo, mas sem parar em cada chave: passa por elas na inclinação do caminho, sem nunca
// voltar atrás entre duas (Hermite monótona); só para na primeira e na última.
export function semParar(pontos) {
  const n = pontos.length - 1;
  const h = [];
  const d = [];
  for (let i = 0; i < n; i += 1) {
    h.push(pontos[i + 1][0] - pontos[i][0]);
    d.push((pontos[i + 1][1] - pontos[i][1]) / h[i]);
  }
  const m = pontos.map((_, i) =>
    i === 0 || i === n || d[i - 1] * d[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]),
  );
  return (p) => {
    if (p <= pontos[0][0]) return pontos[0][1];
    if (p >= pontos[n][0]) return pontos[n][1];
    let i = 0;
    while (p > pontos[i + 1][0]) i += 1;
    const u = (p - pontos[i][0]) / h[i];
    const v = 1 - u;
    return (1 + 2 * u) * v * v * pontos[i][1] + u * v * v * h[i] * m[i] + u * u * (3 - 2 * u) * pontos[i + 1][1] - u * u * v * h[i] * m[i + 1];
  };
}

// A lente, em graus (campo de visão vertical): aberta como a da cidade do
// original até o dono chegar; daí fecha devagar, com a ameaça, em dois
// movimentos longos que se encostam (uma pausa curta em 0,76, antes da
// mordida), até a luz dele no apagar. Em 0,65 ela está perto de 52° e em 0,71,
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
// docs/portfolio/aprendizado/Câmera do site e geometria.md, que também diz até onde a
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

// Os clarões marcados: { ponto, tipo }, o ponto da rolagem em que eles tocam (no
// relógio, dois golpes; scenes/queda.js). Só um: "raio", um relâmpago comum,
// como os de fundo da tempestade. (Os dois em preto e branco e o apagão saíram
// na segunda rodada: a silhueta no céu "não tinha pé nem cabeça", e os outros
// disputavam com a fera.)
export const CLAROES = [{ ponto: 0.33, tipo: 'raio' }];

// O agarrar no corpo dele (E3.2; o Braga escolheu rolando, em 2026-12-14:
// "pende, no relógio"). De "ponto" em diante ele está preso: o clipe dele
// pendendo (public/queda/escolhido-agarrado.glb: 5 s, do quadro em que o
// seguram até os membros assentarem) entra por cima do laço da queda.
// Ao cruzar o ponto, o clipe toca uma vez, no relógio, como os clarões: o
// peso de uma queda é o tempo dela, e a rolagem o esticaria ou encolheria.
// Voltando para antes do ponto, desfaz-se "volta" vezes mais depressa.
// "entra" e "sai": o tempo (s) da mistura com o laço, em curva; "pesa": até quanto ele
// cobre o laço (o resto segue vivo por baixo, quando o clipe acaba); "ritmo": quantas
// vezes o tempo real. O ponto é quando a boca tapa a fresta de onde vinha o ar: ele
// amolece à vista (em 0,80, até 2026-12-23, ela já o tinha escondido).
// Com reduzir movimento: a pose assentada entra em fusão ("fusaoParado", para
// os dois lados do ponto), sem tocar o clipe.
// (Comparados no ?debug e deixados de fora: o clipe preso à rolagem, 3 s por
// tela, que parava os membros no ar com a rolagem parada; e um tranco de mola
// no quadro ao ser agarrado.)
export const AGARRADO = {
  ponto: 0.645,
  entra: 1.5,
  sai: 0.7,
  pesa: 0.45,
  ritmo: 0.8,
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

// A luz dele abre na cidade de 0,37 a 0,65 ("aberta", de 0 a 1), até o raio e a
// força daqui, e os raios baixam. Nasceu com a sombra na parede (E3.3, em
// 2026-12-14: sombra só se vê em parede acesa) e fica sem ela: faz parte do
// cenário que o Braga aprovou. Desde 2026-12-23 dura mais (apagava de 0,505 a 0,60), com o sim
// dele: é a rua acesa que mostra o Devorador se arrastando pela fresta (entrada.js).
export const LUZ_NA_PAREDE = {
  aberta: [
    [0.37, 0],
    [0.465, 1],
    [0.59, 1],
    [0.65, 0],
  ],
  raioNaTela: 0.42,
  pintada: 1.5,
  raios: 0.5,
};

// O Devorador (docs/portfolio/queda/Perseguidores.md): onde está a boca dele, o tamanho e
// o que ela faz, em função da rolagem. O quadro é o da queda: +y é de onde ele
// vem (a câmera rola e o bicho rola junto: em 0,58 é o alto, em 0,86 é a
// esquerda), x é de lado, +z é para quem olha; a origem é o escolhido, e uma
// unidade tem o tamanho dele.
// - atras, lado, fundo: o meio do anel da boca em relação a ele;
// - olhar: o quanto a boca se vira para quem olha (graus; 0 é de perfil);
// - raio: o do anel;
// - petala e ponta: o quanto as torres da boca se afastam do eixo (graus;
//   negativo fecha). A pétala é a torre; a ponta é a que está presa nela, e
//   "alonga" é o quanto dela já saiu: aberta, a boca é uma coroa curta (torres
//   compridas e abertas viravam uma mão); elas só esticam para fechar;
// - fecha: o quanto a boca já fechou (a luz dele passa a sair pelas janelas);
// - existe: se ela está em cena.
// O tamanho dela é sempre o mesmo, do horizonte até ele: quem a faz crescer na
// tela é a distância (o Braga, 2026-12-15: "ele sempre foi grande, apenas estava
// longe"). Só ao fechar ela se aperta em volta dele.
// Os momentos: ele se arrasta pela fresta, no alto, entre as duas paredes acesas (0,45 a
// 0,55); força a passagem e a boca se vira para quem olha, abrindo aos poucos (até 0,64); a
// borda dela alcança o escolhido e se abre em volta dele (0,70); de boca aberta, e nada mais
// acontece (até 0,76); passa por cima dele e fecha de todo (0,76 a 0,82). Uma mordida só.
export const DEVORADOR = {
  atras: [[0.76, 0.7], [0.82, 0.62]],
  lado: [[0.7, 0.05], [0.8, 0]],
  fundo: [[0.755, -2.1], [0.82, -0.1]],
  olhar: [[0.75, 56], [0.825, 30]],
  raio: [[0.762, 1.5], [0.9, 0.95]],
  petala: [[0.545, -5], [0.59, 14], [0.64, 18], [0.7, 31], [0.735, 27], [0.757, 29], [0.816, 4]],
  ponta: [[0.55, -28], [0.6, -14], [0.64, -8], [0.71, 20], [0.745, 15], [0.757, 17], [0.824, -62]],
  alonga: [[0.74, 0.4], [0.812, 1]],
  fecha: [[0.77, 0], [0.82, 1]],
  // A luz dele na borda da boca enquanto ela vem (some na chegada, quando ele já está
  // dentro dela), e até onde as janelas dela já acenderam, da raiz para a ponta.
  aro: [[0.5, 0.3], [0.58, 1.3], [0.645, 1.5], [0.72, 0.35], [0.765, 0]],
  acende: [[0.6, 0], [0.705, 1]],
  existe: [[0.449, 0], [0.45, 1]],
};
// O caminho dela, dentro da rua: a trincheira estreita por onde ele cai. Ela nasce
// no fundo da fresta, no alto, de onde ele caiu, e desce por dentro no mesmo
// sentido da queda dele (Braga, 2026-12-15: "a fera não deve sair do absoluto
// nada"). As paredes a escondem de verdade (devorador.js, maisPerto): de longe só
// se vê o que a fresta deixa ver.
// (Na entrada, até 0,765, o caminho é outro, pelo meio da fresta, e volta a este aos poucos:
// entrada.js.)
// Cada ponto é [quanto acima dele, a que distância da câmera], no meio da rua, em
// unidades da cena, do mais perto ao mais longe. A rua se torce com a distância
// (cidade.js, TORCAO), e o caminho torce junto: lá no fundo ela já virou para
// outro lado, e o corpo some atrás das paredes.
// A curva chega na direção para onde a boca olha ("pescoco" é o quanto ela já vem
// nessa direção; "junta", onde começa a sair dela, na fração do caminho até o
// primeiro ponto). "torce": até quanto o caminho acompanha a torção da rua: depois
// que ela chegou, a rua segue torcendo, e o pescoço dobrava num raio menor que a
// grossura dele, com a garganta virando um buraco preto.
// O rabo fica preso lá no fundo, e a cabeça avança pela curva: é o pescoço que
// estica e cresce atrás dela, e é ele que diz o tamanho e a distância. "afina":
// nas últimas unidades da curva ele vira um fio.
// (Para mexer no da entrada, entrada.js, sem ir no escuro: material/queda/entrada/
// ver_caminho.py desenha a rua torcida e o corpo na tela, com os números de
// ENTRADA.caminho. Vale até 0,575, onde começa a volta para este.)
export const CAMINHO = {
  pontos: [[10, 16], [10.5, 23], [10.5, 28], [13, 36]],
  pescoco: 3,
  junta: 0.5,
  torce: 0.34,
  afina: 30,
  // Numa tela estreita (o celular em pé) os pontos ficam mais perto dele, na
  // proporção da tela até "menos": inteiro, o caminho saía pela esquerda, e a
  // cabeça só aparecia já em cima dele. "cabe" é o formato em que ele cabe
  // inteiro (largura sobre altura).
  cabe: 1.6,
  menos: 0.6,
};
// Quanto falta para ela chegar, em unidades, ao longo da curva. Entra depressa (0,46), quase
// espera entalada na fresta (perto de 0,54), força (0,57), espera de novo (0,60), agora perto,
// e avança até parar nele, em 0,70. São dois esforços: a uma tela por segundo não cabem mais.
// (A curva não para nas chaves: ela nunca fica parada no caminho.
// Parada, e depois o bote, era o defeito que o Braga reprovou nas mãos do gigante.)
const FALTA = semParar([[0.445, 22], [0.48, 13], [0.512, 10.3], [0.548, 9.4], [0.586, 6.5], [0.612, 5.3], [0.645, 3.2], [0.7, 0]]);
export const faltaEm = (p) => FALTA(p);
// O desabamento (cidade.js, morder):
// - ARRANCA: quanto os prédios em volta da boca se soltam e voam para dentro dela
//   (0 a 1);
// - ENGOLE: na engolida, até onde ela já levou a rua, em unidades da cena.
// (A rua abre para ela passar sozinha, na medida do corpo.)
const ARRANCA = [[0.585, 0], [0.7, 1]];
const ENGOLE = [[0.765, 0], [0.822, 52]];
// Onde a boca bate (o baque e a engolida, no relógio).
export const MORDIDA = 0.812;
// Onde ela pulsa, além da mordida: ao chegar, quando a boca se abre em volta dele. Só indo para a frente (devorador.js).
const PULSOS = [0.7];
// Daqui em diante não resta imagem: a cidade e a chuva nem se desenham.
export const ENGOLIU = 0.826;
// Depois do corte da luz (APAGAR) não sobra nada dele na tela: não se desenha.
export const DEVORADOR_SOME = 0.903;
const CURVAS_DO_DEVORADOR = Object.keys(DEVORADOR);
const bicho = { mira: 0, falta: 0, mordeu: false, pulsos: 0, arranca: 0, engole: 0 };
CURVAS_DO_DEVORADOR.forEach((nome) => {
  bicho[nome] = 0;
});
export function devoradorEm(p) {
  for (let i = 0; i < CURVAS_DO_DEVORADOR.length; i += 1) {
    const nome = CURVAS_DO_DEVORADOR[i];
    bicho[nome] = chaves(DEVORADOR[nome], p);
  }
  if (p > DEVORADOR_SOME) bicho.existe = 0;
  bicho.mordeu = p >= MORDIDA;
  bicho.pulsos = 0; // quantos já passaram
  for (let i = 0; i < PULSOS.length; i += 1) if (p >= PULSOS[i]) bicho.pulsos += 1;
  bicho.falta = faltaEm(p);
  bicho.arranca = chaves(ARRANCA, p);
  bicho.engole = chaves(ENGOLE, p);
  return bicho;
}

// A engolida na imagem (pos/erro.js): quanto o que resta já andou para a boca e até
// onde isso chega em volta dela, em alturas de tela, e o quanto as tiras se soltam.
// Até ali quem se desfaz é a rua (ARRANCA, acima). Da engolida (0,765) a ENGOLIU,
// corre tudo.
export const ERRO_DA_TELA = {
  puxa: [[0.765, 0], [ENGOLIU, 2.9]],
  alcance: [[0.76, 0.62], [ENGOLIU, 6]],
  rasga: [[0.5, 0], [0.69, 0.35], [0.765, 0.35], [ENGOLIU, 1]],
  solta: [[0.765, 0], [0.785, 1]], // a borda da tela, presa até a engolida
};
const erro = { ligado: false, puxa: 0, alcance: 1, rasga: 0, prende: 1 };
export function erroEm(p) {
  erro.ligado = p > ERRO_DA_TELA.puxa[0][0] && p < ENGOLIU;
  erro.puxa = chaves(ERRO_DA_TELA.puxa, p);
  erro.alcance = chaves(ERRO_DA_TELA.alcance, p);
  erro.rasga = chaves(ERRO_DA_TELA.rasga, p);
  erro.prende = 1 - chaves(ERRO_DA_TELA.solta, p);
  return erro;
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
  // (O giro do corpo está na gravação, onde os membros o sentem: aqui fica só um resto, no
  // tempo dele, "giroPeriodo". "balancoPeriodo" é também o da brasa, que as pílulas continuam.)
  balanco: { x: 0.1, y: 0.14, giro: 1.5, volta: 2.5, arco: 1.5 },
  balancoPeriodo: 2.3,
  giroPeriodo: 3.2,
  balancoComVento: 1.8,
  // O corpo no relógio (Braga, 2026-12-14: "sim, vá de A" e, rolando, "o de
  // 0,3"): a gravação dele, em laço, anda sozinha, como a cidade e a chuva. Ela
  // não tem história dentro (são 18,5 s da mesma queda), então não precisa da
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
    rajada: 0.45,
    rajadaPeriodo: 5,
    ganho: 7.5,
    maximo: 1.7,
    minimo: -1.2,
    naLenta: 0.5,
    lenta: [0.5, 1.3],
  },
};
