// Roteiro de cor (B1, decidido): um momento de cor para cada seção, como nos
// filmes de referência, em vez de uma paleta só para o site inteiro.
//
//   hero      Código fonte             a única esperança: luz verde do código no vazio
//   projetos  Construto branco         o arquivo das máquinas: estéril, quase sem cor
//   corredor  Máquinas no gelo         frio, fundo, infinito; colossos no escuro
//   queda     Batalha final na chuva   a cidade sob chuva; o escolhido é a única luz verde
//   pilulas   Escuro neutro            o gigante no escuro: cinza como as pranchas; só as pílulas têm cor
//
// Cada paleta tem cinco camadas de luz e matéria, da que cobre mais a tela
// para a que cobre menos:
//   sombra     a base quase preta (~40%)
//   atmosfera  a névoa, a chuva, a poeira: tinge o fundo e o que está longe (~25%)
//   recorte    a luz que desenha as bordas e as superfícies molhadas (~15%)
//   brilho     o que acende e vaza ao redor (bloom) (~12%)
//   pico       o ponto mais forte, quase branco (~5%)
// A paleta clara (construto) troca as camadas por fundo, superfície, luz,
// oclusão e contorno, porque ali a profundidade vem das sombras de contato.
//
// Código fonte, Construto e Batalha final vieram do Gemini, pedidos a partir
// dos filmes (não medidos nos frames); Máquinas no gelo e o Mundo real
// escurecido foram ajustados aqui, a pedido. Todas seguem a regra do site:
// sem roxo, vermelho e azul fortes só nas pílulas, sombras quase pretas. As
// outras paletas testadas (Linha de montagem, Fornalha, Cidade das Máquinas,
// Tempestade de poeira, Vapor e amarelo-ácido, Tempestade e bioluminescência)
// estão no histórico do roteiro do projeto.
//
// "grade" é a correção de cor do pós-processamento (pos/cadeia.js) enquanto
// a seção está na tela:
//   exposicao   multiplica a luz da imagem inteira (1 = como está)
//   saturacao   0 = cinza, 1 = como está
//   sombras     [cor, força] tinge as partes escuras com essa cor
//   luzes       [cor, força] tinge as partes claras
//   vinheta     escurece os cantos, de 0 a 1
//   brilho      força do bloom em volta do que passa do branco

// Constantes do site, iguais em qualquer seção.
export const VERDE_CODIGO = '#00d639'; // a assinatura do código e o escolhido
export const PILULA_VERMELHA = '#d11417'; // as duas são as da luz delas na cena (VERMELHA e AZUL, em render/scenes/pilulas.js)
export const PILULA_AZUL = '#1f4fd8';

export const PALETAS = {
  codigo: {
    titulo: 'Código fonte',
    obra: 'Matrix',
    cores: { sombra: '#010703', atmosfera: '#072410', recorte: '#00d639', brilho: '#7cff9e', pico: '#d8ffe3' },
    grade: { exposicao: 1, saturacao: 1, sombras: ['#072410', 0.6], luzes: ['#7cff9e', 0.2], vinheta: 0.5, brilho: 0.9 },
  },
  construto: {
    titulo: 'Construto branco',
    obra: 'Matrix',
    clara: true,
    // Fundo branco puro e sem vinheta, como o original (B5: medido 250 a 255).
    cores: { fundo: '#ffffff', superficie: '#e6eae8', luz: '#ffffff', oclusao: '#b8c0bc', contorno: '#7e8782' },
    grade: { exposicao: 1, saturacao: 0.6, sombras: ['#b8c0bc', 0.3], luzes: ['#ffffff', 0], vinheta: 0, brilho: 0.4 },
  },
  gelo: {
    titulo: 'Máquinas no gelo',
    obra: 'proposta própria',
    cores: { sombra: '#020407', atmosfera: '#081116', recorte: '#56707c', brilho: '#9ff0e4', pico: '#e3f4f7' },
    grade: { exposicao: 0.9, saturacao: 0.7, sombras: ['#081116', 0.55], luzes: ['#e3f4f7', 0.1], vinheta: 0.65, brilho: 0.9 },
  },
  chuva: {
    titulo: 'Batalha final na chuva',
    obra: 'Matrix Revolutions',
    cores: { sombra: '#030604', atmosfera: '#132219', recorte: '#6f9a7e', brilho: '#b9f3c9', pico: '#e8fff0' },
    grade: { exposicao: 1, saturacao: 0.8, sombras: ['#132219', 0.6], luzes: ['#b9f3c9', 0.25], vinheta: 0.55, brilho: 0.85 },
  },
  real: {
    titulo: 'Mundo real, escurecido',
    obra: 'Matrix',
    // O pico original era uma faísca vermelha (#ff4d2e): saiu, porque o
    // vermelho é das pílulas. Mais escura que a do Gemini: a realidade depois
    // do despertar é fria e quase sem luz em volta das mãos.
    cores: { sombra: '#030508', atmosfera: '#0e171d', recorte: '#46596a', brilho: '#8eaebe', pico: '#d4e3ea' },
    grade: { exposicao: 0.85, saturacao: 0.9, sombras: ['#0e171d', 0.5], luzes: ['#8eaebe', 0.1], vinheta: 0.7, brilho: 0.9 },
  },
  neutro: {
    titulo: 'Escuro neutro',
    obra: 'proposta própria',
    // A do gigante no escuro (E5 das pílulas, escolhida pelo Braga em
    // 2026-12-21: "B"): sem tingir nem escurecer, porque a cor da cena já é a
    // das pranchas aprovadas (o vazio e as linhas da varredura, em
    // scenes/pilulas.js). Só o brilho fica, como na "real".
    cores: { sombra: '#040505', atmosfera: '#0e1110', recorte: '#5c6260', brilho: '#a9b0ae', pico: '#e6eae8' },
    grade: { exposicao: 1, saturacao: 1, sombras: ['#ffffff', 0], luzes: ['#ffffff', 0], vinheta: 0, brilho: 0.9 },
  },
};

// A paleta de cada seção. Uma lista por seção, para voltar a comparar opções
// no painel ?debug se for preciso; a primeira é a que vale.
export const OPCOES_CORES = {
  hero: ['codigo'],
  projetos: ['construto'],
  corredor: ['gelo'],
  queda: ['chuva'],
  pilulas: ['neutro', 'real'],
};

// A paleta de uma seção: a escolhida, se for uma das opções dela, ou a primeira.
export function paletaDaSecao(secao, escolhida) {
  const opcoes = OPCOES_CORES[secao] ?? [];
  const nome = opcoes.includes(escolhida) ? escolhida : opcoes[0];
  return nome ? { nome, ...PALETAS[nome] } : null;
}
