// Texto embaralhado, como no original (anime.js 4, scrambleText; lido com a
// permissão do autor, 2026-12-06). O algoritmo é o dele, portado:
// - cada letra começa a embaralhar num instante (da esquerda para a direita) e
//   fica sorteando caracteres por ASSENTAR ms, trocando "trocas" vezes por
//   segundo, até assentar na letra certa;
// - "antes": o que a letra mostra antes de começar. " " = espaço (a entrada
//   da abertura); false = a letra que já estava (o mouse).
//
// Onde o original usa (e só aí, como lá):
// - a abertura do hero entra embaralhando em 700 ms, com espaços antes
//   (entrarEmbaralhando, chamado por scripts/textos.js);
// - passar o mouse num link ou botão embaralha o texto dele de novo em 700 ms,
//   freando no fim (out(3)), com as letras de verdade antes; o nome no topo
//   (data-logo) não. Clicar ou trocar de página assenta o texto na hora.
// Com "reduzir movimento", o texto aparece pronto.

import { estado } from './store.js';

// Os caracteres do original: a-z, A-Z, 0-9 e ! % # _.
const SORTEIO = [
  ...'abcdefghijklmnopqrstuvwxyz',
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  ...'0123456789',
  ...'!%#_',
];
const ASSENTAR = 300; // ms que cada letra fica sorteando
const PASSO = 50; // ms, no máximo, por quadro
const sortear = () => SORTEIO[Math.floor(Math.random() * SORTEIO.length)];
const linear = (x) => x;
const saida = (p) => (x) => 1 - (1 - x) ** p;

const textos = new WeakMap(); // o texto certo de cada elemento
const animacoes = new WeakMap();
// Enquanto o preloader está na tela, nada embaralha (ninguém veria).
let liberado = false;

const textoDe = (elemento) => {
  if (!textos.has(elemento)) textos.set(elemento, (elemento.textContent ?? '').replace(/\s+/gu, ' ').trim());
  return textos.get(elemento);
};

function parar(elemento) {
  cancelAnimationFrame(animacoes.get(elemento) ?? 0);
  animacoes.delete(elemento);
}

// Põe o texto certo na hora.
export function assentar(raiz = document) {
  raiz.querySelectorAll('[data-embaralhar]').forEach((elemento) => {
    parar(elemento);
    elemento.textContent = textoDe(elemento);
  });
}

// O scrambleText do original. duracao em ms; trocas: por segundo; antes: " "
// ou false; curva: de 0 a 1.
function animar(elemento, { duracao = 700, trocas = 30, antes = ' ', curva = linear } = {}) {
  parar(elemento);
  const alvo = textoDe(elemento);
  if (estado.reduzirMovimento) {
    elemento.textContent = alvo;
    return;
  }
  const atual = elemento.textContent ?? '';
  const n = Math.max(atual.length, alvo.length);
  const fracaoAssentar = ASSENTAR / duracao;
  const passo = (1 - fracaoAssentar) / n;
  // O quantum das trocas, em fração da duração.
  const quantum = 1000 / (trocas * duracao);
  const comeca = new Float32Array(n);
  const assenta = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    comeca[i] = i * passo;
    assenta[i] = Math.ceil((comeca[i] + fracaoAssentar) / quantum) * quantum;
  }
  const sorteados = Array.from({ length: n }, sortear);
  // O tempo anda por quadro, no máximo PASSO por vez: se a página engasga, a palavra
  // continua de onde estava, em vez de aparecer pronta.
  let passou = 0;
  let antesDele = performance.now();
  let ultimoQuantum = -1;

  const quadro = (agora) => {
    passou += Math.min(Math.max(agora - antesDele, 0), PASSO);
    antesDele = agora;
    const f = Math.min(passou / duracao, 1);
    if (f >= 1) {
      elemento.textContent = alvo;
      animacoes.delete(elemento);
      return;
    }
    const q = Math.floor(f / quantum);
    const trocar = q !== ultimoQuantum;
    ultimoQuantum = q;
    const p = curva(f);
    let saidaTexto = '';
    for (let i = 0; i < n; i += 1) {
      if (p >= assenta[i]) {
        if (i < alvo.length) saidaTexto += alvo[i];
      } else if (p <= 0 || p < comeca[i]) {
        // Ainda não começou: espaço, ou a letra que estava.
        if (i < atual.length) saidaTexto += atual[i] === ' ' || antes === ' ' ? ' ' : atual[i];
      } else if ((i < alvo.length && alvo[i] === ' ') || (i < atual.length && atual[i] === ' ')) {
        saidaTexto += ' ';
      } else {
        if (trocar) sorteados[i] = sortear();
        saidaTexto += sorteados[i];
      }
    }
    elemento.textContent = saidaTexto;
    animacoes.set(elemento, requestAnimationFrame(quadro));
  };
  // O primeiro quadro já mostra o começo (os espaços, na entrada).
  quadro(antesDele);
}

// A entrada da abertura: 700 ms, espaços antes, 15 trocas por segundo.
const ENTRADA = { duracao: 700, trocas: 15, antes: ' ' };
export function entrarEmbaralhando(elementos) {
  if (!liberado) return;
  elementos.forEach((elemento) => animar(elemento, ENTRADA));
}

// O "Loading" do preloader entra do mesmo jeito, antes de o resto ser liberado.
export const embaralharNoPreloader = (elemento) => animar(elemento, ENTRADA);

// O mouse num link ou botão: 700 ms, freando no fim, com as letras de verdade.
function aoEntrar(evento) {
  if (!liberado || evento.pointerType === 'touch' || !(evento.target instanceof Element)) return;
  const controle = evento.target.closest('a, button');
  if (!controle) return;
  // Só quando o mouse entra no controle, não quando anda dentro dele.
  if (evento.relatedTarget instanceof Node && controle.contains(evento.relatedTarget)) return;
  controle.querySelectorAll('[data-embaralhar]:not([data-logo])').forEach((elemento) => {
    animar(elemento, { duracao: 700, trocas: 30, antes: false, curva: saida(3) });
  });
}

function aoClicar(evento) {
  if (!(evento.target instanceof Element)) return;
  const controle = evento.target.closest('a, button');
  if (controle) assentar(controle);
}

let ouvindo = false;

// A cada troca de página: guarda o texto certo de cada elemento e assenta.
export function iniciarEmbaralhar() {
  document.querySelectorAll('[data-embaralhar]').forEach(textoDe);
  assentar();
  if (ouvindo) return;
  ouvindo = true;
  document.addEventListener('pointerover', aoEntrar);
  document.addEventListener('pointerdown', aoClicar, true);
  document.addEventListener('click', aoClicar, true);
  document.addEventListener('astro:before-preparation', () => assentar());
}

// Chamado quando o preloader some.
export function liberarEmbaralhar() {
  liberado = true;
}

export const embaralharLiberado = () => liberado;
