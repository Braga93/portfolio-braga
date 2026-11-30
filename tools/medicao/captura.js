// Banco de captura dos braços (B6, plano novo, fase 4). Encaixa o braço do
// site (public/corredor/braco.glb, o mesmo modelo do original) sobre os quadros
// de material/materiais_novos/videos bracos.mp4, com a câmera casada da fase 3
// (material/medicao/b6p3-camera-*.json) e a lente de TV na conta.
//
// Como:
// - O quadro vira um mapa de "branco" (claro e sem cor): o corpo e as juntas
//   dos braços. O texto da página e a barra de cima ficam fora da conta.
// - O nosso corredor vira uma máscara, passada pela lente: corpo e juntas em
//   branco, o resto do braço (ferramenta, cabos) em preto, e a esteira marcada
//   para ficar fora da conta (os trilhos e os chips também são claros).
// - O erro é a diferença entre os dois na área que conta. Os braços de perto
//   (POR_LADO em cada lado) têm o ombro, o cotovelo e o punho 1 ajustados por
//   busca em padrão, partindo do quadro anterior. Os mais longe repetem o último
//   braço ajustado do lado, atrasados ATRASO segundos por braço (a onda vai de
//   perto para longe; ~0,06 s medidos em sessao_bracos.mp4). Eles só servem
//   para tapar o fundo do jeito certo; a medida é a dos braços de perto.
//
// Uso (no console, ou pelo navegador embutido):
//   await captura.iniciar('alta')            // câmera da parada alta
//   await captura.casarRepouso(13.0)         // z da câmera e a pose de descanso
//   await captura.sobrepor(13.0, 'x.jpg')    // quadro com o contorno dos nossos
//   await captura.seguir(13.0, 17.5, 1 / 30, 'saida.json')

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { criarFileira } from '/src/render/corredor/braco.js';

// A lente de TV (src/render/pos/lente.js) e a margem com que a cena é desenhada.
const LENTE_A = 0.1411;
const LENTE_B = 0.4901;
const MARGEM_X = 1 + LENTE_A;
const MARGEM_Y = 1 + LENTE_B;

// O corredor, como em src/render/scenes/corredor.js: o topo das guias, as
// bordas de fora delas, os braços (o pé a x = ±BRACO_X, no topo do trilho, um a
// cada ESPACO a partir de Z0) e o lado espelhado.
const TRILHO_LADO_TOPO = 0.21;
const GUIA_FORA = 0.62;
const BRACO_X = 5.11;
const BRACO_Y = 0.676 - 0.12;
const ESPACO = 1.667;
const Z0 = 12;
const BRACOS_ATE = -62;
const LADO_ESPELHADO = 1;

// Resolução da comparação (a tela de 1920×1080 reduzida) e o campo de visão.
const LARGURA = 480;
const ALTURA = 270;
const FOV = 50;

// O mapa de branco: claro (luminância de LUZ[0] a LUZ[1]) e sem cor (saturação
// até COR[0], some até COR[1]).
const LUZ = [40, 100];
const COR = [0.18, 0.4];

// Quantos braços de perto são medidos em cada lado, o atraso da onda entre
// vizinhos e as juntas ajustadas (ombro, cotovelo, punho 1).
const POR_LADO = 3;
const ATRASO = 0.06;
const JUNTAS = [1, 2, 3];

// As paradas da gravação (fase 3): altura acima do topo das guias, inclinação,
// e o balanço (giro = média + duas ondas de 6 s e 4 s; o lado anda ao contrário
// do giro, `lado` por radiano). Áreas fora da conta: [x0, y0, x1, y1] (0 a 1).
const PARADAS = {
  alta: {
    camera: 'b6p3-camera-alta.json',
    altura: 5.2407,
    inclinacao: 0.4411,
    lado: -0.0888,
    giro: -0.0082,
    porGiro: -1.8,
    fora: [
      [0, 0, 1, 0.055],
      [0, 0.93, 0.36, 1],
    ],
  },
  ferramentas: {
    camera: 'b6p3-camera-ferramentas.json',
    altura: 3.8214,
    inclinacao: 0.4495,
    lado: -0.0208,
    giro: -0.0024,
    porGiro: -1.0,
    fora: [
      [0, 0, 1, 0.055],
      [0, 0.4, 0.36, 0.72],
    ],
  },
};
const ONDAS = [
  [6, 0.0056, -2.44],
  [4, 0.0038, 3.06],
];

const video = document.getElementById('video');
const tela = document.getElementById('tela');
tela.width = LARGURA;
tela.height = ALTURA;
const contexto = tela.getContext('2d', { willReadFrequently: true });

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1);
renderer.setSize(LARGURA, ALTURA, false);
const LARG_RENDER = Math.round(LARGURA * MARGEM_X);
const ALT_RENDER = Math.round(ALTURA * MARGEM_Y);
const alvo = new THREE.WebGLRenderTarget(LARG_RENDER, ALT_RENDER, { depthBuffer: true });
const pixels = new Uint8Array(LARG_RENDER * ALT_RENDER * 4);

const cena = new THREE.Scene();
cena.background = new THREE.Color(0, 0, 0);
const camera = new THREE.PerspectiveCamera(FOV, LARGURA / ALTURA, 0.1, 400);
camera.setViewOffset(1, 1, -(MARGEM_X - 1) / 2, -(MARGEM_Y - 1) / 2, MARGEM_X, MARGEM_Y);
// setViewOffset põe o aspecto em 1 (fullWidth / fullHeight); o site o refaz
// ao redimensionar (gerenciador.js).
camera.aspect = LARGURA / ALTURA;
camera.updateProjectionMatrix();

// Para cada pixel da tela, o pixel do render que a lente mostra ali.
const daLente = new Int32Array(LARGURA * ALTURA);
for (let j = 0; j < ALTURA; j += 1) {
  for (let i = 0; i < LARGURA; i += 1) {
    const sx = ((i + 0.5) / LARGURA) * 2 - 1;
    const sy = 1 - ((j + 0.5) / ALTURA) * 2;
    const cx = sx * (1 + LENTE_A * sy * sy);
    const cy = sy * (1 + LENTE_B * sx * sx);
    const u = Math.min(Math.max(Math.floor(((cx / MARGEM_X + 1) / 2) * LARG_RENDER), 0), LARG_RENDER - 1);
    const v = Math.min(Math.max(Math.floor(((cy / MARGEM_Y + 1) / 2) * ALT_RENDER), 0), ALT_RENDER - 1);
    daLente[j * LARGURA + i] = (v * LARG_RENDER + u) * 4;
  }
}

