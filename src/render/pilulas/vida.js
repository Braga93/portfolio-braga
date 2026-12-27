// A vida do gigante (docs/portfolio/pilulas/Roteiro da entrada.md, "Os movimentos, revisados"): o que se soma
// por cima da animação do Blender, sem mudar o caminho dela nem a pose final. Escolhida pelo Braga em
// 2026-12-21 ("pílula de farmácia e os movimentos revisados").
//
// Tudo é conta fechada sobre o relógio do clipe (tc, em segundos, que segue contando depois do fim
// dele), sem estado: o mesmo instante dá sempre a mesma imagem. (Só os gestos se acalmam quando alguém aponta uma
// mão: a mola disso está em scenes/pilulas.js.)
//
// 1. O olhar: os 6 graus de abaixar o rosto deixam de se gastar no recuo e viram um gesto. Ele se
//    ergue olhando por cima de quem vê, para, e então abaixa o rosto.
// 2. A luz: o rosto se revela também pelo tamanho na tela (enquanto ainda é enorme); a cor da pílula
//    não cai quando a mão abre; e o rosto cede enquanto as mãos agem.
// 3. O sopro: a cabeça respira desde o fim da subida; as mãos, depois dela, quando já abriram; a
//    pílula flutua, e a sombra responde à altura. Ao acabar de abrir, a mão cede ao próprio peso.
// 4. A calma: a faixa de interferência da TV e o balanço da lente diminuem quando ele chega.
// 5. Os gestos da espera (GESTOS, abaixo): de tempos em tempos ele faz alguma coisa mínima, e nunca a mesma duas
//    vezes seguidas: olha para uma das mãos, e ela se oferece um pouco; solta e recolhe os dedos; sente o peso de uma
//    mão; pende a cabeça; ergue o rosto. Entre um e outro, só respira.

import { ruido1d, sortearEm } from '../animacao/ruido.js';

const GRAU = Math.PI / 180;

export const VIDA = {
  olhar: { ergue: 3, comeca: 4.7, dura: 2.4, apaga: [4.8, 6.6] },
  revela: { tela: 0.5 },
  cor: { some: [0.25, 0.8], aparece: [0.2, 0.6] },
  cede: { desce: [8.2, 10], quanto: 0.28, sobe: [11.6, 14.1], volta: 0.13 },
  sopro: { comeca: 5.35, periodo: 6.8, enche: 0.42, esvazia: 0.55, primeiro: 0.6 },
  cabeca: { sobe: 0.009, distancia: 0.98, lado: 0.0012, roda: 0.3 * GRAU },
  mao: { sobe: 0.0011, tomba: 0.5 * GRAU, atraso: { R: 0.35, L: 0.95 }, ar: { R: 1, L: 0.78 }, doGiro: 0.3, lado: 0.0005, roda: 0.3 * GRAU, palma: 0.0023, assenta: { comeca: 10.75, dura: 2.6, graus: 0.8 } },
  pilula: { atraso: 0.22, segue: 1.12, flutua: 0.0018, sai: { comeca: 10.44, dura: 1.9, altura: 0.0051 }, folga: 0.0115 },
  calma: { de: 5.5, ate: 12, balanco: 0.35, faixa: { de: 0.6, ate: 2.1, minimo: 0.15, volta: [12, 15], espera: 0.5 } },
};

const limitar = (x) => Math.min(Math.max(x, 0), 1);
// A curva de peso da receita da fluidez: arranca devagar e assenta mais devagar ainda.
const peso = (x) => {
  const v = limitar(x);
  return v * v * v * (20 - 45 * v + 36 * v * v - 10 * v * v * v);
};
const degrau = (a, b, x) => {
  const q = limitar((x - a) / (b - a));
  return q * q * (3 - 2 * q);
};
// Uma onda só, de 0 a 1 e de volta (a mesma de tools/gigante_entrada.py).
const onda = (u) => (u <= 0 || u >= 1 ? 0 : (u ** 3 * (1 - u) ** 5) / (0.375 ** 3 * 0.625 ** 5));

// O ar no peito, de 0 a 1; "desde": o primeiro ciclo que vale (a cabeça, 0; as mãos, 1).
export function sopro(tc, desde = 0) {
  const S = VIDA.sopro;
  if (tc <= S.comeca) return 0;
  const fase = (tc - S.comeca) / S.periodo + 0.07 * (ruido1d(tc / 19, 41) - ruido1d(S.comeca / 19, 41));
  const ciclo = Math.floor(fase);
  if (ciclo < desde) return 0;
  const f = fase - ciclo;
  const altura = ciclo === 0 ? S.primeiro : ciclo === 1 ? 1 : 1 + 0.14 * (2 * sortearEm(ciclo, 77) - 1);
  return altura * (f < S.enche ? peso(f / S.enche) : 1 - peso((f - S.enche) / S.esvazia));
}

