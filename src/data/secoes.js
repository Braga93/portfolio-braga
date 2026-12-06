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
// - hero (intro): como a abertura do original, o nome com "// portfólio" e o
//   ano embaixo, à esquerda, e a frase à direita, os dois no meio da altura;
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
      rotulo: '// portfólio',
      ano: '©2026',
      frase: 'Desenvolvedor. Sites e experiências em 3D para a web, construídos peça por peça.',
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
        texto:
          'Trato cada projeto como uma máquina: cada peça no lugar, cada movimento com um motivo, até tudo funcionar sozinho.',
      },
    ],
  },
  {
    nome: 'queda',
    // Longa: primeiro só a cidade, depois a entrada do escolhido e dos clones,
    // sem pressa.
    // 1100 = a altura que o Braga escolheu no teste da F0b (2026-12-02), entre
    // 1000, 1100, 1300 e 1500. Como a queda é a última seção, o progresso dela
    // leva a altura menos uma tela: 10 telas de rolagem. Antes levava 7,5
    // (910vh menos a 1,6 tela do despertar), então a cidade passa a 75% da
    // velocidade de antes.
    altura: '1100vh',
    // A cortina do corredor para a cidade, como no original (ver o corredor).
    transicao: 0.92,
    blocos: [
      {
        canto: 'superior-esquerdo',
        titulo: 'A queda',
        texto:
          'Um mundo pós-apocalíptico, completamente dominado por máquinas. Resta apenas uma única esperança para a humanidade.',
      },
      { canto: 'inferior-direito', titulo: 'E esta esperança está morta' },
    ],
  },
];

// As pílulas estão fora do site por enquanto (decisão de 2026-12-02,
// docs/Decisões.md): a queda é a última seção, e o portal dela é o fim do
// site. A cena (scenes/pilulas.js) e a transição (transicoes/despertar.js)
// continuam guardadas; para voltar, esta seção entra de novo no fim de SECOES.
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

export const NOMES_SECOES = SECOES.map(({ nome }) => nome);
