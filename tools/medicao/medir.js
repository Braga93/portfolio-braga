// Medição de painéis em quadros de vídeo ou imagens.
//
// Pensado para a seção de projetos: painéis coloridos sobre fundo claro. Para
// cada quadro:
//   1. separa o fundo (claro e sem cor) do resto;
//   2. "abre" a máscara (erode e depois dilata) para apagar traços finos, como
//      letras de terminal e o HTML por cima;
//   3. separa as manchas que sobram; cada mancha grande é um painel;
//   4. em cada borda do painel (cima, baixo, esquerda, direita), pega o contorno
//      só no miolo da borda, longe dos cantos arredondados, e ajusta uma reta e
//      uma parábola. A reta dá a inclinação; a parábola, o quanto a borda curva.
// Bordas encostadas na beira do quadro são marcadas como inválidas.
//
// Ângulos em graus, positivos no sentido anti-horário (como na tela: a borda de
// cima "subindo para a direita" dá ângulo positivo). Posições em fração do quadro
// (0 a 1, origem no canto de cima à esquerda).

export const PADRAO = {
  largura: 640, // largura de trabalho, em pixels
  // Brilho médio acima disso, com pouca cor, é fundo. Medido na gravação: o
  // fundo é 255, a névoa do pé da tela 226–250 e o cinza mais claro do TRIAR ~215.
  claroMinimo: 222,
  corMaxima: 28, // diferença entre o maior e o menor canal abaixo disso é "sem cor"
  abertura: 2, // raio da abertura, em pixels de trabalho
  areaMinima: 0.004, // fração do quadro para uma mancha contar como painel
  brilhoMaximoPainel: 228, // mancha mais clara que isso, em média, é névoa ou texto, não painel
  miolo: 0.2, // fração de cada borda descartada em cada ponta
  coerencia: 12, // graus que uma lateral pode discordar das bordas de cima e de baixo
};

const graus = (rad) => (rad * 180) / Math.PI;

// ---------- leitura de quadros ----------

export async function abrirVideo(url) {
  const video = document.createElement('video');
  video.muted = true;
  video.preload = 'auto';
  video.src = url;
  await new Promise((ok, erro) => {
    video.addEventListener('loadedmetadata', ok, { once: true });
    video.addEventListener('error', () => erro(new Error(`não abriu ${url}`)), { once: true });
  });
  return video;
}

async function irAoTempo(video, t) {
  if (Math.abs(video.currentTime - t) < 1e-4 && video.readyState >= 2) return;
  await new Promise((ok) => {
    video.addEventListener('seeked', ok, { once: true });
    video.currentTime = t;
  });
}

// recorte: { x, y, w, h } em pixels da fonte (para tirar a barra do navegador).
function lerFonte(fonte, recorte, largura) {
  const fw = fonte.videoWidth || fonte.naturalWidth || fonte.width;
  const fh = fonte.videoHeight || fonte.naturalHeight || fonte.height;
  const r = recorte ?? { x: 0, y: 0, w: fw, h: fh };
  const altura = Math.round((largura * r.h) / r.w);
  const tela = new OffscreenCanvas(largura, altura);
  const g = tela.getContext('2d', { willReadFrequently: true });
  g.drawImage(fonte, r.x, r.y, r.w, r.h, 0, 0, largura, altura);
  return g.getImageData(0, 0, largura, altura);
}

export async function quadroDoVideo(video, t, { recorte, largura = PADRAO.largura } = {}) {
  await irAoTempo(video, t);
  return lerFonte(video, recorte, largura);
}

export async function quadroDaImagem(url, { recorte, largura = PADRAO.largura } = {}) {
  const imagem = new Image();
  imagem.src = url;
  await imagem.decode();
  return lerFonte(imagem, recorte, largura);
}

// ---------- máscara e manchas ----------

function mascaraDePaineis(dados, op) {
  const { width: w, height: h, data } = dados;
  const m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const brilho = (r + g + b) / 3;
    const cor = Math.max(r, g, b) - Math.min(r, g, b);
    m[i] = brilho > op.claroMinimo && cor < op.corMaxima ? 0 : 1;
  }
  return m;
}

