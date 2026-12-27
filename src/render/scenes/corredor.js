// O corredor dos braços, feito dos arquivos do próprio site original (Dominik
// Fojcik, com a permissão do autor e o crédito no site; docs/portfolio/corredor/Porte do
// corredor.md): o pedaço de corredor do robot-arm-tile.glb repetido em
// PARES_BRACOS pares, cada um com os dois braços tocando o clipe do original,
// e a luz dele, portada do código (render/corredor/original.js). A câmera
// desce até a esteira, sempre olhando para baixo, e anda de leve com o mouse,
// como no original (PARALAXE). O campo de visão fecha de FOV_FECHADO a
// FOV_ABERTO enquanto o painel do corredor abre, também como no original. A
// névoa é a do original; o fundo e a névoa, nas cores do roteiro
// (data/cores.js).

import * as THREE from 'three/webgpu';
import { criarCamera, criarTrilho } from './trilho.js';
import { criarCorredorOriginal, testarCorredor, PEDACO as PEDACO_ORIGINAL } from '../corredor/original.js';
import { ABERTURA_CORREDOR, SECOES } from '../../data/secoes.js';
import { PROJETOS } from '../../data/projetos.js';

// O tamanho: uma unidade do original vale ORIGINAL unidades desta cena (o
// braço do original, do ombro ao cotovelo, mede 0,5015 lá e 1,697 aqui;
// material/medicao/b6-original-dados.md). Um ponto (x, y, z) do pedaço do
// original fica em (x·ORIGINAL, y·ORIGINAL, OLHO_Z + (z − 0,17)·ORIGINAL) na
// cena (0,17: onde fica o olho do original, ao longo do corredor).
const ORIGINAL = 1.697 / 0.5015;
// Os pares de braços, como corridorPairs no nível alto do original.
const PARES_BRACOS = 32;
// A altura do teto do original (unidades de lá), de onde vem a entrada.
const TETO_Y = 2.4 * ORIGINAL;
// Com reduzir movimento, os braços ficam parados no meio do toque (o pino no
// chip), neste instante do clipe, em segundos.
const REPOUSO = (52 / 24 + 73 / 24) / 2;
// A luz do corredor (fora o que acende) um pouco mais escura que a do
// original, a 1: pedido do Braga ao ver a E2 lado a lado (2026-12-06).
const EXPOSICAO = 0.75;

// A câmera (6d; material/medicao/6d-antes.jpg e 6d-depois.jpg, do
// site-completo.mp4 a 18–27 s, e 7-passagem.jpg, 7-passagem-chave.jpg, da
// sessao_bracos.mp4 a 21,5–25,3 s): no original ela olha bem para baixo o tempo
// todo (o ponto de fuga fica no topo da tela) e desce, enquanto se rola, do alto
// dos braços até entre os postes, quando a cidade começa a subir por baixo
// (transicoes/chao.js). O mouse a faz deslizar um pouco para o lado dele e na
// vertical ao contrário (PARALAXE; os braços de perto andam mais que os de
// longe).
//
// Na passagem para a cidade (a cortina), como no código do original
// (render-app: TL e travels.corridor): a câmera só continua a mesma descida,
// sem andar nem girar, até a altura do chão no fim da cortina (alturaDoOlho em
// VIAGEM.cortina[1] dá 0). Quem sobe é a linha da cidade (transicoes/chao.js).
//
// Os números do original (material/medicao/b6-original-dados.md, fase 1): campo
// de visão vertical FOV_FECHADO com o painel fechado e FOV_ABERTO com ele
// aberto (splat-scan: Fc, lerp pela abertura do painel; openFov = 40 no
// render-app); o olho no meio do corredor, olhando para baixo
// OLHAR (0,45 para baixo a cada 1,5 para a frente) e sem andar ao longo dele.
// Com a rolagem, só desce: a altura do olho acima do chão é
// (0,7 − (2·viagem + DESVIO))·ORIGINAL, com a viagem indo de 0 a 1 entre
// VIAGEM.aproximacao telas antes do começo da cena e VIAGEM.fim telas depois.
// Aqui: a entrada (a folha) é a aproximação, a seção vai até a cortina para a
// cidade (VIAGEM.cortina, em telas) e a passagem é a cortina.
const FOV_FECHADO = 60.655;
const FOV_ABERTO = 40;
const OLHAR = Math.atan2(0.45, 1.5);
const OLHO_Z = 6;
const VIAGEM = { aproximacao: 1.6, fim: 3, cortina: [1.18125, 2.1] };
const viagem = (telas) => Math.min(Math.max((telas + VIAGEM.aproximacao) / (VIAGEM.fim + VIAGEM.aproximacao), 0), 1);
const DESVIO = VIAGEM.cortina[1] / VIAGEM.fim - 2 * viagem(VIAGEM.cortina[1]);
const alturaDoOlho = (telas) => (0.7 - (2 * viagem(telas) + DESVIO)) * ORIGINAL;
const CAMERA = {
  // inclinacao: radianos para baixo, no começo da seção (de) e no fim dela e na
  // passagem (ate).
  inclinacao: { de: OLHAR, ate: OLHAR },
  // de: no começo da seção (o fim da aproximação).
  de: [0, alturaDoOlho(0), OLHO_Z],
};

