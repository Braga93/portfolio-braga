// As maiúsculas acentuadas da Doto, com o corpo inteiro: node tools/gerar_doto_acentos.mjs
//
// Na Doto, o corpo de "Ó", "Í" e "Ú" tem seis pontos de altura, em vez dos sete das outras maiúsculas, e o circunflexo do
// "Ê" é um ponto só. Aqui essas letras são a maiúscula de sempre com o acento por cima. Pedido do Braga, 2026-12-23.
//
// Sai um arquivo só com elas (src/fontes/doto-acentos.woff), que o global.css põe por cima da Doto nesses caracteres. As
// larguras, as medidas de linha, o nome e a licença (SIL OFL 1.1, sem nome reservado) são os da fonte de origem.

import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';

const ORIGEM = new URL('../node_modules/@fontsource/doto/files/doto-latin-900-normal.woff', import.meta.url);
const DESTINO = new URL('../src/fontes/doto-acentos.woff', import.meta.url);

// Cada "#" é um ponto da letra: um quadrado de 90 unidades numa grade de 100, a partir da linha de base.
const PASSO = 100;
const PONTO = 90;
const BEIRA = 5;

const CORPO = {
  A: ['..#..', '.#.#.', '#...#', '#...#', '#####', '#...#', '#...#'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
};
const ACENTO = {
  agudo: ['...#.', '..#..'],
  grave: ['.#...', '..#..'],
  circunflexo: ['..#..', '.#.#.'],
  til: ['.#..#', '#.##.'],
};
const LETRAS = {
  À: ['A', 'grave'],
  Á: ['A', 'agudo'],
  Â: ['A', 'circunflexo'],
  Ã: ['A', 'til'],
  É: ['E', 'agudo'],
  Ê: ['E', 'circunflexo'],
  Í: ['I', 'agudo'],
  Ó: ['O', 'agudo'],
  Ô: ['O', 'circunflexo'],
  Õ: ['O', 'til'],
  Ú: ['U', 'agudo'],
};

const i16 = (v) => {
  const b = Buffer.alloc(2);
  b.writeInt16BE(v);
  return b;
};
const u16 = (v) => {
  const b = Buffer.alloc(2);
  b.writeUInt16BE(v & 0xffff);
  return b;
};
const deQuatro = (n) => (n + 3) & ~3;
const completar = (b) => Buffer.concat([b, Buffer.alloc(deQuatro(b.length) - b.length)]);

// As tabelas de um WOFF 1, abertas.
function abrir(arquivo) {
  const b = readFileSync(arquivo);
  const tabelas = {};
  for (let i = 0; i < b.readUInt16BE(12); i += 1) {
    const o = 44 + i * 20;
    const [onde, guardado, inteiro] = [4, 8, 12].map((k) => b.readUInt32BE(o + k));
    const dados = b.subarray(onde, onde + guardado);
    tabelas[b.toString('latin1', o, o + 4)] = guardado < inteiro ? inflateSync(dados) : Buffer.from(dados);
  }
  return tabelas;
}

// O número do desenho de cada caractere (cmap, formato 4).
function lerMapa(c) {
  const mapa = new Map();
  for (let i = 0; i < c.readUInt16BE(2); i += 1) {
    const o = c.readUInt32BE(8 + i * 8);
    if (c.readUInt16BE(o) !== 4) continue;
    const n = c.readUInt16BE(o + 6);
    for (let k = 0; k < n; k += 2) {
      const fim = c.readUInt16BE(o + 14 + k);
      const comeco = c.readUInt16BE(o + 16 + n + k);
      const soma = c.readUInt16BE(o + 16 + n * 2 + k);
      const lugar = o + 16 + n * 3 + k;
      const salto = c.readUInt16BE(lugar);
      for (let u = comeco; u <= fim && u < 0xffff; u += 1) {
        const g = salto ? c.readUInt16BE(lugar + salto + (u - comeco) * 2) : u;
        if (g) mapa.set(u, (g + soma) & 0xffff);
      }
    }
  }
  return mapa;
}

function desenhar(linhas) {
  const pontos = linhas.flatMap((linha, k) =>
    [...linha].flatMap((c, x) => (c === '#' ? [[BEIRA + x * PASSO, BEIRA + (linhas.length - 1 - k) * PASSO]] : [])),
  );
  const cantos = pontos.flatMap(([x, y]) => [[x, y], [x, y + PONTO], [x + PONTO, y + PONTO], [x + PONTO, y]]);
  const xs = cantos.map(([x]) => x);
  const ys = cantos.map(([, y]) => y);
  const caixa = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const passos = (v) => v.map((q, i) => i16(q - (i ? v[i - 1] : 0)));
  const dados = Buffer.concat([
    i16(pontos.length),
    ...caixa.map(i16),
    ...pontos.map((_, i) => u16(i * 4 + 3)), // onde cada contorno acaba
    u16(0), // sem instruções
    Buffer.alloc(cantos.length, 1), // todos os cantos na linha, com as distâncias em 16 bits
    ...passos(xs),
    ...passos(ys),
  ]);
  return { dados: completar(dados), caixa, contornos: pontos.length, cantos: cantos.length };
}

const tabelas = abrir(ORIGEM);
const mapa = lerMapa(tabelas.cmap);
const total = tabelas.maxp.readUInt16BE(4);
const novos = new Map(
  Object.entries(LETRAS).map(([letra, [corpo, acento]]) => {
    const g = mapa.get(letra.codePointAt(0));
    if (!g) throw new Error(`a Doto não tem ${letra}`);
    return [g, desenhar([...ACENTO[acento], ...CORPO[corpo]])];
  }),
);

// Os desenhos (glyf) e onde cada um começa (loca, em 32 bits). Os das outras letras ficam vazios.
const loca = Buffer.alloc((total + 1) * 4);
const desenhos = [];
let onde = 0;
for (let g = 0; g < total; g += 1) {
  loca.writeUInt32BE(onde, g * 4);
  const novo = novos.get(g);
  if (!novo) continue;
  desenhos.push(novo.dados);
  onde += novo.dados.length;
}
loca.writeUInt32BE(onde, total * 4);
tabelas.glyf = Buffer.concat(desenhos);
tabelas.loca = loca;

const { head, maxp, hhea, hmtx } = tabelas;
head.writeInt16BE(1, 50);
const caixas = [...novos.values()].map(({ caixa }) => caixa);
[0, 1].forEach((k) => head.writeInt16BE(Math.min(head.readInt16BE(36 + k * 2), ...caixas.map((c) => c[k])), 36 + k * 2));
[2, 3].forEach((k) => head.writeInt16BE(Math.max(head.readInt16BE(36 + k * 2), ...caixas.map((c) => c[k])), 36 + k * 2));
maxp.writeUInt16BE(Math.max(maxp.readUInt16BE(6), ...[...novos.values()].map((n) => n.cantos)), 6);
maxp.writeUInt16BE(Math.max(maxp.readUInt16BE(8), ...[...novos.values()].map((n) => n.contornos)), 8);
// A beira esquerda de cada letra nova (a largura não muda).
const comLargura = hhea.readUInt16BE(34);
for (const [g, { caixa }] of novos) hmtx.writeInt16BE(caixa[0], g < comLargura ? g * 4 + 2 : comLargura * 4 + (g - comLargura) * 2);

// O mapa de caracteres: um trecho por letra e o do fim, que o formato pede.
{
  const codigos = Object.keys(LETRAS).map((c) => c.codePointAt(0)).sort((a, b) => a - b);
  const trechos = [...codigos.map((c) => [c, mapa.get(c) - c]), [0xffff, 1]];
  const n = trechos.length;
  const log = Math.floor(Math.log2(n));
  const codigosDe = trechos.map(([c]) => u16(c));
  const formato4 = Buffer.concat([
    ...[4, 16 + n * 8, 0, n * 2, 2 << log, log, n * 2 - (2 << log)].map(u16),
    ...codigosDe,
    u16(0),
    ...codigosDe,
    ...trechos.map(([, soma]) => u16(soma)),
    ...trechos.map(() => u16(0)),
  ]);
  tabelas.cmap = Buffer.concat([...[0, 1, 3, 1, 0, 12].map(u16), formato4]);
  // A primeira e a última letra que o arquivo diz ter.
  tabelas['OS/2'].writeUInt16BE(codigos[0], 64);
  tabelas['OS/2'].writeUInt16BE(codigos.at(-1), 66);
}

// O que um navegador exige, e a gasp, para a letra ser suavizada como as vizinhas.
const FICAM = ['OS/2', 'cmap', 'gasp', 'glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp', 'name', 'post'];
const nomes = FICAM.filter((nome) => tabelas[nome]);
const somar = (b) => {
  const cheio = completar(b);
  let s = 0;
  for (let i = 0; i < cheio.length; i += 4) s = (s + cheio.readUInt32BE(i)) >>> 0;
  return s;
};

head.writeUInt32BE(0, 8);
let lugar = 12 + nomes.length * 16;
const lista = nomes.map((nome) => {
  const item = { nome, soma: somar(tabelas[nome]), lugar, tamanho: tabelas[nome].length };
  lugar += deQuatro(item.tamanho);
  return item;
});
const log = Math.floor(Math.log2(nomes.length));
const cabeca = Buffer.concat([
  ...[1, 0, nomes.length, 16 << log, log, nomes.length * 16 - (16 << log)].map(u16),
  ...lista.map((item) => {
    const b = Buffer.alloc(16);
    b.write(item.nome, 0, 'latin1');
    [item.soma, item.lugar, item.tamanho].forEach((v, k) => b.writeUInt32BE(v, 4 + k * 4));
    return b;
  }),
]);
head.writeUInt32BE((0xb1b0afba - somar(Buffer.concat([cabeca, ...nomes.map((nome) => completar(tabelas[nome]))]))) >>> 0, 8);

// WOFF 1: as mesmas tabelas, comprimidas uma a uma.
const guardadas = nomes.map((nome) => {
  const menor = deflateSync(tabelas[nome], { level: 9 });
  return menor.length < tabelas[nome].length ? menor : tabelas[nome];
});
let aqui = 44 + nomes.length * 20;
const entradas = lista.map(({ nome, soma, tamanho }, i) => {
  const b = Buffer.alloc(20);
  b.write(nome, 0, 'latin1');
  [aqui, guardadas[i].length, tamanho, soma].forEach((v, k) => b.writeUInt32BE(v, 4 + k * 4));
  aqui += deQuatro(guardadas[i].length);
  return b;
});
const topo = Buffer.alloc(44);
topo.write('wOFF', 0, 'latin1');
topo.writeUInt32BE(0x00010000, 4);
topo.writeUInt32BE(aqui, 8);
topo.writeUInt16BE(nomes.length, 12);
topo.writeUInt32BE(lugar, 16);
topo.writeUInt16BE(1, 20);

writeFileSync(DESTINO, Buffer.concat([topo, ...entradas, ...guardadas.map(completar)]));
console.log(`doto-acentos.woff: ${aqui} bytes, ${Object.keys(LETRAS).join('')}`);
