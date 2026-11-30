// Scroll suave com Lenis. O laço de quadros é da página (render-bridge.js),
// que chama atualizarScroll a cada quadro.

import Lenis from 'lenis';
import Snap from 'lenis/snap';
import { estado } from './store.js';
import { NOMES_SECOES } from '../data/secoes.js';

let lenis;
let secoes = []; // { nome, topo, altura, encaixes } de cada [data-secao], em pixels do documento
let posicaoAnterior = 0;
let tempoAnterior = 0;

// A rolagem e o encaixe do original (lidos no código dele, com a permissão do
// autor; material/medicao/b6-original-dados.md):
// - Lenis com lerp 0,08 e o toque 1,5 vez mais rápido;
// - encaixe do próprio Lenis (lenis/snap), do tipo "proximity": 500 ms depois
//   do último giro da roda, vai ao ponto mais perto de onde a rolagem pararia,
//   se ele estiver a até meia tela;
// - os pontos: o hero inteiro, cada projeto de frente, o começo do corredor e o
//   fim da cortina para a cidade (data-encaixes e ENCAIXE_FIM_DA_CORTINA);
// - sem encaixe no celular (largura < 768 ou mais estreito que 4:3) e dentro
//   do corredor (do começo dele até o fim da cortina).
const ROLAGEM = { lerp: 0.08, toque: 1.5 };
const ENCAIXE = { espera: 500, alcance: '50%' };
const CELULAR = '(width < 768px), (aspect-ratio < 4 / 3)';
const SEM_ENCAIXE = { de: 'corredor', ate: 'queda' }; // do topo de uma ao topo da outra
const ENCAIXE_FIM_DA_CORTINA = 'queda';
let encaixe;
let removerEncaixes = [];

// Troca de página sem recarregar (ClientRouter do Astro). Só a página inicial
// tem seções; nas outras (projeto, créditos) o estado do scroll fica como
// estava, e a cena continua mostrando o último quadro da página inicial.
let naInicio = true;
let primeiraCarga = true;
let posicaoInicio = 0; // onde o scroll estava ao sair da página inicial
let secaoPendente = null; // seção a mostrar quando a página inicial abrir (menu)

function medirSecoes() {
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
  estado.scroll.toposTelas = secoes.map(({ topo }) => topo / window.innerHeight);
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
  const alturaTela = window.innerHeight;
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
  const alturaTela = window.innerHeight;
  const pontos = secoes.flatMap((secao, i) => (secao.encaixes ? pontosDeEncaixe(i, alturaTela) : []));
  const fim = secoes.find(({ nome }) => nome === ENCAIXE_FIM_DA_CORTINA);
  if (fim) pontos.push(fim.topo);
  removerEncaixes = [...new Set(pontos.map(Math.round))].map((ponto) => encaixe.add(ponto));
}

// O encaixe para no celular, fora da página inicial e dentro do corredor.
function ajustarEncaixe() {
  if (!encaixe) return;
  const de = secoes.find(({ nome }) => nome === SEM_ENCAIXE.de);
  const ate = secoes.find(({ nome }) => nome === SEM_ENCAIXE.ate);
  const noCorredor = de && ate && lenis.scroll > de.topo && lenis.scroll < ate.topo;
  encaixe.isStopped = !naInicio || window.matchMedia(CELULAR).matches || Boolean(noCorredor);
}

