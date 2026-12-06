// Como os textos de cada seção entram e saem de cena, como no original (lido
// com a permissão do autor, 2026-12-06; layout do site dele: Yo, or, er, Qo e
// as classes is--intro, is--carousel e is--last). Cada seção do original tem o
// seu jeito, e aqui também:
// - a abertura do hero: entra embaralhando em 700 ms (scripts/embaralhar.js)
//   enquanto o painel do hero está aberto (abertura de 0,9 para cima); quando
//   ele começa a fechar, some em 150 ms; abaixo de 0,85, fica escondida. Na
//   primeira vez, o bloco ainda clareia em 1 s, depois de 0,5 s;
// - a lista dos projetos: aparece e some em 150 ms, só no carrossel (do meio
//   giro do hero até o painel do corredor chegar a 0,9 de aberto);
// - a sala do projeto: aparece em 0,5 s e some em 150 ms (global.css);
// - o "sobre" do corredor: aparece em 0,5 s quando o painel do corredor chega
//   a 0,9 de aberto e some em 150 ms; sobe com a rolagem na metade da
//   velocidade dela, a partir de 200 px do pé da tela no começo da cena; e a
//   cortina para a cidade o corta de baixo para cima;
// - a queda: os blocos aparecem em 0,5 s depois da cortina e somem em 150 ms;
// - o cabeçalho: clareia em 1 s, depois de 0,5 s, quando o preloader some.
// O estado vai no <html> (data-rota) e nos blocos; as durações estão no CSS.

import { estado } from './store.js';
import { entrarEmbaralhando, assentar, embaralharLiberado } from './embaralhar.js';
import { SAIDA_HERO, ABERTURA_CORREDOR } from '../data/secoes.js';

// Os limites do original para um painel estar na tela (scene: Yu, "scroll"):
// mostrado a partir de 0,9 de aberto; escondido abaixo de 0,85.
const MOSTRA = 0.9;
const ESCONDE = 0.85;
// O hero vira carrossel no meio giro (a rota do original passa ao painel mais
// perto).
const MEIO_GIRO = 0.5;
// O "sobre" sobe na metade da velocidade da rolagem (textSpeed).
const VELOCIDADE_SOBRE = 0.5;

const limitar = (x) => Math.min(Math.max(x, 0), 1);

let pagina = null;
let intro = null;
let textosIntro = [];
let sobre = null;
let blocosQueda = [];
let indices = { corredor: -1, queda: -1 };
let estadoIntro = null;
let rota = null;
let naQueda = null;

// A cada troca de página, procura os textos de novo.
export function iniciarTextos() {
  pagina = document.getElementById('conteudo')?.dataset.pagina ?? null;
  intro = document.querySelector('.intro');
  textosIntro = intro ? [...intro.querySelectorAll('[data-embaralhar]')] : [];
  sobre = document.querySelector('.bloco--cena');
  blocosQueda = [...document.querySelectorAll('[data-secao="queda"] .bloco')];
  const nomes = [...document.querySelectorAll('[data-secao]')].map((secao) => secao.dataset.secao);
  indices = { corredor: nomes.indexOf('corredor'), queda: nomes.indexOf('queda') };
  estadoIntro = null;
  rota = null;
  naQueda = null;
  if (pagina !== 'inicio') delete document.documentElement.dataset.rota;
}

// O quanto o painel do corredor está aberto: a curva da abertura do original
// (ABERTURA_CORREDOR), pela transição dos projetos para ele.
function aberturaCorredor(scroll) {
  const t = scroll.transicoes?.[indices.corredor - 1] ?? 0;
  const { linear, abrir, desacelera } = ABERTURA_CORREDOR;
  const x = limitar((t * (linear + abrir) - linear) / abrir);
  return 1 - (1 - x) ** desacelera;
}

function mudarIntro(novo) {
  if (novo === estadoIntro) return;
  estadoIntro = novo;
  if (novo === 'mostra') {
    textosIntro.forEach((texto) => {
      texto.style.transition = 'none';
      texto.style.opacity = '';
    });
    entrarEmbaralhando(textosIntro);
  } else if (novo === 'saindo') {
    textosIntro.forEach((texto) => {
      texto.style.transition = '';
      texto.style.opacity = '0';
    });
  } else {
    assentar(intro);
    textosIntro.forEach((texto) => {
      texto.style.transition = 'none';
      texto.style.opacity = '0';
    });
  }
}

// Chamado a cada quadro (render-bridge.js); só mexe no DOM quando muda, menos
// no "sobre", que anda com a rolagem.
export function atualizarTextos() {
  // O cabeçalho clareia junto com a abertura, depois do preloader (o
  // atributo volta a cada troca de página, que refaz o <html>).
  if (embaralharLiberado() && !document.documentElement.hasAttribute('data-pronto')) {
    document.documentElement.setAttribute('data-pronto', '');
  }
  if (pagina !== 'inicio') return;
  const { scroll } = estado;
  const telas = scroll.telas ?? 0;

  // A abertura do hero.
  if (intro && embaralharLiberado()) {
    if (!intro.hasAttribute('data-pronto')) intro.setAttribute('data-pronto', '');
    const aberto = 1 - limitar(telas / SAIDA_HERO.fechar);
    mudarIntro(aberto >= MOSTRA ? 'mostra' : aberto > ESCONDE ? 'saindo' : 'escondido');
  }

  // A rota: a abertura, o carrossel ou a última cena (o corredor e a cidade).
  const corredor = indices.corredor >= 0 ? aberturaCorredor(scroll) : 0;
  const novaRota = telas < MEIO_GIRO ? 'intro' : corredor >= MOSTRA ? 'ultima' : 'carrossel';
  if (novaRota !== rota) {
    rota = novaRota;
    document.documentElement.dataset.rota = rota;
  }

  // O "sobre": sobe na metade da rolagem desde o começo da cena e é cortado
  // pela cortina para a cidade.
  if (sobre && indices.corredor >= 0) {
    const desdeACena = telas - (scroll.toposTelas?.[indices.corredor] ?? 0);
    const cortina = scroll.transicoes?.[indices.corredor] ?? 0;
    sobre.style.translate = `0 ${(-desdeACena * VELOCIDADE_SOBRE * window.innerHeight).toFixed(1)}px`;
    sobre.style.clipPath = cortina > 0 ? `inset(0 0 ${(cortina * 100).toFixed(2)}% 0)` : '';
  }

  // A queda: depois da cortina.
  if (blocosQueda.length && indices.queda >= 0) {
    const dentro = telas >= (scroll.toposTelas?.[indices.queda] ?? Infinity) - 0.001;
    if (dentro !== naQueda) {
      naQueda = dentro;
      blocosQueda.forEach((bloco) => bloco.toggleAttribute('data-ativo', dentro));
    }
  }
}
