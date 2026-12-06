// Arquivos que as cenas usam, baixados pelo worker antes de abrir o site
// (render/carga.js): o progresso deles anda na barra do preloader.
//
// O retrato do hero (B2): os quadros do vídeo da cabeça numa grade (WebP com
// transparência) e os dados do loop e da cabeça, gerados por
// tools/gerar_retrato.py. Os painéis dos projetos (B5): uma imagem por projeto
// de src/data/projetos.js, com o nome "projeto-<slug>". O braço robótico do
// corredor (B6): o do original (tools/braco_original.py, crédito CC BY na
// página de créditos), convertido por tools/gerar_braco.mjs. A profundidade
// de cada quadro do retrato (1 = mais perto; a introdução do hero) vem do
// mesmo gerador. O bloco da cidade da queda (B7): o prédio de Colin.Greenall
// (CC BY 4.0, crédito na página de créditos), deitado como o do original por
// tools/bloco_cidade.py. O enxame da queda (B7, a massa viva de mãos): 20
// clones com esqueleto e a coreografia gravada no Blender
// (tools/clone_massa_ensaio.py), do "Low Poly Male Character" de alicewithalex
// (CC BY 4.0), por tools/gerar_enxame.mjs. Por ora só a cena de ensaio (?ensaio) usa o enxame:
// "soEnsaio" faz só ela baixar o arquivo (render/app.js). Os clones da queda
// (B7, F2 do plano): os quadros das sequências renderizados no Blender, numa
// grade (WebP com a luz de trás multiplicada pelo alfa), e o JSON que diz onde
// fica cada sequência, gerados por tools/queda_quadros.py e tools/queda_atlas.py.
// A massa de clones da queda (B7, F2b do plano): dezenove corpos com esqueleto
// e dois clipes, animados no Blender (tools/queda_massa.py) e comprimidos por
// tools/gerar_massa.mjs, com o mesmo crédito do enxame.

import { PROJETOS } from '../data/projetos.js';
import { noSite } from '../data/base.js';

export const RECURSOS = [
  { nome: 'retrato-quadros', url: noSite('/retrato/quadros.webp'), tipo: 'imagem' },
  { nome: 'retrato-dados', url: noSite('/retrato/retrato.json'), tipo: 'json' },
  { nome: 'retrato-profundidade', url: noSite('/retrato/profundidade.webp'), tipo: 'imagem' },
  ...PROJETOS.map(({ slug, imagem }) => ({ nome: `projeto-${slug}`, url: imagem, tipo: 'imagem' })),
  { nome: 'braco', url: noSite('/corredor/braco.glb'), tipo: 'gltf' },
  { nome: 'cidade', url: noSite('/cidade/bloco.glb'), tipo: 'gltf' },
  { nome: 'queda-clones', url: noSite('/queda/clones.webp'), tipo: 'imagem' },
  { nome: 'queda-quadros', url: noSite('/queda/quadros.json'), tipo: 'json' },
  { nome: 'queda-massa', url: noSite('/queda/massa.glb'), tipo: 'gltf' },
  { nome: 'enxame', url: noSite('/queda/enxame.glb'), tipo: 'gltf', soEnsaio: true },
];
