// Abre o site construído (dist/) na rede de casa, para o celular do Braga, e anota como ele corre lá: o que o aparelho
// diz de si (placa, tela, "reduzir movimento"), os quadros por segundo da página e da cena a cada 2 s, em que ponto da
// rolagem, e os erros. As anotações ficam só neste computador, em material/celular/medidas/ (fora do Git).
//
// O medidor é posto na página aqui, na hora de servir: não está em src/ nem em dist/, e o site publicado não mede nada.
// Uso: node tools/medicao/servidor_celular.mjs [porta]
import { createServer } from 'node:http';
import { appendFile, mkdir, readFile, stat } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = join(RAIZ, 'dist');
const MEDIDAS = join(RAIZ, 'material', 'celular', 'medidas');
const PORTA = Number(process.argv[2] ?? 4324);
const MAXIMO = 64 * 1024; // bytes por anotação
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
};

// Roda na página do celular, antes do site.
function medidor() {
  const visita = Math.random().toString(36).slice(2, 8);
  const comeco = performance.now();
  const fila = [];
  const nota = (tipo, dados) => fila.push({ visita, s: Math.round((performance.now() - comeco) / 100) / 10, tipo, ...dados });
  const mandar = () => {
    if (!fila.length) return;
    const corpo = JSON.stringify(fila.splice(0));
    if (!navigator.sendBeacon?.('/medida', corpo)) fetch('/medida', { method: 'POST', body: corpo, keepalive: true }).catch(() => {});
  };
  let placa = null;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    placa = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {}
  // (Depois de a página se montar: antes disso a tela ainda não tem a medida dela.)
  const doAparelho = () => nota('aparelho', {
    navegador: navigator.userAgent,
    placa,
    webgpu: Boolean(navigator.gpu),
    reduzir: matchMedia('(prefers-reduced-motion: reduce)').matches,
    tela: [innerWidth, innerHeight, devicePixelRatio],
    nucleos: navigator.hardwareConcurrency,
    memoria: navigator.deviceMemory,
  });
  addEventListener('DOMContentLoaded', doAparelho);
  addEventListener('error', (e) => nota('erro', { texto: String(e.message ?? e.target?.src).slice(0, 300) }), true);
  addEventListener('unhandledrejection', (e) => nota('erro', { texto: String(e.reason).slice(0, 300) }));
  const { warn, error } = console;
  console.warn = (...a) => (nota('aviso', { texto: a.map(String).join(' ').slice(0, 300) }), warn(...a));
  console.error = (...a) => (nota('erro', { texto: a.map(String).join(' ').slice(0, 300) }), error(...a));

  let cena = null;
  let estado = null;
  const Antes = window.Worker;
  window.Worker = class extends Antes {
    constructor(...a) {
      super(...a);
      cena = this;
      this.addEventListener('message', ({ data }) => {
        if (data.tipo === 'carga' && data.progresso >= etapa) {
          etapas.push([Math.round(data.progresso * 100), Math.round(performance.now() - comeco)]);
          etapa = data.progresso + 0.04;
        }
        // (As etapas da carga: em que ponto da barra, com quantos ms; o maior buraco entre dois quadros da página.)
        if (data.tipo === 'pronto') nota('pronto', { com: data.backend, telas: estado?.scroll.telas, buraco: Math.round(Math.max(0, ...quadros)), etapas: etapas.splice(0), letras: [...document.fonts].filter((f) => f.status !== 'unloaded').map((f) => `${f.family} ${f.status}`) });
        if (data.tipo === 'console') nota('console', { texto: data.texto });
        if (data.tipo === 'erro' || data.tipo === 'perdeu') nota('erro', { texto: `${data.tipo}: ${data.mensagem}` });
        if (data.tipo === 'custo' && data.id === 'celular') anotar(data);
      });
    }
    postMessage(m, ...a) {
      if (m?.tipo === 'estado') {
        const telas = m.estado.scroll.telas ?? 0;
        maiorPasso = Math.max(maiorPasso, Math.abs(telas - (estado?.scroll.telas ?? telas)));
        estado = structuredClone(m.estado);
      }
      if (m?.tipo === 'redimensionar') canvas.push(m.altura);
      super.postMessage(m, ...a);
    }
  };
  // O que atrapalhava a rolagem no iPhone (2026-12-23): a barra que muda a janela, o canvas refeito, a página que se
  // empurra sozinha. "le": quantas vezes por segundo a posição muda, lida entre dois quadros da página.
  let maiorPasso = 0;
  const etapas = [];
  let etapa = 0;
  const janela = [];
  const canvas = [];
  let empurroes = 0;
  addEventListener('resize', () => janela.push(innerHeight));
  for (const dono of [window, Element.prototype]) {
    const { scrollTo } = dono;
    dono.scrollTo = function (...a) {
      empurroes += 1;
      return scrollTo.apply(this, a);
    };
  }
  let leu = false;
  addEventListener('touchmove', () => {
    if (leu) return;
    leu = true;
    const relogio = new Antes(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 8)'], { type: 'text/javascript' })));
    const t0 = performance.now();
    const vezes = [];
    let y = scrollY;
    relogio.onmessage = () => {
      const t = performance.now();
      if (scrollY !== y) vezes.push(Math.round(t - t0));
      y = scrollY;
      if (t - t0 < 2500) return;
      relogio.terminate();
      nota('le', { mudou: vezes.length, entre: resumo(vezes.slice(1).map((v, i) => v - vezes[i])) });
    };
  }, { passive: true });
  const quadros = [];
  let antes = 0;
  const conta = (t) => {
    if (antes) quadros.push(t - antes);
    antes = t;
    requestAnimationFrame(conta);
  };
  requestAnimationFrame(conta);
  const resumo = (lista) => {
    const o = [...lista].sort((a, b) => a - b);
    const soma = o.reduce((a, b) => a + b, 0);
    const r = (x) => Math.round((x ?? 0) * 10) / 10;
    return { qps: r((o.length * 1000) / (soma || 1)), meio: r(o[o.length >> 1]), p95: r(o[Math.floor(o.length * 0.95)]), pior: r(o.at(-1)) };
  };
  let de = 0;
  function anotar(c) {
    const ate = estado?.scroll.telas ?? 0;
    nota('ritmo', {
      telas: [Math.round(de * 100) / 100, Math.round(ate * 100) / 100],
      pagina: resumo(quadros.splice(0)),
      cena: resumo(c.intervalos),
      worker: resumo(c.worker),
      passo: c.ritmo,
      nivel: c.nivel,
      placa: Math.round((c.medidaDaPlaca ?? 0) * 10) / 10,
      pixels: c.pixels,
      triangulos: c.triangulos,
      reduzir: estado?.reduzirMovimento,
      calmo: estado?.calmo,
      maiorPasso: Math.round(maiorPasso * 1000) / 1000,
      janela: janela.splice(0),
      canvas: canvas.splice(0),
      empurroes,
    });
    maiorPasso = empurroes = 0;
    de = ate;
  }
  // Só envia com a página quieta: no iPhone, o próprio envio segurava a página por um quarto de segundo.
  let mexeu = 0;
  addEventListener('scroll', () => (mexeu = performance.now()), { passive: true });
  setInterval(() => {
    // No site simples não há cena a medir: só a página, no trecho que se rolou.
    if (!document.hidden && 'simples' in document.documentElement.dataset) {
      const ate = scrollY / innerHeight;
      if (Math.abs(ate - de) > 0.05) nota('ritmo', { simples: true, telas: [Math.round(de * 100) / 100, Math.round(ate * 100) / 100], pagina: resumo(quadros), janela: janela.splice(0) });
      quadros.length = 0;
      de = ate;
    }
    if (!document.hidden && document.documentElement.dataset.render?.startsWith('web')) cena?.postMessage({ tipo: 'custo', id: 'celular', segundos: 1.8 });
    if (performance.now() - mexeu > 500 || fila.length >= 8) mandar();
  }, 2000);
  addEventListener('pagehide', () => (nota('saiu', {}), mandar()));
  document.addEventListener('visibilitychange', () => (nota(document.hidden ? 'escondeu' : 'voltou', {}), mandar()));
}
const NA_PAGINA = `<script>(${medidor})()</script>`;

