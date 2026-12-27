// Roda no worker: dona do renderer, da cena e do laço de desenho.
// O WebGPURenderer cai sozinho para WebGL 2 quando não há WebGPU.

import * as THREE from 'three/webgpu';
import { texture, sRGBTransferOETF } from 'three/tsl';
import { criarGerenciador } from './scenes/gerenciador.js';
import { carregarRecursos } from './carga.js';
import { RECURSOS } from './recursos.js';
import { criarNivel, QUADRO_CABE } from './nivel.js';
import { criarRitmo } from './ritmo.js';
import { criarAmostra } from './amostra.js';
import { criarAmostraLeve } from './amostra-leve.js';
import { criarCompasso, seguirATela } from './compasso.js';
import { APARELHO, soltarImagens } from './aparelho.js';

// As partes da barra do preloader: os arquivos, a compilação dos shaders e, no fim, as cenas desenhadas pela primeira
// vez. Num celular a compilação demora mais, e a barra parecia presa no fim.
const PARTES = { arquivos: 0.9, compila: 0.06 };
const PARTES_LEVES = { arquivos: 0.6, compila: 0.3 };
let partes = PARTES;

// Quantas vezes por segundo o worker devolve o estado ao painel ?debug.
const DEBUG_POR_SEGUNDO = 8;

let renderer;
let gerenciador;
let backend = '';

let temTamanho = false;
// Último tamanho recebido, guardado mesmo antes de o renderer existir.
let tamanho = null;
let debug = false;
// Guardado mesmo antes de o renderer existir, para não perder uma troca de visibilidade.
let visivel = true;
let pronto = false;
let falhou = false; // o render não chegou a começar
// Os primeiros quadros engasgam (no WebGPU, uns 0,7 s: as texturas sobem para a placa
// e os desenhos de verdade nascem), e a página engasga junto. Eles passam atrás do
// preloader: só depois de "seguidos" quadros com menos de "quadro" ms entre eles (ou
// de "maximo" ms) a página fica sabendo que está pronto, e as aberturas começam do
// zero. No WebGPU isso não basta: o worker entrega os quadros e a placa ainda está
// ocupada com o primeiro. Conta também quanto ela leva para acabar cada entrega
// ("placa", ms), "entregas" vezes seguidas.
const ESQUENTAR = { quadro: 45, seguidos: 4, placa: 50, entregas: 2, maximo: 3000 };
// Num celular em 30 por segundo, o aviso da placa só se lê dois quadros depois: com 50 ms a conta nunca fechava.
const ESQUENTAR_LEVE = { quadro: 80, placa: 130 };
let esquentando = null;
// A qualidade do desenho, que desce num aparelho lento (nivel.js).
let nivel;
// De quantas em quantas atualizações da tela se desenha (ritmo.js).
let ritmo;
// A rolagem levada até a hora de cada quadro (amostra.js; num celular, amostra-leve.js).
let amostra = criarAmostra();
// A hora da tela, no motor do Safari (compasso.js).
let compasso = null;

// Último estado recebido da página (scroll, ponteiro, preferências).
let estado = null;

let quadrosDesdeDebug = 0;
let ultimoDebug = 0;

// Captura de quadro pedida pelo ?debug (src/scripts/captura.js).
let pedidoCaptura = null;
let captura = null;

// A fila do pós desenha em meio ponto flutuante (cores lineares, sem perder os
// escuros); um quadro converte para sRGB em 8 bits, que é o que a página grava.
// Converter na página, a partir de 8 bits lineares, apagava os tons quase
// pretos das cenas. (Uma textura sRGB como alvo derruba o WebGPU nesta versão.)
function criarCaptura() {
  const linear = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const srgb = new THREE.RenderTarget(1, 1, { depthBuffer: false });
  const material = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  material.colorNode = sRGBTransferOETF(texture(linear.texture).rgb.clamp(0, 1));
  return { linear, srgb, quadro: new THREE.QuadMesh(material) };
}