// Erode (ou dilata) com um quadrado de lado 2r+1, separável.
function filtroQuadrado(m, w, h, r, erodir) {
  const alvo = erodir ? 1 : 0;
  const tmp = new Uint8Array(w * h);
  const saida = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let v = alvo;
      for (let k = -r; k <= r && v === alvo; k += 1) {
        const xx = Math.min(Math.max(x + k, 0), w - 1);
        if (m[y * w + xx] !== alvo) v = 1 - alvo;
      }
      tmp[y * w + x] = v;
    }
  }
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let v = alvo;
      for (let k = -r; k <= r && v === alvo; k += 1) {
        const yy = Math.min(Math.max(y + k, 0), h - 1);
        if (tmp[yy * w + x] !== alvo) v = 1 - alvo;
      }
      saida[y * w + x] = v;
    }
  }
  return saida;
}

// Fundo de verdade é o que se alcança a partir da beira do quadro; o resto
// (textos brancos dentro de um painel, por exemplo) vira parte do painel.
function preencherBuracos(m, w, h) {
  const alcancado = new Uint8Array(w * h);
  const pilha = [];
  const tentar = (i) => {
    if (!m[i] && !alcancado[i]) {
      alcancado[i] = 1;
      pilha.push(i);
    }
  };
  for (let x = 0; x < w; x += 1) {
    tentar(x);
    tentar((h - 1) * w + x);
  }
  for (let y = 0; y < h; y += 1) {
    tentar(y * w);
    tentar(y * w + w - 1);
  }
  while (pilha.length) {
    const i = pilha.pop();
    const x = i % w;
    if (x > 0) tentar(i - 1);
    if (x < w - 1) tentar(i + 1);
    if (i >= w) tentar(i - w);
    if (i < w * (h - 1)) tentar(i + w);
  }
  const saida = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i += 1) saida[i] = alcancado[i] ? 0 : 1;
  return saida;
}

function manchas(m, w, h, areaMinima) {
  const rotulo = new Int32Array(w * h);
  const lista = [];
  const pilha = [];
  let atual = 0;
  for (let inicio = 0; inicio < w * h; inicio += 1) {
    if (!m[inicio] || rotulo[inicio]) continue;
    atual += 1;
    const pixels = [];
    pilha.push(inicio);
    rotulo[inicio] = atual;
    while (pilha.length) {
      const i = pilha.pop();
      pixels.push(i);
      const x = i % w;
      const y = (i - x) / w;
      if (x > 0 && m[i - 1] && !rotulo[i - 1]) { rotulo[i - 1] = atual; pilha.push(i - 1); }
      if (x < w - 1 && m[i + 1] && !rotulo[i + 1]) { rotulo[i + 1] = atual; pilha.push(i + 1); }
      if (y > 0 && m[i - w] && !rotulo[i - w]) { rotulo[i - w] = atual; pilha.push(i - w); }
      if (y < h - 1 && m[i + w] && !rotulo[i + w]) { rotulo[i + w] = atual; pilha.push(i + w); }
    }
    if (pixels.length >= areaMinima * w * h) lista.push(pixels);
  }
  return lista;
}

// ---------- bordas ----------

// Mínimos quadrados de v = a + b·u (+ c·u² se quadratica).
function ajustar(pontos, quadratica) {
  const n = pontos.length;
  if (n < 6) return null;
  const mu = pontos.reduce((s, p) => s + p[0], 0) / n;
  if (!quadratica) {
    let suu = 0;
    let suv = 0;
    let sv = 0;
    for (const [u, v] of pontos) {
      suu += (u - mu) ** 2;
      suv += (u - mu) * v;
      sv += v;
    }
    const b = suu > 0 ? suv / suu : 0;
    const a = sv / n - b * mu;
    let erro = 0;
    for (const [u, v] of pontos) erro += (v - (a + b * u)) ** 2;
    return { a, b, erro: Math.sqrt(erro / n) };
  }
  // Parábola centrada em mu: v = a + b·(u−mu) + c·(u−mu)²; resolve 3×3.
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
  for (const [u0, v] of pontos) {
    const u = u0 - mu;
    s0 += 1; s1 += u; s2 += u * u; s3 += u * u * u; s4 += u ** 4;
    t0 += v; t1 += u * v; t2 += u * u * v;
  }
  const det = (m) => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
  const M = [s0, s1, s2, s1, s2, s3, s2, s3, s4];
  const D = det(M);
  if (Math.abs(D) < 1e-9) return null;
  const a = det([t0, s1, s2, t1, s2, s3, t2, s3, s4]) / D;
  const b = det([s0, t0, s2, s1, t1, s3, s2, t2, s4]) / D;
  const c = det([s0, s1, t0, s1, s2, t1, s2, s3, t2]) / D;
  return { a, b, c, mu };
}

