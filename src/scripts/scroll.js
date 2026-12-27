// Scroll suave com Lenis. O laço de quadros é da página (render-bridge.js),
// que chama atualizarScroll a cada quadro.

import Lenis from 'lenis';
import Snap from 'lenis/snap';
import { estado } from './store.js';
import { leve } from './aparelho.js';
import { NOMES_SECOES, SECAO_PILULAS_EM_TESTE } from '../data/secoes.js';

// As pílulas em teste (data/secoes.js): com ?pilulas no endereço, a seção delas entra depois da última,
// criada aqui. A página publicada não muda. Lido uma vez: ao voltar de outra página, a seção é posta de novo.
const COM_PILULAS = new URLSearchParams(window.location.search).has('pilulas');
function porAsPilulas() {
  if (!COM_PILULAS || document.querySelector(`[data-secao="${SECAO_PILULAS_EM_TESTE.nome}"]`)) return;
  const ultima = [...document.querySelectorAll('[data-secao]')].pop();
  if (!ultima) return; // fora da página inicial
  const { nome, altura, transicao } = SECAO_PILULAS_EM_TESTE;
  const secao = document.createElement('section');
  secao.className = 'secao';
  secao.id = nome;
  secao.dataset.secao = nome;
  secao.dataset.transicao = String(transicao);
  secao.style.setProperty('--telas', String(Number.parseFloat(altura) / 100));
  secao.setAttribute('aria-label', 'Pílulas (em teste)');
  ultima.after(secao);
}

let lenis;
let secoes = []; // { nome, topo, altura, encaixes } de cada [data-secao], em pixels do documento
let posicaoAnterior = 0;
let tempoAnterior = 0;

// A rolagem e o encaixe do original (lidos no código dele, com a permissão do
// autor; material/medicao/b6-original-dados.md):
// - Lenis com lerp 0,08 (na roda; no toque quem rola é o navegador, no passo do dedo);
// - encaixe do próprio Lenis (lenis/snap), do tipo "proximity": 500 ms depois
//   do último giro da roda, vai ao ponto mais perto de onde a rolagem pararia,
//   se ele estiver a até meia tela;
// - os pontos: o hero inteiro, cada projeto de frente, o começo do corredor e o
//   fim da cortina para a cidade (data-encaixes e ENCAIXE_FIM_DA_CORTINA);
// - sem encaixe no celular (largura < 768 ou mais estreito que 4:3; e em nenhum aparelho de toque, nem deitado: ele não
//   vê o embalo do dedo e puxava a página no meio) e dentro do corredor (do começo dele até o fim da cortina).
const ROLAGEM = { lerp: 0.08 };
const ENCAIXE = { espera: 500, alcance: '50%' };
const telaDeCelular = window.matchMedia('(width < 768px), (aspect-ratio < 4 / 3)');
const SEM_ENCAIXE = { de: 'corredor', ate: 'queda' }; // do topo de uma ao topo da outra
const ENCAIXE_FIM_DA_CORTINA = 'queda';
// A viagem até uma seção (o nome no topo e o menu), em segundos: "curta" até
// "telas" telas, e mais "porTela" por tela além delas, até "longa". Do fim ao começo
// do site são 18 telas: em 1,4 s as cenas passavam como um pisca-pisca.
const VIAGEM = { curta: 1.4, telas: 3, porTela: 0.12, longa: 2.8 };
// Arranca macio, tem o pico cedo (a uns 35% do tempo) e freia longo. A curva de
// fábrica do Lenis já sai na velocidade máxima: era um tranco.
const curvaDaViagem = (t) => 1 - (1 - t ** 1.7) ** 3;
let encaixe;
let removerEncaixes = [];

// O gigante das pílulas vem sozinho, no relógio (render/pilulas/gatilho.js), e da rolagem só resta a barra: quando
// a mão para por "espera" ms, a página se acomoda no fim em "dura" segundos. Nada muda na imagem; serve para a
// saída dele, que conta a distância até a queda, ter sempre o caminho inteiro: sem ela, ele sumia num corte.
// Qualquer gesto a interrompe. Depois de um para cima, dentro das pílulas ela fica onde está (quem sobe aos poucos
// não é puxado de volta), e antes delas espera "subiu" ms: o recuo do dedo ao soltar não a segura para sempre.
// "desde": o trecho em que só há a brasa, em telas antes do topo das pílulas; o aviso do worker pode estar velho.
const ACOMODAR = { espera: 600, subiu: 2500, dura: 1.8, desde: 2 };
let acomodando = false;
let gesto = -Infinity; // quando a mão mexeu na rolagem pela última vez (performance.now)
let subindo = false; // o último movimento da mão foi para cima
let segurando = false; // o dedo na tela, ou a barra de rolagem na mão