// Desenha de novo a fila do pós numa textura do tamanho da tela (sem a
// densidade de pixels) e devolve os pixels à página. Com largura e altura no pedido, desenha
// o quadro inteiro nesse tamanho, para a medição não depender da janela; com
// parado, sem a oscilação da câmera; com instante (segundos), desenha nesse
// instante do relógio (a onda dos braços do corredor, por exemplo).
// Com "lado" ([id, cena, opções] de um segundo quadro), desenha logo depois, no mesmo
// instante do relógio, a cena com essas opções de teste: os dois só diferem no que elas
// mudam.
async function capturar({ id, largura: l, altura: a, parado, intro, instante, lado }, agora) {
  const fixo = l > 0 && a > 0;
  const largura = fixo ? l : tamanho.largura;
  const altura = fixo ? a : tamanho.altura;
  const segundos = instante ?? agora;
  // Com intro (segundos), o hero desenha esse instante da introdução.
  if (intro !== undefined) gerenciador.irParaIntro(intro, segundos);
  if (fixo) tamanhoDaCaptura(largura, altura);
  const oEstado = parado ? { ...estado, reduzirMovimento: true, captura: true } : estado;
  if (fixo || instante !== undefined) {
    gerenciador.desenhar(renderer, segundos, oEstado);
  }
  const ler = lerQuadro(id, largura, altura);
  let lerLado = null;
  if (lado) {
    const [idLado, cena, opcoes] = lado;
    gerenciador.ajustarCena(cena, opcoes);
    for (let k = 0; k < 2; k += 1) gerenciador.desenhar(renderer, segundos, oEstado);
    lerLado = lerQuadro(idLado, largura, altura);
  }
  if (fixo) aplicarTamanho();
  await ler;
  await lerLado;
}

// Uma captura num tamanho pedido: o renderer também vai a esse tamanho, e não
// só os alvos das cenas. O brilho (o bloom do three) mede os alvos dele pelo
// tamanho do renderer: com a janela de outra forma que a captura (um painel
// estreito e uma captura em 16:9), ele saía esticado para os lados, em riscos
// que o site não tem (achado em 2026-12-14, na E3.1 da queda). aplicarTamanho
// devolve a janela depois.
function tamanhoDaCaptura(largura, altura) {
  renderer.setPixelRatio(1);
  renderer.setSize(largura, altura, false);
  gerenciador.redimensionar(largura, altura, 1, { rastro: false });
}

// Desenha a fila do pós (já preparada) numa textura desse tamanho, converte
// para sRGB e devolve os pixels à página com o id do pedido.
async function lerQuadro(id, largura, altura) {
  captura ??= criarCaptura();
  captura.linear.setSize(largura, altura);
  captura.srgb.setSize(largura, altura);
  gerenciador.cadeia.desenhar(renderer, captura.linear);
  renderer.setRenderTarget(captura.srgb);
  captura.quadro.render(renderer);
  renderer.setRenderTarget(null);
  const pixels = await renderer.readRenderTargetPixelsAsync(captura.srgb, 0, 0, largura, altura);
  // No WebGL as linhas vêm de baixo para cima.
  self.postMessage({ tipo: 'captura', id, largura, altura, pixels, deBaixoParaCima: backend === 'webgl', linear: false }, [pixels.buffer]);
}

// Banco de comparação do mouse (B4, só ?debug): repete uma trilha do cursor,
// um ponto por 1/60 s, com o relógio andando exatamente 1/60 s por ponto (não
// depende da máquina nem de a aba estar na frente), e captura os quadros
// pedidos. pontos: [x, y] da tela visível, de 0 a 1 (y para baixo), ou null
// com o cursor fora; capturas: [{ quadro, id }], quadro = índice em pontos.
// O laço normal para enquanto isso, e o hero fica na tela.
// Com "trilha" ([secao, progresso] por quadro), o scroll também anda quadro a
// quadro: é o vídeo de uma seção (o ensaio da queda, B7), sem depender da
// mão de quem rola. Sem "pontos", o cursor fica fora.
let banco = null; // relógio do fim do último banco, até o laço normal usar
let gravando = false; // no meio de um banco, nem a aba que sai da frente nem a janela religam o laço normal
let filaDeBancos = Promise.resolve();
// Um banco por vez, e só depois da carga: o fim dela recomeçaria a entrada da cena no meio dele. Numa aba
// escondida a carga não acaba sozinha (só se desenha com ela à vista), e quem a encerra é o banco.
function pedirBanco(pedido) {
  filaDeBancos = filaDeBancos
    .then(async () => {
      while (!pronto || esquentando) {
        if (falhou) throw new Error('o render não começou');
        if (pronto && !visivel) terminarDeEsquentar();
        else await new Promise((ok) => setTimeout(ok, 50));
      }
      await rodarBanco(pedido);
    })
    .catch((erro) => self.postMessage({ tipo: 'erro', mensagem: `banco: ${erro?.message ?? erro}` }))
    // O que não saiu até aqui não sai mais: a página para de esperar.
    .then(() => self.postMessage({ tipo: 'banco-fim', ids: pedido.capturas.map(({ id }) => id) }));
}

