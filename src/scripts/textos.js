// Como os textos de cada seção entram e saem de cena, como no original (lido
// com a permissão do autor, 2026-12-06; layout do site dele: Yo, or, er, Qo e
// as classes is--intro, is--carousel e is--last). Cada seção do original tem o
// seu jeito, e aqui também:
// - a abertura do hero: entra embaralhando em 700 ms (scripts/embaralhar.js)
//   enquanto o painel do hero está aberto (abertura de 0,9 para cima); quando
//   ele começa a fechar, some em 150 ms; abaixo de 0,85, fica escondida. Na
//   primeira vez, o bloco ainda clareia em 1 s, depois de 0,5 s;
// - a lista dos projetos: aparece e some em 150 ms, só no carrossel (do meio
//   giro do hero até o painel do corredor chegar a 0,9 de aberto). Num celular em
//   pé, onde os painéis tomam a tela, o título sobe com a faixa branca debaixo do
//   primeiro projeto (nosso, 2026-12-23): parado, ele ficava escuro em cima dos
//   painéis escuros, e embolado com o nome dos outros;
// - a sala do projeto: aparece em 0,5 s e some em 150 ms (global.css);
// - o "sobre" do corredor: aparece em 0,5 s quando o painel do corredor chega
//   a 0,9 de aberto e some em 150 ms; sobe com a rolagem na metade da
//   velocidade dela, a partir de 200 px do pé da tela no começo da cena; e a
//   cortina para a cidade o corta de baixo para cima (num celular, o topo também o
//   corta: ele subia por cima do nome);
// - a queda: os blocos aparecem em 0,5 s e somem em 150 ms, cada um no trecho
//   dele da seção (nosso, desde 2026-12-13: a abertura até 0,30 e o fim depois
//   que a brasa acende), e nenhum depois que a passagem para as pílulas começa.
//   A frase do fim C ("Abra os olhos") é a exceção: fica presa na tela
//   (global.css) e, com as pílulas depois da queda, acende e some no relógio
//   delas (estado.historia, de render/pilulas/gatilho.js), e não na rolagem.
//   Com reduzir movimento, some logo que a passagem começa;
// - o cabeçalho: clareia em 1 s, depois de 0,5 s, quando o preloader some.
// O estado vai no <html> (data-rota) e nos blocos; as durações estão no CSS.

import { estado } from './store.js';
import { leve } from './aparelho.js';
import { alturaDaTela } from './scroll.js';
import { entrarEmbaralhando, assentar, embaralharLiberado } from './embaralhar.js';
import { SAIDA_HERO, ABERTURA_CORREDOR, FIM_DA_QUEDA, PASSAGEM_PARA_AS_PILULAS } from '../data/secoes.js';

// Os limites do original para um painel estar na tela (scene: Yu, "scroll"):
// mostrado a partir de 0,9 de aberto; escondido abaixo de 0,85.
const MOSTRA = 0.9;
const ESCONDE = 0.85;
// A abertura num celular em pé: sem o encaixe do computador, a página para em qualquer ponto, e com 33 px de rolagem o
// rosto ficava na tela inteira sem nome e sem frase. Ela sobe com a página e só some quando o rosto já está encolhendo.
const ABERTURA = { mostra: MOSTRA, esconde: ESCONDE };
const ABERTURA_EM_PE = { mostra: 0.45, esconde: 0.35 };
// A frase do fim da queda num celular entra assim que a brasa acende (progresso da seção): quem parava um dedo antes do pé
// da página via só o escuro. (Com as pílulas depois, quem a acende é o relógio delas.)
const FRASE_DO_FIM = leve && !new URLSearchParams(window.location.search).has('pilulas') ? 0.912 : 1;
// O bloco da abertura começa a clarear este tempo (ms) depois de o preloader sair (a
// espera da transição de .intro, em global.css). Os textos só começam a embaralhar
// aí: antes, faziam tudo com o bloco ainda invisível, e só se via o texto pronto.
const ESPERA_DA_INTRO = 500;
// O hero vira carrossel no meio giro (a rota do original passa ao painel mais
// perto).
const MEIO_GIRO = 0.5;
const FOLGA_DO_GIRO = 0.03; // para voltar: na divisa, o dedo parado acendia e apagava a lista
// O "sobre" sobe na metade da velocidade da rolagem (textSpeed).
const VELOCIDADE_SOBRE = 0.5;
// O título dos projetos num celular em pé, em telas: onde ele fica com o primeiro projeto de frente (a altura do CSS), o
// quanto a faixa branca sobe a cada tela rolada (medido na cena), e onde ele some: com o segundo projeto de frente, que a
// faixa já é mais fina que ele.
const CELULAR_EM_PE = window.matchMedia('(max-width: 640px) and (max-aspect-ratio: 1 / 1)');
const FAIXA = { altura: 0.713, sobe: 0.475, some: 0.238, clareia: 0.07 };
const MARGEM_DO_CORTE = 40; // px: o traço ao lado do texto fica fora da caixa dele
const DEBAIXO_DO_TOPO = 44; // px: a linha debaixo do nome e do menu, onde o "sobre" acaba num celular
// Os textos da queda somem quando a passagem para as pílulas passa disto
// (quando há pílulas depois da queda, com ?pilulas; sem elas, nada some).
const SAIDA_DA_QUEDA = 0.15;