// Troca de página sem recarregar (ClientRouter do Astro). Só a página inicial
// tem seções; nas outras (projeto) o estado do scroll fica como
// estava, e a cena continua mostrando o último quadro da página inicial.
let naInicio = true;
let primeiraCarga = true;
let posicaoInicio = null; // onde o scroll estava ao sair da página inicial, em telas (null: ainda não se passou por ela)
let secaoPendente = null; // seção a mostrar quando a página inicial abrir (menu)
let veioDeProjeto = false; // a página de que se saiu era a de um projeto

// A altura da tela em que as seções são medidas (--tela, em global.css), em pixels. Não é
// window.innerHeight: no celular, ela muda quando a barra do endereço some ou
// volta, as seções não, e o progresso das cenas dava um pulo.
let alturaTela = window.innerHeight;
export const alturaDaTela = () => alturaTela;
let sonda = null;
function medirTela() {
  if (!sonda) {
    sonda = document.createElement('div');
    sonda.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
  }
  // (A troca de página refaz o <body>.)
  if (!sonda.isConnected) document.body.append(sonda);
  alturaTela = sonda.offsetHeight || window.innerHeight;
  if (leve) alturaTela = firmarTela(alturaTela);
}

// Num aparelho leve, uma altura só, em pixels, da largura que a tela tem agora até ela girar. O Chrome do iPhone
// redimensiona a própria página quando a barra dele some ou volta, e com ela mudam vh e lvh (medido no aparelho do
// Braga, 2026-12-23: 726 e 816): as seções se remediam, a página era empurrada até mil pixels com o dedo nela, o embalo
// morria, e a cena se apagava para mudar de tamanho. A altura firme é a maior, a de sem barra; com a barra, ela tapa o pé
// da cena, como no Safari, onde lvh já é isso. Lá não há o que estimar; nos navegadores que mudam a página, a maior só se
// vê depois da primeira rolagem: a conta é a tela menos o relógio e a barra recolhida.
const RECOLHIDA = { comRecorte: 80, semRecorte: 50, deitado: 20 }; // px: o que sobra do navegador com a barra recolhida
const { userAgent } = navigator;
const mudaComABarra = /iPhone/u.test(userAgent) && /CriOS|FxiOS|EdgiOS|OPT\/|GSA\//u.test(userAgent);
let firme = { largura: 0, altura: 0 };
let rolou = false; // até a primeira rolagem ela também diminui: o Chrome carrega a página antes de a mostrar, numa tela maior
let mudouAJanela = false;
if (leve) window.addEventListener('resize', () => (mudouAJanela = true), { passive: true });
function firmarTela(vista) {
  const largura = document.documentElement.clientWidth;
  const agora = Math.max(vista, window.innerHeight);
  mudouAJanela = false;
  if (largura !== firme.largura || !rolou) {
    const { width, height } = window.screen;
    const [curta, longa] = width < height ? [width, height] : [height, width];
    const emPe = largura <= curta;
    const sobra = emPe ? longa - (longa >= 780 ? RECOLHIDA.comRecorte : RECOLHIDA.semRecorte) : curta - RECOLHIDA.deitado;
    firme = { largura, altura: Math.max(agora, mudaComABarra ? sobra : 0) };
  }
  firme.altura = Math.max(firme.altura, agora);
  document.documentElement.style.setProperty('--tela', `${firme.altura}px`);
  return firme.altura;
}
// (A troca de página refaz os atributos do <html>.)
document.addEventListener('astro:before-swap', ({ newDocument }) => {
  if (firme.altura) newDocument.documentElement.style.setProperty('--tela', `${firme.altura}px`);
});

// Se a janela muda e a altura firme não serve (a tela se mostra maior que ela, num navegador que a conta não conhece), as
// seções se remedem uma vez, com a página quieta: no meio do gesto, seria o mesmo empurrão.
// E quando ela encolhe mais do que uma barra explica (tela dividida, janela solta), a altura firme recomeça.
const QUIETA = 300; // ms sem rolar
const BARRA = 160; // px: mais do que qualquer barra tira da tela (no iPhone do Braga, 90)
function conferirATela(tempoMs) {
  rolou ||= lenis.scroll > 1;
  if (!mudouAJanela || segurando || tempoMs - gesto < QUIETA) return;
  mudouAJanela = false;
  const encolheu = (sonda.offsetHeight || window.innerHeight) < firme.altura - BARRA;
  if (encolheu) firme.largura = 0;
  if (!rolou || encolheu || window.innerHeight > firme.altura + 1) remedir();
}