async function rodarBanco({ pontos: pontosPedidos, trilha = null, capturas, largura, altura, instante = null, calmo = false }) {
  const pontos = pontosPedidos ?? (trilha ?? []).map(() => null);
  renderer.setAnimationLoop(null);
  gravando = true;
  const pedidos = new Map(capturas.map(({ quadro, id }) => [quadro, id]));
  tamanhoDaCaptura(largura, altura);
  gerenciador.zerarMouse();
  // Os mesmos números que a página calcula (scripts/pointer.js).
  const p = { x: 0, y: 0, vx: 0, vy: 0, velocidade: 0, dentro: false, toque: false, pressionado: false };
  let antes = null;
  const scroll = {
    ...estado.scroll,
    secao: 0,
    progressoSecao: 0,
    progressoSecoes: estado.scroll.progressoSecoes.map(() => 0),
    transicoes: estado.scroll.transicoes.map(() => 0),
  };
  // instante: o relógio em que a trilha começa, para várias levas saírem iguais.
  const retomar = ultimosSegundos + 0.5;
  let segundos = instante ?? retomar;
  try {
    for (let k = 0; k < pontos.length; k += 1) {
      segundos += 1 / 60;
      const ponto = pontos[k];
      if (ponto) {
        const x = ponto[0] * 2 - 1;
        const y = -(ponto[1] * 2 - 1);
        if (antes) {
          p.vx += ((x - antes[0]) * 60 - p.vx) * 0.25;
          p.vy += ((y - antes[1]) * 60 - p.vy) * 0.25;
        }
        p.x = x;
        p.y = y;
        p.dentro = true;
        antes = [x, y];
      } else {
        p.dentro = false;
        antes = null;
      }
      p.velocidade = Math.hypot(p.vx, p.vy);
      if (trilha?.[k]) {
        // O terceiro número, se houver: quanto da passagem para a seção seguinte já andou.
        const [secao, progresso, passagem = 0] = trilha[k];
        scroll.secao = secao;
        scroll.progressoSecao = progresso;
        scroll.progressoSecoes = scroll.progressoSecoes.map((_, i) => (i < secao ? 1 : i === secao ? progresso : 0));
        scroll.transicoes = scroll.transicoes.map((_, i) => (i < secao ? 1 : i === secao ? passagem : 0));
      }
      // O contador de quadros do three só anda no laço normal, que está parado
      // aqui; sem ele o brilho (o bloom se refaz uma vez por quadro) ficava o da
      // última captura, e sobrava um halo do que já tinha saído da tela.
      renderer._nodes?.nodeFrame?.update();
      gerenciador.desenhar(renderer, segundos, { ...estado, scroll, ponteiro: { ...p }, reduzirMovimento: false, calmo, banco: true, comeca: k === 0 });
      const id = pedidos.get(k);
      if (id !== undefined) await lerQuadro(id, largura, altura);
    }
  } finally {
    // O laço normal continua deste relógio, sem voltar no tempo.
    banco = Math.max(segundos, retomar);
    gravando = false;
    aplicarTamanho();
    aplicarVisibilidade();
  }
}

function aplicarTamanho() {
  const { largura, altura } = tamanho;
  temTamanho = largura > 0 && altura > 0;
  if (!temTamanho) return;
  const { tela, cena } = nivel.limites;
  const pixelRatio = Math.min(tamanho.pixelRatio, tela);

  // (Uma vez só: cada um dos dois, à parte, refazia o canvas.)
  renderer.setDrawingBufferSize(largura, altura, pixelRatio);
  gerenciador.redimensionar(largura, altura, pixelRatio, { densidadeDaCena: cena });
}

