// A escolha de uma pílula (docs/portfolio/pilulas/Roteiro da entrada.md, "O clique nas pílulas"): dois links por cima das mãos
// do gigante, onde a cena diz que elas estão (a mensagem "escolha", de render/app.js). Eles não se veem: apontados ou
// clicados, quem responde é a cena (render/pilulas/escolha.js). As duas levam ao começo do site: a página salta para lá por
// trás do preto, e a abertura toca de novo. A azul para aí; a vermelha abre antes o contato (contato.js), e a abertura
// espera ele fechar.
//
// Nos primeiros segundos dá para desistir: subindo a página, com Esc ou clicando fora. Depois, a rolagem espera.

import { estado } from './store.js';
import { apagarAbertura } from './textos.js';
import { abrirContato } from './contato.js';
import { recomecar } from './recomeco.js';
import { alturaDaTela, naPaginaInicial, pararAqui, pausarScroll, retomarScroll, saltarAoComeco } from './scroll.js';
import { noSite } from '../data/base.js';

const MAOS = [
  { lado: 'R', nome: 'Pílula vermelha: ver até onde vai a toca do coelho (contato)' },
  { lado: 'L', nome: 'Pílula azul: voltar ao começo do site' },
];
const DE_NOVO = 500; // ms: o segundo clique de um clique duplo não é desistir
const SUBIU = 0.01; // telas que a página sobe até contar como desistir
const QUIETO = 20_000; // ms com o mouse parado numa mão até ela deixar de contar como apontada
const MUDOU = 300; // ms depois de a página mudar de altura em que a rolagem é dela, e não de quem sobe
const FUSAO = 500; // ms, com reduzir movimento (o mesmo do CSS)

let worker = null;
let caixa = null;
let maos = null;
let fase = null;
let apontada = null;
let clicada = null;
let clicouEm = -Infinity;
let deOnde = 0; // o mais baixo a que a página chegou desde o clique, em pixels
let altura = 0; // a da página inteira, em pixels
let mudouEm = -Infinity;
let trocando = false; // a página está indo para outra
let presa = false; // a rolagem e o topo esperam a cena
let chegou = false; // a página já está no começo
let desistindo = false; // a mão que se fechava está voltando: já dá para pedir outra
let peloTeclado = false;
let largou = 0; // o relógio de QUIETO
let fundindo = false;

// O clique já saiu, e a cena ainda não respondeu.
const pedida = () => fase === null && performance.now() - clicouEm < DE_NOVO;
// (Da janela, e não de store.js, que só se atualiza no quadro seguinte. No celular, o fim da página cede e volta, e a
// barra do endereço que some a puxa para cima: nada disso é subir, e por isso a altura é a que não muda com a barra.)
const ondeEsta = () => Math.min(window.scrollY, document.documentElement.scrollHeight - alturaDaTela());

const mandar = (o) => worker.postMessage({ tipo: 'pilula', ...o });

function apontar(lado) {
  clearTimeout(largou);
  if (lado) largou = setTimeout(() => apontar(null), QUIETO);
  if (lado === apontada) return;
  apontada = lado;
  mandar({ aponta: lado });
}

function porOsLinks() {
  // (A página nova traz a seção sem eles; a primeira passa por aqui duas vezes.)
  caixa?.remove();
  caixa = null;
  const secao = document.querySelector('[data-secao="pilulas"]');
  if (!secao) return;
  caixa = document.createElement('div');
  caixa.className = 'escolha';
  for (const { lado, nome } of MAOS) {
    const link = document.createElement('a');
    link.className = 'escolha__pilula';
    link.dataset.pilula = lado;
    link.href = noSite('/');
    link.draggable = false;
    link.setAttribute('aria-label', nome);
    // (Só o mouse que anda: o ponteiro parado onde a mão apareceu não aponta para ela.)
    link.addEventListener('pointermove', ({ pointerType, movementX, movementY }) => {
      if (pointerType === 'mouse' && (movementX || movementY)) apontar(lado);
    });
    link.addEventListener('pointerleave', () => apontar(null));
    link.addEventListener('focus', () => link.matches(':focus-visible') && apontar(lado));
    link.addEventListener('blur', () => link.matches(':hover') || apontar(null));
    link.addEventListener('click', (evento) => aoClicar(evento, lado));
    caixa.append(link);
  }
  secao.append(caixa);
  arrumar();
}

function arrumar() {
  if (!caixa) return;
  caixa.toggleAttribute('data-pode', maos !== null || fase === 'indo');
  caixa.toggleAttribute('data-escolhida', fase !== null || fundindo);
  if (!maos) return;
  for (const link of caixa.children) {
    const [x0, y0, x1, y1] = maos[link.dataset.pilula];
    link.style.inset = `${y0 * 100}% ${(1 - x1) * 100}% ${(1 - y1) * 100}% ${x0 * 100}%`;
  }
}

