// Reserva para um par de seções sem transição própria: A some enquanto B aparece.

import { texture, uniform, mix } from 'three/tsl';
import { criarQuadro, desenharAmbas } from './comum.js';

export function criarMistura({ texA, texB }) {
  const t = uniform(0);
  const quadro = criarQuadro(mix(texture(texA), texture(texB), t));

  return {
    redimensionar() {},
    compor(renderer, progresso, contexto) {
      t.value = progresso;
      desenharAmbas(contexto);
      quadro.render(renderer);
    },
  };
}