// Vai na frente do código da cena: os avisos e erros do console dela, que daqui ninguém vê. (Os prédios ficaram sem pintura no
// iPhone por dias, e o único sinal estava lá.)
const NA_CENA = `{ let n = 0; for (const tipo of ['warn', 'error']) { const antes = console[tipo]; console[tipo] = (...a) => { if ((n += 1) <= 12) self.postMessage({ tipo: 'console', texto: (tipo + ': ' + a.map((x) => x?.message ?? String(x)).join(' ')).slice(0, 300) }); antes.apply(console, a); }; } }\n`;

// Os arquivos que cada aparelho pediu desde a última carga: quantos, quanto pesaram, quanto demoraram, e o mais lento.
const pedidos = new Map();
function contarPedido(pedido, resposta, nome, bytes) {
  const { remoteAddress } = pedido.socket;
  if (nome.endsWith('.html')) pedidos.set(remoteAddress, { desde: Date.now(), arquivos: 0, bytes: 0, ate: 0, lento: ['', 0] });
  const conta = pedidos.get(remoteAddress);
  if (!conta) return;
  const inicio = Date.now();
  resposta.on('finish', () => {
    const durou = Date.now() - inicio;
    conta.arquivos += 1;
    conta.bytes += bytes;
    conta.ate = Date.now() - conta.desde;
    if (durou > conta.lento[1]) conta.lento = [nome, durou];
  });
}

