// Banco de comparação do corredor (B6, fase 1): quadros da gravação do
// original (material/referencia/sessao_bracos.mp4) ao lado do nosso render com
// a câmera casada, e os dois sobrepostos.
//
// Como a câmera foi casada (material/medicao/b6-resumo.md, "Banco de
// comparação"): em cada quadro, seguirGuias acha a borda de fora das duas guias
// claras da esteira, linha a linha; tools/medicao/casar_camera.mjs acha a
// altura, o deslocamento lateral, a inclinação e o giro da câmera que põem as
// nossas guias (x = ±0,615, topo em y = 0,21) nesses mesmos pontos, com a lente
// de TV na conta e o campo de visão de 50° (as guias sozinhas não decidem o
// campo de visão). A posição ao longo do corredor alinha a fileira de placas
// verdes (fase 3; antes alinhava uma fileira de chips, mas os chips andam com a
// esteira e as placas ficam paradas).
//
// No console desta página (tools/medicao/):
//   const b = await import('./banco-corredor.js');
//   const video = await medicao.abrirVideo('/material/referencia/sessao_bracos.mp4');
//   await b.bancoTrio(video, '8-banco-21.5', 21.5, '8-nosso-21.5.png');
// No console do site (?debug), para o nosso quadro de cada pose:
//   await __medicao.irPara(2, 0.5);
//   await __medicao.camera(2, POSES['21.5'].camera);
//   await __medicao.pose(2, POSES['21.5'].bracos ?? null);
//   await __medicao.capturar('8-nosso-21.5.png', { largura: 1200, altura: 597, ...POSES['21.5'].captura });
//   await __medicao.camera(2, null);

import * as medicao from './medir.js';

// A tela da gravação, sem a barra do navegador: 1920×955.
export const RECORTE = { x: 0, y: 125, w: 1920, h: 955 };

// As poses casadas. captura: como capturar o nosso quadro (parado = braços em
// descanso). bracos: os ângulos das juntas para __medicao.pose quando os braços
// do original estão de pé nesse quadro (de pé em C alto, fase 3; a onda
// distorce a tela, por isso pose fixa em vez de um instante do relógio).
export const POSES = {
  '9.6': {
    camera: { posicao: [0.336, 5.31, 6.175], inclinacao: 0.442, giro: -0.019, fov: 50 },
    captura: { parado: true },
    bracos: [0, -1.6, 0.75, -Math.PI + 1.6 - 0.75, -Math.PI / 2, 0],
    erro: 0.0006, // desvio médio das guias, em fração da largura
  },
  '13.95': {
    camera: { posicao: [-0.042, 5.479, 6.245], inclinacao: 0.4616, giro: -0.0091, fov: 50 },
    captura: { parado: true },
    erro: 0.0003,
  },
  '21.5': {
    camera: { posicao: [0.007, 2.61, 5.192], inclinacao: 0.4545, giro: -0.0117, fov: 50 },
    captura: { parado: true },
    erro: 0.0009,
  },
  '32': {
    camera: { posicao: [0.007, 1.7, 4.015], inclinacao: 0.4717, giro: 0.0037, fov: 50 },
    captura: { parado: true },
    erro: 0.0006,
  },
};

// Um quadro da gravação em resolução cheia (ImageData).
export const quadroCheio = (video, t, largura = 1920) => medicao.quadroDoVideo(video, t, { recorte: RECORTE, largura });

async function salvarJpg(nome, folha) {
  const blob = await folha.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
  return (await fetch(`/salvar?nome=${encodeURIComponent(nome + '.jpg')}`, { method: 'POST', body: blob })).status;
}

const paraTela = (d) => {
  const c = new OffscreenCanvas(d.width, d.height);
  c.getContext('2d').putImageData(d, 0, 0);
  return c;
};

