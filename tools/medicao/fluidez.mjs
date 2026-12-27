// Checagem de fluidez da coreografia da queda: a mesa de fluidez
// (docs/animation/receita-da-fluidez.md) aplicada ao que anda com a rolagem.
// A mesa (tools/queda_fluidez.py) mede clipes no tempo; aqui a medida é na
// rolagem, porque o site toca o giro e a descida dele pela posição da página.
// Nenhum movimento vai ao Braga sem passar aqui (Braga, 2026-12-08, depois de
// ver o tombo parar de uma vez ao deitar).
//
// Mede cada curva de scenes/queda-coreografia.js em passos de 0,0005 de
// rolagem, corta em trechos (onde a velocidade some ou cai abaixo de metade do
// menor pico vizinho) e reprova:
// - devagar-rápido-devagar (regra 1 da receita): o pico de cada trecho fora de
//   35% a 65% do trecho, ou um trecho que começa ou termina com mais de 50% do
//   pico. Um trecho que começa antes de ele aparecer na tela só é medido no fim
//   (ele já entra caindo, de propósito);
// - salto: a curva pula de um passo para o outro;
// - quina: a velocidade muda de uma vez (mais de 5% do pico num passo);
// - tranco: a aceleração muda de uma vez (mais de 10% do máximo num passo),
//   com ele na tela;
// - parada abrupta: a velocidade cai de 40% do pico (e de um valor que se vê)
//   para 10% disso em menos de 0,02 de rolagem;
// - travado: entre dois trechos, ele fica quase parado (abaixo de um quarto do
//   que se vê) por mais de 0,04 de rolagem. A pausa curta entre ações é boa
//   (regra 4); longa, vira trava.
// As pausas e os picos saem no relatório.
//
// Uso:
//   node tools/medicao/fluidez.mjs           relatório; sai com 1 se algo reprovou
//   node tools/medicao/fluidez.mjs --blender também grava a coreografia por quadro
//                                            da gravação para o Blender (o ar segue
//                                            o giro): material/queda/ultima-luz/q3/coreografia.json
//   node tools/medicao/fluidez.mjs --csv arquivo.csv   as curvas, para o gráfico
//   node tools/medicao/fluidez.mjs --roteiro  só o roteiro (a câmera, o mapa do tempo
//                                            e o corpo adiantado de render/queda/roteiro.js)
//
// A gravação 3D tem a própria medida no Blender (tools/ultima_luz_q3_queda.py:
// medir, os trancos e a penetração); esta é a da coreografia do site.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  alturaDele,
  cabecaComACidade,
  cabecaNaTela,
  giroDaCamera,
  giroDaRua,
  GRAVACAO,
  SUBIDA_DA_CABECA,
} from '../../src/render/scenes/queda-coreografia.js';
import { ARCO, CAMERAS_LENTAS, chaves, DEVORADOR, devoradorEm, faltaEm, LENTE, PASSAGEM, ritmo, tempo, TOMBO_ADIANTADO } from '../../src/render/queda/roteiro.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PASSO = 0.0005;
// A altura dele na tela, em unidades da cena da frente: 1,8 m / 2 m por unidade × 3.
const ALTURA_DELE = 2.7;

