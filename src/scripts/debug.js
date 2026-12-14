// Painel de depuração, aberto com ?debug na URL.
// Mostra o estado como o worker o recebeu, não como a página o tem,
// para provar que o caminho página → worker funciona.
// Também tem atalhos para pular direto a uma seção ou transição e a um ponto
// do progresso dela, botões para ligar e desligar os passos do pós e, para o
// roteiro de cor (data/cores.js), a paleta de cada seção. A escolha das
// paletas fica guardada neste navegador e volta na próxima carga com ?debug.
// Por último, as opções de teste das cenas (OPCOES_CENAS), também guardadas,
// e o que as cenas medem: na queda, os golpes de clarão por segundo.

import { OPCOES_CORES, PALETAS } from '../data/cores.js';

// Opções de teste das cenas: uma linha de botões cada, um por valor. A cena
// recebe { [chave]: valor } (render/scenes/gerenciador.js, ajustarCena). Com
// "passageira", a escolha não fica guardada: vale até recarregar.
const OPCOES_CENAS = [
  {
    // Prende o clarão da queda no pico, para a captura sair igual em toda
    // rodada (docs/queda/Plano da queda.md, "Orçamentos e testes").
    cena: 'queda',
    chave: 'clarao',
    rotulo: 'clarão',
    passageira: true,
    valores: [
      ['solto', 'solto'],
      ['preso', 'preso no pico'],
    ],
  },
  {
    // A peça dele na queda (A última luz, Q3): a gravação 3D ou o atlas de antes.
    cena: 'queda',
    chave: 'escolhido',
    rotulo: 'escolhido',
    valores: [
      ['3d', '3D'],
      ['atlas', 'atlas'],
    ],
  },
  {
    // A luz dele na cidade e os raios (A última luz, Q2), para comparar.
    cena: 'queda',
    chave: 'luz',
    rotulo: 'luz dele',
    valores: [
      ['ligada', 'ligada'],
      ['desligada', 'desligada'],
    ],
  },
  {
    // O tom da queda (docs/queda/Plano da sessão 4.md, E1): no escuro, só com
    // a luz dele (o padrão desde 2026-12-13), ou a cidade como era antes, para
    // comparar e medir.
    cena: 'queda',
    chave: 'tom',
    rotulo: 'tom',
    valores: [
      ['novo', 'novo (escuro)'],
      ['antigo', 'antigo'],
    ],
  },
  {
    // A blocagem da queda (Plano da sessão 4, E2): a câmera nova e a câmera
    // lenta do roteiro (o padrão desde 2026-12-14), ou a queda de antes, para
    // comparar.
    cena: 'queda',
    chave: 'blocagem',
    rotulo: 'blocagem',
    valores: [
      ['ligada', 'ligada (padrão)'],
      ['desligada', 'desligada (antes)'],
    ],
  },
  {
    // O efeito de mudança de perspectiva (a D1 reformulada; só com a blocagem
    // ligada): as curvas de cada um estão em render/queda/roteiro.js, EFEITOS.
    cena: 'queda',
    chave: 'efeito',
    rotulo: 'efeito (com a blocagem)',
    valores: [
      ['tudo', 'os dois (padrão)'],
      ['tudoAntes', 'os dois, como antes (a curva da câmera e ele entrando em pé)'],
      ['acompanha', 'câmera acompanha'],
      ['ar', 'chuva segue a queda'],
      ['nenhum', 'nenhum'],
    ],
  },
  {
    // O corpo dele depois do tombo (Plano da sessão 4, decisão D1; Braga,
    // 2026-12-14): preso à cidade, ele não gira e a câmera o põe em pé no fim
    // (o padrão); deitado na tela até o fim e os 270° ficam só para comparar.
    // (A chave era "giro": trocou de nome para a escolha guardada de antes não
    // esconder o padrão novo.)
    cena: 'queda',
    chave: 'corpo',
    rotulo: 'corpo dele',
    valores: [
      ['cidade', 'segue a queda, termina em pé (padrão)'],
      ['costas', 'deitado até o fim (antes)'],
      ['gira', 'gira 270° (antes)'],
    ],
  },
  {
    // A queda no relógio (a abordagem nova de 2026-12-14; QUEDA_VIVA, em
    // render/queda/roteiro.js): a cidade passa por ele sem parar, e a rolagem
    // acelera a queda. "constante": sem o acelerador. "parada": a de antes.
    cena: 'queda',
    chave: 'viva',
    rotulo: 'a cidade passa',
    valores: [
      ['rolagem', 'sim, e a rolagem acelera (padrão)'],
      ['constante', 'sim, sempre igual'],
      ['desligada', 'não (antes)'],
    ],
  },
  {
    // As mãos (as figuras, a sombra, os clarões marcados, o apagar e a brasa).
    // Ficaram desligadas enquanto o Braga julgava só a queda (2026-12-14) e
    // voltaram no mesmo dia, com a queda aprovada.
    cena: 'queda',
    chave: 'maos',
    rotulo: 'mãos',
    valores: [
      ['ligadas', 'ligadas (padrão)'],
      ['desligadas', 'desligadas (só a queda)'],
    ],
  },
  {
    // O arranjo das figuras paradas (Plano da sessão 4, decisão D9): os
    // quadros-chave do sino, de um lado só (o padrão), ou as três pranchas da Q1.
    cena: 'queda',
    chave: 'figuras',
    rotulo: 'figuras',
    valores: [
      ['sino', 'sino'],
      ['fiel', 'fiel (Q1)'],
    ],
  },
  {
    // O tamanho dele na tela (com as silhuetas do clarão): a escolha da Q3.
    cena: 'queda',
    chave: 'tamanho',
    rotulo: 'tamanho',
    valores: [
      ['2', '2×'],
      ['2.5', '2,5×'],
      ['3', '3×'],
      ['3.5', '3,5×'],
      ['4', '4×'],
    ],
  },
];

