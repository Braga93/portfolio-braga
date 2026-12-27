// A sala do projeto (B5), como no original (gravacao projetos.mp4): um clique
// no painel do centro dos projetos abre o portal até a sala do projeto; rolar
// a página (ou o "FECHAR", ou Esc) fecha. O worker diz se o clique caiu no
// painel (render/scenes/projetos.js → "projetoClicado") e desenha o portal; a
// página trava o scroll e mostra por cima o nome, o resumo e a função
// (.sala, em pages/index.astro). A sala de verdade, com o carrossel e o
// endereço próprio, entra na B9.

import { estado } from './store.js';
import { leve } from './aparelho.js';
import { pausarScroll, retomarScroll, naPaginaInicial, secaoAtual, alturaDaTela, irAoEncaixe } from './scroll.js';

const DURACAO_PORTAL = 500; // ms, o mesmo do worker
const ESPERA_ROLAR = leve ? 300 : 600; // ms depois de abrir em que rolar ainda não fecha

let salas = [];
let abertaEm = 0;
let fechando = null;

function procurarSalas() {
  salas = [...document.querySelectorAll('[data-sala]')];
  if (estado.projetoAberto >= 0) fechar({ imediato: true });
}

function mostrar(indice) {
  salas.forEach((sala) => {
    const ativa = Number(sala.dataset.sala) === indice;
    sala.toggleAttribute('data-ativa', ativa);
    sala.setAttribute('aria-hidden', String(!ativa));
  });
}

function abrir(indice) {
  if (estado.projetoAberto >= 0 || !salas.length) return;
  clearTimeout(fechando);
  estado.projetoAberto = indice;
  abertaEm = performance.now();
  pausarScroll('sala');
  document.documentElement.dataset.sala = 'aberta';
  mostrar(indice);
  // O foco vai para a sala, e o Tab seguinte, para o FECHAR: direto no botão, ele
  // aparecia marcado mesmo para quem usa o mouse.
  salas.find((sala) => Number(sala.dataset.sala) === indice)?.focus({ preventScroll: true });
}

function fechar({ imediato = false } = {}) {
  if (estado.projetoAberto < 0) return;
  estado.projetoAberto = -1;
  delete document.documentElement.dataset.sala;
  mostrar(-1);
  // O scroll só volta quando o painel terminou de encolher. No dedo, já: o arrasto que começava antes disso morria
  // inteiro, e a página parecia travada.
  clearTimeout(fechando);
  if (imediato || leve) retomarScroll('sala');
  else fechando = setTimeout(() => retomarScroll('sala'), DURACAO_PORTAL);
}

// Fecha na hora: um link do topo ou do menu leva a página para outro lugar.
// (Também se ela acabou de fechar e a rolagem ainda esperava o painel encolher.)
export function fecharSala() {
  fechar({ imediato: true });
  clearTimeout(fechando);
  retomarScroll('sala');
}

// Rolar fecha, com a roda, o dedo ou o teclado; menos logo depois de abrir.
const rolouAgora = () => estado.projetoAberto >= 0 && performance.now() - abertaEm >= ESPERA_ROLAR && !menuNaTela();
const menuNaTela = () => document.getElementById('menu')?.hidden === false;
const TECLAS_DE_ROLAR = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End']);
const ARRASTO = 12; // px que o dedo anda até contar como rolar

// Cliques que não são em links, botões ou no painel ?debug vão para o worker.
function aoClicar(evento, worker) {
  if (estado.projetoAberto >= 0 || !naPaginaInicial() || secaoAtual() !== 'projetos') return;
  if (evento.target.closest('a, button, input, label, #painel-debug, .menu')) return;
  worker.postMessage({
    tipo: 'clique',
    x: (evento.clientX / window.innerWidth) * 2 - 1,
    y: -((evento.clientY / alturaDaTela()) * 2 - 1),
  });
}

export function ligarSala(worker) {
  procurarSalas();
  document.addEventListener('astro:page-load', procurarSalas);
  window.addEventListener('click', (evento) => aoClicar(evento, worker));
  worker.addEventListener('message', ({ data }) => {
    if (data.tipo !== 'projetoClicado') return;
    if (leve) irAoEncaixe('projetos', data.indice, () => abrir(data.indice));
    else abrir(data.indice);
  });
  window.addEventListener(
    'wheel',
    (evento) => {
      if (rolouAgora() && Math.abs(evento.deltaY) > 2) fechar();
    },
    { passive: true },
  );
  let dedo = null;
  window.addEventListener('touchstart', (evento) => (dedo = evento.touches[0]?.clientY ?? null), { passive: true });
  window.addEventListener(
    'touchmove',
    (evento) => {
      const y = evento.touches[0]?.clientY;
      if (dedo !== null && y !== undefined && rolouAgora() && Math.abs(y - dedo) > ARRASTO) fechar();
    },
    { passive: true },
  );
  // Ouvido na descida (captura), antes do menu: com ele por cima, o Esc é dele, e a
  // sala continua aberta.
  window.addEventListener(
    'keydown',
    (evento) => {
      if (menuNaTela()) return;
      if (evento.key === 'Escape' || (TECLAS_DE_ROLAR.has(evento.key) && rolouAgora())) fechar();
    },
    true,
  );
  document.addEventListener('click', (evento) => {
    if (evento.target.closest('.sala__fechar')) fechar();
  });
}