// As curvas: f(rolagem), em que unidade, de onde a onde medir, de quando ele
// está na tela (para tranco) e a menor velocidade que se vê (por unidade de
// rolagem: 100°/rolagem é 1° a cada 0,01).
export const CURVAS = [
  // O corpo dele na tela, preso à cidade (o padrão desde 2026-12-14): o tombo
  // somado ao giro da câmera. O tombo sozinho é o que ele faz em relação aos
  // prédios.
  { nome: 'corpo dele na tela (com a cidade)', unidade: '°', f: cabecaComACidade, de: 0.1, ate: 0.95, tela: 0.17, visivel: 100 },
  { nome: 'tombo dele (em relação à cidade)', unidade: '°', f: (p) => cabecaNaTela(p, 0), de: 0.1, ate: 0.95, tela: 0.17, visivel: 100, pausa: true },
  {
    nome: 'descida dele',
    unidade: 'alturas dele',
    f: (p) => alturaDele(p) / ALTURA_DELE,
    de: 0.1,
    ate: 0.95,
    tela: 0.17,
    visivel: 1,
  },
  // A chuva na tela: gira com a câmera inteira (giroDaCamera).
  // "conhecidos": o giro é a senoide do site original, copiada, e toda senoide
  // começa e acaba com a aceleração de uma vez. A uma tela por segundo são
  // 8 °/s² num giro de 90°, e o Braga aprovou este giro rolando, várias vezes.
  // (O de 0,949 é o fim da medida, e não do giro.) Aparecem sempre, sem contar
  // como falha (E4, 2026-12-15).
  { nome: 'inclinação da chuva', unidade: '°', f: giroDaCamera, de: 0.1, ate: 0.95, tela: 0.17, visivel: 20, conhecidos: [0.239, 0.949] },
];

// As curvas do roteiro (render/queda/roteiro.js): a câmera. Valem na tela do
// começo ao fim. "visivel": a lente e o arco em graus por rolagem; o tamanho
// dele na passagem, em vezes por rolagem.
// - "pausa": a câmera pode ficar parada entre dois movimentos (a trava é falha
//   do personagem; a câmera para nos quadros-alvo, e o acento é dele:
//   docs/animation/camera-language.md, regra 7);
// - a lente só é medida até 0,90: dali a 0,93 ela reabre com a tela preta.
// - com o tombo adiantado (TOMBO_ADIANTADO), ele já está de costas quando
//   entra na tela (perto de 0,16) e não gira mais em relação à cidade: o corpo
//   na tela passa a ser só o giro da câmera, que tem os dois trancos antigos
//   da "inclinação da chuva" (em 0,239 e 0,949), e eles não se contam aqui de
//   novo. O que se confere é isso mesmo: que o tombo acaba antes de ele
//   aparecer (conferirTombo).
// - "batida": o trecho em que o Devorador arma, morde e fecha. Uma mordida é um
//   golpe: anda depressa e para de uma vez, e quem amortece é o corpo, no
//   relógio (o baque, render/queda/devorador.js). Ali a parada abrupta, a quina,
//   o tranco e o "salto" (a curva é contínua; só anda muito mais que antes) são
//   de propósito (a mesma decisão das mãos: medir a batida e
//   olhar a imagem).
const BATIDA = [0.755, 0.826];
// - "aprovados": o que reprova na regra e foi aprovado em filme pelo Braga em
//   2026-12-23 (docs/portfolio/queda/Entrada na fresta.md). O Devorador se arrasta pela
//   fresta: a boca abre um pouco em 0,57 e segura, enquanto ele força a
//   passagem; ele chega no escolhido perto de 0,68, e ela acaba de abrir ali.
//   É esforço e chegada com peso, mais secos do que a regra pede. A lista diz a rolagem de cada um, e não um
//   trecho: uma falha nova continua reprovando. Mexeu na curva, a lista cai.
export function curvasDoRoteiro() {
  return [
    { nome: 'lente', unidade: '°', f: (p) => chaves(LENTE, p), de: 0, ate: 0.9, tela: 0, visivel: 20, pausa: true },
    { nome: 'arco', unidade: '°', f: (p) => chaves(ARCO, p), de: 0, ate: 1, tela: 0, visivel: 20, pausa: true },
    { nome: 'tamanho dele na passagem', unidade: '×', f: (p) => chaves(PASSAGEM, p), de: 0, ate: 1, tela: 0.17, visivel: 1 },
    // O Devorador: onde a boca está, o tamanho e o que ela faz, e o tamanho
    // na tela. "visivel": unidades (o tamanho dele), graus e alturas de tela por
    // rolagem.
    ...['atras', 'fundo', 'raio'].map((nome) => ({ nome: `devorador, ${nome}`, unidade: 'u', f: (p) => devoradorEm(p)[nome], de: 0.45, ate: 0.9, tela: 0.5, visivel: 2, pausa: true, batida: BATIDA })),
    // O que se vê da chegada: o tamanho dela na tela (1: a boca em volta dele).
    // De 0,45 a 0,70 é aproximado: supõe que ele vem reto do fundo, e na entrada
    // (render/queda/entrada.js) ele desce pela fresta; o tamanho de verdade ali é
    // de 0,05 a 0,13 maior. O que entrada.js faz com o corpo não passa por aqui:
    // julga-se em filme.
    { nome: 'devorador, o tamanho na tela', unidade: 'x', f: (p) => 8.1 / (8.1 + 0.85 * faltaEm(p)), de: 0.45, ate: 0.75, tela: 0.5, visivel: 0.5, pausa: true, aprovados: [0.644, 0.671, 0.679, 0.699] },
    ...[['olhar'], ['petala', [0.566, 0.589, 0.675]], ['ponta', [0.576, 0.745]]].map(([nome, aprovados]) => ({ nome: `devorador, ${nome}`, unidade: '°', f: (p) => chaves(DEVORADOR[nome], p), de: 0.5, ate: 0.9, tela: 0.55, visivel: 60, pausa: true, batida: BATIDA, aprovados })),
  ];
}

