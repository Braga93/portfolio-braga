// Marca na lista de projetos o painel que está de frente na cena, como na
// referência: o item ativo escurece e o ponto desliza até ele (global.css).
// O painel k fica de frente no progresso k / (quantidade - 1) da seção.
// A lista é procurada de novo a cada troca de página (render-bridge.js).

import { estado } from './store.js';

let itens = [];
let caixa = null; // .lista-projetos__itens, onde mora o ponto
let indiceSecao = -1;
let atual = -1;

export function iniciarListaProjetos() {
  itens = [];
  atual = -1;
  const secao = document.querySelector('[data-secao="projetos"]');
  if (!secao) return;
  itens = [...secao.querySelectorAll('[data-projeto]')];
  caixa = secao.querySelector('.lista-projetos__itens');
  indiceSecao = [...document.querySelectorAll('[data-secao]')].indexOf(secao);
}

export function atualizarListaProjetos() {
  if (!itens.length) return;
  const progresso = estado.scroll.progressoSecoes[indiceSecao] ?? 0;
  const indice = Math.round(progresso * (itens.length - 1));
  if (indice === atual) return;
  atual = indice;
  itens.forEach((item, k) => item.setAttribute('aria-current', String(k === indice)));
  caixa?.style.setProperty('--ativo', String(indice));
}
