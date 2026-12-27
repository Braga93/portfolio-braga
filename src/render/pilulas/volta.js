// A volta do gigante (docs/portfolio/pilulas/Roteiro da entrada.md, "A volta, para quem já viu"): ele nunca saiu dali. Quem
// já viu as pílulas nas mãos abertas, nesta visita, não vê a entrada outra vez: a brasa da queda apaga, há um
// instante de preto, e a luz volta pela direita (a mão azul, o rosto, a mão vermelha). Ele já está de mãos
// abertas, respirando, como foi deixado. Só a luz se mexe, e a frase do fim da queda não repete.
//
// É um trecho do relógio da entrada que só ela usa (de DE_VOLTA em diante, em scenes/pilulas.js), e uma conta
// fechada sobre ele: o mesmo instante dá a mesma imagem, e quem sobe no meio dela a vê andar para trás
// (saida.js), até a brasa.

const limitar = (x) => Math.min(Math.max(x, 0), 1);
const degrau = (a, b, x) => {
  const q = limitar((x - a) / (b - a));
  return q * q * (3 - 2 * q);
};

export const VOLTA = {
  // Os tempos, em segundos.
  brasa: 1.15, // a brasa apaga, no desenho da saída ao contrário
  preto: 0.2,
  luz: 6.8, // a luz atravessa a tela; a parte que se nota acaba uns 1,5 s antes
  inteiro: 5.6, // ele já está todo aceso: quem sobe daí em diante vê a saída de sempre
  // Quem sobe no meio dela a vê andar para trás: a no máximo tantas vezes o passo, ou o que for preciso para já só
  // haver a brasa neste ponto da queda (em telas; a -0,99 a luz do homem volta).
  corre: 7,
  ate: -0.97,
  fundo: 1.2, // o cinza da sala volta neste tanto, junto com o começo dela
  // Quanto tempo depois da oferta ele é reencontrado: a primeira passagem do escuro (escuro.js) já acabou, e a
  // seguinte vem uns 45 s depois. Sem isso, seriam três escuros quase seguidos.
  descansado: 37,
  // A cor da palma e a pílula clareiam com a luz que chega à mão (elevada a isto), a pílula um pouco depois: acesa
  // no preto, sem mão, ela pareceria brotar do nada; acendendo mais depressa que a mão, parecia uma lâmpada.
  palma: 1.4,
  pilula: 2,
};
const ACENDE = VOLTA.brasa + VOLTA.preto;
export const DURA_A_VOLTA = ACENDE + VOLTA.luz;
export const ELE_INTEIRO = ACENDE + VOLTA.inteiro;

// "w": segundos desde que a volta começou. null: ela já acabou (ou não há volta).
const diz = { brasa: null, luz: 0, fundo: 0 };
export function aVolta(w) {
  if (!(w < DURA_A_VOLTA)) return null;
  diz.brasa = w < VOLTA.brasa ? 1 - Math.max(w, 0) / VOLTA.brasa : null;
  diz.luz = limitar((w - ACENDE) / VOLTA.luz);
  diz.fundo = degrau(ACENDE, ACENDE + VOLTA.fundo, w);
  return diz;
}
// Da luz que chega à mão (de 0 a 1), a da palma e a da pílula.
export const daPalma = (luz) => luz ** VOLTA.palma;
export const daPilula = (luz) => luz ** VOLTA.pilula;
