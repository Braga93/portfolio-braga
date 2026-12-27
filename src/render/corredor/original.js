// O corredor do original (docs/portfolio/corredor/Porte do corredor.md): feito dos
// arquivos do próprio site de Dominik Fojcik, em public/corredor/original/, e
// sombreado como lá, com o código dele portado peça por peça
// (/_astro/scene-BiZHmtcy.js e as constantes do render-app-BuNcj5sy.js, lidos
// no navegador com a permissão do autor; o crédito está no site). Entre
// parênteses, o nome da peça no arquivo minificado de lá, para conferir.
//
// O robot-arm-tile.glb traz um pedaço do corredor e o braço. Como lá, as
// malhas entram cruas, nas coordenadas delas (o "pedaço": x de −1,70, a
// parede, até 0, o meio da esteira; z ±0,28), sem as transformações dos nós:
// - as malhas fixas (Corridor_Static: o atlas e o pé branco do braço);
// - o braço (Robot_Arm), com as duas malhas juntas numa só, os ossos assados
//   numa textura (uma linha a cada 1/60 s do clipe Arm_Dip_Rig) e tocados no
//   vértice, sem misturar linhas.
// Cada malha se desenha 64 vezes de uma vez (32 pares, os dois lados), e o
// vértice acha a cópia dele pelo atributo copyIndex: o par é copia/2 e o lado é
// copia mod 2 (o lado 1 é o espelho em x). A luz é calculada nas coordenadas do
// pedaço, sem espelho, com a câmera levada para dentro de cada cópia: por isso
// os dois lados são iguais e nenhuma face sai invertida.
//
// A luz (tudo no shader, sem as luzes do three):
// - as faixas do teto: luzes de área (x ±0,75, y 2,4, 11 de comprido), com o
//   que chega delas integrado ao longo da faixa;
// - as sombras dos braços nessas faixas: nos braços, pelas cápsulas de cada
//   braço (sete por braço, presas aos ossos), escritas a cada quadro; no chão,
//   por um atlas assado uma vez (a sombra de um braço em cada linha do clipe,
//   em 8 alturas), lido nos três pares mais perto;
// - o mapa de luz (codificado: t²/(1 − t²)) e a máscara, na segunda UV;
// - a sonda: a luz de ambiente dos braços em harmônicos esféricos (9
//   coeficientes, sem os pontos acima de 6, que são as faixas) e o reflexo,
//   projetado numa caixa de x ±1,8 e y de 0 a 2,4 (as "paredes de reflexo");
// - a luz de cima (um foco em (0; 1; −0,12)) e o LED de cada pedaço, que
//   acende no toque e apaga devagar (vLedGlow), com o halo dele.
//
// O nosso no lugar do deles: a viagem (lá o corredor sobe; aqui a câmera
// desce, scenes/corredor.js); o relógio (aqui, o da cena, em segundos); o
// recorte do portal (aqui, só o da câmera); com reduzir movimento, os braços
// parados e o LED apagado; a cor presa em 1 (semHalo), porque lá não há bloom;
// e as cores do roteiro: os vermelhos, azuis e laranjas do atlas vão para o
// verde (recolorir), também no emissivo.

