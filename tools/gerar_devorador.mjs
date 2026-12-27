// Comprime as peças do Devorador para o site (docs/portfolio/queda/Perseguidores.md):
// posições em 14 bits, cor em 8 e Meshopt. São dois arquivos: devorador.glb,
// com as dez peças e as dez versões leves delas (as de longe), e
// devorador-leve.glb, só com as leves, que é o que um aparelho leve baixa.
//
// Uso, depois de tools/devorador_pecas.py:
//   node tools/gerar_devorador.mjs [entrada.glb] [pasta de saída]
import { mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, meshopt, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const entrada = process.argv[2] ?? join(raiz, 'material/queda/devorador/pecas-brutas.glb');
const pasta = process.argv[3] ? resolve(process.argv[3]) : join(raiz, 'public/queda');

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

mkdirSync(pasta, { recursive: true });
for (const [nome, soLeves] of [['devorador.glb', false], ['devorador-leve.glb', true]]) {
  const doc = await io.read(entrada);
  const raizDoDoc = doc.getRoot();
  if (soLeves) {
    for (const no of raizDoDoc.listNodes()) if (no.getMesh() && !no.getName().endsWith('Leve')) no.dispose();
  }
  await doc.transform(
    weld(),
    dedup(),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeColor: 8 }),
  );
  const saida = join(pasta, nome);
  await io.write(saida, doc);
  const malhas = raizDoDoc.listMeshes();
  const triangulos = malhas.reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + p.getIndices().getCount() / 3, 0), 0);
  console.log('ok', saida, `${(statSync(saida).size / 1024).toFixed(0)} KB`, malhas.length, 'malhas', triangulos, 'triângulos');
}