function enviarDebug(tempoMs) {
  quadrosDesdeDebug += 1;
  const passou = tempoMs - ultimoDebug;
  if (passou < 1000 / DEBUG_POR_SEGUNDO) return;

  self.postMessage({
    tipo: 'debug',
    estado,
    backend,
    cena: gerenciador.descricao,
    pos: gerenciador.cadeia.estado,
    cores: gerenciador.cores,
    opcoes: gerenciador.opcoes,
    medidas: gerenciador.medidas,
    nivel: nivel.atual,
    fps: (quadrosDesdeDebug * 1000) / passou,
  });
  quadrosDesdeDebug = 0;
  ultimoDebug = tempoMs;
}

// Quanto custa cada quadro (só ?debug, __medicao.custo): o intervalo entre quadros, o
// tempo do worker montando o desenho e o da placa desenhando, em ms, por uns segundos.
let custo = null;
function medirCusto(tempoMs, desenho) {
  const c = custo;
  if (c.antes !== null) c.intervalos.push(tempoMs - c.antes);
  c.antes = tempoMs;
  c.worker.push(desenho);
  c.chamadas = renderer.info.render.drawCalls;
  c.triangulos = renderer.info.render.triangles;
  if (!c.lendo) {
    c.lendo = true;
    renderer
      .resolveTimestampsAsync('render')
      .then((ms) => ms > 0 && c.placa.push(ms))
      .catch(() => {})
      .finally(() => (c.lendo = false));
  }
  if (tempoMs < c.ate) return;
  const { id, intervalos, worker, placa, chamadas, triangulos } = c;
  custo = null;
  self.postMessage({ tipo: 'custo', id, nivel: nivel.atual, medidaDaPlaca, intervalos, worker, placa, chamadas, triangulos, ritmo: ritmo.estado, pixels: renderer.domElement ? [renderer.domElement.width, renderer.domElement.height] : null });
}

// O último relógio desenhado (o banco de comparação continua dele) e quanto
// o relógio das cenas está à frente do relógio real depois de um banco.
let ultimosSegundos = 0;
let avanco = 0;
let historia = null; // a das pílulas: o que a página já sabe

const AINDA_NAO = { frase: false, some: 0.15, assenta: false };
function contarHistoria() {
  // Atrás do preloader ela não conta: depois do aquecimento, começa de novo.
  const nova = gerenciador.historia && esquentando ? AINDA_NAO : gerenciador.historia;
  if (!nova && !historia) return;
  if (nova && historia && nova.frase === historia.frase && nova.some === historia.some && nova.assenta === historia.assenta) return;
  historia = nova && { ...nova };
  self.postMessage({ tipo: 'historia', historia });
}

// O que a página precisa saber da escolha de uma pílula (scripts/escolha.js): onde estão as mãos e em que pé ela está.
// A volta ao começo: espera a rolagem da página chegar ao que se desenha, recomeça a abertura e avisa no quadro seguinte.
let voltando = false;
function avisarDoComeco({ scroll }) {
  if (voltando === 'desenhou') {
    voltando = false;
    self.postMessage({ tipo: 'comecou' });
  } else if ((scroll.telas ?? 0) < 0.01) {
    voltando = 'desenhou';
    ritmo.acordar();
    gerenciador.voltarAoComeco();
  }
}

let escolha = { maos: null, fase: null };
let maosEm = 0;
function contarEscolha(tempoMs) {
  const fase = gerenciador.faseDaEscolha;
  let { maos } = escolha;
  if (esquentando || !gerenciador.maosProntas()) maos = null;
  else if (!maos || tempoMs - maosEm > 500) {
    // (Elas quase não saem do lugar: duas vezes por segundo bastam.)
    maosEm = tempoMs;
    const agora = gerenciador.maosNaTela();
    const mudou = !maos || ['R', 'L'].some((lado) => agora[lado].some((x, i) => Math.abs(x - maos[lado][i]) > 0.006));
    if (mudou) maos = { R: [...agora.R], L: [...agora.L] };
  }
  if (maos === escolha.maos && fase === escolha.fase) return;
  escolha = { maos, fase };
  self.postMessage({ tipo: 'escolha', ...escolha });
}