const estado = {
  parada: null,
  cameraZ: 5,
  lugares: [],
  fileira: null,
  poses: [],
  historico: { [-1]: [], [1]: [] },
  branco: new Float32Array(LARGURA * ALTURA),
  peso: new Float32Array(LARGURA * ALTURA),
  mascara: new Uint8Array(LARGURA * ALTURA),
  ignorar: new Uint8Array(LARGURA * ALTURA),
  descanso: [],
  // O raio do borrão do erro (0: sem) e as juntas ajustadas.
  raio: 0,
  brancoRaio: null,
  juntas: [...JUNTAS],
  // A faixa de luz do mapa de branco e o raio da abertura (0: sem).
  luz: [...LUZ],
  abrir: 0,
  pesoFalso: 1,
  // Quantos braços medidos em cada lado (a partir do mais perto).
  porLado: POR_LADO,
};

const salvar = async (nome, corpo) => (await fetch(`/salvar?nome=${encodeURIComponent(nome)}`, { method: 'POST', body: corpo })).status;

// --- o corredor de máscara ----------------------------------------------------------

async function montar() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const modelo = await loader.loadAsync('/public/corredor/braco.glb');
  const branco = new THREE.MeshBasicMaterial({ color: 0xff0000 });
  const preto = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const materiais = { corpo: branco, junta: branco, etiqueta: branco, preto, placa: preto, ripa: preto, pino: preto, laranja: preto, cabos: [preto, preto, preto, preto] };
  for (const lado of [-1, 1]) {
    for (let z = Z0; z > BRACOS_ATE; z -= ESPACO) {
      estado.lugares.push({ x: lado * BRACO_X, y: BRACO_Y, z, angulo: lado > 0 ? Math.PI : 0, espelho: lado === LADO_ESPELHADO, lado });
    }
  }
  estado.fileira = criarFileira(modelo, materiais, estado.lugares);
  estado.descanso = [...estado.fileira.descanso];
  estado.poses = estado.lugares.map(() => [...estado.descanso]);
  cena.add(estado.fileira.grupo);
  // A esteira (entre as bordas de fora das guias), em verde: fica fora da conta.
  const esteira = new THREE.Mesh(new THREE.PlaneGeometry(GUIA_FORA * 2, 90), new THREE.MeshBasicMaterial({ color: 0x00ff00 }));
  esteira.rotation.x = -Math.PI / 2;
  esteira.position.set(0, TRILHO_LADO_TOPO, -30);
  cena.add(esteira);
}

// Os braços de perto de cada lado, os primeiros à frente da câmera.
function deperto(lado) {
  return estado.lugares
    .map((lugar, i) => ({ lugar, i }))
    .filter(({ lugar }) => lugar.lado === lado && lugar.z < estado.cameraZ - 2.5)
    .sort((a, b) => b.lugar.z - a.lugar.z)
    .map(({ i }) => i);
}

// A câmera da parada no instante t (o balanço pelo relógio da página).
function posicionarCamera(t) {
  const p = estado.parada;
  const onda = ONDAS.reduce((soma, [periodo, amplitude, fase]) => soma + amplitude * Math.sin((2 * Math.PI * t) / periodo + fase), 0);
  const giro = p.giro + onda;
  const lado = p.lado + p.porGiro * onda;
  camera.position.set(lado, p.altura + TRILHO_LADO_TOPO, estado.cameraZ);
  camera.rotation.set(-p.inclinacao, giro, 0, 'YXZ');
  camera.updateMatrixWorld(true);
}

// Desenha a máscara com as poses atuais e passa pela lente.
function desenharMascara() {
  estado.fileira.atualizar((i) => estado.poses[i]);
  renderer.setRenderTarget(alvo);
  renderer.render(cena, camera);
  renderer.readRenderTargetPixels(alvo, 0, 0, LARG_RENDER, ALT_RENDER, pixels);
  renderer.setRenderTarget(null);
  const { mascara, ignorar } = estado;
  for (let s = 0; s < mascara.length; s += 1) {
    const k = daLente[s];
    mascara[s] = pixels[k] > 127 ? 1 : 0;
    ignorar[s] = pixels[k + 1] > 127 ? 1 : 0;
  }
}

// Borra um mapa com uma caixa de raio r (separável), em `saida`.
const linhaBorrada = new Float32Array(LARGURA * ALTURA);
function borrar(entrada, saida, r) {
  const n = 2 * r + 1;
  for (let j = 0; j < ALTURA; j += 1) {
    const base = j * LARGURA;
    let soma = 0;
    for (let i = -r; i <= r; i += 1) soma += entrada[base + Math.min(Math.max(i, 0), LARGURA - 1)];
    for (let i = 0; i < LARGURA; i += 1) {
      linhaBorrada[base + i] = soma / n;
      soma += entrada[base + Math.min(i + r + 1, LARGURA - 1)] - entrada[base + Math.max(i - r, 0)];
    }
  }
  for (let i = 0; i < LARGURA; i += 1) {
    let soma = 0;
    for (let j = -r; j <= r; j += 1) soma += linhaBorrada[Math.min(Math.max(j, 0), ALTURA - 1) * LARGURA + i];
    for (let j = 0; j < ALTURA; j += 1) {
      saida[j * LARGURA + i] = soma / n;
      soma += linhaBorrada[Math.min(j + r + 1, ALTURA - 1) * LARGURA + i] - linhaBorrada[Math.max(j - r, 0) * LARGURA + i];
    }
  }
}
const mascaraBorrada = new Float32Array(LARGURA * ALTURA);

// O erro: a diferença entre a máscara e o mapa de branco na área que conta. Com
// estado.raio > 0, os dois borrados antes (a paisagem fica lisa, para achar o
// vale de longe; depois o raio desce). O mapa borrado fica em estado.borrado
// (estado.brancoRaio diz com que raio; quem troca o mapa troca os dois).
function erro() {
  desenharMascara();
  const { ignorar, peso, raio } = estado;
  let a = estado.mascara;
  let b = estado.branco;
  if (raio) {
    if (estado.brancoRaio !== raio) {
      if (!estado.borrado || estado.borrado === estado.branco) estado.borrado = new Float32Array(LARGURA * ALTURA);
      borrar(estado.branco, estado.borrado, raio);
      estado.brancoRaio = raio;
    }
    borrar(a, mascaraBorrada, raio);
    a = mascaraBorrada;
    b = estado.borrado;
  }
  // A máscara sobre o escuro pesa menos (pesoFalso): a parte de cima dos braços
  // some na sombra no original.
  const falso = estado.pesoFalso;
  let soma = 0;
  for (let s = 0; s < a.length; s += 1) {
    if (ignorar[s] || !peso[s]) continue;
    const d = a[s] - b[s];
    soma += peso[s] * (d > 0 ? d * falso : -d);
  }
  return soma;
}

