// De volta ao começo do site (o nome no topo e "Início", no menu; pedido do Braga, 2026-12-23): a página não mostra o
// caminho de volta. Ela apaga onde está, salta para o topo por trás do preto e acende com a abertura tocando de novo,
// como na primeira vez, sem a tela de carregamento. De outra página, a troca também passa por trás do preto.
//
// Quem diz a hora de acender é a cena, quando o primeiro quadro da abertura já saiu (render/app.js, "comecou"): num
// celular lento, um tempo fixo mostraria o lugar de onde se veio.
//
// Os outros itens do menu passam pelo mesmo preto (irPeloPreto): a tela apaga onde está e acende na seção pedida, em vez
// de mostrar a viagem até lá (pedido do Braga, 2026-12-27).

import { navigate } from 'astro:transitions/client';
import { apagarAbertura } from './textos.js';
import { fecharSala } from './sala.js';
import { irParaSecao, naPaginaInicial, pararAqui, pausarScroll, retomarScroll, saltarAoComeco } from './scroll.js';
import { noSite } from '../data/base.js';

const FUSAO = 500; // ms (o mesmo do CSS, .tela-funde)
// A tela não fica presa no preto: ms de espera pela página inicial (a rede que parou) e pela cena (a placa que caiu na hora).
const SEM_PAGINA = 6000;
const SEM_RESPOSTA = 2500;

let worker = null;
let indo = false;
let relogio = 0;
let aoAbrir = null; // o que espera a página inicial abrir
const { classList, dataset } = document.documentElement;

const cenaViva = () => worker !== null && /^web/u.test(dataset.render ?? '') && !document.hidden;

function acender() {
  if (!indo) return;
  indo = false;
  clearTimeout(relogio);
  document.removeEventListener('astro:page-load', aoAbrir);
  retomarScroll('recomeco');
  apagarAbertura(false);
  classList.remove('tela-apaga');
  setTimeout(() => indo || classList.remove('tela-funde'), FUSAO);
}

// Já no preto, na página inicial.
function doTopo() {
  clearTimeout(relogio);
  fecharSala();
  saltarAoComeco();
  if (!cenaViva()) {
    acender();
    return;
  }
  worker.postMessage({ tipo: 'comeco' });
  relogio = setTimeout(acender, SEM_RESPOSTA);
}

function apagar(depois) {
  if (indo) return;
  indo = true;
  pararAqui();
  pausarScroll('recomeco');
  classList.add('tela-funde', 'tela-apaga');
  setTimeout(depois, FUSAO + 40);
}

// Já no preto, de outra página: a inicial abre na seção pedida (irParaSecao guardou o pedido).
function abrirAInicial(depois) {
  aoAbrir = depois;
  document.addEventListener('astro:page-load', aoAbrir, { once: true });
  relogio = setTimeout(acender, SEM_PAGINA);
  navigate(noSite('/'));
}

export function recomecar() {
  apagar(() => {
    apagarAbertura(true);
    if (naPaginaInicial()) {
      doTopo();
      return;
    }
    irParaSecao('hero');
    abrirAInicial(doTopo);
  });
}

const CHEGOU = 450; // ms, atrás do preto, até a cena desenhar a seção nova e os painéis assentarem
export function irPeloPreto(nome) {
  const chegou = () => {
    clearTimeout(relogio);
    fecharSala();
    relogio = setTimeout(acender, CHEGOU);
  };
  apagar(() => {
    if (irParaSecao(nome, { deUmaVez: true })) chegou();
    else abrirAInicial(chegou);
  });
}

export function ligarRecomeco(oWorker) {
  worker = oWorker;
  worker.addEventListener('message', ({ data }) => data.tipo === 'comecou' && acender());
}

// A troca de página refaz os atributos do <html>: sem isto, a tela acenderia no meio dela.
document.addEventListener('astro:before-swap', ({ newDocument }) => {
  if (indo) newDocument.documentElement.classList.add('tela-funde', 'tela-apaga');
});
