// Comprime a queda do escolhido gravada no Blender para o site:
// public/queda/escolhido.glb. Desde 2026-12-23 a gravação do site é a do corpo
// solto (tools/queda_corpo_solto.py, sobre a da E3, em arco e com o ar das
// costas, de tools/queda_e3_ele.py, que roda a física de
// tools/ultima_luz_q3_queda.py, a da v7, e exporta por exportar_glb). Tira as chaves de animação que uma reta já
// explica e comprime geometria e animação com Meshopt (o mesmo do enxame).
//
// A gravação: 24 s a 30 quadros, o corpo mole por física (corpos rígidos com
// molas, o ar de baixo e a turbulência), as mãos e as abas do sobretudo
// colidindo com o corpo, a física mínima nos dedos (chaves de forma), na lapela
// e no punho. Nos extras da cena vão o ritmo e a duração da gravação, para a
// cena (scenes/queda.js) tocá-la no relógio.
//
// Uso: node tools/gerar_escolhido.mjs [entrada.glb] [saida.glb] [--inteira]
// Sem argumentos: a gravação do site. Com entrada e saída: uma gravação de
// teste, para comparar (a v7 bruta está em
// material/queda/ultima-luz/q3/escolhido-bruto.glb).
// A gravação sai em laço sem emenda, porque no site ela anda no relógio (o
// corpo vivo: Plano da sessão 4, E3.1, 2026-12-14): saem os 3 s do começo, em
// que o ar entra, e os 2,5 s do fim se fundem com os 2,5 s do começo do laço. A
// medida da emenda (o salto de velocidade nela contra o resto da gravação) é
// impressa, e o gerador falha se ela não passar.
// --inteira: a gravação como veio do Blender, sem o laço (para tocar pela
// rolagem, como até 2026-12-14).
// --trecho=de,ate: só os quadros de "de" a "ate" da gravação (contados do
// zero, 30 por segundo), com o tempo zero em "de", sem laço. É como sai o
// clipe do agarrar (Plano da sessão 4, E3.2), que começa no quadro em que as
// mãos o seguram:
//   node tools/gerar_escolhido.mjs material/queda/corpo-solto/escolhido-bruto-solto-agarrado.glb public/queda/escolhido-agarrado.glb --trecho=90,240 --so-movimento
// --so-movimento: sem o corpo. A cena toca o clipe do agarrar no esqueleto do
// laço, então dele só as trilhas são usadas (E4, 2026-12-15).

import { mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, resample, meshopt, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const trecho = process.argv.find((a) => a.startsWith('--trecho='))?.slice(9).split(',').map(Number) ?? null;
const soMovimento = process.argv.includes('--so-movimento');
const emLaco = !process.argv.includes('--inteira') && trecho === null;
const entrada = args[0] ?? join(raiz, 'material/queda/corpo-solto/escolhido-bruto-solto.glb');
const saida = args[1] ? resolve(args[1]) : join(raiz, 'public/queda/escolhido.glb');
// O laço, em quadros da gravação (30 por segundo): o que sai do começo e o
// quanto as pontas se fundem (com 60, a emenda do corpo solto não passa na medida).
const LACO = { corta: 90, funde: 75 };

// O laço sem emenda. As trilhas que se mexem têm uma chave por quadro (o
// exportador amostra a cena inteira); as constantes, duas. O laço tem
// N = total - corta - funde quadros: o quadro u é o quadro corta + u da
// gravação e, nos primeiros "funde" quadros, uma mistura dele com o quadro
// corta + N + u (o fim da gravação), que começa inteira no fim e chega
// inteira ao começo, sem quina (o peso sai e chega com velocidade zero).
// Assim o último quadro do laço é igual ao primeiro, e a velocidade também:
// quem chega ao fim continua, no começo, o movimento que vinha fazendo.
// Rotações por slerp no mesmo hemisfério; o resto, por mistura linear.
function fazerLaco(documento, quadrosPorSegundo, total, { corta, funde }) {
  const n = total - corta - funde;
  const tempos = new Float32Array(n + 1);
  for (let u = 0; u <= n; u += 1) tempos[u] = u / quadrosPorSegundo;
  const entradaDoLaco = documento.createAccessor('laco-tempo').setType('SCALAR').setArray(tempos);
  const entradaConstante = documento.createAccessor('laco-pontas').setType('SCALAR').setArray(new Float32Array([0, n / quadrosPorSegundo]));
  const suave = (x) => x * x * x * (x * (6 * x - 15) + 10);
  const medida = { quadros: n, pior: 0, onde: '', maiorNoResto: 0, naEmenda: 0 };
  for (const anim of documento.getRoot().listAnimations()) {
    for (const canal of anim.listChannels()) {
      const amostrador = canal.getSampler();
      const chaves = amostrador.getInput().getCount();
      const saidaDoCanal = amostrador.getOutput();
      const valores = saidaDoCanal.getArray();
      if (chaves === 2) {
        amostrador.setInput(entradaConstante);
        continue;
      }
      if (chaves !== total + 1) throw new Error(`trilha com ${chaves} chaves: esperava ${total + 1}`);
      const largura = valores.length / chaves;
      const rotacao = canal.getTargetPath() === 'rotation';
      const novo = new Float32Array((n + 1) * largura);
      for (let u = 0; u <= n; u += 1) {
        const a = (corta + u) * largura;
        if (u >= funde) {
          for (let k = 0; k < largura; k += 1) novo[u * largura + k] = valores[a + k];
          continue;
        }
        const b = (corta + n + u) * largura;
        const w = suave(u / funde);
        if (rotacao) slerp(valores, b, valores, a, w, novo, u * largura);
        else for (let k = 0; k < largura; k += 1) novo[u * largura + k] = valores[b + k] * (1 - w) + valores[a + k] * w;
      }
      amostrador.setInput(entradaDoLaco);
      amostrador.setOutput(documento.createAccessor().setType(saidaDoCanal.getType()).setArray(novo));
      if (rotacao) medirEmenda(novo, n, quadrosPorSegundo, canal.getTargetNode()?.getName() ?? '?', medida);
    }
  }
  return medida;
}

// Um trecho da gravação: os quadros de "de" a "ate", com o tempo zero em "de".
// Devolve quantos quadros ficaram.
function cortar(documento, quadrosPorSegundo, total, de, ate) {
  const n = ate - de;
  const tempos = new Float32Array(n + 1);
  for (let u = 0; u <= n; u += 1) tempos[u] = u / quadrosPorSegundo;
  const entradaDoTrecho = documento.createAccessor('trecho-tempo').setType('SCALAR').setArray(tempos);
  const entradaConstante = documento.createAccessor('trecho-pontas').setType('SCALAR').setArray(new Float32Array([0, n / quadrosPorSegundo]));
  for (const anim of documento.getRoot().listAnimations()) {
    for (const canal of anim.listChannels()) {
      const amostrador = canal.getSampler();
      const chaves = amostrador.getInput().getCount();
      if (chaves === 2) {
        amostrador.setInput(entradaConstante);
        continue;
      }
      if (chaves !== total + 1) throw new Error(`trilha com ${chaves} chaves: esperava ${total + 1}`);
      const saidaDoCanal = amostrador.getOutput();
      const valores = saidaDoCanal.getArray();
      const largura = valores.length / chaves;
      amostrador.setInput(entradaDoTrecho);
      amostrador.setOutput(documento.createAccessor().setType(saidaDoCanal.getType()).setArray(valores.slice(de * largura, (ate + 1) * largura)));
    }
  }
  return n;
}

// Tira as malhas e os esqueletos, e deixa os ossos (nós) e as trilhas. A trilha
// dos dedos é de formas (pesos): para o three.js lê-la, o nó dela precisa de uma
// malha com o mesmo número de formas. Fica um triângulo vazio no lugar.
function tirarOCorpo(documento) {
  const comFormas = new Set(
    documento.getRoot().listAnimations().flatMap((a) => a.listChannels().filter((c) => c.getTargetPath() === 'weights').map((c) => c.getTargetNode())),
  );
  const deposito = documento.getRoot().listBuffers()[0];
  for (const no of documento.getRoot().listNodes()) {
    const malha = no.getMesh();
    if (!malha) continue;
    no.setSkin(null);
    if (!comFormas.has(no)) {
      no.setMesh(null);
      continue;
    }
    const vazio = () => documento.createAccessor().setType('VEC3').setArray(new Float32Array(9)).setBuffer(deposito);
    const primitiva = documento.createPrimitive().setAttribute('POSITION', vazio());
    const formas = Math.max(...malha.listPrimitives().map((p) => p.listTargets().length));
    for (let k = 0; k < formas; k += 1) primitiva.addTarget(documento.createPrimitiveTarget().setAttribute('POSITION', vazio()));
    no.setMesh(documento.createMesh(malha.getName()).addPrimitive(primitiva).setWeights(malha.getWeights()).setExtras(malha.getExtras()));
  }
}

// Slerp de a para b (quaternions x, y, z, w dentro dos vetores), no mesmo
// hemisfério, escrito em "para".
function slerp(va, a, vb, b, t, para, p) {
  let ponto = va[a] * vb[b] + va[a + 1] * vb[b + 1] + va[a + 2] * vb[b + 2] + va[a + 3] * vb[b + 3];
  const sinal = ponto < 0 ? -1 : 1;
  ponto = Math.min(Math.abs(ponto), 1);
  const angulo = Math.acos(ponto);
  const seno = Math.sin(angulo);
  const pa = seno < 1e-6 ? 1 - t : Math.sin((1 - t) * angulo) / seno;
  const pb = (seno < 1e-6 ? t : Math.sin(t * angulo) / seno) * sinal;
  let soma = 0;
  for (let k = 0; k < 4; k += 1) {
    para[p + k] = va[a + k] * pa + vb[b + k] * pb;
    soma += para[p + k] * para[p + k];
  }
  const norma = Math.sqrt(soma) || 1;
  for (let k = 0; k < 4; k += 1) para[p + k] /= norma;
}

// A emenda de uma trilha de rotação: a velocidade angular entre chaves
// vizinhas (graus por segundo) e o quanto ela muda de um passo para o outro.
// Na emenda (do último passo do laço para o primeiro), essa mudança não pode
// passar da maior mudança que a gravação já tem no resto (a regra 4 da mesa de
// fluidez: um laço não tem salto de velocidade na emenda).
function medirEmenda(q, n, quadrosPorSegundo, nome, medida) {
  const velocidade = (i) => {
    const a = i * 4;
    const b = (i + 1) * 4;
    const ponto = Math.min(Math.abs(q[a] * q[b] + q[a + 1] * q[b + 1] + q[a + 2] * q[b + 2] + q[a + 3] * q[b + 3]), 1);
    return ((2 * Math.acos(ponto) * 180) / Math.PI) * quadrosPorSegundo;
  };
  let maior = 0;
  for (let i = 0; i < n - 1; i += 1) maior = Math.max(maior, Math.abs(velocidade(i + 1) - velocidade(i)));
  const naEmenda = Math.abs(velocidade(0) - velocidade(n - 1));
  const razao = naEmenda / Math.max(maior, 1e-6);
  if (razao > medida.pior) {
    medida.pior = razao;
    medida.onde = nome;
    medida.maiorNoResto = maior;
    medida.naEmenda = naEmenda;
  }
}

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(entrada);

doc.getRoot().getAsset().extras = {
  title: 'O escolhido, a queda',
  modifications:
    'Para o portfólio do Braga: a queda dele por física (A última luz, Q3), com as abas do sobretudo, ' +
    'a lapela, o punho e os dedos, gravada quadro a quadro.',
};

// O exportador do Blender, só com os ossos de deformação, deixa um osso de
// controle do Rigify (spine_fk.002, que leva o peito, os ombros e os braços)
// fora da cena: sem pai e sem estar nela. O three.js não alcança o que está
// fora da cena, então esses ossos não andavam e iam para a origem (o corpo
// virava um borrão gigante). As trilhas e a posição dele já estão no espaço do
// rig: basta pendurá-lo de volta no rig.
const raizDaCena = doc.getRoot().getDefaultScene();
const naCena = new Set();
raizDaCena.traverse((n) => naCena.add(n));
const temPai = new Set(doc.getRoot().listNodes().flatMap((n) => n.listChildren()));
const rig = doc.getRoot().listNodes().find((n) => n.listChildren().some((c) => c.getSkin()));
const soltos = doc.getRoot().listNodes().filter((n) => !naCena.has(n) && !temPai.has(n));
soltos.forEach((n) => rig.addChild(n));
if (soltos.length) console.log('pendurados de volta no rig:', soltos.map((n) => n.getName()).join(', '));

const fps = 30;
const animacao = doc.getRoot().listAnimations()[0];
let fim = Math.max(...animacao.listSamplers().map((s) => s.getInput().getMax([])[0]));
let emenda = null;
if (emLaco) {
  emenda = fazerLaco(doc, fps, Math.round(fim * fps), LACO);
  fim = emenda.quadros / fps;
} else if (trecho) {
  fim = cortar(doc, fps, Math.round(fim * fps), trecho[0], trecho[1]) / fps;
}
doc.getRoot().getDefaultScene().setExtras({ escolhido: { fps, segundos: Number(fim.toFixed(3)), ...(emLaco ? { laco: true } : {}) } });

if (soMovimento) tirarOCorpo(doc);
await doc.transform(weld(), dedup(), resample({ tolerance: 1e-4 }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));

mkdirSync(dirname(saida), { recursive: true });
await io.write(saida, doc);
const root = doc.getRoot();
const alvos = root.listMeshes().reduce((n, m) => n + Math.max(0, ...m.listPrimitives().map((p) => p.listTargets().length)), 0);
const canais = root.listAnimations().map((a) => `${a.getName()} (${a.listChannels().length} canais)`);
console.log(
  'ok',
  saida,
  `${(statSync(saida).size / 1024).toFixed(0)} KB`,
  'malhas',
  root.listMeshes().length,
  'ossos',
  root.listSkins()[0]?.listJoints().length,
  'alvos de forma',
  alvos,
  'animações',
  canais.join(', '),
  `${fim.toFixed(2)} s`,
);
if (emenda) {
  console.log(
    `laço de ${emenda.quadros} quadros (${fim.toFixed(2)} s). A emenda: a pior trilha é ${emenda.onde}, com um salto de velocidade de ` +
      `${emenda.naEmenda.toFixed(2)} °/s na emenda contra ${emenda.maiorNoResto.toFixed(2)} °/s de maior salto no resto ` +
      `(${(emenda.pior * 100).toFixed(0)}%): ${emenda.pior <= 1 ? 'PASSA' : 'FALHA'}`,
  );
  if (emenda.pior > 1) process.exitCode = 1;
}
