// Curvas de ease do projeto. Todas limitam a entrada a [0, 1] e devolvem de 0
// a 1 (salvo as que dizem o contrário). Ver docs/animation/dramatic-timing.md.

export const limitar = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);

// 0 em "inicio", 1 em "fim", limitado.
export const trecho = (p, inicio, fim) => limitar((p - inicio) / (fim - inicio));

export const misturar = (a, b, t) => a + (b - a) * t;

// Acelera e freia (smoothstep).
export const suave = (v) => {
  const x = limitar(v);
  return x * x * (3 - 2 * x);
};

// Como suave, com a partida e a chegada ainda mais macias (quíntico).
export const maisSuave = (v) => {
  const x = limitar(v);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

// Só acelera (cúbico). Serve para um trecho que CONTINUA em outro, nunca para
// começar um movimento do nada.
export const entra = (v) => {
  const x = limitar(v);
  return x * x * x;
};

// Só freia (cúbico): parte em velocidade máxima. Nunca depois de um trecho que
// terminou parado (dá estalo de aceleração).
export const sai = (v) => {
  const x = limitar(v);
  return 1 - (1 - x) ** 3;
};

// Posição cuja velocidade é um sino assimétrico (meia senoide esticada): pico
// da velocidade em "pico" do tempo, desaceleração mais longa que a aceleração,
// média/pico = 2/π = 0,64. É a forma medida nos alcances reais (pico a 40%).
export function sino(v, pico = 0.4) {
  const x = limitar(v);
  if (x <= pico) return pico * (1 - Math.cos((Math.PI * x) / (2 * pico)));
  const u = 0.5 + (x - pico) / (2 * (1 - pico));
  return pico - (1 - pico) * Math.cos(Math.PI * u);
}

export const sino40 = (v) => sino(v, 0.4);

// Passa do ponto e volta (back-out). s: o quanto passa (1,4 ≈ 7%).
export function sobra(v, s = 1.4) {
  const x = limitar(v) - 1;
  return x * x * ((s + 1) * x + s) + 1;
}

// Hermite cúbica entre p0 e p1 com as tangentes m0 e m1 (na unidade de v).
export function hermite(p0, p1, m0, m1, v) {
  const x = limitar(v);
  const x2 = x * x;
  const x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * p0 + (x3 - 2 * x2 + x) * m0 + (-2 * x3 + 3 * x2) * p1 + (x3 - x2) * m1;
}

// Um clarão: sobe e desce em "duracao" a partir de "inicio"; 0 fora.
export function pulso(t, inicio, duracao) {
  const x = (t - inicio) / duracao;
  return x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0;
}

// Valor de uma trilha [[t, valor], ...] em t, com "ease" entre dois pontos
// (o mesmo que o trilho da câmera faz com maisSuave).
export function porChaves(chaves, t, ease = maisSuave) {
  if (!chaves?.length) return 0;
  if (t <= chaves[0][0]) return chaves[0][1];
  for (let i = 1; i < chaves.length; i += 1) {
    const [t1, v1] = chaves[i];
    if (t <= t1) {
      const [t0, v0] = chaves[i - 1];
      return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0));
    }
  }
  return chaves[chaves.length - 1][1];
}