// --- o quadro ------------------------------------------------------------------------

async function irPara(t) {
  if (Math.abs(video.currentTime - t) < 1e-4 && video.readyState >= 2) return;
  await new Promise((ok) => {
    video.addEventListener('seeked', ok, { once: true });
    video.currentTime = t;
  });
}

async function lerQuadro(t) {
  await irPara(t);
  contexto.imageSmoothingQuality = 'high';
  contexto.drawImage(video, 0, 0, LARGURA, ALTURA);
  const { data } = contexto.getImageData(0, 0, LARGURA, ALTURA);
  const { branco } = estado;
  for (let s = 0; s < branco.length; s += 1) {
    const r = data[s * 4];
    const g = data[s * 4 + 1];
    const b = data[s * 4 + 2];
    const luz = 0.3 * r + 0.59 * g + 0.11 * b;
    const maior = Math.max(r, g, b);
    const sat = maior ? (maior - Math.min(r, g, b)) / maior : 0;
    const claro = Math.min(Math.max((luz - estado.luz[0]) / (estado.luz[1] - estado.luz[0]), 0), 1);
    const semCor = Math.min(Math.max(1 - (sat - COR[0]) / (COR[1] - COR[0]), 0), 1);
    branco[s] = claro * semCor;
  }
  if (estado.abrir) abrir(branco, estado.abrir);
  estado.brancoRaio = null;
  return data;
}

// Tira do mapa o que é fino (os trilhos, os cabos, as bordas da esteira): uma
// abertura (mínimo e depois máximo numa caixa de raio r) do que passa de meio;
// o que sobra mantém o valor do mapa.
const marca = new Uint8Array(LARGURA * ALTURA);
const marcaTemp = new Uint8Array(LARGURA * ALTURA);
function filtrar(entrada, saida, r, min) {
  const pega = (a, b) => (min ? Math.min(a, b) : Math.max(a, b));
  for (let j = 0; j < ALTURA; j += 1) {
    for (let i = 0; i < LARGURA; i += 1) {
      let v = entrada[j * LARGURA + i];
      for (let d = -r; d <= r; d += 1) v = pega(v, entrada[j * LARGURA + Math.min(Math.max(i + d, 0), LARGURA - 1)]);
      marcaTemp[j * LARGURA + i] = v;
    }
  }
  for (let j = 0; j < ALTURA; j += 1) {
    for (let i = 0; i < LARGURA; i += 1) {
      let v = marcaTemp[j * LARGURA + i];
      for (let d = -r; d <= r; d += 1) v = pega(v, marcaTemp[Math.min(Math.max(j + d, 0), ALTURA - 1) * LARGURA + i]);
      saida[j * LARGURA + i] = v;
    }
  }
}
function abrir(mapa, r) {
  const fino = new Uint8Array(LARGURA * ALTURA);
  for (let s = 0; s < mapa.length; s += 1) fino[s] = mapa[s] > 0.5 ? 1 : 0;
  filtrar(fino, marca, r, true);
  filtrar(marca, marca, r, false);
  for (let s = 0; s < mapa.length; s += 1) if (!marca[s]) mapa[s] = 0;
}

function montarPeso() {
  const { peso } = estado;
  peso.fill(1);
  for (const [x0, y0, x1, y1] of estado.parada.fora) {
    for (let j = Math.floor(y0 * ALTURA); j < Math.ceil(y1 * ALTURA); j += 1) {
      for (let i = Math.floor(x0 * LARGURA); i < Math.ceil(x1 * LARGURA); i += 1) peso[j * LARGURA + i] = 0;
    }
  }
}

// --- poses ---------------------------------------------------------------------------

// A pose de um braço longe: a do último braço medido do lado, atrasada.
function poseAtrasada(lado, atraso, t) {
  const lista = estado.historico[lado];
  if (!lista.length) return null;
  const quando = t - atraso;
  if (quando <= lista[0].t) return lista[0].pose;
  for (let k = 1; k < lista.length; k += 1) {
    if (lista[k].t >= quando) {
      const a = lista[k - 1];
      const b = lista[k];
      const f = (quando - a.t) / (b.t - a.t);
      return a.pose.map((v, j) => v + (b.pose[j] - v) * f);
    }
  }
  return lista[lista.length - 1].pose;
}

function posarLonge(t) {
  for (const lado of [-1, 1]) {
    const ordem = deperto(lado);
    const ultimo = ordem[estado.porLado - 1];
    ordem.slice(estado.porLado).forEach((i, k) => {
      const pose = poseAtrasada(lado, (k + 1) * ATRASO, t) ?? estado.poses[ultimo];
      estado.poses[i] = [...pose];
    });
  }
}

// Busca em padrão nos ângulos de um braço.
function ajustarBraco(i, { passo = 0.04, minimo = 0.002, juntas = estado.juntas } = {}) {
  let melhor = erro();
  let avaliacoes = 1;
  let p = passo;
  while (p >= minimo) {
    let melhorou = false;
    for (const j of juntas) {
      for (const sinal of [1, -1]) {
        const antes = estado.poses[i][j];
        estado.poses[i][j] = antes + sinal * p;
        const e = erro();
        avaliacoes += 1;
        if (e < melhor) {
          melhor = e;
          melhorou = true;
          break;
        }
        estado.poses[i][j] = antes;
      }
    }
    if (!melhorou) p /= 2;
  }
  return { erro: melhor, avaliacoes };
}

// Busca em padrão num vetor de parâmetros { nome, get, set, passo }, cedendo ao
// navegador a cada parâmetro (para não travar a página). f() avalia. Cede por
// MessageChannel: com a página escondida, o navegador segura os setTimeout em
// cadeia (até um por minuto).
const canal = new MessageChannel();
const filaCeder = [];
canal.port1.onmessage = () => filaCeder.shift()?.();
const ceder = () =>
  new Promise((ok) => {
    filaCeder.push(ok);
    canal.port2.postMessage(0);
  });
async function buscar(parametros, f = erro, { minimo = 1 / 16 } = {}) {
  let melhor = f();
  let escala = 1;
  let avaliacoes = 1;
  while (escala >= minimo) {
    let melhorou = false;
    for (const p of parametros) {
      for (const sinal of [1, -1]) {
        const antes = p.get();
        p.set(antes + sinal * p.passo * escala);
        const e = f();
        avaliacoes += 1;
        if (e < melhor) {
          melhor = e;
          melhorou = true;
          break;
        }
        p.set(antes);
      }
      await ceder();
    }
    if (!melhorou) escala /= 2;
    estado.progresso = { escala, melhor, avaliacoes };
  }
  return { erro: melhor, avaliacoes, valores: Object.fromEntries(parametros.map((p) => [p.nome, +p.get().toFixed(4)])) };
}