export const debugAtivo = new URLSearchParams(window.location.search).has('debug');

let painel;
let texto;
let nomes = [];
let botoesSecao = [];
let secao; // deslizador da seção ativa
let botoesTransicao = [];
let transicao; // deslizador da transição escolhida
let transicaoEscolhida = 0;
// Passos do pós-processamento que o painel liga e desliga, e o estado deles
// como o worker informou por último.
const PASSOS_POS = ['brilho', 'cor', 'tv', 'rastro'];
let botoesPos = [];
let estadoPos = {};
// Botões das paletas, por seção: [{ secao, nome, botao }].
let botoesCores = [];
// Botões das opções das cenas: [{ cena, chave, valor, botao }].
let botoesOpcoes = [];
// A revisão da Q1 de "A última luz" (revisao-q1.js), só no npm run dev.
let revisaoQ1 = null;

const CHAVE_CORES = 'debug-cores';
const CHAVE_OPCOES = 'debug-opcoes';

// As opções escolhidas no painel, por cena, guardadas neste navegador (só com ?debug).
export function opcoesGuardadas() {
  if (!debugAtivo) return {};
  try {
    return JSON.parse(localStorage.getItem(CHAVE_OPCOES)) ?? {};
  } catch {
    return {};
  }
}

function guardarOpcao(cena, chave, valor) {
  const todas = opcoesGuardadas();
  try {
    localStorage.setItem(CHAVE_OPCOES, JSON.stringify({ ...todas, [cena]: { ...todas[cena], [chave]: valor } }));
  } catch {
    // Sem armazenamento: a escolha vale até recarregar.
  }
}

// As paletas escolhidas no painel, guardadas neste navegador (só com ?debug).
export function coresGuardadas() {
  if (!debugAtivo) return {};
  try {
    return JSON.parse(localStorage.getItem(CHAVE_CORES)) ?? {};
  } catch {
    return {};
  }
}

function guardarCor(secao, nome) {
  try {
    localStorage.setItem(CHAVE_CORES, JSON.stringify({ ...coresGuardadas(), [secao]: nome }));
  } catch {
    // Sem armazenamento (janela anônima, por exemplo): a escolha vale até recarregar.
  }
}

const n = (valor, casas = 3) => (Number.isFinite(valor) ? valor.toFixed(casas) : '—');

function criarBotoes(rotulos, aoClicar) {
  const linha = document.createElement('div');
  linha.className = 'debug-botoes';
  const botoes = rotulos.map((rotulo, i) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = rotulo;
    botao.setAttribute('aria-pressed', 'false');
    botao.addEventListener('click', () => aoClicar(i));
    linha.append(botao);
    return botao;
  });
  return { linha, botoes };
}

function criarDeslizador(rotuloTexto, aoMover) {
  const rotulo = document.createElement('label');
  const valor = document.createElement('span');
  valor.textContent = '0.00';
  const entrada = document.createElement('input');
  entrada.type = 'range';
  entrada.min = '0';
  entrada.max = '1';
  entrada.step = '0.01';
  entrada.value = '0';
  entrada.addEventListener('input', () => aoMover(Number(entrada.value)));
  rotulo.append(rotuloTexto, entrada, valor);
  return { rotulo, entrada, valor };
}

