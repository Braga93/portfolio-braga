// Os níveis de qualidade do desenho (a E4 da queda, docs/portfolio/queda/Plano da sessão
// 4.md). Num aparelho que não dá conta, o site baixa a densidade de pixels, e
// nada mais: a história, as cenas e os clarões são os mesmos em todo nível.
//
// Começa sempre no nível 0, o de sempre. Se a taxa ficar abaixo do piso por
// SEGUIDAS medidas seguidas, desce ao próximo nível que muda alguma coisa nesta
// tela (numa de densidade 1, o nível 1 é igual ao 0: medido na E4, os qps não
// mudavam, e a descida desistia ali). Se descer não ajudou (um aparelho
// que limita a própria taxa, como um celular poupando bateria), volta ao que
// era e não mede mais: não adianta borrar a imagem de graça.
//
// Num aparelho leve (render/aparelho.js) a lista é outra: ele começa já mais leve (e mais ainda se a cena caiu há
// pouco) e nunca volta ao que era: quem não dá conta trava, e a imagem é pequena. O nível se escolhe atrás do preloader,
// pelo tempo que a placa leva num quadro (escolherNivel, em app.js): lá a página rola com a mesma placa, e um quadro
// longo trava o dedo mesmo quando a cena chega aos 30 por segundo. Depois disso o ritmo (ritmo.js) segura em 30 firmes
// quando 60 não cabem, e só abaixo disso o nível ainda desce.
//
// "tela": o máximo da densidade da fila do pós, que desenha no tamanho da tela;
// "cena": o máximo da densidade dos alvos onde as cenas desenham.
export const NIVEIS = [
  { tela: 2, cena: 1.5 },
  { tela: 1.5, cena: 1 },
  { tela: 1, cena: 0.7 },
];
export const NIVEIS_LEVES = [
  { tela: 1.5, cena: 1.5 },
  { tela: 1.25, cena: 1.25 },
  { tela: 1, cena: 1 },
  { tela: 0.8, cena: 0.8 },
];
const COMECO_LEVE = 1;
export const QUADRO_CABE = 12; // ms: o quadro que ainda deixa a placa livre para a página rolar
// piso: qps; janela: segundos de cada medida; descanso: segundos sem medir depois de uma troca (e no começo).
// pausa: um quadro mais longo que isto (s) é a aba que voltou, não lentidão. (Num celular lento um quadro pode levar segundos.)
const MEDE = { piso: 40, janela: 2, descanso: 3, pausa: 1 };
const MEDE_LEVE = { piso: 26, janela: 1, descanso: 1, pausa: 4 };
const SEGUIDAS = 2;
const AJUDOU = 1.1; // quantas vezes a taxa tem de subir para a descida valer

export function criarNivel({ leve = false, quedas = 0 } = {}) {
  const niveis = leve ? NIVEIS_LEVES : NIVEIS;
  const { piso: PISO, janela: JANELA, descanso: DESCANSO, pausa: PAUSA } = leve ? MEDE_LEVE : MEDE;
  let atual = leve ? Math.min(COMECO_LEVE + quedas, niveis.length - 1) : 0;
  let acabou = false;
  let antes = null;
  let tempo = -DESCANSO;
  let quadros = 0;
  let baixas = 0;
  let taxaDeAntes = null; // a taxa que fez descer, para saber se ajudou
  let voltarA = 0;

  function abaixo(densidade) {
    const pontos = ({ tela, cena }) => Math.min(densidade, tela) * 10 + Math.min(densidade, tela, cena);
    return niveis.findIndex((n, i) => i > atual && pontos(n) < pontos(niveis[atual]));
  }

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
    get preso() {
      return acabou;
    },
    get limites() {
      return niveis[atual];
    },
    // O próximo nível que muda alguma coisa nesta tela; false se não há.
    descer(densidade = 2) {
      const proximo = acabou ? -1 : abaixo(densidade);
      return proximo >= 0 && trocar(proximo);
    },
    // Volta a um nível: descer dele não ajudou.
    voltar: (para) => trocar(para),
    // Prende num nível (?nivel=1, para ver e medir cada um).
    prender(nivel) {
      acabou = true;
      atual = Math.min(Math.max(Math.trunc(nivel), 0), niveis.length - 1);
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
        if (!ajudou && !leve) {
          acabou = true;
          return trocar(voltarA);
        }
      }
      baixas = taxa < PISO ? baixas + 1 : 0;
      if (baixas < SEGUIDAS) return false;
      const proximo = abaixo(densidade);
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
