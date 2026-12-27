// A lente do site original (Dominik Fojcik, lida no código com a permissão do
// autor; material/medicao/b6-original-efeitos.md), sobre a tela inteira. É o
// primeiro passo do pós-processamento. Da tela para dentro, cada ponto busca a
// imagem passando por:
//
// 1. o vidro do tubo: e = ponto de −1 a 1; t = e / (0,98; 1) (o tubo tem 0,98
//    da largura); busca em e · (1 + V·|t|²) / (1 + V·|(1/0,98; 1)|²). Os cantos
//    ficam no lugar e o centro aumenta. V = 0,12 no carrossel; no hero ele cai
//    para 0,4 disso (o retrato curva menos); no celular, 0,012.
// 2. o zoom de 1,06 e o balanço de câmera na mão: um desvio pequeno, de
//    senos, que dá a volta a cada 12 s em passos de 30 por segundo (o mesmo
//    laço da fita). Some aos poucos com a sala de um projeto aberta.
// 3. o olho de peixe, só no carrossel: r = ponto · (proporção; 1);
//    busca em r − ((1 − r.y²)·F·r.x; (1 − r.x²)·F·r.y), com F = 1,2·forca e
//    forca de 0,1 (celular 0,2) com o carrossel girando até 0 com o hero ou o
//    corredor abertos. Com a sala de um projeto aberta, vai a 0 em 1,5 s.
//
// O olho de peixe busca acima e abaixo da tela. Por isso as cenas são
// desenhadas mais altas que a tela (MARGEM.y; na largura, nada a mais), com a
// câmera enxergando a mais na mesma medida (gerenciador.js):
//   margem = 1 + max(0, proporção² − 1)·forca·1,2, entre 1 e 2, arredondada
//   para linhas inteiras em cima e embaixo.

import * as THREE from 'three/webgpu';
import { texture, uv, vec2, float, uniform } from 'three/tsl';
import { criarQuadro } from '../transicoes/comum.js';

export const LENTE = {
  vidro: 0.12,
  vidroRetrato: 0.4, // fração do vidro com o hero aberto
  vidroCelular: 0.1, // fração do vidro no celular
  tubo: [0.98, 1],
  zoom: 1.06,
  olho: { forca: 0.1, celular: 0.2, ganho: 1.2, duracao: 1.5 },
  mao: { amortecer: 4 },
  laco: 12,
  quadros: 30,
};

// Celular, como no original: menos de 768 px de largura ou mais estreito que 4:3.
export const ehCelular = (largura, altura) => largura < 768 || largura * 3 < altura * 4;

// A margem de altura das cenas (a largura não tem). Muda com a janela
// (ajustarMargem, chamado pelo gerenciador).
export const MARGEM = { x: 1, y: 1 };
// O formato da tela, para as cenas (o worker não tem janela para perguntar).
export const TELA = { celular: false };

const u = {
  vidro: uniform(LENTE.vidro),
  escala: uniform(1 / LENTE.zoom),
  desvio: uniform(new THREE.Vector2()),
  olho: uniform(0), // já com o ganho de 1,2
  aspecto: uniform(16 / 9),
  margem: uniform(1),
};
const NORMA_TUBO = 1 / LENTE.tubo[0] ** 2 + 1 / LENTE.tubo[1] ** 2;

// Onde a lente busca a imagem para o ponto s da tela. s e o resultado vão de
// −1 a 1 a partir do centro (y para baixo, como o uv da tela); o resultado é
// medido na imagem com margem.
export function buscaDaLente(s) {
  const t = s.div(vec2(...LENTE.tubo));
  const tubo = s.mul(float(1).add(u.vidro.mul(t.dot(t)))).div(float(1).add(u.vidro.mul(NORMA_TUBO)));
  const fonte = tubo.mul(u.escala).add(u.desvio.mul(2));
  const r = fonte.mul(vec2(u.aspecto, 1));
  const r2 = r.mul(r);
  const puxa = vec2(float(1).sub(r2.y).mul(u.olho).mul(r.x), float(1).sub(r2.x).mul(u.olho).mul(r.y));
  return r.sub(puxa).div(vec2(u.aspecto, u.margem));
}

// O contrário: o ponto da tela que mostra o ponto c da imagem com margem.
// Sem fórmula fechada: passos de aproximação, cada um corrigindo pela
// ampliação do centro (a diferença fica bem abaixo de um pixel).
export function telaDaBusca(c) {
  const centro = vec2(float(1), u.margem)
    .mul(float(1).add(u.vidro.mul(NORMA_TUBO)))
    .div(u.escala.mul(float(1).sub(u.olho)));
  let s = c.sub(u.desvio.mul(2).div(vec2(u.aspecto, u.margem))).mul(centro);
  for (let i = 0; i < 6; i += 1) s = s.add(c.sub(buscaDaLente(s)).mul(centro));
  return s;
}

// A mesma busca em JavaScript, com os valores deste quadro (mouse e clique).
// x e y de −1 a 1, y para baixo; devolve [x, y] na imagem com margem.
export function buscarNaTela(x, y) {
  const V = u.vidro.value;
  const tx = x / LENTE.tubo[0];
  const ty = y / LENTE.tubo[1];
  const k = (1 + V * (tx * tx + ty * ty)) / (1 + V * NORMA_TUBO);
  const a = u.aspecto.value;
  const rx = (x * k * u.escala.value + 2 * u.desvio.value.x) * a;
  const ry = y * k * u.escala.value + 2 * u.desvio.value.y;
  const F = u.olho.value;
  return [(rx - (1 - ry * ry) * F * rx) / a, (ry - (1 - rx * rx) * F * ry) / u.margem.value];
}