// Parâmetros para a busca: juntas de um braço (ou de todos, com i = null) e a
// geometria (z da câmera, x dos pés).
function paramJuntas(i, juntas = estado.juntas, passo = 0.25) {
  return juntas.map((j) => ({
    nome: `${i ?? 'todos'}.${j}`,
    get: () => estado.poses[i ?? 0][j],
    set: (v) => (i === null ? estado.poses.forEach((pose) => (pose[j] = v)) : (estado.poses[i][j] = v)),
    passo,
  }));
}
// O lugar de um braço (deslocamento em x e z), para absorver o que a geometria
// do corredor não casa.
function paramLugar(i, passo = 0.15) {
  const lugar = estado.lugares[i];
  return ['x', 'z'].map((eixo) => ({ nome: `${i}.${eixo}`, get: () => lugar[eixo], set: (v) => (lugar[eixo] = v), passo }));
}
function paramGeometria(t) {
  return [
    { nome: 'z', get: () => estado.cameraZ, set: (v) => ((estado.cameraZ = v), posicionarCamera(t)), passo: 0.3 },
    { nome: 'x', get: () => Math.abs(estado.lugares[0].x), set: (v) => estado.lugares.forEach((l) => (l.x = l.lado * v)), passo: 0.2 },
  ];
}

// --- funções do banco ----------------------------------------------------------------

async function iniciar(nome) {
  if (!estado.fileira) await montar();
  estado.parada = PARADAS[nome];
  estado.nome = nome;
  montarPeso();
  return { lugares: estado.lugares.length, descanso: estado.descanso };
}

// Casa o z da câmera (ao longo do corredor) e a pose de descanso num quadro com
// os braços parados: todos com a mesma pose, depois os de perto soltos.
async function casarRepouso(t, { de = 3, ate = 7.5, passo = 0.05 } = {}) {
  await lerQuadro(t);
  posicionarCamera(t);
  let melhor = { erro: Infinity, z: estado.cameraZ };
  const pose = estado.descanso;
  for (let z = de; z <= ate + 1e-6; z += passo) {
    estado.cameraZ = z;
    posicionarCamera(t);
    estado.poses = estado.lugares.map(() => [...pose]);
    const e = erro();
    if (e < melhor.erro) melhor = { erro: e, z };
  }
  estado.cameraZ = melhor.z;
  posicionarCamera(t);
  // A pose comum a todos, depois o z de novo, mais fino.
  const comum = [...pose];
  for (let volta = 0; volta < 3; volta += 1) {
    let p = 0.08;
    let atual = Infinity;
    const aplicar = () => {
      estado.poses = estado.lugares.map(() => [...comum]);
      return erro();
    };
    atual = aplicar();
    while (p >= 0.002) {
      let melhorou = false;
      for (const j of estado.juntas) {
        for (const sinal of [1, -1]) {
          comum[j] += sinal * p;
          const e = aplicar();
          if (e < atual) {
            atual = e;
            melhorou = true;
            break;
          }
          comum[j] -= sinal * p;
        }
      }
      if (!melhorou) p /= 2;
    }
    let zMelhor = { erro: atual, z: estado.cameraZ };
    for (let dz = -0.2; dz <= 0.2 + 1e-6; dz += 0.01) {
      estado.cameraZ = melhor.z + dz;
      posicionarCamera(t);
      const e = aplicar();
      if (e < zMelhor.erro) zMelhor = { erro: e, z: estado.cameraZ };
    }
    estado.cameraZ = zMelhor.z;
    melhor.z = zMelhor.z;
    posicionarCamera(t);
  }
  estado.poses = estado.lugares.map(() => [...comum]);
  estado.historico = { [-1]: [{ t, pose: [...comum] }], [1]: [{ t, pose: [...comum] }] };
  const soltos = [];
  for (const lado of [-1, 1]) {
    for (const i of deperto(lado).slice(0, estado.porLado)) soltos.push({ i, ...ajustarBraco(i) });
  }
  return { cameraZ: +estado.cameraZ.toFixed(3), comum: comum.map((v) => +v.toFixed(4)), soltos: soltos.map((s) => ({ i: s.i, pose: estado.poses[s.i].map((v) => +v.toFixed(4)), erro: Math.round(s.erro) })) };
}

// O peso só na metade da tela de um lado (lado 0: a tela toda).
function pesarLado(lado) {
  montarPeso();
  if (!lado) return;
  for (let s = 0; s < estado.peso.length; s += 1) {
    if (lado > 0 !== s % LARGURA >= LARGURA / 2) estado.peso[s] = 0;
  }
}

// Um quadro: os de longe pela onda atrasada; os de perto de cada lado ajustados
// (a partir do quadro anterior), só com a metade da tela do lado, com o erro
// borrado de raio em raio.
async function ajustarQuadro(t, { lados = [-1, 1], raios = [3, 1], passo = 0.1 } = {}) {
  await lerQuadro(t);
  posicionarCamera(t);
  posarLonge(t);
  const erros = {};
  let avaliacoes = 0;
  for (const lado of lados) {
    pesarLado(lado);
    for (const raio of raios) {
      estado.raio = raio;
      for (const i of deperto(lado).slice(0, estado.porLado)) {
        const r = await buscar(paramJuntas(i, estado.juntas, passo), erro, { minimo: 1 / 8 });
        avaliacoes += r.avaliacoes;
        erros[lado] = r.erro;
      }
    }
    estado.historico[lado].push({ t, pose: [...estado.poses[deperto(lado)[estado.porLado - 1]]] });
  }
  estado.raio = 0;
  pesarLado(0);
  return { erros, avaliacoes };
}

// Segue de `de` a `ate`, de passo em passo, e grava em material/medicao/nome.
async function seguir(de, ate, passo, nome, opcoes = {}) {
  const lados = opcoes.lados ?? [-1, 1];
  const saida = { parada: estado.nome, cameraZ: estado.cameraZ, passo, luz: estado.luz, abrir: estado.abrir, pesoFalso: estado.pesoFalso, juntas: estado.juntas, bracos: {}, quadros: [] };
  for (const lado of lados) {
    const perto = deperto(lado);
    perto.slice(0, estado.porLado).forEach((i, k) => (saida.bracos[i] = { lado, ordem: k, x: +estado.lugares[i].x.toFixed(4), z: +estado.lugares[i].z.toFixed(4) }));
    if (!estado.historico[lado].length) estado.historico[lado].push({ t: de, pose: [...estado.poses[perto[estado.porLado - 1]]] });
  }
  for (let t = de; t <= ate + 1e-6; t += passo) {
    const r = await ajustarQuadro(+t.toFixed(4), opcoes);
    const poses = {};
    for (const i of Object.keys(saida.bracos)) poses[i] = estado.poses[i].map((v) => +v.toFixed(4));
    saida.quadros.push({ t: +t.toFixed(4), erros: Object.fromEntries(Object.entries(r.erros).map(([k, v]) => [k, Math.round(v)])), poses });
    estado.progressoSeguir = { t, quadros: saida.quadros.length };
    if (nome && saida.quadros.length % 15 === 0) await salvar(nome, JSON.stringify(saida));
  }
  if (nome) await salvar(nome, JSON.stringify(saida));
  return saida.quadros.length;
}

