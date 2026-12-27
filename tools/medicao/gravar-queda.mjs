// Grava a tela com a queda rolando de um ponto a outro, a passo constante, para
// o Braga julgar o movimento e para comparar o antes e o depois de uma etapa
// (docs/portfolio/queda/Plano da sessão 4.md). Abre um Chrome à parte, em tela cheia e
// com perfil temporário, como tools/medicao/qps-queda.mjs; esconde o painel
// ?debug e as pranchas da revisão da Q1; anda de "de" até "ate" em "segundos";
// e grava a tela inteira com o ffmpeg, sem áudio e sem o cursor.
//
// Uso, com o site rodando (npm run dev):
//   node tools/medicao/gravar-queda.mjs material/queda/videos/antes.mp4          60 s, de 0 a 1
//   node tools/medicao/gravar-queda.mjs saida.mp4 30 0.6 0.9                     30 s, de 0,60 a 0,90
//   node tools/medicao/gravar-queda.mjs saida.mp4 60 0 1 webgl                   com ?webgl
//
// A gravação é para olhar, não para medir: gravar tira qps do site. A máquina
// fica parada e a janela do Chrome na frente até o fim. O passo constante não
// é a mão de ninguém na roda do mouse: serve para comparar duas versões no
// mesmo passo. O julgamento de peso e de ritmo continua sendo do Braga, rolando.
// O Chrome vem da variável CHROME ou do caminho padrão; o site, de SITE.
// Com GRAVADOR=gdi, grava pelo GDI com libx264 (se a placa não tiver NVENC).
// OPCOES leva as opções de teste da queda, em JSON: OPCOES={"luz":"desligada"}.
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { exigirMaquinaParada, lerMaquina, trazerParaAFrente } from './maquina.mjs';

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const SITE = process.env.SITE ?? 'http://localhost:4321/';
const PORTA = 9334;
const SECAO = 3; // a queda em src/data/secoes.js
const [, , saidaPedida, segundosPedidos, dePedido, atePedido, modoPedido] = process.argv;
if (!saidaPedida) {
  console.error('uso: node tools/medicao/gravar-queda.mjs saida.mp4 [segundos=60] [de=0] [ate=1] [webgl]');
  process.exit(1);
}
const SAIDA = resolve(saidaPedida);
const SEGUNDOS = Number(segundosPedidos ?? 60);
const DE = Number(dePedido ?? 0);
const ATE = Number(atePedido ?? 1);
const MODO = modoPedido === 'webgl' ? 'webgl' : 'webgpu';
// As opções de teste da queda para a gravação (as do painel ?debug), em JSON.
const OPCOES = JSON.parse(process.env.OPCOES ?? '{}');
const QPS = 60;

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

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

// O ffmpeg grava a tela inteira até receber "q". Devolve quando o primeiro
// quadro saiu, para a rolagem só começar com a gravação já andando.
function gravar() {
  const entrada =
    process.env.GRAVADOR === 'gdi'
      ? ['-f', 'gdigrab', '-framerate', String(QPS), '-draw_mouse', '0', '-i', 'desktop', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '18', '-pix_fmt', 'yuv420p']
      : ['-f', 'lavfi', '-i', `ddagrab=framerate=${QPS}:draw_mouse=0`, '-c:v', 'h264_nvenc', '-preset', 'p5', '-cq', '24'];
  const ffmpeg = spawn('ffmpeg', ['-hide_banner', '-y', ...entrada, '-an', SAIDA], { stdio: ['pipe', 'ignore', 'pipe'] });
  let texto = '';
  const comecou = new Promise((ok, erro) => {
    ffmpeg.stderr.on('data', (pedaco) => {
      texto += pedaco;
      if (/frame=\s*\d+/.test(texto)) ok();
    });
    ffmpeg.once('exit', (codigo) => erro(new Error(`o ffmpeg saiu antes de gravar (código ${codigo}):\n${texto.slice(-1500)}`)));
  });
  ffmpeg.stdin.on('error', () => {});
  const parar = () =>
    new Promise((ok) => {
      if (ffmpeg.exitCode !== null) return ok();
      ffmpeg.removeAllListeners('exit');
      ffmpeg.once('exit', ok);
      ffmpeg.stdin.write('q');
      ffmpeg.stdin.end();
    });
  return { comecou, parar };
}