function medirSecoes() {
  porAsPilulas();
  medirTela();
  const elementos = [...document.querySelectorAll('[data-secao]')];
  naInicio = elementos.length > 0;
  if (!naInicio) return;
  const rolagem = window.scrollY;
  secoes = elementos.map((el) => {
    const caixa = el.getBoundingClientRect();
    return {
      nome: el.dataset.secao,
      topo: caixa.top + rolagem,
      altura: caixa.height,
      encaixes: Number(el.dataset.encaixes) || 0,
      // Quantas alturas de tela dura a transição que entra nesta seção.
      transicao: Number(el.dataset.transicao) || 1,
    };
  });
  estado.scroll.progressoSecoes = secoes.map(() => 0);
  estado.scroll.transicoes = secoes.slice(1).map(() => 0);
  estado.scroll.toposTelas = secoes.map(({ topo }) => topo / alturaTela);
}

// Transição entre a seção i e a seguinte: termina quando o topo da seguinte
// chega ao topo da tela (progresso dela = 0). Dura uma altura de tela, ou o
// que a seção seguinte pedir em data-transicao (src/data/secoes.js).
function duracaoTransicao(i, alturaTela) {
  return alturaTela * (secoes[i + 1]?.transicao ?? 1);
}

function inicioTransicao(i, alturaTela) {
  return secoes[i + 1].topo - duracaoTransicao(i, alturaTela);
}

// Quanto se rola dentro da seção i, do progresso 0 ao 1: até a transição de
// saída começar (ou, na última, até o fim dela chegar ao fim da tela).
function percursoDe(i, alturaTela) {
  const fim = secoes[i + 1] ? duracaoTransicao(i, alturaTela) : alturaTela;
  return Math.max(secoes[i].altura - fim, 1);
}

// 0 quando o topo da seção chega ao topo da tela, 1 quando a transição de
// saída começa.
function progressoDe(i, posicao, alturaTela) {
  return Math.min(Math.max((posicao - secoes[i].topo) / percursoDe(i, alturaTela), 0), 1);
}

// A velocidade vem da posição de um quadro para o outro, e não do Lenis,
// porque a dele fica parada no último valor depois de um salto pelo
// teclado ou pela barra de rolagem.
function lerScroll(dtSegundos = 0) {
  if (!naInicio) return;
  const s = estado.scroll;
  const centro = lenis.scroll + alturaTela / 2;
  const delta = lenis.scroll - posicaoAnterior;

  s.posicao = lenis.scroll;
  s.telas = lenis.scroll / alturaTela;
  s.progresso = lenis.progress || 0;
  s.velocidade = dtSegundos > 0 ? delta / dtSegundos : 0;
  if (delta !== 0) s.direcao = Math.sign(delta);
  posicaoAnterior = lenis.scroll;
  s.secao = -1;
  s.progressoSecao = 0;

  secoes.forEach((secao, i) => {
    s.progressoSecoes[i] = progressoDe(i, lenis.scroll, alturaTela);
    if (centro >= secao.topo && centro < secao.topo + secao.altura) {
      s.secao = i;
      s.progressoSecao = s.progressoSecoes[i];
    }
  });

  for (let i = 0; i < secoes.length - 1; i += 1) {
    const t = (lenis.scroll - inicioTransicao(i, alturaTela)) / duracaoTransicao(i, alturaTela);
    s.transicoes[i] = Math.min(Math.max(t, 0), 1);
  }
}

// Pontos de encaixe, em pixels de scroll, de uma seção com encaixes.
function pontosDeEncaixe(i, alturaTela) {
  const secao = secoes[i];
  const pontos = [];
  if (secoes[i - 1]) pontos.push(inicioTransicao(i - 1, alturaTela)); // começo da transição de entrada
  const percurso = percursoDe(i, alturaTela);
  for (let k = 0; k < secao.encaixes; k += 1) {
    pontos.push(secao.topo + (secao.encaixes > 1 ? k / (secao.encaixes - 1) : 0) * percurso);
  }
  if (secoes[i + 1]) pontos.push(secoes[i + 1].topo); // fim da transição de saída
  return pontos;
}

