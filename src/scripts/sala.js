// A sala do projeto, como no original (gravacao projetos.mp4): um clique no painel do centro abre o portal até ela. O
// worker diz se o clique caiu no painel (render/scenes/projetos.js → "projetoClicado") e a desenha
// (render/projetos/sala.js); a página trava o scroll e mostra por cima o nome, o resumo, a função e as miniaturas (.sala,
// em pages/index.astro).
//
// Dentro dela, rolar passa as fotos (pedido do Braga, 2026-12-24; antes, rolar fechava). A foto em que se para vira a
// capa do projeto: "estado.capas" guarda o número dela, que vai ao worker a cada quadro. Ele não volta a 0 depois da
// última: elas dão a volta. Um clique na do meio a amplia (as telas de dentro do projeto se leem assim), e outro a põe no
// lugar; arrastar, com o mouse ou o dedo, leva a fila junto. Fecha no "FECHAR" ou no Esc.

import { estado } from './store.js';
import { leve } from './aparelho.js';
import { pausarScroll, retomarScroll, naPaginaInicial, secaoAtual, alturaDaTela, irAoEncaixe } from './scroll.js';

const DURACAO_PORTAL = 500; // ms, o mesmo do worker
const LISTA_VOLTA = 330; // ms depois de fechar: o painel já saiu de cima da lista
const ESPERA_ROLAR = 350; // ms depois de abrir em que rolar ainda não passa a foto (o resto da rolagem de quem chegou)
// A roda do mouse anda uma foto por estalo; o touchpad, que manda muitos passos miúdos, leva a fila junto e, quando para,
// ela vai à foto mais perto no sentido em que ia.
const ESTALO = 60; // px de um passo de roda
const POR_FOTO = 460; // px de touchpad
const PAROU = 130; // ms sem rolar
const VAI = 0.1; // de uma foto: daqui em diante, soltar leva à seguinte
const ARREPENDEU = 0.04; // de uma foto, no sentido contrário: quem volta atrás fica na que estava
const NA_FRENTE = 2; // quantas fotos a roda pode pedir de uma vez; depois delas, uma a cada CADA_FOTO
const CADA_FOTO = 210; // ms
const VOLTOU = 0.25; // de uma foto: quem vem voltando só passa da que está no meio depois disto
const ARRASTO = 8; // px: menos que isso é um clique
const ESPERA_AMPLIAR = 500; // ms depois de abrir: o segundo clique de um clique duplo no painel não amplia a foto

let salas = [];
let abertaEm = 0;
let fechando = null;
let voltando = null;

function procurarSalas() {
  salas = [...document.querySelectorAll('[data-sala]')];
  if (estado.projetoAberto >= 0) fechar({ imediato: true });
  salas.forEach((sala) => marcarFoto(Number(sala.dataset.sala)));
}

const salaDe = (indice) => salas.find((sala) => Number(sala.dataset.sala) === indice);
const fotosDe = (indice) => salaDe(indice)?.querySelectorAll('[data-foto]') ?? [];

function mostrar(indice) {
  salas.forEach((sala) => {
    const ativa = Number(sala.dataset.sala) === indice;
    sala.toggleAttribute('data-ativa', ativa);
    sala.setAttribute('aria-hidden', String(!ativa));
  });
}

function abrir(indice) {
  if (estado.projetoAberto >= 0 || !salas.length) return;
  clearTimeout(fechando);
  clearTimeout(voltando);
  estado.projetoAberto = indice;
  abertaEm = performance.now();
  parada = estado.capas[indice] ?? 0;
  ia = 0;
  ponta = parada;
  estado.capas[indice] = parada;
  arrastou = false;
  pausarScroll('sala');
  document.documentElement.dataset.sala = 'aberta';
  mostrar(indice);
  // O foco vai para a sala, e o Tab seguinte, para o FECHAR: direto no botão, ele
  // aparecia marcado mesmo para quem usa o mouse.
  salaDe(indice)?.focus({ preventScroll: true });
}

