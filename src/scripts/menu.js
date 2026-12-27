// Menu sobreposto (A7): abre e fecha pelo botão MENU, fecha com Esc, num link
// ou ao trocar de página. Aberto, o scroll e o conteúdo atrás ficam parados
// (o conteúdo fica "inert": nem o teclado nem a leitura de tela chegam nele).
//
// Os links de seção (data-secao-alvo) não mostram a viagem até lá: a tela apaga e acende na seção
// pedida, também vindo de outra página; no começo (o nome no topo e "Início"), com a abertura de novo
// (recomeco.js). O contato, no celular ou sem a cena, abre direto (contato.js). O item ativo ganha
// aria-current (a barra, no CSS).

import { secaoAtual, pausarScroll, retomarScroll } from './scroll.js';
import { recomecar, irPeloPreto } from './recomeco.js';
import { abrirContato } from './contato.js';

let botao = null;
let menu = null;
let aberto = false;
let marcado = null;
let levar = null; // no site simples do celular, quem leva à seção (scripts/simples.js)

function abrir() {
  aberto = true;
  menu.hidden = false;
  botao.setAttribute('aria-expanded', 'true');
  document.getElementById('conteudo')?.setAttribute('inert', '');
  pausarScroll('menu');
  menu.querySelector('a')?.focus();
}

function fechar({ devolverFoco = true } = {}) {
  if (!aberto) return;
  aberto = false;
  menu.hidden = true;
  botao.setAttribute('aria-expanded', 'false');
  document.getElementById('conteudo')?.removeAttribute('inert');
  retomarScroll('menu');
  if (devolverFoco) botao.focus();
}

// Um link para uma seção da página inicial, em qualquer lugar do site. Ouvido na
// descida do evento (captura): o roteador do Astro ouve os cliques no mesmo
// documento e, chegando antes, trocava a página por ela mesma ou saltava para a
// âncora, e a rolagem até a seção não acontecia.
// (Sem a cena, na seção das pílulas não há pílula para escolher.)
const semCena = () => /^(erro|indisponivel|espera)$/u.test(document.documentElement.dataset.render ?? '');
function aoClicarEmSecao(evento) {
  const link = evento.target instanceof Element ? evento.target.closest('a[data-secao-alvo]') : null;
  if (!link) return;
  // Abrir noutra aba ou janela é com o navegador.
  if (evento.button !== 0 || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
  evento.preventDefault();
  fechar({ devolverFoco: false });
  const { secaoAlvo } = link.dataset;
  if (secaoAlvo === 'pilulas' && (levar || semCena())) {
    pausarScroll('contato');
    abrirContato({ quandoFechar: () => retomarScroll('contato') });
  } else if (levar) levar(secaoAlvo);
  else if (secaoAlvo === 'hero') recomecar();
  else irPeloPreto(secaoAlvo);
}

export function iniciarMenu({ irPara = null } = {}) {
  levar = irPara;
  botao = document.getElementById('botao-menu');
  menu = document.getElementById('menu');
  if (!botao || !menu) return;

  botao.addEventListener('click', () => (aberto ? fechar() : abrir()));
  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && aberto) fechar();
  });
  document.addEventListener('click', aoClicarEmSecao, true);
  // Ao trocar de página, o menu fecha antes.
  document.addEventListener('astro:before-preparation', () => fechar({ devolverFoco: false }));
}

// Chamado a cada quadro: marca o item da seção na tela ou da página aberta.
export function atualizarMenu(secao = secaoAtual()) {
  if (!menu) return;
  const pagina = document.getElementById('conteudo')?.dataset.pagina;
  const chave = pagina === 'inicio' ? `secao:${secao}` : `pagina:${pagina}`;
  if (chave === marcado) return;
  marcado = chave;
  menu.querySelectorAll('a').forEach((link) => {
    const ativo = pagina === 'inicio' ? link.dataset.secaoAlvo === secao : link.dataset.paginaAlvo === pagina;
    if (ativo) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}
