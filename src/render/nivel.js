// Os níveis de qualidade do desenho (a E4 da queda, docs/queda/Plano da sessão
// 4.md). Num aparelho que não dá conta, o site baixa a densidade de pixels, e
// nada mais: a história, as cenas e os clarões são os mesmos em todo nível.
//
// Começa sempre no nível 0, o de sempre. Se a taxa ficar abaixo de PISO por
// SEGUIDAS medidas seguidas, desce ao próximo nível que muda alguma coisa nesta
// tela (numa de densidade 1, o nível 1 é igual ao 0: medido na E4, os qps não
// mudavam, e a descida desistia ali). Se descer não ajudou (um aparelho
// que limita a própria taxa, como um celular poupando bateria), volta ao que
// era e não mede mais: não adianta borrar a imagem de graça.
//
// "tela": o máximo da densidade da fila do pós, que desenha no tamanho da tela;
// "cena": o máximo da densidade dos alvos onde as cenas desenham.
export const NIVEIS = [
  { tela: 2, cena: 1.5 },
  { tela: 1.5, cena: 1 },
  { tela: 1, cena: 0.7 },
];
const PISO = 40; // qps
const JANELA = 2; // segundos de cada medida
const SEGUIDAS = 2;
const DESCANSO = 3; // segundos sem medir depois de uma troca (e no começo)
const PAUSA = 1; // um quadro mais longo que isto é a aba que voltou, não lentidão
const AJUDOU = 1.1; // quantas vezes a taxa tem de subir para a descida valer

export function criarNivel() {
  let atual = 0;
  let acabou = false;
  let antes = null;
  let tempo = -DESCANSO;
  let quadros = 0;
  let baixas = 0;
  let taxaDeAntes = null; // a taxa que fez descer, para saber se ajudou
  let voltarA = 0;

  function trocar(para) {
    atual = para;
    tempo = -DESCANSO;
    quadros = 0;
    baixas = 0;
    return true;
  }

  return {
    get atual() {
      return atual;
    },
    get limites() {
      return NIVEIS[atual];
    },
    // Prende num nível (?nivel=1, para ver e medir cada um).
    prender(nivel) {
      acabou = true;
      atual = Math.min(Math.max(Math.trunc(nivel), 0), NIVEIS.length - 1);
    },
    // A cada quadro desenhado, com o relógio em segundos. Devolve true quando o
    // nível muda (quem chama refaz os tamanhos).
    // "densidade": a da tela (devicePixelRatio, já limitada pela página).
    medir(segundos, densidade = 2) {
      if (acabou) return false;
      const passo = antes === null ? 0 : segundos - antes;
      antes = segundos;
      if (passo <= 0 || passo > PAUSA) {
        tempo = Math.min(tempo, 0);
        quadros = 0;
        return false;
      }
      const media = tempo >= 0;
      tempo += passo;
      if (!media) return false;
      quadros += 1;
      if (tempo < JANELA) return false;
      const taxa = quadros / tempo;
      tempo = 0;
      quadros = 0;
      if (taxaDeAntes !== null) {
        const ajudou = taxa >= taxaDeAntes * AJUDOU;
        taxaDeAntes = null;
        if (!ajudou) {
          acabou = true;
          return trocar(voltarA);
        }
      }
      baixas = taxa < PISO ? baixas + 1 : 0;
      if (baixas < SEGUIDAS) return false;
      const pontos = ({ tela, cena }) => Math.min(densidade, tela) * 10 + Math.min(densidade, tela, cena);
      const proximo = NIVEIS.findIndex((n, i) => i > atual && pontos(n) < pontos(NIVEIS[atual]));
      if (proximo < 0) {
        acabou = true;
        return false;
      }
      taxaDeAntes = taxa;
      voltarA = atual;
      return trocar(proximo);
    },
  };
}
