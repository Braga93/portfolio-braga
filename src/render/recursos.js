// Arquivos que as cenas usam, baixados pelo worker antes de abrir o site
// (render/carga.js): o progresso deles anda na barra do preloader.
//
// O retrato do hero (B2): os quadros do vídeo da cabeça numa grade (WebP com
// transparência) e os dados do loop e da cabeça, gerados por
// tools/gerar_retrato.py. Os painéis dos projetos (B5): uma imagem por projeto
// de src/data/projetos.js, com o nome "projeto-<slug>". O corredor dos braços
// (docs/corredor/Porte do corredor.md): os arquivos do próprio site original
// (Dominik Fojcik, com a permissão do autor e o crédito no site), em
// public/corredor/original/: o pedaço do corredor com o braço (glTF com
// texturas KTX2), o mapa de luz e a máscara (na segunda UV) e a sonda de luz
// (HDR; a máscara e a sonda entram no sombreamento, na E2). A profundidade
// de cada quadro do retrato (1 = mais perto; a introdução do hero) vem do
// mesmo gerador. O bloco da cidade da queda (B7): o prédio de Colin.Greenall
// (CC BY 4.0, crédito na página de créditos), deitado como o do original por
// tools/bloco_cidade.py. O enxame da queda (B7, a massa viva de mãos): 20
// clones com esqueleto e a coreografia gravada no Blender
// (tools/clone_massa_ensaio.py), do "Low Poly Male Character" de alicewithalex
// (CC BY 4.0), por tools/gerar_enxame.mjs. Por ora só a cena de ensaio (?ensaio) usa o enxame:
// "soEnsaio" faz só ela baixar o arquivo (render/app.js). As imagens da queda
// (B7, F3 do plano): os quadros do escolhido numa grade (tools/queda_atlas.py),
// a máscara das silhuetas dos clarões, um canal por clarão
// (tools/queda_clarao_montar.py; as silhuetas são renders do mesmo modelo dos
// clones, com o mesmo crédito do enxame), e o JSON que diz onde fica cada
// quadro e cada máscara. O escolhido em 3D (A última luz, Q3): a queda dele
// por física gravada no Blender, por tools/gerar_escolhido.mjs; sem ele, a
// cena volta ao atlas. Um arquivo só para comparar no painel leva "soDebug":
// só o ?debug o baixa.

import { PROJETOS } from '../data/projetos.js';
import { noSite } from '../data/base.js';

export const RECURSOS = [
  { nome: 'retrato-quadros', url: noSite('/retrato/quadros.webp'), tipo: 'imagem' },
  { nome: 'retrato-dados', url: noSite('/retrato/retrato.json'), tipo: 'json' },
  { nome: 'retrato-profundidade', url: noSite('/retrato/profundidade.webp'), tipo: 'imagem' },
  ...PROJETOS.map(({ slug, imagem }) => ({ nome: `projeto-${slug}`, url: imagem, tipo: 'imagem' })),
  { nome: 'corredor', url: noSite('/corredor/original/robot-arm-tile.glb'), tipo: 'gltf' },
  { nome: 'corredor-luz', url: noSite('/corredor/original/robot-corridor-light.webp'), tipo: 'imagem' },
  { nome: 'corredor-mascara', url: noSite('/corredor/original/robot-corridor-mask.webp'), tipo: 'imagem' },
  { nome: 'corredor-sonda', url: noSite('/corredor/original/robot-corridor-probe.hdr'), tipo: 'hdr' },
  { nome: 'cidade', url: noSite('/cidade/bloco.glb'), tipo: 'gltf' },
  { nome: 'queda-escolhido', url: noSite('/queda/escolhido.webp'), tipo: 'imagem' },
  { nome: 'queda-escolhido-3d', url: noSite('/queda/escolhido.glb'), tipo: 'gltf' },
  { nome: 'queda-claroes', url: noSite('/queda/claroes.webp'), tipo: 'imagem' },
  // As silhuetas paradas das três pranchas da Q1, um canal por prancha, só para
  // julgar o tom novo da queda (tools/queda_tom_mascaras.py; Plano da sessão 4, E1).
  { nome: 'queda-tom', url: noSite('/queda/tom.webp'), tipo: 'imagem' },
  { nome: 'queda-quadros', url: noSite('/queda/quadros.json'), tipo: 'json' },
  { nome: 'enxame', url: noSite('/queda/enxame.glb'), tipo: 'gltf', soEnsaio: true },
];
