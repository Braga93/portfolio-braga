// Casa a câmera do corredor com um quadro do original (B6, banco de
// comparação; tools/medicao/banco-corredor.js). Entra a borda de fora das duas
// guias claras da esteira, medida linha a linha no quadro (seguirGuias); sai a
// câmera que põe as nossas guias (x = ±0,615; o topo delas é a altura 0 aqui)
// nesses pontos: altura acima do topo das guias, deslocamento lateral,
// inclinação para baixo e giro (positivo = para a esquerda, como o giro de
// __medicao.camera). A lente de TV entra na conta (pos/lente.js); o campo de
// visão fica fixo (FOV, 50 por padrão), porque duas retas que fogem para o
// mesmo ponto não o decidem.
//
//   node tools/medicao/casar_camera.mjs pontos.json [h c inclinacao giro]
// pontos.json: [[y, xEsq, xDir], ...] em fração da tela (y do topo), tela
// 1920×955 (TELA=1920x1080 para a gravação em tela cheia). Para a posição em y
// da câmera, some 0,21 (topo das guias).
//
// Uma série de quadros (a câmera de cada um, partindo da do anterior):
//   TELA=1920x1080 node tools/medicao/casar_camera.mjs serie.json > saida.json
// serie.json: [{ t, pontos: [[y, xEsq, xDir], ...] }, ...]; sai
// [{ t, h, c, inclinacao, giro, desvio }, ...] (desvio em px da largura).

import { readFileSync } from 'node:fs';

// SEM_LENTE=1: pontos já sem a lente (o corredor dentro da folha da entrada).
const LENTE_A = process.env.SEM_LENTE ? 0 : 0.1411;
const LENTE_B = process.env.SEM_LENTE ? 0 : 0.4901;
const [LARGURA, ALTURA] = (process.env.TELA ?? '1920x955').split('x').map(Number);
const ASPECTO = LARGURA / ALTURA;
const GUIA_X = 0.615;
const FOV = Number(process.env.FOV ?? 50);
const tanV = Math.tan(((FOV / 2) * Math.PI) / 180);
const tanH = tanV * ASPECTO;

// Da câmera normalizada (−1..1 no campo de visão) para a tela, desfazendo a lente.
function tela(cx, cy) {
  let x = cx;
  let y = cy;
  for (let i = 0; i < 8; i += 1) {
    const novoX = cx / (1 + LENTE_A * y * y);
    y = cy / (1 + LENTE_B * x * x);
    x = novoX;
  }
  return [x, y];
}

// Um ponto da cena (relativo ao topo das guias) na tela, com a câmera em (c, h, 0).
function projetar([px, py, pz], { h, c, inclinacao, giro }) {
  let x = px - c;
  let y = py - h;
  let z = pz;
  [x, z] = [Math.cos(giro) * x - Math.sin(giro) * z, Math.sin(giro) * x + Math.cos(giro) * z];
  [y, z] = [Math.cos(inclinacao) * y - Math.sin(inclinacao) * z, Math.sin(inclinacao) * y + Math.cos(inclinacao) * z];
  if (z >= 0) return null;
  return tela(x / -z / tanH, y / -z / tanV);
}

// Onde a reta x = X (no topo das guias, ao longo do corredor) cruza a linha y da tela.
function xNaLinha(X, y, camera) {
  const alvo = 1 - 2 * y;
  let antes = null;
  for (let t = 0.3; t < 400; t *= 1.02) {
    const s = projetar([X, 0, -t], camera);
    if (!s) continue;
    if (antes && (antes[1] - alvo) * (s[1] - alvo) <= 0) {
      const f = (alvo - antes[1]) / (s[1] - antes[1]);
      return (antes[0] + f * (s[0] - antes[0]) + 1) / 2;
    }
    antes = s;
  }
  return NaN;
}

const daLista = ([h, c, inclinacao, giro]) => ({ h, c, inclinacao, giro });

// O caminho de volta, para a série (rápido, sem procurar ao longo da guia): o
// ponto da tela vira um raio (a lente tem fórmula fechada nesse sentido), que
// cruza o topo das guias (y = 0) num x; o erro é a distância até a guia
// dividida pela profundidade (um ângulo), convertida em fração da largura.
function erroRapido(lista, pontos) {
  return errosRapidos(lista, pontos).reduce((a, [e, d]) => a + e * e + d * d, 0);
}

// O erro de cada linha, [esquerda, direita], em fração da largura.
function errosRapidos([h, c, inclinacao, giro], pontos) {
  const ci = Math.cos(inclinacao), si = Math.sin(inclinacao), cg = Math.cos(giro), sg = Math.sin(giro);
  const porAngulo = 1 / (2 * tanH);
  const erros = [];
  for (const [y, esq, dir] of pontos) {
    const linha = [];
    erros.push(linha);
    for (const [x, X] of [[esq, -GUIA_X], [dir, GUIA_X]]) {
      const sx = 2 * x - 1;
      const sy = 1 - 2 * y;
      let dx = sx * (1 + LENTE_A * sy * sy) * tanH;
      let dy = sy * (1 + LENTE_B * sx * sx) * tanV;
      let dz = -1;
      [dy, dz] = [ci * dy + si * dz, -si * dy + ci * dz];
      [dx, dz] = [cg * dx + sg * dz, -sg * dx + cg * dz];
      if (dy >= -1e-6) {
        linha.push(1);
        continue;
      }
      const t = -h / dy;
      const fundo = t * Math.hypot(dx, dy, dz);
      linha.push(((c + t * dx - X) / fundo) * porAngulo);
    }
  }
  return erros;
}

