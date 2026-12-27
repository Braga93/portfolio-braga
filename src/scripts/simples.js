// O site simples do celular (data/simples.js): sem worker, sem 3D e sem laço por quadro. Quem rola é o navegador; aqui só
// se vê que imagem de cada cena está na vez, e o CSS funde uma na outra (styles/simples.css). O menu e o nome no topo
// passam pelo preto, como no computador o nome passa (recomeco.js).
//
// Quem decide é o <head> (layouts/Base.astro), antes de a página se desenhar. ?simples testa num computador, e ?simples=0
// mostra num celular a versão com o 3D.

import { ligarGalerias } from './galeria.js';
import { navigate } from 'astro:transitions/client';
import { atualizarMenu, iniciarMenu } from './menu.js';
import { entrarEmbaralhando, iniciarEmbaralhar, liberarEmbaralhar } from './embaralhar.js';
import { pararEspera } from './espera.js';
import { noSite } from '../data/base.js';
import { NOMES_SECOES } from '../data/secoes.js';
import { PASSO } from '../data/simples.js';

const FUSAO = 500; // ms (o mesmo do CSS, .tela-funde)
const SEM_PAGINA = 6000; // ms: a rede parou no meio da troca de página, e a tela não fica presa no preto
const CLAREIA = 500; // ms até o nome e a frase clarearem (global.css, .intro)

const raiz = document.documentElement;
const espera = (ms) => new Promise((pronto) => setTimeout(pronto, ms));
const naInicial = () => document.getElementById('conteudo')?.dataset.pagina === 'inicio';

// A imagem k de uma seção: ela e as de antes ficam acesas, uma por cima da outra. Assim a fusão não escurece no meio.
function mostrar(secao, qual) {
  const quadros = secao.querySelectorAll('.quadros picture');
  const k = Math.min(qual, quadros.length - 1);
  quadros.forEach((quadro, i) => quadro.toggleAttribute('data-veio', i <= k));
  // O texto da abertura da queda sai com a primeira imagem, e o do fim entra com a última.
  if (secao.dataset.secao !== 'queda') return;
  secao.querySelector('.bloco--superior-esquerdo')?.toggleAttribute('data-ativo', k === 0);
  secao.querySelector('.bloco--olhos')?.toggleAttribute('data-ativo', k === quadros.length - 1);
}

// O que cruza o meio da tela: o trecho de cada imagem, e a seção, para o menu.
const noMeio = (fazer) =>
  new IntersectionObserver((vistos) => vistos.forEach(({ isIntersecting, target }) => isIntersecting && fazer(target)), {
    rootMargin: '-50% 0px -50% 0px',
  });
const trechos = noMeio((trecho) => mostrar(trecho.parentElement, Number(trecho.dataset.trecho)));
const secoes = noMeio(({ dataset }) => atualizarMenu(dataset.secao));
// Fora da tela, a seção espera na imagem por onde se entra nela: num salto (o menu, o nome no topo) ela ficava na última, e
// de volta a brasa se desmanchava na rua. (Encostar na borda não é estar na tela.)
const esperar = (secao, topo) => mostrar(secao, topo > 0 ? 0 : Infinity);
const foraDaTela = new IntersectionObserver(
  (vistos) => vistos.forEach(({ isIntersecting, boundingClientRect: { top }, target }) => isIntersecting || esperar(target, top)),
  { rootMargin: '-2px 0px' },
);

function abertura() {
  const intro = document.querySelector('.intro');
  if (!intro) return;
  const textos = [...intro.querySelectorAll('[data-embaralhar]')];
  // (O texto que se forma começa em espaços, sem altura: sem isto o nome descia e subia.)
  textos.forEach(({ parentElement: { parentElement: caixa } }) => (caixa.style.minHeight = `${caixa.offsetHeight}px`));
  // (De volta ao começo, ele ainda está à vista: apaga sem transição e clareia como da primeira vez.)
  intro.style.transition = 'none';
  delete intro.dataset.pronto;
  intro.offsetHeight;
  intro.style.transition = '';
  intro.dataset.pronto = '';
  setTimeout(() => entrarEmbaralhando(textos), CLAREIA);
}

