// Preloader: tela preta com LOADING e a barra em pílula, como na referência.
// A barra segue o progresso que o worker manda (arquivos e compilação); quando
// tudo está pronto, o preloader some num fade de 0,3 s e o scroll é liberado.

import { pausarScroll, retomarScroll } from './scroll.js';
import { embaralharNoPreloader } from './embaralhar.js';

const DURACAO_FADE_MS = 300;

let elemento = null;
let saindo = false;

export function iniciarPreloader() {
  elemento = document.getElementById('preloader');
  if (!elemento) return;
  pausarScroll('preloader');
  const texto = elemento.querySelector('.preloader__texto');
  if (!texto) return;
  embaralharNoPreloader(texto);
  texto.style.animation = 'none';
}

// fracao de 0 a 1. Só avança: um aviso atrasado não faz a barra voltar.
export function mostrarProgresso(fracao) {
  if (!elemento || saindo) return;
  const atual = Number(elemento.style.getPropertyValue('--progresso')) || 0;
  const valor = Math.min(Math.max(fracao, atual), 1);
  elemento.style.setProperty('--progresso', String(valor));
  elemento.setAttribute('aria-valuenow', String(Math.round(valor * 100)));
}

export function esconderPreloader() {
  if (!elemento || saindo) return;
  saindo = true;
  mostrarProgresso(1);
  elemento.classList.add('preloader--saindo');
  retomarScroll('preloader');
  // Some de vez depois do fade (também se a transição não disparar).
  setTimeout(() => {
    elemento.hidden = true;
  }, DURACAO_FADE_MS + 50);
}
