// Inércia: o valor mostrado corre atrás da meta. Amortecimento exponencial
// com constante de tempo em segundos (independente da taxa de quadros) e uma
// mola amortecida para o que passa do ponto e volta.
// Ver docs/animation/organic-motion.md.

// Fração do caminho até a meta que se anda em dt com constante de tempo tau:
// 63% em tau segundos, 95% em 3 tau.
export const fator = (tau, dt) => (tau <= 0 ? 1 : 1 - Math.exp(-dt / tau));

export const amortecer = (atual, meta, tau, dt) => atual + (meta - atual) * fator(tau, dt);

// Sobe com uma constante e desce com outra (abrir rápido, fechar devagar).
export const amortecerAssimetrico = (atual, meta, tauSobe, tauDesce, dt) =>
  amortecer(atual, meta, meta > atual ? tauSobe : tauDesce, dt);

// Vector2/Vector3/Color, no lugar.
export const amortecerVetor = (atual, meta, tau, dt) => atual.lerp(meta, fator(tau, dt));

// O dt das cenas: 0 no primeiro quadro, e nunca mais que "maximo" (uma aba que
// ficou escondida não salta). Uso: const dtDe = criarRelogio(); ... const dt = dtDe(segundos).
export function criarRelogio(maximo = 0.1) {
  let antes = null;
  return (segundos) => {
    const dt = antes === null ? 0 : Math.min(Math.max(segundos - antes, 0), maximo);
    antes = segundos;
    return dt;
  };
}

// Mola amortecida de um valor: persegue a meta oscilando (amortecimento < 1)
// ou sem oscilar (1 = crítico). frequencia em Hz. Integração semi-implícita
// em passos pequenos, estável para qualquer dt limitado.
export class Mola {
  constructor({ frequencia = 2, amortecimento = 1, valor = 0, velocidade = 0 } = {}) {
    this.w = 2 * Math.PI * frequencia;
    this.zeta = amortecimento;
    this.valor = valor;
    this.velocidade = velocidade;
  }

  // Um empurrão instantâneo (na unidade do valor por segundo).
  impulso(quanto) {
    this.velocidade += quanto;
    return this;
  }

  fixar(valor) {
    this.valor = valor;
    this.velocidade = 0;
    return this;
  }

  passo(meta, dt) {
    if (dt <= 0) return this.valor;
    const n = Math.max(1, Math.ceil(dt / 0.004));
    const h = dt / n;
    for (let k = 0; k < n; k += 1) {
      const acel = -this.w * this.w * (this.valor - meta) - 2 * this.zeta * this.w * this.velocidade;
      this.velocidade += acel * h;
      this.valor += this.velocidade * h;
    }
    return this.valor;
  }
}
