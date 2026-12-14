// Lê os qps da queda no painel ?debug, do mesmo jeito em toda etapa do plano
// (docs/queda/Plano da queda.md, F0 a F6). Abre um Chrome à parte, com perfil
// temporário, em 1920 × 1080, vai a 0,20 · 0,50 · 0,80 · 0,95 da queda, em
// WebGPU e em ?webgl, e imprime a média das leituras do painel em cada ponto.
// Com "preso", lê os mesmos pontos outra vez com o clarão preso no pico (a
// opção do painel, F3): é o quanto custam os dois tons e as silhuetas.
// Com "corredor", lê o corredor dos braços em vez da queda, nos dois pontos de
// comparação do porte (docs/corredor/Porte do corredor.md): as rolagens de
// 4992 e 5453 px numa janela de 768 px de altura, 0,254 e 0,762 da seção.
// Com "controle", lê cada ponto da queda três vezes seguidas, trocando as
// opções do painel: o escolhido em 3D, o atlas no lugar dele e o 3D sem a luz
// dele. A ordem gira de um ponto para o outro. Mostra o quanto o 3D e a luz
// custam numa mesma rodada, sem depender de comparar com outro dia.
//
// Uso, com o site rodando (npm run dev):
//   node tools/medicao/qps-queda.mjs            30 s por ponto (uns 6 minutos)
//   node tools/medicao/qps-queda.mjs 15         15 s por ponto
//   node tools/medicao/qps-queda.mjs 30 preso   também com o clarão preso (uns 11 minutos)
//   node tools/medicao/qps-queda.mjs 30 corredor   o corredor (uns 3 minutos)
//   node tools/medicao/qps-queda.mjs 30 controle   3D, atlas e sem luz (uns 15 minutos)
//   node tools/medicao/qps-queda.mjs 30 tom        tom antigo e tom novo (uns 12 minutos)
//
// A janela que abre tem de ficar na frente, e a máquina parada, até o fim. Com
// outra janela na frente a leitura trava perto de 92 qps, e usar a máquina
// durante a leitura muda os números (medido em 2/12/2026; ver
// docs/queda/Linha de base.md).
// O Chrome vem da variável CHROME ou do caminho padrão; o site, de SITE.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { exigirMaquinaParada, trazerParaAFrente } from './maquina.mjs';

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SITE = process.env.SITE ?? 'http://localhost:4321/';
const PORTA = 9333;
const SEGUNDOS = Number(process.argv[2] ?? 30);
const CORREDOR = process.argv.includes('corredor');
// "tom": como "controle", mas trocando o tom da queda (antigo e novo; Plano da
// sessão 4, E1), com um ponto a mais, 0,65, onde o tom novo mostra as
// silhuetas paradas e liga o recorte delas.
const TOM = !CORREDOR && process.argv.includes('tom');
const CONTROLE = !CORREDOR && (TOM || process.argv.includes('controle'));
const COM_PRESO = !CORREDOR && !CONTROLE && process.argv.includes('preso');
// As opções do painel em "controle" e em "tom"; a primeira é como a queda roda.
const VARIANTES = TOM
  ? [
      { nome: 'tom novo', opcoes: { tom: 'novo' } },
      { nome: 'tom antigo', opcoes: { tom: 'antigo' } },
    ]
  : [
      { nome: '3d', opcoes: { escolhido: '3d', luz: 'ligada' } },
      { nome: 'atlas', opcoes: { escolhido: 'atlas', luz: 'ligada' } },
      { nome: 'sem luz', opcoes: { escolhido: '3d', luz: 'desligada' } },
    ];
const CENA = CORREDOR ? 'corredor' : 'queda';
const SECAO = CORREDOR ? 2 : 3;
// Para um teste curto, entre duas mudanças de código: PONTOS=0.5,0.8 lê só
// esses pontos e MODOS=webgpu lê só esse modo. Não vale como linha de base.
const PONTOS = process.env.PONTOS
  ? process.env.PONTOS.split(',').map(Number)
  : CORREDOR
    ? [0.254, 0.762]
    : TOM
      ? [0.2, 0.5, 0.65, 0.8, 0.95]
      : [0.2, 0.5, 0.8, 0.95];
