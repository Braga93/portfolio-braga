// Rastro do mouse: uma textura pequena, do tamanho de um quarto da tela, que
// guarda por onde o cursor passou e vai apagando com o tempo.
//
// Cada quadro desenha a textura de novo a partir da anterior (duas texturas
// que se revezam): o que estava lá esmaece, e o trecho entre a posição de antes
// e a de agora do cursor é pintado. Pintar o trecho, e não só o ponto, evita
// buracos quando o mouse anda rápido.
//
// Canais: r = intensidade (0 a 1); g, b = velocidade do cursor quando passou
// por ali, em unidades da tela por segundo (hoje só o passo "rastro" do
// painel ?debug lê, e só a intensidade).
//
// Coordenadas: uv da tela, com y para baixo, como o uv do QuadMesh.

import * as THREE from 'three/webgpu';
import { texture, uniform, uv, vec2, vec4, float, dot, clamp, max, length, smoothstep, mix } from 'three/tsl';

// Grava os canais como estão, negativos inclusive (a velocidade para a
// esquerda e para cima). Pelo colorNode de um material comum, os negativos
// chegavam como zero.
function criarQuadro(saida) {
  const material = new THREE.NodeMaterial();
  material.depthTest = false;
  material.depthWrite = false;
  material.blending = THREE.NoBlending;
  material.fragmentNode = saida;
  return new THREE.QuadMesh(material);
}

const ESCALA = 0.25; // da tela, em pixels CSS
const LADO_MINIMO = 64;
const RAIO = 0.045; // do pincel, em alturas da tela
const MEIA_VIDA = 0.35; // segundos para a intensidade cair pela metade
const VELOCIDADE_CHEIA = 1.5; // unidades da tela por segundo que pintam com força total
const SALTO_MAXIMO = 0.5; // um salto maior que isso (o cursor voltando à página) não pinta um traço

function criarAlvoRastro() {
  return new THREE.RenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
  });
}

export function criarRastro() {
  const alvos = [criarAlvoRastro(), criarAlvoRastro()];
  let atual = 0; // índice do alvo com o rastro mais novo

  // Lido no uv da tela; o valor (qual das duas texturas) troca a cada quadro.
  const anterior = texture(alvos[1].texture, uv());
  const ponto = uniform(new THREE.Vector2(-1, -1));
  const pontoAntes = uniform(new THREE.Vector2(-1, -1));
  const aspecto = uniform(1);
  const forca = uniform(0);
  const manter = uniform(1);
  const velocidade = uniform(new THREE.Vector2(0, 0));

  // Distância de cada pixel ao trecho entre as duas posições, com x corrigido
  // pela proporção para o pincel ser redondo.
  const p = uv();
  const pa = vec2(p.x.sub(pontoAntes.x).mul(aspecto), p.y.sub(pontoAntes.y));
  const ba = vec2(ponto.x.sub(pontoAntes.x).mul(aspecto), ponto.y.sub(pontoAntes.y));
  const h = clamp(dot(pa, ba).div(max(dot(ba, ba), float(1e-6))), 0, 1);
  const distancia = length(pa.sub(ba.mul(h)));
  const pincel = smoothstep(float(RAIO), float(0), distancia).mul(forca);

  const velho = anterior;
  const intensidade = max(velho.x.mul(manter), pincel);
  const direcao = mix(velho.yz.mul(manter), velocidade, pincel);
  const quadro = criarQuadro(vec4(intensidade, direcao, float(1)));

  let segundosAntes = null;
  let temPonto = false;

  return {
    // Textura com o rastro mais novo (muda a cada quadro: ler sempre daqui).
    get textura() {
      return alvos[atual].texture;
    },

    redimensionar(largura, altura) {
      const w = Math.max(LADO_MINIMO, Math.round(largura * ESCALA));
      const h = Math.max(LADO_MINIMO, Math.round(altura * ESCALA));
      alvos.forEach((alvo) => alvo.setSize(w, h));
      aspecto.value = largura / altura;
    },

    // ponteiro: estado.ponteiro (x e y de -1 a 1, y para cima).
    atualizar(renderer, ponteiro, segundos) {
      const dt = segundosAntes === null ? 0 : Math.min(Math.max(segundos - segundosAntes, 0), 0.1);
      segundosAntes = segundos;
      manter.value = Math.pow(0.5, dt / MEIA_VIDA);

      const u = (ponteiro.x + 1) / 2;
      const v = (1 - ponteiro.y) / 2;
      const salto = Math.hypot((u - ponto.value.x) * aspecto.value, v - ponto.value.y);
      if (!temPonto || salto > SALTO_MAXIMO) pontoAntes.value.set(u, v);
      else pontoAntes.value.copy(ponto.value);
      ponto.value.set(u, v);
      temPonto = ponteiro.dentro;
      forca.value = ponteiro.dentro ? Math.min(ponteiro.velocidade / VELOCIDADE_CHEIA, 1) : 0;
      velocidade.value.set(ponteiro.vx, -ponteiro.vy); // y para baixo, como o uv

      const proximo = 1 - atual;
      anterior.value = alvos[atual].texture;
      renderer.setRenderTarget(alvos[proximo]);
      quadro.render(renderer);
      atual = proximo;
    },
  };
}