// O tombo adiantado: quando ele entra na tela (perto de 0,16, com a câmera que
// acompanha a passagem), o tombo já acabou, e daí em diante ele não gira em
// relação à cidade. Devolve as falhas e quantos graus faltam na entrada.
export function conferirTombo(entrada = 0.16) {
  const falhas = [];
  const falta = cabecaNaTela(tempo(entrada) + TOMBO_ADIANTADO, 0);
  if (Math.abs(falta) > 0.5) falhas.push(`ele entra na tela em ${entrada} ainda tombando (faltam ${falta.toFixed(1)}°)`);
  for (let x = entrada; x <= 1 + 1e-9; x += PASSO) {
    if (Math.abs(cabecaNaTela(tempo(x) + TOMBO_ADIANTADO, 0)) > 0.5) {
      falhas.push(`ele gira em relação à cidade em ${x.toFixed(3)}`);
      break;
    }
  }
  return { falhas, falta };
}

// O mapa do tempo: o mundo nunca anda para trás, nunca para de todo (o piso é
// 5% da rolagem), e
// o ritmo não dá quina (muda aos poucos). Devolve as falhas e os números de
// cada câmera lenta.
export function conferirTempo(lentas) {
  const falhas = [];
  let antes = tempo(0, lentas);
  let ritmoAntes = ritmo(0, lentas);
  let menor = Infinity;
  let maior = 0;
  for (let x = PASSO; x <= 1 + 1e-9; x += PASSO) {
    const t = tempo(x, lentas);
    const r = ritmo(x, lentas);
    if (t < antes - 1e-12) falhas.push(`o mundo anda para trás em ${x.toFixed(3)}`);
    if (Math.abs(r - ritmoAntes) > 0.1) falhas.push(`o ritmo dá um degrau em ${x.toFixed(3)} (de ${ritmoAntes.toFixed(2)} a ${r.toFixed(2)})`);
    menor = Math.min(menor, r);
    maior = Math.max(maior, r);
    antes = t;
    ritmoAntes = r;
  }
  if (menor < 0.05) falhas.push(`o mundo para (ritmo ${menor.toFixed(2)})`);
  if (Math.abs(tempo(1, lentas) - 1) > 1e-9) falhas.push('o tempo não volta a andar junto no fim');
  const resumo = lentas.map((c) => {
    let fundo = Infinity;
    let topo = 0;
    for (let x = c.de; x <= c.ate; x += PASSO) {
      fundo = Math.min(fundo, ritmo(x, lentas));
      topo = Math.max(topo, ritmo(x, lentas));
    }
    return `${c.de}–${c.ate}: o mundo desce a ${fundo.toFixed(2)} da rolagem e recupera a ${topo.toFixed(2)}`;
  });
  return { falhas, lentas: resumo, menor, maior };
}

