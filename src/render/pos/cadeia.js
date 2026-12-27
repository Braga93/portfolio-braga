// Pós-processamento: a imagem da cena (alvoTela, com a margem da lente) passa
// por uma fila de passos até a tela. Cada passo é um quadro de tela cheia que
// lê a saída do anterior; duas texturas do tamanho da tela se revezam entre
// eles. O primeiro passo é sempre a lente de TV antiga (lente.js). Os outros
// ligam e desligam; desligados, não custam nada.
//
// Passos, na ordem, ligados e desligados pelo painel ?debug:
// - "erro" (só enquanto o Devorador come a imagem, na queda; pos/erro.js): a
//   imagem puxada para a boca dele. Vem antes de tudo: a luz do escolhido e a
//   fita de TV passam por cima;
// - "raios" (só enquanto a cena na tela tem uma luz acesa: a do escolhido, na
//   queda; "A última luz", Q2): raios feitos na tela, saindo dele. Cada pixel
//   anda em linha reta até a luz e soma o que encontra de luz verde (o que
//   passa do branco e onde o verde domina), cada vez com menos peso, e o total
//   cai com a distância à luz. O escuro no caminho não soma nada: o que fica
//   entre ele e o pixel corta o raio (as mãos, depois). É a conta dos quadros
//   aprovados da Q1, em tempo real. Vem antes do brilho e da cor, como luz
//   da cena;
// - "brilho" (ligado): bloom. O que passa do branco (valores acima de 1, como
//   o escolhido, os neons e as pílulas) vaza em halo em volta;
// - "cor" (ligado): a correção de cor do roteiro (data/cores.js), como no
//   cinema: tinge as sombras e as luzes separadamente, ajusta a saturação,
//   segura as luzes que passam do branco e escurece os cantos (vinheta). Os
//   números vêm da seção na tela e se misturam durante as transições;
// - "clarao" (só enquanto dura um clarão marcado da queda; scenes/queda.js e
//   docs/portfolio/queda/Plano da queda.md): a imagem em dois tons. O escuro vira a
//   sombra da paleta e o claro vira o pico; a luz verde do escolhido fica como
//   está e é a única cor. Vem antes da TV, que põe por cima o tremor das
//   linhas, o granulado e o nível de preto. As duas cores entram corrigidas
//   para a TV devolver, na tela, as da paleta (antesDaTV), e a vinheta do tubo
//   some com o clarão, como no carrossel: o branco chega inteiro às bordas. O
//   brilho também apaga durante o clarão (pedido do Braga, 2026-12-05: a mão
//   toda preta e só o escolhido, pequeno, em verde): os halos, cortados em
//   dois tons, viravam manchas brancas por cima das silhuetas;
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
//
// Num aparelho leve (render/aparelho.js) a fila é a mesma, com menos passadas de tela cheia, que são o que mais pesa na
// placa de um celular: o brilho, o recorte e a cor saem numa só (e a lente junto, quando nada fica entre ela e a cor),
// já em gama e em 8 bits, e a TV lê cinco pontos em vez de onze: na largura de um celular os onze caem em cima dos
// mesmos três pixels.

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
  Loop,
  sRGBTransferOETF,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { criarLente, lerPelaLente } from './lente.js';
import { ajustarErro, corDoErro } from './erro.js';
import { criarQuadro } from '../transicoes/comum.js';
import { APARELHO } from '../aparelho.js';

// Os raios (o passo "raios"): quantas amostras no caminho até a luz, o quanto
// cada uma pesa a menos que a anterior (o raio esmaece longe da fonte), o que
// conta como luz dele (o verde acima dos outros canais, de "limiar[0]" a
// "limiar[1]", na luz linear antes do brilho) e o raio da queda pela distância
// à luz, em alturas de tela (1/(1+(d/raio)²), como na Q1).
const RAIOS = { amostras: 40, decai: 0.965, limiar: [0.35, 1.2], raio: 0.32 };
// (Em um quarto da resolução: 40 leituras por pixel pequeno custam o que 2,5
// custariam na tela cheia.)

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
// - nitidez: o quanto a luma soma a diferença para o borrão largo. É a do site; uma cena pode pedir a
//   dela (as pílulas: gerenciador.js, "nitidez").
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
// A volta, com os mesmos números que o passo da TV usa no fim.
const DE_YIQ = [
  [1, 0.956, 0.621],
  [1, -0.272, -0.647],
  [1, -1.106, 1.703],
];

