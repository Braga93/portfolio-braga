// A bancada de tempo da queda (docs/queda/Plano da sessão 4.md, E2; a exceção
// aprovada em docs/Decisões.md, 2026-12-05, e a decisão D8): o Theatre.js por
// cima do site, para o Braga acertar com o olho as curvas da blocagem, que
// nascem de render/queda/roteiro.js.
//
// Só no desenvolvimento, com ?bancada (scripts/render-bridge.js); nunca entra
// no site publicado.
//
// Como funciona:
// - a régua do Theatre.js vai de 0 a 100: é o progresso da queda em centésimos
//   (85 é 0,85). A rolagem leva a agulha; arrastar a agulha rola a página;
// - três objetos, cada um com as curvas dele (o Theatre.js só aceita nomes sem
//   acento):
//     camera: lente (graus), olhar (graus para cima), orbita (graus) e passagem
//             (quantas vezes maior ele fica);
//     tempo:  atraso, em centésimos da queda (3 = o mundo 0,03 atrás da
//             rolagem). Onde a curva sobe, o mundo anda mais devagar que a
//             rolagem; onde desce, mais rápido;
//     luz:    sobra, quanto resta da luz dele (1 inteira, 0 apagada): os três
//             pulsos e o corte;
// - a cada quadro, os valores no ponto da agulha vão para a cena da queda
//   (a opção "bancada"), que desenha com eles no lugar dos do roteiro;
// - o Theatre.js guarda o que foi mexido no navegador. "Salvar a bancada" grava
//   material/medicao/bancada-queda.json (com python tools/servidor_medicao.py
//   aberto) ou, sem o servidor, baixa o arquivo. É dele que as curvas
//   aprovadas voltam para o roteiro.
import { getProject, onChange, types } from '@theatre/core';
import pacoteDoEstudio from '@theatre/studio';
import { estado } from './store.js';
import { SECOES } from '../data/secoes.js';
import { APAGAR, CAMERAS_LENTAS, LENTE, LENTE_ABERTA, OLHAR, ORBITA, PASSAGEM } from '../render/queda/roteiro.js';

// O pacote do editor é CommonJS: conforme o empacotador, o editor vem direto
// ou dentro de "default" (com o Vite do Astro 7, dentro).
const studio = typeof pacoteDoEstudio.initialize === 'function' ? pacoteDoEstudio : pacoteDoEstudio.default;

const SERVIDOR = 'http://127.0.0.1:8766';
const ARQUIVO = 'bancada-queda.json';
// A régua: posição = progresso × CEM, em passos de um milésimo de progresso.
const CEM = 100;
const PASSOS_POR_UNIDADE = 10;
// Entre duas chaves, a curva do Theatre.js que mais se parece com a do roteiro
// (parada nas chaves, com a mesma inclinação no meio).
const ALCAS = [0.533, 1, 0.467, 0];

// As curvas do roteiro como chaves [progresso, valor] de cada objeto.
function curvasDoRoteiro() {
  const atraso = [[0, 0]];
  for (const c of CAMERAS_LENTAS) atraso.push([c.de, 0], [c.fundo, c.atraso * CEM], [c.ate, 0]);
  const sobra = [[0, 1]];
  for (const [meio, largura, some] of APAGAR.pulsos) sobra.push([meio - largura / 2, 1], [meio, 1 - some], [meio + largura / 2, 1]);
  sobra.push([APAGAR.corte[0], 1], [APAGAR.corte[1], 0]);
  return {
    camera: { lente: LENTE, olhar: OLHAR, orbita: ORBITA, passagem: PASSAGEM },
    tempo: { atraso },
    luz: { sobra },
  };
}

