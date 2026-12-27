// Roda na página: cria o worker de render, lê a entrada do usuário
// e envia o estado ao worker uma vez por quadro.

import { estado } from './store.js';
import { iniciarScroll, atualizarScroll, nomesSecoes, irPara, irParaTransicao } from './scroll.js';
import { iniciarPonteiro, atualizarPonteiro } from './pointer.js';
import { debugAtivo, criarPainelDebug, mostrarDebug, coresGuardadas, opcoesGuardadas } from './debug.js';
import { iniciarListaProjetos, atualizarListaProjetos } from './projetos.js';
import { iniciarPreloader, mostrarProgresso, esconderPreloader } from './preloader.js';
import { iniciarMenu, atualizarMenu } from './menu.js';
import { iniciarEmbaralhar, liberarEmbaralhar } from './embaralhar.js';
import { atualizarTema } from './tema.js';
import { iniciarTextos, atualizarTextos } from './textos.js';
import { ligarGalerias } from './galeria.js';
import { ligarSala } from './sala.js';
import { ligarRecomeco } from './recomeco.js';
import { pararEspera } from './espera.js';
import { ligarEscolha, soltarEscolha } from './escolha.js';
import { leve, relogioSolto, quedasAteAqui, contarQueda, QUEDAS_DEMAIS } from './aparelho.js';

const parametros = new URLSearchParams(window.location.search);

// O <html>.dataset.render diz como o render está (webgpu, webgl, erro…). A
// troca de página refaz os atributos do <html>; ele é posto de volta.
function marcarRender(valor) {
  document.documentElement.dataset.render = valor;
}
let estadoRender = null;
// (A marca de que há script vai antes da troca: sem ela por um instante, os textos da queda piscavam acesos.)
document.addEventListener('astro:before-swap', ({ newDocument }) => newDocument.documentElement.setAttribute('data-script', ''));
document.addEventListener('astro:after-swap', () => {
  if (estadoRender) marcarRender(estadoRender);
});

const PIXEL_RATIO_MAXIMO = 2;

function medirCanvas(canvas) {
  return {
    largura: canvas.clientWidth,
    altura: canvas.clientHeight,
    pixelRatio: Math.min(window.devicePixelRatio || 1, PIXEL_RATIO_MAXIMO),
  };
}

function avisar(texto) {
  const aviso = document.getElementById('aviso-render');
  aviso.textContent = texto;
  aviso.hidden = false;
}

let doRender = null; // o worker

function falhar(mensagem, aviso = 'Não foi possível iniciar a cena 3D.') {
  clearTimeout(relogioDaCarga);
  esconderPreloader();
  // Os textos, o topo e o menu só aparecem depois disto: sem a cena, o site ainda se
  // lê e se navega.
  liberarEmbaralhar();
  estadoRender = 'erro';
  estado.historia = null; // sem o worker, a frase do fim da queda volta a ser da rolagem
  soltarEscolha();
  marcarRender(estadoRender);
  console.error('[render]', mensagem);
  avisar(aviso);
}

// Sem a cena, para não cair mais: o worker sai, e a memória dele volta para o aparelho.
function desligarACena(mensagem) {
  doRender?.terminate();
  falhar(mensagem, leve ? 'A cena 3D foi desligada para o site caber neste aparelho.' : undefined);
}

// O worker ficou este tempo sem mandar notícia da carga (a rede parou, a placa não
// responde): os textos aparecem e o site se navega, em vez de a tela ficar presa em
// "Loading". Se a cena chegar depois, ela entra e o aviso sai. Uma rede só lenta não
// conta: cada pedaço baixado é notícia. Com a aba escondida, também não.
const SEM_NOTICIA = 20_000; // ms
const PREPARANDO = 45_000; // num celular, com os arquivos já baixados: na primeira visita, um programa grande da placa demora
const BAIXADOS = 0.6; // da barra (PARTES_LEVES, em render/app.js)
let prazo = SEM_NOTICIA;
let relogioDaCarga = 0;
function esperarNoticia() {
  clearTimeout(relogioDaCarga);
  if (estadoRender && estadoRender !== 'espera') return;
  relogioDaCarga = setTimeout(() => {
    if (document.hidden) {
      esperarNoticia();
      return;
    }
    esconderPreloader();
    liberarEmbaralhar();
    estadoRender = 'espera';
    marcarRender(estadoRender);
    avisar('A cena 3D está demorando para carregar.');
  }, prazo);
}