// O quadro com o contorno da nossa máscara por cima (amarelo: braços de perto
// medidos; ciano: os de longe), e ao lado o mapa de branco.
async function sobrepor(t, nome, { largura = 960 } = {}) {
  await lerQuadro(t);
  posicionarCamera(t);
  desenharMascara();
  const perto = new Set([-1, 1].flatMap((lado) => deperto(lado).slice(0, estado.porLado)));
  const mascaraTodos = estado.mascara.slice();
  // Só os de perto: os outros somem.
  const guardadas = estado.poses.map((p) => p);
  const escondido = estado.lugares.map((lugar, i) => (perto.has(i) ? null : lugar.y));
  estado.lugares.forEach((lugar, i) => {
    if (!perto.has(i)) lugar.y = -100;
  });
  desenharMascara();
  const mascaraPerto = estado.mascara.slice();
  estado.lugares.forEach((lugar, i) => {
    if (escondido[i] !== null) lugar.y = escondido[i];
  });
  estado.poses = guardadas;
  desenharMascara();
  const altura = Math.round((largura * 9) / 16);
  const folha = document.createElement('canvas');
  folha.width = largura * 2;
  folha.height = altura;
  const g = folha.getContext('2d');
  g.drawImage(video, 0, 0, largura, altura);
  const borda = (m, s) => {
    const i = s % LARGURA;
    const j = (s / LARGURA) | 0;
    if (!m[s]) return false;
    return (i > 0 && !m[s - 1]) || (i < LARGURA - 1 && !m[s + 1]) || (j > 0 && !m[s - LARGURA]) || (j < ALTURA - 1 && !m[s + LARGURA]);
  };
  const k = largura / LARGURA;
  for (let s = 0; s < LARGURA * ALTURA; s += 1) {
    const i = s % LARGURA;
    const j = (s / LARGURA) | 0;
    if (borda(mascaraPerto, s)) {
      g.fillStyle = '#ffe000';
      g.fillRect(i * k, j * k, k, k);
    } else if (borda(mascaraTodos, s)) {
      g.fillStyle = '#00e5ff';
      g.fillRect(i * k, j * k, k, k);
    }
  }
  // O mapa de branco, com a máscara em vermelho por cima e o que fica fora da conta
  // escurecido.
  const mapa = g.createImageData(LARGURA, ALTURA);
  for (let s = 0; s < LARGURA * ALTURA; s += 1) {
    const b = estado.branco[s] * 255;
    const fora = !estado.peso[s] || estado.ignorar[s];
    mapa.data[s * 4] = fora ? b * 0.25 : mascaraTodos[s] ? 255 : b;
    mapa.data[s * 4 + 1] = fora ? b * 0.25 : mascaraTodos[s] ? b * 0.5 : b;
    mapa.data[s * 4 + 2] = fora ? b * 0.25 + 40 : mascaraTodos[s] ? b * 0.5 : b;
    mapa.data[s * 4 + 3] = 255;
  }
  const temp = document.createElement('canvas');
  temp.width = LARGURA;
  temp.height = ALTURA;
  temp.getContext('2d').putImageData(mapa, 0, 0);
  g.imageSmoothingEnabled = false;
  g.drawImage(temp, largura, 0, largura, altura);
  g.fillStyle = '#ff0';
  g.font = '16px monospace';
  g.fillText(`${t.toFixed(3)} s  z ${estado.cameraZ.toFixed(2)}`, 8, 20);
  const blob = await new Promise((ok) => folha.toBlob(ok, 'image/jpeg', 0.9));
  return salvar(nome, blob);
}

// O render cru (com margem, sem a lente), para conferir.
const bruto = () => ({ pixels, largura: LARG_RENDER, altura: ALT_RENDER, camera });

// --- vistas para olhar ---------------------------------------------------------------

// Um segundo renderizador, maior, com o modelo nas cores das normais (para ver a
// forma). Esconde os braços fora de `so` (índices) enquanto desenha.
const VISTA = { largura: 960, altura: 540 };
let vista = null;
function montarVista() {
  const { largura, altura } = VISTA;
  const lr = Math.round(largura * MARGEM_X);
  const ar = Math.round(altura * MARGEM_Y);
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(largura, altura, false);
  const mapa = new Int32Array(largura * altura);
  for (let j = 0; j < altura; j += 1) {
    for (let i = 0; i < largura; i += 1) {
      const sx = ((i + 0.5) / largura) * 2 - 1;
      const sy = 1 - ((j + 0.5) / altura) * 2;
      const cx = sx * (1 + LENTE_A * sy * sy);
      const cy = sy * (1 + LENTE_B * sx * sx);
      const u = Math.min(Math.max(Math.floor(((cx / MARGEM_X + 1) / 2) * lr), 0), lr - 1);
      const v = Math.min(Math.max(Math.floor(((cy / MARGEM_Y + 1) / 2) * ar), 0), ar - 1);
      mapa[j * largura + i] = (v * lr + u) * 4;
    }
  }
  vista = { r, alvo: new THREE.WebGLRenderTarget(lr, ar, { depthBuffer: true }), pixels: new Uint8Array(lr * ar * 4), mapa, lr, ar, normal: new THREE.MeshNormalMaterial() };
}

function desenharSo(so, desenhar) {
  const cena = estado.fileira.grupo.parent;
  const ys = estado.lugares.map((lugar) => lugar.y);
  if (so) estado.lugares.forEach((lugar, k) => !so.includes(k) && (lugar.y = -100));
  estado.fileira.atualizar((i) => estado.poses[i]);
  cena.overrideMaterial = vista.normal;
  desenhar(cena);
  cena.overrideMaterial = null;
  estado.lugares.forEach((lugar, k) => (lugar.y = ys[k]));
  estado.fileira.atualizar((i) => estado.poses[i]);
}

// O quadro com o nosso modelo por cima, meio transparente.
async function misturar(t, nome, opcoes = {}) {
  const folha = await comporMistura(t, opcoes);
  const blob = await new Promise((ok) => folha.toBlob(ok, 'image/jpeg', 0.9));
  return salvar(nome, blob);
}