import * as THREE from 'three/webgpu';
import {
  Fn,
  If,
  Loop,
  attribute,
  float,
  int,
  ivec2,
  vec2,
  vec3,
  vec4,
  mat4,
  color,
  uniform,
  uniformArray,
  varying,
  texture,
  textureLoad,
  uv,
  vertexIndex,
  instanceIndex,
  cameraPosition,
  modelWorldMatrixInverse,
  select,
  mix,
  clamp,
  smoothstep,
  step,
  min,
  max,
  dot,
  length,
  reflect,
  atan,
  asin,
  sin,
  exp,
  exp2,
  abs,
  fract,
  pmremTexture,
  uniformFlow,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { VERDE_CODIGO } from '../../data/cores.js';
import { APARELHO, soltarDepoisDeSubir } from '../aparelho.js';

// As constantes do original (render-app), em unidades do pedaço.
export const PEDACO = { comprimento: 0.56, olhoZ: 0.17 };
export const CLIPE = { nome: 'Arm_Dip_Rig', qps: 60 };
export const ATRASO_POR_PAR = 0.125;
const PARES = 32; // (tv) corridorPairs no nível alto
const COPIAS = PARES * 2; // (JO)
const PASSO = [0, 0, -0.56]; // (t3) de um par ao seguinte
// Nosso (docs/portfolio/Desempenho.md): do par "medio" em diante, e do "longe", as malhas usam
// listas de triângulos mais curtas (tools/gerar_corredor_leve.mjs). São os pares
// pequenos na tela e na névoa: a imagem não muda, e o corredor desenha um terço.
const LEVEZA = { medio: 7, longe: 14 };
// Num aparelho leve (render/aparelho.js), mais cedo, e sem os últimos pares, que a névoa já apagou (0,5% deles passa).
const LEVEZA_LEVE = { medio: 4, longe: 9, pares: 24 };
const distancias = ({ medio, longe }) => [
  { nome: null, de: 0, ate: medio },
  { nome: 'Medio', de: medio, ate: longe },
  { nome: 'Longe', de: longe, ate: Infinity },
];
const teste = { leve: true }; // ?debug: __medicao.opcao('corredor', { malhas: 'antes' })
export const testarCorredor = ({ malhas }) => {
  if (malhas) teste.leve = malhas !== 'antes';
};
const FAIXA_X = 0.75; // (n3) as faixas do teto, em x ±
const TETO = 2.4; // (r3)
const MEIA_FAIXA = 0.175; // (a3) meia largura da faixa
const FORCA_FAIXA = 260 / (0.35 * 11 * Math.PI); // (o3)
const FAIXA_Z = -5.12; // (l3)
const FAIXA_Y = 2.4; // (u3)
// (c3) As faixas como os braços as veem: centro, inclinação e as pontas.
const FAIXAS = [
  { centre: -0.75, slope: -0.0934, near: 4.73, far: -6.23 },
  { centre: 0.75, slope: 0.0934, near: 6.23, far: -4.73 },
];
const LED_DE = 51 / 24; // (h3) o LED acende neste instante do clipe
const LED_MIN = [-0.129, 0.069, 0.009]; // (d3) a caixa do LED
const LED_MAX = [-0.116, 0.077, 0.031]; // (f3)
// O atlas das sombras dos braços no chão: z de partida (p3), alcance em pares
// (m3), tamanho de cada quadrinho (g3 × x3), alturas (y3) e quadrinhos por
// linha (_3).
const SOMBRA = { z: -0.06, alcance: 1.5, largura: 85, altura: 84, camadas: 8, porLinha: 48 };
const SOMBRA_LEVE = { largura: 43, altura: 42 }; // um quarto do atlas, que são 34 MB
// (wL) As cápsulas de cada braço: o osso, as pontas na pose do arquivo e o raio.
const CAPSULAS = [
  { bone: 'Upper', start: [-1.2473, 0.3652, 1.3613], end: [-1.3231, 0.4972, 1.2568], radius: 0.0662 },
  { bone: 'Upper', start: [-1.5685, 0.759, 1.3191], end: [-1.4732, 0.5901, 1.2984], radius: 0.0553 },
  { bone: 'Fore', start: [-1.0853, 1.0099, 1.284], end: [-1.3801, 0.8479, 1.1471], radius: 0.0446 },
  { bone: 'Fore', start: [-1.5402, 0.7641, 1.0101], end: [-1.5386, 0.7651, 1.1373], radius: 0.0852 },
  { bone: 'Wrist', start: [-0.8667, 1.0342, 1.1006], end: [-0.7728, 1.102, 1.0571], radius: 0.0645 },
  { bone: 'Wrist', start: [-1.0079, 1.0813, 1.1334], end: [-1.0841, 1.0247, 1.0131], radius: 0.0651 },
  { bone: 'Wrist', start: [-0.758, 1.008, 1.137], end: [-0.758, 1.008, 1.017], radius: 0.09 },
];
const PONTAS = CAPSULAS.length * 2; // (b3)
const QUASE = 0.001; // (Be)
const VISTO = 0.001; // (Ii)
const LADOS = [-1, 1]; // (zi)

// A troca de cor (matizes em graus, no espaço linear, pelo ângulo do croma:
// atan2(√3·(g − b), 2r − g − b), em que o vermelho é 0, o amarelo 60, o verde
// 120 e o azul 240 = −120). Os números vêm das amostras do atlas do original:
// vermelho 0°, laranja 12° a 15°, azul −130°; ficam como estão o ouro e o
// amarelo (37° a 40°), o verde da placa e os cinzas (saturação abaixo de 0,3).
const RECOR = {
  quentes: { ate: 24, borda: 6 },
  azul: { centro: -130, ate: 38, borda: 8 },
  saturacao: [0.38, 0.55],
  valor: [0.008, 0.03],
};
// O verde do roteiro como matiz puro: no HSV, com o matiz fixo, a cor é
// v · mix(1, puro, s).
const VERDE_PURO = (() => {
  const hsl = new THREE.Color(VERDE_CODIGO).getHSL({});
  return new THREE.Color().setHSL(hsl.h, 1, 0.5);
})();
const graus = (g) => (g * Math.PI) / 180;
const distanciaAngular = (a, b) => abs(fract(a.sub(b).div(2 * Math.PI).add(0.5)).sub(0.5)).mul(2 * Math.PI);

// A cor com os vermelhos, azuis e laranjas trocados pelo verde.
export const recolorir = Fn(([cor]) => {
  const rgb = vec3(cor);
  const maior = max(rgb.r, max(rgb.g, rgb.b));
  const menor = min(rgb.r, min(rgb.g, rgb.b));
  const saturacao = maior.sub(menor).div(max(maior, 1e-5));
  const matiz = float(Math.sqrt(3)).mul(rgb.g.sub(rgb.b)).atan(rgb.r.mul(2).sub(rgb.g).sub(rgb.b));
  const { quentes, azul } = RECOR;
  const ehQuente = smoothstep(graus(quentes.ate + quentes.borda), graus(quentes.ate), abs(matiz));
  const ehAzul = smoothstep(graus(azul.ate + azul.borda), graus(azul.ate), distanciaAngular(matiz, float(graus(azul.centro))));
  const peso = max(ehQuente, ehAzul)
    .mul(smoothstep(RECOR.saturacao[0], RECOR.saturacao[1], saturacao))
    .mul(smoothstep(RECOR.valor[0], RECOR.valor[1], maior));
  const verde = mix(vec3(1), vec3(VERDE_PURO.r, VERDE_PURO.g, VERDE_PURO.b), saturacao).mul(maior);
  return mix(rgb, verde, peso);
});

// (I) Os uniforms do corredor. A viagem do original (uTravel...) não entra: a
// câmera é que desce. uLed é nosso: 0 apaga o LED (reduzir movimento).
const pontosCapsulas = Array.from({ length: PARES * PONTAS }, () => new THREE.Vector4()); // (wo)
const limitesBracos = Array.from({ length: PARES }, () => new THREE.Vector4()); // (yi)
const irradiancia = Array.from({ length: 9 }, () => new THREE.Vector3()); // (wi)
const U = {
  tempo: uniform(0), // uTime
  atraso: uniform(ATRASO_POR_PAR), // uStagger
  passo: uniform(new THREE.Vector3(...PASSO)), // uStep
  sombraBraco: uniform(0.8), // uArmShadow
  reflexo: uniform(1), // uReflection
  ambiente: uniform(0.6), // uAmbient
  exposicao: uniform(1), // uExposure
  duracao: uniform(1), // uClipDuration
  led: uniform(1),
  capsulas: uniformArray(pontosCapsulas, 'vec4'), // uCapsulePoints
  irradiancia: uniformArray(irradiancia, 'vec3'), // uProbeIrradiance
  limites: uniformArray(limitesBracos, 'vec4'), // uArmBounds
};

// As coordenadas cruas (G, Lo) e a cópia de cada vértice.
const posicao = attribute('position', 'vec3');
const normal = attribute('normal', 'vec3');
const copia = attribute('copyIndex', 'float'); // (Si)
const parDaCopia = copia.div(2).floor().mod(PARES); // (bi)
const par = parDaCopia.toVar(); // (Je)
const parNoPixel = varying(parDaCopia, 'vCopyPair').setInterpolation('flat').round(); // (Ko)
const ladoDaCopia = copia.mod(2); // (Ti)
// (pp) Nos braços, o branco vem depois do atlas na malha juntada.
const ehBranco = (verticesDoAtlas) => varying(float(vertexIndex.greaterThanEqual(verticesDoAtlas)), 'vArmShell').setInterpolation('flat').greaterThan(0.5);
const espelho = (lado) => vec3(float(1).sub(lado.mul(2)), 1, 1); // (Mi)
const deslocamento = (p) => U.passo.mul(p); // (Ni), sem a viagem
// O osso de cada vértice do braço (o skinIndex.x, em float).
const ossoDoVertice = int(attribute('osso', 'float').round()); // (Ci)

// (Pi) A linha do clipe em que está o par p.
const linhaDoPar = (p, { duracao, linhas }) => U.tempo.sub(p.mul(U.atraso)).div(duracao).fract().mul(linhas).floor().min(linhas - 1);

// (fp) A matriz do osso do vértice, na linha do par dele.
function matrizDoOsso(ossos) {
  const linha = int(linhaDoPar(par, ossos)).toVar();
  const coluna = ossoDoVertice.mul(4).toVar();
  return mat4(
    textureLoad(ossos.textura, ivec2(coluna, linha)),
    textureLoad(ossos.textura, ivec2(coluna.add(1), linha)),
    textureLoad(ossos.textura, ivec2(coluna.add(2), linha)),
    textureLoad(ossos.textura, ivec2(coluna.add(3), linha)),
  );
}

// (Fi) Onde a cópia desenha o ponto p do pedaço.
const naCopia = (p) => p.mul(espelho(ladoDaCopia)).add(deslocamento(par));
// (Ri) A câmera nas coordenadas do pedaço de cada cópia, sem espelho.
const cameraNoPedaco = varying(
  modelWorldMatrixInverse.mul(vec4(cameraPosition, 1)).xyz.sub(deslocamento(par)).mul(espelho(ladoDaCopia)),
  'vRestCamera',
).setInterpolation('flat');

// (Vi) O brilho de Blinn-Phong normalizado.
const blinn = (n, normalN, meio) => n.add(8).div(8 * Math.PI).mul(max(dot(normalN, meio), 0).pow(n));

// (So) O material do arquivo como números: cor, rugosidade (ORM.g),
// metal (ORM.b) e emissivo (o mapa com o preto de 8/255 tirado). No atlas, com
// as cores do roteiro.
function lerMaterial(material) {
  const preto = 8 / 255;
  const { map, roughnessMap, metalnessMap, emissiveMap } = material;
  const cor = color(material.color).rgb;
  const emissivo = color(material.emissive).rgb.mul(material.emissiveIntensity);
  // (Os dois costumam vir na mesma imagem: uma leitura só.)
  const aspero = roughnessMap && texture(roughnessMap);
  const metal = metalnessMap && (metalnessMap === roughnessMap ? aspero : texture(metalnessMap));
  return {
    albedo: map ? recolorir(texture(map).rgb.mul(cor)) : cor,
    roughness: aspero ? aspero.g.mul(material.roughness) : float(material.roughness),
    metalness: metal ? metal.b.mul(material.metalness) : float(material.metalness),
    emissive: emissiveMap ? recolorir(texture(emissiveMap).rgb.sub(preto).max(0).div(1 - preto).mul(emissivo)) : emissivo,
  };
}

// (gp) Nos braços: o branco ou o atlas, pelo vértice.
function escolherMaterial(branco, atlas, casca) {
  const escolher = (a, b) => uniformFlow(select(branco, b, a)).toVar();
  return {
    albedo: escolher(atlas.albedo, casca.albedo),
    roughness: escolher(atlas.roughness, casca.roughness),
    metalness: escolher(atlas.metalness, casca.metalness),
    emissive: escolher(atlas.emissive, casca.emissive),
  };
}

// (Ye) A integral de cos² de −π/2 até o ângulo a, sobre 2π... vezes 2.
function integral(a) {
  const t = clamp(a, -Math.PI / 2, Math.PI / 2).mul(2);
  return t.add(sin(t)).div(2 * Math.PI);
}

// (Ts) Do ponto p (2D) até a faixa: a direção, a distância e o lado.
function paraFaixa(p, ponto) {
  const t = ponto.sub(p);
  const distancia = length(t).max(QUASE).toVar();
  const direcao = t.div(distancia).toVar();
  return { toStrip: direcao, stripDistance: distancia, across: vec3(direcao.y.negate(), direcao.x, 0) };
}

// (vp) O peso da faixa do lado "lado" no chão (as faixas ao longo de z).
function faixaNoChao(lado, p, n) {
  const o = paraFaixa(p.xy, vec2(lado * FAIXA_X, TETO));
  const a = new THREE.Vector2(lado * 0.225, -TETO).normalize();
  const peso = max(dot(n.xy, o.toStrip), 0)
    .mul(max(dot(vec2(a.x, a.y), o.toStrip.negate()), 0))
    .div(o.stripDistance)
    .toVar();
  return { ...o, weight: peso };
}

// (xp) A luz que chega da faixa, integrada ao longo dela.
function aoLongoDaFaixa(f, { normal: n, along: ao }, faixa) {
  const a = f.stripDistance;
  const i = dot(n.xy, f.toStrip).toVar();
  const c = n.z;
  const reto = c.abs().lessThan(0.001);
  const u = i.negate().mul(a).div(select(reto, float(0.001), c));
  const perto = float(faixa.near).sub(ao);
  const longe = float(faixa.far).sub(ao);
  const h = select(c.greaterThan(0.001), max(longe, u), longe);
  const p = select(c.lessThan(-0.001), min(perto, u), perto);
  const g = (v) => i.mul(integral(atan(v, a))).sub(c.mul(a.mul(a)).div(a.mul(a).add(v.mul(v))).div(Math.PI));
  const vale = reto.not().or(i.greaterThan(0));
  return select(vale.and(p.greaterThan(h)), max(g(p).sub(g(h)), 0), float(0));
}

// (vr) Quanto da faixa (de z 0,38 a −10,62) se vê do ponto, ao longo de z.
function trechoDaFaixa(distancia, z) {
  return integral(atan(float(0.38).sub(z), distancia)).sub(integral(atan(float(-10.62).sub(z), distancia)));
}

// (yp) As duas faixas no chão, pesadas.
function faixasNoChao([a, b], z) {
  return a.weight
    .mul(trechoDaFaixa(a.stripDistance, z))
    .add(b.weight.mul(trechoDaFaixa(b.stripDistance, z)))
    .add(1e-4)
    .div(a.weight.add(b.weight).add(1e-4));
}

// (wp) A luz de ambiente some nas faces viradas para as pontas do corredor.
function pontasDoCorredor(n, z) {
  const t = atan(select(n.z.greaterThan(0), float(0.28).sub(z), z.sub(-17.64)), 1);
  const o = max(integral(t).mul(2), 0);
  return float(1).sub(n.z.abs().mul(o.oneMinus()));
}

// (bo) A altura da faixa em x.
const alturaDaFaixa = (faixa, x) => float(FAIXA_Y).add(x.sub(faixa.centre).mul(faixa.slope));

// (Sp) A luz das faixas nos braços.
function faixasNosBracos(p, n) {
  const [a, b] = FAIXAS.map((faixa) => {
    const f = paraFaixa(p.zy, vec2(FAIXA_Z, alturaDaFaixa(faixa, p.x)));
    const frente = max(f.toStrip.y, 0).div(f.stripDistance);
    return aoLongoDaFaixa(f, { normal: n.zyx, along: p.x }, faixa).mul(frente);
  });
  return color(0.82, 0.9, 1).mul(a.add(b)).mul(FORCA_FAIXA * MEIA_FAIXA);
}

// (bp) O reflexo de uma faixa (o ponto mais perto do raio refletido).
function brilhoDaFaixa(faixa, { position: t, normal: o, view: n, roughness: r }) {
  const a = reflect(n.negate(), o);
  const i = vec3(0, alturaDaFaixa(faixa, t.x), FAIXA_Z);
  const c = t.sub(i).toVar();
  const l = max(float(1).sub(a.x.mul(a.x)), 1e-4);
  const u = c.x.sub(a.x.mul(dot(a, c))).div(l).clamp(faixa.far, faixa.near);
  const d = vec3(u, alturaDaFaixa(faixa, u), FAIXA_Z).sub(t).toVar();
  const m = max(length(d), QUASE);
  const h = d.div(m).toVar();
  const meio = h.add(n).normalize();
  const g = min(r.mul(r).add(float(MEIA_FAIXA).div(m.mul(2))), 1);
  const x = max(float(2).div(g.mul(g)).sub(2), 1).toVar();
  const v = max(dot(o, h), 0).mul(max(h.y, 0));
  return blinn(x, o, meio).mul(v).mul(Math.PI / 2).div(m);
}

// (Tp) O reflexo das duas faixas nos braços.
function brilhoDasFaixas(s) {
  const [a, b] = FAIXAS.map((faixa) => brilhoDaFaixa(faixa, s));
  return s.specularColor.mul(color(0.82, 0.9, 1)).mul(a.add(b)).mul(FORCA_FAIXA * MEIA_FAIXA * 0.25);
}

// (Ai) A luz de cima: um foco em (0; 1; −0,12), virado para baixo e para a
// frente.
function luzDeCima(p, n) {
  const t = vec3(0, 1, -0.12).sub(p).toVar();
  const o = t.normalize().toVar();
  const chega = max(dot(n, o), 0);
  const foco = max(dot(vec3(0, -0.259, -0.966), o.negate()), 0);
  return vec3(0.8, 0.88, 1).mul(chega.mul(foco).mul(8 / (Math.PI * Math.PI))).div(dot(t, t).add(0.3 * 0.3));
}

// (Mp) A luz do LED, 0,02 acima do meio da caixa dele.
const LUZ_DO_LED = vec3(...LED_MIN).add(vec3(...LED_MAX)).mul(0.5).add(vec3(0, 0.02, 0));
// (Pp, To) O LED de cada par: cheio do toque até o pino sair e depois apagando
// com constante de 0,6 s (vLedGlow).
const fase = U.tempo.sub(par.mul(U.atraso)).sub(LED_DE).div(U.duracao).fract().mul(U.duracao);
const brilhoDoLed = varying(exp(max(fase.sub(73 / 24 - LED_DE), 0).div(-0.6)).mul(U.led), 'vLedGlow').setInterpolation('flat');

// (Fp) Na caixa do LED: a cor escurece e o emissivo segue o brilho.
function comLed(m) {
  const de = step(vec3(...LED_MIN), posicao);
  const ate = step(posicao, vec3(...LED_MAX));
  const dentro = de.x.mul(de.y).mul(de.z).mul(ate.x).mul(ate.y).mul(ate.z).toVar();
  return {
    ...m,
    albedo: m.albedo.mul(mix(float(1), 0.2, dentro)),
    emissive: m.emissive.mul(mix(float(1), mix(0.04, 1, brilhoDoLed), dentro)),
  };
}

// (Ei) O que o LED acende em volta, e o halo dele.
function luzDoLed(m, { position: o, normal: n, view: r }) {
  const cor = vec3(0.95, 0.97, 1);
  const { albedo: a, metalness: metal, roughness: c } = m;
  const l = LUZ_DO_LED.sub(o).toVar();
  const u = l.normalize().toVar();
  const chega = cor.mul(brilhoDoLed.mul(0.15)).mul(max(dot(n, u), 0)).div(dot(l, l).add(0.01 * 0.01)).toVar();
  const difusa = a.mul(metal.oneMinus()).div(Math.PI);
  const h = c.max(0.5);
  const p = h.mul(h).max(0.02);
  const brilho = mix(vec3(0.04), a, metal).mul(blinn(float(2).div(p.mul(p)).sub(2).toVar(), n, u.add(r).normalize()));
  const x = dot(l, l).div(0.03 * 0.03).add(1);
  const halo = cor.mul(brilhoDoLed.mul(0.6)).div(x.mul(x));
  return difusa.add(brilho).mul(chega).add(halo);
}

// (yr) Até a parede da caixa, ao longo de um eixo.
function ateParede(p, d, [de, ate]) {
  const positivo = d.greaterThanEqual(0);
  return select(positivo, float(ate), float(de)).sub(p).div(select(positivo, d.max(1e-4), d.min(-1e-4)));
}

// (Oi) O reflexo da sonda, projetado na caixa do corredor (x ±1,8, y de 0 a
// 2,4), com a resposta do material aproximada.
function reflexoDaSonda(sonda, { position: t, normal: o, view: n, roughness: r, specularColor: a }) {
  const i = reflect(n.negate(), o).toVar();
  const c = abs(dot(o, n)).max(0.001);
  const l = r.mul(vec4(-1, -0.0275, -0.572, 0.022)).add(vec4(1, 0.0425, 1.04, -0.04)).toVar();
  const u = min(l.x.mul(l.x), exp2(c.mul(-9.28))).mul(l.x).add(l.y);
  const d = vec2(-1.04, 1.04).mul(u).add(l.zw).toVar();
  const m = mix(float(1e3), float(0.6), smoothstep(0.5, 0.85, o.y.abs()).oneMinus());
  const h = min(min(ateParede(t.x, i.x, [-1.8, 1.8]), ateParede(t.y, i.y, [0, TETO])), m.div(i.z.abs().max(1e-4))).max(0);
  return pmremTexture(sonda, vec3(t.xy, 0).add(i.mul(h)).sub(vec3(0, 0.75, 0)), r)
    .mul(a.mul(d.x).add(d.y))
    .mul(U.reflexo);
}

// (Rp) O reflexo no chão, só do que aponta para cima.
function reflexoNoChao(sonda, s) {
  const t = reflect(s.view.negate(), s.normal);
  return reflexoDaSonda(sonda, s).mul(smoothstep(-0.35, 0.05, t.y));
}

// (Vp) A luz de ambiente da sonda na normal n (harmônicos esféricos).
function ambienteDaSonda(n) {
  const k = (i) => vec3(U.irradiancia.element(i));
  const { x, y, z } = n;
  return k(0)
    .mul(0.886227)
    .add(k(1).mul(y.mul(2 * 0.511664)))
    .add(k(2).mul(z.mul(2 * 0.511664)))
    .add(k(3).mul(x.mul(2 * 0.511664)))
    .add(k(4).mul(x.mul(y).mul(2 * 0.429043)))
    .add(k(5).mul(y.mul(z).mul(2 * 0.429043)))
    .add(k(6).mul(z.mul(z).mul(0.743125).sub(0.247708)))
    .add(k(7).mul(x.mul(z).mul(2 * 0.429043)))
    .add(k(8).mul(x.mul(x).sub(y.mul(y)).mul(0.429043)));
}

// (zp) O valor só onde a condição vale.
function soOnde(condicao, valor) {
  return Fn(() => {
    const t = vec3(0).toVar();
    If(condicao, () => {
      t.assign(valor);
    });
    return t;
  })();
}

// No original, o corredor passa pela correção de cor e pela curva AgX, sem
// bloom: nada dele vaza em halo. Aqui o bloom (pos/cadeia.js) vaza o que passa
// de 1, então a cor sai presa em 1, como os chips antigos (os LEDs e os
// reflexos das faixas viravam manchas claras).
const semHalo = (cor) => min(cor, vec3(1));

// (_i) A luz dos braços e do pé branco.
function luzDoBraco(m, { occlusion: oclusao, probe: sonda, isProbeLit: comReflexo }, { position: i, normal: c, shadow: sombra }) {
  const { albedo: o, roughness: n, metalness: r, emissive: a } = m;
  const vista = cameraNoPedaco.sub(i).normalize().toVar();
  const p = i.add(U.passo.mul(parNoPixel)).toVar();
  const difusa = o.mul(r.oneMinus()).mul(
    faixasNosBracos(p, c)
      .mul(sombra)
      .add(ambienteDaSonda(c).div(Math.PI).mul(pontasDoCorredor(c, p.z)).mul(U.ambiente).mul(smoothstep(0.5, 0.85, i.y).oneMinus()))
      .add(luzDeCima(p, c)),
  );
  const especular = mix(vec3(0.04), o, r).toVar();
  const reflexo = reflexoDaSonda(sonda, { position: i, normal: c, view: vista, roughness: n, specularColor: especular }).mul(r);
  const brilho = brilhoDasFaixas({ position: p, normal: c, view: vista, roughness: n, specularColor: especular })
    .mul(sombra)
    .add(comReflexo ? soOnde(comReflexo, reflexo) : reflexo);
  const led = luzDoLed(m, { position: i, normal: c, view: vista });
  return semHalo(difusa.add(brilho).mul(oclusao).add(led).mul(U.exposicao).add(a));
}

// (wr) Onde fica um ponto em relação à faixa: para o lado dela e ao longo.
function emRelacao(ponto, f) {
  const t = ponto.sub(f.position);
  return { toward: dot(t.xy, f.toStrip), along: t.z };
}

// (Ap) As cápsulas do próprio braço, para a sombra nele mesmo: só as de outro
// osso, e mais fracas perto do ponto.
function capsulasDoBraco(ossosDasCapsulas, ponto) {
  const n = int(par).mul(PONTAS).toVar();
  return CAPSULAS.map(({ radius: r }, k) => {
    const i = U.capsulas.element(n.add(k * 2)).xyz;
    const c = U.capsulas.element(n.add(k * 2 + 1)).xyz;
    const outroOsso = float(ossoDoVertice).sub(ossosDasCapsulas[k]).abs().greaterThan(0.5);
    const u = c.sub(i).toVar();
    const d = dot(ponto.sub(i), u).div(max(dot(u, u), QUASE)).clamp(0, 1);
    const longe = smoothstep(r, r * 1.6, length(ponto.sub(i.add(u.mul(d)))));
    return { start: i.zyx, end: c.zyx, radius: float(r), strength: select(outroOsso, U.sombraBraco.mul(longe), float(0)) };
  });
}

// (Ep) Quanto a cápsula cobre a faixa vista do ponto.
function cobertura(cap, f) {
  const { position: t, stripDistance: o, across: n } = f;
  const r = cap.radius;
  const a = length(mix(cap.start, cap.end, 0.5).sub(t)).mul(MEIA_FAIXA).div(o);
  const i = r.add(a);
  const c = dot(cap.start.sub(t), n);
  const l = dot(cap.end.sub(t), n).sub(c);
  const paralela = l.abs().lessThan(QUASE);
  const d = select(paralela, float(QUASE), l);
  const m = i.negate().sub(c).div(d);
  const h = i.sub(c).div(d);
  const primeiro = select(paralela, float(0), clamp(min(m, h), 0, 1));
  const ultimo = select(paralela, float(1), clamp(max(m, h), 0, 1));
  const x = c.add(l.mul(primeiro));
  const v = c.add(l.mul(ultimo));
  const perto = select(x.mul(v).lessThanEqual(0), float(0), min(x.abs(), v.abs()));
  return { first: primeiro, last: ultimo, coverage: smoothstep(r.sub(a), r.add(a), perto).oneMinus() };
}

// (rs) A parte da faixa que a cápsula esconde do ponto (0 a 1).
function escondido(cap, f) {
  const o = cobertura(cap, f);
  const n = float(0).toVar();
  If(o.coverage.greaterThan(0), () => {
    const r = emRelacao(mix(cap.start, cap.end, o.first), f);
    const a = emRelacao(mix(cap.start, cap.end, o.last), f);
    const i = atan(r.along, max(r.toward, QUASE));
    const c = atan(a.along, max(a.toward, QUASE));
    const l = max(min(length(vec2(r.toward, r.along)), length(vec2(a.toward, a.along))), cap.radius);
    const u = asin(min(cap.radius.div(l), 1));
    const d = smoothstep(0, 0.03, max(r.toward, a.toward)).mul(smoothstep(0, 0.03, f.stripDistance.sub(min(r.toward, a.toward))));
    n.assign(o.coverage.mul(d).mul(integral(max(i, c).add(u)).sub(integral(min(i, c).sub(u)))));
  });
  return n;
}

// (Sr) A luz que passa por todas as cápsulas.
const passa = (caps, f) => caps.reduce((t, cap) => t.mul(escondido(cap, f).mul(cap.strength).oneMinus()), float(1));

// (Op) A sombra nos braços: as cápsulas do próprio braço e, se a esfera do
// braço vizinho (o de lá da faixa) esconder algo, as dele.
function sombraNoBraco(ossosDasCapsulas, ponto) {
  const z = ponto.z.add(U.passo.z.mul(par));
  const lado = select(z.greaterThan(FAIXA_Z), float(1), float(-1));
  const proprias = capsulasDoBraco(ossosDasCapsulas, ponto);
  const vizinho = int(par.add(lado).add(PARES).mod(PARES));
  const inicio = vizinho.mul(PONTAS);
  const ate = U.passo.mul(lado);
  const esfera = U.limites.element(vizinho);
  const centro = esfera.xyz.add(ate);
  const todoVizinho = { start: centro.zyx, end: centro.zyx, radius: esfera.w };
  const dele = CAPSULAS.map(({ radius }, k) => ({
    start: U.capsulas.element(inicio.add(k * 2)).xyz.add(ate).zyx,
    end: U.capsulas.element(inicio.add(k * 2 + 1)).xyz.add(ate).zyx,
    radius: float(radius),
    strength: U.sombraBraco,
  }));
  const v = ponto.zyx.toVar();
  const faixaZ = float(FAIXA_Z).sub(U.passo.z.mul(par));
  const f = { ...paraFaixa(v.xy, vec2(faixaZ, FAIXA_Y)), position: v };
  return Fn(() => {
    const vizinhoEsconde = escondido(todoVizinho, f).toVar();
    const luz = passa(proprias, f).toVar();
    If(vizinhoEsconde.greaterThan(VISTO), () => {
      luz.mulAssign(passa(dele, f));
    });
    return luz;
  })();
}

// (Di) O canto do quadrinho n no atlas das sombras.
const cantoDoQuadrinho = (n) => vec2(n.mod(SOMBRA.porLinha), n.div(SOMBRA.porLinha).floor()).mul(vec2(SOMBRA.largura, SOMBRA.altura));

// (br) As sombras das duas faixas num ponto do quadrinho.
function lerQuadrinho(atlas, n, local) {
  const { textura, layout } = atlas;
  const r = cantoDoQuadrinho(n).add(local);
  return texture(textura, vec2(r.x.div(layout.width), r.y.div(layout.height))).level(float(0)).rg;
}

// (_p) A sombra do braço numa linha do clipe, no ponto p do pedaço (as
// alturas misturadas).
function sombraNaLinha(atlas, linha, p) {
  const { min: de, size: tamanho } = atlas.layout;
  const { largura, altura, camadas } = SOMBRA;
  const local = vec2(
    p.x.sub(de.x).div(tamanho.x).mul(largura).clamp(0.5, largura - 0.5),
    p.z.sub(de.z).div(tamanho.z).mul(altura).clamp(0.5, altura - 0.5),
  );
  const camada = p.y.sub(de.y).div(tamanho.y).mul(camadas - 1).clamp(0, camadas - 1);
  const baixo = camada.floor();
  const a = linha.mul(camadas).add(baixo);
  const b = linha.mul(camadas).add(baixo.add(1).min(camadas - 1));
  return mix(lerQuadrinho(atlas, a, local), lerQuadrinho(atlas, b, local), camada.sub(baixo));
}

// (Ip) A sombra dos braços no chão: os três pares mais perto, cada um na sua
// linha do clipe, pesados pelas duas faixas.
function sombraNoChao(atlas, [a, b]) {
  const folga = 0.03;
  return Fn(() => {
    const perto = posicao.z.sub(SOMBRA.z).div(U.passo.z).toVar().round().toVar();
    const luz = vec2(1).toVar();
    Loop(3, ({ i }) => {
      const l = perto.add(float(i)).add(-1);
      const outro = parNoPixel.add(l).add(PARES).mod(PARES);
      const linha = linhaDoPar(outro, atlas.layout);
      const p = vec3(posicao.x, posicao.y.sub(U.passo.y.mul(l)), posicao.z.sub(U.passo.z.mul(l)));
      luz.mulAssign(sombraNaLinha(atlas, linha, p));
    });
    return a.weight.mul(luz.x).add(b.weight.mul(luz.y)).add(folga).div(a.weight.add(b.weight).add(folga));
  })();
}

// (Dp) Para assar o atlas: a sombra de um braço (as cápsulas da linha) num
// ponto, para cada faixa.
function assarPonto(poses, quadrinho, t) {
  const linha = int(quadrinho.div(SOMBRA.camadas).floor());
  const pares = t.z.sub(SOMBRA.z).div(U.passo.z);
  const forca = U.sombraBraco.mul(smoothstep(0.8, SOMBRA.alcance, pares.abs()).oneMinus()).toVar();
  const esfera = textureLoad(poses, ivec2(PONTAS, linha));
  const [a, b] = LADOS.map((lado) => {
    const f = { ...paraFaixa(t.xy, vec2(lado * FAIXA_X, TETO)), position: t };
    const todo = escondido({ start: esfera.xyz, end: esfera.xyz, radius: esfera.w }, f);
    const luz = float(1).toVar();
    If(todo.greaterThan(VISTO), () => {
      Loop(CAPSULAS.length, ({ i }) => {
        const de = textureLoad(poses, ivec2(i.mul(2), linha));
        const ate = textureLoad(poses, ivec2(i.mul(2).add(1), linha));
        luz.mulAssign(escondido({ start: de.xyz, end: ate.xyz, radius: de.w }, f).mul(forca).oneMinus());
      });
    });
    return luz;
  });
  return vec2(a, b);
}

// (Bp) O material que assa os quadrinhos: cada cópia de um quadrado é um
// quadrinho, posto direto no lugar dele no atlas.
function materialDoAtlas({ layout, poses, primeiro }) {
  const n = primeiro.add(float(instanceIndex));
  const r = uv().mul(vec2(SOMBRA.largura, SOMBRA.altura));
  const a = cantoDoQuadrinho(n).add(r);
  const vertice = vec4(a.x.div(layout.width).mul(2).sub(1), float(1).sub(a.y.div(layout.height).mul(2)), 0, 1);
  const quadrinho = varying(n, 'vShadowTile').setInterpolation('flat').round();
  const local = varying(r, 'vShadowLocal');
  const cor = Fn(() => {
    const { min: de, size: tamanho } = layout;
    const camada = quadrinho.sub(quadrinho.div(SOMBRA.camadas).floor().mul(SOMBRA.camadas));
    const p = vec3(
      local.x.div(SOMBRA.largura).mul(tamanho.x).add(de.x),
      camada.div(SOMBRA.camadas - 1).mul(tamanho.y).add(de.y),
      local.y.div(SOMBRA.altura).mul(tamanho.z).add(de.z),
    );
    return vec4(assarPonto(poses, quadrinho, p), 0, 1);
  })();
  return { vertexNode: vertice, colorNode: cor };
}

// (Wp) O mapa de luz decodificado.
function lerMapaDeLuz(mapa, uvLuz) {
  const t = texture(mapa, uvLuz).rgb;
  const q = t.mul(t).toVar();
  return q.div(float(1).sub(q).max(0.001));
}

// (Lp) A luz das malhas fixas (o atlas).
function luzDoPedaco(m, mapas) {
  const comOLed = comLed(m);
  const { albedo: o, roughness: n, metalness: r, emissive: a } = comOLed;
  const i = normal.normalize().toVar();
  const vista = cameraNoPedaco.sub(posicao).normalize().toVar();
  const uvLuz = uv(1);
  const mascara = texture(mapas.mascara, uvLuz).rgb.toVar();
  const faixas = LADOS.map((lado) => faixaNoChao(lado, posicao, i));
  const sombra = sombraNoChao(mapas.sombras, faixas);
  const x = posicao.add(U.passo.mul(parNoPixel)).toVar();
  const visivel = faixasNoChao(faixas, x.z);
  const deCima = luzDeCima(x, i);
  const luz = sombra.oneMinus().mul(mascara.r).oneMinus().mul(visivel).toVar();
  const difusa = o.mul(r.oneMinus()).mul(lerMapaDeLuz(mapas.luz, uvLuz).mul(luz).add(deCima));
  const reflexo = reflexoNoChao(mapas.sonda, { position: posicao, normal: i, view: vista, roughness: n, specularColor: mix(vec3(0.04), o, r) })
    .mul(mascara.b)
    .mul(mascara.g.mul(0.5).add(0.5))
    .mul(luz);
  const led = luzDoLed(comOLed, { position: posicao, normal: i, view: vista });
  return semHalo(difusa.add(reflexo).add(led).mul(U.exposicao).add(a));
}

// (op) Os ossos assados: para cada linha (1/60 s do clipe) e cada osso, a
// matriz que leva o vértice do braço à pose, numa textura (4 texels por osso).
function assarOssos(raiz, pele, clipe) {
  const { bones, boneInverses } = pele.skeleton;
  const linhas = Math.round(clipe.duration * CLIPE.qps);
  const dados = new Float32Array(linhas * bones.length * 16);
  const misturador = new THREE.AnimationMixer(raiz);
  const m = new THREE.Matrix4();
  misturador.clipAction(clipe).play();
  for (let linha = 0; linha < linhas; linha += 1) {
    misturador.setTime(linha / CLIPE.qps);
    raiz.updateMatrixWorld(true);
    bones.forEach((osso, b) => {
      m.copy(pele.bindMatrixInverse).multiply(osso.matrixWorld).multiply(boneInverses[b]).multiply(pele.bindMatrix);
      m.toArray(dados, (linha * bones.length + b) * 16);
    });
  }
  misturador.stopAllAction();
  misturador.uncacheRoot(raiz);
  const textura = new THREE.DataTexture(dados, bones.length * 4, linhas, THREE.RGBAFormat, THREE.FloatType);
  textura.needsUpdate = true;
  return { textura, dados, ossos: bones.length, linhas, duracao: clipe.duration };
}

// (np) As cápsulas de cada par na pose do instante dele, e a esfera que as
// cobre.
function criarEscritor(ossos, colunas) {
  const matriz = new THREE.Matrix4();
  const ponto = new THREE.Vector3();
  const caixa = new THREE.Box3();
  const centro = new THREE.Vector3();
  const linhaEm = (t) => {
    const fracao = t / ossos.duracao;
    return Math.min(Math.floor((fracao - Math.floor(fracao)) * ossos.linhas), ossos.linhas - 1);
  };
  function escrever(tempo, atraso, saida, pares = saida.length / PONTAS) {
    for (let i = 0; i < pares; i += 1) {
      const linha = linhaEm(tempo - i * atraso);
      CAPSULAS.forEach(({ start, end, radius }, k) => {
        matriz.fromArray(ossos.dados, (linha * ossos.ossos + colunas[k]) * 16);
        const p = (i * CAPSULAS.length + k) * 2;
        ponto.set(...start).applyMatrix4(matriz);
        saida[p].set(ponto.x, ponto.y, ponto.z, radius);
        ponto.set(...end).applyMatrix4(matriz);
        saida[p + 1].set(ponto.x, ponto.y, ponto.z, radius);
      });
    }
  }
  function escreverLimites(pontos, saida, pares = saida.length) {
    for (let i = 0; i < pares; i += 1) {
      caixa.makeEmpty();
      for (let k = i * PONTAS; k < (i + 1) * PONTAS; k += 1) caixa.expandByPoint(ponto.set(pontos[k].x, pontos[k].y, pontos[k].z));
      caixa.getCenter(centro);
      let raio = 0;
      for (let k = i * PONTAS; k < (i + 1) * PONTAS; k += 1) raio = Math.max(raio, ponto.set(pontos[k].x, pontos[k].y, pontos[k].z).distanceTo(centro) + pontos[k].w);
      saida[i].set(centro.x, centro.y, centro.z, raio);
    }
  }
  return { escrever, escreverLimites };
}

// (rp) A irradiância da sonda em harmônicos esféricos, sem os pontos mais
// fortes que "teto" (as faixas, que já entram como luz própria).
function irradianciaDaSonda(sonda, teto) {
  const { data, width: largura, height: altura } = sonda.image;
  const meio = data instanceof Uint16Array ? (v) => THREE.DataUtils.fromHalfFloat(v) : (v) => v;
  const sh = new THREE.SphericalHarmonics3();
  const base = Array.from({ length: 9 }, () => 0);
  const direcao = new THREE.Vector3();
  const cor = new THREE.Vector3();
  const dx = (2 * Math.PI) / largura;
  const dy = Math.PI / altura;
  for (let y = 0; y < altura; y += 1) {
    const latitude = (0.5 - (y + 0.5) / altura) * Math.PI;
    const area = Math.cos(latitude) * dx * dy;
    for (let x = 0; x < largura; x += 1) {
      const longitude = ((x + 0.5) / largura - 0.5) * 2 * Math.PI;
      const k = (y * largura + x) * 4;
      direcao.set(Math.cos(longitude) * Math.cos(latitude), Math.sin(latitude), Math.sin(longitude) * Math.cos(latitude));
      cor.set(meio(data[k]), meio(data[k + 1]), meio(data[k + 2]));
      if (Math.max(cor.x, cor.y, cor.z) > teto) continue;
      THREE.SphericalHarmonics3.getBasisAt(direcao, base);
      sh.coefficients.forEach((c, i) => c.addScaledVector(cor, base[i] * area));
    }
  }
  return sh.coefficients;
}

// (Xp) O tamanho do atlas das sombras: um quadrinho por linha do clipe e por
// altura, cobrindo o pedaço em x e y e SOMBRA.alcance pares em z.
function medirAtlas(ossos, caixa) {
  const meio = SOMBRA.alcance * Math.abs(PASSO[2]);
  const quadrinhos = ossos.linhas * SOMBRA.camadas;
  return {
    linhas: ossos.linhas,
    duracao: ossos.duracao,
    quadrinhos,
    width: SOMBRA.porLinha * SOMBRA.largura,
    height: Math.ceil(quadrinhos / SOMBRA.porLinha) * SOMBRA.altura,
    min: new THREE.Vector3(caixa.min.x, caixa.min.y, SOMBRA.z - meio),
    size: caixa.getSize(new THREE.Vector3()).setZ(2 * meio),
  };
}

// (Yp) As poses das cápsulas de um braço, uma linha por linha do clipe (as 14
// pontas e a esfera), para assar o atlas.
function texturaDasPoses(escritor, layout) {
  const largura = PONTAS + 1;
  const pontos = Array.from({ length: PONTAS }, () => new THREE.Vector4());
  const esfera = [new THREE.Vector4()];
  const dados = new Float32Array(largura * layout.linhas * 4);
  for (let linha = 0; linha < layout.linhas; linha += 1) {
    escritor.escrever(((linha + 0.5) / layout.linhas) * layout.duracao, 0, pontos);
    escritor.escreverLimites(pontos, esfera);
    [...pontos, ...esfera].forEach((v, i) => v.toArray(dados, (linha * largura + i) * 4));
  }
  const textura = new THREE.DataTexture(dados, largura, layout.linhas, THREE.RGBAFormat, THREE.FloatType);
  textura.needsUpdate = true;
  return textura;
}

// (Qp) O atlas das sombras, assado aos poucos (POR_VEZ quadrinhos por chamada)
// num alvo de dois canais, um por faixa. Começa branco (sem sombra).
function criarAtlas(escritor, layout) {
  const primeiro = uniform(0);
  const material = new THREE.MeshBasicNodeMaterial();
  Object.assign(material, materialDoAtlas({ layout, poses: texturaDasPoses(escritor, layout), primeiro }));
  Object.assign(material, { side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  const alvo = new THREE.RenderTarget(layout.width, layout.height, {
    depthBuffer: false,
    format: THREE.RGFormat,
    type: THREE.UnsignedByteType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false,
  });
  const cena = new THREE.Scene();
  const camera = new THREE.OrthographicCamera();
  const quadrinhos = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  // Os quadrinhos se põem sozinhos no atlas (vertexNode): não há o que recortar.
  quadrinhos.frustumCulled = false;
  cena.add(quadrinhos);
  const corAntes = new THREE.Color();
  let limpo = false;
  let proximo = 0;
  function passo(renderer, porVez) {
    if (proximo >= layout.quadrinhos) return false;
    const n = Math.min(porVez, layout.quadrinhos - proximo);
    const alvoAntes = renderer.getRenderTarget();
    const mrt = renderer.getMRT();
    const alfa = renderer.getClearAlpha();
    const limpar = renderer.autoClear;
    renderer.getClearColor(corAntes);
    primeiro.value = proximo;
    quadrinhos.count = n;
    renderer.setRenderTarget(alvo);
    renderer.setMRT(null);
    if (!limpo) {
      renderer.setClearColor(0xffffff, 1);
      renderer.clear();
      limpo = true;
    }
    renderer.autoClear = false;
    renderer.render(cena, camera);
    renderer.autoClear = limpar;
    renderer.setClearColor(corAntes, alfa);
    renderer.setMRT(mrt);
    renderer.setRenderTarget(alvoAntes);
    proximo += n;
    return true;
  }
  return { atlas: { textura: alvo.texture, layout }, passo, pronto: () => proximo >= layout.quadrinhos };
}

// (Tr) A caixa que o braço ocupa em todas as linhas do clipe.
function caixaDoBraco(geometria, ossos) {
  const porOsso = Array.from({ length: ossos.ossos }, () => new THREE.Box3());
  const posicoes = geometria.getAttribute('position');
  const osso = geometria.getAttribute('osso');
  const v = new THREE.Vector3();
  const caixa = new THREE.Box3();
  const m = new THREE.Matrix4();
  const parte = new THREE.Box3();
  for (let i = 0; i < posicoes.count; i += 1) porOsso[Math.round(osso.getX(i))].expandByPoint(v.fromBufferAttribute(posicoes, i));
  for (let linha = 0; linha < ossos.linhas; linha += 1) {
    porOsso.forEach((b, k) => {
      if (b.isEmpty()) return;
      m.fromArray(ossos.dados, (linha * ossos.ossos + k) * 16);
      caixa.union(parte.copy(b).applyMatrix4(m));
    });
  }
  return caixa.expandByScalar(0.01);
}

// (Up, Li) Uma malha desenhada nas 64 cópias, com o atributo copyIndex. A
// cada desenho, só as cópias que a câmera vê entram (a caixa de cada lado,
// no lugar do par), dos primeiros "pares" pares (corridorPairs). Com as listas curtas
// ("indices", uma por faixa de "distancias"), são três malhas sobre os mesmos vértices, cada
// uma com os pares da faixa dela.
function desenharNasCopias(geometria, material, alcance, pares, curtas = {}) {
  const grupo = new THREE.Group();
  for (const faixa of distancias(APARELHO.leve ? LEVEZA_LEVE : LEVEZA)) {
    const lista = faixa.nome ? curtas[faixa.nome] : geometria.index;
    if (!lista) continue;
    const propria = new THREE.BufferGeometry();
    for (const [nome, atributo] of Object.entries(geometria.attributes)) propria.setAttribute(nome, atributo);
    propria.setIndex(lista);
    const vale = (par) => (teste.leve && curtas.Longe ? par >= faixa.de && par < faixa.ate : !faixa.nome);
    grupo.add(desenharNaFaixa(propria, material, alcance, pares, vale));
  }
  return grupo;
}
function desenharNaFaixa(geometria, material, alcance, pares, vale) {
  const indices = new THREE.InstancedBufferAttribute(Float32Array.from({ length: COPIAS }, (_, i) => i), 1);
  geometria.setAttribute('copyIndex', indices);
  const malha = new THREE.Mesh(geometria, material);
  malha.count = COPIAS;
  // As cópias se põem no shader (positionNode); o recorte é o de cada cópia,
  // feito aqui embaixo.
  malha.frustumCulled = false;
  const lados = [alcance, new THREE.Box3(new THREE.Vector3(-alcance.max.x, alcance.min.y, alcance.min.z), new THREE.Vector3(-alcance.min.x, alcance.max.y, alcance.max.z))];
  const recorte = new THREE.Matrix4();
  const visao = new THREE.Frustum();
  const caixa = new THREE.Box3();
  // As matrizes do último recorte, para só refazer quando algo mudou.
  const antes = new Float64Array(48).fill(NaN);
  let diferente = false;
  let leveAntes = null;
  const guardar = (elementos, k) => {
    for (let i = 0; i < 16; i += 1) {
      if (antes[k + i] !== elementos[i]) diferente = true;
      antes[k + i] = elementos[i];
    }
  };
  const mudou = () => {
    diferente = leveAntes !== teste.leve;
    leveAntes = teste.leve;
    guardar(camera.projectionMatrix.elements, 0);
    guardar(camera.matrixWorldInverse.elements, 16);
    guardar(malha.matrixWorld.elements, 32);
    return diferente;
  };
  let camera = null;
  malha.onBeforeRender = (renderer, cena, cameraDoDesenho) => {
    camera = cameraDoDesenho;
    if (!mudou()) return;
    recorte.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(malha.matrixWorld);
    visao.setFromProjectionMatrix(recorte, camera.coordinateSystem, camera.reversedDepth);
    let n = 0;
    for (let c = 0; c < pares * 2; c += 1) {
      if (!vale(Math.floor(c / 2))) continue;
      const deslocado = PASSO[2] * Math.floor(c / 2);
      caixa.copy(lados[c % 2]);
      caixa.min.z += deslocado;
      caixa.max.z += deslocado;
      if (!visao.intersectsBox(caixa)) continue;
      indices.array[n] = c;
      n += 1;
    }
    malha.count = n;
    indices.clearUpdateRanges();
    indices.addUpdateRange(0, n);
    indices.needsUpdate = true;
  };
  return malha;
}

// Uma textura de imagem do original na segunda UV, crua, sem virar o y (Zp).
function texturaCrua(imagem) {
  const textura = new THREE.Texture(imagem);
  textura.flipY = false;
  textura.colorSpace = THREE.NoColorSpace;
  textura.needsUpdate = true;
  soltarDepoisDeSubir(textura);
  return textura;
}

// gltf: o robot-arm-tile.glb; luz e mascara: as imagens do mapa de luz e da
// máscara; sonda: a textura HDR (meio float); exposicao: a luz toda (fora o
// emissivo), 1 como no original. Devolve o grupo (em unidades do
// pedaço; o olho do original fica em (0; 0,7; PEDACO.olhoZ)), aquecer(renderer)
// (assa mais um pedaço do atlas das sombras) e atualizar(segundos, renderer, opções).
export function criarCorredorOriginal(gltf, { luz, mascara, sonda, pares = PARES, repouso = 0, exposicao = 1 }) {
  gltf.scene.updateMatrixWorld(true);
  U.exposicao.value = exposicao;
  if (APARELHO.leve) Object.assign(SOMBRA, SOMBRA_LEVE);
  const aVista = APARELHO.leve ? Math.min(pares, LEVEZA_LEVE.pares) : pares;
  // As listas curtas vêm como malhas à parte, "<malha>_Medio" e "<malha>_Longe".
  const todas = gltf.scene.getObjectsByProperty('isMesh', true);
  const faixaDe = (malha) => /_(Medio|Longe)(_\d+)?$/.exec(malha.name)?.[1] ?? null;
  const malhas = todas.filter((malha) => !faixaDe(malha));
  // As da malha pedida: { Medio, Longe }, cada uma o índice dela.
  const curtasDe = (malha) => {
    const peca = malha.isSkinnedMesh ? 'Robot_Arm' : 'Corridor_Static';
    const dela = todas.filter((m) => faixaDe(m) && m.name.startsWith(peca) && m.material.name === malha.material.name);
    return Object.fromEntries(dela.map((m) => [faixaDe(m), m.geometry.index]));
  };
  const ehCasca = (malha) => malha.material.name === 'Arm_White_Shell';
  const comPele = malhas.filter((malha) => malha.isSkinnedMesh);
  const fixas = malhas.filter((malha) => !malha.isSkinnedMesh);
  const pedaco = fixas.find((malha) => !ehCasca(malha));
  const atlasDoBraco = comPele.find((malha) => !ehCasca(malha));
  const cascaDoBraco = comPele.find(ehCasca);
  const clipe = gltf.animations.find(({ name }) => name === CLIPE.nome);
  if (!pedaco || !atlasDoBraco || !cascaDoBraco || !clipe) throw new TypeError('robot-arm-tile.glb: faltam malhas ou o clipe');

  // Os mapas (Zp): o mapa de luz e a máscara crus; a sonda como mapa de
  // reflexo e, dela, a luz de ambiente.
  sonda.mapping = THREE.EquirectangularReflectionMapping;
  irradianciaDaSonda(sonda, 6).forEach((c, i) => irradiancia[i].copy(c));
  const ossos = assarOssos(gltf.scene, atlasDoBraco, clipe);
  U.duracao.value = ossos.duracao;
  const colunas = CAPSULAS.map(({ bone }) => atlasDoBraco.skeleton.bones.findIndex(({ name }) => name === bone));
  const escritor = criarEscritor(ossos, colunas);
  const caixaDoPedaco = (pedaco.geometry.computeBoundingBox(), pedaco.geometry.boundingBox);
  const sombras = criarAtlas(escritor, medirAtlas(ossos, caixaDoPedaco));
  const mapas = { luz: texturaCrua(luz), mascara: texturaCrua(mascara), sonda, sombras: sombras.atlas };

  const grupo = new THREE.Group();
  grupo.name = 'corredor-original';

  // (kp) As malhas fixas: o atlas com a luz do pedaço; o pé branco com a dos
  // braços, sem sombra.
  fixas.forEach((malha) => {
    const material = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
    const m = lerMaterial(malha.material);
    material.positionNode = naCopia(posicao);
    material.colorNode = ehCasca(malha)
      ? luzDoBraco(m, { occlusion: texture(mapas.mascara, uv(1)).b, probe: sonda }, { position: posicao, normal: normal.normalize(), shadow: float(1) })
      : luzDoPedaco(m, mapas);
    const geometria = malha.geometry;
    geometria.computeBoundingBox();
    const copias = desenharNasCopias(geometria, material, geometria.boundingBox.clone(), aVista, curtasDe(malha));
    // Num aparelho leve, do que está por cima para o que está por baixo: os braços, o pé deles e só então o chão, que é
    // o mais caro por ponto e fica metade tapado.
    if (APARELHO.leve) copias.renderOrder = ehCasca(malha) ? 1 : 2;
    grupo.add(copias);
  });

  // (Gp) O braço: as duas malhas numa só (o atlas primeiro), com o osso de
  // cada vértice num atributo float; a pose pela textura dos ossos; a sombra
  // das cápsulas por vértice.
  const partes = [atlasDoBraco, cascaDoBraco].map(({ geometry }) => {
    const g = new THREE.BufferGeometry();
    ['position', 'normal', 'uv', 'uv1'].forEach((nome) => g.setAttribute(nome, geometry.getAttribute(nome)));
    const indices = geometry.getAttribute('skinIndex');
    g.setAttribute('osso', new THREE.BufferAttribute(Float32Array.from({ length: indices.count }, (_, i) => indices.getX(i)), 1));
    g.setIndex(geometry.index);
    return g;
  });
  const braco = mergeGeometries(partes);
  const material = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  const pose = matrizDoOsso(ossos).toVar();
  const ponto = pose.mul(vec4(posicao, 1)).xyz;
  const branco = ehBranco(partes[0].getAttribute('position').count);
  material.positionNode = naCopia(ponto);
  material.colorNode = luzDoBraco(
    escolherMaterial(branco, lerMaterial(atlasDoBraco.material), lerMaterial(cascaDoBraco.material)),
    { occlusion: texture(mapas.luz, uv(1)).r, probe: sonda, isProbeLit: branco.not() },
    {
      position: ponto.toVarying(),
      normal: pose.toMat3().mul(normal).normalize().toVarying().normalize(),
      shadow: varying(sombraNoBraco(colunas, ponto), 'vArmShadow'),
    },
  );
  // As duas listas curtas numa só, como as malhas: a da casca conta depois do atlas.
  const [doAtlas, daCasca] = [atlasDoBraco, cascaDoBraco].map(curtasDe);
  const vertices = partes[0].getAttribute('position').count;
  const curtas = {};
  for (const nome of ['Medio', 'Longe']) {
    if (!doAtlas[nome] || !daCasca[nome]) continue;
    curtas[nome] = new THREE.BufferAttribute(Uint16Array.from([...doAtlas[nome].array, ...Array.from(daCasca[nome].array, (i) => i + vertices)]), 1);
  }
  grupo.add(desenharNasCopias(braco, material, caixaDoBraco(braco, ossos), aVista, curtas));

  // O relógio: segundos da cena, em laço; parado (reduzir movimento) ou
  // instante fixo (banco de comparação): todos os pares juntos.
  function atualizar(segundos, renderer, { parado = false, instante = null } = {}) {
    if (renderer && !sombras.pronto()) sombras.passo(renderer, 12);
    const fixo = instante ?? (parado ? repouso : null);
    U.tempo.value = (((fixo ?? segundos) % ossos.duracao) + ossos.duracao) % ossos.duracao;
    U.atraso.value = fixo === null ? ATRASO_POR_PAR : 0;
    U.led.value = parado ? 0 : 1;
    escritor.escrever(U.tempo.value, U.atraso.value, pontosCapsulas, pares);
    escritor.escreverLimites(pontosCapsulas, limitesBracos, pares);
  }

  // Mais um pedaço do atlas (na carga, antes do primeiro quadro); false quando já está inteiro.
  const aquecer = (renderer) => sombras.passo(renderer, 300);

  atualizar(0);
  return { grupo, atualizar, aquecer };
}