// O clarão em dois tons (o passo "clarao"). Os números vêm da imagem aprovada
// na F2c (tools/queda_clarao_montar.py: LO, HI e TETO):
// - limiares: abaixo do primeiro é sombra, acima do segundo é pico, na
//   luminância em luz linear. Lá eram 0,05 e 0,13 em sRGB (0,004 e 0,015 em
//   luz linear), mas com a luz espalhada por um borrão largo, que aqui não
//   existe; sem ele, é com estes números mais baixos que a captura do site
//   fica com o mesmo tanto de branco (58%) e só o desenho dos prédios;
// - teto: o branco fica um pouco abaixo do máximo, para as linhas e o
//   granulado da fita aparecerem nele (com o branco no máximo, a fita some);
// - verde: a luz do escolhido é onde o verde passa de "vezes" o maior entre o
//   vermelho e o azul. Medido na saída do passo "cor", em 0,80: na cidade de
//   noite, sem clarão, o verde passa de 2 vezes em um quarto dos pixels e não
//   chega a 3 em 99,9% deles; na luz dele, a mediana é 4,4 (no corpo, 6,7).
//   "ganho" é a dureza desse corte;
// - semBrilho: a força do clarão em que o passo "brilho" já apagou de todo (e
//   deixa de ser desenhado).
const CLARAO = { limiares: [0.001, 0.004], teto: 0.975, verde: { vezes: 3, ganho: 30 }, semBrilho: 0.25 };

// A cor que tem de entrar na TV para ela devolver "alvo" na tela (as duas em
// luz linear), num campo liso, fora da faixa de tracking e sem a vinheta. A TV
// multiplica a cor (FITA.cor.ganho), soma o brilho do tubo, escurece com a
// barra de zumbido (aqui, pela média) e levanta o nível de preto; esta conta
// desfaz as quatro coisas. O que ficaria abaixo de zero vira zero: o preto da
// tela nunca é mais escuro que o nível de preto.
function antesDaTV(alvo, destino = new THREE.Color()) {
  const yiq = (r, g, b) => PARA_YIQ.map(([x, y, z]) => r * x + g * y + b * z);
  const zumbido = 1 - TUBO.zumbido.forca / 2;
  const [y, i, q] = yiq(...[alvo.r, alvo.g, alvo.b].map((v) => (Math.max(v, 0) ** (1 / 2.2) - FITA.preto) / zumbido));
  const [yb, ib, qb] = yiq(...TUBO.corBrilho).map((v) => v * TUBO.brilho);
  // A luma que, somada ao brilho do tubo (yb · luma²), dá a pedida.
  const luma = (Math.sqrt(Math.max(1 + 4 * yb * y, 0)) - 1) / (2 * yb);
  const brilho = luma * luma;
  const cor = [(i - ib * brilho) / FITA.cor.ganho, (q - qb * brilho) / FITA.cor.ganho];
  return destino.setRGB(...DE_YIQ.map(([a, b, c]) => Math.max(a * luma + b * cor[0] + c * cor[1], 0) ** 2.2));
}

function criarAlvoPos() {
  return new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
}

