// Roda no worker: dona do renderer, da cena e do laço de desenho.
// O WebGPURenderer cai sozinho para WebGL 2 quando não há WebGPU.

import * as THREE from 'three/webgpu';
import { texture, sRGBTransferOETF } from 'three/tsl';
import { criarGerenciador } from './scenes/gerenciador.js';
import { carregarRecursos } from './carga.js';
import { RECURSOS } from './recursos.js';
import { criarNivel } from './nivel.js';

// Parte da barra do preloader para os arquivos; o resto é a compilação dos
// shaders, que também faz esperar.
const PARTE_ARQUIVOS = 0.9;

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
// A qualidade do desenho, que desce num aparelho lento (nivel.js).
const nivel = criarNivel();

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
async function capturar({ id, largura: l, altura: a, parado, intro, instante }, agora) {
  const fixo = l > 0 && a > 0;
  const largura = fixo ? l : tamanho.largura;
  const altura = fixo ? a : tamanho.altura;
  const segundos = instante ?? agora;
  // Com intro (segundos), o hero desenha esse instante da introdução.
  if (intro !== undefined) gerenciador.irParaIntro(intro, segundos);
  if (fixo) tamanhoDaCaptura(largura, altura);
  if (fixo || instante !== undefined) {
    gerenciador.desenhar(renderer, segundos, parado ? { ...estado, reduzirMovimento: true } : estado);
  }
  const ler = lerQuadro(id, largura, altura);
  if (fixo) aplicarTamanho();
  await ler;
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
async function rodarBanco({ pontos: pontosPedidos, trilha = null, capturas, largura, altura }) {
  const pontos = pontosPedidos ?? (trilha ?? []).map(() => null);
  renderer.setAnimationLoop(null);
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
  let segundos = ultimosSegundos + 0.5;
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
        const [secao, progresso] = trilha[k];
        scroll.secao = secao;
        scroll.progressoSecao = progresso;
        scroll.progressoSecoes = scroll.progressoSecoes.map((_, i) => (i < secao ? 1 : i === secao ? progresso : 0));
        scroll.transicoes = scroll.transicoes.map((_, i) => (i < secao ? 1 : 0));
      }
      // O contador de quadros do three só anda no laço normal, que está parado
      // aqui; sem ele o brilho (o bloom se refaz uma vez por quadro) ficava o da
      // última captura, e sobrava um halo do que já tinha saído da tela.
      renderer._nodes?.nodeFrame?.update();
      gerenciador.desenhar(renderer, segundos, { ...estado, scroll, ponteiro: { ...p }, reduzirMovimento: false, banco: true });
      const id = pedidos.get(k);
      if (id !== undefined) await lerQuadro(id, largura, altura);
    }
  } finally {
    // O laço normal continua deste relógio, sem voltar no tempo.
    banco = segundos;
    aplicarTamanho();
    aplicarVisibilidade();
    self.postMessage({ tipo: 'banco-fim' });
  }
}

function aplicarTamanho() {
  const { largura, altura } = tamanho;
  temTamanho = largura > 0 && altura > 0;
  if (!temTamanho) return;
  const { tela, cena } = nivel.limites;
  const pixelRatio = Math.min(tamanho.pixelRatio, tela);

  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(largura, altura, false);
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

// O último relógio desenhado (o banco de comparação continua dele) e quanto
// o relógio das cenas está à frente do relógio real depois de um banco.
let ultimosSegundos = 0;
let avanco = 0;

function desenhar(tempoMs) {
  if (!temTamanho || !estado) return;

  if (banco) {
    avanco = Math.max(avanco, banco - tempoMs / 1000);
    banco = null;
  }
  const segundos = tempoMs / 1000 + avanco;
  ultimosSegundos = segundos;
  gerenciador.desenhar(renderer, segundos, estado);
  // Com ?debug não mede: o painel roda devagar escondido, e as capturas param o
  // laço. O nível fica no que ?nivel pedir.
  if (!debug && nivel.medir(tempoMs / 1000, tamanho.pixelRatio)) aplicarTamanho();

  if (pedidoCaptura !== null) {
    const pedido = pedidoCaptura;
    pedidoCaptura = null;
    capturar(pedido, segundos).catch((erro) => self.postMessage({ tipo: 'erro', mensagem: `captura: ${erro?.message ?? erro}` }));
  }

  if (debug) enviarDebug(tempoMs);
}

function aplicarVisibilidade() {
  renderer.setAnimationLoop(visivel ? desenhar : null);
}

async function iniciar({
  canvas,
  debug: comDebug,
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
  if (nivelPedido !== null && nivelPedido !== undefined) nivel.prender(nivelPedido);

  // forcarWebGL (?webgl na URL): testa a reserva mesmo onde há WebGPU.
  renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: Boolean(forcarWebGL) });
  await renderer.init();
  backend = renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl';

  // Progresso de 0 a 1 para a barra do preloader (a página só desenha).
  const avisarCarga = (fracao) => self.postMessage({ tipo: 'carga', progresso: fracao });
  // Os arquivos que só servem para comparar no painel ficam fora da carga sem
  // ?debug.
  const lista = RECURSOS.filter((recurso) => debug || !recurso.soDebug);
  const recursos = await carregarRecursos(lista, {
    renderer,
    lento,
    semCache,
    aoProgredir: (fracao) => avisarCarga(fracao * PARTE_ARQUIVOS),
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
  await gerenciador.compilar(renderer, (fracao) => avisarCarga(PARTE_ARQUIVOS + fracao * (1 - PARTE_ARQUIVOS)));
  // Só desenha depois de compilar: desenhar e compilar ao mesmo tempo
  // confunde o renderer.
  pronto = true;
  aplicarVisibilidade();

  self.postMessage({ tipo: 'pronto', backend });
}

self.addEventListener('message', ({ data }) => {
  if (data.tipo === 'iniciar') {
    iniciar(data).catch((erro) => {
      self.postMessage({ tipo: 'erro', mensagem: String(erro?.message ?? erro) });
    });
    return;
  }

  if (data.tipo === 'estado') {
    estado = data.estado;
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
    if (pronto) rodarBanco(data).catch((erro) => self.postMessage({ tipo: 'erro', mensagem: `banco: ${erro?.message ?? erro}` }));
    return;
  }

  if (data.tipo === 'capturar') {
    pedidoCaptura = { id: data.id, largura: data.largura, altura: data.altura, parado: data.parado, intro: data.intro, instante: data.instante };
    return;
  }

  if (data.tipo === 'redimensionar') {
    tamanho = { largura: data.largura, altura: data.altura, pixelRatio: data.pixelRatio };
    if (gerenciador) aplicarTamanho();
  }
});
