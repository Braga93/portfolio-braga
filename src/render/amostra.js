// A rolagem no instante do quadro (docs/portfolio/Desempenho.md). A página lê a rolagem no relógio
// dela e manda; o worker desenha no dele. Às vezes o recado chega antes do quadro, às
// vezes depois, e a cena andava ora um passo, ora nenhum, ora dois: uma tremida fina,
// mesmo sem perder quadro nenhum. Aqui a posição é levada até a hora do quadro, pela
// velocidade entre os dois últimos recados.
//
// Todos os números da rolagem que as cenas usam andam em linha reta com ela, entre 0 e 1:
// vale a mesma conta em cada um.
const ADIANTA = 34; // ms, no máximo, que se leva para a frente
const SALTO = 0.3; // telas entre dois recados: acima disso é um salto, e não se prevê
const EMBALO = 1.5; // só se prevê até tantas vezes o passo anterior: na arrancada, nada

export function criarAmostra() {
  let antes = null; // { quando, scroll } dos dois últimos recados
  let agora = null;
  let andava = 0; // telas por ms, entre os dois recados de antes
  const scroll = {};
  const estado = {};

  const entre = (a, b, k, teto = 1) => Math.min(Math.max(b + (b - a) * k, 0), teto);

  return {
    receber(recado, quando) {
      andava = antes && agora.quando > antes.quando ? (agora.recado.scroll.telas - antes.recado.scroll.telas) / (agora.quando - antes.quando) : 0;
      antes = agora;
      agora = { recado, quando };
    },
    // O estado para desenhar em "quando" (ms, no relógio do computador).
    em(quando) {
      if (!agora) return null;
      const { recado } = agora;
      const b = recado.scroll;
      const a = antes?.recado.scroll;
      const passo = a ? agora.quando - antes.quando : 0;
      const parado = !a || a.telas === b.telas || a.progressoSecoes.length !== b.progressoSecoes.length;
      if (parado || !(passo > 0.5) || passo > 200 || Math.abs(b.telas - a.telas) > SALTO) return recado;
      let k = Math.min(Math.max(quando - agora.quando, -passo), ADIANTA) / passo;
      const anda = (b.telas - a.telas) / passo;
      if (k > 0) k *= Math.min(Math.max((andava / anda) * EMBALO, 0), 1);
      Object.assign(scroll, b);
      scroll.telas = entre(a.telas, b.telas, k, Infinity);
      scroll.posicao = entre(a.posicao, b.posicao, k, Infinity);
      scroll.progresso = entre(a.progresso, b.progresso, k);
      scroll.progressoSecoes = b.progressoSecoes.map((v, i) => entre(a.progressoSecoes[i], v, k));
      scroll.transicoes = b.transicoes.map((v, i) => entre(a.transicoes[i], v, k));
      if (b.secao >= 0) scroll.progressoSecao = scroll.progressoSecoes[b.secao];
      Object.assign(estado, recado);
      estado.scroll = scroll;
      return estado;
    },
  };
}