async function comporMistura(t, { so = null, alfa = 0.45, folha = document.createElement('canvas'), legenda = '' } = {}) {
  if (!vista) montarVista();
  await lerQuadro(t);
  posicionarCamera(t);
  desenharSo(so, (cena) => {
    vista.r.setRenderTarget(vista.alvo);
    vista.r.render(cena, camera);
    vista.r.readRenderTargetPixels(vista.alvo, 0, 0, vista.lr, vista.ar, vista.pixels);
    vista.r.setRenderTarget(null);
  });
  const { largura, altura } = VISTA;
  folha.width = largura;
  folha.height = altura;
  const g = folha.getContext('2d');
  g.drawImage(video, 0, 0, largura, altura);
  const imagem = g.getImageData(0, 0, largura, altura);
  for (let s = 0; s < largura * altura; s += 1) {
    const k = vista.mapa[s];
    if (vista.pixels[k] + vista.pixels[k + 1] + vista.pixels[k + 2] < 30) continue;
    for (let c = 0; c < 3; c += 1) imagem.data[s * 4 + c] = imagem.data[s * 4 + c] * (1 - alfa) + vista.pixels[k + c] * alfa;
  }
  g.putImageData(imagem, 0, 0);
  g.fillStyle = '#ff0';
  g.font = '16px monospace';
  g.fillText(`${t.toFixed(3)} s  z ${estado.cameraZ.toFixed(2)}${legenda ? `  ${legenda}` : ''}`, 8, 20);
  return folha;
}

// Um vídeo (webm) do original com os braços medidos por cima, em câmera lenta:
// dados é a saída de seguir (o JSON gravado); cada quadro fica `lento` vezes o
// passo na tela. Os braços de longe seguem o último medido do lado, atrasados.
async function gravarVideo(dados, nome, { lento = 6, alfa = 0.45, so = null } = {}) {
  const folha = document.createElement('canvas');
  folha.width = VISTA.largura;
  folha.height = VISTA.altura;
  const fluxo = folha.captureStream(0);
  const [trilha] = fluxo.getVideoTracks();
  const gravador = new MediaRecorder(fluxo, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 8e6 });
  const pedacos = [];
  gravador.ondataavailable = (e) => e.data.size && pedacos.push(e.data);
  const fim = new Promise((ok) => (gravador.onstop = ok));
  const medidos = Object.keys(dados.bracos).map(Number);
  for (const i of medidos) Object.assign(estado.lugares[i], { x: dados.bracos[i].x, z: dados.bracos[i].z });
  estado.cameraZ = dados.cameraZ;
  estado.historico = { [-1]: [], [1]: [] };
  const ultimo = {};
  for (const lado of [-1, 1]) ultimo[lado] = medidos.filter((i) => dados.bracos[i].lado === lado).sort((a, b) => dados.bracos[a].ordem - dados.bracos[b].ordem).pop();
  gravador.start();
  const duracao = dados.passo * lento * 1000;
  for (const quadro of dados.quadros) {
    const inicio = performance.now();
    for (const i of medidos) estado.poses[i] = [...quadro.poses[i]];
    for (const lado of [-1, 1]) if (ultimo[lado] !== undefined) estado.historico[lado].push({ t: quadro.t, pose: [...quadro.poses[ultimo[lado]]] });
    posarLonge(quadro.t);
    await comporMistura(quadro.t, { so: so ?? medidos, alfa, folha, legenda: `${lento}× mais lento` });
    trilha.requestFrame();
    // Espera cedendo (os setTimeout atrasam com a página escondida).
    while (performance.now() - inicio < duracao) await ceder();
  }
  gravador.stop();
  await fim;
  return salvar(nome, new Blob(pedacos, { type: 'video/webm' }));
}

// Um braço de perfil (olhando ao longo do corredor), uma pose por painel.
async function perfil(poses, nome, { i = deperto(-1)[0] } = {}) {
  if (!vista) montarVista();
  const L = 360;
  const A = 300;
  const lugar = estado.lugares[i];
  const centro = lugar.x - lugar.lado * 2;
  const cam = new THREE.OrthographicCamera(-4.5, 4.5, 3.75, -3.75, 0.1, 100);
  cam.position.set(centro, 3.2, lugar.z + 30);
  cam.lookAt(centro, 3.2, lugar.z);
  cam.updateMatrixWorld(true);
  const folha = document.createElement('canvas');
  folha.width = L * poses.length;
  folha.height = A;
  const g = folha.getContext('2d');
  const guardada = estado.poses[i];
  vista.r.setSize(L, A, false);
  poses.forEach((pose, k) => {
    estado.poses[i] = [...pose];
    desenharSo([i], (cena) => vista.r.render(cena, cam));
    g.drawImage(vista.r.domElement, k * L, 0);
    g.fillStyle = '#fff';
    g.font = '13px monospace';
    g.fillText(pose.map((v) => v.toFixed(2)).join(' '), k * L + 6, 16);
  });
  vista.r.setSize(VISTA.largura, VISTA.altura, false);
  estado.poses[i] = guardada;
  estado.fileira.atualizar((q) => estado.poses[q]);
  const blob = await new Promise((ok) => folha.toBlob(ok, 'image/jpeg', 0.9));
  return salvar(nome, blob);
}

// --- a curva comum -------------------------------------------------------------------