// Contorno de uma borda: para cada coluna (cima/baixo) ou linha (esquerda/direita)
// do miolo da mancha, o pixel mais extremo naquele lado.
function borda(pixels, w, h, caixa, lado, miolo) {
  const horizontal = lado === 'cima' || lado === 'baixo';
  const [x0, y0, x1, y1] = caixa;
  const extremo = new Map();
  for (const i of pixels) {
    const x = i % w;
    const y = (i - x) / w;
    const chave = horizontal ? x : y;
    const valor = horizontal ? y : x;
    const antes = extremo.get(chave);
    const maisExtremo = lado === 'cima' || lado === 'esquerda' ? valor < antes : valor > antes;
    if (antes === undefined || maisExtremo) extremo.set(chave, valor);
  }
  const [ini, fim] = horizontal ? [x0, x1] : [y0, y1];
  const corte = (fim - ini) * miolo;
  const limite = horizontal ? h - 1 : w - 1;
  const pontos = [];
  let encostados = 0;
  for (const [chave, valor] of extremo) {
    if (chave < ini + corte || chave > fim - corte) continue;
    if (valor <= 0 || valor >= limite) {
      encostados += 1;
      continue;
    }
    pontos.push([chave, valor]);
  }
  const total = pontos.length + encostados;
  // Ajuste resistente: refaz a reta só com os pontos perto dela, para que um
  // trecho do conteúdo claro do painel (que some no fundo) não puxe a borda.
  let usados = pontos;
  let reta = ajustar(usados, false);
  for (let volta = 0; volta < 4 && reta; volta += 1) {
    const residuos = usados.map(([u, v]) => Math.abs(v - (reta.a + reta.b * u))).sort((p, q) => p - q);
    const tolerancia = Math.max(1.5, 3 * residuos[Math.floor(residuos.length / 2)]);
    const proximos = pontos.filter(([u, v]) => Math.abs(v - (reta.a + reta.b * u)) <= tolerancia);
    if (proximos.length < 8) break;
    usados = proximos;
    reta = ajustar(usados, false);
  }
  if (!reta) return { valida: false };
  const valida = total > 0 && pontos.length / total > 0.85 && usados.length / pontos.length > 0.7 && usados.length >= 8;
  const curva = ajustar(usados, true);
  // Ângulo anti-horário em graus.
  // Bordas de cima/baixo: v = y, u = x; subir para a direita é b < 0.
  // Bordas laterais: v = x, u = y; o ângulo é o quanto a borda tomba em relação à vertical,
  // anti-horário quando o pé vai para a direita (b > 0).
  const angulo = horizontal ? graus(Math.atan(-reta.b)) : graus(Math.atan(reta.b));
  // Flecha: quanto o meio da borda se afasta da reta entre as pontas, em pixels,
  // positivo para fora do painel.
  let flecha = null;
  if (curva) {
    const meia = (fim - ini) * (0.5 - miolo);
    const desvio = -curva.c * meia * meia; // meio menos média das pontas
    // Para fora do painel: em cima e à esquerda é diminuindo a coordenada.
    flecha = lado === 'cima' || lado === 'esquerda' ? -desvio : desvio;
  }
  return { valida, a: reta.a, b: reta.b, erro: reta.erro, angulo, flecha, pontos: pontos.length, encostados };
}

function cruzar(horiz, vert) {
  // horiz: y = a1 + b1·x ; vert: x = a2 + b2·y
  if (!horiz?.valida || !vert?.valida) return null;
  const y = (horiz.a + horiz.b * vert.a) / (1 - horiz.b * vert.b);
  const x = vert.a + vert.b * y;
  return [x, y];
}

