// Atravessar o chão (corredor → queda). Na gravação do corredor
// (material/referencia/sessao_bracos.mp4, 23,5–25,6 s; material/medicao/
// 7-passagem.jpg, 7-passagem-cidade.jpg e 7-passagem-pagina.jpg): a cidade (B)
// sobe por baixo, separada do corredor por uma linha reta, até sobrar só uma
// faixa fina do corredor no alto. A imagem do corredor (A) fica no lugar (o
// ponto de fuga não sai do alto da tela); quem continua se mexendo é a câmera
// dele, que segue descendo até quase a esteira (scenes/corredor.js), e por isso
// o chão do corredor parece correr para cima junto com a linha. A cidade sobe
// como uma página, colada à linha.
//
// A linha fica reta na tela, como no original, mesmo depois da lente de TV
// (pos/lente.js), que curvaria uma linha reta desenhada antes dela. Por isso
// a montagem é feita em coordenadas da tela: para cada ponto da imagem com
// margem, acha o ponto da tela que a lente vai mostrar ali (telaDaBusca),
// decide nele se é A ou B e sobe a página da cidade na tela; depois volta para
// onde a lente busca cada página (buscaDaLente). Cada página continua curvada
// pela lente como a cena dela, só a divisa entre as duas fica reta.

import { texture, uniform, uv, vec2, mix, step, float } from 'three/tsl';
import { suave, criarQuadro, desenharAmbas } from './comum.js';
import { buscaDaLente, telaDaBusca } from '../pos/lente.js';

// De −1..1 (centro em 0) para uv de 0..1, e o contrário.
const paraUv = (p) => p.mul(0.5).add(0.5);
const doUv = (p) => p.sub(0.5).mul(2);

export function criarChao({ texA, texB }) {
  const subida = uniform(0); // quanto a cidade subiu: 0 = só A, 1 = só B

  // O ponto da tela (uv, y para baixo) que a lente mostra neste pixel.
  const tela = paraUv(telaDaBusca(doUv(uv())));
  const altura = float(1).sub(tela.y); // y para cima: 0 no pé da tela, 1 no topo
  const abaixo = step(altura, subida);

  // Subir a página da cidade na tela é somar em y; depois, onde a lente a busca.
  const busca = (y) => paraUv(buscaDaLente(doUv(vec2(tela.x, y))));
  const corA = texture(texA, uv());
  const corB = texture(texB, busca(tela.y.add(subida).sub(1)));
  const quadro = criarQuadro(mix(corA, corB, abaixo));

  return {
    redimensionar() {},
    compor(renderer, t, contexto) {
      subida.value = suave(t);
      desenharAmbas(contexto);
      quadro.render(renderer);
    },
  };
}