function erro(lista, pontos) {
  const camera = daLista(lista);
  let soma = 0;
  for (const [y, esq, dir] of pontos) {
    const e = xNaLinha(-GUIA_X, y, camera);
    const d = xNaLinha(GUIA_X, y, camera);
    soma += (Number.isNaN(e) ? 1 : (e - esq) ** 2) + (Number.isNaN(d) ? 1 : (d - dir) ** 2);
  }
  return soma;
}

// Nelder–Mead simples.
function minimizar(f, inicio, passos, voltas = 600) {
  const n = inicio.length;
  let simplex = [inicio, ...inicio.map((_, i) => inicio.map((v, j) => v + (i === j ? passos[j] : 0)))].map((x) => ({ x, f: f(x) }));
  for (let k = 0; k < voltas; k += 1) {
    simplex.sort((a, b) => a.f - b.f);
    const centro = inicio.map((_, j) => simplex.slice(0, n).reduce((a, p) => a + p.x[j], 0) / n);
    const pior = simplex[n];
    const refletido = centro.map((v, j) => v + (v - pior.x[j]));
    const fr = f(refletido);
    if (fr < simplex[0].f) {
      const longe = centro.map((v, j) => v + 2 * (v - pior.x[j]));
      const fl = f(longe);
      simplex[n] = fl < fr ? { x: longe, f: fl } : { x: refletido, f: fr };
    } else if (fr < simplex[n - 1].f) {
      simplex[n] = { x: refletido, f: fr };
    } else {
      const perto = centro.map((v, j) => v + 0.5 * (pior.x[j] - v));
      const fp = f(perto);
      if (fp < pior.f) simplex[n] = { x: perto, f: fp };
      else {
        const melhor = simplex[0].x;
        simplex = simplex.map((p, i) => {
          if (i === 0) return p;
          const x = p.x.map((v, j) => melhor[j] + 0.5 * (v - melhor[j]));
          return { x, f: f(x) };
        });
      }
    }
  }
  simplex.sort((a, b) => a.f - b.f);
  return simplex[0];
}

const entrada = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (entrada.length && !Array.isArray(entrada[0])) {
  let antes = [2.5, 0, 0.45, 0];
  const saida = [];
  for (let { t, pontos } of entrada) {
    // Duas partidas (a do quadro anterior e uma genérica): fica a melhor.
    const a = minimizar((x) => erroRapido(x, pontos), antes, [0.3, 0.1, 0.05, 0.02]);
    const b = minimizar((x) => erroRapido(x, pontos), [3, 0, 0.45, 0], [0.5, 0.2, 0.05, 0.02]);
    let r = a.f <= b.f ? a : b;
    // Sem as linhas em que a guia se perdeu (mais de CORTE px de um dos lados).
    const corte = Number(process.env.CORTE ?? 4) / LARGURA;
    const errosLinha = errosRapidos(r.x, pontos);
    const ficam = pontos.filter((_, i) => Math.max(Math.abs(errosLinha[i][0]), Math.abs(errosLinha[i][1])) <= corte);
    if (ficam.length >= 8 && ficam.length < pontos.length) {
      r = minimizar((x) => erroRapido(x, ficam), r.x, [0.05, 0.02, 0.01, 0.005]);
      pontos = ficam;
    }
    antes = r.x;
    const c = daLista(r.x);
    saida.push({ t, linhas: pontos.length, h: +c.h.toFixed(4), c: +c.c.toFixed(4), inclinacao: +c.inclinacao.toFixed(5), giro: +c.giro.toFixed(5), desvio: +(Math.sqrt(r.f / (2 * pontos.length)) * LARGURA).toFixed(2) });
  }
  console.log(JSON.stringify(saida));
  process.exit(0);
}
const pontos = entrada;
const inicio = process.argv.slice(3, 7).map(Number);
const resultado = minimizar((x) => erro(x, pontos), inicio.length === 4 ? inicio : [2.5, 0, 0.45, 0], [0.3, 0.1, 0.05, 0.02]);
const camera = daLista(resultado.x);
console.log(
  JSON.stringify({
    fov: FOV,
    alturaAcimaDasGuias: +camera.h.toFixed(3),
    lateral: +camera.c.toFixed(3),
    inclinacao: +camera.inclinacao.toFixed(4),
    giro: +camera.giro.toFixed(4),
    desvioMedio: +Math.sqrt(resultado.f / (2 * pontos.length)).toFixed(5),
  }),
);