// ---------- medição ----------

export function medirImagem(dados, opcoes = {}) {
  const op = { ...PADRAO, ...opcoes };
  const { width: w, height: h } = dados;
  let m = mascaraDePaineis(dados, op);
  m = filtroQuadrado(m, w, h, op.abertura, true);
  m = filtroQuadrado(m, w, h, op.abertura, false);
  m = preencherBuracos(m, w, h);
  const brilhoMedio = (pixels) => {
    let soma = 0;
    for (const i of pixels) soma += (dados.data[i * 4] + dados.data[i * 4 + 1] + dados.data[i * 4 + 2]) / 3;
    return soma / pixels.length;
  };
  const paineis = manchas(m, w, h, op.areaMinima).filter((pixels) => brilhoMedio(pixels) < op.brilhoMaximoPainel).map((pixels) => {
    let sx = 0;
    let sy = 0;
    let x0 = w;
    let y0 = h;
    let x1 = 0;
    let y1 = 0;
    for (const i of pixels) {
      const x = i % w;
      const y = (i - x) / w;
      sx += x;
      sy += y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    const caixa = [x0, y0, x1, y1];
    const bordas = {};
    for (const lado of ['cima', 'baixo', 'esquerda', 'direita']) bordas[lado] = borda(pixels, w, h, caixa, lado, op.miolo);
    // Coerência: num painel, as laterais tombam mais ou menos o quanto as bordas
    // de cima e de baixo giram. Uma lateral muito diferente pegou o conteúdo do
    // painel (um trecho claro que some no fundo), não a borda.
    const horizontais = ['cima', 'baixo'].filter((lado) => bordas[lado].valida).map((lado) => bordas[lado].angulo);
    if (horizontais.length) {
      const giro = horizontais.reduce((soma, a) => soma + a, 0) / horizontais.length;
      for (const lado of ['esquerda', 'direita']) {
        if (bordas[lado].valida && Math.abs(bordas[lado].angulo - giro) > op.coerencia) bordas[lado].valida = false;
      }
    }
    const cantos = {
      cimaEsquerda: cruzar(bordas.cima, bordas.esquerda),
      cimaDireita: cruzar(bordas.cima, bordas.direita),
      baixoEsquerda: cruzar(bordas.baixo, bordas.esquerda),
      baixoDireita: cruzar(bordas.baixo, bordas.direita),
    };
    const norm = ([x, y]) => [x / w, y / h];
    return {
      area: pixels.length / (w * h),
      centro: [sx / pixels.length / w, sy / pixels.length / h],
      caixa: [x0 / w, y0 / h, x1 / w, y1 / h],
      encosta: { cima: y0 <= 0, baixo: y1 >= h - 1, esquerda: x0 <= 0, direita: x1 >= w - 1 },
      bordas: Object.fromEntries(
        Object.entries(bordas).map(([lado, b]) => [
          lado,
          b.valida === undefined || !('angulo' in b)
            ? { valida: false }
            : {
                valida: b.valida,
                angulo: +b.angulo.toFixed(2),
                // flecha em fração do quadro (altura para cima/baixo, largura para as laterais)
                flecha: b.flecha === null ? null : +(b.flecha / (lado === 'cima' || lado === 'baixo' ? h : w)).toFixed(4),
                erro: +b.erro.toFixed(2),
                a: b.a,
                b: b.b,
              },
        ]),
      ),
      cantos: Object.fromEntries(Object.entries(cantos).map(([k, c]) => [k, c ? norm(c).map((v) => +v.toFixed(4)) : null])),
      _pixels: pixels,
    };
  });
  // Do maior para o menor, e sem os pixels na saída final.
  paineis.sort((p, q) => q.area - p.area);
  return { largura: w, altura: h, paineis, _mascara: m };
}

// ---------- folha de conferência ----------

const CORES = ['#ff2d55', '#00c2ff', '#ffb300', '#7cff4f', '#c86bff'];

export function desenharConferencia(g, dados, medida, x, y, escala, rotulo) {
  const w = dados.width;
  const h = dados.height;
  const tela = new OffscreenCanvas(w, h);
  tela.getContext('2d').putImageData(dados, 0, 0);
  g.drawImage(tela, x, y, w * escala, h * escala);
  medida.paineis.forEach((p, k) => {
    const cor = CORES[k % CORES.length];
    g.strokeStyle = cor;
    g.fillStyle = cor;
    g.lineWidth = 2;
    for (const [lado, b] of Object.entries(p.bordas)) {
      if (!('a' in b)) continue;
      g.setLineDash(b.valida ? [] : [4, 4]);
      g.beginPath();
      if (lado === 'cima' || lado === 'baixo') {
        const xa = p.caixa[0] * w;
        const xb = p.caixa[2] * w;
        g.moveTo(x + xa * escala, y + (b.a + b.b * xa) * escala);
        g.lineTo(x + xb * escala, y + (b.a + b.b * xb) * escala);
      } else {
        const ya = p.caixa[1] * h;
        const yb = p.caixa[3] * h;
        g.moveTo(x + (b.a + b.b * ya) * escala, y + ya * escala);
        g.lineTo(x + (b.a + b.b * yb) * escala, y + yb * escala);
      }
      g.stroke();
    }
    g.setLineDash([]);
    for (const c of Object.values(p.cantos)) {
      if (!c) continue;
      g.beginPath();
      g.arc(x + c[0] * w * escala, y + c[1] * h * escala, 4, 0, Math.PI * 2);
      g.fill();
    }
    const cima = p.bordas.cima.valida ? `c ${p.bordas.cima.angulo}°` : '';
    const baixo = p.bordas.baixo.valida ? `b ${p.bordas.baixo.angulo}°` : '';
    g.font = 'bold 12px monospace';
    g.fillText(`${k}: ${cima} ${baixo}`, x + p.centro[0] * w * escala - 40, y + p.centro[1] * h * escala);
  });
  g.fillStyle = '#000';
  g.fillRect(x, y, 90, 18);
  g.fillStyle = '#ff0';
  g.font = 'bold 13px monospace';
  g.fillText(rotulo, x + 4, y + 13);
}

// ---------- gravação de resultados ----------

export async function salvar(nome, conteudo, tipo = 'application/octet-stream') {
  const corpo = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo });
  const resposta = await fetch(`/salvar?nome=${encodeURIComponent(nome)}`, { method: 'POST', body: corpo });
  if (!resposta.ok) throw new Error(`não salvou ${nome}`);
  return resposta.text();
}

