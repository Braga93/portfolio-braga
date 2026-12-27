// A passagem da queda para as pílulas (2026-12-21): a brasa da queda é o olho do gigante. Na passagem,
// a imagem das pílulas já é a do fim da queda: o preto, a mesma brasa no mesmo lugar e a cor da queda
// (scenes/pilulas.js, que a recebe de scenes/queda.js pelo gerenciador). Só ela se desenha, e não há o
// que misturar: a passagem não se vê. Com reduzir movimento, as pílulas aparecem já no fim, e a passagem
// é a mistura de antes.

import { texture, uniform, mix } from 'three/tsl';
import { criarQuadro, desenharAmbas } from './comum.js';

export function criarPassagemDaBrasa({ texA, texB }) {
  const t = uniform(0);
  const quadro = criarQuadro(mix(texture(texA), texture(texB), t));

  return {
    redimensionar() {},
    compor(renderer, progresso, contexto) {
      if (!contexto.reduzirMovimento) {
        contexto.desenhar(contexto.b, null);
        return;
      }
      t.value = progresso;
      desenharAmbas(contexto);
      quadro.render(renderer);
    },
  };
}