// Um passo: lê "entrada" (cujo valor a fila troca a cada quadro) e desenha.
// "amostrar(ponto)" lê a mesma entrada noutro ponto; a fila troca todas juntas.
function criarPasso(nome, montar, ligado = false, comAlfa = false) {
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
    // Desligado por um instante pela própria fila (o brilho, no clarão da
    // queda), sem mexer no botão do painel ?debug.
    suspenso: false,
    set textura(valor) {
      leituras.forEach((leitura) => {
        leitura.value = valor;
      });
    },
    entrada,
    quadro: criarQuadro(montar(entrada, amostrar), { comAlfa }),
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
  const { leve } = APARELHO;
  // (leve) A imagem depois da cor: em gama, 8 bits bastam, e são metade da memória que a placa lê e escreve.
  const alvoGama = leve ? new THREE.RenderTarget(1, 1, { depthBuffer: false }) : null;

  const u = {
    exposicao: uniform(1),
    saturacao: uniform(1),
    tomSombras: uniform(new THREE.Vector3(1, 1, 1)),
    forcaSombras: uniform(0),
    tomLuzes: uniform(new THREE.Vector3(1, 1, 1)),
    forcaLuzes: uniform(0),
    vinheta: uniform(0),
    brilho: uniform(0),
    recorte: uniform(0), // (leve) 1 com silhuetas à vista
  };

  // A luz da cena na tela (ajustarLuz): a força (0 apaga o passo) e onde ela
  // está na tela, em uv (y para baixo); "aspecto" é largura/altura.
  const luz = {
    forca: uniform(0),
    centro: uniform(new THREE.Vector2(0.5, 0.5)),
    aspecto: uniform(16 / 9),
  };
  // Os raios são macios: são feitos em um quarto da resolução, em dois
  // quadros, e o passo "raios" só soma o resultado à imagem. "fonte" separa a
  // luz dele (quatro leituras em volta de cada pixel pequeno); "espalhar" anda
  // de cada pixel até a luz somando a fonte, e aplica a queda pela distância e
  // a força.
  const alvosRaios = [criarAlvoPos(), criarAlvoPos()];
  const leiturasFonte = [];
  const lerFonte = (ponto) => {
    const leitura = texture(new THREE.Texture(), ponto);
    leiturasFonte.push(leitura);
    return leitura;
  };
  const texelGrande = uniform(new THREE.Vector2(1, 1));
  const quadroFonte = criarQuadro(
    Fn(() => {
      const soma = vec3(0).toVar();
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].forEach(([dx, dy]) => {
        const c = lerFonte(uv().add(texelGrande.mul(vec2(dx, dy)))).rgb;
        const verde = c.g.sub(max(c.r, c.b));
        soma.addAssign(c.mul(smoothstep(RAIOS.limiar[0], RAIOS.limiar[1], verde)));
      });
      return soma.mul(0.25);
    })(),
  );
  const quadroEspalhar = criarQuadro(
    Fn(() => {
      const aqui = uv();
      const ate = luz.centro.sub(aqui);
      const passo = ate.div(RAIOS.amostras).toVar();
      // Um empurrão sorteado por pixel no começo do caminho apaga os degraus.
      const p = aqui.add(passo.mul(hash(aqui.mul(vec2(1931.3, 2779.7))))).toVar();
      const soma = vec3(0).toVar();
      const peso = float(1).toVar();
      Loop(RAIOS.amostras, () => {
        soma.addAssign(texture(alvosRaios[0].texture, p).rgb.mul(peso));
        peso.mulAssign(RAIOS.decai);
        p.addAssign(passo);
      });
      const d = length(ate.mul(vec2(luz.aspecto, 1))).div(RAIOS.raio);
      const queda = float(1).div(d.mul(d).add(1));
      return soma.mul(luz.forca.mul(queda).div(RAIOS.amostras));
    })(),
  );
  const erro = criarPasso('erro', corDoErro, false, true);

  // (Os raios e o brilho levam adiante o alfa da cena: o recorte das silhuetas.)
  const raios = criarPasso(
    'raios',
    (entrada) => vec4(entrada.rgb.add(texture(alvosRaios[1].texture, uv()).rgb), entrada.a),
    false,
    true,
  );
  // Desenha os dois quadros pequenos a partir de "imagem" (a textura que entra
  // no passo "raios").
  const prepararRaios = (renderer, imagem) => {
    leiturasFonte.forEach((leitura) => {
      leitura.value = imagem;
    });
    renderer.setRenderTarget(alvosRaios[0]);
    quadroFonte.render(renderer);
    renderer.setRenderTarget(alvosRaios[1]);
    quadroEspalhar.render(renderer);
  };

  // (leve) O recorte das silhuetas, na mesma passada da cor.
  const recortar = (entrada, rgb) => rgb.mul(mix(float(1), entrada.a.saturate(), u.recorte));

  const brilho = criarPasso(
    'brilho',
    (entrada) => {
      const halo = bloom(entrada, u.brilho, 0.4, LIMIAR_BRILHO);
      halo.highPassFn = passaDoBranco;
      halo.smoothWidth.value = 0.5;
      // Meia resolução basta para um halo e pesa um quarto.
      halo.setResolutionScale(0.5);
      if (leve) return corrigir(recortar(entrada, entrada.rgb.add(halo.rgb)));
      return vec4(entrada.rgb.add(halo.rgb), entrada.a);
    },
    true,
    !leve,
  );

  // O recorte das silhuetas da queda (ajustarRecorte). Na cena, as silhuetas
  // não pintam cor: só gravam no alfa o quanto deixam passar (scenes/queda.js).
  // Assim os raios e o brilho são feitos com a luz dele inteira, mesmo com uma
  // mão na frente, e só aqui a silhueta fica preta: a luz vaza em volta dela e
  // entre os dedos, como nas pranchas aprovadas. Vem antes da cor e dos dois
  // tons do clarão, que precisam do preto.
  const recorte = criarPasso('silhuetas', (entrada) => entrada.rgb.mul(entrada.a.saturate()));

  function corrigir(rgb) {
      const c0 = rgb.mul(u.exposicao);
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
      const c4 = c3.mul(float(1).sub(u.vinheta.mul(smoothstep(0.35, 1, distancia))));
      return leve ? pow(max(c4, vec3(0)), vec3(1 / 2.2)) : c4;
  }
  const cor = criarPasso('cor', (entrada) => corrigir(leve ? recortar(entrada, entrada.rgb) : entrada.rgb), true);
  // (leve) A lente e a cor numa passada só, quando não há brilho, raios nem erro entre elas.
  let quadroDireto = null;
  if (leve) {
    const daCena = lerPelaLente(imagemDaCena).toVar();
    quadroDireto = criarQuadro(corrigir(recortar(daCena, daCena.rgb)));
  }

  const alturaPx = uniform(1);
  const larguraPx = uniform(1);
  const tv = {
    fase: uniform(0), // 0 a 1 no laço da fita
    quadro: uniform(0), // o quadro da fita (muda FITA.quadros vezes por segundo)
    movimento: uniform(1), // 0 com reduzir movimento: sem tremor nem faixa
    estatica: uniform(1), // o granulado e o ruído de cor (2 no meio da troca)
    nitidez: uniform(FITA.nitidez),
    faixa: uniform(1),
    falhas: uniform(1), // os riscos claros (0 tira)
    vinheta: uniform(TUBO.vinheta.forca), // a força da vinheta (some no carrossel)
    naTela: uniform(0), // num aparelho leve, 1 quando ela desenha na tela: já em sRGB (app.js)
  };
  let vinhetaMostrada = TUBO.vinheta.forca;

  // O clarão em dois tons (ver o cabeçalho e CLARAO). "forca" vai de 0 a 1; as
  // duas cores já vêm corrigidas para a TV (ajustarClarao).
  const clarao = {
    forca: uniform(0),
    sombra: uniform(new THREE.Color()),
    pico: uniform(new THREE.Color()),
  };
  // As cores da paleta para as quais as duas acima foram calculadas, e se a TV
  // estava ligada na conta.
  const claraoVisto = { sombra: new THREE.Color(-1, -1, -1), pico: new THREE.Color(-1, -1, -1), tv: null };
  const alvoClarao = new THREE.Color();
  // A força do bloom que a correção de cor pede e o quanto o clarão a apaga
  // (0 a 1).
  let brilhoDaGrade = 0;
  let semBrilho = 0;
  let semHalo = false;
  const aplicarBrilho = () => {
    u.brilho.value = brilhoDaGrade * (1 - semBrilho);
    brilho.suspenso = semBrilho >= 1 || semHalo;
  };
  const doisTons = criarPasso('clarao', (entrada) => {
    const c = leve ? pow(entrada.rgb, vec3(2.2)) : entrada.rgb;
    const tom = smoothstep(CLARAO.limiares[0], CLARAO.limiares[1], luminance(c));
    const dois = mix(clarao.sombra, clarao.pico, tom);
    // A luz do escolhido: onde o verde domina, a imagem fica como está.
    const dele = c.g.sub(max(c.r, c.b).mul(CLARAO.verde.vezes)).mul(CLARAO.verde.ganho).clamp(0, 1);
    const pronto = mix(c, mix(dois, c, dele), clarao.forca);
    return leve ? pow(max(pronto, vec3(0)), vec3(1 / 2.2)) : pronto;
  });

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
      const faixa = float(1).sub(smoothstep(0, T.largura, abs(y.sub(centro)))).mul(tv.movimento).mul(tv.faixa);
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
        const lida = amostrar(vec2(x.add(dx), y)).rgb;
        const c = leve ? lida : pow(max(lida, vec3(0)), vec3(1 / 2.2));
        return vec3(...PARA_YIQ.map(([r, g, b]) => c.r.mul(r).add(c.g.mul(g)).add(c.b.mul(b))));
      };
      const largo = passo * FITA.larga;
      // Luma estreita e larga; na faixa, a estreita vira a larga.
      const espalha = leve ? [-1, 1] : [-1.5, -0.5, 0.5, 1.5];
      const yEstreita = leve ? yiq(0).x : yiq(-passo).x.mul(0.25).add(yiq(0).x.mul(0.5)).add(yiq(passo).x.mul(0.25));
      const amostrasLargas = espalha.map((k) => yiq(k * largo));
      const yLarga = amostrasLargas.reduce((soma, a) => soma.add(a.x), float(0)).mul(1 / espalha.length);
      const yBorrada = mix(yEstreita, yLarga, faixa);
      let luma = yBorrada.add(yBorrada.sub(yLarga).mul(tv.nitidez));
      // A cor: borrada, atrasada para a direita e saturada.
      const amostrasCor = espalha.map((k) => yiq(-C.atraso + k * Math.max(C.espaco, largo)));
      let iq = amostrasCor
        .reduce((soma, a) => soma.add(a.yz), vec2(0))
        .mul(C.ganho / espalha.length)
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
      const falha = step(hash(floor(xFalha).add(linha.mul(977)).add(q.mul(3571))), forcaFaixa.mul(T.falhas).add(falhas.taxa).mul(tv.falhas));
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
      const linear = pow(max(c.add(FITA.preto), vec3(0)), vec3(2.2));
      return APARELHO.leve ? mix(linear, sRGBTransferOETF(linear.clamp(0, 1)), tv.naTela) : linear;
    },
    true,
  );

  // (leve) A cor sai em gama, à espera da TV. Com a TV desligada no painel ?debug, é este passo que volta ao linear.
  const volta = leve ? criarPasso('volta', (entrada) => pow(max(entrada.rgb, vec3(0)), vec3(2.2))) : null;

  const texturaRastro = texture(rastro.textura, uv());
  const verRastro = criarPasso('rastro', (entrada) =>
    mix(entrada.rgb, vec3(0.1, 1, 0.35), clamp(texturaRastro.x, 0, 1).mul(0.75)),
  );

  const passos = [erro, raios, brilho, recorte, cor, doisTons, filtroTV, verRastro];

  return {
    lente,
    nitidez: FITA.nitidez, // a do site, para quem mistura com a de uma cena

    // Quais passos estão ligados, para o painel ?debug.
    get estado() {
      return Object.fromEntries(passos.map((passo) => [passo.nome, passo.ligado]));
    },

    // O rastro do mouse só se desenha para o painel.
    get verRastro() {
      return verRastro.ligado;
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
      brilhoDaGrade = m(a.brilho, b.brilho);
      aplicarBrilho();
    },

    // O clarão marcado deste quadro (scenes/queda.js): { forca, sombra, pico },
    // a força de 0 a 1 e as duas cores da paleta, em luz linear; sem clarão,
    // null. Com força 0 o passo desliga e não custa nada. Chamar antes de
    // ajustarTV, que apaga a vinheta do tubo na medida do clarão. O brilho
    // apaga logo no começo do clarão e volta no fim dele.
    ajustarClarao(marcado) {
      const forca = marcado ? Math.min(Math.max(marcado.forca, 0), 1) : 0;
      clarao.forca.value = forca;
      doisTons.ligado = forca > 0;
      const x = Math.min(forca / CLARAO.semBrilho, 1);
      semBrilho = x * x * (3 - 2 * x);
      aplicarBrilho();
      if (forca <= 0) return;
      // As contas das cores só se refazem quando a paleta (ou a TV) muda.
      const comTV = filtroTV.ligado;
      if (claraoVisto.tv === comTV && claraoVisto.sombra.equals(marcado.sombra) && claraoVisto.pico.equals(marcado.pico)) return;
      claraoVisto.tv = comTV;
      claraoVisto.sombra.copy(marcado.sombra);
      claraoVisto.pico.copy(marcado.pico);
      // O teto vale sobre a cor como ela aparece na tela (em sRGB).
      alvoClarao.copy(marcado.pico).convertLinearToSRGB().multiplyScalar(CLARAO.teto).convertSRGBToLinear();
      if (comTV) {
        antesDaTV(alvoClarao, clarao.pico.value);
        antesDaTV(marcado.sombra, clarao.sombra.value);
      } else {
        clarao.pico.value.copy(alvoClarao);
        clarao.sombra.value.copy(marcado.sombra);
      }
    },

    // A cena na tela não tem nada acima do branco (o corredor): o brilho somaria zero, e são 13 passadas.
    tirarHalo(sim) {
      semHalo = sim;
      aplicarBrilho();
    },

    // A luz da cena na tela deste quadro (scenes/queda.js): { forca, x, y },
    // x e y em uv da tela (y para baixo); sem luz, null, e o passo desliga.
    ajustarLuz(acesa) {
      const forca = acesa ? Math.max(acesa.forca, 0) : 0;
      luz.forca.value = forca;
      raios.ligado = forca > 0;
      if (forca > 0) luz.centro.value.set(acesa.x, acesa.y);
    },

    // As silhuetas da cena na tela deste quadro (scenes/queda.js): com alguma
    // à vista, o passo do recorte liga; sem, não custa nada.
    ajustarRecorte(ligado) {
      recorte.ligado = Boolean(ligado);
    },

    // O que o Devorador come da imagem neste quadro (scenes/queda.js; os números
    // em pos/erro.js); com null, o passo desliga.
    ajustarErro(estado) {
      erro.ligado = Boolean(estado);
      if (estado) ajustarErro(estado, luz.aspecto.value);
    },

    // Desenha uma vez os passos do erro, do clarão, do recorte e dos raios, que só
    // ligam na queda: o shader deles fica pronto antes e não trava a rolagem na
    // hora. Chamar depois de redimensionar e antes do primeiro quadro.
    // aoProgredir(fração): a mensagem sai para a página mesmo com o worker preso no passo seguinte.
    aquecer(renderer, aoProgredir = () => {}) {
      doisTons.textura = alvos[0].texture;
      renderer.setRenderTarget(alvos[1]);
      doisTons.quadro.render(renderer);
      aoProgredir(0.2);
      erro.textura = alvos[0].texture;
      erro.quadro.render(renderer);
      aoProgredir(0.4);
      recorte.textura = alvos[0].texture;
      recorte.quadro.render(renderer);
      aoProgredir(0.5);
      if (leve) {
        // As três passadas da cor: conforme a cena, só uma delas se desenha, e as outras travariam a rolagem.
        renderer.setRenderTarget(alvoGama);
        quadroDireto.render(renderer);
        for (const passo of [cor, brilho]) {
          passo.textura = alvos[0].texture;
          passo.quadro.render(renderer);
        }
        renderer.setRenderTarget(alvos[1]);
        aoProgredir(0.8);
      }
      prepararRaios(renderer, alvos[0].texture);
      renderer.setRenderTarget(alvos[1]);
      raios.textura = alvos[0].texture;
      raios.quadro.render(renderer);
      renderer.setRenderTarget(null);
      aoProgredir(1);
    },

    // O tempo da fita, a cada quadro. Com reduzir movimento, tudo parado
    // (sem tremor nem faixa, o ruído num quadro só). estatica: o quanto o
    // granulado e o ruído de cor sobem (1 normal; 2 no meio da troca para o
    // corredor, como no original). carrossel: o quanto o carrossel está à
    // vista (0 com o hero ou o corredor abertos), que apaga a vinheta; dt em
    // segundos; nitidez: a da cena, se ela pede outra; faixa: a força da faixa de
    // interferência (1 é a do site); falhas e vinheta: o quanto dos riscos claros e do
    // escuro das bordas a cena quer (1 é o do site); tremor: 0 tira o das linhas e a faixa, e o
    // granulado segue vivo.
    ajustarTV(segundos, reduzirMovimento, { estatica = 1, carrossel = 0, dt = 0, nitidez = FITA.nitidez, faixa = 1, falhas = 1, vinheta = 1, tremor: treme = 1 } = {}) {
      tv.nitidez.value = nitidez;
      tv.falhas.value = falhas;
      tv.faixa.value = faixa;
      tv.movimento.value = reduzirMovimento ? 0 : treme;
      tv.estatica.value = estatica;
      const V = TUBO.vinheta;
      const meta = V.forca + (V.carrossel - V.forca) * carrossel;
      vinhetaMostrada = reduzirMovimento ? meta : meta + (vinhetaMostrada - meta) * Math.exp(-V.amortecer * dt);
      // No clarão em dois tons a vinheta some, para o branco chegar às bordas.
      tv.vinheta.value = vinhetaMostrada * vinheta * (1 - clarao.forca.value);
      if (reduzirMovimento) return;
      const fase = (segundos % FITA.laco) / FITA.laco;
      tv.fase.value = fase;
      tv.quadro.value = Math.floor(fase * FITA.laco * FITA.quadros);
    },

    // largura e altura em pixels do destino (a tela de verdade).
    redimensionar(largura, altura) {
      alvos.forEach((alvo) => alvo.setSize(largura, altura));
      alvoGama?.setSize(largura, altura);
      luz.aspecto.value = largura / Math.max(altura, 1);
      alvosRaios.forEach((alvo) => alvo.setSize(Math.max(Math.ceil(largura / 4), 1), Math.max(Math.ceil(altura / 4), 1)));
      texelGrande.value.set(1 / Math.max(largura, 1), 1 / Math.max(altura, 1));
      alturaPx.value = altura;
      larguraPx.value = largura;
    },

    // Desenha a fila inteira em "destino" (null = a tela).
    desenhar(renderer, destino = null) {
      const comHalo = brilho.ligado && !brilho.suspenso;
      // (leve) O brilho já leva a cor, e a cor (ou ele) leva o recorte. A cor não se desliga: é ela que põe a imagem em gama.
      const vale = (passo) => {
        if (leve && passo === recorte) return false;
        if (leve && passo === cor) return !comHalo;
        return passo.ligado && !passo.suspenso;
      };
      const ativos = passos.filter(vale);
      if (volta && !filtroTV.ligado) ativos.splice(ativos.at(-1) === verRastro ? -1 : ativos.length, 0, volta);
      u.recorte.value = recorte.ligado ? 1 : 0;
      texturaRastro.value = rastro.textura;
      // (Com ela desligada no painel ?debug, quem converte é o three.)
      const naTela = destino === null && ativos.at(-1) === filtroTV;
      tv.naTela.value = naTela ? 1 : 0;
      if (APARELHO.leve && destino === null) renderer.outputColorSpace = naTela ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace;
      let atual = alvos[0];
      if (leve && ativos[0] === cor) {
        ativos.shift();
        renderer.setRenderTarget(ativos.length ? alvoGama : destino);
        quadroDireto.render(renderer);
        atual = alvoGama;
      } else {
        renderer.setRenderTarget(ativos.length ? alvos[0] : destino);
        lente.desenhar(renderer);
      }
      ativos.forEach((passo, k) => {
        const emGama = leve && (passo === cor || passo === brilho);
        const saida = k === ativos.length - 1 ? destino : emGama ? alvoGama : alvos[(k + 1) % 2];
        passo.textura = atual.texture;
        // Os raios leem a imagem que chega a eles nos quadros pequenos.
        if (passo === raios) prepararRaios(renderer, atual.texture);
        renderer.setRenderTarget(saida);
        passo.quadro.render(renderer);
        atual = saida;
      });
    },
  };
}
