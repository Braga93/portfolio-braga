// As seções de scroll da página inicial, uma para cada etapa do mapa do site.
// O preloader e o menu não são seções de scroll. O `nome` liga a seção à cena
// do worker (src/render/scenes/gerenciador.js), que monta uma cena para cada
// nome desta lista, em qualquer página que o site abra primeiro. A altura dá o
// tamanho do scroll de cada cena.
//
// Textos (B1): cada seção tem blocos de texto presos num canto da tela enquanto
// ela passa (canto: inferior-esquerdo, inferior-direito, superior-esquerdo,
// superior-direito ou cena). O título de cada bloco se embaralha ao
// entrar na tela. Desde 2026-12-06 (pedido do Braga), o arranjo e a tipografia
// seguem o original; as palavras são do Braga:
// - hero (intro): como a abertura do original, o nome com uma linha
//   embaixo, à esquerda, e a frase à direita, os dois no meio da altura;
// - corredor: o bloco "sobre" do original (canto "cena"): preso à tela, a 72 px
//   da esquerda, sobe com a rolagem e é cortado pela cortina para a cidade
//   (scripts/textos.js), com o trilho tracejado e as duas setas ao lado.
// São rascunhos propostos pelo assistente, para o Braga ajustar; o texto da queda
// é do próprio Braga.

// A abertura do corredor, como no original (render-app: hL e Us, lidos com a
// permissão do autor; material/medicao/b6-original-dados.md): depois do último
// projeto de frente, o carrossel segue girando no mesmo passo (um painel por
// tela) por "linear" telas; aí o painel do corredor se abre, e o giro que falta
// (0,4 painel) se espalha por "abrir" telas, freando (1 − (1 − x)^desacelera).
// Com desacelera = abrir/0,4, a velocidade não muda na emenda. A abertura do
// painel segue a mesma curva, amortecida no tempo (amortecer, por segundo).
// A saída do hero, como no original (Us e td): o carrossel gira no passo de
// um painel por tela desde o começo, e o painel do hero fecha nas primeiras
// "fechar" telas, em linha reta; ao fechar, a abertura mostrada é amortecida
// no tempo (amortecer, por segundo); ao abrir (rolando para cima), não.
export const SAIDA_HERO = { fechar: 0.4, amortecer: 8 };

export const ABERTURA_CORREDOR = { linear: 0.6, abrir: 1.6, giro: 0.4, desacelera: 4, amortecer: 8 };

export const SECOES = [
  {
    nome: 'hero',
    // Uma tela só: como no original, rolar já gira o carrossel (sem tela parada).
    altura: '100vh',
    intro: {
      nome: 'Braga',
      // A assinatura do Braga e a frase que ele escolheu em 2026-12-24. O fim dela adapta a fala de Morpheus que vem
      // antes da escolha das pílulas, e conversa com "Abra os olhos", no fim da queda (docs/portfolio/Conteúdo do site.md).
      rotulo: '// condenado à perfeição',
      frase: 'Full stack dev. Sites e design feitos só para você. Explicar não basta: veja com os próprios olhos.',
    },
  },
  // Os painéis vêm de src/data/projetos.js.
  // 3 telas para os painéis (um por tela) mais a abertura do corredor.
  { nome: 'projetos', altura: '520vh', titulo: 'Projetos selecionados', comProjetos: true },
  {
    nome: 'corredor',
    // Como no original (material/medicao/b6-original-dados.md, fase 1): 1,18
    // tela de rolagem do começo da cena até a cortina para a cidade, e a cortina
    // em 0,92 (a transicao da queda). A câmera desce do alto dos braços até a
    // esteira enquanto se rola.
    altura: '210vh',
    // A abertura, vinda dos projetos (ABERTURA_CORREDOR): 2,2 telas.
    transicao: ABERTURA_CORREDOR.linear + ABERTURA_CORREDOR.abrir,
    blocos: [
      {
        canto: 'cena',
        trilho: true,
        titulo: 'Sobre',
        // Do Braga (2026-12-24), com a grafia corrigida.
        texto:
          'Em um mundo repleto de sites feitos por “robôs”, eu procuro me destacar. Afinal, de que adianta ser absoluto quando se pode ser superior?',
      },
    ],
  },
  {
    nome: 'queda',
    // Longa: primeiro só a cidade, depois a entrada do escolhido e dos clones,
    // sem pressa.
    // 10 telas de rolagem para o progresso da queda, a medida que o Braga
    // escolheu no teste da F0b (2026-12-02), entre 9, 10, 12 e 14. O progresso
    // de uma seção leva a altura menos a transição da seguinte ou, na última
    // seção, menos uma tela: a queda é a última, e são 1100vh. Com as pílulas
    // depois dela, seriam 1160vh (a altura menos a 1,6 tela do despertar).
    altura: '1100vh',
    // A cortina do corredor para a cidade, como no original (ver o corredor).
    transicao: 0.92,
    // O que a cena conta, para quem usa leitor de tela (o canvas é escondido
    // dele). Rascunho do assistente (E4, 2026-12-15), só com o que a cena mostra: o
    // Braga ajusta as palavras.
    descricao:
      'Cena: à noite, entre prédios e chuva, um homem cai de costas, desacordado. Ele é a única luz da cidade, verde. Do alto, pela mesma fresta entre os prédios por onde ele cai, desce uma criatura imensa, uma serpente feita de prédios: ela arranca a rua, engole os prédios inteiros e, por fim, o engole. Lá dentro a luz dele pulsa três vezes e apaga. No escuro fica só uma brasa.',
    // "de" e "ate": o trecho do progresso da seção em que o bloco fica na
    // tela (scripts/textos.js); sem eles, a seção inteira. Desde 2026-12-13
    // (decisão D3 do Plano da sessão 4): a abertura sai quando o primeiro
    // clarão cai, e a frase do fim só entra quando a luz dele apaga. Antes os
    // dois ficavam a seção inteira, e a frase entregava o fim.
    blocos: [
      {
        canto: 'superior-esquerdo',
        titulo: 'A queda',
        texto:
          'Um mundo pós-apocalíptico, completamente dominado por máquinas. Resta apenas uma única esperança para a humanidade.',
        ate: 0.3,
      },
      // O fim: um dos FINAIS, abaixo (o que está no site, ou o de ?fim=a, b ou c).
      { canto: 'registro', fim: 'b', titulo: 'Nenhum sinal de vida.', de: 0.93 },
      { canto: 'olhos', fim: 'c', titulo: 'Abra os olhos', de: 0.935 },
    ],
  },
];