// A gravação pega a tela inteira: só roda com a máquina parada, e só vale se a
// janela do Chrome ficar na frente do começo ao fim (tools/medicao/maquina.mjs).
await exigirMaquinaParada('A gravação');
await mkdir(dirname(SAIDA), { recursive: true });
const perfil = await mkdtemp(join(tmpdir(), 'gravar-queda-'));
const chrome = spawn(
  CHROME,
  [
    `--user-data-dir=${perfil}`,
    `--remote-debugging-port=${PORTA}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-features=CalculateNativeWinOcclusion',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--kiosk',
    'about:blank',
  ],
  { stdio: 'ignore' },
);

let navegador = null;
let gravacao = null;
try {
  navegador = await ligar();
  const { enviar, avaliar } = navegador;
  await enviar('Page.enable');
  if (!(await trazerParaAFrente(chrome.pid))) {
    throw new Error('a janela do Chrome não ficou na frente (há outro programa em tela cheia?): nada foi gravado');
  }
  await enviar('Page.navigate', { url: `${SITE}?debug${MODO === 'webgl' ? '&webgl' : ''}` });
  let pronto = false;
  for (let i = 0; i < 40 && !pronto; i += 1) {
    await espera(1000);
    pronto = await avaliar(`typeof __medicao === 'object' && /render\\s+\\w+\\s+\\d+ fps/.test(document.querySelector('pre')?.textContent ?? '')`, 5000).catch(() => false);
  }
  if (!pronto) throw new Error(`o site não ficou pronto em ${SITE} (npm run dev está rodando?)`);
  // O preloader e a introdução do hero acabam antes de ir à queda.
  await espera(8000);
  const janela = await avaliar(`(async () => {
    const backend = /render\\s+(\\w+)/.exec(document.querySelector('pre')?.textContent ?? '')?.[1];
    // Só o que o visitante vê: sem o painel e sem as pranchas da revisão da Q1,
    // que no ?debug cobrem o site perto de 0,45, 0,65 e 0,85 (scripts/revisao-q1.js).
    for (const id of ['painel-debug', 'revisao-q1']) document.getElementById(id)?.style.setProperty('display', 'none');
    await __medicao.opcao('queda', ${JSON.stringify(OPCOES)});
    await __medicao.irPara(${SECAO}, ${DE});
    return { backend, largura: innerWidth, altura: innerHeight };
  })()`, 10000);
  if (janela.backend !== MODO) throw new Error(`pedi ${MODO} e o painel mostra ${janela.backend}`);
  console.log(`Gravando ${SEGUNDOS} s, de ${DE} a ${ATE}, em ${janela.backend}, janela de ${janela.largura} × ${janela.altura}. Não mexa até o fim.`);
  // A câmera da cidade é amortecida: espera ela chegar ao ponto de partida.
  await espera(5000);
  // De 5 em 5 s, confere se a janela continua na frente: se outra entrar, a
  // gravação teria a tela dela, e é apagada no fim.
  let saiuDaFrente = !(await trazerParaAFrente(chrome.pid));
  if (saiuDaFrente) throw new Error('a janela do Chrome saiu da frente antes de gravar: nada foi gravado');
  const vigia = setInterval(async () => {
    if ((await lerMaquina().catch(() => null))?.pidNaFrente !== chrome.pid) saiuDaFrente = true;
  }, 5000);
  gravacao = gravar();
  await gravacao.comecou;
  await espera(1000);
  await avaliar(`new Promise((ok) => {
    const inicio = performance.now();
    const passo = (agora) => {
      const x = Math.min((agora - inicio) / ${SEGUNDOS * 1000}, 1);
      __medicao.irPara(${SECAO}, ${DE} + (${ATE} - ${DE}) * x);
      if (x < 1) requestAnimationFrame(passo);
      else ok();
    };
    requestAnimationFrame(passo);
  })`, (SEGUNDOS + 30) * 1000);
  await espera(2000);
  await gravacao.parar();
  gravacao = null;
  clearInterval(vigia);
  if (saiuDaFrente || (await lerMaquina()).pidNaFrente !== chrome.pid) {
    await rm(SAIDA, { force: true });
    throw new Error('outra janela ficou na frente durante a gravação: o arquivo foi apagado');
  }
  const { size } = await stat(SAIDA);
  console.log(`Gravado: ${SAIDA} (${(size / 1048576).toFixed(1)} MB)`);
} finally {
  await gravacao?.parar().catch(() => {});
  await navegador?.enviar('Browser.close').catch(() => {});
  navegador?.ws.close();
  await Promise.race([new Promise((ok) => (chrome.exitCode === null ? chrome.once('exit', ok) : ok())), espera(10000)]);
  if (chrome.exitCode === null) chrome.kill();
  await espera(1000);
  await rm(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
}
