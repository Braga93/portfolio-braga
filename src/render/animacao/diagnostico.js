// Diagnóstico de um glTF carregado: hierarquia, malhas, esqueletos, clipes,
// caixa. Para nunca inventar um nome de objeto ou de osso. Com ?debug, app.js
// imprime o resumo de cada arquivo no console do worker.
// Ver docs/animation/rigging-conventions.md.

import { Box3, Vector3 } from 'three/webgpu';

const arred = (v) => Math.round(v * 1000) / 1000;

export function descreverGLTF(gltf, nome = '') {
  const cena = gltf.scene ?? gltf.scenes?.[0];
  if (!cena) return { nome, erro: 'sem cena' };
  cena.updateMatrixWorld(true);
  const objetos = [];
  const malhas = [];
  const esqueletos = new Map();
  cena.traverse((o) => {
    objetos.push({
      nome: o.name,
      tipo: o.type,
      pai: o.parent?.name ?? null,
      posicao: o.position.toArray().map(arred),
      escala: o.scale.toArray().map(arred),
    });
    if (o.isMesh) {
      const g = o.geometry;
      const pos = g.getAttribute('position');
      malhas.push({
        nome: o.name,
        vertices: pos?.count ?? 0,
        triangulos: Math.round((g.index ? g.index.count : (pos?.count ?? 0)) / 3),
        materiais: [].concat(o.material).map((m) => m?.name || m?.type),
        comEsqueleto: Boolean(o.isSkinnedMesh),
        ossos: o.skeleton?.bones.length ?? 0,
      });
      if (o.skeleton) esqueletos.set(o.skeleton.uuid, o.skeleton.bones.map((b) => b.name));
    }
  });
  const caixa = new Box3().setFromObject(cena);
  const tamanho = caixa.getSize(new Vector3());
  const animacoes = (gltf.animations ?? []).map((clipe) => ({
    nome: clipe.name,
    duracao: arred(clipe.duration),
    trilhas: clipe.tracks.length,
    alvos: new Set(clipe.tracks.map((t) => t.name.split('.')[0])).size,
  }));
  return {
    nome,
    objetos: objetos.length,
    lista: objetos,
    malhas,
    esqueletos: [...esqueletos.values()],
    animacoes,
    caixa: { min: caixa.min.toArray().map(arred), max: caixa.max.toArray().map(arred), tamanho: tamanho.toArray().map(arred) },
    extras: cena.userData,
  };
}

// O mesmo, em texto, para o console.
export function resumirGLTF(gltf, nome = '') {
  const d = descreverGLTF(gltf, nome);
  if (d.erro) return `[gltf ${nome}] ${d.erro}`;
  const linhas = [`[gltf ${nome}] ${d.objetos} objetos; caixa ${d.caixa.tamanho.join(' × ')} (min ${d.caixa.min.join(', ')})`];
  d.malhas.slice(0, 12).forEach((m) => {
    linhas.push(`  malha ${m.nome}: ${m.vertices} v, ${m.triangulos} tri, materiais ${m.materiais.join('/')}${m.comEsqueleto ? `, esqueleto de ${m.ossos} ossos` : ''}`);
  });
  if (d.malhas.length > 12) linhas.push(`  … e mais ${d.malhas.length - 12} malhas`);
  d.esqueletos.slice(0, 2).forEach((ossos, i) => linhas.push(`  esqueleto ${i}: ${ossos.length} ossos: ${ossos.slice(0, 16).join(', ')}${ossos.length > 16 ? ', …' : ''}`));
  if (d.animacoes.length) {
    linhas.push(`  ${d.animacoes.length} clipes: ${d.animacoes.slice(0, 6).map((a) => `${a.nome} (${a.duracao}s, ${a.trilhas} trilhas)`).join('; ')}${d.animacoes.length > 6 ? '; …' : ''}`);
  }
  if (d.extras && Object.keys(d.extras).length) linhas.push(`  extras: ${JSON.stringify(d.extras).slice(0, 300)}`);
  return linhas.join('\n');
}