function fechar({ imediato = false } = {}) {
  if (estado.projetoAberto < 0) return;
  assentar();
  if (dedo) arrastou = true; // (fechou com o botão apertado: soltá-lo em cima do painel reabria a sala)
  dedo = null;
  ampliar(false);
  estado.projetoAberto = -1;
  const { dataset } = document.documentElement;
  clearTimeout(voltando);
  if (imediato) delete dataset.sala;
  else {
    dataset.sala = 'fechando';
    voltando = setTimeout(() => delete dataset.sala, LISTA_VOLTA);
  }
  mostrar(-1);
  // O scroll só volta quando o painel terminou de encolher. No dedo, já: o arrasto que começava antes disso morria
  // inteiro, e a página parecia travada.
  clearTimeout(fechando);
  if (imediato || leve) retomarScroll('sala');
  else fechando = setTimeout(() => retomarScroll('sala'), DURACAO_PORTAL);
}

// Um passo para trás: da foto ampliada à sala, e da sala à lista.
const sair = () => (estado.salaMaior ? ampliar(false) : fechar());

// Fecha na hora: um link do topo ou do menu leva a página para outro lugar.
// (Também se ela acabou de fechar e a rolagem ainda esperava o painel encolher.)
export function fecharSala() {
  fechar({ imediato: true });
  clearTimeout(fechando);
  retomarScroll('sala');
}

// O carrossel: a foto pedida do projeto aberto. "parada" é a última em que ele assentou.
let parada = 0;
let ia = 0; // o sentido em que a fila vai (−1, 0 ou 1), e até onde ela foi nele
let ponta = 0;
let parando = null;
let miudo = false; // esta rolagem é de touchpad
let rolouEm = -Infinity;

const aberto = () => estado.projetoAberto;
const pedida = () => estado.capas[aberto()] ?? 0;

// A miniatura da foto do meio, e o que se lê dela.
function marcarFoto(indice) {
  const fotos = fotosDe(indice);
  if (!fotos.length) return;
  const n = Math.round(estado.capas[indice] ?? 0);
  const atual = ((n % fotos.length) + fotos.length) % fotos.length;
  fotos.forEach((foto, i) => foto.setAttribute('aria-current', String(i === atual)));
  const legenda = fotos[atual].getAttribute('aria-label');
  salaDe(indice).querySelectorAll('[data-legenda]').forEach((texto) => {
    // (Os dois pontos da Doto quase somem: à vista, o ">" do FECHAR.)
    const escrita = texto.hasAttribute('aria-live') ? legenda : legenda.replace(': ', ' > ');
    if (texto.textContent !== escrita) texto.textContent = escrita;
  });
}

// A foto do meio, quase da tela inteira, e de volta. O texto sai da frente (.sala, em global.css).
function ampliar(maior) {
  estado.salaMaior = maior;
  document.documentElement.toggleAttribute('data-sala-maior', maior);
  salaDe(aberto())?.querySelector('.sala__maior')?.setAttribute('aria-label', maior ? 'Voltar ao tamanho normal' : 'Ampliar a foto');
}

function pedir(foto) {
  // (Quem já passou uma foto não precisa mais da dica.)
  if (Math.round(foto) !== Math.round(pedida())) document.documentElement.dataset.passouFoto = '';
  const andou = foto - ponta;
  if (andou * ia > 0 || Math.abs(andou) > ARREPENDEU) {
    ia = Math.sign(andou);
    ponta = foto;
  }
  estado.capas[aberto()] = foto;
  marcarFoto(aberto());
}

function irPara(foto) {
  clearTimeout(parando);
  parando = null;
  parada = Math.round(foto);
  pedir(parada);
  ia = 0;
  ponta = parada;
}

// Quem parou no meio do caminho vai à foto seguinte, no sentido em que ia; quem passou um pouco de uma foto e voltou
// para o meio dela fica nela.
function assentar() {
  if (parando === null) return;
  const foto = pedida();
  const deixada = ia > 0 ? Math.floor(foto) : ia < 0 ? Math.ceil(foto) : Math.round(foto);
  const folga = Math.sign(foto - parada) === ia ? VAI : VOLTOU;
  irPara(Math.abs(foto - deixada) > folga ? deixada + ia : deixada);
}