// Qual fim da queda aparece (data/secoes.js; ?fim=a, b ou c troca, para comparar).
const fimDaQueda = new URLSearchParams(window.location.search).get('fim') ?? FIM_DA_QUEDA;

const limitar = (x) => Math.min(Math.max(x, 0), 1);
// Um texto que anda para em cima dos pontos da tela: entre dois deles, o iPhone borra a letra. (Só num celular.)
const noPonto = (px) => (leve ? Math.round(px * devicePixelRatio) / devicePixelRatio : px).toFixed(leve ? 2 : 1);

let pagina = null;
let intro = null;
let textosIntro = [];
let sobre = null;
const sobreAntes = { desde: 0, cortina: 0 };
const sobreMede = { topo: 0, altura: 0, tela: 0, largura: 0 }; // px, no começo da cena; altura 0: falta medir
let lista = null;
let listaAntes = 0; // a rolagem do recado anterior
let listaSobe = false; // o título anda com a cena
let blocosQueda = [];
let indices = { projetos: -1, corredor: -1, queda: -1 };
let estadoIntro = null;
let introDesde = 0; // quando o bloco da abertura começou a esperar para clarear
let rota = null;
let apagada = false; // o topo e a abertura escondidos, enquanto uma pílula leva o site de volta ao começo

// (A barra do navegador também avisa que a janela mudou, no meio da rolagem: só vale medir de novo se a largura mudou.)
window.addEventListener('resize', () => {
  if (window.innerWidth !== sobreMede.largura) sobreMede.altura = 0;
});
document.fonts?.ready.then(() => (sobreMede.altura = 0)); // (medido antes de a letra chegar, sairia outro)

