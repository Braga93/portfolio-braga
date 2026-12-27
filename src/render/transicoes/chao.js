// Atravessar o chão (corredor → queda), como no código do original (scene:
// Ms e Ff; render-app: TL, as "wipes"): a cidade (B) aparece por baixo,
// separada do corredor (A) por uma linha reta que sobe a passo constante com a
// rolagem, do pé ao topo da tela. Cada cena fica no lugar dela, com a própria
// câmera: a linha só escolhe qual se vê em cada ponto. O que se mexe é a
// câmera de cada uma: a do corredor continua descendo até o chão
// (scenes/corredor.js) e a cidade já anda durante a cortina, porque a viagem
// dela começa no começo da cortina (scenes/queda.js).
//
// A linha fica reta na tela, como no original, mesmo depois da lente de TV
// (pos/lente.js), que curvaria uma linha reta desenhada antes dela. Por isso
// a decisão é feita em coordenadas da tela: para cada ponto da imagem com
// margem, acha o ponto da tela que a lente vai mostrar ali (telaDaBusca) e
// decide nele se é A ou B. Cada imagem continua curvada pela lente como a
// cena dela, só a divisa entre as duas fica reta.

import { texture, uniform, uv, mix, step, float } from 'three/tsl';
import { criarQuadro } from './comum.js';
import { buscarNaTela, telaDaBusca } from '../pos/lente.js';

// De −1..1 (centro em 0) para uv de 0..1, e o contrário.
const paraUv = (p) => p.mul(0.5).add(0.5);
const doUv = (p) => p.sub(0.5).mul(2);

export function criarChao({ texA, texB }) {
  const subida = uniform(0); // a altura da linha: 0 = só A, 1 = só B

  // O ponto da tela (uv, y para baixo) que a lente mostra neste pixel.
  const tela = paraUv(telaDaBusca(doUv(uv())));
  const altura = float(1).sub(tela.y); // y para cima: 0 no pé da tela, 1 no topo
  const abaixo = step(altura, subida);

  const corA = texture(texA, uv());
  const corB = texture(texB, uv());
  const quadro = criarQuadro(mix(corA, corB, abaixo));

  // Até onde cada imagem aparece (0 no alto, 1 no pé): a linha da tela, levada à imagem pela lente, é uma curva.
  const janelaA = { x0: 0, y0: 0, x1: 1, y1: 1 };
  const janelaB = { x0: 0, y0: 0, x1: 1, y1: 1 };
  function medirJanelas(t) {
    janelaA.y1 = 0;
    janelaB.y0 = 1;
    for (let x = -1; x <= 1; x += 0.25) {
      const y = buscarNaTela(x, 1 - 2 * t)[1] * 0.5 + 0.5;
      janelaA.y1 = Math.max(janelaA.y1, y);
      janelaB.y0 = Math.min(janelaB.y0, y);
    }
  }

  return {
    redimensionar() {},
    compor(renderer, t, { a, b, alvoA, alvoB, desenhar }) {
      subida.value = t;
      medirJanelas(t);
      desenhar(a, alvoA, janelaA);
      desenhar(b, alvoB, janelaB);
      quadro.render(renderer);
    },
  };
}