function assentarLogo(ms = PAROU) {
  clearTimeout(parando);
  parando = setTimeout(assentar, ms);
}

const salaPronta = () => aberto() >= 0 && performance.now() - abertaEm >= ESPERA_ROLAR && !menuNaTela();
const menuNaTela = () => document.getElementById('menu')?.hidden === false;

function aoRolar({ deltaX, deltaY, deltaMode, timeStamp, ctrlKey }) {
  if (ctrlKey || dedo?.eixo) return; // o zoom do navegador, ou a fila já na mão de alguém
  if (!salaPronta()) {
    rolouEm = -Infinity; // o que vier depois da espera é uma rolagem nova
    return;
  }
  const novo = timeStamp - rolouEm > PAROU;
  rolouEm = timeStamp;
  const bruto = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
  if (!bruto) return;
  const px = bruto * (deltaMode === 1 ? 40 : deltaMode === 2 ? 800 : 1);
  if (novo) miudo = Math.abs(px) < ESTALO;
  if (miudo) {
    pedir(pedida() + px / POR_FOTO);
    assentarLogo();
    return;
  }
  if (Math.abs(px) < ESTALO) return;
  // (A roda girada depressa não deixa uma fila de fotos para passar depois que ela para.)
  passar(Math.sign(px), timeStamp);
}

let fichas = NA_FRENTE;
let fichasEm = 0;
function passar(sentido, agora, naFrente = NA_FRENTE) {
  assentar();
  if (agora < Infinity) {
    fichas = Math.min(naFrente, fichas + (agora - fichasEm) / CADA_FOTO);
    fichasEm = agora;
    if (fichas < 1) return;
    fichas -= 1;
  }
  irPara(parada + sentido);
}

// O teclado: as setas, e o que rola a página.
const TECLAS = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 };

function aoTeclar(evento) {
  if (aberto() < 0 || menuNaTela()) return;
  if (evento.key === 'Escape') return evento.repeat ? undefined : sair();
  // (Segurar o Enter num botão clicava sem parar: ampliava e voltava.)
  if (evento.repeat && (evento.key === 'Enter' || evento.key === ' ')) return evento.preventDefault();
  const quantas = fotosDe(aberto()).length;
  if (!quantas || evento.ctrlKey || evento.altKey || evento.metaKey) return;
  assentar();
  // (Segurar a tecla passa as fotos num ritmo só.)
  if (evento.key in TECLAS) passar(TECLAS[evento.key], evento.repeat ? evento.timeStamp : Infinity, 1);
  else if (evento.key === 'Home') irParaDaVez(0, quantas);
  else if (evento.key === 'End') irParaDaVez(quantas - 1, quantas);
  else return;
  evento.preventDefault();
}

// À foto i, pelo lado mais curto.
function irParaDaVez(i, quantas) {
  const d = i - (((parada % quantas) + quantas) % quantas);
  irPara(parada + (Math.abs(d) > quantas / 2 ? d - Math.sign(d) * quantas : d));
}

