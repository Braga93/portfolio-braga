// Análise dos quadros do retrato, no processador, feita uma vez na carga
// (como no protótipo testes/retrato): para cada quadro do vídeo, em blocos, a
// silhueta (onde há pessoa). Com isso, a cada troca de quadro, sai o mapa da
// aura: para cada bloco, em que nível a grade se subdividiu ali.
//
// A grade da aura é medida em blocos do retrato, a partir do canto dele:
// células de CELULA_ALTURA da tela de altura e 1/PROPORCAO_CELULA disso de
// largura; cada uma se divide em quatro, até quatro vezes, quando a silhueta
// passa perto. Dentro da cabeça, longe da beirada, a grade fica grande: é a
// que aparece no buraco do mouse, como na referência. Como tudo é medido em blocos, o
// mapa não depende do tamanho da janela. Ele cobre o retrato e uma margem de
// MARGEM blocos em volta; fora dela, a grade não se divide (a silhueta está
// longe demais).

export const PARAMETROS = {
  ALTURA_CABECA: 0.6, // altura da cabeça (topo do cabelo ao pescoço), em fração da tela
  CENTRO_CABECA_Y: 0.45, // altura do centro da cabeça na tela (0 = topo, 1 = base)
  // Blocos do retrato de cima a baixo. 83 dá blocos de 1,29% da altura da
  // tela (12,4 px numa tela de 960), o tamanho medido no site de referência
  // (material/medicao/ini-resumo.md).
  BLOCOS_ALTURA: 83,
  CONTRASTE: 1.4,
  BRILHO: 1.6,
  CELULA_ALTURA: 0.125, // altura da célula grande da grade, em fração da tela
  PROPORCAO_CELULA: 1.9, // altura ÷ largura da célula grande
  // Uma célula se divide quando a silhueta está mais perto que isto (fração da tela).
  LIMIARES_BORDA: [0.045, 0.022, 0.011, 0.0055],
};

const MARGEM = 32; // blocos em volta do retrato cobertos pelo mapa da aura

const luminancia = (px, k) => px[k] * 0.2126 + px[k + 1] * 0.7152 + px[k + 2] * 0.0722;

// Distância de cada célula até a mais próxima com valor 0 (chanfro, duas passadas).
function chanfro(d, w, h) {
  const D = Math.SQRT2;
  for (let l = 0; l < h; l += 1) {
    for (let c = 0; c < w; c += 1) {
      const k = l * w + c;
      let v = d[k];
      if (c > 0) v = Math.min(v, d[k - 1] + 1);
      if (l > 0) {
        v = Math.min(v, d[k - w] + 1);
        if (c > 0) v = Math.min(v, d[k - w - 1] + D);
        if (c < w - 1) v = Math.min(v, d[k - w + 1] + D);
      }
      d[k] = v;
    }
  }
  for (let l = h - 1; l >= 0; l -= 1) {
    for (let c = w - 1; c >= 0; c -= 1) {
      const k = l * w + c;
      let v = d[k];
      if (c < w - 1) v = Math.min(v, d[k + 1] + 1);
      if (l < h - 1) {
        v = Math.min(v, d[k + w] + 1);
        if (c < w - 1) v = Math.min(v, d[k + w + 1] + D);
        if (c > 0) v = Math.min(v, d[k + w - 1] + D);
      }
      d[k] = v;
    }
  }
}

