// Menu sobreposto (A7): abre e fecha pelo botão MENU, fecha com Esc, num link
// ou ao trocar de página. Aberto, o scroll e o conteúdo atrás ficam parados
// (o conteúdo fica "inert": nem o teclado nem a leitura de tela chegam nele).
//
// Os links de seção (data-secao-alvo) na página inicial rolam até a seção; em
// outra página, abrem a inicial e ela rola até lá. O item ativo ganha
// aria-current (a barra, no CSS).

import { navigate } from 'astro:transitions/client';
import { irParaSecao, secaoAtual, pausarScroll, retomarScroll } from './scroll.js';
import { noSite } from '../data/base.js';

let botao = null;
let menu = null;
let aberto = false;
let marcado = null;

function abrir() {
  aberto = true;
  menu.hidden = false;
  botao.setAttribute('aria-expanded', 'true');
  document.getElementById('conteudo')?.setAttribute('inert', '');
  pausarScroll();
  menu.querySelector('a')?.focus();
}

function fechar({ devolverFoco = true } = {}) {
  if (!aberto) return;
  aberto = false;
  menu.hidden = true;
  botao.setAttribute('aria-expanded', 'false');
  document.getElementById('conteudo')?.removeAttribute('inert');
  retomarScroll();
  if (devolverFoco) botao.focus();
}

// Um link para uma seção da página inicial, em qualquer lugar do site.
function aoClicarEmSecao(evento) {
  const link = evento.target.closest('a[data-secao-alvo]');
  if (!link) return;
  evento.preventDefault();
  fechar({ devolverFoco: false });
  if (!irParaSecao(link.dataset.secaoAlvo)) navigate(noSite('/'));
}

export function iniciarMenu() {
  botao = document.getElementById('botao-menu');
  menu = document.getElementById('menu');
  if (!botao || !menu) return;

  botao.addEventListener('click', () => (aberto ? fechar() : abrir()));
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && aberto) fechar();
  });
  document.addEventListener('click', aoClicarEmSecao);
  // Os outros links do menu (créditos) trocam de página: o menu fecha antes.
  document.addEventListener('astro:before-preparation', () => fechar({ devolverFoco: false }));
}

// Chamado a cada quadro: marca o item da seção na tela ou da página aberta.
export function atualizarMenu() {
  if (!menu) return;
  const pagina = document.getElementById('conteudo')?.dataset.pagina;
  const secao = secaoAtual();
  const chave = pagina === 'inicio' ? `secao:${secao}` : `pagina:${pagina}`;
  if (chave === marcado) return;
  marcado = chave;
  menu.querySelectorAll('a').forEach((link) => {
    const ativo = pagina === 'inicio' ? link.dataset.secaoAlvo === secao : link.dataset.paginaAlvo === pagina;
    if (ativo) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}