// O contrário, em JavaScript: onde aparece na tela o ponto [x, y] da imagem com
// margem (de −1 a 1, y para baixo), em "saida". Os mesmos passos de telaDaBusca.
export function ondeApareceNaTela(x, y, saida) {
  const centro = (1 + u.vidro.value * NORMA_TUBO) / (u.escala.value * (1 - u.olho.value));
  let sx = x * centro;
  let sy = y * u.margem.value * centro;
  for (let i = 0; i < 6; i += 1) {
    const [bx, by] = buscarNaTela(sx, sy);
    sx += (x - bx) * centro;
    sy += (y - by) * u.margem.value * centro;
  }
  return saida.set(sx, sy);
}

// O quanto a lente amplia o meio da imagem fora do hero (o vidro e o zoom; o olho de peixe é só do
// carrossel): 1,32 no desktop, 1,09 no celular. A cena das pílulas abre a câmera nessa medida, para o meio
// da imagem ficar do tamanho do Blender (scenes/pilulas.js). Conta com o que a lente vai ter, e não com
// o valor do quadro anterior: a câmera se posiciona antes de a lente se ajustar, e numa troca de tamanho
// (ou numa captura de outro tamanho) a câmera ficava um quadro com a ampliação velha, 1,2× fechada.
export const ampliacaoNoCentro = (celular) => (1 + (celular ? LENTE.vidroCelular : 1) * LENTE.vidro * NORMA_TUBO) * LENTE.zoom;

// A margem para uma tela de "altura" pixels (os da textura) e proporção
// "aspecto": arredondada para linhas inteiras em cima e embaixo, como no
// original. Devolve a altura da textura com a margem.
export function ajustarMargem(altura, aspecto, celular) {
  const forca = celular ? LENTE.olho.celular : LENTE.olho.forca;
  const alvo = Math.min(Math.max(1 + Math.max(0, aspecto * aspecto - 1) * forca * LENTE.olho.ganho, 1), 2);
  const linhas = Math.ceil((altura * (alvo - 1)) / 2);
  const total = altura + 2 * linhas;
  MARGEM.y = total / altura;
  TELA.celular = celular;
  u.margem.value = MARGEM.y;
  u.aspecto.value = aspecto;
  return total;
}

const saidaCubica = (x) => 1 - (1 - x) ** 3;
const amortecer = (de, para, taxa, dt) => para + (de - para) * Math.exp(-taxa * dt);

// A imagem da cena como a lente a mostra em cada ponto da tela (coordenadas de −1 a 1 nos dois eixos, com o centro da
// tela em 0). Com o alfa da cena: é nele que vem o recorte das silhuetas da queda.
export const lerPelaLente = (imagem) => texture(imagem, buscaDaLente(uv().sub(0.5).mul(2)).mul(0.5).add(0.5));

export function criarLente(imagem) {
  const quadro = criarQuadro(lerPelaLente(imagem), { comAlfa: true });

  // Estado entre quadros.
  let mao = 1; // o balanço de câmera na mão (0 com a sala aberta)
  let olho = 0; // a força do olho de peixe mostrada
  let salaAntes = false;
  let animacao = null; // { de, inicio }: a força indo para a nova meta em 1,5 s

  return {
    // A cada quadro, com o estado do carrossel:
    // - retrato: o quanto o hero está aberto (0 a 1);
    // - aberto: o quanto o hero ou o corredor estão abertos, somados (até 1);
    // - sala: a sala de um projeto aberta (ou abrindo);
    // - celular, segundos, dt e reduzirMovimento;
    // - balanco: quanto do balanço a cena quer (1 é o do site).
    ajustar({ retrato = 0, aberto = 1, sala = false, celular = false, segundos = 0, dt = 0, reduzirMovimento = false, balanco = 1 }) {
      const vidro = celular ? LENTE.vidroCelular : 1 + (LENTE.vidroRetrato - 1) * retrato;
      u.vidro.value = vidro * LENTE.vidro;

      // O balanço: some com a sala aberta (amortecido em 4/s, como no original).
      mao = reduzirMovimento ? (sala ? 0 : 1) : amortecer(mao, sala ? 0 : 1, LENTE.mao.amortecer, dt);
      const fase = reduzirMovimento ? 0 : (segundos % LENTE.laco) / LENTE.laco;
      const quadros = LENTE.laco * LENTE.quadros;
      const a = (Math.floor(fase * quadros) / quadros) * 2 * Math.PI;
      u.desvio.value.set(
        mao * balanco * (0.003 * Math.sin(a * 2 + 0.5) + 0.002 * Math.sin(a * 3)),
        mao * balanco * (0.002 * Math.sin(a * 5 + 2) + 0.0015 * Math.sin(a * 7 + 1) + 0.00075 * Math.sin(a * 13)),
      );

      // O olho de peixe: a meta segue o carrossel; quando a sala abre ou
      // fecha, a força vai para a nova meta em 1,5 s.
      const base = celular ? LENTE.olho.celular : LENTE.olho.forca;
      const meta = sala ? 0 : base * (1 - Math.min(aberto, 1));
      if (sala !== salaAntes) animacao = reduzirMovimento ? null : { de: olho, inicio: segundos };
      salaAntes = sala;
      if (animacao) {
        const p = Math.min((segundos - animacao.inicio) / LENTE.olho.duracao, 1);
        olho = animacao.de + (meta - animacao.de) * saidaCubica(p);
        if (p >= 1) animacao = null;
      } else {
        olho = meta;
      }
      u.olho.value = olho * LENTE.olho.ganho;
    },

    desenhar(renderer) {
      quadro.render(renderer);
    },
  };
}