// Num aparelho leve, atrás do preloader: quanto a placa leva no quadro mais pesado do começo do site (a passagem do hero
// para os projetos, com as duas cenas), e daí o nível de qualidade e se 60 quadros por segundo cabem. O tempo se mede
// pedindo um ponto da imagem de volta: a placa só o entrega quando termina o quadro. (Conta junto o worker montando o
// desenho: a placa começa no meio, e não dá para separar. Por isso um nível só fica se ajudou.)
const PASSAGEM = { indice: 0, t: 0.4 };
const CABE_EM_60 = 13; // ms (a passagem é o quadro mais pesado do começo: com um pouco mais que isto, o resto ainda cabe)
const AJUDOU = 0.9; // descer tem de tirar ao menos isto do tempo, senão não é a placa que está pesada
function escolherNivel(segundos) {
  const { gl, state } = renderer.backend;
  if (!APARELHO.leve || !gl || nivel.preso) return;
  const ponto = new Uint8Array(4);
  const medir = () => {
    let menor = Infinity;
    // (Os primeiros saem com a placa ainda acordando, e o tamanho novo se refaz neles.)
    for (let k = 0; k < 5; k += 1) {
      const comecou = performance.now();
      renderer._nodes?.nodeFrame?.update();
      gerenciador.desenharPassagem(renderer, segundos, estado, PASSAGEM);
      state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, ponto);
      const levou = performance.now() - comecou;
      if (k > 1) menor = Math.min(menor, levou);
      if (k > 1 && levou > 200) break;
    }
    return menor;
  };
  medir(); // (a placa acorda)
  let levou = medir();
  // (Com ?debug só mede: as capturas e as comparações não podem mudar de nível.)
  while (!debug && levou > QUADRO_CABE) {
    const antes = nivel.atual;
    if (!nivel.descer(tamanho.pixelRatio)) break;
    aplicarTamanho();
    const agora = medir();
    if (agora > levou * AJUDOU) {
      nivel.voltar(antes);
      aplicarTamanho();
      break;
    }
    levou = agora;
  }
  if (levou > CABE_EM_60) ritmo.ficarEm30();
  medidaDaPlaca = levou;
  compasso?.mirar(levou);
}
let medidaDaPlaca = null;
// O tamanho novo se aplica no começo do quadro seguinte: mudar o canvas apaga o que está nele.
let trocouDeNivel = false;
let mudouDeTamanho = false;

let levouAntes; // ms do worker no quadro anterior
function desenhar(tempoMs) {
  if (!temTamanho || !estado) return;
  // Esquentando, todos: é a conta de que a placa já está no passo.
  if (!ritmo.vez(tempoMs, estado, levouAntes) && !esquentando && pedidoCaptura === null && !mudouDeTamanho) return;
  if (esquentando?.passos && !esquentando.percorreu) {
    percorrerMaisUm();
    return;
  }

  if (banco) {
    avanco = Math.max(avanco, banco - tempoMs / 1000);
    banco = null;
  }
  const segundos = tempoMs / 1000 + avanco;
  ultimosSegundos = segundos;
  if (trocouDeNivel || mudouDeTamanho) {
    ritmo.acordar(tempoMs); // (o quadro que refaz os alvos é longo, e não é a placa que está atrasando)
    trocouDeNivel = mudouDeTamanho = false;
    aplicarTamanho();
  }
  const comecou = performance.now();
  const visto = amostra.em(performance.timeOrigin + tempoMs) ?? estado;
  gerenciador.desenhar(renderer, segundos, visto);
  const levou = performance.now() - comecou;
  levouAntes = levou;
  contarHistoria();
  contarEscolha(tempoMs);
  if (voltando) avisarDoComeco(visto);
  if (custo) medirCusto(tempoMs, levou);
  if (esquentando) {
    // (Depois do primeiro quadro: já há tamanho e relógio.)
    if (esquentando.passos) esquentar(tempoMs);
    else esquentando.passos = gerenciador.percorrer(renderer, segundos, estado);
  }
  // Com ?debug não mede: o painel roda devagar escondido, e as capturas param o
  // laço. O nível fica no que ?nivel pedir.
  if (!debug && !esquentando && nivel.medir(tempoMs / 1000, tamanho.pixelRatio)) trocouDeNivel = true;

  if (pedidoCaptura !== null) {
    const pedido = pedidoCaptura;
    pedidoCaptura = null;
    capturar(pedido, segundos).catch((erro) => self.postMessage({ tipo: 'erro', mensagem: `captura: ${erro?.message ?? erro}` }));
  }

  if (debug) enviarDebug(tempoMs);
}