async function anotar(pedido, resposta) {
  let corpo = '';
  for await (const pedaco of pedido) {
    corpo += pedaco;
    if (corpo.length > MAXIMO) {
      resposta.writeHead(413).end();
      return;
    }
  }
  try {
    const linhas = JSON.parse(corpo);
    if (!Array.isArray(linhas)) throw new TypeError('não é uma lista');
    const agora = new Date();
    const pronto = linhas.find((l) => l?.tipo === 'pronto');
    if (pronto) pronto.rede = pedidos.get(pedido.socket.remoteAddress);
    const daqui = /^(::1|(::ffff:)?127\.)/.test(pedido.socket.remoteAddress); // (os meus testes, neste computador: à parte)
    await mkdir(MEDIDAS, { recursive: true });
    await appendFile(join(MEDIDAS, `${daqui ? 'testes-' : ''}${agora.toISOString().slice(0, 10)}.jsonl`), linhas.map((l) => `${JSON.stringify({ hora: agora.toISOString(), ...l })}\n`).join(''));
    resposta.writeHead(204).end();
  } catch {
    resposta.writeHead(400).end();
  }
}

createServer(async (pedido, resposta) => {
  let caminho;
  try {
    caminho = decodeURIComponent(new URL(pedido.url, 'http://x').pathname);
  } catch {
    return void resposta.writeHead(400).end(); // (um endereço torto não derruba o servidor)
  }
  if (pedido.method === 'POST' && caminho === '/medida') return void anotar(pedido, resposta);
  if (pedido.method !== 'GET' && pedido.method !== 'HEAD') return void resposta.writeHead(405).end();
  let arquivo = normalize(join(SITE, caminho));
  if (arquivo !== SITE && !arquivo.startsWith(SITE + sep)) return void resposta.writeHead(404).end();
  try {
    if ((await stat(arquivo)).isDirectory()) arquivo = join(arquivo, 'index.html');
    let dados = await readFile(arquivo);
    const tipo = extname(arquivo);
    if (tipo === '.html') dados = String(dados).replace('<head>', `<head>${NA_PAGINA}`);
    if (/^\/_astro\/app-[^/]+\.js$/.test(caminho)) dados = NA_CENA + dados;
    // Como no GitHub Pages: o navegador pergunta se o arquivo mudou, em vez de baixar tudo de novo a cada visita.
    const { mtimeMs } = await stat(arquivo);
    const etag = `"${dados.length}-${Math.round(mtimeMs)}"`; // (o tamanho já com o que se põe na frente)
    if (tipo !== '.html' && pedido.headers['if-none-match'] === etag) {
      resposta.writeHead(304, { etag });
      contarPedido(pedido, resposta, caminho, 0);
      return void resposta.end();
    }
    resposta.writeHead(200, { 'content-type': TIPOS[tipo] ?? 'application/octet-stream', 'cache-control': tipo === '.html' ? 'no-store' : 'no-cache', ...(tipo !== '.html' && { etag }) });
    contarPedido(pedido, resposta, caminho.endsWith('/') ? `${caminho}index.html` : caminho, dados.length);
    resposta.end(pedido.method === 'HEAD' ? undefined : dados);
  } catch {
    resposta.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Não achei.');
  }
}).listen(PORTA, '0.0.0.0', () => {
  const casa = Object.values(networkInterfaces()).flat().filter((r) => r.family === 'IPv4' && !r.internal);
  console.log(`O site está em http://localhost:${PORTA}/ e, na rede:`);
  casa.forEach(({ address }) => console.log(`  http://${address}:${PORTA}/`));
});