function limpar(medida) {
  return { ...medida, _mascara: undefined, paineis: medida.paineis.map(({ _pixels, ...p }) => p) };
}

// Mede uma lista de quadros (de vídeo ou imagens) e grava:
//   <nome>.json  com as medidas de cada quadro
//   <nome>.jpg   uma folha de conferência com as retas e cantos desenhados
// fontes: [{ rotulo, ler: () => Promise<ImageData> }]
export async function medirSerie(nome, fontes, { colunas = 4, opcoes = {} } = {}) {
  const resultados = [];
  let folha = null;
  let g = null;
  for (const [k, fonte] of fontes.entries()) {
    const dados = await fonte.ler();
    const medida = medirImagem(dados, opcoes);
    if (!folha) {
      const linhas = Math.ceil(fontes.length / colunas);
      folha = new OffscreenCanvas(dados.width * colunas * 0.75, dados.height * linhas * 0.75);
      g = folha.getContext('2d');
    }
    desenharConferencia(g, dados, medida, (k % colunas) * dados.width * 0.75, Math.floor(k / colunas) * dados.height * 0.75, 0.75, fonte.rotulo);
    resultados.push({ rotulo: fonte.rotulo, ...limpar(medida) });
  }
  await salvar(`${nome}.json`, JSON.stringify(resultados, null, 1), 'application/json');
  await salvar(`${nome}.jpg`, await folha.convertToBlob({ type: 'image/jpeg', quality: 0.85 }));
  return resultados.map((r) => ({
    rotulo: r.rotulo,
    paineis: r.paineis.map((p) => ({
      area: +p.area.toFixed(3),
      centro: p.centro.map((v) => +v.toFixed(3)),
      cima: p.bordas.cima.valida ? p.bordas.cima.angulo : null,
      baixo: p.bordas.baixo.valida ? p.bordas.baixo.angulo : null,
      esquerda: p.bordas.esquerda.valida ? p.bordas.esquerda.angulo : null,
      direita: p.bordas.direita.valida ? p.bordas.direita.angulo : null,
    })),
  }));
}