// quadros: ImageBitmap com a grade de quadros; dados: o retrato.json;
// profundidade: ImageBitmap com a profundidade de cada quadro, na mesma grade
// (dados.profundidade dá o tamanho de cada quadro), ou null.
export function analisarRetrato(quadros, dados, profundidade = null) {
  const P = PARAMETROS;
  const BY = P.BLOCOS_ALTURA;
  const BX = Math.round((BY * dados.ladoX) / dados.ladoY);
  // Tamanho de um bloco, em alturas de tela.
  const bloco = P.ALTURA_CABECA / dados.cabeca.altura / BY;
  const tons = new Float32Array(256);
  for (let v = 0; v < 256; v += 1) tons[v] = Math.min(Math.max(((v / 255 - 0.5) * P.CONTRASTE + 0.5) * P.BRILHO, 0), 1) * 255;

  // O lugar de um quadro na grade, em pontos do arquivo (num aparelho leve ele é menor).
  const fileiras = Math.ceil(dados.total / dados.colunas);
  const lugarDe = (q, { width, height }) => {
    const [ladoX, ladoY] = [width / dados.colunas, height / fileiras];
    return [(q % dados.colunas) * ladoX, Math.floor(q / dados.colunas) * ladoY, ladoX, ladoY];
  };

  // Silhueta de cada quadro, um valor por bloco.
  const tela = new OffscreenCanvas(BX, BY);
  const g = tela.getContext('2d', { willReadFrequently: true });
  const mascaras = [];
  for (let q = 0; q < dados.total; q += 1) {
    g.clearRect(0, 0, BX, BY);
    g.drawImage(quadros, ...lugarDe(q, quadros), 0, 0, BX, BY);
    const px = g.getImageData(0, 0, BX, BY).data;
    const m = new Uint8Array(BX * BY);
    for (let k = 0; k < m.length; k += 1) m[k] = px[k * 4 + 3] >= 128 ? 1 : 0;
    mascaras.push(m);
  }

  // O mapa da aura cobre o retrato e a margem em volta.
  const GW = BX + 2 * MARGEM;
  const GH = BY + 2 * MARGEM;
  const celulaA = P.CELULA_ALTURA / bloco; // em blocos
  const celulaL = celulaA / P.PROPORCAO_CELULA;
  const limBorda = P.LIMIARES_BORDA.map((f) => f / bloco);
  const mapas = new Map();

  function mapaDaAura(q) {
    if (mapas.has(q)) return mapas.get(q);
    const m = mascaras[q];
    // Distância de cada bloco até a beirada da silhueta, por fora ou por dentro.
    const fora = new Float32Array(GW * GH).fill(1e9);
    const dentro = new Float32Array(GW * GH);
    for (let j = 0; j < BY; j += 1) {
      for (let i = 0; i < BX; i += 1) {
        if (!m[j * BX + i]) continue;
        const k = (j + MARGEM) * GW + i + MARGEM;
        fora[k] = 0;
        dentro[k] = 1e9;
      }
    }
    chanfro(fora, GW, GH);
    chanfro(dentro, GW, GH);
    const borda = new Float32Array(GW * GH);
    for (let k = 0; k < borda.length; k += 1) borda[k] = fora[k] + dentro[k];

    // Em coordenadas do retrato (blocos, a partir do canto dele).
    const menorBorda = (c, l, lw, lh) => {
      const ci = Math.max(0, Math.floor(c + MARGEM));
      const cf = Math.min(GW, Math.ceil(c + lw + MARGEM));
      const li = Math.max(0, Math.floor(l + MARGEM));
      const lf = Math.min(GH, Math.ceil(l + lh + MARGEM));
      let menor = 1e9;
      for (let y = li; y < lf; y += 1) for (let x = ci; x < cf; x += 1) menor = Math.min(menor, borda[y * GW + x]);
      return menor;
    };

    const nivel = new Uint8Array(GW * GH);
    // Marca o nível nos blocos cujo centro cai dentro da célula final.
    const marcar = (c, l, lw, lh, n) => {
      const ci = Math.max(0, Math.ceil(c + MARGEM - 0.5));
      const cf = Math.min(GW, Math.ceil(c + lw + MARGEM - 0.5));
      const li = Math.max(0, Math.ceil(l + MARGEM - 0.5));
      const lf = Math.min(GH, Math.ceil(l + lh + MARGEM - 0.5));
      for (let y = li; y < lf; y += 1) for (let x = ci; x < cf; x += 1) nivel[y * GW + x] = n;
    };
    const celula = (c, l, lw, lh, n) => {
      if (n < limBorda.length) {
        if (menorBorda(c, l, lw, lh) < limBorda[n]) {
          const ml = lw / 2;
          const mh = lh / 2;
          celula(c, l, ml, mh, n + 1);
          celula(c + ml, l, ml, mh, n + 1);
          celula(c, l + mh, ml, mh, n + 1);
          celula(c + ml, l + mh, ml, mh, n + 1);
          return;
        }
      }
      marcar(c, l, lw, lh, n);
    };
    for (let kl = Math.floor(-MARGEM / celulaA); kl * celulaA < BY + MARGEM; kl += 1) {
      for (let kc = Math.floor(-MARGEM / celulaL); kc * celulaL < BX + MARGEM; kc += 1) {
        celula(kc * celulaL, kl * celulaA, celulaL, celulaA, 0);
      }
    }
    mapas.set(q, nivel);
    return nivel;
  }

  // Para a introdução (B3), por bloco de um quadro: o alfa (0 a 255), o tom já
  // com contraste e brilho (0 a 255), a profundidade (0 a 1, 1 = mais perto;
  // sem o arquivo, a luz crua no lugar) e a distância até a beirada da silhueta,
  // por dentro, em blocos.
  const blocos = new Map();
  function blocosDoQuadro(q) {
    if (blocos.has(q)) return blocos.get(q);
    g.clearRect(0, 0, BX, BY);
    g.drawImage(quadros, ...lugarDe(q, quadros), 0, 0, BX, BY);
    const px = g.getImageData(0, 0, BX, BY).data;
    const alfa = new Uint8Array(BX * BY);
    const tom = new Uint8Array(BX * BY);
    const perto = new Float32Array(BX * BY);
    const dentro = new Float32Array(BX * BY);
    for (let k = 0; k < alfa.length; k += 1) {
      alfa[k] = px[k * 4 + 3];
      const luz = Math.round(luminancia(px, k * 4));
      perto[k] = luz / 255;
      tom[k] = tons[luz];
      dentro[k] = mascaras[q][k] ? 1e9 : 0;
    }
    if (profundidade) {
      const { faixa = [0, 1] } = dados.profundidade;
      g.clearRect(0, 0, BX, BY);
      g.drawImage(profundidade, ...lugarDe(q, profundidade), 0, 0, BX, BY);
      const pp = g.getImageData(0, 0, BX, BY).data;
      const passo = (faixa[1] - faixa[0]) / 254;
      for (let k = 0; k < perto.length; k += 1) perto[k] = pp[k * 4] ? faixa[0] + (pp[k * 4] - 1) * passo : 0;
    }
    chanfro(dentro, BX, BY);
    const resultado = { alfa, tom, perto, dentro };
    // Guarda só os últimos quadros (o vídeo inteiro pesaria dezenas de MB).
    if (blocos.size >= 16) blocos.delete(blocos.keys().next().value);
    blocos.set(q, resultado);
    return resultado;
  }

  return { BX, BY, bloco, celulaA, celulaL, margem: MARGEM, larguraMapa: GW, alturaMapa: GH, mapaDaAura, blocosDoQuadro };
}