function aplicarVisibilidade() {
  if (gravando) return;
  renderer.setAnimationLoop(visivel ? desenhar : null);
  // Numa aba escondida não se desenha: espera ela aparecer, com o preloader na tela.
  if (esquentando) {
    clearTimeout(esquentando.limite);
    if (visivel && esquentando.percorreu) esquentando.limite = setTimeout(terminarDeEsquentar, ESQUENTAR.maximo);
  }
}

// No WebGL, o three (r187) esquece os framebuffers e as amostras de um alvo que muda de tamanho, e o que está preso neles
// não se apaga: a cada mudança ficavam de 90 a 180 MB na placa até o coletor de lixo passar. No WebGPU isto não existe.
function apagarOsAlvosInteiros(placa) {
  if (!placa.textureUtils?.deallocateRenderBuffers) return;
  const apagar = placa.delete.bind(placa);
  placa.delete = (objeto) => {
    if (objeto?.isRenderTarget) placa.textureUtils.deallocateRenderBuffers(objeto);
    return apagar(objeto);
  };
}

async function iniciar({
  canvas,
  debug: comDebug,
  leve,
  relogioSolto,
  quedas,
  forcarWebGL,
  lento,
  semCache,
  nivel: nivelPedido,
  secoes,
  cores,
  estado: estadoInicial,
  visivel: v,
  ...tamanhoInicial
}) {
  debug = comDebug;
  estado = estadoInicial;
  visivel = v;
  tamanho ??= tamanhoInicial;
  APARELHO.leve = leve;
  if (leve) amostra = criarAmostraLeve();
  if (relogioSolto) seguirATela((compasso = criarCompasso()));
  nivel = criarNivel({ leve, quedas });
  ritmo = criarRitmo({ leve });
  if (leve) {
    partes = PARTES_LEVES;
    Object.assign(ESQUENTAR, ESQUENTAR_LEVE);
  }
  if (nivelPedido !== null && nivelPedido !== undefined) nivel.prender(nivelPedido);

  // forcarWebGL (?webgl na URL): testa a reserva mesmo onde há WebGPU.
  renderer = new THREE.WebGPURenderer({
    canvas,
    // Na tela só chega um quadro já pronto (a fila do pós): as bordas são suavizadas
    // antes, nos alvos das cenas (scenes/gerenciador.js). Suavizar de novo aqui custava
    // um alvo quatro vezes maior e não mudava nada.
    antialias: false,
    // Nem profundidade: são quadros de tela cheia. (As cenas têm a delas, nos alvos. Só no WebGL: no WebGPU o three
    // compilaria as cenas sem ela, e tudo nasceria de novo no primeiro desenho.)
    depth: !forcarWebGL && Boolean(self.navigator?.gpu),
    forceWebGL: Boolean(forcarWebGL),
    trackTimestamp: debug, // o tempo da placa, para __medicao.custo
  });
  // Num aparelho leve, a última passada do pós já escreve em sRGB (pos/cadeia.js). Sem isto o three desenha a tela
  // inteira mais uma vez, num alvo só para converter.
  if (leve) renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  // A placa pode cair com o site aberto (o aparelho que volta do repouso, o driver que
  // reinicia): a cena ficava num quadro parado ou em branco para sempre. A página é
  // avisada e se recompõe (scripts/render-bridge.js).
  renderer.onDeviceLost = ({ api, message }) => {
    renderer.setAnimationLoop(null);
    self.postMessage({ tipo: 'perdeu', mensagem: `${api}: ${message}` });
  };
  await renderer.init();
  backend = renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl';
  apagarOsAlvosInteiros(renderer.backend);

  // Progresso de 0 a 1 para a barra do preloader (a página só desenha).
  const avisarCarga = (fracao) => self.postMessage({ tipo: 'carga', progresso: fracao });
  // Os arquivos que só servem para comparar no painel ficam fora da carga sem
  // ?debug.
  // Nem os de uma cena que não está no site (as pílulas, que só entram com ?pilulas).
  // E o que há numa versão menor para um aparelho leve vai nela.
  const lista = RECURSOS.filter((recurso) => (debug || !recurso.soDebug) && (!recurso.cena || secoes.includes(recurso.cena))).map(
    (recurso) => (leve ? { ...recurso, ...recurso.leve } : recurso),
  );
  const recursos = await carregarRecursos(lista, {
    renderer,
    lento,
    semCache,
    aoProgredir: (fracao) => avisarCarga(fracao * partes.arquivos),
  });

  // Com ?debug, o diagnóstico de cada glTF (objetos, malhas, ossos, clipes) no
  // console do worker, para nunca inventar um nome (docs/animation/rigging-conventions.md).
  if (debug) {
    const { resumirGLTF } = await import('./animacao/diagnostico.js');
    for (const [nome, recurso] of Object.entries(recursos)) {
      if (recurso?.scene) console.log(resumirGLTF(recurso, nome));
    }
  }

  gerenciador = criarGerenciador(secoes, recursos, cores);
  aplicarTamanho();
  await gerenciador.compilar(renderer, (fracao) => avisarCarga(partes.arquivos + fracao * partes.compila));
  // Só desenha depois de compilar: desenhar e compilar ao mesmo tempo
  // confunde o renderer.
  pronto = true;
  esquentando = { antes: null, seguidos: 0, entregas: 0, esperando: false, limite: 0, passos: null, percorreu: false, sinal: null };
  aplicarVisibilidade();
}

