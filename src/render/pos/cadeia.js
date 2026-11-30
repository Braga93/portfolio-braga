// Pós-processamento: a imagem da cena (alvoTela, com a margem da lente) passa
// por uma fila de passos até a tela. Cada passo é um quadro de tela cheia que
// lê a saída do anterior; duas texturas do tamanho da tela se revezam entre
// eles. O primeiro passo é sempre a lente de TV antiga (lente.js). Os outros
// ligam e desligam; desligados, não custam nada.
//
// Passos, na ordem, ligados e desligados pelo painel ?debug:
// - "brilho" (ligado): bloom. O que passa do branco (valores acima de 1, como
//   o escolhido, os neons e as pílulas) vaza em halo em volta;
// - "cor" (ligado): a correção de cor do roteiro (data/cores.js), como no
//   cinema: tinge as sombras e as luzes separadamente, ajusta a saturação,
//   segura as luzes que passam do branco e escurece os cantos (vinheta). Os
//   números vêm da seção na tela e se misturam durante as transições;
// - "tv" (ligado): a fita VHS e o tubo de TV do site original (Dominik Fojcik,
//   lidos com a permissão do autor; material/medicao/b6-original-efeitos.md),
//   no lugar do nosso filtro (linhas, máscara de fósforo, aberração, tranco,
//   faixa de interferência e ondulação, que eram tentativas de copiar isto
//   pelos vídeos):
//   - a fita tem 1700 amostras na largura (a "pixelação" macia);
//   - a luma sai nítida; a cor sai borrada, atrasada para a direita e com o
//     dobro da saturação;
//   - cada linha treme;
//   - a faixa de tracking sobe e desce uma vez a cada 12 s, empurrando as
//     linhas e com ruído claro;
//   - o granulado e o ruído de cor, as falhas (riscos claros) e o nível de
//     preto;
//   - no tubo: o brilho, a barra de zumbido, a cintilação e a vinheta.
//   As contas são feitas em gama. Com reduzir movimento, tudo parado;
// - "rastro": mostra o rastro do mouse (rastro.js) como uma mancha verde.