// Refaz os pontos do encaixe (ao medir as seções).
function marcarEncaixes() {
  if (!encaixe) return;
  removerEncaixes.forEach((remover) => remover());
  const pontos = secoes.flatMap((secao, i) => (secao.encaixes ? pontosDeEncaixe(i, alturaTela) : []));
  const fim = secoes.find(({ nome }) => nome === ENCAIXE_FIM_DA_CORTINA);
  if (fim) pontos.push(fim.topo);
  removerEncaixes = [...new Set(pontos.map(Math.round))].map((ponto) => encaixe.add(ponto));
}

let indoAoPainel = false; // a página leva um projeto ao meio (irAoEncaixe): o encaixe, por cima, trocava a viagem

// O encaixe para no celular, fora da página inicial, dentro do corredor e com "reduzir
// movimento": sem inércia, ele virava um pulo de até meia tela que ninguém pediu.
function ajustarEncaixe() {
  if (!encaixe) return;
  const de = secoes.find(({ nome }) => nome === SEM_ENCAIXE.de);
  const ate = secoes.find(({ nome }) => nome === SEM_ENCAIXE.ate);
  const noCorredor = de && ate && lenis.scroll > de.topo && lenis.scroll < ate.topo;
  encaixe.isStopped = leve || estado.reduzirMovimento || estado.calmo || !naInicio || telaDeCelular.matches || Boolean(noCorredor) || indoAoPainel;
}

// O Lenis ouve o dedo de um jeito que faz o navegador esperar a página antes de cada arrasto. Num aparelho leve quem
// rola é o navegador (o Lenis só acompanha), e não há o que esperar.
const semEsperarOToque = {
  addEventListener: (nome, fazer) => window.addEventListener(nome, fazer, { passive: nome.startsWith('touch') }),
  removeEventListener: (nome, fazer) => window.removeEventListener(nome, fazer),
};

// Ao mudar o tamanho da janela (ou girar o celular), as seções mudam de altura,
// e a mesma posição em pixels cai noutro ponto do site: ele volta para onde
// estava, contado em telas.
function remedir() {
  const antes = alturaTela;
  const { telas } = estado.scroll;
  const estavaNoInicio = naInicio;
  medirSecoes();
  lenis.resize();
  marcarEncaixes();
  if (naInicio && estavaNoInicio && alturaTela !== antes && telas > 0) {
    lenis.scrollTo(telas * alturaTela, { immediate: true, force: true });
    posicaoAnterior = lenis.scroll;
  }
  lerScroll();
}

export function iniciarScroll() {
  lenis = new Lenis({
    ...(leve && { eventsTarget: semEsperarOToque }),
    autoRaf: false,
    lerp: ROLAGEM.lerp,
    // Com "reduzir movimento" ativo, o scroll volta a ser o nativo, sem inércia.
    smoothWheel: !estado.reduzirMovimento,
    // (O Lenis pergunta ao aparelho por conta própria, e a página saltava onde devia deslizar.)
    respectReducedMotion: !estado.calmo,
  });
  vigiarGestos();
  encaixe = new Snap(lenis, { type: 'proximity', debounce: ENCAIXE.espera, distanceThreshold: ENCAIXE.alcance });

  medirSecoes();
  marcarEncaixes();
  lerScroll();

  const observador = new ResizeObserver(remedir);
  observador.observe(document.body);

  // Ao sair da página inicial, guarda a posição; ao voltar a ela (pelo link,
  // pelo menu ou pelo botão voltar), volta para lá, ou para a seção pedida no
  // menu. Nas outras páginas, começa do topo.
  document.addEventListener('astro:before-preparation', () => {
    if (naInicio) posicaoInicio = lenis.scroll / alturaTela;
    acomodando = false;
    veioDeProjeto = document.getElementById('conteudo')?.dataset.pagina === 'projeto';
  });
  // A troca de página refaz os atributos do <html>, onde o Lenis guarda as classes.
  document.addEventListener('astro:after-swap', () => lenis.updateClassName());
  document.addEventListener('astro:page-load', () => {
    if (primeiraCarga) {
      primeiraCarga = false;
      return;
    }
    porAsPilulas(); // antes da medida: sem elas a página acaba na queda, e a volta parava lá
    lenis.resize();
    medirSecoes();
    marcarEncaixes();
    let alvo = 0;
    if (naInicio) {
      // Quem abriu direto a página de um projeto volta para a lista deles.
      const pedida = secaoPendente ?? (posicaoInicio === null && veioDeProjeto ? 'projetos' : null);
      const pendente = secoes.findIndex((secao) => secao.nome === pedida);
      alvo = pendente >= 0 ? inicioDaSecao(pendente) : (posicaoInicio ?? 0) * alturaTela;
    }
    secaoPendente = null;
    lenis.reset(); // um deslize da página anterior continuaria nesta: ir para onde já se está não o para
    lenis.scrollTo(alvo, { immediate: true, force: true });
    gesto = performance.now();
    posicaoAnterior = lenis.scroll;
    lerScroll();
    // A troca de página refaz o <body>: sem isto, o observador ficava no antigo, e mudar
    // o tamanho da janela depois de abrir outra página soltava os textos da cena.
    observador.disconnect();
    observador.observe(document.body);
  });
}