// A cada troca de página, procura os textos de novo.
export function iniciarTextos() {
  pagina = document.getElementById('conteudo')?.dataset.pagina ?? null;
  intro = document.querySelector('.intro');
  textosIntro = intro ? [...intro.querySelectorAll('[data-embaralhar]')] : [];
  sobre = document.querySelector('.bloco--cena');
  sobreMede.altura = 0;
  lista = document.querySelector('.lista-projetos');
  listaSobe = false;
  // Cada bloco da queda com o trecho da seção em que fica na tela (data-de e
  // data-ate, de src/data/secoes.js; sem eles, a seção inteira).
  blocosQueda = [...document.querySelectorAll('[data-secao="queda"] .bloco')]
    .filter(({ dataset }) => !dataset.fim || dataset.fim === fimDaQueda)
    .map((bloco) => {
      const fica = bloco.classList.contains('bloco--olhos');
      return {
        bloco,
        de: Math.min(Number(bloco.dataset.de ?? 0), fica ? FRASE_DO_FIM : 1),
        ate: Number(bloco.dataset.ate ?? 1),
        fica, // fica presa na tela, no relógio das pílulas
        noRelogio: false,
        ativo: false,
        some: 0, // em quantos segundos apaga, já apagando devagar
      };
    });
  const nomes = [...document.querySelectorAll('[data-secao]')].map((secao) => secao.dataset.secao);
  indices = { projetos: nomes.indexOf('projetos'), corredor: nomes.indexOf('corredor'), queda: nomes.indexOf('queda') };
  estadoIntro = null;
  rota = null;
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

// O texto que se forma começa em espaços, que não têm altura: com a tela em pé, em que a abertura é uma coluna centrada,
// o nome subia aos degraus enquanto a frase aparecia. Cada parte guarda a altura do texto pronto.
let soltaAltura = 0;
function segurarAltura() {
  clearTimeout(soltaAltura);
  assentar(intro);
  const partes = [...intro.querySelectorAll('.intro__nome, .intro__linha, .intro__frase')];
  for (const parte of partes) parte.style.minHeight = '';
  const alturas = partes.map((parte) => parte.offsetHeight);
  partes.forEach((parte, i) => (parte.style.minHeight = `${alturas[i]}px`));
  // (Formado o texto, a altura volta a ser dele: a tela pode girar.)
  soltaAltura = setTimeout(() => partes.forEach((parte) => (parte.style.minHeight = '')), 2500);
}

function mudarIntro(novo) {
  if (novo === estadoIntro) return;
  // (Quem vem de baixo ainda a tem escondida: entre os dois limites ela espera, e se forma de novo ao abrir.)
  if (novo === 'saindo' && estadoIntro !== 'mostra') {
    mudarIntro('escondido');
    return;
  }
  const antes = estadoIntro;
  estadoIntro = novo;
  if (novo === 'mostra' && antes === 'saindo') {
    // (Só começava a sumir: volta. Escrever tudo de novo, a cada vez que o dedo cruza a divisa, piscava.)
    textosIntro.forEach((texto) => (texto.style.opacity = ''));
  } else if (novo === 'mostra') {
    segurarAltura();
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

// A escolha de uma pílula (scripts/escolha.js): o topo apaga com a cena, e a abertura espera, escondida. Ao soltar, os
// dois entram como na primeira vez, depois do preloader.
export function apagarAbertura(sim) {
  apagada = sim;
  if (!sim) return;
  if (intro) mudarIntro('escondido'); // (de quem já estava no começo, os textos também se formam de novo)
  document.documentElement.removeAttribute('data-pronto');
  intro?.removeAttribute('data-pronto');
}

// Chamado a cada quadro (render-bridge.js); só mexe no DOM quando muda, menos
// no "sobre", que anda com a rolagem.
export function atualizarTextos() {
  // O cabeçalho clareia junto com a abertura, depois do preloader (o
  // atributo volta a cada troca de página, que refaz o <html>).
  if (embaralharLiberado() && !apagada && !document.documentElement.hasAttribute('data-pronto')) {
    document.documentElement.setAttribute('data-pronto', '');
  }
  if (pagina !== 'inicio') return;
  const { scroll } = estado;
  const telas = scroll.telas ?? 0;

  // A abertura do hero.
  if (intro && embaralharLiberado() && !apagada) {
    if (!intro.hasAttribute('data-pronto')) {
      intro.setAttribute('data-pronto', '');
      introDesde = performance.now();
    }
    const aberto = 1 - limitar(telas / SAIDA_HERO.fechar);
    const { mostra, esconde } = leve && CELULAR_EM_PE.matches ? ABERTURA_EM_PE : ABERTURA;
    const novo = aberto >= mostra ? 'mostra' : aberto > esconde ? 'saindo' : 'escondido';
    if (novo !== 'mostra' || estado.reduzirMovimento || performance.now() - introDesde >= ESPERA_DA_INTRO) mudarIntro(novo);
  }

  // A rota: a abertura, o carrossel ou a última cena (o corredor e a cidade).
  const corredor = indices.corredor >= 0 ? aberturaCorredor(scroll) : 0;
  const meio = rota === 'intro' ? MEIO_GIRO : MEIO_GIRO - FOLGA_DO_GIRO;
  const novaRota = telas < meio ? 'intro' : corredor >= (rota === 'ultima' ? ESCONDE : MOSTRA) ? 'ultima' : 'carrossel';
  if (novaRota !== rota) {
    rota = novaRota;
    document.documentElement.dataset.rota = rota;
  }

  // O título dos projetos. (Num celular, um recado atrás do dedo, como a cena: ver o "sobre", abaixo.)
  if (lista && (CELULAR_EM_PE.matches ? rota === 'carrossel' : listaSobe)) {
    listaSobe = CELULAR_EM_PE.matches;
    const andou = (leve ? listaAntes : telas) - (scroll.toposTelas?.[indices.projetos] ?? 0);
    const altura = FAIXA.altura - andou * FAIXA.sobe;
    lista.style.translate = listaSobe ? `0 ${noPonto(-andou * FAIXA.sobe * alturaDaTela())}px` : '';
    lista.firstElementChild.style.opacity = listaSobe ? limitar((altura - FAIXA.some) / FAIXA.clareia).toFixed(3) : '';
  }
  listaAntes = telas;

  // O "sobre": sobe na metade da rolagem desde o começo da cena e é cortado
  // pela cortina para a cidade.
  // (Num celular a cena anda um recado atrás do dedo, render/amostra-leve.js: o texto também, para a cortina cortar os
  // dois na mesma linha.)
  // (Medir obriga o navegador a arrumar a página: na hora de o texto aparecer, era no meio da rolagem.)
  if (leve && sobre && (!sobreMede.altura || sobreMede.tela !== alturaDaTela())) {
    Object.assign(sobreMede, { topo: sobre.offsetTop, altura: sobre.offsetHeight, tela: alturaDaTela(), largura: window.innerWidth });
  }
  if (sobre && corredor > 0) {
    const desde = telas - (scroll.toposTelas?.[indices.corredor] ?? 0);
    const cortina = scroll.transicoes?.[indices.corredor] ?? 0;
    const sobe = (leve ? sobreAntes.desde : desde) * VELOCIDADE_SOBRE * alturaDaTela();
    const corta = leve ? sobreAntes.cortina : cortina;
    sobreAntes.desde = desde;
    sobreAntes.cortina = cortina;
    sobre.style.translate = `0 ${noPonto(-sobe)}px`;
    if (leve) {
      // Em pixels: a conta do computador, em porcentagem do próprio texto, apagava aqui as últimas linhas muito antes de a
      // cortina chegar nelas.
      const topo = sobreMede.topo - sobe;
      const emCima = Math.max(DEBAIXO_DO_TOPO - topo, 0);
      const embaixo = corta > 0 ? Math.max(topo + sobreMede.altura - (1 - corta) * alturaDaTela(), -MARGEM_DO_CORTE) : -MARGEM_DO_CORTE;
      sobre.style.clipPath = emCima || embaixo > -MARGEM_DO_CORTE ? `inset(${(emCima || -MARGEM_DO_CORTE).toFixed(1)}px ${-MARGEM_DO_CORTE}px ${embaixo.toFixed(1)}px ${-MARGEM_DO_CORTE}px)` : '';
    } else {
      sobre.style.clipPath = corta > 0 ? `inset(0 0 ${(corta * 100).toFixed(2)}% 0)` : '';
    }
  }

  // A queda: depois da cortina, cada bloco no trecho dele da seção, e nenhum
  // depois que a passagem para as pílulas começa; a frase do fim C, no relógio
  // das pílulas, se ele anda.
  if (blocosQueda.length && indices.queda >= 0) {
    const dentro = telas >= (scroll.toposTelas?.[indices.queda] ?? Infinity) - 0.001;
    const passagem = scroll.transicoes?.[indices.queda] ?? 0;
    const saindo = passagem > SAIDA_DA_QUEDA;
    const { historia } = estado;
    const progresso = scroll.progressoSecoes?.[indices.queda] ?? 0;
    for (let i = 0; i < blocosQueda.length; i += 1) {
      const item = blocosQueda[i];
      const noRelogio = historia !== null && Boolean(item.bloco.dataset.fim);
      const ativo = noRelogio ? historia.frase : dentro && progresso >= item.de && progresso <= item.ate && !(item.fica ? passagem > 0 : saindo);
      if (noRelogio !== item.noRelogio) {
        item.noRelogio = noRelogio;
        // (A espera antes dela já está no relógio; sem as pílulas, valem os tempos de global.css.)
        if (noRelogio) {
          item.bloco.style.setProperty('--demora', '0s');
          item.bloco.style.setProperty('--clareia', `${PASSAGEM_PARA_AS_PILULAS.frase.clareia}s`);
        } else {
          item.bloco.style.removeProperty('--demora');
          item.bloco.style.removeProperty('--clareia');
        }
      }
      const some = noRelogio && !historia.frase ? historia.some : item.fica && passagem > 0 ? PASSAGEM_PARA_AS_PILULAS.frase.some : 0;
      if (some !== item.some) {
        item.some = some;
        if (some) item.bloco.style.setProperty('--some', `${some}s`);
        item.bloco.toggleAttribute('data-apaga', some > 0);
      }
      if (ativo === item.ativo) continue;
      item.ativo = ativo;
      item.bloco.toggleAttribute('data-ativo', ativo);
    }
  }
}