// Cada cena desenhada pela primeira vez, uma por quadro: numa tarefa só, eram segundos sem dar notícia à página.
function percorrerMaisUm() {
  const { value: andou, done: acabou } = esquentando.passos.next();
  if (!acabou) {
    const { arquivos, compila } = partes;
    self.postMessage({ tipo: 'carga', progresso: arquivos + compila + andou * (1 - arquivos - compila) });
    return;
  }
  esquentando.percorreu = true;
  aplicarVisibilidade();
}

function terminarDeEsquentar() {
  if (!esquentando) return;
  clearTimeout(esquentando.limite);
  esquentando.passos?.return(); // (o banco de uma aba escondida pode vir no meio deles)
  esquentando = null;
  escolherNivel(ultimosSegundos);
  soltarImagens();
  ritmo.acordar();
  gerenciador.reiniciarIntro();
  self.postMessage({ tipo: 'pronto', backend });
  gerenciador.depoisDaCarga((textura) => renderer.initTexture(textura));
}

function esquentar(tempoMs) {
  const e = esquentando;
  e.seguidos = e.antes !== null && tempoMs - e.antes < ESQUENTAR.quadro ? e.seguidos + 1 : 0;
  e.antes = tempoMs;
  const fila = renderer.backend.device?.queue;
  const { gl } = renderer.backend;
  const conta = (entregou) => (e.entregas = performance.now() - entregou < ESQUENTAR.placa ? e.entregas + 1 : 0);
  if (fila && !e.esperando) {
    e.esperando = true;
    const entregou = performance.now();
    fila.onSubmittedWorkDone().then(() => {
      e.esperando = false;
      conta(entregou);
    });
  } else if (gl?.fenceSync) {
    // No WebGL, um sinal na fila da placa, lido nos quadros seguintes.
    if (e.sinal && gl.getSyncParameter(e.sinal.marca, gl.SYNC_STATUS) === gl.SIGNALED) {
      conta(e.sinal.entregou);
      gl.deleteSync(e.sinal.marca);
      e.sinal = null;
    }
    if (!e.sinal) {
      e.sinal = { marca: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), entregou: performance.now() };
      gl.flush();
    }
  }
  if (e.seguidos >= ESQUENTAR.seguidos && ((!fila && !gl?.fenceSync) || e.entregas >= ESQUENTAR.entregas)) terminarDeEsquentar();
}

