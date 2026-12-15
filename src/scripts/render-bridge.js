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
import { iniciarErroDaPagina, atualizarErroDaPagina } from './erro-pagina.js';
import { ligarSala } from './sala.js';

const parametros = new URLSearchParams(window.location.search);

// O <html>.dataset.render diz como o render está (webgpu, webgl, erro…). A
// troca de página refaz os atributos do <html>; ele é posto de volta.
function marcarRender(valor) {
  document.documentElement.dataset.render = valor;
}
let estadoRender = null;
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

function falhar(mensagem) {
  esconderPreloader();
  estadoRender = 'erro';
  marcarRender(estadoRender);
  console.error('[render]', mensagem);
  avisar('Não foi possível iniciar a cena 3D.');
}

function acompanharReduzirMovimento() {
  const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
  estado.reduzirMovimento = consulta.matches;
  consulta.addEventListener('change', () => {
    estado.reduzirMovimento = consulta.matches;
  });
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
    atualizarErroDaPagina(dt);
    worker?.postMessage({ tipo: 'estado', estado });

    requestAnimationFrame(quadro);
  }

  requestAnimationFrame(quadro);
}

function criarWorker(canvas) {
  if (!('transferControlToOffscreen' in canvas)) {
    esconderPreloader();
    estadoRender = 'indisponivel';
    marcarRender(estadoRender);
    avisar('Este navegador não consegue desenhar a cena 3D.');
    return null;
  }

  const worker = new Worker(new URL('../render/app.js', import.meta.url), {
    type: 'module',
  });

  worker.addEventListener('message', ({ data }) => {
    if (data.tipo === 'carga') mostrarProgresso(data.progresso);
    if (data.tipo === 'pronto') {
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
    if (data.tipo === 'debug') mostrarDebug(data);
    if (data.tipo === 'erro') falhar(data.mensagem);
  });

  worker.addEventListener('error', (evento) => falhar(evento.message));

  const offscreen = canvas.transferControlToOffscreen();
  worker.postMessage(
    {
      tipo: 'iniciar',
      canvas: offscreen,
      debug: debugAtivo,
      // ?webgl força o renderizador de reserva, para testar os dois.
      forcarWebGL: parametros.has('webgl'),
      // Testes do preloader: ?lento=200 limita a carga a 200 KB/s;
      // ?semcache baixa tudo de novo da rede.
      lento: Number(parametros.get('lento')) || 0,
      semCache: parametros.has('semcache'),
      // ?nivel=0, 1 ou 2 prende a qualidade do desenho (render/nivel.js).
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
  iniciarErroDaPagina();
  document.addEventListener('astro:page-load', iniciarErroDaPagina);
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
  ligarSala(worker);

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
