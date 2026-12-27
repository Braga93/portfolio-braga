// Arquivos que as cenas usam, baixados pelo worker antes de abrir o site
// (render/carga.js): o progresso deles anda na barra do preloader.
//
// O retrato do hero (B2): os quadros do vídeo da cabeça numa grade (WebP com
// transparência) e os dados do loop e da cabeça, gerados por
// tools/gerar_retrato.py. Os painéis dos projetos: a primeira foto de cada um
// de src/data/projetos.js, com o nome "projeto-<slug>" (as outras chegam depois do site aberto: render/projetos/fotos.js). O corredor dos braços
// (docs/portfolio/corredor/Porte do corredor.md): os arquivos do próprio site original
// (Dominik Fojcik, com a permissão do autor e o crédito no site), em
// public/corredor/original/: o pedaço do corredor com o braço (glTF com
// texturas KTX2), o mapa de luz e a máscara (na segunda UV) e a sonda de luz
// (HDR; a máscara e a sonda entram no sombreamento, na E2). A profundidade
// de cada quadro do retrato (1 = mais perto; a introdução do hero) vem do
// mesmo gerador. O bloco da cidade da queda (B7): o prédio de Colin.Greenall
// (CC BY 4.0, crédito na página de créditos), deitado como o do original por
// tools/bloco_cidade.py. As imagens da queda
// (B7, F3 do plano): os quadros do escolhido numa grade (tools/queda_atlas.py)
// e o JSON que diz onde fica cada quadro. O escolhido em 3D: a queda dele por física gravada
// no Blender (em arco, com o ar das costas e, desde 2026-12-23, com a coluna
// solta: tools/queda_corpo_solto.py, sobre a física de tools/ultima_luz_q3_queda.py),
// posta em laço sem emenda e comprimida por tools/gerar_escolhido.mjs: no
// site ela anda no relógio. Sem ele, a cena volta ao atlas. Um arquivo só para comparar no painel leva "soDebug":
// só o ?debug o baixa. Um arquivo de uma cena só leva "cena": só se baixa quando a seção dela está no site.
// "leve" troca o que diz num aparelho leve (render/aparelho.js): o retrato com um ponto por bloco do hero, que é tudo
// o que ele lê (tools/retrato_leve.py; o de sempre ocupa 55 MB), e as imagens dos projetos na largura de uma tela pequena.

import { PROJETOS, versao } from '../data/projetos.js';
import { noSite } from '../data/base.js';

// Os arquivos da queda guardam o nome quando mudam: o "?v=" faz quem já esteve no
// site baixar os novos, em vez de juntar as peças antigas do navegador ao código
// novo (o Devorador não apareceria). Trocar o número quando os arquivos mudarem.
const daQueda = (arquivo) => noSite(`/queda/${arquivo}?v=2`);

export const RECURSOS = [
  { nome: 'retrato-quadros', url: noSite('/retrato/quadros.webp'), tipo: 'imagem', leve: { url: noSite('/retrato/quadros-leve.webp') } },
  { nome: 'retrato-dados', url: noSite('/retrato/retrato.json'), tipo: 'json' },
  { nome: 'retrato-profundidade', url: noSite('/retrato/profundidade.webp'), tipo: 'imagem' },
  // (Num celular em pé o painel é mais largo que a tela: a imagem de lá, -leve, tem o nome longe das beiradas.)
  ...PROJETOS.map(({ slug, fotos: [capa] }) => ({ nome: `projeto-${slug}`, url: capa.url, tipo: 'imagem', leve: { url: versao(capa, 'leve') } })),
  { nome: 'corredor', url: noSite('/corredor/original/robot-arm-tile.glb'), tipo: 'gltf' },
  { nome: 'corredor-luz', url: noSite('/corredor/original/robot-corridor-light.webp'), tipo: 'imagem' },
  { nome: 'corredor-mascara', url: noSite('/corredor/original/robot-corridor-mask.webp'), tipo: 'imagem' },
  { nome: 'corredor-sonda', url: noSite('/corredor/original/robot-corridor-probe.hdr'), tipo: 'hdr' },
  { nome: 'cidade', url: noSite('/cidade/bloco.glb'), tipo: 'gltf' },
  { nome: 'queda-escolhido', url: noSite('/queda/escolhido.webp'), tipo: 'imagem' },
  { nome: 'queda-escolhido-3d', url: daQueda('escolhido.glb'), tipo: 'gltf' },
  // O clipe dele ao ser agarrado (o ar sai, o peso entra e os membros pendem
  // ao longo do corpo; tools/queda_corpo_solto.py, "solto-agarrado", cortado por
  // tools/gerar_escolhido.mjs --trecho), que a cena mistura por cima do laço
  // quando a boca chega (AGARRADO, no roteiro). É o mesmo rig do laço: só as
  // trilhas são usadas.
  { nome: 'queda-escolhido-agarrado', url: daQueda('escolhido-agarrado.glb'), tipo: 'gltf' },
  { nome: 'queda-quadros', url: noSite('/queda/quadros.json'), tipo: 'json' },
  // Quem o persegue: os pedaços de prédio do Devorador (tools/devorador_pecas.py e
  // tools/gerar_devorador.mjs, com a textura do bloco da cidade; docs/portfolio/queda/Perseguidores.md).
  // Num aparelho leve, só as versões leves deles, que são as que ele desenha.
  { nome: 'queda-devorador', url: daQueda('devorador.glb'), tipo: 'gltf', leve: { url: daQueda('devorador-leve.glb') } },
  // O gigante das pílulas e a entrada dele (tools/gigante_exportar.py e tools/gerar_gigante.mjs), e os
  // vincos das mãos (tools/gigante_vincos.py). "cena":
  // só se baixa quando a seção existe, e hoje ela só existe com ?pilulas (data/secoes.js).
  { nome: 'pilulas-gigante', url: noSite('/pilulas/gigante.glb'), tipo: 'gltf', cena: 'pilulas' },
  { nome: 'pilulas-vincos', url: noSite('/pilulas/vincos.webp'), tipo: 'imagem', cena: 'pilulas' },
];