export function conferir({ f, de, ate, tela, visivel, pausa = false }) {
  const p = [];
  for (let x = de; x <= ate + 1e-9; x += PASSO) p.push(x);
  const q = p.map(f);
  const n = q.length;
  const v = q.map((_, i) => (q[Math.min(i + 1, n - 1)] - q[Math.max(i - 1, 0)]) / (p[Math.min(i + 1, n - 1)] - p[Math.max(i - 1, 0)]));
  const s = v.map(Math.abs);
  const a = v.map((_, i) => (v[Math.min(i + 1, n - 1)] - v[Math.max(i - 1, 0)]) / (p[Math.min(i + 1, n - 1)] - p[Math.max(i - 1, 0)]));
  const pico = Math.max(...s);
  const amax = Math.max(...a.map(Math.abs));
  const picoPerto = (i) => {
    const r = Math.round(0.1 / PASSO);
    let m = 0;
    for (let k = Math.max(0, i - r); k <= Math.min(n - 1, i + r); k += 1) m = Math.max(m, s[k]);
    return m;
  };
  const achados = [];
  const marcar = (tipo, i, texto) => {
    if (!achados.some((x) => x.tipo === tipo && Math.abs(x.em - p[i]) < 0.02)) achados.push({ tipo, em: +p[i].toFixed(3), texto });
  };
  const passos = (q.slice(1).map((y, i) => Math.abs(y - q[i]))).filter((d) => d > 0).sort((x, y) => x - y);
  const mediana = passos[Math.floor(passos.length / 2)] ?? 0;
  for (let i = 0; i < n - 1; i += 1) {
    const d = Math.abs(q[i + 1] - q[i]);
    if (d > 20 * mediana && d > visivel * PASSO * 4) marcar('salto', i, `pula ${d.toFixed(2)}`);
    if (Math.abs(v[i + 1] - v[i]) > 0.05 * pico) marcar('quina', i, `a velocidade muda ${Math.abs(v[i + 1] - v[i]).toFixed(0)} de uma vez`);
    if (p[i] >= tela && Math.abs(a[i + 1] - a[i]) > 0.1 * amax) marcar('tranco', i, 'a aceleração muda de uma vez');
  }
  for (let i = 0; i < n; i += 1) {
    if (p[i] < tela) continue;
    const alto = Math.max(0.4 * picoPerto(i), visivel);
    if (s[i] < alto) continue;
    for (let j = i + 1; j < n && p[j] - p[i] < 0.02; j += 1) {
      if (s[j] <= 0.1 * s[i]) {
        marcar('parada abrupta', i, `de ${s[i].toFixed(0)} a ${s[j].toFixed(0)} em ${(p[j] - p[i]).toFixed(3)}`);
        break;
      }
    }
  }
  // Travado: um trecho parado (abaixo de 1/4 do que se vê) entre dois em movimento.
  let i = 0;
  while (i < n) {
    if (s[i] >= visivel / 4 || p[i] < tela) {
      i += 1;
      continue;
    }
    let j = i;
    while (j < n && s[j] < visivel / 4) j += 1;
    const r = Math.round(0.1 / PASSO);
    const antes = Math.max(0, ...s.slice(Math.max(0, i - r), i));
    const depois = Math.max(0, ...s.slice(j, j + r));
    if (!pausa && j < n && antes >= visivel && depois >= visivel && p[j - 1] - p[i] > 0.04) {
      marcar('travado', i, `parado de ${p[i].toFixed(3)} a ${p[j - 1].toFixed(3)}`);
    }
    i = j;
  }
  // Trechos (regra 1): corta onde a velocidade some (1% do pico) e nos vales
  // abaixo de metade do menor pico vizinho.
  const cortes = [];
  let dentro = false;
  for (let k = 0; k < n; k += 1) {
    const anda = s[k] > 0.01 * pico;
    if (anda !== dentro) cortes.push(k);
    dentro = anda;
  }
  if (dentro) cortes.push(n - 1);
  const trechos = [];
  for (let k = 0; k + 1 < cortes.length; k += 2) {
    // Dentro de um trecho em movimento, os vales fundos também cortam.
    let ini = cortes[k];
    const fim = cortes[k + 1];
    let topo = ini;
    for (let m = ini + 1; m < fim; m += 1) {
      if (s[m] > s[topo]) topo = m;
      const vale = s[m] < s[m - 1] && s[m] <= s[m + 1];
      if (!vale) continue;
      let depois = m;
      for (let r = m + 1; r < fim; r += 1) if (s[r] > s[depois]) depois = r;
      if (s[m] < 0.5 * Math.min(s[topo], s[depois])) {
        trechos.push([ini, m]);
        ini = m;
        topo = m;
      }
    }
    trechos.push([ini, fim]);
  }
  const caminhoTotal = s.reduce((x, y) => x + y * PASSO, 0);
  const medidos = [];
  for (const [ini, fim] of trechos) {
    let caminho = 0;
    let topo = ini;
    for (let m = ini; m <= fim; m += 1) {
      caminho += s[m] * PASSO;
      if (s[m] > s[topo]) topo = m;
    }
    if (caminho < 0.05 * caminhoTotal) continue;
    const onde = (p[topo] - p[ini]) / (p[fim] - p[ini]);
    const visto = p[ini] >= tela;
    medidos.push({ de: +p[ini].toFixed(3), ate: +p[fim].toFixed(3), pico: +(100 * onde).toFixed(0), visto });
    if (visto && (onde < 0.35 || onde > 0.65)) marcar('devagar-rápido-devagar', topo, `pico a ${(100 * onde).toFixed(0)}% do trecho ${p[ini].toFixed(3)}–${p[fim].toFixed(3)}`);
    if (visto && s[ini] > 0.5 * s[topo]) marcar('devagar-rápido-devagar', ini, 'o trecho começa rápido');
    if (s[fim] > 0.5 * s[topo]) marcar('devagar-rápido-devagar', fim, 'o trecho termina rápido');
  }
  // Os vales: o mais lento entre dois picos (para ver o quanto ele desacelera).
  const vales = [];
  for (let k = 1; k < n - 1; k += 1) {
    if (p[k] > tela && s[k] < s[k - 1] && s[k] <= s[k + 1] && s[k] > 0) vales.push({ em: +p[k].toFixed(3), velocidade: +s[k].toFixed(1) });
  }
  return { p, q, v, pico, vales, trechos: medidos, achados };
}