export function iniciarScroll() {
  lenis = new Lenis({
    autoRaf: false,
    lerp: ROLAGEM.lerp,
    touchMultiplier: ROLAGEM.toque,
    // Com "reduzir movimento" ativo, o scroll volta a ser o nativo, sem inércia.
    smoothWheel: !estado.reduzirMovimento,
  });
  encaixe = new Snap(lenis, { type: 'proximity', debounce: ENCAIXE.espera, distanceThreshold: ENCAIXE.alcance });

  medirSecoes();
  marcarEncaixes();
  lerScroll();

  new ResizeObserver(() => {
    lenis.resize();
    medirSecoes();
    marcarEncaixes();
    lerScroll();
  }).observe(document.body);

  // Ao sair da página inicial, guarda a posição; ao voltar a ela (pelo link,
  // pelo menu ou pelo botão voltar), volta para lá, ou para a seção pedida no
  // menu. Nas outras páginas, começa do topo.
  document.addEventListener('astro:before-preparation', () => {
    if (naInicio) posicaoInicio = lenis.scroll;
  });
  // A troca de página refaz os atributos do <html>, onde o Lenis guarda as classes.
  document.addEventListener('astro:after-swap', () => lenis.updateClassName());
  document.addEventListener('astro:page-load', () => {
    if (primeiraCarga) {
      primeiraCarga = false;
      return;
    }
    lenis.resize();
    medirSecoes();
    marcarEncaixes();
    let alvo = 0;
    if (naInicio) {
      const pendente = secoes.findIndex((secao) => secao.nome === secaoPendente);
      alvo = pendente >= 0 ? inicioDaSecao(pendente) : posicaoInicio;
    }
    secaoPendente = null;
    lenis.scrollTo(alvo, { immediate: true, force: true });
    posicaoAnterior = lenis.scroll;
    lerScroll();
  });
}

// Onde o scroll fica para mostrar a seção i do começo: a cena dela inteira,
// com a transição de entrada já completa.
function inicioDaSecao(i) {
  return i === 0 ? 0 : secoes[i].topo;
}

export function naPaginaInicial() {
  return naInicio;
}

// Leva o scroll ao começo de uma seção, pelo nome (usado pelo menu). Fora da
// página inicial, guarda o pedido para quando ela abrir e devolve false: quem
// chamou faz a troca de página.
export function irParaSecao(nome) {
  if (!naInicio) {
    secaoPendente = nome;
    return false;
  }
  const i = secoes.findIndex((secao) => secao.nome === nome);
  if (i < 0) return true;
  lenis.scrollTo(inicioDaSecao(i), estado.reduzirMovimento ? { immediate: true } : { duration: 1.4 });
  return true;
}

// Nome da seção que está na tela (para o menu marcar o item), ou null.
export function secaoAtual() {
  return naInicio ? (secoes[estado.scroll.secao]?.nome ?? null) : null;
}

// Enquanto o preloader está na tela, o scroll fica parado (o lenis.css corta a
// rolagem da página). Os saltos do painel ?debug passam mesmo assim.
export function pausarScroll() {
  lenis?.stop();
}

export function retomarScroll() {
  lenis?.start();
}

// Nomes das seções, na ordem do mapa. O worker monta uma cena para cada um.
// Vêm da lista de dados, e não da página, para valer também quando o site abre
// direto numa página de projeto.
export function nomesSecoes() {
  return [...NOMES_SECOES];
}

// Salto direto a um ponto de uma seção, usado pelo painel ?debug.
// O inverso de progressoDe.
export function irPara(indice, progresso) {
  const secao = secoes[indice];
  if (!secao) return;
  lenis.scrollTo(secao.topo + progresso * percursoDe(indice, window.innerHeight), { immediate: true, force: true });
}

// Salto direto a um ponto de uma transição (0 a 1), usado pelo painel ?debug.
export function irParaTransicao(indice, progresso) {
  if (!secoes[indice + 1]) return;
  const alturaTela = window.innerHeight;
  lenis.scrollTo(inicioTransicao(indice, alturaTela) + progresso * duracaoTransicao(indice, alturaTela), {
    immediate: true,
    force: true,
  });
}

export function atualizarScroll(tempoMs) {
  lenis.raf(tempoMs);
  lerScroll(tempoAnterior ? (tempoMs - tempoAnterior) / 1000 : 0);
  tempoAnterior = tempoMs;
  ajustarEncaixe();
}