// A placa de vídeo caiu com o site aberto. O canvas não se refaz (foi entregue ao
// worker uma vez só): a página recarrega, e o navegador a devolve ao mesmo ponto da
// rolagem. Se ela cai de novo e de novo, o site fica sem a cena, com os textos (scripts/aparelho.js).
let recompondo = false;
// Saindo da página, o navegador também derruba a placa: aí não se recarrega nada. Só
// se a pessoa voltar (o botão de voltar devolve a página guardada, sem a placa).
let saindo = false;
let caiuNaSaida = null;
// Ao fundo, o sistema toma a placa para outro aplicativo: isso não é a cena que não coube, e não conta.
const DE_FUNDO = 3000; // ms depois de a página voltar
let voltou = -Infinity;
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) voltou = performance.now();
});
window.addEventListener('pagehide', () => (saindo = true));
window.addEventListener('pageshow', () => {
  saindo = false;
  if (caiuNaSaida) recompor(caiuNaSaida);
});
function recompor(mensagem) {
  if (saindo) {
    caiuNaSaida = mensagem;
    return;
  }
  if (recompondo) return;
  recompondo = true;
  console.warn('[render] a placa caiu:', mensagem);
  const deFundo = document.hidden || performance.now() - voltou < DE_FUNDO || caiuNaSaida !== null;
  if (!deFundo && contarQueda() >= QUEDAS_DEMAIS) {
    desligarACena(`a placa caiu de novo (${mensagem})`);
    return;
  }
  const voltar = () => window.location.reload();
  // Escondida, espera aparecer: a placa de uma aba ao fundo cai de novo.
  if (document.hidden) document.addEventListener('visibilitychange', voltar, { once: true });
  else voltar();
}

// Quem pede menos movimento no computador vê o site parado. Num celular essa opção também se liga sozinha ou para poupar
// (as animações do sistema desligadas), e o site chegava quebrado: o rosto de lado, os braços imóveis (o aparelho do
// Braga, 2026-12-23). Lá as cenas vivem, e sai só o que incomoda: os clarões, os tremores e o balanço da câmera.
function acompanharReduzirMovimento() {
  const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
  const aplicar = () => {
    estado.reduzirMovimento = consulta.matches && !leve;
    estado.calmo = consulta.matches && leve;
  };
  aplicar();
  consulta.addEventListener('change', aplicar);
}

function iniciarLaco(worker) {
  let anterior = performance.now();

  function quadro(agora) {
    const dt = (agora - anterior) / 1000;
    anterior = agora;

    atualizarScroll(agora);
    atualizarPonteiro(dt);
    atualizarListaProjetos();
    atualizarMenu();
    atualizarTema();
    atualizarTextos();
    // "quando": a hora deste quadro, no relógio que o worker também tem.
    worker?.postMessage({ tipo: 'estado', estado, quando: performance.timeOrigin + agora });

    requestAnimationFrame(quadro);
  }

  requestAnimationFrame(quadro);
}