const MODOS = (process.env.MODOS ?? 'webgpu,webgl').split(',');

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Roda na página: vai ao ponto, espera 3 s e junta as leituras do painel.
const lerPonto = (p) => `(async () => {
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  await __medicao.irPara(${SECAO}, ${p});
  await espera(3000);
  const painel = document.querySelector('pre');
  const leituras = [];
  const porSegundo = new Map();
  const inicio = performance.now();
  const olho = new MutationObserver(() => {
    const achado = /render\\s+\\w+\\s+(\\d+) fps/.exec(painel.textContent);
    if (!achado) return;
    leituras.push(Number(achado[1]));
    const segundo = Math.floor((performance.now() - inicio) / 1000);
    porSegundo.set(segundo, [...(porSegundo.get(segundo) ?? []), Number(achado[1])]);
  });
  olho.observe(painel, { childList: true, characterData: true, subtree: true });
  await espera(${SEGUNDOS} * 1000);
  olho.disconnect();
  const media = (lista) => lista.reduce((soma, x) => soma + x, 0) / lista.length;
  const segundos = [...porSegundo.values()].map(media);
  const linhas = painel.textContent.split('\\n');
  return {
    backend: /render\\s+(\\w+)/.exec(linhas[0])?.[1],
    naTela: linhas[1]?.replace(/\\s+/g, ' ').trim(),
    media: media(leituras),
    menor: Math.min(...segundos),
    maior: Math.max(...segundos),
  };
})()`;