// A paralaxe do mouse, como no original (scene: Ig, no modo "pan" da última
// cena; lido com a permissão do autor): o conteúdo anda contra o cursor, ou
// seja, a câmera anda com ele, sem girar. Com o cursor na borda da tela, a
// câmera vai lado (unidades do original, vezes ORIGINAL) para o lado do cursor
// e altura na vertical ao contrário (com o cursor embaixo, ela sobe). Chega lá
// amortecida a 1 − e^(−amortecer·dt). A força vai com a abertura do painel do
// corredor e some aos poucos antes da cortina para a cidade, nas
// antesDaCortina telas que vêm antes dela (0,04 da cena de 11,9 telas do
// original); na cortina, nenhuma. No toque, o original usa a inclinação do
// aparelho; aqui, nada.
const PARALAXE = { lado: 0.15 * ORIGINAL, altura: 0.075 * ORIGINAL, amortecer: 5, antesDaCortina: 0.04 * 11.9 };

// O balanço que a gravação mostrava (duas ondas, de 6 s e de 4 s, que se
// repetem a cada 12 s) é o da câmera na mão do original, que fica na lente, na
// tela inteira (pos/lente.js); a câmera da cena não balança.

// A entrada (projetos → corredor; transicoes/na-cena.js), dentro da folha que
// sobe: a "queda mais alta" (pedido do Braga; o original não tem). A câmera
// começa logo abaixo do teto (ENTRADA.altura) e olhando mais para baixo
// (ENTRADA.inclinacao), para o chão parecer bem longe, e cai rápido no começo e
// freando no fim, até chegar ao começo do trilho (CAMERA.de) já na velocidade
// com que a seção segue descendo (sem parar nem dar tranco). saida: quanto
// ela ainda desce por tela de rolagem ao chegar (a da seção, alturaDoOlho);
// arranque: quantas vezes a queda média ela desce no começo. (O painel do
// carrossel mostra a imagem inteira desta cena, sem levar a câmera junto como
// a janela do original: o Braga preferiu assim.)
// de: a queda começa quando o painel começa a se abrir (ABERTURA_CORREDOR,
// como a viagem do original) e dura as "abrir" telas da abertura.
const ENTRADA = {
  de: ABERTURA_CORREDOR.linear / (ABERTURA_CORREDOR.linear + ABERTURA_CORREDOR.abrir),
  altura: TETO_Y - 0.7,
  inclinacao: 0.5,
  giro: 0,
  lateral: 0,
  saida: (alturaDoOlho(0) - alturaDoOlho(1)) * ABERTURA_CORREDOR.abrir,
  arranque: 1.9,
};

// O que o painel mostra antes da queda (a escolha do Braga, 2026-12-21): a câmera sobe devagar,
// do meio dos braços ao alto, desde que o painel aparece até a queda começar. Sem isso ela
// esperava embaixo e aparecia no alto de um quadro para o outro: a imagem do painel saltava.
// antes: quantas telas antes do fim dos projetos o painel do corredor aparece (PORTAL.visivel,
// em scenes/projetos.js). chega: a fração do trecho em que a câmera já está no alto (o resto é
// a parada antes de cair).
const PREVIA = { antes: 0.7, chega: 0.92 };

// ate: no começo da cortina, onde a seção para.
CAMERA.ate = [0, alturaDoOlho(VIAGEM.cortina[0]), OLHO_Z];
// O ponto que a câmera olha, de uma posição, com uma inclinação (para baixo).
const olharDe = ([x, y, z], inclinacao) => [x, y - Math.tan(inclinacao) * 20, z - 20];