// Todos os braços de um lado fazem o mesmo movimento, cada um atrasado. Acha o
// atraso de cada braço (alinhando as curvas, em voltas) e a curva comum: a
// mediana das curvas alinhadas, no tempo do braço mais perto, com a dispersão
// entre braços (MAD × 1,4826) como margem de erro.
function consenso(dados, { lado = 1, juntas = [1, 2, 3], passo = 1 / 60, faixa = [-0.3, 1.2], voltas = 6, usar = null } = {}) {
  const bracos = Object.keys(dados.bracos)
    .map(Number)
    .filter((i) => dados.bracos[i].lado === lado && (!usar || usar.includes(dados.bracos[i].ordem)))
    .sort((a, b) => dados.bracos[a].ordem - dados.bracos[b].ordem);
  const ts = dados.quadros.map((q) => q.t);
  const t0 = ts[0];
  const t1 = ts[ts.length - 1];
  const valor = (i, j, tempo) => {
    if (tempo < t0 - 1e-6 || tempo > t1 + 1e-6) return null;
    const f = (Math.min(Math.max(tempo, t0), t1) - t0) / dados.passo;
    const k = Math.min(Math.floor(f), ts.length - 2);
    const a = f - k;
    return dados.quadros[k].poses[i][j] * (1 - a) + dados.quadros[k + 1].poses[i][j] * a;
  };
  const mediana = (lista) => {
    const v = [...lista].sort((a, b) => a - b);
    const m = v.length >> 1;
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  };
  const grade = [];
  for (let t = t0; t <= t1 + 1e-9; t += passo) grade.push(t);
  const atraso = Object.fromEntries(bracos.map((i) => [i, dados.bracos[i].ordem * 0.1]));
  const referencia = bracos[0];
  atraso[referencia] = 0;
  let curva = [];
  const montarCurva = () => {
    curva = grade.map((t) => {
      const ponto = { t: +t.toFixed(4), n: 0 };
      for (const j of juntas) {
        const v = bracos.map((i) => valor(i, j, t + atraso[i])).filter((x) => x !== null);
        ponto.n = v.length;
        if (!v.length) continue;
        const m = mediana(v);
        ponto[`j${j}`] = +m.toFixed(4);
        ponto[`d${j}`] = v.length > 2 ? +(1.4826 * mediana(v.map((x) => Math.abs(x - m)))).toFixed(4) : null;
      }
      return ponto;
    });
  };
  montarCurva();
  for (let volta = 0; volta < voltas; volta += 1) {
    for (const i of bracos) {
      if (i === referencia) continue;
      let melhor = { custo: Infinity, d: atraso[i] };
      for (let d = faixa[0]; d <= faixa[1] + 1e-9; d += 1 / 120) {
        let soma = 0;
        let n = 0;
        for (const p of curva) {
          for (const j of juntas) {
            const v = valor(i, j, p.t + d);
            if (v === null || p[`j${j}`] === undefined) continue;
            soma += (v - p[`j${j}`]) ** 2;
            n += 1;
          }
        }
        if (n < curva.length * juntas.length * 0.6) continue;
        if (soma / n < melhor.custo) melhor = { custo: soma / n, d };
      }
      atraso[i] = +melhor.d.toFixed(4);
    }
    montarCurva();
  }
  return { lado, referencia, bracos, atrasos: atraso, passo, juntas, curva };
}

// A curva comum medida direto: todos os braços de um lado seguem a mesma curva
// P, o de ordem k atrasado k·atraso quadros (a onda corre de perto para longe).
// P tem um nó por quadro e é medida por descida coordenada, nó a nó: cada nó
// conta nos quadros em que um dos `medidos` braços de perto o mostra (no quadro
// q, o braço k mostra o nó q − k·atraso). Os braços além dos medidos também
// seguem P (atrasados), só não entram na conta de cada nó. `suave` pesa a
// segunda diferença entre nós (rad²), contra os saltos. inicial(t) dá a pose
// de partida no tempo do braço mais perto.
const LIMITES = { 1: [-2.4, 0.6], 2: [-1.5, 2.6], 3: [-2.6, 1.6], 4: [-3.2, 3.2], 5: [-3.2, 3.2] };
async function curvaComum({ lado = 1, de, ate, passo = 1 / 30, atraso = 3, medidos = 6, inicial, raios = [3, 1], suave = 5000, passoJunta = 0.1, nome = null } = {}) {
  const n = Math.round((ate - de) / passo) + 1;
  const ts = Array.from({ length: n }, (_, k) => +(de + k * passo).toFixed(4));
  const ordem = deperto(lado);
  const recuo = atraso * (medidos - 1);
  const nos = Array.from({ length: n + recuo }, (_, m) => [...inicial(de + (m - recuo) * passo)]);
  const noDe = (q, k) => Math.max(q + recuo - k * atraso, 0);
  const brancoGuardado = estado.branco;
  // Os mapas ficam guardados entre chamadas (ler um quadro custa um seek).
  estado.cacheMapas ??= new Map();
  const mapas = [];
  for (const t of ts) {
    const chave = `${t}|${estado.luz}|${estado.abrir}`;
    if (!estado.cacheMapas.has(chave)) {
      await lerQuadro(t);
      estado.cacheMapas.set(chave, estado.branco.slice());
    }
    mapas.push(estado.cacheMapas.get(chave));
  }
  pesarLado(lado);
  let borrados = [];
  const doQuadro = (q) => {
    estado.branco = mapas[q];
    if (estado.raio) {
      estado.borrado = borrados[q];
      estado.brancoRaio = estado.raio;
    }
    posicionarCamera(ts[q]);
    ordem.forEach((i, k) => (estado.poses[i] = nos[noDe(q, k)]));
    return erro();
  };
  const quadrosDo = (m) => {
    const lista = [];
    for (let k = 0; k < medidos; k += 1) {
      const q = m - recuo + k * atraso;
      if (q >= 0 && q < n) lista.push(q);
    }
    return lista;
  };
  const curvatura = (m) => {
    let soma = 0;
    for (const c of [m - 1, m, m + 1]) {
      if (c < 1 || c >= nos.length - 1) continue;
      for (const j of estado.juntas) soma += (nos[c][j] - (nos[c - 1][j] + nos[c + 1][j]) / 2) ** 2;
    }
    return soma;
  };
  const fora = (m) => estado.juntas.some((j) => nos[m][j] < LIMITES[j][0] || nos[m][j] > LIMITES[j][1]);
  const errosQuadro = () => ts.map((_, q) => Math.round(doQuadro(q)));
  for (const raio of raios) {
    estado.raio = raio;
    borrados = mapas.map((mapa) => {
      const b = new Float32Array(mapa.length);
      borrar(mapa, b, raio);
      return b;
    });
    for (let m = 0; m < nos.length; m += 1) {
      const qs = quadrosDo(m);
      if (!qs.length) continue;
      const f = () => (fora(m) ? Infinity : qs.reduce((s, q) => s + doQuadro(q), 0) + suave * curvatura(m));
      const parametros = estado.juntas.map((j) => ({ nome: `${m}.${j}`, get: () => nos[m][j], set: (v) => (nos[m][j] = v), passo: passoJunta }));
      await buscar(parametros, f, { minimo: 1 / 8 });
      estado.progressoCurva = { raio, no: m, de: nos.length };
    }
  }
  estado.raio = 0;
  const erros = errosQuadro();
  estado.branco = brancoGuardado;
  estado.borrado = null;
  estado.brancoRaio = null;
  estado.poses = estado.poses.map((p) => [...p]);
  pesarLado(0);
  const saida = {
    parada: estado.nome,
    lado,
    de,
    ate,
    passo,
    atraso: { quadros: atraso, segundos: +(atraso * passo).toFixed(4) },
    medidos,
    cameraZ: estado.cameraZ,
    luz: estado.luz,
    abrir: estado.abrir,
    pesoFalso: estado.pesoFalso,
    suave,
    juntas: estado.juntas,
    lugares: Object.fromEntries(ordem.slice(0, medidos).map((i, k) => [i, { ordem: k, x: +estado.lugares[i].x.toFixed(4), z: +estado.lugares[i].z.toFixed(4) }])),
    nos: nos.map((pose, m) => ({ t: +(de + (m - recuo) * passo).toFixed(4), pose: pose.map((v) => +v.toFixed(4)) })),
    erros,
  };
  if (nome) await salvar(nome, JSON.stringify(saida));
  return saida;
}

