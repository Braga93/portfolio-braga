// A sala do projeto (B5), como no original (gravacao projetos.mp4): um clique
// no painel do centro dos projetos abre o portal até a sala do projeto; rolar
// a página (ou o "FECHAR", ou Esc) fecha. O worker diz se o clique caiu no
// painel (render/scenes/projetos.js → "projetoClicado") e desenha o portal; a
// página trava o scroll e mostra por cima o nome, o resumo e a função
// (.sala, em pages/index.astro). A sala de verdade, com o carrossel e o
// endereço próprio, entra na B9.

import { estado } from './store.js';
import { pausarScroll, retomarScroll, naPaginaInicial, secaoAtual } from './scroll.js';

const DURACAO_PORTAL = 500; // ms, o mesmo do worker
const ESPERA_ROLAR = 600; // ms depois de abrir em que rolar ainda não fecha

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
  pausarScroll();
  document.documentElement.dataset.sala = 'aberta';
  mostrar(indice);
  salas.find((sala) => Number(sala.dataset.sala) === indice)?.querySelector('.sala__fechar')?.focus({ preventScroll: true });
}

function fechar({ imediato = false } = {}) {
  if (estado.projetoAberto < 0) return;
  estado.projetoAberto = -1;
  delete document.documentElement.dataset.sala;
  mostrar(-1);
  // O scroll só volta quando o painel terminou de encolher.
  fechando = setTimeout(retomarScroll, imediato ? 0 : DURACAO_PORTAL);
}

// Cliques que não são em links, botões ou no painel ?debug vão para o worker.
function aoClicar(evento, worker) {
  if (estado.projetoAberto >= 0 || !naPaginaInicial() || secaoAtual() !== 'projetos') return;
  if (evento.target.closest('a, button, input, label, #painel-debug, .menu')) return;
  worker.postMessage({
    tipo: 'clique',
    x: (evento.clientX / window.innerWidth) * 2 - 1,
    y: -((evento.clientY / window.innerHeight) * 2 - 1),
  });
}

export function ligarSala(worker) {
  procurarSalas();
  document.addEventListener('astro:page-load', procurarSalas);
  window.addEventListener('click', (evento) => aoClicar(evento, worker));
  worker.addEventListener('message', ({ data }) => {
    if (data.tipo === 'projetoClicado') abrir(data.indice);
  });
  window.addEventListener(
    'wheel',
    (evento) => {
      if (estado.projetoAberto < 0 || performance.now() - abertaEm < ESPERA_ROLAR) return;
      if (Math.abs(evento.deltaY) > 2) fechar();
    },
    { passive: true },
  );
  window.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape') fechar();
  });
  document.addEventListener('click', (evento) => {
    if (evento.target.closest('.sala__fechar')) fechar();
  });
}