// Quantos graus o rosto está abaixado (de -3, para cima, a 6).
export const olhar = (tc, recuo, abaixa) => -VIDA.olhar.ergue * recuo + (abaixa + VIDA.olhar.ergue) * peso((tc - VIDA.olhar.comeca) / VIDA.olhar.dura);

// A cabeça: quanto sobe e anda de lado (m), abaixa e roda (rad).
export function daCabeca(tc, sai) {
  const C = VIDA.cabeca;
  const sobe = C.sobe * sopro(tc);
  const entra = peso((tc - VIDA.sopro.comeca) / 5);
  sai.sobe = sobe;
  sai.abaixa = Math.atan(sobe / C.distancia);
  sai.lado = C.lado * ruido1d(tc / 13, 5) * entra;
  sai.roda = C.roda * ruido1d(tc / 17, 9) * entra;
  return sai;
}

// A mão ("R" ou "L"): quanto o pulso sobe e anda (m), quanto as pontas sobem e a mão roda (rad); e a
// pílula: quanto flutua para fora da palma (m) e a altura dela sobre o repouso.
export function daMao(tc, lado, sai) {
  const { mao: M, pilula: P } = VIDA;
  const t = tc - M.atraso[lado];
  const entra = peso((tc - 12) / 5);
  const semente = lado === 'R' ? 21 : 33;
  const ar = M.ar[lado]; // (as duas no mesmo ar, por igual, pareciam uma foto que boia)
  sai.sobe = M.sobe * ar * sopro(t, 1);
  // Aberta, a mão cede ao próprio peso e volta: emenda o fim dos dedos com o primeiro sopro.
  const cedeu = onda((tc - (lado === 'R' ? 0 : 0.125) - M.assenta.comeca) / M.assenta.dura);
  sai.tomba = M.tomba * ar * sopro(t - M.doGiro, 1) - M.assenta.graus * GRAU * cedeu;
  sai.lado = M.lado * ruido1d(tc / 11, semente) * entra;
  sai.roda = M.roda * ruido1d(tc / 14.5, semente + 1) * entra;
  const atrasada = M.palma * ar * (P.segue * sopro(t - P.atraso, 1) - sopro(t, 1));
  const solta = (P.flutua * (ruido1d(tc / 5.9, semente + 30) + 0.5 * ruido1d(tc / 3.7, semente + 31))) / 1.2;
  sai.flutua = atrasada + solta * peso((tc - 12) / 3);
  const daEntrada = P.sai.altura * onda((tc - (lado === 'R' ? 0 : 0.125) - P.sai.comeca) / P.sai.dura);
  sai.altura = 1 + (sai.flutua + daEntrada) / P.folga;
  return sai;
}

// Os gestos da espera. Cada um diz o quanto cada parte anda no auge dele, e em que tempo: [quando começa, quanto leva a
// chegar, quanto fica, quanto leva a voltar], em segundos. O que chega devagar volta mais devagar ainda, e no alto já cede
// um pouco (CEDE), em vez de ficar parado. As mãos respondem à cabeça uns 0,6 s depois. Em graus e metros: "vira" (para a
// direita da tela), "abaixa" e "pende" são do rosto; "sobe", "tomba" (as pontas dos dedos sobem), "roda" e "fecha" (a parte
// do caminho dos dedos; acima de 0,02 a ponta do anelar aponta para a câmera e parece um toco), da mão.
const OLHA = [0, 2.1, 1.7, 3];
const RESPONDE = [0.65, 1.9, 1.3, 2.7];
export const GESTOS = {
  comeca: 14.2, // no relógio do clipe: a mão que abriu já assentou
  cada: 8.4, // segundos de um ao outro
  varia: { quando: 0.5, quanto: 0.14 },
  lista: [
    { cabeca: { tempo: OLHA, vira: -7, abaixa: 2.4, pende: 0.9 }, R: { tempo: RESPONDE, sobe: 0.0035, tomba: 1.5 } },
    { L: { tempo: [0, 2, 0.4, 2.8], fecha: 0.018, sobe: -0.0022, tomba: -1.2 }, R: { tempo: [1.1, 1.8, 0.2, 2.6], fecha: 0.008 } },
    { cabeca: { tempo: [0, 2.4, 1.4, 3.2], pende: -2.4, vira: 1.6, abaixa: 0.5 } },
    { cabeca: { tempo: OLHA, vira: 7, abaixa: 2.4, pende: -0.9 }, L: { tempo: RESPONDE, sobe: 0.003, tomba: 1.3, roda: -2.4 } },
    { cabeca: { tempo: [0, 2.3, 0.7, 3.2], vira: -2.2, abaixa: 1, pende: 1.4 }, R: { tempo: [0.3, 2.4, 0.3, 3.1], sobe: -0.0035, tomba: -1.7, roda: 0.8 } },
    { cabeca: { tempo: [0, 2.4, 1.3, 3.3], abaixa: -3.4, vira: 1.4, pende: 0.6 }, L: { tempo: [0.9, 2.2, 0.6, 2.8], sobe: 0.0014, tomba: 1.2, roda: 3 } },
    { R: { tempo: [0, 2, 0.4, 2.8], fecha: 0.018, sobe: -0.0015, tomba: -0.9 }, L: { tempo: [1.2, 1.8, 0.2, 2.6], fecha: 0.008 } },
    { cabeca: { tempo: [0, 2.3, 0.7, 3.2], vira: 2.2, abaixa: 1, pende: -1.4 }, L: { tempo: [0.3, 2.4, 0.3, 3.1], sobe: -0.0042, tomba: -2, roda: -0.8 } },
  ],
};
const CEDE = 0.22;