// recursos: o pedaço do original (corredor, o glTF), o mapa de luz e a
// máscara dele (corredor-luz e corredor-mascara, as imagens) e a sonda
// (corredor-sonda, a textura HDR).
export function criarCorredor({ recursos = {} } = {}) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color();
  // Névoa exponencial, como no original (densidade 0,17 por unidade de lá).
  cena.fog = new THREE.FogExp2(new THREE.Color(), 0.17 / ORIGINAL);

  // O corredor do original, com a luz dele (os materiais não usam as luzes
  // do three). Fica na escala da cena, com o olho do original em OLHO_Z.
  const { corredor: gltf, 'corredor-luz': luz, 'corredor-mascara': mascara, 'corredor-sonda': sonda } = recursos;
  let corredor = null;
  if (gltf && luz && mascara && sonda) {
    corredor = criarCorredorOriginal(gltf, { luz, mascara, sonda, pares: PARES_BRACOS, repouso: REPOUSO, exposicao: EXPOSICAO });
    corredor.grupo.scale.setScalar(ORIGINAL);
    corredor.grupo.position.set(0, 0, OLHO_Z - PEDACO_ORIGINAL.olhoZ * ORIGINAL);
    cena.add(corredor.grupo);
  } else {
    console.warn('[corredor] faltam arquivos do original; o corredor fica vazio');
  }

  // Os braços no clipe do original, o par j atrasado ATRASO_POR_PAR·j
  // (render/corredor/original.js). Com reduzir movimento, todos parados em
  // REPOUSO e o LED apagado. Com o instante fixo do banco de comparação
  // (?debug: segundos do clipe, ou null), todos parados nele. O renderer assa
  // o que faltar do atlas das sombras.
  let instanteFixo = null;
  function moverBracos(segundos, reduzirMovimento, renderer) {
    corredor?.atualizar(segundos, renderer, { parado: reduzirMovimento, instante: instanteFixo });
  }

  const camera = criarCamera();
  const posicionar = criarTrilho({
    posicoes: [CAMERA.de, CAMERA.ate],
    alvos: [olharDe(CAMERA.de, CAMERA.inclinacao.de), olharDe(CAMERA.ate, CAMERA.inclinacao.ate)],
    fov: [
      [0, FOV_ABERTO],
      [1, FOV_ABERTO],
    ],
  });

  // Quanto o painel do corredor está aberto (0 a 1), pela transição dos
  // projetos para cá, na curva do original (ABERTURA_CORREDOR, como em
  // scenes/projetos.js): antes dela, fechado; depois, aberto.
  const indiceCorredor = SECOES.findIndex(({ nome }) => nome === 'corredor');
  function abertura(scroll) {
    const t = scroll?.transicoes?.[indiceCorredor - 1] ?? 1;
    const { linear, abrir: abre, desacelera } = ABERTURA_CORREDOR;
    const telas = t * (linear + abre);
    const x = Math.min(Math.max((telas - linear) / abre, 0), 1);
    return 1 - (1 - x) ** desacelera;
  }

  // O campo de visão pela abertura (FOV_FECHADO a FOV_ABERTO). Vem depois do
  // trilho, que deixa o FOV_ABERTO.
  function abrirCampo(aberto) {
    const campo = FOV_FECHADO + (FOV_ABERTO - FOV_FECHADO) * aberto;
    if (camera.fov !== campo) {
      camera.fov = campo;
      camera.updateProjectionMatrix();
    }
  }

  // A paralaxe do mouse (PARALAXE), depois do trilho (gerenciador.js chama
  // posicionar e depois atualizar). forca: a abertura vezes o peso antes da
  // cortina. Sem ela com reduzir movimento e no toque.
  const paralaxe = { x: 0, y: 0, antes: null };
  function seguirMouse(segundos, { ponteiro, reduzirMovimento }, forca) {
    const vale = !reduzirMovimento && !ponteiro?.toque;
    const dt = paralaxe.antes === null ? 0 : Math.min(Math.max(segundos - paralaxe.antes, 0), 0.1);
    paralaxe.antes = segundos;
    const k = 1 - Math.exp(-PARALAXE.amortecer * dt);
    const m = vale ? forca : 0;
    paralaxe.x += ((ponteiro?.x ?? 0) * PARALAXE.lado * m - paralaxe.x) * k;
    paralaxe.y += (-(ponteiro?.y ?? 0) * PARALAXE.altura * m - paralaxe.y) * k;
    camera.translateX(paralaxe.x);
    camera.translateY(paralaxe.y);
  }

  // Na passagem para a cidade (transicao.saida, 0 a 1, linear na rolagem), a
  // câmera continua descendo pela mesma conta da seção, do começo ao fim da
  // cortina (VIAGEM.cortina, em telas).
  function descerNaPassagem(saida = 0) {
    if (saida <= 0) return;
    const [de, ate] = VIAGEM.cortina;
    camera.position.y = alturaDoOlho(de + (ate - de) * saida);
  }

  // Antes da queda (PREVIA), a câmera sobe do começo do trilho até o alto: q de 0 a 1, sem
  // tranco nas duas pontas (velocidade e aceleração zero).
  function subirAoAlto(q) {
    const x = Math.min(Math.max(q / PREVIA.chega, 0), 1);
    const s = x * x * x * (x * (x * 6 - 15) + 10);
    const [fimX, fimY, fimZ] = CAMERA.de;
    const { altura, inclinacao, lateral, giro } = ENTRADA;
    camera.position.set(fimX + (lateral - fimX) * s, fimY + (altura - fimY) * s, fimZ);
    camera.rotation.set(-(CAMERA.inclinacao.de + (inclinacao - CAMERA.inclinacao.de) * s), giro * s, 0, 'YXZ');
  }

  function esperarNoPainel({ espera, entrada }, reduzirMovimento) {
    // As telas de rolagem até a queda começar (negativas), pela espera e pela entrada.
    const { linear, abrir } = ABERTURA_CORREDOR;
    let telas = null;
    if (espera !== undefined) telas = (espera - 1) * (PROJETOS.length - 1) - linear;
    else if (entrada !== undefined && entrada < ENTRADA.de) telas = entrada * (linear + abrir) - linear;
    if (telas === null) return;
    // Com reduzir movimento, a câmera já espera no alto: nenhum movimento a mais.
    subirAoAlto(reduzirMovimento ? 1 : 1 + telas / (PREVIA.antes + linear));
  }

  // Na entrada (transicao.entrada, 0 a 1), a câmera vem do alto (ENTRADA) até o
  // começo do trilho, onde posicionar a deixou.
  function descerNaEntrada(entrada) {
    if (entrada === undefined || entrada >= 1) return;
    const x = Math.min(Math.max((entrada - ENTRADA.de) / (1 - ENTRADA.de), 0), 1);
    const suave = x * x * (3 - 2 * x);
    const [fimX, fimY, fimZ] = CAMERA.de;
    // A queda: uma curva cúbica (Hermite) da altura do começo à do trilho, que
    // sai com "arranque" vezes a queda média e chega com a descida da seção.
    const queda = ENTRADA.altura - fimY;
    const h00 = 2 * x ** 3 - 3 * x ** 2 + 1;
    const h01 = 1 - h00;
    const h10 = x ** 3 - 2 * x ** 2 + x;
    const h11 = x ** 3 - x ** 2;
    const altura = ENTRADA.altura * h00 + fimY * h01 - queda * ENTRADA.arranque * h10 - ENTRADA.saida * h11;
    camera.position.set(ENTRADA.lateral + (fimX - ENTRADA.lateral) * suave, altura, fimZ);
    // A inclinação acompanha a queda: de olhar para o fundo a OLHAR.
    const caiu = (ENTRADA.altura - altura) / queda;
    const inclinacao = ENTRADA.inclinacao + (CAMERA.inclinacao.de - ENTRADA.inclinacao) * caiu;
    camera.rotation.set(-inclinacao, ENTRADA.giro * (1 - suave), 0, 'YXZ');
  }

  function atualizar(segundos, progresso, estado, transicao = {}, renderer = null) {
    moverBracos(segundos, estado.reduzirMovimento, renderer);
    descerNaEntrada(transicao.entrada);
    esperarNoPainel(transicao, estado.reduzirMovimento);
    descerNaPassagem(transicao.saida);
    const aberto = abertura(estado.scroll);
    abrirCampo(aberto);
    // O peso da paralaxe antes da cortina (PARALAXE.antesDaCortina); na
    // cortina, nenhum, e a câmera não é empurrada para dentro da esteira.
    const telasAteCortina = (1 - Math.min(Math.max(progresso, 0), 1)) * VIAGEM.cortina[0];
    const peso = transicao.saida > 0 ? 0 : Math.min(telasAteCortina / PARALAXE.antesDaCortina, 1);
    seguirMouse(segundos, estado, aberto * peso);
  }

  function pintar({ cores }) {
    const sombra = new THREE.Color(cores.sombra);
    // O fundo e a névoa mais escuros que a atmosfera.
    const fundo = new THREE.Color(cores.atmosfera).lerp(sombra, 0.55);
    cena.background.copy(fundo);
    cena.fog.color.copy(fundo);
  }

  // Banco de comparação (?debug): todos os braços parados num instante do
  // clipe (segundos, de 0 a 5), ou null para voltar ao ciclo. Os
  // ângulos de junta do braço antigo não valem mais.
  const fixarPose = (instante) => {
    if (Array.isArray(instante)) {
      console.warn('[corredor] a pose por ângulos era do braço antigo; use um instante do clipe, em segundos');
      return;
    }
    instanteFixo = typeof instante === 'number' ? instante : null;
  };
  // Na carga: assa o atlas das sombras inteiro antes do primeiro quadro.
  const aquecer = (renderer) => corredor?.aquecer(renderer) ?? false;
  return { cena, camera, posicionar, atualizar, pintar, fixarPose, aquecer, ajustar: testarCorredor, semHalo: () => true };
}