import * as THREE from 'three/webgpu';
import {
  Fn,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
  float,
  step,
  fract,
  floor,
  sin,
  pow,
  hash,
  mix,
  clamp,
  max,
  exp,
  smoothstep,
  length,
  luminance,
  abs,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { criarLente } from './lente.js';
import { criarQuadro } from '../transicoes/comum.js';

// A partir daqui as luzes começam a ser seguradas (em vez de estourar).
const JOELHO = 0.9;
// Só o que passa deste valor vaza em bloom: o fundo branco dos projetos
// (~0,9) não brilha, o que acende de propósito (2 a 4) brilha.
const LIMIAR_BRILHO = 1;

// O bloom do three escolhe o que vaza pelo brilho percebido (luminância), e o
// vermelho e o azul puros quase não têm: as pílulas nunca vazariam. Aqui conta
// o canal mais forte.
const passaDoBranco = Fn(({ input, threshold, smoothWidth }) => {
  const v = max(max(input.r, input.g), input.b);
  return mix(vec4(0), input, smoothstep(threshold, threshold.add(smoothWidth), v));
});

// A fita VHS do original (parâmetros "at" de splat-scan; ver o cabeçalho).
// Larguras em frações da largura da tela, alturas em frações da altura.
// - laco: o ruído se repete a cada "laco" segundos e anda em quadros de
//   "quadros" por segundo.
// - amostras: na largura da fita; larga: amostras da fita por amostra do
//   borrão largo.
// - nitidez: o quanto a luma soma a diferença para o borrão largo.
// - cor: ganho (saturação), atraso para a direita e espaço entre amostras.
// - tremor: de cada linha (sorteio) e da onda que passa por elas.
// - tracking: o centro anda sin(2π·fase + fase0)·amplitude + 0,5, com tremido;
//   a largura vai de 0 a "largura" (smoothstep) e a força é "forca". Dentro
//   dela as linhas são empurradas (desvio sorteado mais "empurra"), a luma
//   borra, há mais falhas, um ruído claro e a cor cai a "cor".
// - grao e ruidoCor: força e células na largura (o ruído de cor, a cada duas
//   linhas).
// - falhas: células na largura, a chance por célula e linha, e a força.
// - preto: o nível de preto (o preto nunca é puro).
// Suavizado a pedido do Braga (2026-11-29), para os detalhes respirarem. Ao
// lado, o valor do original: amostras 1700, nitidez 1,8, ganho da cor 2,
// tremor ×1, tracking forca 0,35 e ruído 0,55, grão 0,072, ruído de cor 0,072
// e força das falhas 0,7.
const SUAVE = 0.6; // o quanto sobra do tremor e do granulado
const FITA = {
  laco: 12,
  quadros: 30,
  amostras: 2200,
  larga: 4,
  nitidez: 1.2,
  cor: { ganho: 1.6, atraso: 0.4 * 0.008, espaco: 0.16 * 0.006 },
  tremor: { linha: SUAVE * 0.44 * 0.0025, onda: SUAVE * 0.44 * 0.0012 },
  tracking: {
    amplitude: 0.55,
    fase0: 0.6,
    tremido: 0.01,
    largura: 0.07,
    forca: 0.25,
    desvio: 0.08,
    empurra: 0.015,
    falhas: 0.05,
    ruido: [0.9, 0.35],
    cor: 0.6,
  },
  grao: { forca: SUAVE * 0.6 * 0.12, celulas: 320 },
  ruidoCor: { forca: SUAVE * 0.072, celulas: 28 },
  falhas: { celulas: 40, taxa: 0.11 * 0.0012, forca: 0.5 },
  preto: 0.03,
};
// O tubo de TV do original:
// - brilho: a luma larga ao quadrado, vezes "brilho", na cor "corBrilho";
// - zumbido: barra escura que rola "voltas" vezes por laço. "ondas" (quantas
//   meias barras cabem na altura) é nosso: a constante de lá não foi lida;
// - cintila: ± por quadro;
// - vinheta: força e onde começa (distância à borda do tubo, que tem 0,98 de
//   largura), com a curva elevada a 1,5. No carrossel ela some (vai a
//   "carrossel" vezes a força, amortecida em "amortecer" por segundo).
// Suavizado junto com a fita: no original, zumbido 0,12, cintila 0,02 e
// vinheta 0,7 (a borda escurecia demais).
const TUBO = {
  brilho: 0.6 * 0.35,
  corBrilho: [0.8, 1, 0.95],
  zumbido: { forca: 0.07, voltas: 3, ondas: 1 },
  cintila: 0.012,
  vinheta: { forca: 0.45, ganho: 0.85, carrossel: 0, amortecer: 4, de: -0.45, largura: 0.98 },
};
// Luma, I e Q (YIQ) a partir do RGB em gama, e de volta.
const PARA_YIQ = [
  [0.299, 0.587, 0.114],
  [0.596, -0.274, -0.322],
  [0.211, -0.523, 0.312],
];

function criarAlvoPos() {
  return new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
}

// Um passo: lê "entrada" (cujo valor a fila troca a cada quadro) e desenha.
// "amostrar(ponto)" lê a mesma entrada noutro ponto; a fila troca todas juntas.
function criarPasso(nome, montar, ligado = false) {
  const entrada = texture(new THREE.Texture(), uv());
  const leituras = [entrada];
  const amostrar = (ponto) => {
    const leitura = texture(new THREE.Texture(), ponto);
    leituras.push(leitura);
    return leitura;
  };
  return {
    nome,
    ligado,
    set textura(valor) {
      leituras.forEach((leitura) => {
        leitura.value = valor;
      });
    },
    entrada,
    quadro: criarQuadro(montar(entrada, amostrar)),
  };
}

// Uma cor como tom: a mesma cor com luminância 1, para multiplicar a imagem
// sem clarear nem escurecer, só tingir.
function comoTom(hex, destino = new THREE.Vector3()) {
  const cor = new THREE.Color(hex);
  const lum = Math.max(0.2126 * cor.r + 0.7152 * cor.g + 0.0722 * cor.b, 1e-4);
  // Limitado em 2: um tom mais forte que isso virava um anel de cor na
  // passagem da sombra para a luz (em volta da luz do fim do corredor).
  return destino.set(Math.min(cor.r / lum, 2), Math.min(cor.g / lum, 2), Math.min(cor.b / lum, 2));
}

// A correção de cor de uma paleta, nos números que o passo "cor" usa.
export function lerGrade(grade) {
  const neutra = { exposicao: 1, saturacao: 1, sombras: ['#ffffff', 0], luzes: ['#ffffff', 0], vinheta: 0, brilho: 0 };
  const g = { ...neutra, ...grade };
  return {
    exposicao: g.exposicao,
    saturacao: g.saturacao,
    tomSombras: comoTom(g.sombras[0]),
    forcaSombras: g.sombras[1],
    tomLuzes: comoTom(g.luzes[0]),
    forcaLuzes: g.luzes[1],
    vinheta: g.vinheta,
    brilho: g.brilho,
  };
}

export function criarCadeia(imagemDaCena, rastro) {
  const lente = criarLente(imagemDaCena);
  const alvos = [criarAlvoPos(), criarAlvoPos()];

  const u = {
    exposicao: uniform(1),
    saturacao: uniform(1),
    tomSombras: uniform(new THREE.Vector3(1, 1, 1)),
    forcaSombras: uniform(0),
    tomLuzes: uniform(new THREE.Vector3(1, 1, 1)),
    forcaLuzes: uniform(0),
    vinheta: uniform(0),
    brilho: uniform(0),
  };

  const brilho = criarPasso(
    'brilho',
    (entrada) => {
      const halo = bloom(entrada, u.brilho, 0.4, LIMIAR_BRILHO);
      halo.highPassFn = passaDoBranco;
      halo.smoothWidth.value = 0.5;
      // Meia resolução basta para um halo e pesa um quarto.
      halo.setResolutionScale(0.5);
      return entrada.rgb.add(halo.rgb);
    },
    true,
  );

  const cor = criarPasso(
    'cor',
    (entrada) => {
      const c0 = entrada.rgb.mul(u.exposicao);
      const lum = luminance(c0);
      const c1 = mix(vec3(lum), c0, u.saturacao);
      // 0 nas sombras, 1 nas luzes.
      const peso = smoothstep(0, 0.6, lum);
      const tom = mix(
        mix(vec3(1), u.tomSombras, u.forcaSombras),
        mix(vec3(1), u.tomLuzes, u.forcaLuzes),
        peso,
      );
      const c2 = c1.mul(tom);
      // Acima do joelho, a luz cresce cada vez menos e nunca passa de 1; o
      // que passa muito do branco (núcleos acesos) também perde a cor, como
      // no filme. As pílulas ficam abaixo disso e não desbotam.
      const pico = max(max(c2.r, c2.g), c2.b).max(1e-5);
      const segurado = float(JOELHO).add(
        float(1 - JOELHO).mul(float(1).sub(exp(pico.sub(JOELHO).div(1 - JOELHO).negate()))),
      );
      const novoPico = mix(pico, segurado, step(JOELHO, pico));
      const c3 = mix(c2.mul(novoPico.div(pico)), vec3(novoPico), smoothstep(2.5, 8, pico).mul(0.5));
      // Vinheta: 0 no centro, 1 nos cantos.
      const distancia = length(uv().sub(0.5)).mul(Math.SQRT2);
      return c3.mul(float(1).sub(u.vinheta.mul(smoothstep(0.35, 1, distancia))));
    },
    true,
  );

  const alturaPx = uniform(1);
  const larguraPx = uniform(1);
  const tv = {
    fase: uniform(0), // 0 a 1 no laço da fita
    quadro: uniform(0), // o quadro da fita (muda FITA.quadros vezes por segundo)
    movimento: uniform(1), // 0 com reduzir movimento: sem tremor nem faixa
    estatica: uniform(1), // o granulado e o ruído de cor (2 no meio da troca)
    vinheta: uniform(TUBO.vinheta.forca), // a força da vinheta (some no carrossel)
  };
  let vinhetaMostrada = TUBO.vinheta.forca;
  const filtroTV = criarPasso(
    'tv',
    (entrada, amostrar) => {
      const DOIS_PI = 2 * Math.PI;
      const { tracking: T, tremor, cor: C } = FITA;
      const y = uv().y;
      const linha = floor(y.mul(alturaPx));
      const q = tv.quadro;
      // A faixa de tracking (0 fora; até 1 no meio).
      const centro = sin(tv.fase.mul(DOIS_PI).add(T.fase0))
        .mul(T.amplitude)
        .add(0.5)
        .add(hash(q.add(0.37)).sub(0.5).mul(T.tremido * 2));
      const faixa = float(1).sub(smoothstep(0, T.largura, abs(y.sub(centro)))).mul(tv.movimento);
      const forcaFaixa = faixa.mul(T.forca);
      // Cada linha treme; na faixa, é empurrada.
      const desvio = hash(linha.add(q.mul(1013)))
        .sub(0.5)
        .mul(tremor.linha)
        .add(sin(y.mul(9).add(tv.fase.mul(DOIS_PI * 4))).mul(tremor.onda))
        .add(forcaFaixa.mul(hash(linha.mul(3).add(q.mul(57))).sub(0.5).mul(T.desvio).add(T.empurra)))
        .mul(tv.movimento);
      // A fita: cada ponto cai numa das FITA.amostras.
      const passo = 1 / FITA.amostras;
      const x = floor(uv().x.add(desvio).mul(FITA.amostras)).add(0.5).mul(passo);
      const yiq = (dx) => {
        const c = pow(max(amostrar(vec2(x.add(dx), y)).rgb, vec3(0)), vec3(1 / 2.2));
        return vec3(...PARA_YIQ.map(([r, g, b]) => c.r.mul(r).add(c.g.mul(g)).add(c.b.mul(b))));
      };
      const largo = passo * FITA.larga;
      // Luma estreita e larga; na faixa, a estreita vira a larga.
      const yEstreita = yiq(-passo).x.mul(0.25).add(yiq(0).x.mul(0.5)).add(yiq(passo).x.mul(0.25));
      const amostrasLargas = [-1.5, -0.5, 0.5, 1.5].map((k) => yiq(k * largo));
      const yLarga = amostrasLargas.reduce((soma, a) => soma.add(a.x), float(0)).mul(0.25);
      const yBorrada = mix(yEstreita, yLarga, faixa);
      let luma = yBorrada.add(yBorrada.sub(yLarga).mul(FITA.nitidez));
      // A cor: borrada, atrasada para a direita e saturada.
      const amostrasCor = [-1.5, -0.5, 0.5, 1.5].map((k) => yiq(-C.atraso + k * Math.max(C.espaco, largo)));
      let iq = amostrasCor
        .reduce((soma, a) => soma.add(a.yz), vec2(0))
        .mul(0.25 * C.ganho)
        .mul(mix(float(1), float(T.cor), faixa));
      // Granulado na luma e ruído de cor.
      const { grao, ruidoCor, falhas } = FITA;
      luma = luma.add(
        hash(floor(uv().x.mul(grao.celulas)).add(linha.mul(331)).add(q.mul(7919)))
          .sub(0.5)
          .mul(grao.forca)
          .mul(tv.estatica),
      );
      const celulaCor = floor(uv().x.mul(ruidoCor.celulas)).add(floor(linha.div(2)).mul(53)).add(q.mul(4111));
      // Só no eixo I (laranja–ciano): no original ele vai também no Q
      // (magenta–verde), mas no escuro o verde corta em zero e sobra roxo, que
      // o site não usa (nossa mudança).
      iq = iq.add(vec2(hash(celulaCor).sub(0.5).mul(ruidoCor.forca).mul(tv.estatica), 0));
      // Falhas: riscos claros com a ponta arredondada.
      const xFalha = uv().x.mul(falhas.celulas);
      const falha = step(hash(floor(xFalha).add(linha.mul(977)).add(q.mul(3571))), forcaFaixa.mul(T.falhas).add(falhas.taxa));
      luma = luma.add(falha.mul(falhas.forca).mul(float(1).sub(fract(xFalha)).sqrt()));
      // Na faixa, um ruído claro.
      const sorteio = hash(uv().x.mul(larguraPx).floor().add(linha.mul(7.3)).add(q.mul(13)));
      luma = mix(luma, sorteio.mul(T.ruido[0]), forcaFaixa.mul(hash(linha.add(q.mul(29)))).mul(T.ruido[1]));
      // De volta ao RGB, em gama.
      let c = vec3(
        luma.add(iq.x.mul(0.956)).add(iq.y.mul(0.621)),
        luma.sub(iq.x.mul(0.272)).sub(iq.y.mul(0.647)),
        luma.sub(iq.x.mul(1.106)).add(iq.y.mul(1.703)),
      );
      // O tubo: vinheta, brilho, barra de zumbido e cintilação.
      const { vinheta: V, zumbido: Z } = TUBO;
      const meio = uv().sub(0.5);
      const borda = max(abs(meio.x).sub(V.largura / 2), abs(meio.y).sub(0.5));
      const v = smoothstep(V.de, 0, borda);
      const escurece = float(1).sub(v.mul(v.sqrt()).mul(tv.vinheta).mul(V.ganho));
      c = c.mul(escurece).add(vec3(...TUBO.corBrilho).mul(yLarga.mul(yLarga).mul(TUBO.brilho).mul(escurece)));
      c = c.mul(float(1).sub(sin(y.mul(Math.PI * Z.ondas).sub(tv.fase.mul(DOIS_PI * Z.voltas))).mul(0.5).add(0.5).mul(Z.forca)));
      c = c.mul(float(1).add(hash(q.mul(1.7).add(0.11)).sub(0.5).mul(TUBO.cintila * 2).mul(tv.movimento)));
      // O nível de preto, e de volta ao linear.
      return pow(max(c.add(FITA.preto), vec3(0)), vec3(2.2));
    },
    true,
  );

  const texturaRastro = texture(rastro.textura, uv());
  const verRastro = criarPasso('rastro', (entrada) =>
    mix(entrada.rgb, vec3(0.1, 1, 0.35), clamp(texturaRastro.x, 0, 1).mul(0.75)),
  );

  const passos = [brilho, cor, filtroTV, verRastro];

  return {
    lente,

    // Quais passos estão ligados, para o painel ?debug.
    get estado() {
      return Object.fromEntries(passos.map((passo) => [passo.nome, passo.ligado]));
    },

    ligar(nome, ligado) {
      const passo = passos.find((p) => p.nome === nome);
      if (passo) passo.ligado = Boolean(ligado);
    },

    // A correção de cor deste quadro: a de "a" misturada com a de "b" em t
    // (de 0 = só a até 1 = só b), as duas vindas de lerGrade.
    ajustarCor(a, b = a, t = 0) {
      const m = (x, y) => x + (y - x) * t;
      u.exposicao.value = m(a.exposicao, b.exposicao);
      u.saturacao.value = m(a.saturacao, b.saturacao);
      u.tomSombras.value.lerpVectors(a.tomSombras, b.tomSombras, t);
      u.forcaSombras.value = m(a.forcaSombras, b.forcaSombras);
      u.tomLuzes.value.lerpVectors(a.tomLuzes, b.tomLuzes, t);
      u.forcaLuzes.value = m(a.forcaLuzes, b.forcaLuzes);
      u.vinheta.value = m(a.vinheta, b.vinheta);
      u.brilho.value = m(a.brilho, b.brilho);
    },

    // O tempo da fita, a cada quadro. Com reduzir movimento, tudo parado
    // (sem tremor nem faixa, o ruído num quadro só). estatica: o quanto o
    // granulado e o ruído de cor sobem (1 normal; 2 no meio da troca para o
    // corredor, como no original). carrossel: o quanto o carrossel está à
    // vista (0 com o hero ou o corredor abertos), que apaga a vinheta; dt em
    // segundos.
    ajustarTV(segundos, reduzirMovimento, { estatica = 1, carrossel = 0, dt = 0 } = {}) {
      tv.movimento.value = reduzirMovimento ? 0 : 1;
      tv.estatica.value = estatica;
      const V = TUBO.vinheta;
      const meta = V.forca + (V.carrossel - V.forca) * carrossel;
      vinhetaMostrada = reduzirMovimento ? meta : meta + (vinhetaMostrada - meta) * Math.exp(-V.amortecer * dt);
      tv.vinheta.value = vinhetaMostrada;
      if (reduzirMovimento) return;
      const fase = (segundos % FITA.laco) / FITA.laco;
      tv.fase.value = fase;
      tv.quadro.value = Math.floor(fase * FITA.laco * FITA.quadros);
    },

    // largura e altura em pixels do destino (a tela de verdade).
    redimensionar(largura, altura) {
      alvos.forEach((alvo) => alvo.setSize(largura, altura));
      alturaPx.value = altura;
      larguraPx.value = largura;
    },

    // Desenha a fila inteira em "destino" (null = a tela).
    desenhar(renderer, destino = null) {
      const ativos = passos.filter((passo) => passo.ligado);
      texturaRastro.value = rastro.textura;
      renderer.setRenderTarget(ativos.length ? alvos[0] : destino);
      lente.desenhar(renderer);
      let atual = alvos[0];
      ativos.forEach((passo, k) => {
        const saida = k === ativos.length - 1 ? destino : alvos[(k + 1) % 2];
        passo.textura = atual.texture;
        renderer.setRenderTarget(saida);
        passo.quadro.render(renderer);
        atual = saida;
      });
    },
  };
}
