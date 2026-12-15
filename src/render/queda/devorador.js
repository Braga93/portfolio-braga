// O Devorador: quem persegue o escolhido na queda (docs/queda/Perseguidores.md).
// Um bicho só, feito dos prédios que ele arranca: uma garganta de andares que
// vem do alto, de onde ele caiu, e acaba numa boca em anel de torres. A boca
// abre atrás dele e, no fim, fecha em volta dele, com a luz dele dentro.
//
// - As peças (public/queda/devorador.glb, tools/devorador_pecas.py) são nove
//   pedaços de prédio com a textura da cidade. Cada tipo é uma malha em
//   instâncias. São rígidas: um prédio não dobra, quem dobra é a espinha.
// - A espinha é uma curva no espaço da câmera, no quadro da queda: +y é de onde
//   ele vem (a câmera rola, e o bicho rola junto), +z é para quem olha. Uma
//   unidade tem o tamanho dele (1,8 m na gravação): perto de 1 da cena.
// - As matrizes são feitas aqui, por quadro, em vetores que já existem (a
//   cidade faz o mesmo com 1.728 blocos). O roteiro (DEVORADOR, em roteiro.js)
//   diz onde está a boca, a grossura, a abertura e o quanto dele existe.
// - A luz é uma só, a dele: cada peça a recebe de onde ele está, e o resto é
//   preto. As janelas são o que ele engoliu: acendem de dentro.
// - Um forro preto por dentro das peças fecha os vãos: é ele que faz a silhueta
//   ser uma forma só, e não entulho.
// - No alfa da cena ele grava 0: o buraco na imagem (pos/erro.js) come tudo,
//   menos ele.