// Põe a fileira de um lado na curva comum (saída de curvaComum) no instante t.
function posarComum(curva, t) {
  const pose = (tempo) => {
    const f = (tempo - curva.nos[0].t) / curva.passo;
    if (f <= 0) return curva.nos[0].pose;
    if (f >= curva.nos.length - 1) return curva.nos[curva.nos.length - 1].pose;
    const k = Math.floor(f);
    const a = f - k;
    return curva.nos[k].pose.map((v, j) => v + (curva.nos[k + 1].pose[j] - v) * a);
  };
  deperto(curva.lado).forEach((i, k) => (estado.poses[i] = [...pose(t - k * curva.atraso.segundos)]));
}

// A curva comum no formato da saída de seguir (para gravarVideo e graficoConsenso):
// os `quantos` braços de perto do lado, cada um na curva com o seu atraso.
function dadosDaCurva(curva, { quantos = 6, passo = curva.passo } = {}) {
  const ordem = deperto(curva.lado).slice(0, quantos);
  const bracos = Object.fromEntries(ordem.map((i, k) => [i, { lado: curva.lado, ordem: k, x: +estado.lugares[i].x.toFixed(4), z: +estado.lugares[i].z.toFixed(4) }]));
  const quadros = [];
  for (let t = curva.de; t <= curva.ate + 1e-6; t += passo) {
    posarComum(curva, t);
    quadros.push({ t: +t.toFixed(4), poses: Object.fromEntries(ordem.map((i) => [i, estado.poses[i].map((v) => +v.toFixed(4))])) });
  }
  return { parada: curva.parada, cameraZ: curva.cameraZ, passo, bracos, quadros };
}

// Gráfico da curva comum: as curvas de cada braço já alinhadas (finas), a
// mediana (grossa) e a margem (faixa).
async function graficoConsenso(dados, c, nome) {
  const W = 1200;
  const A = 220;
  const nomes = { 1: 'ombro', 2: 'cotovelo', 3: 'punho 1', 4: 'punho 2', 5: 'punho 3' };
  const cores = ['#ffd400', '#00d0ff', '#ff6ad5', '#7dff6a', '#ff9a3c', '#b0b0ff', '#ffffff', '#ff5050'];
  const folha = document.createElement('canvas');
  folha.width = W;
  folha.height = A * c.juntas.length + 40;
  const g = folha.getContext('2d');
  g.fillStyle = '#111';
  g.fillRect(0, 0, folha.width, folha.height);
  const t0 = c.curva[0].t;
  const t1 = c.curva[c.curva.length - 1].t;
  const X = (t) => 60 + ((t - t0) / (t1 - t0)) * (W - 80);
  const ts = dados.quadros.map((q) => q.t);
  g.font = '12px monospace';
  c.juntas.forEach((j, r) => {
    const y0 = 30 + r * A;
    const todos = c.bracos.flatMap((i) => dados.quadros.map((q) => q.poses[i][j]));
    let lo = Math.min(...todos);
    let hi = Math.max(...todos);
    if (hi - lo < 0.2) {
      hi += 0.1;
      lo -= 0.1;
    }
    const Y = (v) => y0 + A - 20 - ((v - lo) / (hi - lo)) * (A - 35);
    g.strokeStyle = '#333';
    g.strokeRect(60, y0, W - 80, A - 12);
    for (let t = Math.ceil(t0 * 4) / 4; t <= t1; t += 0.25) {
      g.strokeStyle = t % 1 ? '#1e1e1e' : '#2e2e2e';
      g.beginPath();
      g.moveTo(X(t), y0);
      g.lineTo(X(t), y0 + A - 12);
      g.stroke();
    }
    g.fillStyle = '#aaa';
    g.fillText(nomes[j], 66, y0 + 14);
    g.fillText(hi.toFixed(2), 8, y0 + 12);
    g.fillText(lo.toFixed(2), 8, y0 + A - 16);
    // A faixa da margem.
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.beginPath();
    c.curva.forEach((p, n) => (n ? g.lineTo : g.moveTo).call(g, X(p.t), Y(p[`j${j}`] + (p[`d${j}`] ?? 0))));
    [...c.curva].reverse().forEach((p) => g.lineTo(X(p.t), Y(p[`j${j}`] - (p[`d${j}`] ?? 0))));
    g.fill();
    // Cada braço, alinhado.
    c.bracos.forEach((i, k) => {
      g.strokeStyle = cores[k % cores.length];
      g.globalAlpha = 0.6;
      g.lineWidth = 1;
      g.beginPath();
      let primeiro = true;
      dados.quadros.forEach((q, n) => {
        const t = ts[n] - c.atrasos[i];
        if (t < t0 || t > t1) return;
        (primeiro ? g.moveTo : g.lineTo).call(g, X(t), Y(q.poses[i][j]));
        primeiro = false;
      });
      g.stroke();
    });
    g.globalAlpha = 1;
    g.strokeStyle = '#fff';
    g.lineWidth = 2.5;
    g.beginPath();
    c.curva.forEach((p, n) => (n ? g.lineTo : g.moveTo).call(g, X(p.t), Y(p[`j${j}`])));
    g.stroke();
    g.lineWidth = 1;
  });
  for (let t = Math.ceil(t0 * 2) / 2; t <= t1; t += 0.5) {
    g.fillStyle = '#888';
    g.fillText(t.toFixed(1), X(t) - 12, folha.height - 6);
  }
  c.bracos.forEach((i, k) => {
    g.fillStyle = cores[k % cores.length];
    g.fillText(`${i}: ${c.atrasos[i] >= 0 ? '+' : ''}${c.atrasos[i].toFixed(3)} s`, 60 + k * 150, 18);
  });
  const blob = await new Promise((ok) => folha.toBlob(ok, 'image/png'));
  return salvar(nome, blob);
}

window.captura = { iniciar, casarRepouso, ajustarQuadro, seguir, sobrepor, misturar, comporMistura, perfil, gravarVideo, consenso, graficoConsenso, curvaComum, posarComum, dadosDaCurva, estado, erro, lerQuadro, posicionarCamera, deperto, ajustarBraco, bruto, buscar, paramJuntas, paramGeometria, paramLugar };
document.title = 'Captura dos braços (pronta)';
