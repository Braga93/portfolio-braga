// Cascata: as partes de fora atrasam e perdem amplitude; numa multidão, quem
// está longe do foco reage depois. Ver docs/animation/organic-motion.md.
// Medido nos alcances reais: tórax antes; úmero no pico da mão; antebraço
// +110 a 175 ms; punho +240 a 310 ms.

import { sorteador } from './ruido.js';

// { parte: atraso } com atrasos crescendo "passo" segundos por elo a partir de
// "inicial" (negativo = a parte se arma antes do começo nominal).
export function atrasosEmCadeia(partes, passo, inicial = 0) {
  return Object.fromEntries(partes.map((parte, k) => [parte, inicial + k * passo]));
}

// O valor de cada parte em t: a mesma função do gesto, atrasada e com a
// amplitude decaindo por elo (decaimento 1 = igual; 0,9 = 90% do anterior).
export function emCascata(valorEm, t, atrasos, decaimento = 1, saida = {}) {
  let k = 0;
  for (const [parte, atraso] of Object.entries(atrasos)) {
    saida[parte] = valorEm(t - atraso) * decaimento ** k;
    k += 1;
  }
  return saida;
}

// Onda de intenção: o atraso de cada elemento pela distância ao foco e à
// velocidade da onda (m/s), mais um mínimo. Nunca todos no mesmo quadro.
export function ondaDeIntencao(distancias, velocidade, atrasoMinimo = 0) {
  return distancias.map((d) => atrasoMinimo + d / velocidade);
}

// Inícios deslocados para "quantidade" vizinhos, entre minimo e maximo
// segundos, determinísticos pela semente.
export function deslocarInicios(quantidade, { minimo = 0, maximo = 0.5, semente = 0 } = {}) {
  const sortear = sorteador(semente);
  return Array.from({ length: quantidade }, () => minimo + (maximo - minimo) * sortear());
}
