// Sorteio e ruído determinísticos: a mesma semente dá sempre a mesma cena
// (o banco de comparação depende disso), e nada muda com a taxa de quadros.
// Nunca Math.random() por quadro. Ver docs/animation/organic-motion.md.

import { suave } from './eases.js';

// Gerador congruente (o mesmo de scenes/queda.js): devolve uma função que dá
// números de 0 a 1 sempre na mesma ordem para a mesma semente.
export function sorteador(semente) {
  let s = ((Math.floor(semente) % 2147483646) + 2147483646) % 2147483646 + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashInteiro(n) {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

// Um valor de 0 a 1 para o índice n (um quadro, um clone, uma célula), fixo
// para a semente. Para um sorteio "por quadro" sem depender do fps, usar
// n = floor(tempo * passosPorSegundo).
export const sortearEm = (n, semente = 0) => hashInteiro(Math.floor(n) * 1000003 + Math.floor(semente) * 7919);

// Ruído de valor 1D, contínuo e suave, de -1 a 1: um valor sorteado por
// inteiro de x, interpolado por smoothstep. x em "ciclos": para um período em
// segundos, passar t / periodo.
export function ruido1d(x, semente = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const a = sortearEm(i, semente) * 2 - 1;
  const b = sortearEm(i + 1, semente) * 2 - 1;
  return a + (b - a) * suave(f);
}

export const ruidoLento = (t, periodo, semente = 0) => ruido1d(t / periodo, semente);

// Soma de oitavas (cada uma com metade da amplitude e o dobro da frequência),
// normalizada a -1..1.
export function ruidoFractal(x, semente = 0, oitavas = 3) {
  let soma = 0;
  let amplitude = 1;
  let frequencia = 1;
  let norma = 0;
  for (let k = 0; k < oitavas; k += 1) {
    soma += amplitude * ruido1d(x * frequencia, semente + k * 31);
    norma += amplitude;
    amplitude *= 0.5;
    frequencia *= 2.1;
  }
  return soma / norma;
}

// Respiração: enche em "subida" do período e esvazia no resto (assimétrica,
// não é senoide). Devolve 0 a 1.
export function respirar(t, periodo, subida = 0.4, fase = 0) {
  const u = (((t / periodo + fase) % 1) + 1) % 1;
  return u < subida ? suave(u / subida) : 1 - suave((u - subida) / (1 - subida));
}

// Rajada: um valor que anda devagar em volta de zero (processo de
// Ornstein-Uhlenbeck), com desvio-padrão "amplitude" e tempo de correlação
// "tau" em segundos. Integra com dt; determinístico pela semente.
export class Rajada {
  constructor({ amplitude = 1, tau = 1, semente = 0 } = {}) {
    this.amplitude = amplitude;
    this.tau = tau;
    this.valor = 0;
    this.sortear = sorteador(semente + 1);
  }

  gauss() {
    const u1 = Math.max(this.sortear(), 1e-12);
    const u2 = this.sortear();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  passo(dt) {
    if (dt <= 0) return this.valor;
    const n = Math.max(1, Math.ceil(dt / 0.02));
    const h = dt / n;
    for (let k = 0; k < n; k += 1) {
      this.valor += (-this.valor / this.tau) * h + this.amplitude * Math.sqrt((2 * h) / this.tau) * this.gauss();
    }
    return this.valor;
  }
}