async function ligar() {
  let alvos = null;
  for (let i = 0; i < 30 && !alvos; i += 1) {
    await espera(500);
    alvos = await fetch(`http://127.0.0.1:${PORTA}/json`).then((r) => r.json()).catch(() => null);
  }
  const pagina = alvos?.find((alvo) => alvo.type === 'page');
  if (!pagina) throw new Error('o Chrome não abriu a porta de depuração');
  const ws = new WebSocket(pagina.webSocketDebuggerUrl);
  await new Promise((ok, erro) => {
    ws.onopen = ok;
    ws.onerror = () => erro(new Error('não ligou ao Chrome'));
  });
  let id = 0;
  const pendentes = new Map();
  ws.onmessage = ({ data }) => {
    const mensagem = JSON.parse(data);
    const pedido = pendentes.get(mensagem.id);
    if (!pedido) return;
    pendentes.delete(mensagem.id);
    if (mensagem.error) pedido.erro(new Error(mensagem.error.message));
    else pedido.ok(mensagem.result);
  };
  const enviar = (method, params = {}) =>
    new Promise((ok, erro) => {
      id += 1;
      pendentes.set(id, { ok, erro });
      ws.send(JSON.stringify({ id, method, params }));
    });
  // Com limite: numa página escondida o requestAnimationFrame nunca volta.
  const avaliar = async (expression, limite) => {
    const resposta = await Promise.race([
      enviar('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }),
      espera(limite).then(() => {
        throw new Error(`a página não respondeu em ${limite / 1000} s`);
      }),
    ]);
    if (resposta.exceptionDetails) throw new Error(resposta.exceptionDetails.exception?.description ?? resposta.exceptionDetails.text);
    return resposta.result.value;
  };
  return { ws, enviar, avaliar };
}

// Lê os quatro pontos; com "preso", com o clarão da queda preso no pico.
async function lerPontos({ avaliar }, modo, preso) {
  if (!CORREDOR) await avaliar(`__medicao.opcao('queda', { clarao: '${preso ? 'preso' : 'solto'}' })`, 5000);
  const pontos = [];
  for (const p of PONTOS) {
    const ponto = await avaliar(lerPonto(p), (SEGUNDOS + 30) * 1000);
    if (ponto.backend !== modo) throw new Error(`pedi ${modo} e o painel mostra ${ponto.backend}`);
    if (ponto.naTela !== `na tela ${CENA}`) throw new Error(`a cena na tela não é a ${CENA}: ${ponto.naTela}`);
    pontos.push(ponto);
  }
  return pontos;
}

// "controle": em cada ponto, uma leitura por variante, com a ordem girando
// (a deriva da máquina não pesa sempre na mesma). Volta às opções de sempre.
async function lerVariantes({ avaliar }, modo) {
  const porVariante = VARIANTES.map(() => []);
  for (const [i, p] of PONTOS.entries()) {
    for (let k = 0; k < VARIANTES.length; k += 1) {
      const v = (i + k) % VARIANTES.length;
      await avaliar(`__medicao.opcao('queda', ${JSON.stringify({ clarao: 'solto', ...VARIANTES[v].opcoes })})`, 5000);
      const ponto = await avaliar(lerPonto(p), (SEGUNDOS + 30) * 1000);
      if (ponto.backend !== modo) throw new Error(`pedi ${modo} e o painel mostra ${ponto.backend}`);
      if (ponto.naTela !== `na tela ${CENA}`) throw new Error(`a cena na tela não é a ${CENA}: ${ponto.naTela}`);
      porVariante[v][i] = ponto;
    }
  }
  await avaliar(`__medicao.opcao('queda', ${JSON.stringify(VARIANTES[0].opcoes)})`, 5000);
  return porVariante;
}

async function medir(navegador, modo) {
  const { enviar, avaliar } = navegador;
  await enviar('Page.navigate', { url: `${SITE}?debug${modo === 'webgl' ? '&webgl' : ''}` });
  let pronto = false;
  for (let i = 0; i < 40 && !pronto; i += 1) {
    await espera(1000);
    pronto = await avaliar(`typeof __medicao === 'object' && /render\\s+\\w+\\s+\\d+ fps/.test(document.querySelector('pre')?.textContent ?? '')`, 5000).catch(() => false);
  }
  if (!pronto) throw new Error(`o site não ficou pronto em ${SITE} (npm run dev está rodando?)`);
  // O preloader e a introdução do hero acabam antes da primeira leitura.
  await espera(8000);
  if (CONTROLE) return { variantes: await lerVariantes(navegador, modo) };
  const solto = await lerPontos(navegador, modo, false);
  const preso = COM_PRESO ? await lerPontos(navegador, modo, true) : null;
  return { solto, preso };
}

// O medidor abre um Chrome por cima de tudo e só vale com a máquina parada
// (tools/medicao/maquina.mjs).
await exigirMaquinaParada('O medidor');
const perfil = await mkdtemp(join(tmpdir(), 'qps-queda-'));
const chrome = spawn(
  CHROME,
  [
    `--user-data-dir=${perfil}`,
    `--remote-debugging-port=${PORTA}`,
    '--no-first-run',
    '--no-default-browser-check',
    // Coberta por outra janela, a página continua desenhando (e a leitura sai
    // travada, em vez de o medidor ficar esperando para sempre).
    '--disable-features=CalculateNativeWinOcclusion',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--start-maximized',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

let navegador = null;
try {
  navegador = await ligar();
  await navegador.enviar('Page.enable');
  await navegador.enviar('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  if (!(await trazerParaAFrente(chrome.pid))) {
    console.log('Atenção: a janela do medidor não ficou na frente (há outro programa em tela cheia?). A leitura não vale.');
  }
  console.log(`Deixe a janela do Chrome na frente e não mexa: ${SEGUNDOS} s por ponto.`);
  const webgpu = MODOS.includes('webgpu') ? await medir(navegador, 'webgpu') : {};
  const webgl = MODOS.includes('webgl') ? await medir(navegador, 'webgl') : {};
  const n = (valor) => String(Math.round(valor)).padStart(3);
  const tabela = (titulo, gpu, gl) => {
    console.log(`\n${titulo}\nprogresso  webgpu (menor a maior)   webgl (menor a maior)`);
    PONTOS.forEach((p, i) => {
      const [a, b] = [gpu[i], gl[i]];
      console.log(`${p.toFixed(CORREDOR ? 3 : 2).replace('.', ',').padEnd(10)} ${n(a.media)}    (${n(a.menor)} a ${n(a.maior)})        ${n(b.media)}   (${n(b.menor)} a ${n(b.maior)})`);
    });
  };
  const controle = (modo, variantes) => {
    console.log(`\nControle em ${modo}: média (menor a maior)`);
    console.log(`progresso  ${VARIANTES.map((v) => v.nome.padEnd(18)).join(' ')}`);
    PONTOS.forEach((p, i) => {
      const celulas = variantes.map((lista) => `${n(lista[i].media)} (${n(lista[i].menor)} a ${n(lista[i].maior)})`.padEnd(18));
      console.log(`${p.toFixed(2).replace('.', ',').padEnd(10)} ${celulas.join(' ')}`);
    });
  };
  if (CONTROLE) {
    if (webgpu.variantes) controle('webgpu', webgpu.variantes);
    if (webgl.variantes) controle('webgl', webgl.variantes);
  } else if (webgpu.solto && webgl.solto) {
    tabela(CORREDOR ? 'O corredor como ele roda' : 'A queda como ela roda', webgpu.solto, webgl.solto);
  } else {
    console.log('MODOS com um modo só vale com "controle" ou "tom".');
  }
  if (COM_PRESO) tabela('Com o clarão preso no pico', webgpu.preso, webgl.preso);
  const todos = [webgpu.solto ?? [], webgl.solto ?? [], webgpu.preso ?? [], webgl.preso ?? [], webgpu.variantes ?? [], webgl.variantes ?? []].flat(2);
  if (todos.some((ponto) => ponto.menor < 110)) {
    console.log('\nAtenção: houve segundos abaixo de 110 qps. Se a janela saiu da frente, repita.');
  }
} finally {
  await navegador?.enviar('Browser.close').catch(() => {});
  navegador?.ws.close();
  // Espera o Chrome sair para poder apagar o perfil; se não sair, encerra.
  await Promise.race([new Promise((ok) => (chrome.exitCode === null ? chrome.once('exit', ok) : ok())), espera(10000)]);
  if (chrome.exitCode === null) chrome.kill();
  await espera(1000);
  await rm(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
}