// Um número curto que muda quando as curvas do roteiro mudam.
function marca(texto) {
  let h = 5381;
  for (let i = 0; i < texto.length; i += 1) h = (Math.imul(h, 33) ^ texto.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

// O estado inicial do projeto, no formato que o Theatre.js exporta.
function estadoInicial(doRoteiro, versao) {
  const tracksByObject = {};
  for (const [objeto, curvas] of Object.entries(doRoteiro)) {
    const trackData = {};
    const trackIdByPropPath = {};
    for (const [nome, chaves] of Object.entries(curvas)) {
      const id = `${objeto}-${nome}`;
      trackIdByPropPath[JSON.stringify([nome])] = id;
      // Duas chaves no mesmo ponto não cabem numa trilha: fica a última.
      const semRepetir = chaves.filter(([p], i) => i === chaves.length - 1 || Math.abs(chaves[i + 1][0] - p) > 1e-9);
      trackData[id] = {
        type: 'BasicKeyframedTrack',
        __debugName: `${objeto}:${JSON.stringify([nome])}`,
        keyframes: semRepetir.map(([p, valor], i) => ({
          id: `${id}-${i}`,
          position: Math.round(p * CEM * PASSOS_POR_UNIDADE) / PASSOS_POR_UNIDADE,
          connectedRight: true,
          handles: [...ALCAS],
          type: 'bezier',
          value: valor,
        })),
      };
    }
    tracksByObject[objeto] = { trackData, trackIdByPropPath };
  }
  return {
    sheetsById: {
      Blocagem: {
        staticOverrides: { byObject: {} },
        sequence: { type: 'PositionalSequence', length: CEM, subUnitsPerUnit: PASSOS_POR_UNIDADE, tracksByObject },
      },
    },
    definitionVersion: '0.4.0',
    revisionHistory: [versao],
  };
}

function criarBotao(aoClicar) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.textContent = 'Salvar a bancada';
  botao.style.cssText =
    'position:fixed;left:12px;bottom:12px;z-index:100000;padding:6px 10px;font:12px/1.2 monospace;color:#e8fff0;background:#0b1a12;border:1px solid #2f6b45;border-radius:4px;cursor:pointer';
  botao.addEventListener('click', () => aoClicar(botao));
  document.body.append(botao);
}

// enviar(opcoes): manda opções para a cena da queda; irPara(indice, progresso):
// leva a rolagem a um ponto de uma seção.
export function ligarBancada({ enviar, irPara }) {
  const indice = SECOES.findIndex(({ nome }) => nome === 'queda');
  if (indice < 0) return;

  // O que o Braga mexe fica guardado no navegador, numa gaveta com a marca das
  // curvas do roteiro: quando o roteiro muda (as curvas aprovadas voltaram para
  // ele), a bancada recomeça dele, sem misturar com os ajustes da versão
  // anterior, que ficam no arquivo salvo.
  const doRoteiro = curvasDoRoteiro();
  const versao = `roteiro-${marca(JSON.stringify(doRoteiro))}`;
  studio.initialize({ persistenceKey: `bancada-queda-${versao}` });
  const projeto = getProject('Queda', { state: estadoInicial(doRoteiro, versao) });
  const folha = projeto.sheet('Blocagem');
  const numero = (valor, de, ate, passo) => types.number(valor, { range: [de, ate], nudgeMultiplier: passo });
  const camera = folha.object('camera', {
    lente: numero(LENTE_ABERTA, 15, 75, 0.5),
    olhar: numero(0, -20, 30, 0.5),
    orbita: numero(0, -60, 60, 0.5),
    passagem: numero(1, 0.5, 4, 0.05),
  });
  const tempo = folha.object('tempo', { atraso: numero(0, 0, 8, 0.1) });
  const luz = folha.object('luz', { sobra: numero(1, 0, 1.5, 0.02) });

  // Os valores no ponto da agulha, e se mudaram desde o último envio.
  const valores = { lente: LENTE_ABERTA, olhar: 0, orbita: 0, passagem: 1, atraso: 0, sobra: 1 };
  let mudou = true;
  camera.onValuesChange((v) => {
    valores.lente = v.lente;
    valores.olhar = v.olhar;
    valores.orbita = v.orbita;
    valores.passagem = v.passagem;
    mudou = true;
  });
  tempo.onValuesChange((v) => {
    valores.atraso = v.atraso / CEM;
    mudou = true;
  });
  luz.onValuesChange((v) => {
    valores.sobra = v.sobra;
    mudou = true;
  });

  // A agulha e a rolagem andam juntas. "posta": a última posição que veio da
  // rolagem; se a agulha aparece noutro lugar, foi o Braga que a arrastou, e a
  // página vai até lá (a rolagem fica quieta por um instante, para não puxar a
  // agulha de volta antes de chegar).
  let posta = -1;
  let quieta = 0;
  onChange(folha.sequence.pointer.position, (posicao) => {
    if (Math.abs(posicao - posta) < 0.5 / PASSOS_POR_UNIDADE) return;
    posta = posicao;
    quieta = performance.now() + 250;
    irPara(indice, Math.min(Math.max(posicao / CEM, 0), 1));
  });

  projeto.ready.then(() => {
    // A blocagem vai ligada junto com as curvas, e tudo é mandado de novo a
    // cada segundo: o que sai antes de a cena existir se perde, e o painel
    // ?debug pode desligar a blocagem por cima.
    setInterval(() => {
      mudou = true;
    }, 1000);
    const quadro = () => {
      const progresso = estado.scroll.progressoSecoes[indice] ?? 0;
      const posicao = Math.round(progresso * CEM * 1000) / 1000;
      if (performance.now() > quieta && Math.abs(posicao - posta) > 1e-4) {
        posta = posicao;
        folha.sequence.position = posicao;
      }
      if (mudou) {
        mudou = false;
        enviar({ blocagem: 'ligada', bancada: { ...valores } });
      }
      requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  });

  // Para conferir pelo console: os valores no ponto da agulha e a folha.
  window.__bancada = { valores, folha };

  criarBotao(async (botao) => {
    const conteudo = JSON.stringify(studio.createContentOfSaveFile('Queda'), null, 2);
    let gravou = false;
    try {
      const resposta = await fetch(`${SERVIDOR}/salvar?nome=${ARQUIVO}`, { method: 'POST', body: conteudo });
      gravou = resposta.ok;
    } catch {
      gravou = false;
    }
    if (!gravou) {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([conteudo], { type: 'application/json' }));
      link.download = ARQUIVO;
      link.click();
      URL.revokeObjectURL(link.href);
    }
    botao.textContent = gravou ? `Salvo em material/medicao/${ARQUIVO}` : `Baixado: ${ARQUIVO} (o servidor de medição está fechado)`;
    setTimeout(() => {
      botao.textContent = 'Salvar a bancada';
    }, 4000);
  });
}