// Atalho: mede um vídeo nos tempos pedidos.
export async function medirVideo(nome, url, tempos, { recorte, largura, colunas, opcoes } = {}) {
  const video = await abrirVideo(url);
  const fontes = tempos.map((t) => ({ rotulo: `${t.toFixed(2)}s`, ler: () => quadroDoVideo(video, t, { recorte, largura }) }));
  return medirSerie(nome, fontes, { colunas, opcoes });
}

// Atalho: mede uma lista de imagens (por exemplo, quadros capturados do nosso render).
export async function medirImagens(nome, urls, { recorte, largura, colunas, opcoes } = {}) {
  const fontes = urls.map((url) => ({ rotulo: url.split('/').pop().replace(/\.\w+$/, ''), ler: () => quadroDaImagem(url, { recorte, largura }) }));
  return medirSerie(nome, fontes, { colunas, opcoes });
}

// Folha de visão geral: um quadro por tempo pedido, lado a lado, com o tempo
// escrito, para achar trechos num vídeo longo. Grava <nome>.jpg.
export async function folhaDeVisao(nome, url, tempos, { colunas = 10, largura = 240, recorte } = {}) {
  const video = await abrirVideo(url);
  let folha = null;
  let g = null;
  for (const [k, t] of tempos.entries()) {
    const dados = await quadroDoVideo(video, t, { recorte, largura });
    if (!folha) {
      folha = new OffscreenCanvas(dados.width * colunas, dados.height * Math.ceil(tempos.length / colunas));
      g = folha.getContext('2d');
    }
    const x = (k % colunas) * dados.width;
    const y = Math.floor(k / colunas) * dados.height;
    const tela = new OffscreenCanvas(dados.width, dados.height);
    tela.getContext('2d').putImageData(dados, 0, 0);
    g.drawImage(tela, x, y);
    g.fillStyle = '#000';
    g.fillRect(x, y, 48, 15);
    g.fillStyle = '#ff0';
    g.font = 'bold 12px monospace';
    g.fillText(`${t.toFixed(1)}s`, x + 3, y + 12);
    g.strokeStyle = '#f00';
    g.strokeRect(x, y, dados.width, dados.height);
  }
  await salvar(`${nome}.jpg`, await folha.convertToBlob({ type: 'image/jpeg', quality: 0.8 }));
  return { largura: video.videoWidth, altura: video.videoHeight, duracao: video.duration };
}

// Medição longa: todos os quadros de um trecho, a `fps` quadros por segundo,
// sem folha de conferência (só números). Grava <nome>.json com
// { largura, altura, fps, quadros: [{ t, paineis: [...] }] }.
// O andamento fica em window.__andamento, para acompanhar de fora.
export async function medirLongo(nome, url, { inicio = 0, fim, fps = 30, recorte, largura, opcoes } = {}) {
  const video = await abrirVideo(url);
  const ate = Math.min(fim ?? video.duration, video.duration - 0.02);
  const passo = 1 / fps;
  const quadros = [];
  let medida = null;
  const total = Math.floor((ate - inicio) / passo) + 1;
  for (let k = 0; k < total; k += 1) {
    // Meio do quadro de vídeo, para não cair na borda entre dois.
    const t = inicio + k * passo + 1 / 120;
    const dados = await quadroDoVideo(video, t, { recorte, largura });
    medida = medirImagem(dados, opcoes);
    quadros.push({ t: +t.toFixed(4), paineis: limpar(medida).paineis });
    if (typeof window !== 'undefined') window.__andamento = `${k + 1}/${total}`;
  }
  const saida = { largura: medida.largura, altura: medida.altura, fps, quadros };
  await salvar(`${nome}.json`, JSON.stringify(saida), 'application/json');
  return { quadros: quadros.length };
}