import * as THREE from 'three/webgpu';
import {
  attribute,
  cameraProjectionMatrix,
  Fn,
  float,
  floor,
  hash,
  mix,
  normalView,
  positionGeometry,
  positionView,
  smoothstep,
  step,
  texture,
  uniform,
  uv,
  varyingProperty,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { amortecer, Mola } from '../animacao/amortecer.js';
import { ruido1d, sorteador } from '../animacao/ruido.js';

// No teste de profundidade ele conta como se estivesse a esta fração da
// distância, como o escolhido (scenes/queda.js): os dois ficam na frente dos
// prédios da cidade, e um na frente do outro na ordem certa.
const PERTO_DOS_PREDIOS = 0.25;
// O mesmo que o escolhido faz por pixel, aqui no vértice: a posição na tela é a
// de verdade e só a profundidade é a de quem está mais perto (ela anda com 1/z,
// e a conta sai exata no meio do triângulo). Por pixel, a placa não sabia o que
// estava escondido antes de pintar, e pintava todas as camadas de prédios: em
// 0,80, 63% a mais de tempo por quadro (medido em 2026-12-15).
// (A posição de verdade vai à parte para o pixel, em "vista": com a do vértice
// trocada, o three refaz positionView a partir dela, e a luz dele sumia.)
const vista = varyingProperty('vec3', 'vVistaDoDevorador');
const maisPerto = Fn(() => {
  const v = positionView.toVar();
  vista.assign(v);
  const naTela = cameraProjectionMatrix.mul(vec4(v, 1));
  const z = cameraProjectionMatrix.mul(vec4(v.xy, v.z.mul(PERTO_DOS_PREDIOS), 1)).z.div(PERTO_DOS_PREDIOS);
  return vec4(naTela.xy, z, naTela.w);
});
// Antes da cidade: quem ele esconde nem se pinta. Opaco e sem mistura, para o
// alfa 0 chegar à cena (um material opaco comum grava sempre 1).
const OPACO = { transparent: false, blending: THREE.NoBlending, side: THREE.DoubleSide };
const ORDEM = -1;

// Quanto corpo existe, em unidades, da boca para trás.
const COMPRIMENTO = 9;
const AMOSTRAS = 48; // da espinha, uma a cada COMPRIMENTO / AMOSTRAS
const FORRO = { aneis: 30, lados: 16, raio: 0.9 };

// A grossura ao longo do corpo, em raios da boca: um pescoço logo atrás dela e
// o corpo engrossando para trás.
const PERFIL = [
  [0, 1],
  [0.9, 0.9],
  [2.4, 1.08],
  [5, 1.32],
  [9, 1.6],
];

// Em que altura da torre da pétala a da ponta está presa (a torre tem 2,7).
const PRENDE = 1.7;

// A fome: o que ele faz sozinho, no relógio (com reduzir movimento, nada disto).
// - engole: um inchaço que corre da boca para trás, com as escamas levantando e
//   as janelas acendendo por onde passa. Um a cada "intervalo" segundos, e mais
//   um a cada mordida;
// - ondula: o tronco nada atrás da boca, mais quanto mais longe dela;
// - mastiga: as torres da boca nunca param juntas (graus);
// - segue: ele vai atrás do escolhido com atraso ("tau", segundos) e, quando a
//   rolagem acelera a queda, fica para trás ("foge", em unidades) e o alcança
//   com sobra (a mola).
const FOME = {
  engole: { intervalo: 2.7, velocidade: 3.3, largura: 0.62, incha: 0.17, escamas: 17, janelas: 0.34 },
  ondula: { amplitude: 0.5, comprimento: 3.4, periodo: 2.9 },
  mastiga: { graus: 5, periodo: 0.85 },
  segue: { tau: 0.3, foge: 0.9, mola: { frequencia: 0.75, amortecimento: 0.5 } },
  baque: { frequencia: 3.2, amortecimento: 0.32 },
};
// O que voa até o lugar dele quando o corpo se monta: de que distância vem (em
// raios, para fora e para a frente) e quantas voltas dá.
const VOO = { fora: 4.6, frente: 2.4, voltas: 0.9, trecho: 3.2 };

const RAD = Math.PI / 180;
const limitar = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const misturar = (a, b, t) => a + (b - a) * t;

function reta(pontos, x) {
  if (x <= pontos[0][0]) return pontos[0][1];
  for (let i = 1; i < pontos.length; i += 1) {
    if (x <= pontos[i][0]) {
      const [x0, y0] = pontos[i - 1];
      return y0 + ((pontos[i][1] - y0) * (x - x0)) / (pontos[i][0] - x0);
    }
  }
  return pontos[pontos.length - 1][1];
}

// As camadas do corpo. Cada peça: o tipo; "q", onde a raiz dela está na espinha
// (0 na boca, crescendo para trás); "volta", o ângulo em volta dela; "raio", em
// raios do corpo; "tam", a escala; "abre", o quanto a ponta se afasta do eixo
// (graus), fixo; "boca", o quanto ela obedece à abertura da boca; "elo", de
// qual pétala ela é a ponta (-1: nenhuma); "dentro", se a fachada dela olha
// para a garganta.
function montarCorpo(semente = 7) {
  const r = sorteador(semente);
  const entre = (a, b) => a + (b - a) * r();
  const escolher = (lista) => lista[Math.floor(r() * lista.length)];
  const pecas = [];
  const por = (dados) =>
    pecas.push({ boca: 0, elo: -1, dentro: false, gira: entre(-5, 5), tomba: 0, sorte: r(), ...dados }) - 1;

  // A boca: dez pétalas, cada uma uma torre (a raiz no anel) e, presa perto da
  // ponta dela, outra. São largas e se encostam: torre fina lê como dedo. A de
  // trás, entre elas, fecha os vãos.
  // Falta a torre virada para quem olha: com a boca fechada, é a fresta por onde
  // se vê a luz dele até ela apagar.
  const PETALAS = 12;
  const FRESTA = 3; // a 90 graus, o lado da câmera
  for (let i = 0; i < PETALAS; i += 1) {
    if (i === FRESTA) continue;
    const volta = ((i + entre(-0.08, 0.08)) / PETALAS) * 360;
    const raiz = por({ tipo: 'Torre', q: 0.02, volta, raio: 1, tam: entre(0.6, 0.66), abre: 0, boca: 1 });
    por({ tipo: ['Torre', 'Dente', 'Parede', 'Torre'][i % 4], q: 0, volta: volta + entre(-3, 3), raio: 1, tam: entre(0.52, 0.6), abre: 0, boca: 2, elo: raiz });
  }
  for (let i = 0; i < PETALAS; i += 1) {
    if (i === FRESTA || i === FRESTA - 1) continue;
    por({ tipo: escolher(['Torre', 'Agulha', 'Parede']), q: 0.34, volta: ((i + 0.5) / PETALAS) * 360, raio: 1.05, tam: entre(0.6, 0.7), abre: 6, boca: 0.7 });
  }
  // Os dentes de dentro: menores, apontados para o meio.
  for (let i = 0; i < 18; i += 1) {
    por({ tipo: 'Dente', q: entre(0.12, 0.26), volta: ((i + entre(-0.15, 0.15)) / 18) * 360, raio: 0.88, tam: entre(0.2, 0.29), abre: -30, boca: 0.5, dentro: true });
  }
  // O corpo, em anéis: escamas de prédio, com as pontas para a boca.
  const ESPACO = 0.52;
  for (let k = 0; k < 17; k += 1) {
    const q = 0.62 + k * ESPACO;
    const n = 10 + (k > 8 ? 1 : 0);
    for (let i = 0; i < n; i += 1) {
      por({
        tipo: escolher(['Torre', 'Torre', 'Canto', 'Bloco', 'Lajes', 'Agulha', 'Parede', 'Torre']),
        q: q + entre(-0.14, 0.14),
        volta: ((i + (k % 2) * 0.5 + entre(-0.14, 0.14)) / n) * 360,
        raio: entre(0.96, 1.06),
        tam: entre(0.5, 0.74) * reta(PERFIL, q),
        abre: entre(5, 15),
      });
    }
  }
  // As que escapam da linha: quebram o contorno.
  for (let i = 0; i < 18; i += 1) {
    const q = entre(0.9, 8);
    por({ tipo: escolher(['Agulha', 'Torre', 'Lajes']), q, volta: entre(0, 360), raio: 1, tam: entre(0.45, 0.72), abre: entre(22, 46), tomba: entre(-14, 14) });
  }
  // O miúdo, encaixado entre as grandes.
  for (let i = 0; i < 64; i += 1) {
    por({ tipo: escolher(['Caco', 'Bloco', 'Caco']), q: entre(0.3, 8.6), volta: entre(0, 360), raio: entre(1.04, 1.16), tam: entre(0.14, 0.27), abre: entre(-40, 60), tomba: entre(-60, 60) });
  }
  // A garganta: anéis inteiros de andares virados para dentro, um dentro do
  // outro, sem nada fora do lugar. É o que dá o "não tem fundo".
  const VAOS = 9;
  for (let k = 0; k < 8; k += 1) {
    const q = 0.95 + k * 0.78;
    const tam = (0.84 * 2 * Math.PI * reta(PERFIL, q)) / VAOS;
    for (let i = 0; i < VAOS; i += 1) {
      por({ tipo: 'Andar', q, volta: ((i + (k % 2) * 0.5) / VAOS) * 360, raio: 0.86, tam, abre: -3, gira: 0, dentro: true });
    }
  }
  // O que ele suga: pedaços que vêm de fora, passam por cima da borda e descem
  // pela garganta, sem parar (no relógio). Rente à boca, nunca perto dele.
  for (let i = 0; i < 30; i += 1) {
    por({
      tipo: escolher(['Caco', 'Bloco', 'Parede', 'Lajes', 'Torre']),
      q: 0,
      volta: entre(0, 360),
      raio: 1,
      tam: entre(0.1, 0.27),
      abre: 0,
      suga: entre(2.1, 3.4),
    });
  }
  return pecas;
}

const LIMIAR_JANELA = [0.3, 0.75];

export function criarDevorador(modelo, cidade) {
  const malhaDaCidade = cidade?.scene?.getObjectByProperty('isMesh', true);
  if (!modelo?.scene || !malhaDaCidade) return null;
  const formas = {};
  modelo.scene.traverse((o) => {
    if (o.isMesh) formas[o.name] = o.geometry;
  });
  const pecas = montarCorpo().filter(({ tipo }) => formas[tipo]);

  const u = {
    ele: uniform(new THREE.Vector3(0, 0, -6)), // onde a luz está, na vista da câmera
    cor: uniform(new THREE.Color()),
    forca: uniform(0),
    raioInverso2: uniform(1),
    ambiente: uniform(0.012),
    janelas: uniform(0.05),
    sombraDeFora: uniform(0.9),
    sombraDeDentro: uniform(0.4),
    vaza: uniform(0), // a luz dele saindo pelas janelas (a boca fechada)
    corJanela: uniform(new THREE.Color(0.42, 1, 0.55)),
    engole: uniform(new THREE.Vector4(-9, 0, -9, 0)), // as duas últimas engolidas: onde e a força
  };

  // O material das peças: a fachada da cidade, com a luz dele e as janelas. A
  // luz é dura (Lambert): a face que não olha para ele é preta.
  const original = malhaDaCidade.material;
  const material = new THREE.MeshBasicNodeMaterial(OPACO);
  material.fog = false;
  material.vertexNode = maisPerto();
  const dados = attribute('dados', 'vec4'); // q, sorte, dentro, quanto existe
  const luzEm = (dureza) => {
    const ate = u.ele.sub(vista);
    const d2 = ate.dot(ate).max(1e-4);
    const frente = normalView.dot(ate).mul(d2.inverseSqrt());
    const lambert = frente.add(dureza).div(1 + dureza).max(0);
    return u.forca.mul(lambert).div(d2.mul(u.raioInverso2).add(1));
  };
  material.colorNode = (() => {
    const pintura = original.map ? texture(original.map, uv()).rgb : vec3(0.5);
    // O corpo faz sombra nele mesmo: a boca tapa a luz para o que está atrás
    // dela, e para dentro da garganta a luz some mais devagar. A raiz de cada
    // peça, enfiada debaixo das outras, é escura.
    const tapado = mix(dados.x.mul(u.sombraDeFora), dados.x.mul(u.sombraDeDentro), dados.z).negate().exp();
    const raizEscura = smoothstep(0.1, 1.1, positionGeometry.y).mul(0.75).add(0.25);
    // Um resto de ambiente, de cima e de frente, só para a forma não virar mancha.
    const faceta = normalView.dot(vec3(-0.42, 0.74, 0.52)).max(0).mul(0.85).add(0.15);
    const claro = luzEm(0.08).mul(tapado).mul(raizEscura).add(u.ambiente.mul(faceta).mul(raizEscura));
    const cor = pintura.mul(pintura.add(0.25)).mul(u.cor).mul(claro);
    // As janelas (as mesmas da textura da cidade, cidade.js).
    const k = uv();
    const regiao = step(0.682, k.x).mul(step(k.x, 0.938)).mul(step(k.y, 0.668));
    const px = k.mul(1024).sub(vec2(698, 2.5));
    const numero = floor(px.x.div(52)).add(floor(px.y.div(56.8)).mul(17)).add(floor(dados.y.mul(977)).mul(131));
    const vidro = original.metalnessMap ? smoothstep(LIMIAR_JANELA[0], LIMIAR_JANELA[1], texture(original.metalnessMap, k).b) : float(1);
    const acesa = step(0.62, hash(numero)).mul(mix(float(0.3), float(1), hash(numero.add(31))));
    // A onda de engolir passa acendendo as janelas.
    const ondaEm = (onde, forca) => {
      const longe = dados.x.sub(onde).div(FOME.engole.largura);
      return longe.mul(longe).negate().exp().mul(forca);
    };
    const onda = ondaEm(u.engole.x, u.engole.y).add(ondaEm(u.engole.z, u.engole.w));
    // Com a boca fechada, a luz dele sai pelas janelas de quem está perto.
    const ate = u.ele.sub(vista);
    const perto = float(1).div(ate.dot(ate).mul(0.8).add(1));
    const vaza = u.cor.mul(u.vaza.mul(perto.mul(perto)).mul(mix(float(0.25), float(1), hash(numero.add(77))))).mul(regiao.mul(vidro));
    const janela = u.corJanela.mul(regiao.mul(vidro).mul(acesa)).mul(u.janelas.add(onda)).add(vaza);
    return vec4(cor.add(janela), 0);
  })();
  material.opacityNode = float(0);

  const grupo = new THREE.Group();
  grupo.matrixAutoUpdate = false;
  const malhas = [];
  Object.entries(formas).forEach(([tipo, geometria]) => {
    const lista = [];
    pecas.forEach((peca, i) => {
      if (peca.tipo !== tipo) return;
      peca.malha = malhas.length;
      peca.lugar = lista.length;
      lista.push(i);
    });
    if (lista.length === 0) return;
    const g = geometria.clone();
    const atributo = new THREE.InstancedBufferAttribute(new Float32Array(lista.length * 4), 4);
    lista.forEach((i, n) => atributo.setXYZW(n, pecas[i].q, pecas[i].sorte, pecas[i].dentro ? 1 : 0, 1));
    g.setAttribute('dados', atributo);
    const malha = new THREE.InstancedMesh(g, material, lista.length);
    malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    malha.frustumCulled = false; // as instâncias andam: a caixa da malha não diz onde elas estão
    malha.renderOrder = ORDEM;
    grupo.add(malha);
    malhas.push(malha);
  });

  // O forro: um tubo preto por dentro das peças.
  const { aneis, lados } = FORRO;
  const posicoesForro = new THREE.BufferAttribute(new Float32Array((aneis + 1) * lados * 3), 3);
  const indices = [];
  for (let a = 0; a < aneis; a += 1) {
    for (let l = 0; l < lados; l += 1) {
      const i = a * lados + l;
      const j = a * lados + ((l + 1) % lados);
      indices.push(i, j, i + lados, j, j + lados, i + lados);
    }
  }
  const geometriaForro = new THREE.BufferGeometry();
  geometriaForro.setAttribute('position', posicoesForro);
  geometriaForro.setIndex(indices);
  const materialForro = new THREE.MeshBasicNodeMaterial(OPACO);
  materialForro.fog = false;
  materialForro.vertexNode = maisPerto();
  materialForro.colorNode = vec4(0, 0, 0, 0);
  materialForro.opacityNode = float(0);
  const forro = new THREE.Mesh(geometriaForro, materialForro);
  forro.frustumCulled = false;
  forro.renderOrder = ORDEM;
  grupo.add(forro);

  // A espinha, em amostras igualmente espaçadas: o ponto e os três eixos (f,
  // para a boca; n e b, em volta).
  const N = AMOSTRAS + 1;
  const esp = { p: new Float32Array(N * 3), f: new Float32Array(N * 3), n: new Float32Array(N * 3), b: new Float32Array(N * 3), r: new Float32Array(N) };
  const boca = new THREE.Vector3();
  const frente = new THREE.Vector3();
  const c1 = new THREE.Vector3();
  const c2 = new THREE.Vector3();
  const rabo = new THREE.Vector3();
  const ponto = new THREE.Vector3();
  const antes = new THREE.Vector3();
  const eixoF = new THREE.Vector3();
  const eixoN = new THREE.Vector3();
  const eixoB = new THREE.Vector3();
  const bezier = (t, saida) => {
    const s = 1 - t;
    return saida
      .copy(boca)
      .multiplyScalar(s * s * s)
      .addScaledVector(c1, 3 * s * s * t)
      .addScaledVector(c2, 3 * s * t * t)
      .addScaledVector(rabo, t * t * t);
  };

  // A vida dele: o relógio, o quanto se mexe (0 com reduzir movimento), as duas
  // últimas engolidas (quando cada uma começou), onde ele está em relação ao
  // escolhido e o baque da mordida.
  const vida = {
    t: 0,
    move: 0,
    engolidas: [-99, -99],
    proxima: 0,
    onde: new THREE.Vector3(),
    novo: true,
    mordida: false,
    atraso: new Mola(FOME.segue.mola),
    baque: new Mola(FOME.baque),
  };
  function engolir() {
    vida.engolidas[1] = vida.engolidas[0];
    vida.engolidas[0] = vida.t;
    vida.proxima = vida.t + FOME.engole.intervalo;
  }
  // Onde a engolida k está e a força dela, que se gasta para trás.
  const ondeVai = (k) => (vida.t - vida.engolidas[k]) * FOME.engole.velocidade - 0.6;
  const forcaDaEngolida = (k) => {
    const x = ondeVai(k);
    return x > COMPRIMENTO + 1 ? 0 : vida.move * limitar((x + 0.6) / 1.5) * (1 - 0.55 * limitar(x / COMPRIMENTO));
  };
  // O quanto o corpo está inchado em q (0 a 1).
  function incha(q) {
    let soma = 0;
    for (let k = 0; k < 2; k += 1) {
      const d = (q - ondeVai(k)) / FOME.engole.largura;
      if (d > -3 && d < 3) soma += forcaDaEngolida(k) * Math.exp(-d * d);
    }
    return soma;
  }

  // Um quadro da vida. "e": segundos e dt (o relógio), reduzir, vento (a
  // velocidade da queda, 0 a 1), mordeu (a boca está fechada numa mordida) e
  // prende (0 a 1: já fechou em volta dele, e não pode mais ficar para trás).
  function viver(e) {
    const { dt } = e;
    vida.t = e.segundos;
    vida.move = e.reduzir ? 0 : 1;
    if (e.reduzir || vida.novo) {
      vida.onde.copy(e.ele);
      vida.atraso.fixar(0);
      vida.baque.fixar(0);
      vida.mordida = e.mordeu;
      vida.novo = false;
      return;
    }
    const tau = FOME.segue.tau * (1 - e.prende) + 1e-3;
    vida.onde.x = amortecer(vida.onde.x, e.ele.x, tau, dt);
    vida.onde.y = amortecer(vida.onde.y, e.ele.y, tau, dt);
    vida.onde.z = e.ele.z;
    vida.atraso.passo(FOME.segue.foge * e.vento * (1 - e.prende), dt);
    // O baque: a boca bate e o corpo inteiro sente.
    if (e.mordeu && !vida.mordida) {
      vida.baque.velocidade += 14;
      engolir();
    }
    vida.mordida = e.mordeu;
    vida.baque.passo(0, dt);
    // (O relógio de fora pode voltar, numa captura com instante fixo.)
    if (vida.t >= vida.proxima || vida.t < vida.engolidas[0]) engolir();
  }

  function montarEspinha(e) {
    const a = e.olhar * RAD;
    const l = e.mira * RAD;
    boca.set(e.lado, e.atras + vida.atraso.valor, e.fundo - 0.5 * vida.atraso.valor);
    frente.set(Math.sin(l) * Math.cos(a), -Math.cos(l) * Math.cos(a), Math.sin(a));
    c1.copy(boca).addScaledVector(frente, -e.pescoco);
    rabo.set(e.raboX, e.raboY, e.raboZ);
    c2.set(e.curvaX, e.curvaY, e.curvaZ);
    // Anda pela curva em passos curtos e guarda um ponto a cada espaço igual.
    const espaco = (COMPRIMENTO * e.raio) / AMOSTRAS;
    bezier(0, antes);
    antes.toArray(esp.p, 0);
    let andou = 0;
    let n = 1;
    const PASSOS = 160;
    for (let i = 1; i <= PASSOS && n < N; i += 1) {
      bezier(i / PASSOS, ponto);
      const trecho = ponto.distanceTo(antes);
      while (n < N && andou + trecho >= espaco * n) {
        const t = (espaco * n - andou) / trecho;
        for (let k = 0; k < 3; k += 1) esp.p[n * 3 + k] = misturar(antes.getComponent(k), ponto.getComponent(k), t);
        n += 1;
      }
      andou += trecho;
      antes.copy(ponto);
    }
    // A curva acabou antes do corpo: segue em reta.
    for (; n < N; n += 1) for (let k = 0; k < 3; k += 1) esp.p[n * 3 + k] = 2 * esp.p[(n - 1) * 3 + k] - esp.p[(n - 2) * 3 + k];
    // O tronco nada: ondas que correm da boca para trás, dos dois lados da espinha.
    if (vida.move > 0) {
      const { amplitude, comprimento, periodo } = FOME.ondula;
      for (let i = 1; i < N; i += 1) {
        const q = (i / AMOSTRAS) * COMPRIMENTO;
        const a = amplitude * vida.move * limitar((q - 0.6) / 4) * e.raio;
        esp.p[i * 3] += a * ruido1d(q / comprimento - vida.t / periodo, 61);
        esp.p[i * 3 + 2] += a * 0.8 * ruido1d(q / comprimento - vida.t / periodo, 67);
      }
    }
    // Os eixos, levados de um ponto ao outro sem torcer.
    eixoN.set(1, 0, 0);
    for (let i = 0; i < N; i += 1) {
      const i0 = Math.max(i - 1, 0) * 3;
      const i1 = Math.min(i + 1, N - 1) * 3;
      eixoF.set(esp.p[i0] - esp.p[i1], esp.p[i0 + 1] - esp.p[i1 + 1], esp.p[i0 + 2] - esp.p[i1 + 2]).normalize();
      eixoN.addScaledVector(eixoF, -eixoN.dot(eixoF)).normalize();
      eixoB.crossVectors(eixoF, eixoN);
      eixoF.toArray(esp.f, i * 3);
      eixoN.toArray(esp.n, i * 3);
      eixoB.toArray(esp.b, i * 3);
      const q = (i / AMOSTRAS) * COMPRIMENTO;
      esp.r[i] = reta(PERFIL, q) * (1 + FOME.engole.incha * incha(q));
    }
  }

  // Uma amostra da espinha em q, em "am".
  const am = { p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3(), b: new THREE.Vector3(), r: 1 };
  function amostrar(q) {
    const x = limitar(q / COMPRIMENTO) * AMOSTRAS;
    const i = Math.min(Math.floor(x), AMOSTRAS - 1);
    const t = x - i;
    const a = i * 3;
    const b = a + 3;
    for (let k = 0; k < 3; k += 1) {
      am.p.setComponent(k, misturar(esp.p[a + k], esp.p[b + k], t));
      am.f.setComponent(k, misturar(esp.f[a + k], esp.f[b + k], t));
      am.n.setComponent(k, misturar(esp.n[a + k], esp.n[b + k], t));
      am.b.setComponent(k, misturar(esp.b[a + k], esp.b[b + k], t));
    }
    am.r = misturar(esp.r[i], esp.r[i + 1], t);
  }

  const radial = new THREE.Vector3();
  const eixoX = new THREE.Vector3();
  const eixoY = new THREE.Vector3();
  const eixoZ = new THREE.Vector3();
  const raiz = new THREE.Vector3();
  const matriz = new THREE.Matrix4();
  const giro = new THREE.Matrix4();
  const pontas = new Float32Array(pecas.length * 3); // onde prender a peça da ponta de cada pétala

  // Uma peça sugada: vem de longe, em volta da boca, passa por cima da borda e
  // desce pela garganta, encolhendo. "forca" 0: não aparece.
  function sugar(peca, R, forca) {
    const s = (((vida.t / peca.suga + peca.sorte * 7) % 1) + 1) % 1;
    // Acelera na direção da boca.
    const u1 = s * s * (0.6 + 0.4 * s);
    const longe = u1 < 0.6 ? misturar(3, 1.22, u1 / 0.6) : misturar(1.22, 0.25, (u1 - 0.6) / 0.4);
    const adiante = u1 < 0.6 ? misturar(0.4, 1.15, Math.sin((u1 / 0.6) * Math.PI * 0.5)) : misturar(1.15, -3.2, ((u1 - 0.6) / 0.4) ** 1.4);
    const volta = (peca.volta + 70 * u1) * RAD;
    amostrar(Math.max(-adiante, 0));
    radial.copy(am.n).multiplyScalar(Math.cos(volta)).addScaledVector(am.b, Math.sin(volta)).normalize();
    raiz.copy(am.p).addScaledVector(radial, longe * R).addScaledVector(am.f, Math.max(adiante, 0) * R);
    const t = peca.tam * R * forca * limitar(s * 6) * limitar((1 - u1) * 5);
    const a = vida.t * (1.4 + peca.sorte * 2) + peca.sorte * 40;
    eixoY.copy(radial).multiplyScalar(Math.cos(a)).addScaledVector(am.f, Math.sin(a)).normalize();
    eixoX.crossVectors(radial, am.f).normalize();
    eixoZ.crossVectors(eixoX, eixoY);
    matriz.makeBasis(eixoX.multiplyScalar(t), eixoY.multiplyScalar(t), eixoZ.multiplyScalar(t)).setPosition(raiz);
    malhas[peca.malha].setMatrixAt(peca.lugar, matriz);
  }

  // Um quadro. "e": o estado do roteiro (devoradorEm, em roteiro.js), mais:
  // ele (onde está o escolhido, na vista da câmera), giro (a câmera rolada, em
  // radianos), camera, cor e forca da luz dele, e o que "viver" pede.
  function atualizar(e) {
    grupo.visible = e.existe > 0;
    if (!grupo.visible) {
      vida.novo = true;
      return;
    }
    viver(e);
    montarEspinha(e);
    const R = e.raio * (1 + 0.05 * vida.baque.valor);
    for (let i = 0; i < pecas.length; i += 1) {
      const peca = pecas[i];
      if (peca.suga) {
        sugar(peca, R, e.suga * vida.move);
        continue;
      }
      amostrar(peca.q);
      const volta = peca.volta * RAD;
      radial.copy(am.n).multiplyScalar(Math.cos(volta)).addScaledVector(am.b, Math.sin(volta)).normalize();
      // O quanto a ponta se afasta do eixo: o fixo dela e a boca.
      let abre = peca.abre;
      if (peca.boca === 2) abre += e.ponta;
      else if (peca.boca > 0) abre += e.petala * peca.boca;
      if (vida.move > 0) {
        // As torres da boca mastigam, cada uma no seu tempo, e abrem com o
        // baque; as escamas levantam quando a engolida passa.
        if (peca.boca > 0) {
          abre += FOME.mastiga.graus * ruido1d(vida.t / FOME.mastiga.periodo + peca.sorte * 50, 71) * (1 - 0.6 * e.fecha) + 9 * vida.baque.valor;
        } else if (!peca.dentro) abre += FOME.engole.escamas * incha(peca.q);
      }
      const c = Math.cos(abre * RAD);
      const s = Math.sin(abre * RAD);
      eixoY.copy(am.f).multiplyScalar(c).addScaledVector(radial, s).normalize();
      eixoZ.copy(radial).multiplyScalar(c).addScaledVector(am.f, -s).normalize();
      if (peca.dentro) eixoZ.negate();
      eixoX.crossVectors(eixoY, eixoZ).normalize();
      if (peca.elo >= 0) raiz.fromArray(pontas, peca.elo * 3);
      else raiz.copy(am.p).addScaledVector(radial, peca.raio * am.r * R);
      // O corpo se monta da cauda para a boca: cada peça é arrancada da cidade
      // e voa até o lugar dela, rodando, e chega devagar.
      const voo = limitar((e.existe * (COMPRIMENTO + VOO.trecho + 1) - (COMPRIMENTO - peca.q) - peca.sorte) / VOO.trecho);
      const falta = (1 - voo) ** 3;
      const t = peca.tam * R * limitar(voo * 5);
      if (falta > 0 && peca.elo < 0) {
        raiz.addScaledVector(radial, falta * VOO.fora * R * (0.6 + 0.8 * peca.sorte)).addScaledVector(am.f, falta * VOO.frente * R * (peca.sorte - 0.3));
      }
      const alto = peca.boca === 2 ? t * e.alonga : t;
      matriz.makeBasis(eixoX.multiplyScalar(t), eixoY, eixoZ.multiplyScalar(t));
      if (peca.boca === 1) pontas.set([raiz.x + eixoY.x * t * PRENDE, raiz.y + eixoY.y * t * PRENDE, raiz.z + eixoY.z * t * PRENDE], i * 3);
      matriz.elements[4] *= alto;
      matriz.elements[5] *= alto;
      matriz.elements[6] *= alto;
      matriz.setPosition(raiz);
      if (falta > 0) matriz.multiply(giro.makeRotationZ(falta * VOO.voltas * 2 * Math.PI * (peca.sorte - 0.5) * 2));
      if (peca.gira !== 0) matriz.multiply(giro.makeRotationY(peca.gira * RAD));
      if (peca.tomba !== 0) matriz.multiply(giro.makeRotationZ(peca.tomba * RAD));
      malhas[peca.malha].setMatrixAt(peca.lugar, matriz);
    }
    malhas.forEach((malha) => {
      malha.instanceMatrix.needsUpdate = true;
    });
    // O forro.
    for (let a = 0; a <= aneis; a += 1) {
      const q = 0.08 + (a / aneis) * (COMPRIMENTO - 0.1);
      amostrar(q);
      // O forro só aparece quando as peças dali já chegaram.
      const existe = limitar((e.existe * (COMPRIMENTO + VOO.trecho + 1) - (COMPRIMENTO - q) - 0.6 * VOO.trecho - 0.5) / (0.4 * VOO.trecho));
      const raio = am.r * R * FORRO.raio * existe;
      for (let l = 0; l < lados; l += 1) {
        const g = (l / lados) * 2 * Math.PI;
        radial.copy(am.n).multiplyScalar(Math.cos(g)).addScaledVector(am.b, Math.sin(g));
        posicoesForro.setXYZ(a * lados + l, am.p.x + radial.x * raio, am.p.y + radial.y * raio, am.p.z + radial.z * raio);
      }
    }
    posicoesForro.needsUpdate = true;

    // No lugar: em volta dele, no espaço da câmera, rolado com ela.
    grupo.matrix.makeRotationZ(e.giro).setPosition(vida.onde);
    grupo.matrix.premultiply(e.camera.matrixWorld);
    grupo.matrixWorldNeedsUpdate = true;
    u.ele.value.copy(e.ele);
    u.cor.value.copy(e.cor);
    u.forca.value = e.forca;
    u.raioInverso2.value = 1 / (e.alcance * e.alcance);
    u.janelas.value = e.janelas;
    u.ambiente.value = e.ambiente;
    u.vaza.value = e.vaza;
    u.sombraDeFora.value = e.sombraDeFora;
    u.sombraDeDentro.value = e.sombraDeDentro;
    const { janelas } = FOME.engole;
    u.engole.value.set(ondeVai(0), forcaDaEngolida(0) * janelas * e.sobra, ondeVai(1), forcaDaEngolida(1) * janelas * e.sobra);
  }

  return { grupo, atualizar, u, quantas: pecas.length };
}
