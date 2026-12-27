// A entrada do Devorador pela fresta (docs/portfolio/queda/Entrada na fresta.md), de quando ele aparece,
// no alto, até a boca se abrir em volta do escolhido: ele se arrasta entre as duas paredes,
// tentando alcançá-lo. Aqui ficam os números; quem os usa é o corpo (devorador.js) e a rua que
// cede (cidade/cidade.js, morder). Quanto falta para ele chegar (FALTA), a boca (DEVORADOR) e a
// luz das paredes (LUZ_NA_PAREDE) estão no roteiro.
//
// O movimento são três causas somadas:
// - a rolagem diz onde a cabeça está, e o corpo a segue com atraso ("segue"): quando ela freia,
//   ele chega por trás, encurta e engrossa; quando ela escorrega, ele estica e afina;
// - os apoios são onde ele engrossa contra a parede. Andam com a rua, e não com ele: o mesmo
//   prédio fica empurrado enquanto o corpo desce por ele, como um bicho numa fenda;
// - o esforço é do relógio, para quem para de rolar: ele junta o corpo, dá o bote, segura no
//   quase-toque e escorrega de volta. Com reduzir movimento, não existe.
//
// As listas são chaves [rolagem, valor], suaves entre uma e outra.
import { CAMINHO, chaves } from './roteiro.js';

// Dali em diante ele é o de sempre: tudo aqui já chegou ao valor neutro.
const DE = 0.44;
const ATE = 0.765;

export const ENTRADA = {
  // O caminho pelo meio da fresta (os campos são os de CAMINHO). Volta ao de sempre um ponto
  // depois do outro, da cabeça para o rabo: de uma vez só, o corpo dava uma chicotada.
  caminho: { torce: 0.6, afina: 12, pontos: [[5, 14], [9, 15.5], [14, 17], [22, 20]] },
  volta: [
    [[0.575, 0], [0.665, 1]],
    [[0.585, 0], [0.71, 1]],
    [[0.6, 0], [0.75, 1]],
    [[0.6, 0], [0.765, 1]],
  ],
  voltaTorce: [[0.59, 0], [0.75, 1]],

  // O corpo.
  segue: [[0.645, 0.005], [0.72, 0]], // o atraso, em rolagem por raio do corpo
  engrossa: [[0.7, 1.5], [0.76, 0]], // quanto a grossura responde a encurtar e a esticar
  largura: [[0.45, 0.6], [0.56, 0.72], [0.6, 0.78], [0.66, 1]], // de parede a parede
  altura: [[0.45, 1.1], [0.62, 1.12], [0.69, 1]], // no outro sentido
  vao: [[0.45, 0.9], [0.54, 1.12], [0.585, 1.05], [0.615, 1.3], [0.645, 2.2], [0.695, 12]], // a meia largura que cabe entre as paredes
  // Onde ele se apoia: o quanto alarga e achata ali, de quanto em quanto da rua ("passo") e o
  // quanto passa do vão ("empurra").
  apoia: [[0.46, 0], [0.5, 1], [0.635, 1], [0.695, 0]],
  apoios: { largo: 0.3, alto: 0.1, passo: 3.4, empurra: 0.45 },
  // O esforço: quanto a cabeça avança ("puxa", unidades) e até onde do corpo ("ate"), o atraso
  // de um trecho para o outro (segundos por raio), o que a boca abre e o corpo torce (graus) e
  // quanto dura uma tentativa (segundos).
  esforca: [[0.49, 0], [0.525, 1], [0.62, 1], [0.65, 0]],
  esforco: { puxa: 1.3, ate: 3.4, atraso: 0.14, abre: 14, torce: 10, periodo: [2.9, 4.3] },

  // A cabeça: inclina para o escolhido ("inclina", unidades), de rosto para quem olha
  // ("paraQuemOlha", de 0 a 1), e a borda da boca do lado dele estica na frente ("alcanca").
  busca: [[0.525, 0], [0.578, 0.9], [0.64, 1], [0.652, 1], [0.7, 0]],
  inclina: 1.2,
  alcanca: 0.5,
  paraQuemOlha: [[0.54, 0], [0.585, 1], [0.63, 0.7], [0.7, 0]],
  // As torres da frente, dobradas para fora e mais curtas: sem isso tapavam a boca.
  tampa: [[0.53, 0.55], [0.585, 2], [0.655, 2], [0.7, 1]],
  encolhe: [[0.52, 0], [0.55, 0.55], [0.655, 0.5], [0.7, 0]],

  // A luz da rua acesa também bate nele.
  ambiente: [[0.45, 0.26], [0.6, 0.2], [0.69, 0.07]],

  // A rua (cidade.js, ABRIR): a folga e o alcance de quando ela cede; "cede" é a zona larga, em
  // que o prédio que tem de andar mais começa mais cedo (1; 0 é a de sempre); "raspa", o quanto
  // estremece o prédio em que ele encosta (unidades do original).
  naMedida: [[0.62, 1], [0.668, 0]], // 1: a parede cede na medida exata do corpo; 0: em esferas
  gordo: [[0.625, 1], [0.655, 1.4], [0.68, 1.25], [0.72, 1]], // a mais, enquanto ele sai do meio dela
  folga: [[0.5, 2], [0.55, 3.6], [0.6, 3.4], [0.668, 7]],
  alcance: [[0.5, 10], [0.62, 14], [0.668, 34]],
  cede: [[0.715, 1], [0.765, 0]],
  raspa: 1.6,
};

const NO_CORPO = ['segue', 'engrossa', 'largura', 'altura', 'vao', 'apoia', 'esforca', 'busca', 'paraQuemOlha', 'tampa', 'encolhe', 'ambiente', 'naMedida', 'gordo'];
const agora = {
  p: 0,
  torce: 0,
  afina: 0,
  pontos: CAMINHO.pontos.map(() => [0, 0]),
  rua: { folga: 0, alcance: 0, cede: 0, raspa: 0, segundos: 0 },
};
NO_CORPO.forEach((nome) => {
  agora[nome] = 0;
});
const misturar = (a, b, t) => a + (b - a) * t;

// A entrada na rolagem p (sempre o mesmo objeto), ou null fora dela.
export function entradaEm(p) {
  if (p < DE || p >= ATE) return null;
  const { caminho, volta } = ENTRADA;
  agora.p = p;
  for (let i = 0; i < NO_CORPO.length; i += 1) agora[NO_CORPO[i]] = chaves(ENTRADA[NO_CORPO[i]], p);
  let v = 0;
  for (let i = 0; i < agora.pontos.length; i += 1) {
    v = chaves(volta[i], p);
    agora.pontos[i][0] = misturar(caminho.pontos[i][0], CAMINHO.pontos[i][0], v);
    agora.pontos[i][1] = misturar(caminho.pontos[i][1], CAMINHO.pontos[i][1], v);
  }
  agora.afina = misturar(caminho.afina, CAMINHO.afina, v); // com o último ponto, o rabo
  agora.torce = misturar(caminho.torce, CAMINHO.torce, chaves(ENTRADA.voltaTorce, p));
  const { rua } = agora;
  rua.folga = chaves(ENTRADA.folga, p);
  rua.alcance = chaves(ENTRADA.alcance, p);
  rua.cede = chaves(ENTRADA.cede, p);
  rua.raspa = ENTRADA.raspa * agora.apoia;
  return agora;
}