// Onde o scroll fica para mostrar a seção i do começo: a cena dela inteira,
// com a transição de entrada já completa. As pílulas são o fim da página: subir até o topo delas faria o
// gigante ir embora (render/pilulas/saida.js), para quem já está lá e clica em "Contato".
function inicioDaSecao(i) {
  if (i === 0) return 0;
  return secoes[i].topo + (secoes[i].nome === 'pilulas' ? percursoDe(i, alturaTela) : 0);
}

export function naPaginaInicial() {
  return naInicio;
}

// Leva o scroll ao começo de uma seção, pelo nome (usado pelo menu, de uma vez, por trás do preto). Fora da
// página inicial, guarda o pedido para quando ela abrir e devolve false: quem
// chamou faz a troca de página.
export function irParaSecao(nome, { deUmaVez = false } = {}) {
  if (!naInicio) {
    secaoPendente = nome;
    return false;
  }
  const i = secoes.findIndex((secao) => secao.nome === nome);
  if (i < 0) return true;
  const alvo = inicioDaSecao(i);
  const telas = Math.abs(alvo - lenis.scroll) / alturaTela;
  acomodando = false;
  const duration = Math.min(VIAGEM.curta + Math.max(telas - VIAGEM.telas, 0) * VIAGEM.porTela, VIAGEM.longa);
  lenis.scrollTo(alvo, deUmaVez || estado.reduzirMovimento || estado.calmo ? { immediate: true, force: true } : { duration, easing: curvaDaViagem });
  return true;
}

// Nome da seção que está na tela (para o menu marcar o item), ou null.
export function secaoAtual() {
  return naInicio ? (secoes[estado.scroll.secao]?.nome ?? null) : null;
}

// Enquanto o preloader, o menu ou a sala de um projeto estão na tela, o scroll fica
// parado (o lenis.css corta a rolagem da página). Cada um trava com o nome dele, e
// a página só volta a rolar quando o último destrava: fechar o menu com a sala
// aberta soltava a rolagem atrás dela. Os saltos do painel ?debug passam mesmo
// assim.
const travas = new Set();
// (Num aparelho leve o Lenis não segura o dedo, ver semEsperarOToque, e no iPhone o corte do lenis.css não basta.)
const segurarODedo = (evento) => evento.cancelable && evento.preventDefault();
export function pausarScroll(dono) {
  if (leve && travas.size === 0) window.addEventListener('touchmove', segurarODedo, { passive: false });
  travas.add(dono);
  lenis?.stop();
}

export function retomarScroll(dono) {
  if (!travas.delete(dono) || travas.size > 0) return;
  window.removeEventListener('touchmove', segurarODedo);
  lenis?.start();
}

// Nomes das seções, na ordem do mapa. O worker monta uma cena para cada um.
// Vêm da lista de dados, e não da página, para valer também quando o site abre
// direto numa página de projeto.
export function nomesSecoes() {
  return COM_PILULAS ? [...NOMES_SECOES, SECAO_PILULAS_EM_TESTE.nome] : [...NOMES_SECOES];
}

// Leva o painel k de uma seção ao meio, num deslize curto, e chama "pronto" ao chegar (não chama se o dedo interrompe).
export function irAoEncaixe(nome, k, pronto) {
  const i = secoes.findIndex((secao) => secao.nome === nome);
  if (i < 0) return;
  const { topo, encaixes } = secoes[i];
  const alvo = topo + (encaixes > 1 ? k / (encaixes - 1) : 0) * percursoDe(i, alturaTela);
  if (Math.abs(alvo - lenis.scroll) < 2) {
    pronto();
    return;
  }
  indoAoPainel = encaixe.isStopped = true;
  const parou = setTimeout(() => (indoAoPainel = false), 900); // (interrompida pelo dedo, ela não avisa)
  lenis.scrollTo(alvo, {
    duration: 0.4,
    easing: curvaDaViagem,
    onComplete() {
      clearTimeout(parou);
      indoAoPainel = false;
      pronto();
    },
  });
}