// Atualiza um deslizador sem brigar com ele enquanto é arrastado.
function mostrarValor(deslizador, valor) {
  if (!deslizador.entrada.matches(':active')) deslizador.entrada.value = String(valor);
  deslizador.valor.textContent = n(valor, 2);
}

// Uma linha de botões por seção, um para cada paleta que ela pode usar; numa
// seção de uma paleta só, o botão apenas mostra qual é.
function criarLinhasCores(escolherCor) {
  const bloco = document.createElement('div');
  bloco.className = 'debug-cores';
  botoesCores = [];
  nomes.forEach((secao) => {
    const opcoes = OPCOES_CORES[secao] ?? [];
    if (!opcoes.length) return;
    const linha = criarBotoes(
      opcoes.map((nome) => PALETAS[nome].titulo),
      (i) => {
        guardarCor(secao, opcoes[i]);
        escolherCor(secao, opcoes[i]);
      },
    );
    const rotulo = document.createElement('span');
    rotulo.textContent = `cor ${secao}`;
    linha.linha.prepend(rotulo);
    linha.botoes.forEach((botao, i) => {
      botao.title = PALETAS[opcoes[i]].obra;
      botoesCores.push({ secao, nome: opcoes[i], botao });
    });
    bloco.append(linha.linha);
  });
  return bloco;
}

// Uma linha de botões por opção de teste das cenas que existem nesta página.
function criarLinhasOpcoes(escolherOpcao) {
  const bloco = document.createElement('div');
  bloco.className = 'debug-opcoes';
  botoesOpcoes = [];
  OPCOES_CENAS.filter(({ cena }) => nomes.includes(cena)).forEach(({ cena, chave, rotulo, valores, passageira }) => {
    const linha = criarBotoes(
      valores.map(([, texto]) => texto),
      (i) => {
        if (!passageira) guardarOpcao(cena, chave, valores[i][0]);
        escolherOpcao(cena, { [chave]: valores[i][0] });
      },
    );
    const titulo = document.createElement('span');
    titulo.textContent = `${cena}: ${rotulo}`;
    linha.linha.prepend(titulo);
    linha.botoes.forEach((botao, i) => botoesOpcoes.push({ cena, chave, valor: valores[i][0], botao }));
    bloco.append(linha.linha);
  });
  return bloco;
}

function criarControles(irPara, irParaTransicao, alternarPasso, escolherCor, repetirIntro, escolherOpcao) {
  const controles = document.createElement('div');
  controles.className = 'debug-controles';

  // Cada seção abre no começo; o deslizador move dentro da seção ativa.
  const linhaSecoes = criarBotoes(nomes, (i) => irPara(i, 0));
  botoesSecao = linhaSecoes.botoes;
  secao = criarDeslizador('seção', (valor) => {
    const ativa = botoesSecao.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
    irPara(Math.max(ativa, 0), valor);
  });

  // Cada transição abre no meio; o deslizador move na última escolhida
  // ou na que estiver acontecendo.
  const pares = nomes.slice(1).map((nome, i) => `${nomes[i]}→${nome}`);
  const linhaTransicoes = criarBotoes(pares, (i) => {
    transicaoEscolhida = i;
    irParaTransicao(i, 0.5);
  });
  botoesTransicao = linhaTransicoes.botoes;
  transicao = criarDeslizador('transição', (valor) => irParaTransicao(transicaoEscolhida, valor));

  // Passos do pós: cada botão liga ou desliga o seu.
  const linhaPos = criarBotoes(
    PASSOS_POS.map((nome) => `pós: ${nome}`),
    (i) => alternarPasso(PASSOS_POS[i], !estadoPos[PASSOS_POS[i]]),
  );
  botoesPos = linhaPos.botoes;

  controles.append(
    linhaSecoes.linha,
    secao.rotulo,
    linhaTransicoes.linha,
    transicao.rotulo,
    linhaPos.linha,
    criarBotoes(['repetir a introdução'], () => repetirIntro()).linha,
    criarLinhasCores(escolherCor),
    criarLinhasOpcoes(escolherOpcao),
  );
  return controles;
}