// O fim da queda, em teste (2026-12-15). O Braga tirou a frase "E esta esperança está
// morta", montada com as letras que o Devorador comia do topo: "ficou bem clichê e
// esteticamente feio, ficou imaturo comparado ao resto do site". Três caminhos, para ele
// escolher rolando, com ?fim= no endereço (docs/portfolio/queda/Fim da queda.md):
//   a  o silêncio: nenhum texto, só a brasa no escuro;
//   b  o registro: uma linha fria, como a leitura de um aparelho;
//   c  "Abra os olhos": a brasa ilumina o texto; é a ponte para as pílulas.
// Escolhido um, os outros saem daqui, do CSS e de scripts/textos.js.
export const FIM_DA_QUEDA = 'c';

// As pílulas estão fora do site (decisão de 2026-12-02, docs/portfolio/Decisões.md).
// Voltaram por um dia em 2026-12-13, pela decisão D2 do Plano da sessão 4, e o
// Braga as tirou de novo no mesmo dia: o fim só entra no final do projeto, e o
// portal atrapalha enquanto a queda não está pronta. A queda é a última seção.
// A cena (scenes/pilulas.js) e a transição (transicoes/despertar.js) continuam
// guardadas; para voltar, esta seção entra de novo no fim de SECOES, a queda
// passa a 1160vh e COM_FIM, em render/cidade/cidade.js, volta a true.
export const SECAO_PILULAS = {
  nome: 'pilulas',
  altura: '250vh',
  // A transição que entra aqui (o despertar) dura 1,6 tela de scroll, e não
  // uma: a chuva de código que vem do portal da cidade e as pílulas
  // surgindo. Eram 2,5 com o preto engolindo a tela, que o portal substituiu
  // (o resto ficou no mesmo passo).
  transicao: 1.6,
  blocos: [
    {
      canto: 'inferior-esquerdo',
      titulo: 'Contato',
      texto: 'Pílula vermelha ou pílula azul. A escolha é sua.',
    },
  ],
};

// As pílulas em teste, a E5 da entrada do gigante (docs/portfolio/pilulas/Roteiro da entrada.md, 2026-12-21):
// só com ?pilulas no endereço a seção entra depois da queda, criada na página por scripts/scroll.js. A
// página publicada não muda, e a queda continua a última seção. Com uma tela de passagem, a queda rola
// o mesmo que hoje (1100vh menos uma tela, como na última seção). Sem texto: os blocos das pílulas são
// da E6.
export const SECAO_PILULAS_EM_TESTE = { nome: 'pilulas', altura: '200vh', transicao: 1 };

// A passagem da queda para as pílulas, corrigida em 2026-12-21. O Braga pediu que a passagem não se
// sinta, com uma brasa só: a da queda, que vira o olho do gigante. O relógio das pílulas começa quando o
// gatilho manda, e a imagem delas, nesse começo, é a do fim da queda (render/transicoes/brasa.js e
// scenes/pilulas.js).
// Desde 2026-12-23, "A frase acende os óculos": da luz dele apagada aos óculos acesos eram 12,7 s para quem parava
// ali, e o escuro parecia o fim do site; agora são 2,3 s. Em segundos, desde que só resta a brasa e a história
// começa (render/pilulas/gatilho.js): a frase do fim ("Abra os olhos") fica acesa de "de" a "ate", clareia em
// "clareia" e some em "some" (scripts/textos.js); em "entra" começa o relógio das pílulas; e em "olho" os óculos
// começam a acender, com a frase ainda na tela.
export const PASSAGEM_PARA_AS_PILULAS = { frase: { de: 0.3, clareia: 1.2, ate: 3.2, some: 0.8 }, entra: 1, olho: 2 };

// A linha de crédito ao Dominik Fojcik no pé da última seção (pages/index.astro).
// É a condição dele para a cópia: o crédito no fim do site. O Braga mandou
// tirá-la por enquanto em 2026-12-13 ("tirar os créditos completamente por
// enquanto": os créditos entram só no final do projeto, quando ele pedir).
// Antes de publicar o site como pronto, isto volta a true.
export const CREDITO_NO_FIM = false;

export const NOMES_SECOES = SECOES.map(({ nome }) => nome);