// O dedo leva a fila junto, para o lado ou para cima; soltar assenta. O mouse também, com o botão apertado.
let dedo = null;
let arrastou = false; // o clique que vem no fim de um arrasto do mouse não é um clique
function pegar({ clientX, clientY }) {
  // De uma foto à seguinte, na tela: a largura da do meio e o vão (render/projetos/sala.js, ARCO).
  const passo = salaDe(aberto()).querySelector('.sala__maior').offsetWidth * 1.16;
  dedo = { x: clientX, y: clientY, de: pedida(), eixo: null, passo };
}
function levar({ clientX, clientY }) {
  if (!dedo || !salaPronta()) return;
  const dx = dedo.x - clientX;
  const dy = dedo.y - clientY;
  if (!dedo.eixo && Math.max(Math.abs(dx), Math.abs(dy)) > ARRASTO) dedo.eixo = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
  if (!dedo.eixo) return;
  pedir(dedo.de + (dedo.eixo === 'x' ? dx : dy) / dedo.passo);
  clearTimeout(parando);
  parando = 0; // no meio do caminho, sem hora para assentar
}
function aoSoltar() {
  if (dedo?.eixo) assentar();
  dedo = null;
}
function aoTocar({ touches }) {
  aoSoltar(); // (um segundo dedo no meio do arrasto)
  if (aberto() >= 0 && touches.length === 1) pegar(touches[0]);
}
function aoApertar(evento) {
  if (evento.button !== 0) return;
  arrastou = false;
  if (aberto() < 0 || evento.target.closest('a, #painel-debug, .menu')) return;
  // (O foco fica na sala: num botão clicado, a tecla seguinte acendia o contorno dele.)
  evento.preventDefault();
  pegar(evento);
}
function aoMoverMouse(evento) {
  if (!dedo) return;
  if (!evento.buttons) return aoSoltar(); // (soltou fora da janela)
  if (Math.hypot(evento.clientX - dedo.x, evento.clientY - dedo.y) > ARRASTO) arrastou = true;
  levar(evento);
}

// Cliques que não são em links, botões ou no painel ?debug vão para o worker.
function aoClicar(evento, worker) {
  if (estado.projetoAberto >= 0 || (arrastou && evento.detail) || !naPaginaInicial() || secaoAtual() !== 'projetos') return;
  if (evento.target.closest('a, button, input, label, #painel-debug, .menu')) return;
  worker.postMessage({
    tipo: 'clique',
    x: (evento.clientX / window.innerWidth) * 2 - 1,
    y: -((evento.clientY / alturaDaTela()) * 2 - 1),
  });
}

export function ligarSala(worker) {
  procurarSalas();
  document.addEventListener('astro:page-load', procurarSalas);
  window.addEventListener('click', (evento) => aoClicar(evento, worker));
  worker.addEventListener('message', ({ data }) => {
    if (data.tipo !== 'projetoClicado') return;
    if (leve) irAoEncaixe('projetos', data.indice, () => abrir(data.indice));
    else abrir(data.indice);
  });
  window.addEventListener('wheel', aoRolar, { passive: true });
  window.addEventListener('touchstart', aoTocar, { passive: true });
  window.addEventListener('touchmove', ({ touches }) => levar(touches[0]), { passive: true });
  window.addEventListener('touchend', aoSoltar, { passive: true });
  window.addEventListener('touchcancel', aoSoltar, { passive: true });
  window.addEventListener('mousedown', aoApertar);
  window.addEventListener('mousemove', aoMoverMouse, { passive: true });
  window.addEventListener('mouseup', ({ button }) => button === 0 && aoSoltar());
  // (A troca de página limpa as marcas do <html>.)
  document.addEventListener('astro:before-swap', ({ newDocument }) => {
    if ('passouFoto' in document.documentElement.dataset) newDocument.documentElement.dataset.passouFoto = '';
  });
  // Ouvido na descida (captura), antes do menu: com ele por cima, o Esc é dele, e a
  // sala continua aberta.
  window.addEventListener('keydown', aoTeclar, true);
  document.addEventListener('click', ({ target, detail }) => {
    if (aberto() < 0 || (arrastou && detail)) return; // (detail: 0 num clique do teclado)
    // (O segundo clique de um clique duplo: no VOLTAR, que vira FECHAR no mesmo lugar, ele fechava a sala.)
    const recemAberta = performance.now() - abertaEm < ESPERA_AMPLIAR;
    if (target.closest('.sala__fechar')) return detail < 2 && sair();
    if (target.closest('[data-maior]')) return detail < 2 && !recemAberta && ampliar(!estado.salaMaior);
    if (detail > 1 && recemAberta) return;
    const lado = target.closest('[data-lado]');
    const foto = target.closest('[data-foto]');
    if (!lado && !foto) return;
    assentar();
    if (lado) irPara(parada + Number(lado.dataset.lado));
    else irParaDaVez(Number(foto.dataset.foto), fotosDe(aberto()).length);
  });
}