function montar() {
  trechos.disconnect();
  secoes.disconnect();
  foraDaTela.disconnect();
  iniciarEmbaralhar();
  atualizarMenu(null);
  document.querySelectorAll('[data-secao]').forEach((secao) => {
    secoes.observe(secao);
    const quantas = secao.querySelectorAll('.quadros picture').length;
    if (secao.dataset.secao === 'hero' || !quantas) return;
    for (let k = 0; k < quantas; k += 1) {
      const trecho = document.createElement('span');
      trecho.className = 'trecho';
      trecho.dataset.trecho = k;
      // (A seção pára quando o topo dela chega ao topo da tela; o meio da tela está meia tela à frente.)
      trecho.style.setProperty('--de', k ? 0.5 + PASSO * k : 0);
      trecho.style.setProperty('--ate', k < quantas - 1 ? 0.5 + PASSO * (k + 1) : 1 + PASSO * quantas);
      secao.append(trecho);
      trechos.observe(trecho);
    }
    mostrar(secao, 0);
    foraDaTela.observe(secao);
  });
  abertura();
}

// Onde se está: a seção no topo da tela e quanto dela já passou. Vale também depois de girar o celular, que muda as alturas.
function lugar() {
  const jaPassou = [...document.querySelectorAll('[data-secao]')].filter(({ offsetTop }) => offsetTop <= window.scrollY + 1);
  const secao = jaPassou.pop();
  return secao ? { nome: secao.id, quanto: (window.scrollY - secao.offsetTop) / secao.offsetHeight } : null;
}

function levar({ nome, quanto = 0 }) {
  const alvo = document.getElementById(nome);
  if (!alvo) return;
  window.scrollTo({ top: alvo.offsetTop + quanto * alvo.offsetHeight, behavior: 'instant' });
  acertar();
}

// Num salto, a seção pulada por inteiro não cruza a tela, e o observador não a vê.
function acertar() {
  document.querySelectorAll('.trecho[data-trecho="0"]').forEach(({ parentElement: secao }) => {
    const { top, bottom } = secao.getBoundingClientRect();
    if (bottom < 2 || top > window.innerHeight - 2) esperar(secao, top);
  });
}

// O último lugar em que a página parou: ao girar, ela já muda antes de o aviso chegar.
let parada = null;
let relogio = 0;
const anotar = () => {
  clearTimeout(relogio);
  relogio = setTimeout(() => {
    parada = lugar();
    acertar();
  }, 150);
};
const aoMudarATela = () => window.__espera.medir() && parada && levar(parada);

let destino = null; // a seção pedida no menu, para quando a página inicial abrir
let saiuDe = null; // onde se estava na página inicial ao abrir um projeto: o link da página dele volta ao mesmo cartão
let peloHistorico = false;
let trocando = false;

let indo = false;
async function irPara(nome) {
  // (O contato não é uma seção: abre por cima, menu.js.)
  if (indo || !NOMES_SECOES.includes(nome)) return;
  indo = true;
  raiz.classList.add('tela-funde', 'tela-apaga');
  await espera(FUSAO + 40);
  // (Com uma troca de página a caminho, pedir a inicial de novo a cancela.)
  if (naInicial() && !trocando) {
    levar({ nome });
    if (nome === 'hero') abertura();
  } else {
    const chegou = new Promise((pronto) => document.addEventListener('astro:page-load', pronto, { once: true }));
    navigate(noSite('/'), { info: { secao: nome } });
    await Promise.race([chegou, espera(SEM_PAGINA)]);
  }
  indo = false;
  raiz.classList.remove('tela-apaga');
  setTimeout(() => indo || raiz.classList.remove('tela-funde'), FUSAO);
}

export function iniciarSimples() {
  // (Se este script demorou, o <head> já tinha mostrado o site só em texto.)
  raiz.setAttribute('data-script', '');
  raiz.setAttribute('data-simples', '');
  window.__espera.medir();
  window.addEventListener('resize', aoMudarATela);
  window.addEventListener('scroll', anotar, { passive: true });
  iniciarMenu({ irPara });
  liberarEmbaralhar();
  ligarGalerias();
  montar();
  raiz.dataset.pronto = '';

  document.addEventListener('astro:before-preparation', ({ navigationType, info }) => {
    trocando = true;
    destino = info?.secao ?? null;
    peloHistorico = navigationType === 'traverse';
    if (naInicial() && !destino && !peloHistorico) saiuDe = lugar();
  });
  // A troca de página refaz os atributos do <html>.
  document.addEventListener('astro:before-swap', ({ newDocument: { documentElement: nova } }) => {
    for (const { name, value } of raiz.attributes) if (name !== 'lang') nova.setAttribute(name, value);
  });
  document.addEventListener('astro:after-swap', () => {
    trocando = false;
    parada = null;
    montar();
    if (naInicial() && (destino || !peloHistorico)) levar(destino ? { nome: destino } : (saiuDe ?? { nome: 'projetos' }));
  });
  pararEspera();
}