function criarWorker(canvas) {
  if (!('transferControlToOffscreen' in canvas)) {
    esconderPreloader();
    liberarEmbaralhar();
    estadoRender = 'indisponivel';
    marcarRender(estadoRender);
    avisar('Este navegador não consegue desenhar a cena 3D.');
    return null;
  }
  const quedas = quedasAteAqui();
  if (quedas >= QUEDAS_DEMAIS) {
    desligarACena('a cena já caiu demais nesta aba');
    return null;
  }

  const worker = new Worker(new URL('../render/app.js', import.meta.url), {
    type: 'module',
  });
  doRender = worker;

  worker.addEventListener('message', ({ data }) => {
    if (data.tipo === 'carga') {
      prazo = leve && data.progresso >= BAIXADOS ? PREPARANDO : SEM_NOTICIA;
      mostrarProgresso(data.progresso);
      esperarNoticia();
    }
    if (data.tipo === 'pronto') {
      clearTimeout(relogioDaCarga);
      document.getElementById('aviso-render').hidden = true;
      estadoRender = data.backend;
      marcarRender(estadoRender);
      // Marca o tempo até o primeiro quadro possível, para medir no DevTools.
      performance.mark('render-pronto');
      esconderPreloader();
      liberarEmbaralhar();
      // As opções de teste das cenas escolhidas no painel ?debug da última vez.
      for (const [cena, opcoes] of Object.entries(opcoesGuardadas())) {
        worker.postMessage({ tipo: 'opcoes', cena, opcoes });
      }
    }
    if (data.tipo === 'historia') estado.historia = data.historia;
    if (data.tipo === 'debug') mostrarDebug(data);
    if (data.tipo === 'erro') falhar(data.mensagem);
    if (data.tipo === 'perdeu') recompor(data.mensagem);
  });

  worker.addEventListener('error', (evento) => falhar(evento.message));

  const offscreen = canvas.transferControlToOffscreen();
  worker.postMessage(
    {
      tipo: 'iniciar',
      canvas: offscreen,
      debug: debugAtivo,
      leve,
      relogioSolto,
      quedas,
      // ?webgl força o renderizador de reserva, para testar os dois. Um aparelho leve vai sempre por ele: é nele que o
      // site foi medido no celular. ?webgpu testa o outro lá.
      forcarWebGL: parametros.has('webgl') || (leve && !parametros.has('webgpu')),
      // Testes do preloader: ?lento=200 limita a carga a 200 KB/s;
      // ?semcache baixa tudo de novo da rede.
      lento: Number(parametros.get('lento')) || 0,
      semCache: parametros.has('semcache'),
      // ?nivel=0, 1 ou 2 (3 num aparelho leve) prende a qualidade do desenho (render/nivel.js).
      nivel: parametros.has('nivel') ? Number(parametros.get('nivel')) || 0 : null,
      secoes: nomesSecoes(),
      // As paletas escolhidas no painel ?debug (roteiro de cor em teste).
      cores: coresGuardadas(),
      estado,
      visivel: !document.hidden,
      ...medirCanvas(canvas),
    },
    [offscreen],
  );

  esperarNoticia();

  // Também cobre o caso de a página abrir oculta, com o canvas ainda sem tamanho.
  new ResizeObserver(() => {
    worker.postMessage({ tipo: 'redimensionar', ...medirCanvas(canvas) });
  }).observe(canvas);

  document.addEventListener('visibilitychange', () => {
    worker.postMessage({ tipo: 'visibilidade', visivel: !document.hidden });
  });

  return worker;
}

export function iniciarRender() {
  document.documentElement.setAttribute('data-script', '');
  acompanharReduzirMovimento();
  iniciarScroll();
  iniciarPreloader();
  iniciarPonteiro();
  iniciarListaProjetos();
  iniciarMenu();
  // A cada troca de página, a lista de projetos é procurada de novo.
  document.addEventListener('astro:page-load', iniciarListaProjetos);
  document.addEventListener('astro:page-load', iniciarEmbaralhar);
  iniciarTextos();
  document.addEventListener('astro:page-load', iniciarTextos);
  let worker = null;
  criarPainelDebug({
    nomesSecoes: nomesSecoes(),
    irPara,
    irParaTransicao,
    alternarPasso: (nome, ligado) => worker?.postMessage({ tipo: 'pos', nome, ligado }),
    escolherCor: (secao, paleta) => worker?.postMessage({ tipo: 'cores', secao, paleta }),
    repetirIntro: () => worker?.postMessage({ tipo: 'intro' }),
    escolherOpcao: (cena, opcoes) => worker?.postMessage({ tipo: 'opcoes', cena, opcoes }),
  });

  // Sem worker, o scroll e o ponteiro continuam funcionando para o HTML.
  worker = criarWorker(document.getElementById('cena'));
  iniciarLaco(worker);
  ligarGalerias();
  if (worker) ligarSala(worker);
  if (worker) ligarEscolha(worker);
  if (worker) ligarRecomeco(worker);
  pararEspera();

  // Com ?debug, liga a captura de quadros para a ferramenta de medição.
  if (debugAtivo && worker) {
    import('./captura.js').then(({ ligarCaptura }) => ligarCaptura(worker, { irPara, irParaTransicao }));
  }

  // Com ?bancada, e só no desenvolvimento, a bancada de tempo da queda (o
  // Theatre.js; scripts/bancada.js). No site publicado este ramo não existe:
  // import.meta.env.DEV vira false e o build tira o import, e o Theatre.js não
  // entra em dist/ (npm run build e uma busca por "@theatre" lá confirmam).
  if (import.meta.env.DEV && worker && parametros.has('bancada')) {
    import('./bancada.js').then(({ ligarBancada }) =>
      ligarBancada({ enviar: (opcoes) => worker.postMessage({ tipo: 'opcoes', cena: 'queda', opcoes }), irPara }),
    );
  }
}