async function principal() {
  const args = process.argv.slice(2);
  let problema = false;
  const tabela = [];
  const soRoteiro = args.includes('--roteiro');
  if (soRoteiro) {
    // O roteiro: o mapa do tempo, o tombo adiantado e as curvas da câmera.
    // Do que passa sai uma linha só; do que falha, o detalhe.
    {
      console.log('\no roteiro (render/queda/roteiro.js)');
      const { falhas, lentas } = conferirTempo(CAMERAS_LENTAS);
      for (const linha of lentas) console.log(`  câmera lenta ${linha}`);
      for (const falha of falhas) {
        problema = true;
        console.log(`  mapa do tempo: ${falha}`);
      }
      const a = conferirTombo();
      console.log(`  tombo adiantado ${TOMBO_ADIANTADO}: quando ele entra na tela (0,16) faltam ${a.falta.toFixed(1)}° de tombo; a gravação anda com o mundo`);
      for (const falha of a.falhas) {
        problema = true;
        console.log(`  tombo adiantado: ${falha}`);
      }
      const passam = [];
      for (const curva of curvasDoRoteiro()) {
        const r = conferir(curva);
        tabela.push({ curva: { ...curva, nome: `roteiro: ${curva.nome}` }, r });
        const naBatida = (x) => curva.batida && x.em >= curva.batida[0] && x.em <= curva.batida[1];
        const batidas = r.achados.filter(naBatida).length;
        r.achados = r.achados.filter((x) => !naBatida(x));
        if (batidas > 0) console.log(`  ${curva.nome}: ${batidas} paradas e quinas na mordida (${curva.batida.join(' a ')}), de propósito`);
        const jaAprovado = (x) => curva.aprovados?.some((em) => Math.abs(em - x.em) < 0.002);
        for (const x of r.achados.filter(jaAprovado)) console.log(`  ${curva.nome}: ${x.tipo} em ${x.em} (${x.texto}): reprova na regra, aprovado em filme`);
        r.achados = r.achados.filter((x) => !jaAprovado(x));
        if (r.achados.length === 0) {
          if (r.pico > 0) passam.push(`${curva.nome} (pico ${r.pico.toFixed(r.pico < 10 ? 1 : 0)} ${curva.unidade} por rolagem)`);
          continue;
        }
        console.log(`  ${curva.nome}:`);
        for (const x of r.achados) {
          problema = true;
          console.log(`    ${x.tipo} em ${x.em}: ${x.texto}`);
        }
      }
      console.log(`  passam${falhas.length === 0 ? ' (com o mapa do tempo)' : ''}: ${passam.join('; ')}`);
    }
  }
  for (const curva of soRoteiro ? [] : CURVAS) {
    const r = conferir(curva);
    tabela.push({ curva, r });
    console.log(`\n${curva.nome} (${curva.unidade}; velocidade por unidade de rolagem)`);
    console.log(`  pico ${r.pico.toFixed(0)}; vales: ${r.vales.map((x) => `${x.velocidade} em ${x.em}`).join(', ') || 'nenhum'}`);
    for (const t of r.trechos) console.log(`  trecho ${t.de}–${t.ate}: pico a ${t.pico}% ${t.visto ? '' : '(começa fora da tela)'}`);
    if (r.achados.length === 0) console.log('  passa: devagar-rápido-devagar, sem salto, quina, tranco, parada abrupta nem trava');
    for (const x of r.achados) {
      const conhecido = x.tipo === 'tranco' && curva.conhecidos?.some((em) => Math.abs(em - x.em) < 0.002);
      if (!conhecido) problema = true;
      console.log(`  ${x.tipo} em ${x.em}: ${x.texto}${conhecido ? ' (conhecido: a curva do original)' : ''}`);
    }
  }
  const csv = args.indexOf('--csv');
  if (csv >= 0) {
    const linhas = ['curva;rolagem;valor;velocidade'];
    for (const { curva, r } of tabela) r.p.forEach((x, k) => linhas.push(`${curva.nome};${x.toFixed(4)};${r.q[k].toFixed(4)};${r.v[k].toFixed(3)}`));
    await writeFile(args[csv + 1], linhas.join('\n'));
  }
  if (args.includes('--blender')) {
    // Um quadro por 1/30 s dos 24 s da gravação, de GRAVACAO[0] a GRAVACAO[1].
    const fps = 30;
    const segundos = 24;
    const quadros = [];
    for (let k = 0; k <= fps * segundos; k += 1) {
      const p = GRAVACAO[0] + ((GRAVACAO[1] - GRAVACAO[0]) * k) / (fps * segundos);
      quadros.push({ quadro: k + 1, rolagem: +p.toFixed(5), cabeca: +cabecaNaTela(p).toFixed(3), rua: +giroDaRua(p).toFixed(3) });
    }
    const saida = join(RAIZ, 'material', 'queda', 'ultima-luz', 'q3', 'coreografia.json');
    await mkdir(dirname(saida), { recursive: true });
    const subida = (Math.atan2(SUBIDA_DA_CABECA, 1) * 180) / Math.PI;
    // A seção inteira, de 0,002 em 0,002 de rolagem, para as gravações da massa
    // (Q4), que tocam noutro trecho: a cabeça, a rua e quanto acima do lugar
    // dele ele ainda está (em unidades da cena da frente, como DE_ONDE_CAI).
    const trilha = [];
    for (let k = 0; k <= 500; k += 1) {
      const p = k / 500;
      trilha.push([+p.toFixed(3), +cabecaNaTela(p).toFixed(3), +giroDaRua(p).toFixed(3), +alturaDele(p).toFixed(4)]);
    }
    await writeFile(saida, JSON.stringify({ fps, segundos, gravacao: GRAVACAO, subida_da_cabeca: +subida.toFixed(3), quadros, trilha }));
    console.log(`\ngravado ${saida}`);
  }
  process.exitCode = problema ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) principal();
