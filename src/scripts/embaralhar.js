// Texto embaralhado (B1): ao entrar na tela, as letras de cada [data-embaralhar]
// trocam por caracteres sorteados e se acertam uma a uma, da esquerda para a
// direita, até formar o texto. Cada vez que o texto sai e volta à tela, o
// efeito se repete. Com "reduzir movimento", o texto aparece pronto.
//
// Os caracteres sorteados são os que a fonte dos títulos (Silkscreen) tem:
// letras, algarismos e alguns símbolos.

import { estado } from './store.js';

const SORTEIO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=<>/?!';
const TROCA_MS = 45; // de quanto em quanto tempo um caractere ainda solto troca
const DURACAO_MIN = 450;
const DURACAO_POR_LETRA = 28;
const DURACAO_MAX = 1300;

const sortear = () => SORTEIO[Math.floor(Math.random() * SORTEIO.length)];

const emAndamento = new WeakMap();
let observador = null;
// Enquanto o preloader está na tela, nada embaralha (ninguém veria).
let liberado = false;

function embaralhar(elemento) {
  const final = elemento.dataset.final ?? elemento.textContent;
  elemento.dataset.final = final;
  cancelAnimationFrame(emAndamento.get(elemento));
  if (estado.reduzirMovimento) {
    elemento.textContent = final;
    return;
  }

  const letras = [...final];
  const duracao = Math.min(DURACAO_MIN + letras.length * DURACAO_POR_LETRA, DURACAO_MAX);
  // Quando cada letra se acerta: da esquerda para a direita, com um pouco de
  // acaso para não parecer uma régua.
  const acerto = letras.map((_, i) => (duracao * 0.75 * i) / Math.max(letras.length - 1, 1) + Math.random() * duracao * 0.25);
  const atual = letras.map((letra) => (letra === ' ' ? ' ' : sortear()));
  const inicio = performance.now();
  let ultimaTroca = 0;

  const passo = (agora) => {
    const t = agora - inicio;
    const trocar = agora - ultimaTroca >= TROCA_MS;
    if (trocar) ultimaTroca = agora;
    let pronto = true;
    letras.forEach((letra, i) => {
      if (letra === ' ' || t >= acerto[i]) {
        atual[i] = letra;
      } else {
        pronto = false;
        if (trocar) atual[i] = sortear();
      }
    });
    elemento.textContent = atual.join('');
    if (!pronto) emAndamento.set(elemento, requestAnimationFrame(passo));
  };
  emAndamento.set(elemento, requestAnimationFrame(passo));
}

// Procura os textos da página (de novo a cada troca de página) e passa a
// observar quando cada um entra na tela.
export function iniciarEmbaralhar() {
  observador?.disconnect();
  observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting && liberado) embaralhar(entrada.target);
      });
    },
    { threshold: 0.6 },
  );
  document.querySelectorAll('[data-embaralhar]').forEach((elemento) => observador.observe(elemento));
}

// Chamado quando o preloader some: embaralha o que já está na tela.
export function liberarEmbaralhar() {
  liberado = true;
  document.querySelectorAll('[data-embaralhar]').forEach((elemento) => {
    const caixa = elemento.getBoundingClientRect();
    if (caixa.bottom > 0 && caixa.top < window.innerHeight && caixa.width > 0) embaralhar(elemento);
  });
}
