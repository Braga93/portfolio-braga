// Estado compartilhado da página. É enviado ao worker uma vez por quadro,
// então guarda só números e booleanos (nada de objetos do DOM).

export const estado = {
  scroll: {
    progresso: 0, // 0 no topo, 1 no fim da página
    posicao: 0, // em pixels
    velocidade: 0, // pixels por segundo; positivo descendo, negativo subindo
    direcao: 0, // última direção: 1 descendo, -1 subindo, 0 antes do primeiro scroll
    secao: -1, // índice da seção ativa ([data-secao]), -1 se nenhuma
    progressoSecao: 0, // 0 a 1 dentro da seção ativa
    progressoSecoes: [], // 0 a 1 para cada seção, na ordem do HTML
    transicoes: [], // 0 a 1 para cada passagem entre uma seção e a seguinte
    telas: 0, // a posição em alturas de tela
    toposTelas: [], // o topo de cada seção, em alturas de tela
  },
  ponteiro: {
    x: 0, // -1 (esquerda) a 1 (direita)
    y: 0, // -1 (baixo) a 1 (cima), mesma convenção do Three.js
    vx: 0, // unidades por segundo, suavizado
    vy: 0,
    velocidade: 0, // módulo de (vx, vy)
    dentro: false, // o cursor está sobre a página
    toque: false, // a última entrada foi toque
    pressionado: false,
  },
  reduzirMovimento: false,
  // Num celular que pede menos movimento (render-bridge.js): tudo vive, sem clarão, sem tremor e sem balanço de câmera.
  calmo: false,
  // A história das pílulas, que anda no relógio do worker (render/pilulas/gatilho.js): { frase: a do fim da queda
  // está acesa; some: em quantos segundos ela apaga; assenta: a página pode ir sozinha para o fim }. null: não há.
  historia: null,
  projetoAberto: -1, // a sala aberta (scripts/sala.js), -1 = nenhuma
  salaMaior: false, // a foto do meio ampliada, quase da tela inteira
  capas: [], // a foto em que o carrossel de cada projeto parou (scripts/sala.js); não volta a 0 depois da última
};