// Segue a borda de fora das duas guias, de baixo para cima. inicio: [xEsq,
// xDir] (fração da largura) em yIni. Devolve [y, xEsq, xDir, forçaEsq,
// forçaDir] por linha (y e x em fração).
export function seguirGuias(d, { inicio, yIni = 0.97, yFim = 0.1, passo = 4, janela = 14 }) {
  const W = d.width, H = d.height, p = d.data;
  const lum = (x, y) => {
    const i = (y * W + Math.max(0, Math.min(W - 1, x))) * 4;
    return 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2];
  };
  const media = (x, y) => (lum(x - 1, y) + lum(x, y) + lum(x + 1, y) + lum(x, y - 1) + lum(x, y + 1)) / 5;
  let xl = Math.round(inicio[0] * W);
  let xr = Math.round(inicio[1] * W);
  const pontos = [];
  for (let y = Math.round(yIni * H); y > yFim * H; y -= passo) {
    let melhorL = xl, gL = -Infinity, melhorR = xr, gR = -Infinity;
    // À esquerda, a borda de fora vai do escuro para o claro; à direita, ao contrário.
    for (let x = xl - janela; x <= xl + janela; x += 1) {
      const g = media(x + 2, y) - media(x - 2, y);
      if (g > gL) [gL, melhorL] = [g, x];
    }
    for (let x = xr - janela; x <= xr + janela; x += 1) {
      const g = media(x - 2, y) - media(x + 2, y);
      if (g > gR) [gR, melhorR] = [g, x];
    }
    xl = melhorL;
    xr = melhorR;
    pontos.push([+(y / H).toFixed(4), +(xl / W).toFixed(4), +(xr / W).toFixed(4), Math.round(gL), Math.round(gR)]);
  }
  return pontos;
}

// O quadro com os pontos seguidos desenhados, para conferir (miolo x0..x1).
export function desenharGuias(nome, d, pontos, { x0 = 0.25, x1 = 0.75 } = {}) {
  const W = d.width, H = d.height;
  const tela = paraTela(d);
  const g = tela.getContext('2d');
  g.fillStyle = '#f0f';
  for (const [y, l, r] of pontos) {
    g.fillRect(l * W - 1, y * H - 1, 3, 3);
    g.fillRect(r * W - 1, y * H - 1, 3, 3);
  }
  const sx = Math.round(W * x0), sw = Math.round(W * (x1 - x0));
  const folha = new OffscreenCanvas(sw, H);
  folha.getContext('2d').drawImage(tela, sx, 0, sw, H, 0, 0, sw, H);
  return salvarJpg(nome, folha);
}

// Original, nosso e os dois sobrepostos (50%), um embaixo do outro.
// arquivo: o nosso quadro em material/medicao/.
export async function bancoTrio(video, nome, t, arquivo, { largura = 900 } = {}) {
  const o = await medicao.quadroDoVideo(video, t, { recorte: RECORTE, largura });
  const n = await medicao.quadroDaImagem(`/material/medicao/${arquivo}`, { largura });
  const W = largura, H = o.height;
  const folha = new OffscreenCanvas(W, H * 3 + 8);
  const g = folha.getContext('2d');
  const co = paraTela(o), cn = paraTela(n);
  g.drawImage(co, 0, 0, W, H);
  g.drawImage(cn, 0, H + 4, W, H);
  g.drawImage(co, 0, 2 * H + 8, W, H);
  g.globalAlpha = 0.5;
  g.drawImage(cn, 0, 2 * H + 8, W, H);
  g.globalAlpha = 1;
  const rotulo = (texto, y) => {
    g.fillStyle = '#000';
    g.fillRect(0, y, 210, 18);
    g.fillStyle = '#ff0';
    g.font = 'bold 14px monospace';
    g.fillText(texto, 4, y + 14);
  };
  rotulo(`original ${t}s`, 0);
  rotulo('nosso (câmera casada)', H + 4);
  rotulo('sobreposição 50%', 2 * H + 8);
  return salvarJpg(nome, folha);
}
