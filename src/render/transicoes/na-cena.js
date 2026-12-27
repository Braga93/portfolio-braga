// Transições feitas por dentro de uma das cenas: a cena vizinha vira uma
// textura que a cena mostra numa folha (hero → projetos e projetos → corredor).
// O movimento fica na cena, que recebe o progresso como transicao.entrada ou
// transicao.saida; aqui só se decide o que vai para a textura e o que vai para a tela.

// A cena que entra (B) mostra a que sai (A) e a leva embora.
export function criarEntradaNaCena() {
  return {
    redimensionar() {},
    compor(renderer, t, { a, b, alvoA, desenhar }) {
      desenhar(a, alvoA);
      desenhar(b, null);
    },
  };
}

// A cena que sai (A) mostra a que entra (B) e a traz até ocupar a tela.
export function criarSaidaNaCena() {
  return {
    redimensionar() {},
    compor(renderer, t, { a, b, alvoB, desenhar, janelaDeB }) {
      desenhar(b, alvoB, janelaDeB);
      desenhar(a, null);
    },
  };
}