function aoClicar(evento, lado) {
  // Abrir noutra aba ou janela é com o navegador.
  if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
  evento.preventDefault();
  if (fundindo || trocando || (fase === null ? !maos : fase !== 'indo' || !desistindo)) return;
  desistindo = false;
  peloTeclado = evento.detail === 0;
  clicada = lado;
  clicouEm = performance.now();
  pararAqui();
  deOnde = ondeEsta();
  altura = document.documentElement.scrollHeight;
  mudouEm = -Infinity;
  if (estado.reduzirMovimento) fundir();
  else mandar({ escolhe: lado });
}

function desistir(deTodoJeito = false) {
  if (fase !== 'indo' && !pedida() && !(deTodoJeito && fase !== null)) return;
  desistindo = true;
  // (Sem isto, o Esc acende o contorno do teclado em volta da mão clicada com o mouse.)
  if (!peloTeclado) caixa?.querySelector(':focus')?.blur();
  mandar({ desiste: true, deTodoJeito });
}

function aoRolar() {
  if (fase !== 'indo' && !pedida()) return;
  const y = ondeEsta();
  // A janela que encolhe (ou o celular que deita) também sobe a página: não é desistir.
  const { scrollHeight } = document.documentElement;
  if (scrollHeight !== altura) {
    altura = scrollHeight;
    mudouEm = performance.now();
  }
  if (performance.now() - mudouEm < MUDOU) {
    deOnde = y;
    return;
  }
  if (y < deOnde - SUBIU * alturaDaTela()) desistir();
  else deOnde = Math.max(deOnde, y);
}

// Um clique fora da mão escolhida desiste, o do teclado também (no menu, por exemplo). Na outra mão, só depois do
// tempo de um clique duplo.
function talvezDesistir({ target }) {
  const mao = target instanceof Element ? target.closest('.escolha__pilula')?.dataset.pilula : null;
  if (mao !== clicada && (!mao || performance.now() - clicouEm > DE_NOVO)) desistir();
}

// O topo do site, enquanto a cena apaga: não se vê, e não se clica nem se alcança pelo teclado.
function prender(sim) {
  if (sim === presa) return;
  presa = sim;
  apagarAbertura(sim);
  for (const parte of document.querySelectorAll('.cabecalho, .botao-menu')) parte.inert = sim;
  if (sim) {
    pausarScroll('escolha');
    return;
  }
  retomarScroll('escolha');
  // Quem veio pelo teclado continua do começo da página.
  if (chegou && peloTeclado) document.querySelector('.cabecalho__nome')?.focus({ preventScroll: true });
  chegou = false;
}

function aoComeco() {
  apontar(null);
  document.activeElement?.blur?.();
  saltarAoComeco();
  apagarAbertura(false);
  chegou = true;
  if (clicada !== 'R') return;
  // (Atrás do contato a tela fica apagada: ao fechar, o rosto do começo piscava antes de a abertura tocar.)
  const { classList } = document.documentElement;
  classList.add('tela-apaga');
  pausarScroll('contato');
  const quandoFechar = (ms, trocaDePagina) => {
    retomarScroll('contato');
    if (trocaDePagina) classList.remove('tela-apaga');
    else setTimeout(recomecar, ms);
  };
  abrirContato({ veioDaPilula: true, quandoFechar });
}

// Com reduzir movimento, nada se mexe: a cena apaga, a página vai ao começo, e ela acende.
function fundir() {
  fundindo = true;
  const { classList } = document.documentElement;
  classList.add('escolha-funde', 'escolha-apaga');
  arrumar();
  prender(true);
  setTimeout(() => {
    if (naPaginaInicial()) aoComeco();
    prender(false);
    classList.remove('escolha-apaga');
    setTimeout(() => {
      classList.remove('escolha-funde');
      fundindo = false;
      arrumar();
    }, FUSAO);
  }, FUSAO + 60);
}

function mudarDeFase(nova) {
  fase = nova;
  if (nova !== 'indo') desistindo = false;
  const apaga = nova === 'firme' || nova === 'preto';
  if (apaga && !naPaginaInicial()) {
    desistir(true);
    prender(false);
    return;
  }
  // (Só se solta quando a cena já é a do começo: rolar antes disso a deixaria no preto.)
  prender(apaga);
  if (nova === 'preto') aoComeco();
}

// Sem a cena (ela caiu, render-bridge.js), nada fica preso.
export function soltarEscolha() {
  fase = maos = null;
  prender(false);
  arrumar();
}

export function ligarEscolha(oWorker) {
  worker = oWorker;
  porOsLinks();
  document.addEventListener('astro:page-load', () => {
    trocando = false;
    porOsLinks();
  });
  document.addEventListener('astro:before-preparation', () => {
    trocando = true;
    apontar(null);
    desistir(true);
  });
  worker.addEventListener('message', ({ data }) => {
    if (data.tipo !== 'escolha') return;
    maos = data.maos;
    if (data.fase !== fase) mudarDeFase(data.fase);
    arrumar();
  });
  window.addEventListener('scroll', aoRolar, { passive: true });
  window.addEventListener('keydown', ({ key }) => key === 'Escape' && desistir());
  window.addEventListener('pointerdown', talvezDesistir, { passive: true });
  window.addEventListener('click', talvezDesistir, true);
}
