// Tema da camada de HTML (B1): o <html> ganha data-tema com o nome da seção
// na tela (ou "pagina" fora da página inicial), e o CSS troca as cores dos
// textos pela paleta daquela seção (src/styles/global.css): claros nas cenas
// escuras, escuros no branco dos projetos.

import { secaoAtual } from './scroll.js';

let aplicado = null;

// A troca de página refaz os atributos do <html>: o tema é posto de novo.
document.addEventListener('astro:after-swap', () => {
  aplicado = null;
});

// Chamado a cada quadro (render-bridge.js); só mexe no DOM quando muda.
export function atualizarTema() {
  const pagina = document.getElementById('conteudo')?.dataset.pagina;
  const tema = pagina === 'inicio' ? (secaoAtual() ?? 'hero') : 'pagina';
  if (tema === aplicado) return;
  aplicado = tema;
  document.documentElement.dataset.tema = tema;
}
