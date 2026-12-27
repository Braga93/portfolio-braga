// O ar da sala: o que há entre quem olha e a cabeça do gigante (docs/portfolio/pilulas/Roteiro da entrada.md, "O ar
// da sala", aprovado pelo Braga em 2026-12-22). Um véu no tom exato do fundo, que cresce com a distância
// dentro da própria cabeça: a testa, os óculos, o nariz e a boca ficam, e as orelhas, o cabelo e o
// contorno se perdem. É isso que a afasta das mãos, que estão perto e não têm véu.
//
// Tudo é conta na placa, sem textura e sem ruído (poeira, tufos e nuvens encolhiam o gigante ou viravam
// céu: docs/portfolio/Tentativas.md). "p" é um ponto da tela em alturas do quadro do Blender, como em sala.js.

import { clamp, exp, float, max, mix, sin, smoothstep, uniform } from 'three/tsl';

export const AR = {
  // O quanto o véu tapa na frente do rosto e nas orelhas, e onde ele cresce de um ao outro (em metros
  // atrás do meio da cabeça, no tamanho do modelo).
  perto: 0.26,
  longe: 0.91,
  de: -0.092,
  ate: 0.045,
  // As lentes são o preto dele e a armação é firme: recebem só este tanto do véu.
  lente: 0.4,
  armacao: 0.7,
  // O quanto ele cede na boca, que tem de se ver, e na testa, que fica um pouco mais clara que ela (ao
  // contrário, parecia luz de baixo). O centro e as larguras da testa são em alturas da cabeça.
  boca: 0.5,
  testa: { quanto: 0.6, meio: -0.1, largo: 0.3, alto: 0.1 },
  // Faixas muito largas e lentas dão um respiro ao véu (na frente do rosto, só um quarto) e à luz do fundo.
  respira: 0.3,
  naFrente: 0.25,
  fundo: 0.2,
};

// O relógio do ar, em segundos: o da entrada, que segue na espera. Assim toda entrada tem o mesmo ar.
export const relogioDoAr = uniform(0);

const gauss = (x) => exp(x.mul(x).negate());

// Uma faixa larga e deitada, de -1 a 1, que se deforma e anda devagar ("e": quantas cabem; "f": a fase).
const faixa = (p, e, f) => {
  const t = relogioDoAr;
  const deitada = sin(p.x.mul(1.3 * e).add(sin(p.y.mul(2.1 * e).add(t.mul(0.05)).add(f)).mul(0.9)).add(t.mul(0.035)).add(f * 1.7));
  return deitada.mul(sin(p.y.mul(3.1 * e).add(sin(p.x.mul(0.8 * e).sub(t.mul(0.04)).add(f * 2.3)).mul(1.2)).sub(t.mul(0.03))));
};

// O quanto resta da luz do alto num ponto do fundo.
export const arNoFundo = (p) => max(float(1).add(faixa(p, 1.5, 3.7).mul(AR.fundo)), 0);

// O quanto o véu tapa de um ponto da cabeça. "atras": metros atrás do meio dela, no tamanho do modelo;
// "lado" e "acima": em alturas da cabeça, do meio dela; "naBoca": o quanto o ponto está em volta da boca;
// "parte": 'lente', 'armacao' ou nada.
export function veuDoAr(p, { atras, lado, acima, naBoca, parte }) {
  const { testa } = AR;
  const longe = smoothstep(AR.de, AR.ate, atras);
  const naTesta = gauss(lado.div(testa.largo)).mul(gauss(acima.sub(testa.meio).div(testa.alto)));
  const daParte = parte ? float(AR[parte]) : float(1).sub(max(naBoca.mul(AR.boca), naTesta.mul(testa.quanto)));
  const respiro = faixa(p, 0.9, 11.3).mul(AR.respira).mul(mix(float(AR.naFrente), float(1), longe));
  return clamp(mix(float(AR.perto), float(AR.longe), longe).mul(daParte).mul(respiro.add(1)), 0, 0.95);
}