// Ao começo da página de uma vez, sem viagem: por trás do preto da escolha de uma pílula (scripts/escolha.js) e da volta
// ao começo (scripts/recomeco.js).
export function saltarAoComeco() {
  acomodando = false;
  lenis.scrollTo(0, { immediate: true, force: true });
  posicaoAnterior = lenis.scroll;
  gesto = performance.now();
}

// Pára a página onde ela está, venha o movimento da roda ou do próprio site (acomodar, irParaSecao).
export function pararAqui() {
  acomodando = false;
  gesto = performance.now();
  lenis.reset();
}

// Salto direto a um ponto de uma seção, usado pelo painel ?debug.
// O inverso de progressoDe.
export function irPara(indice, progresso) {
  const secao = secoes[indice];
  if (!secao) return;
  lenis.scrollTo(secao.topo + progresso * percursoDe(indice, alturaTela), { immediate: true, force: true });
}

// Salto direto a um ponto de uma transição (0 a 1), usado pelo painel ?debug.
export function irParaTransicao(indice, progresso) {
  if (!secoes[indice + 1]) return;
  lenis.scrollTo(inicioTransicao(indice, alturaTela) + progresso * duracaoTransicao(indice, alturaTela), {
    immediate: true,
    force: true,
  });
}

function soltarPagina() {
  gesto = performance.now();
  if (!acomodando) return;
  acomodando = false;
  // (Um scrollTo para onde ela está não para nada: para o Lenis, ela já chegou.)
  lenis.reset();
}

function vigiarGestos() {
  const ouvir = (nome, fazer) => window.addEventListener(nome, fazer, { passive: true, capture: true });
  // (A roda o Lenis já interrompe, e segue de onde a página está.)
  ouvir('wheel', () => {
    gesto = performance.now();
    acomodando = false;
  });
  ouvir('keydown', soltarPagina);
  ouvir('touchstart', () => {
    segurando = true;
    soltarPagina();
  });
  ouvir('touchmove', soltarPagina);
  const soltou = ({ touches }) => {
    segurando = (touches?.length ?? 0) > 0;
    gesto = performance.now();
  };
  ouvir('touchend', soltou);
  ouvir('touchcancel', soltou);
  // A barra de rolagem: o clique cai fora da página.
  ouvir('pointerdown', ({ pointerType, clientX }) => {
    if (pointerType !== 'mouse' || clientX < document.documentElement.clientWidth) return;
    segurando = true;
    soltarPagina();
  });
  ouvir('pointerup', soltou);
  ouvir('blur', soltou);
}

function acomodar() {
  const assenta = Boolean(estado.historia?.assenta);
  const topo = secoes.find(({ nome }) => nome === 'pilulas')?.topo ?? Infinity;
  const pode = naInicio && assenta && !estado.reduzirMovimento && travas.size === 0 && lenis.scroll > topo - ACOMODAR.desde * alturaTela;
  if (!pode) {
    if (acomodando) soltarPagina();
    return;
  }
  const depoisDeSubir = lenis.scroll > topo ? Infinity : ACOMODAR.subiu;
  if (acomodando || segurando || performance.now() - gesto < (subindo ? depoisDeSubir : ACOMODAR.espera)) return;
  if (lenis.limit - lenis.scroll < 2) return;
  acomodando = true;
  lenis.scrollTo(lenis.limit, { duration: ACOMODAR.dura, easing: curvaDaViagem, onComplete: () => (acomodando = false) });
}

export function atualizarScroll(tempoMs) {
  lenis.raf(tempoMs);
  if (acomodando && lenis.isScrolling !== 'smooth') acomodando = false;
  // O embalo (o da roda, o do dedo, o do menu) também é a mão mexendo.
  const andou = lenis.scroll - posicaoAnterior;
  if (!acomodando && Math.abs(andou) > 0.5) {
    gesto = performance.now();
    subindo = andou < 0;
  }
  lerScroll(tempoAnterior ? (tempoMs - tempoAnterior) / 1000 : 0);
  tempoAnterior = tempoMs;
  lenis.options.respectReducedMotion = !estado.calmo; // (o aparelho pode mudar de ideia com o site aberto)
  ajustarEncaixe();
  acomodar();
  conferirATela(tempoMs);
}
