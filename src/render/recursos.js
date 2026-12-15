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
// tools/bloco_cidade.py. As imagens da queda
// (B7, F3 do plano): os quadros do escolhido numa grade (tools/queda_atlas.py),
// a máscara das silhuetas dos clarões, um canal por clarão
// (tools/queda_clarao_montar.py; as silhuetas são renders do modelo dos
// clones, o "Low Poly Male Character" de alicewithalex, CC BY 4.0, com crédito
// na página de créditos), e o JSON que diz onde fica cada
// quadro e cada máscara. O escolhido em 3D: a queda dele por física gravada
// no Blender (desde 2026-12-14 a da E3, em arco e com o ar das costas:
// tools/queda_e3_ele.py, sobre a física de tools/ultima_luz_q3_queda.py),
// posta em laço sem emenda e comprimida por tools/gerar_escolhido.mjs: no
// site ela anda no relógio. Sem ele, a cena volta ao atlas. Um arquivo só para comparar no painel leva "soDebug":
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
  // O clipe dele ao ser agarrado (o ar sai, o peso entra e os membros pendem
  // ao longo do corpo; tools/queda_e3_ele.py, variante "agarrado-pes", cortado
  // por tools/gerar_escolhido.mjs --trecho), que a cena mistura por cima do
  // laço de 0,80 em diante. É o mesmo rig do laço: só as trilhas são usadas.
  { nome: 'queda-escolhido-agarrado', url: noSite('/queda/escolhido-agarrado.glb'), tipo: 'gltf' },
  { nome: 'queda-claroes', url: noSite('/queda/claroes.webp'), tipo: 'imagem' },
  // A massa longe do primeiro clarão, de corpos inteiros (tools/queda_e3_massa.py).
  { nome: 'queda-massa', url: noSite('/queda/massa.webp'), tipo: 'imagem' },
  // A mão da sombra antes do dono, nas fachadas (tools/queda_tom_mascaras.py).
  { nome: 'queda-sombra', url: noSite('/queda/sombra.webp'), tipo: 'imagem' },
  // As figuras seguradas da queda (as mãos), no arranjo "sino", em que todos
  // chegam de um lado só: 0,45, 0,65 e 0,85 numa imagem, 0,71 na
  // outra, um canal por máscara (tools/queda_tom_mascaras.py; Plano da sessão
  // 4, E1 e E2). As silhuetas são renders do modelo dos clones.
  { nome: 'queda-sino', url: noSite('/queda/sino.webp'), tipo: 'imagem' },
  { nome: 'queda-sino-b', url: noSite('/queda/sino-b.webp'), tipo: 'imagem' },
  { nome: 'queda-quadros', url: noSite('/queda/quadros.json'), tipo: 'json' },
];