self.addEventListener('message', ({ data }) => {
  if (data.tipo === 'iniciar') {
    iniciar(data).catch((erro) => {
      falhou = true;
      self.postMessage({ tipo: 'erro', mensagem: String(erro?.message ?? erro) });
    });
    return;
  }

  if (data.tipo === 'estado') {
    estado = data.estado;
    amostra.receber(estado, data.quando);
    compasso?.receber(data.quando);
    return;
  }

  // As pílulas (scripts/escolha.js).
  if (data.tipo === 'pilula') {
    if (data.aponta !== undefined) gerenciador?.apontarPilula(data.aponta);
    if (data.escolhe) gerenciador?.escolherPilula(data.escolhe);
    if (data.desiste) gerenciador?.desistirDaPilula(data.deTodoJeito);
    return;
  }

  if (data.tipo === 'visibilidade') {
    visivel = data.visivel;
    if (pronto) aplicarVisibilidade();
    return;
  }

  // Liga ou desliga um passo do pós-processamento (painel ?debug).
  if (data.tipo === 'pos') {
    gerenciador?.cadeia.ligar(data.nome, data.ligado);
    return;
  }

  // Finge que a placa caiu, para testar a volta (só com ?debug).
  if (data.tipo === 'perder') {
    if (debug) renderer?.onDeviceLost({ api: 'teste', message: 'pedido pelo ?debug' });
    return;
  }

  // Mede o custo dos quadros (só ?debug).
  if (data.tipo === 'custo') {
    custo = { id: data.id, ate: performance.now() + data.segundos * 1000, antes: null, intervalos: [], worker: [], placa: [], lendo: false };
    return;
  }

  // De volta ao começo do site (scripts/recomeco.js), por trás do preto: a abertura toca de novo. A página acende quando
  // o primeiro quadro dela já saiu.
  if (data.tipo === 'comeco') {
    voltando = pronto;
    if (!pronto) self.postMessage({ tipo: 'comecou' });
    return;
  }

  // Repete a introdução do hero (painel ?debug).
  if (data.tipo === 'intro') {
    gerenciador?.reiniciarIntro();
    return;
  }

  // Troca a paleta de uma seção (painel ?debug).
  if (data.tipo === 'cores') {
    gerenciador?.pintarSecao(data.secao, data.paleta);
    return;
  }

  // Troca uma opção de teste de uma cena (painel ?debug).
  if (data.tipo === 'opcoes') {
    gerenciador?.ajustarCena(data.cena, data.opcoes);
    return;
  }

  // Um clique na página: se caiu no projeto de frente, a página abre a sala.
  if (data.tipo === 'clique') {
    const indice = gerenciador?.clicar(data.x, data.y) ?? -1;
    if (indice >= 0) self.postMessage({ tipo: 'projetoClicado', indice });
    return;
  }

  // Fixa (ou solta, com opcoes null) a câmera de uma seção: banco de comparação.
  if (data.tipo === 'camera') {
    gerenciador?.fixarCamera(data.indice, data.opcoes);
    return;
  }

  // Fixa (ou solta, com angulos null) a pose dos braços: banco de comparação.
  if (data.tipo === 'pose') {
    gerenciador?.fixarPose(data.indice, data.angulos, data.opcoes);
    return;
  }

  if (data.tipo === 'banco') {
    pedirBanco(data);
    return;
  }

  if (data.tipo === 'capturar') {
    pedidoCaptura = { id: data.id, largura: data.largura, altura: data.altura, parado: data.parado, intro: data.intro, instante: data.instante, lado: data.lado };
    return;
  }

  if (data.tipo === 'redimensionar') {
    const { largura, altura, pixelRatio } = data;
    // (O mesmo tamanho de novo não refaz nada: cada vez são uns 200 MB de imagem.)
    if (tamanho && largura === tamanho.largura && altura === tamanho.altura && pixelRatio === tamanho.pixelRatio) return;
    tamanho = { largura, altura, pixelRatio };
    maosEm = -Infinity; // (as mãos mudam de lugar na tela: a página tem de saber já)
    // (Mudar o tamanho apaga o canvas, e a tela piscava até o quadro seguinte: ele muda no começo dele. A primeira
    // medida, de uma página que abriu escondida, vale já: sem tamanho não se desenha.)
    if (!gerenciador || gravando) return;
    if (temTamanho) mudouDeTamanho = true;
    else aplicarTamanho();
  }
});
