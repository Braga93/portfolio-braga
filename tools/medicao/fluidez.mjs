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
//   node tools/medicao/fluidez.mjs --roteiro  só as curvas da blocagem (a câmera e
//                                            o mapa do tempo de render/queda/roteiro.js)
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
import { adiantoEm, chaves, EFEITOS, ritmo, tempo } from '../../src/render/queda/roteiro.js';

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
  { nome: 'inclinação da chuva', unidade: '°', f: giroDaCamera, de: 0.1, ate: 0.95, tela: 0.17, visivel: 20 },
];

// As curvas da blocagem (render/queda/roteiro.js) de um efeito: a câmera.
// Valem na tela do começo ao fim. "visivel": a lente e os ângulos em graus por
// rolagem; o tamanho dele na passagem, em vezes por rolagem; a viagem da
// câmera, em unidades da cena por rolagem.
// - "pausa": a câmera pode ficar parada entre dois movimentos (a trava é falha
//   do personagem; a câmera para nos quadros-alvo, e o acento é dele:
//   docs/animation/camera-language.md, regra 7);
// - a lente só é medida até 0,90: dali a 0,93 ela reabre com a tela preta.
export function curvasDoRoteiro(efeito) {
  return [
    { nome: 'lente', unidade: '°', f: (p) => chaves(efeito.lente, p), de: 0, ate: 0.9, tela: 0, visivel: 20, pausa: true },
    { nome: 'olhar da câmera', unidade: '°', f: (p) => chaves(efeito.olhar, p), de: 0, ate: 1, tela: 0, visivel: 10, pausa: true },
    { nome: 'órbita', unidade: '°', f: (p) => chaves(efeito.orbita, p), de: 0, ate: 1, tela: 0, visivel: 20, pausa: true },
    { nome: 'arco', unidade: '°', f: (p) => chaves(efeito.arco, p), de: 0, ate: 1, tela: 0, visivel: 20, pausa: true },
    { nome: 'tamanho dele na passagem', unidade: '×', f: (p) => chaves(efeito.passagem, p), de: 0, ate: 1, tela: 0.17, visivel: 1 },
    { nome: 'viagem x', unidade: 'un', f: (p) => chaves(efeito.viagem.x, p), de: 0, ate: 1, tela: 0, visivel: 1, pausa: true },
    { nome: 'viagem y', unidade: 'un', f: (p) => chaves(efeito.viagem.y, p), de: 0, ate: 1, tela: 0, visivel: 2, pausa: true },
    { nome: 'viagem z', unidade: 'un', f: (p) => chaves(efeito.viagem.z, p), de: 0, ate: 1, tela: 0, visivel: 2, pausa: true },
    // Com o corpo adiantado ("adianta"), o tombo acontece mais cedo: o que ele
    // gira em relação à cidade, no tempo adiantado, visto de quando ele entra
    // na tela (perto de 0,16). Somado ao giro da câmera, o corpo na tela passa
    // a ser só esse giro, que tem os dois trancos antigos da "inclinação da
    // chuva" (em 0,239 e 0,949): não se contam aqui de novo.
    ...(efeito.adianta
      ? [
          {
            nome: 'tombo dele (adiantado, em relação à cidade)',
            unidade: '°',
            f: (p) => cabecaNaTela(tempo(p, efeito.lentas) + adiantoEm(p, efeito.adianta), 0),
            de: 0.1,
            ate: 0.95,
            tela: 0.16,
            visivel: 100,
            pausa: true,
          },
        ]
      : []),
  ];
}

// A gravação dele com o corpo adiantado: nunca anda para trás nem para (o piso
// é o do mundo, 5% da rolagem), o ritmo não dá degrau, e no fim do adianto ela
// volta a andar junto com o mundo. Devolve as falhas e o menor ritmo.
export function conferirAdianto(efeito) {
  const falhas = [];
  const em = (x) => tempo(x, efeito.lentas) + adiantoEm(x, efeito.adianta);
  let antes = em(0);
  let ritmoAntes = null;
  let menor = Infinity;
  let onde = 0;
  for (let x = PASSO; x <= 1 + 1e-9; x += PASSO) {
    const t = em(x);
    const r = (t - antes) / PASSO;
    if (r < -1e-9) falhas.push(`a gravação anda para trás em ${x.toFixed(3)}`);
    if (ritmoAntes !== null && Math.abs(r - ritmoAntes) > 0.1) falhas.push(`o ritmo da gravação dá um degrau em ${x.toFixed(3)} (de ${ritmoAntes.toFixed(2)} a ${r.toFixed(2)})`);
    if (r < menor) {
      menor = r;
      onde = x;
    }
    antes = t;
    ritmoAntes = r;
  }
  if (menor < 0.05) falhas.push(`a gravação para em ${onde.toFixed(3)} (ritmo ${menor.toFixed(2)})`);
  if (Math.abs(em(1) - 1) > 1e-9) falhas.push('a gravação não volta a andar junto no fim');
  return { falhas, menor, onde };
}

// O mapa do tempo de um efeito: o mundo nunca anda para trás, nunca para de
// todo (o piso é 5% da rolagem: no bullet time ele quase para de propósito), e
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
    // Cada efeito da blocagem (EFEITOS): o mapa do tempo e as curvas da câmera.
    // Do que passa sai uma linha só; do que falha, o detalhe.
    for (const [nome, efeito] of Object.entries(EFEITOS)) {
      console.log(`\nefeito "${nome}" (render/queda/roteiro.js)`);
      const { falhas, lentas } = conferirTempo(efeito.lentas);
      for (const linha of lentas) console.log(`  câmera lenta ${linha}`);
      for (const falha of falhas) {
        problema = true;
        console.log(`  mapa do tempo: ${falha}`);
      }
      if (efeito.adianta) {
        const a = conferirAdianto(efeito);
        console.log(
          `  corpo adiantado ${efeito.adianta.quanto} até ${efeito.adianta.de}, desfeito em ${efeito.adianta.ate}: a gravação anda no mínimo a ${a.menor.toFixed(2)} da rolagem (em ${a.onde.toFixed(3)})`,
        );
        for (const falha of a.falhas) {
          problema = true;
          console.log(`  corpo adiantado: ${falha}`);
        }
      }
      const passam = [];
      for (const curva of curvasDoRoteiro(efeito)) {
        const r = conferir(curva);
        tabela.push({ curva: { ...curva, nome: `${nome}: ${curva.nome}` }, r });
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
      problema = true;
      console.log(`  ${x.tipo} em ${x.em}: ${x.texto}`);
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