export function criarPainelDebug({
  nomesSecoes = [],
  irPara = () => {},
  irParaTransicao = () => {},
  alternarPasso = () => {},
  escolherCor = () => {},
  repetirIntro = () => {},
  escolherOpcao = () => {},
} = {}) {
  if (!debugAtivo) return;

  nomes = nomesSecoes;
  painel = document.createElement('div');
  painel.id = 'painel-debug';
  texto = document.createElement('pre');
  texto.textContent = 'aguardando o worker…';
  painel.append(
    texto,
    criarControles(irPara, irParaTransicao, alternarPasso, escolherCor, repetirIntro, escolherOpcao),
  );
  // Dentro de #depuracao, que fica igual na troca de página (Base.astro).
  (document.getElementById('depuracao') ?? document.body).append(painel);
  // A revisão da Q1 de "A última luz": os quadros parados por cima do site e as
  // quatro perguntas. Só no npm run dev: fora dele, o módulo e os PNG não entram no build.
  if (import.meta.env.DEV) {
    import('./revisao-q1.js').then(({ criarRevisaoQ1 }) => {
      revisaoQ1 = criarRevisaoQ1({ painel, nomes, irPara });
    });
  }
}

export function mostrarDebug({ estado, fps, backend, cena, pos = {}, cores = {}, opcoes = {}, medidas = {} }) {
  if (!painel) return;
  revisaoQ1?.atualizar(estado);

  const { scroll: s, ponteiro: p } = estado;
  const transicoes = s.transicoes ?? [];
  const linhasSecoes = s.progressoSecoes.map((v, i) => `  [${i}] ${(nomes[i] ?? '?').padEnd(18)} ${n(v, 2)}`);
  const linhasTransicoes = transicoes.map(
    (v, i) => `  [${i}] ${`${nomes[i]}→${nomes[i + 1]}`.padEnd(18)} ${n(v, 2)}`,
  );
  // Com a queda na tela: os golpes de clarão no último segundo, o máximo que
  // esse número já alcançou desde a carga (o limite é 3) e a força do clarão
  // marcado agora (com 0 não há silhueta na tela).
  const q = cena.includes('queda') ? medidas.queda : null;
  // E a velocidade da queda no relógio (a opção "a cidade passa"), em unidades
  // da cena por segundo: um bloco tem 1,4.
  const golpes = q
    ? [
        `clarões    ${q.golpes} golpes/s   máximo ${q.maximo}   força ${n(q.forca, 2)}`,
        `queda      ${n(q.queda, 1)} un/s`,
      ]
    : [];

  texto.textContent = [
    `render     ${backend}   ${n(fps, 0)} fps`,
    `na tela    ${cena}`,
    `reduzir    ${estado.reduzirMovimento ? 'sim' : 'não'}`,
    ...golpes,
    '',
    'SCROLL (no worker)',
    `progresso  ${n(s.progresso)}`,
    `posição    ${n(s.posicao, 0)} px`,
    `velocidade ${n(s.velocidade, 0)} px/s`,
    `direção    ${s.direcao}`,
    `seção      ${s.secao}   progresso ${n(s.progressoSecao)}`,
    ...linhasSecoes,
    'transições',
    ...linhasTransicoes,
    '',
    'PONTEIRO (no worker)',
    `x, y       ${n(p.x)}, ${n(p.y)}`,
    `vx, vy     ${n(p.vx, 2)}, ${n(p.vy, 2)}`,
    `velocidade ${n(p.velocidade, 2)}`,
    `dentro     ${p.dentro ? 'sim' : 'não'}   toque ${p.toque ? 'sim' : 'não'}   pressionado ${p.pressionado ? 'sim' : 'não'}`,
  ].join('\n');

  botoesSecao.forEach((botao, i) => botao.setAttribute('aria-pressed', String(i === s.secao)));
  mostrarValor(secao, s.progressoSecao);

  // A transição em andamento, se houver, passa a ser a do deslizador.
  const emAndamento = transicoes.findIndex((v) => v > 0 && v < 1);
  if (emAndamento >= 0 && !transicao.entrada.matches(':active')) transicaoEscolhida = emAndamento;
  botoesTransicao.forEach((botao, i) => botao.setAttribute('aria-pressed', String(i === transicaoEscolhida)));
  mostrarValor(transicao, transicoes[transicaoEscolhida] ?? 0);

  estadoPos = pos;
  botoesPos.forEach((botao, i) => botao.setAttribute('aria-pressed', String(Boolean(pos[PASSOS_POS[i]]))));
  botoesCores.forEach(({ secao, nome, botao }) => botao.setAttribute('aria-pressed', String(cores[secao] === nome)));
  botoesOpcoes.forEach(({ cena: nome, chave, valor, botao }) =>
    botao.setAttribute('aria-pressed', String(opcoes[nome]?.[chave] === valor)),
  );
}