// A ordem deles: todos passam antes de algum repetir, cada volta noutra ordem, e o primeiro de uma nunca é o último da
// anterior.
const TOTAL = GESTOS.lista.length;
const ordem = { volta: -1, quais: GESTOS.lista.map((_, i) => i) };
function embaralhar(volta, quais) {
  for (let i = 0; i < TOTAL; i += 1) quais[i] = i;
  if (volta === 0) return; // a primeira é a da lista: começa por ele olhar a mão vermelha
  for (let i = TOTAL - 1; i > 0; i -= 1) {
    const j = Math.floor(sortearEm(volta * TOTAL + i, 91) * (i + 1));
    [quais[i], quais[j]] = [quais[j], quais[i]];
  }
}
const daAnterior = GESTOS.lista.map((_, i) => i);
function qualGesto(n) {
  const volta = Math.floor(n / TOTAL);
  if (ordem.volta !== volta) {
    ordem.volta = volta;
    embaralhar(volta, ordem.quais);
    if (volta > 0) {
      embaralhar(volta - 1, daAnterior);
      // (As duas primeiras trocam: o último da volta não muda, e a seguinte ainda sabe qual foi.)
      if (daAnterior[TOTAL - 1] === ordem.quais[0]) [ordem.quais[0], ordem.quais[1]] = [ordem.quais[1], ordem.quais[0]];
    }
  }
  return GESTOS.lista[ordem.quais[n % TOTAL]];
}

const vaiFicaEVolta = ([comeca, vai, fica, volta], t) => {
  const depois = t - comeca - vai;
  return peso((t - comeca) / vai) - CEDE * peso(depois / (fica + 0.7 * volta)) - (1 - CEDE) * peso((depois - fica) / volta);
};
const gestoAgora = {
  cabeca: { vira: 0, abaixa: 0, pende: 0 },
  R: { sobe: 0, tomba: 0, roda: 0, fecha: 0 },
  L: { sobe: 0, tomba: 0, roda: 0, fecha: 0 },
};
// Qual é o gesto deste instante, contado do primeiro.
export const contaDosGestos = (tc) => Math.floor((tc - GESTOS.comeca) / GESTOS.cada);
// O gesto deste instante; "quanto": de 0 a 1 (quem põe o mouse numa mão os acalma). Em graus e metros.
export function gestoDaEspera(tc, quanto = 1) {
  for (const parte in gestoAgora) for (const qual in gestoAgora[parte]) gestoAgora[parte][qual] = 0;
  const x = (tc - GESTOS.comeca) / GESTOS.cada;
  if (!(x >= 0) || !Number.isFinite(x) || quanto <= 0) return gestoAgora;
  const n = Math.floor(x);
  const gesto = qualGesto(n);
  const t = (x - n) * GESTOS.cada - GESTOS.varia.quando * sortearEm(n, 17);
  const tamanho = quanto * (1 + GESTOS.varia.quanto * (2 * sortearEm(n, 23) - 1));
  for (const parte in gesto) {
    const e = tamanho * vaiFicaEVolta(gesto[parte].tempo, t);
    for (const qual in gestoAgora[parte]) gestoAgora[parte][qual] = (gesto[parte][qual] ?? 0) * e;
  }
  return gestoAgora;
}

// O brilho do rosto: cede enquanto as mãos agem e devolve uma parte na espera.
export const brilhoDoRosto = (tc) => 1 - VIDA.cede.quanto * degrau(...VIDA.cede.desce, tc) + VIDA.cede.volta * degrau(...VIDA.cede.sobe, tc);

// A faixa da TV e o balanço da lente (1 é o do resto do site).
export function daImagem(tc, sai) {
  const { de, ate, balanco, faixa: F } = VIDA.calma;
  sai.balanco = 1 - (1 - balanco) * peso((tc - de) / (ate - de));
  sai.faixa = 1 - (1 - F.minimo) * degrau(F.de, F.ate, tc) + (F.espera - F.minimo) * degrau(...F.volta, tc);
  return sai;
}
