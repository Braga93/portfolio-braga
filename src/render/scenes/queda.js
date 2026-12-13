// A queda (B7). A cidade é a do site original (render/cidade/cidade.js): o
// cânion de prédios em que a câmera cai em reta e inclina de lado, devagar,
// com a rua se torcendo ao longe. Por cima dela, o nosso roteiro
// (docs/queda/Plano da queda.md): primeiro só a cidade; depois o escolhido
// entra caindo pela borda e freia à frente da câmera. Ele cai sozinho: entre
// os relâmpagos só há a cidade, a chuva e a luz verde dele. Os clones só
// aparecem nos clarões marcados (CLAROES), como silhuetas pretas paradas, e
// somem com o clarão. O escolhido, as silhuetas e a chuva caem junto com a
// câmera, na direção em que a cidade passa (o grupo "frente" acompanha a
// câmera e o giro das figuras, que vem da cidade).
//
// Cores do roteiro (data/cores.js): a cidade sob chuva, na névoa da atmosfera,
// e relâmpagos de fundo de vez em quando. O escolhido é a única luz verde
// (VERDE_CODIGO, igual em qualquer roteiro).
//
// As imagens vêm de public/queda (render/recursos.js):
// - escolhido.glb: ele em 3D (A última luz, Q3): a queda por física gravada no
//   Blender (tools/ultima_luz_q3_queda.py, tools/gerar_escolhido.mjs), 24 s de
//   corpo mole com as abas do sobretudo, a lapela, o punho e os dedos. A
//   rolagem escolhe o quadro, como no enxame do ensaio, e o corpo rola junto
//   com o giro da câmera. Aceso por dentro, com a borda mais forte (LUZ_3D);
// - escolhido.webp: os quadros dele num atlas (tools/queda_atlas.py). Só a
//   forma: a cor é a luz dele. É ele quando o 3D está desligado (a opção
//   "escolhido" do ?debug) ou não carregou;
// - claroes.webp: a máscara das silhuetas de cada clarão, um canal por clarão
//   (tools/queda_clarao_montar.py). É a colagem da imagem que o Braga aprovou
//   parada, antes de qualquer código;
// - quadros.json: onde fica cada quadro e cada máscara.
// Sem um desses arquivos, a peça dele não aparece e a cena continua.
//
// Um clarão marcado (F3 do plano; por enquanto, só o de 0,80):
// 1. dispara quando a rolagem cruza o ponto, descendo ou subindo, e toca pelo
//    relógio. Parado no ponto, não repete: é preciso sair e cruzar outra vez.
//    Um salto que cruza mais de um ponto dispara só o último;
// 2. são dois golpes em menos de 0,6 s (GOLPES), os do relâmpago de fundo;
// 3. no golpe a imagem vira dois tons (o passo "clarao" de pos/cadeia.js, que
//    recebe a força daqui), as silhuetas aparecem, presas a ele, e ele troca
//    de pose no pico, que esconde a emenda;
// 4. nunca há mais de 3 golpes em 1 s, somando os marcados e os de fundo: um
//    clarão marcado espera a vez (nunca some) e o de fundo cede a vez a ele;
// 5. com reduzir movimento não há clarão nenhum, nem marcado nem de fundo;
// 6. se a cena fica mais de 1 s sem ser desenhada (a rolagem saiu da queda), o
//    clarão que tocava ou esperava a vez é esquecido: nada toca na volta.

import * as THREE from 'three/webgpu';
import {
  cameraFar,
  cameraNear,
  float,
  floor,
  mod,
  normalView,
  positionView,
  positionViewDirection,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  viewZToPerspectiveDepth,
} from 'three/tsl';
import {
  alturaDele,
  cabecaNaTela,
  GRAVACAO,
  SUBIDA_DA_CABECA,
  suave,
  trecho,
} from './queda-coreografia.js';
import { criarCamera, criarTrilho } from './trilho.js';
import { criarParticulas } from './particulas.js';
import { criarCidade } from '../cidade/cidade.js';
import { criarRelogio } from '../animacao/amortecer.js';
import { VERDE_CODIGO } from '../../data/cores.js';
import { SECOES } from '../../data/secoes.js';

// A câmera da cidade, como no original: campo de visão de 60,655 (o mesmo do
// corredor), parada na origem. No fim quem aproxima é o avanço até o portal
// (cidade.js); o zoom nosso que fechava a lente no escolhido saiu (pedido do
// Braga, 2026-11-29).
const FOV_CIDADE = 60.655;

// Roteiro do escolhido: a descida dele (chegada) e o giro dele na tela
// (cabecaNaTela) estão em queda-coreografia.js, em funções puras, para a
// checagem de fluidez (tools/medicao/fluidez.mjs) e o Blender usarem as mesmas.
// A luz dele acende enquanto ele entra (LUZ_ACENDE, como quando ele parava em
// 0,42) e estoura por um instante no fim dela.
const LUZ_ACENDE = [0.1, 0.42];
// Onde fica o escolhido em relação à câmera (à frente e um pouco abaixo).
const LUGAR_ESCOLHIDO = [0, -2.5, -16];
// As figuras e a chuva são encolhidas em volta da câmera: na tela ficam
// iguais, mas o escolhido fica a 6 em vez de 16, à frente do portal (a 10,5) e
// dos prédios que a torção traz para perto (lá ele sumia depois de 0,75).
const ESCALA_FIGURAS = 6 / 16;
// A que distância da câmera as figuras ficam (6): a cidade usa para saber
// quanto elas inclinam enquanto a câmera gira (cidade.js, GIRO).
const FUNDO_FIGURAS = -LUGAR_ESCOLHIDO[2] * ESCALA_FIGURAS;
// As imagens das figuras: 2 m por unidade do grupo "frente", como no animatic
// da F1 (tools/queda_animatic.py).
const METROS_POR_UNIDADE = 2;
// A pose dele fora dos clarões, no atlas. Com o 3D, só sem o GLB.
const POSE_DELE = 'desfalecido-a';
// A gravação 3D inteira toca em GRAVACAO (queda-coreografia.js). Com reduzir
// movimento, fica o primeiro quadro (a pose da F1).
// O giro dele na tela (cabecaNaTela, queda-coreografia.js): entra em pé,
// tomba de costas e, sem parar, gira 270° no sentido horário até ficar em pé de
// novo. Para a cabeça entrar pela direita sem ele ficar de bruços, o corpo dá
// meia volta em volta do "para cima" dele (mostra o outro lado); daí em diante
// é só o giro no plano da tela: 270° no sentido horário levam a cabeça da
// direita para cima, e o peito, de cima para a esquerda.
// O eixo do corpo na gravação, dos pés para a cabeça (a cabeça vai para -x e um
// pouco para cima, a "cabeca" da pose da F1), e para onde a cabeça aponta na
// tela depois da meia volta (graus).
const EIXO_DELE = new THREE.Vector3(-1, SUBIDA_DA_CABECA, 0).normalize();
const CABECA_NA_MEIA_VOLTA = THREE.MathUtils.radToDeg(Math.atan2(EIXO_DELE.y, -EIXO_DELE.x));
// Os blocos das paredes vão e vêm pela rua (DERIVA, cidade.js) e alguns passam
// à mesma distância da câmera que ele: com a profundidade de verdade, cortavam
// o corpo dele no meio da seção, como se ele entrasse nos prédios (Braga,
// 2026-12-08). Ele fica onde está (a luz dele e o tamanho na tela não mudam),
// mas no teste de profundidade conta como se estivesse a esta fração da
// distância: na frente dos prédios, e o corpo dele continua escondendo a si
// mesmo na ordem certa.
const PERTO_DOS_PREDIOS = 0.25;
// A luz do 3D: ele acende por dentro, com as facetas visíveis, e a borda é a
// parte mais forte; só ela passa de 1 e vaza no brilho. Antes ele era uma cor
// só, a 6 vezes o branco: o brilho engolia a forma e o movimento (Braga,
// 2026-12-06). "base" e "faceta" ficam abaixo de 1; "borda" é o contorno.
const LUZ_3D = { forca: 1.4, base: 0.12, faceta: 1.0, borda: 3.0 };
// A direção da luz que desenha as facetas, no espaço da câmera (de cima, à
// esquerda, de frente).
const LUZ_FACETAS = new THREE.Vector3(-0.35, 0.8, 0.5).normalize();
// A luz dele na cidade e na tela ("A última luz", Q2). Ele é a única luz que
// muda na noite: uma luz pontual verde onde ele está acende as paredes em volta
// (cidade.js, acenderLuzDele; intensidade em candela, alcance em unidades da
// cena), e os raios saem dele na tela (o passo "raios" de pos/cadeia.js). As
// duas acendem enquanto ele entra (LUZ_ACENDE) e somem no clarão branco. Os
// raios crescem com o cerco, como nos quadros aprovados da Q1 (0,45, 0,65 e
// 0,85): [progresso, força].
const LUZ_DELE = { intensidade: 2.2, alcance: 9 };
// (Os números da Q1 eram 0,6, 0,9 e 1,6; no site, com ele 3 vezes maior e de
// frente no fim, 1,6 virava um cone que engolia o corpo: dois terços deles.)
const RAIOS_DELE = [
  [0.42, 0.4],
  [0.65, 0.6],
  [0.85, 1.05],
];

// O tom com que a queda abre: o novo, aprovado pelo Braga na E1 em 2026-12-13
// ("sim, passou", com a prancha testes/queda/sessao4-e1-tom.png). O antigo
// fica na opção "tom" do ?debug, para comparar, até a blocagem (E2).
const TOM_AO_ABRIR = 'novo';
// O tom novo (docs/queda/Plano da sessão 4.md, E1; a opção "tom" do ?debug): a
// cidade vai para o escuro e só a luz dele age nela (cidade.js, ajustarTom).
// As curvas são [progresso, valor]:
// - resto: quanto sobra do sol e do ambiente da noite (a curva é reta no
//   logaritmo: o valor cai por fatores). Medido nas pranchas aprovadas da Q1:
//   longe dele, a cidade tem 0,06, 0,05 e 0,01 de claridade em 0,45, 0,65 e
//   0,85, contra 0,22, 0,15 e 0,15 do site antes deste tom;
// - luz: a força da luz difusa dele nas fachadas; cai no fim, quando as mãos a
//   cobrem (nas pranchas, perto dele a claridade vai de 0,47 a 0,11);
// - raio e alcance: a distância em que ela cai à metade e a distância em que
//   acaba, em unidades da cena (a rua tem 5 de largura);
// - chuva: quanto sobra da chuva quando nada sobra do ambiente.
const TOM = {
  resto: [
    [0.14, 1],
    [0.42, 0.06],
    [0.65, 0.025],
    [0.85, 0.004],
  ],
  luz: [
    [0.42, 2],
    [0.65, 2],
    [0.85, 0.5],
  ],
  raio: 1.0,
  alcance: 6,
  // A luz pintada: a força ([progresso, valor]) e o raio em alturas de tela. Cai
  // com a distância a ele na tela, e é ela que põe claro atrás das mãos pretas,
  // como nas pranchas.
  pintada: [
    [0.42, 1.5],
    [0.65, 1.5],
    [0.85, 0.3],
  ],
  raioNaTela: 0.14,
  // O brilho do corpo dele: cai quando as mãos tomam a luz. É só o bastante
  // para julgar o tom em 0,85; o apagar de verdade (os pulsos e o corte em
  // 0,90) é da etapa E3.
  ele: [
    [0.74, 1],
    [0.85, 0.8],
  ],
  // Os raios em volta dele: o claro atrás das mãos pretas (nas pranchas, perto
  // dele a claridade é 0,47; sem isto, o site ficava em 0,30).
  raios: [
    [0.42, 0.9],
    [0.65, 1.3],
    [0.85, 1.4],
  ],
  // Quanto sobra das janelas acesas quando nada sobra do ambiente: no escuro
  // elas viravam pontos brancos que disputavam com ele.
  janelas: 0.04,
  chuva: 0.22,
  // Quanto um relâmpago de fundo acende a cidade de volta (o marcado acende
  // inteira).
  relampagoDeFundo: 0.3,
};
const RESTO_NO_LOG = TOM.resto.map(([x, y]) => [x, Math.log(y)]);
// As silhuetas das três pranchas aprovadas da Q1, como máscara parada, só para
// julgar o tom (public/queda/tom.webp, de tools/queda_tom_mascaras.py). Cada
// uma fica inteira até "plena" do ponto dela e some até "some", em progresso
// da seção, como na revisão da Q1 (scripts/revisao-q1.js). Nenhuma animação:
// as figuras de verdade entram na blocagem (E2).
const SILHUETAS_DO_TOM = [
  { ponto: 0.45, mascara: '045' },
  { ponto: 0.65, mascara: '065' },
  { ponto: 0.85, mascara: '085' },
];
const JANELA_DO_TOM = { plena: 0.012, some: 0.045 };

// Quanto a luz dele passa do branco: só o que passa de 1 vaza em bloom
// (pos/cadeia.js).
const FORCA_ESCOLHIDO = 6;

// Relâmpagos de fundo: no máximo um por ciclo, e um ciclo em cada três fica
// sem. Fracos e sem figura, como sempre foram.
const CICLO_RELAMPAGO = 7; // segundos
// Os golpes de um relâmpago, de fundo ou marcado: quando cada um começa
// (segundos depois do disparo) e quanto dura.
const GOLPES = [
  [0, 0.09],
  [0.2, 0.14],
];
const DURACAO = GOLPES[1][0] + GOLPES[1][1];
// No de fundo, o segundo golpe é mais fraco.
const SEGUNDO_GOLPE_DE_FUNDO = 0.6;
// Quanto o céu e a névoa vão para a cor de pico no relâmpago de fundo e no
// clarão marcado, em que o fundo estoura.
const FUNDO_NO_RELAMPAGO = 0.14;
const FUNDO_NO_CLARAO = 1;

// Os clarões marcados: o ponto da rolagem e a máscara de cada um em
// claroes.webp (o nome dela em quadros.json).
const CLAROES = [{ ponto: 0.8, mascara: '080' }];
// O golpe marcado fica um tempo no pico, para a imagem se ler: a força chega a
// 1 quando o golpe (um meio seno, de 0 a 1) passa de PLATO, e fica em 1 até
// ele voltar a PLATO.
const PLATO = 0.6;
// Em que fração do golpe a força chega a 1. Ele troca de pose aí, no primeiro
// golpe, e volta quando o último deixa o pico.
const NO_PICO = Math.asin(PLATO) / Math.PI;
const POSE_ENTRA = GOLPES[0][0] + NO_PICO * GOLPES[0][1];
const POSE_SAI = GOLPES[1][0] + (1 - NO_PICO) * GOLPES[1][1];
// As silhuetas ficam inteiras logo no começo do golpe (a esta força): preto
// cheio contra o fundo que ainda está clareando.
const SILHUETAS_INTEIRAS = 0.25;
// O limite: nunca mais de 3 golpes em 1 s. Cada relâmpago tem dois golpes, a
// GOLPES[1][0] um do outro: dois relâmpagos seguidos só cabem no limite se
// começarem a ESPERA um do outro (1 s menos esse intervalo, com folga).
const ESPERA = 1 - GOLPES[1][0] + 0.05;
// Se a cena fica mais que isto sem ser desenhada (a rolagem saiu da queda, a
// aba ficou escondida), o clarão que tocava ou esperava a vez fica para trás:
// nada toca na volta. Em segundos; com 1 s, os golpes de antes já saíram da
// conta do limite.
const PAUSA = 1;
// O plano das silhuetas é FOLGA vezes maior que a máscara, com a borda dela
// esticada até a borda dele: com o giro das figuras e em janelas mais largas,
// a tela mostra além da máscara.
const FOLGA = 3;

// Um golpe: sobe e desce em "duracao" segundos a partir de "inicio".
function golpe(t, inicio, duracao) {
  const x = (t - inicio) / duracao;
  return x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0;
}

// Os dois golpes de um relâmpago que começou há d segundos, de 0 a 1; o
// segundo com "segundo" vezes a força do primeiro.
function doisGolpes(d, segundo) {
  return Math.max(golpe(d, GOLPES[0][0], GOLPES[0][1]), segundo * golpe(d, GOLPES[1][0], GOLPES[1][1]));
}

// Uma imagem como textura de dados, lida como está: a configuração do retrato
// do hero (scenes/hero.js), que sai igual em WebGPU e em WebGL.
function criarTextura(bitmap) {
  const textura = new THREE.Texture(bitmap);
  textura.colorSpace = THREE.NoColorSpace;
  textura.flipY = false; // a linha de cima da imagem é v = 0
  textura.generateMipmaps = false;
  textura.minFilter = THREE.LinearFilter;
  textura.magFilter = THREE.LinearFilter;
  textura.needsUpdate = true;
  return textura;
}

// O escolhido: um plano com os quadros dele num atlas (tools/queda_atlas.py).
// O atlas só tem a forma, no alfa: a cor é uma só, a luz dele, então não há
// cor de textura para vazar na borda. "quadros" diz o lugar de cada pose.
function criarEscolhido(bitmap, dados) {
  const { largura, altura, celula, colunas, metros, quadros } = dados;
  const atlas = criarTextura(bitmap);
  const u = { quadro: uniform(0), cor: uniform(new THREE.Color()) };
  // Meio texel para dentro, para o filtro não pegar a célula vizinha.
  const naCelula = vec2(uv().x, float(1).sub(uv().y)).mul(celula - 1).add(0.5);
  const ponto = vec2(mod(u.quadro, colunas), floor(u.quadro.div(colunas))).mul(celula).add(naCelula);
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, alphaTest: 0.02 });
  material.colorNode = u.cor;
  material.opacityNode = texture(atlas, ponto.div(vec2(largura, altura))).a;
  // A âncora (o abdômen) é o meio da célula.
  const lado = metros / METROS_POR_UNIDADE;
  const malha = new THREE.Mesh(new THREE.PlaneGeometry(lado, lado), material);
  // Depois do portal (cidade.js), da chuva e das silhuetas: ele fica sobre o
  // preto da mão, como na imagem aprovada.
  malha.renderOrder = 22;
  malha.position.set(...LUGAR_ESCOLHIDO);
  return { malha, u, quadros };
}

// Uma curva por pontos [x, y], reta entre eles e parada fora deles.
function curva(pontos, x) {
  if (x <= pontos[0][0]) return pontos[0][1];
  for (let i = 1; i < pontos.length; i += 1) {
    const [x1, y1] = pontos[i];
    if (x <= x1) {
      const [x0, y0] = pontos[i - 1];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return pontos[pontos.length - 1][1];
}

// O escolhido em 3D (tools/gerar_escolhido.mjs): as malhas com esqueleto e as
// chaves dos dedos, todas num material só, a luz dele; um misturador com a
// gravação (uma animação para os ossos, outra para os dedos) que a rolagem
// leva ao instante certo. A origem é o abdômen, como a âncora do atlas, e a
// gravação está em metros: a mesma escala das imagens (METROS_POR_UNIDADE).
function criarEscolhido3d(modelo) {
  if (!modelo?.scene || !modelo.animations?.length) return null;
  const u = { cor: uniform(new THREE.Color()) };
  // A luz dele (LUZ_3D): o fundo aceso, as facetas pela luz de cima e a borda
  // (onde a superfície se vira de lado para a câmera) bem mais forte.
  const virada = normalView.dot(positionViewDirection).abs();
  const borda = float(1).sub(virada).pow(2);
  const faceta = normalView.dot(vec3(...LUZ_FACETAS.toArray())).max(0);
  const material = new THREE.MeshBasicNodeMaterial();
  material.depthNode = viewZToPerspectiveDepth(positionView.z.mul(PERTO_DOS_PREDIOS), cameraNear, cameraFar);
  material.colorNode = u.cor.mul(float(LUZ_3D.base).add(faceta.mul(LUZ_3D.faceta)).add(borda.mul(LUZ_3D.borda)));
  const gravacao = modelo.scene;
  gravacao.traverse((objeto) => {
    if (!objeto.isMesh) return;
    objeto.material = material;
    // A caixa de um corpo com esqueleto é a da pose de descanso: não serve.
    objeto.frustumCulled = false;
    objeto.renderOrder = 22;
  });
  // O grupo leva a escala e o giro na tela; dentro dele, o corpo dá a meia
  // volta em volta do abdômen (a origem da gravação).
  const corpo = new THREE.Group();
  corpo.add(gravacao);
  // A meia volta em volta do "para cima" dele (cabecaNaTela): deitado de costas,
  // de perfil, com a cabeça para o outro lado.
  corpo.rotation.y = Math.PI;
  const grupo = new THREE.Group();
  grupo.add(corpo);
  grupo.scale.setScalar(1 / METROS_POR_UNIDADE);
  const misturador = new THREE.AnimationMixer(gravacao);
  modelo.animations.forEach((clipe) => misturador.clipAction(clipe).play());
  const { segundos = 24 } = gravacao.userData.escolhido ?? {};
  return {
    grupo,
    u,
    // Leva a gravação ao instante t (em segundos, sem passar do último quadro).
    irPara(t) {
      misturador.setTime(Math.min(Math.max(t, 0), segundos - 0.001));
    },
    // Gira o corpo "angulo" radianos no plano da tela, em volta do abdômen.
    virar(angulo) {
      grupo.rotation.z = angulo;
    },
    segundos,
  };
}

// As silhuetas dos clarões: um plano preto com a máscara de cada clarão num
// canal de claroes.webp (tools/queda_clarao_montar.py). A colagem foi feita na
// tela, com as figuras já giradas: aqui o plano desfaz esse giro, porque o
// grupo "frente" gira de novo. De cada máscara, quadros.json diz o canal, onde
// o escolhido fica nela, quantos pixels ele tem por metro e esse giro.
function criarSilhuetas(bitmap, dados) {
  const { largura, altura, mascaras } = dados;
  const u = { canal: uniform(new THREE.Vector3(1, 0, 0)), forca: uniform(0) };
  // Fora da máscara a textura repete a última coluna e a última linha: o que
  // era cheio na borda continua cheio, e o que era vazio continua vazio.
  const naMascara = vec2(uv().x, float(1).sub(uv().y)).sub(0.5).mul(FOLGA).add(0.5);
  // Por cima de tudo, menos dele: sem profundidade, e sem a névoa, que no
  // clarão clarearia o preto.
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false, alphaTest: 0.02 });
  material.fog = false;
  // A silhueta não pinta cor na cena: só tira do alfa o quanto ela cobre. O
  // preto vem depois, no passo "silhuetas" do pós (pos/cadeia.js), que
  // multiplica a imagem por esse alfa. Assim os raios e o brilho ainda veem a
  // luz dele inteira, mesmo com uma mão na frente, e a luz vaza em volta do
  // preto e entre os dedos, como nas pranchas aprovadas (E1).
  material.blending = THREE.CustomBlending;
  material.blendEquation = THREE.AddEquation;
  material.blendSrc = THREE.ZeroFactor;
  material.blendDst = THREE.OneFactor;
  material.blendSrcAlpha = THREE.ZeroFactor;
  material.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  material.colorNode = vec3(0);
  material.opacityNode = texture(criarTextura(bitmap), naMascara).rgb.dot(u.canal).mul(u.forca);
  const malha = new THREE.Mesh(new THREE.PlaneGeometry(FOLGA, FOLGA), material);
  malha.renderOrder = 21;
  // O grupo fica onde ele está e desfaz o giro; o plano, dentro, põe o ponto
  // dele da máscara na origem do grupo.
  const grupo = new THREE.Group();
  grupo.add(malha);
  grupo.position.set(...LUGAR_ESCOLHIDO);

  let mostrada = null;
  return {
    grupo,
    u,
    // O nome da pose dele nesta máscara, ou null se a máscara não veio.
    pose: (nome) => mascaras[nome]?.pose ?? null,
    // Põe no plano a máscara "nome" (só refaz as contas quando ela muda).
    mostrar(nome) {
      if (nome === mostrada) return;
      mostrada = nome;
      const m = mascaras[nome];
      if (!m) {
        u.canal.value.set(0, 0, 0);
        return;
      }
      const porUnidade = m.px_por_metro * METROS_POR_UNIDADE; // pixels da máscara por unidade do grupo
      const w = largura / porUnidade;
      const h = altura / porUnidade;
      u.canal.value.set(m.canal === 0 ? 1 : 0, m.canal === 1 ? 1 : 0, m.canal === 2 ? 1 : 0);
      // Com "na_frente", a máscara cobre o escolhido (as mãos fechando sobre a
      // luz); sem, ele fica por cima do preto, como no clarão aprovado.
      malha.renderOrder = m.na_frente ? 23 : 21;
      malha.scale.set(w, h, 1);
      malha.position.set(-(m.ele[0] / largura - 0.5) * w, -(0.5 - m.ele[1] / altura) * h, 0);
      grupo.rotation.z = -THREE.MathUtils.degToRad(m.giro);
    },
  };
}

// A cortina do corredor para a cidade (transicoes/chao.js): no original, a
// viagem da cidade começa no começo da cortina (render-app: TL), então a
// cidade já anda enquanto a linha sobe. Aqui o progresso da seção começa no
// fim da cortina; durante ela, a viagem da cidade vem de antes do 0, no mesmo
// passo da seção: CORTINA telas, a 1/TELAS_DA_QUEDA por tela (a queda é a
// última seção: o percurso dela é a altura menos uma tela).
const SECAO_QUEDA = SECOES.find(({ nome }) => nome === 'queda');
const CORTINA = SECAO_QUEDA?.transicao ?? 0;
const TELAS_DA_QUEDA = parseFloat(SECAO_QUEDA?.altura ?? '1100') / 100 - 1;
const antesDaSecao = (entrada) => (entrada === undefined || entrada >= 1 ? 0 : ((1 - entrada) * CORTINA) / TELAS_DA_QUEDA);

export function criarQueda({ recursos = {} } = {}) {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color();
  const cidade = criarCidade(recursos.cidade, { tomNovo: TOM_AO_ABRIR === 'novo' });
  // A névoa por distância do original (de 4,5 a 34 da cena).
  cena.fog = new THREE.Fog(new THREE.Color(), cidade?.nevoa.perto ?? 4.5, cidade?.nevoa.longe ?? 34);
  if (cidade) cena.add(cidade.grupo);

  // O que cai junto com a câmera: a chuva, as silhuetas dos clarões e ele.
  const frente = new THREE.Group();
  frente.scale.setScalar(ESCALA_FIGURAS);
  cena.add(frente);

  // A chuva cai em volta do escolhido, numa caixa que cai com ele.
  const chuva = criarParticulas({
    quantidade: 3200,
    caixa: [28, 30, 30],
    velocidade: [0, -24, 0],
    largura: 0.018,
    comprimento: 0.7,
    opacidade: 0.32,
    semente: 1,
  });
  chuva.malha.frustumCulled = false;
  chuva.malha.renderOrder = 20;
  frente.add(chuva.malha);

  // Ele e as silhuetas presas a ele, num grupo que fica onde ele está: o
  // tamanho dele na tela (a opção "tamanho" do ?debug) cresce em volta dele, e
  // as silhuetas crescem junto, para o clarão continuar sendo a imagem aprovada.
  const figura = new THREE.Group();
  frente.add(figura);

  const dados = recursos['queda-quadros'];
  const silhuetas =
    recursos['queda-claroes'] && dados?.claroes ? criarSilhuetas(recursos['queda-claroes'], dados.claroes) : null;
  if (silhuetas) {
    silhuetas.grupo.position.set(0, 0, 0);
    figura.add(silhuetas.grupo);
  }
  // As silhuetas paradas das pranchas da Q1 (SILHUETAS_DO_TOM).
  const silhuetasDoTom = recursos['queda-tom'] && dados?.tom ? criarSilhuetas(recursos['queda-tom'], dados.tom) : null;
  if (silhuetasDoTom) {
    silhuetasDoTom.grupo.position.set(0, 0, 0);
    figura.add(silhuetasDoTom.grupo);
  }

  // O escolhido acende: é a única luz verde da cena.
  const corEscolhido = new THREE.Color(VERDE_CODIGO);
  const escolhido =
    recursos['queda-escolhido'] && dados?.escolhido ? criarEscolhido(recursos['queda-escolhido'], dados.escolhido) : null;
  if (escolhido) {
    escolhido.malha.position.set(0, 0, 0);
    figura.add(escolhido.malha);
  }
  const escolhido3d = criarEscolhido3d(recursos['queda-escolhido-3d']);
  if (escolhido3d) figura.add(escolhido3d.grupo);
  // O quadro dele fora dos clarões e no pico de cada um (sem a pose no atlas,
  // ele fica como está).
  const quadroDele = escolhido?.quadros[POSE_DELE] ?? 0;
  const quadrosNoClarao = CLAROES.map(({ mascara }) => escolhido?.quadros[silhuetas?.pose(mascara)] ?? quadroDele);

  const camera = criarCamera();
  const posicionar = criarTrilho({
    posicoes: [
      [0, 0, 0],
      [0, 0, 0],
    ],
    alvos: [
      [0, 0, -1],
      [0, 0, -1],
    ],
    fov: [
      [0, FOV_CIDADE],
      [1, FOV_CIDADE],
    ],
  });

  const corFundo = new THREE.Color();
  const corNevoa = new THREE.Color();
  const corPico = new THREE.Color();
  let tons = null;

  // A luz dele para a fila do pós (os raios, pos/cadeia.js): força e onde ele
  // está na tela, em uv (y para baixo).
  const luzNaTela = { forca: 0, x: 0.5, y: 0.5 };
  const ondeEle = new THREE.Vector3();
  const naTela = new THREE.Vector3();
  // O tom novo deste quadro, para a cidade (cidade.js, ajustarTom).
  // (A posição dele vai na vista da câmera: é onde a cidade faz a conta.)
  const ondeNaVista = new THREE.Vector3();
  const tomDaCidade = {
    resto: 1,
    janelas: 1,
    forca: 0,
    raio: TOM.raio,
    alcance: TOM.alcance,
    posicao: ondeNaVista,
    cor: corEscolhido,
    naTela: luzNaTela,
    aspecto: 16 / 9,
    pintada: 0,
    raioNaTela: TOM.raioNaTela,
  };

  // O que a fila do pós precisa para os dois tons (pos/cadeia.js,
  // ajustarClarao): a força deste quadro e as duas cores da paleta.
  const clarao = { forca: 0, sombra: new THREE.Color(), pico: new THREE.Color() };
  // Se há silhueta na tela neste quadro: o pós liga o recorte delas
  // (pos/cadeia.js, ajustarRecorte).
  const recorte = { ligado: false };
  // Opções de teste (painel ?debug): "preso" segura o clarão no pico, para a
  // captura sair igual em toda rodada.
  // "escolhido" troca a peça dele: '3d' (a gravação) ou 'atlas' (só o atlas,
  // como antes, com a pose da imagem no pico dos clarões). "tamanho" é quantas
  // vezes maior ele fica na tela (com as silhuetas): 1 era o tamanho da F1, e
  // ficava pequeno demais (Braga, 2026-12-06); a 3, o brilho e a fita do
  // passo de TV já não apagam os braços, as pernas e o sobretudo.
  // "luz": a luz dele na cidade e os raios (Q2), para comparar ligada e
  // desligada, também nos qps.
  // "tom": 'novo' (TOM, o padrão) ou 'antigo' (a cidade como era antes da E1),
  // para comparar e medir o custo. "ajusteTom" troca na hora os números do tom, para acertá-los
  // contra as pranchas sem recarregar: { resto, janelas, forca, raio, alcance,
  // pintada, raioNaTela, raios, ele }, ou null.
  const opcoes = { clarao: 'solto', escolhido: '3d', tamanho: '3', luz: 'ligada', tom: TOM_AO_ABRIR, ajusteTom: null };
  function ajustar(novas = {}) {
    if (novas.clarao === 'solto' || novas.clarao === 'preso') opcoes.clarao = novas.clarao;
    if (novas.luz === 'ligada' || novas.luz === 'desligada') opcoes.luz = novas.luz;
    if (novas.tom === 'antigo' || novas.tom === 'novo') opcoes.tom = novas.tom;
    if ('ajusteTom' in novas) opcoes.ajusteTom = novas.ajusteTom && typeof novas.ajusteTom === 'object' ? { ...novas.ajusteTom } : null;
    if (novas.escolhido === '3d' || novas.escolhido === 'atlas') opcoes.escolhido = novas.escolhido;
    if (Number(novas.tamanho) > 0) opcoes.tamanho = String(novas.tamanho);
  }
  // Para o painel ?debug: quantos golpes caíram no último segundo, o máximo
  // que esse número já alcançou e a força do clarão marcado agora (com 0 não
  // há silhueta na tela).
  const medidas = { golpes: 0, maximo: 0, forca: 0 };

  // O relógio dos clarões anda com o dt limitado: não salta quando a aba volta
  // de escondida nem anda para trás numa captura com instante fixo.
  const dtDe = criarRelogio();
  const linha = {
    agora: 0, // o relógio dos clarões, em segundos
    segundos: null, // o relógio de fora no quadro anterior
    progresso: null, // o progresso do quadro anterior
    fila: new Int8Array(CLAROES.length), // os clarões marcados que esperam a vez, na ordem
    naFila: 0,
    tocando: -1, // o clarão marcado que toca agora (-1 = nenhum)
    inicio: 0, // quando ele começou
    preso: false, // o clarão está preso no pico (?debug)
    ultimo: -Infinity, // quando começou o último relâmpago, marcado ou de fundo
    ciclo: -1, // o ciclo do relâmpago de fundo que já foi decidido
    fundo: false, // se o relâmpago de fundo desse ciclo toca
    golpes: new Float64Array(8).fill(-Infinity), // quando cai cada um dos últimos golpes
    proximo: 0,
  };
  // O resultado de cada quadro: a força do clarão marcado e a do relâmpago de
  // fundo (0 a 1), qual clarão marcado está na tela e se ele está na pose dele.
  const toque = { forca: 0, fundo: 0, clarao: 0, pose: false };

  // Anota os golpes de um relâmpago que começa em "inicio".
  function marcarGolpes(inicio, quantos = GOLPES.length) {
    for (let k = 0; k < quantos; k += 1) {
      linha.golpes[linha.proximo] = inicio + GOLPES[k][0];
      linha.proximo = (linha.proximo + 1) % linha.golpes.length;
    }
  }

  function esquecerClaroes() {
    linha.naFila = 0;
    linha.tocando = -1;
    linha.preso = false;
    linha.fundo = false;
  }

  // Esquece também a rolagem e os golpes de antes: é como abrir a cena de novo.
  function recomecar() {
    esquecerClaroes();
    linha.progresso = null;
    linha.ultimo = -Infinity;
    linha.ciclo = -1;
    linha.golpes.fill(-Infinity);
  }

  // O clarão marcado mais perto de onde a rolagem está.
  function maisPerto(progresso) {
    let perto = 0;
    for (let k = 1; k < CLAROES.length; k += 1) {
      if (Math.abs(CLAROES[k].ponto - progresso) < Math.abs(CLAROES[perto].ponto - progresso)) perto = k;
    }
    return perto;
  }

  // Um quadro dos clarões: dispara, põe na fila, dá a vez e calcula as forças
  // (em "toque"). "segundos" é o relógio de fora, que rege o relâmpago de fundo.
  function tocarClaroes(segundos, progresso, reduzir) {
    linha.agora += dtDe(segundos);
    const { agora } = linha;
    // A cena ficou sem ser desenhada, ou o relógio de fora voltou (uma captura
    // com instante fixo): o que tocava ou esperava a vez fica para trás, e
    // nada dispara pela rolagem de antes.
    const parou = linha.segundos !== null && (segundos < linha.segundos || segundos - linha.segundos > PAUSA);
    linha.segundos = segundos;
    if (parou) recomecar();
    const antes = linha.progresso;
    linha.progresso = progresso;
    toque.forca = 0;
    toque.fundo = 0;
    toque.pose = false;

    // Com reduzir movimento, nenhum clarão: nem os que esperavam a vez.
    if (reduzir) {
      esquecerClaroes();
      medidas.golpes = 0;
      return;
    }

    const prender = opcoes.clarao === 'preso';
    if (!prender) linha.preso = false;

    // O disparo: a rolagem cruzou o ponto, num sentido ou no outro. Se cruzou
    // mais de um, vale o último: o mais perto de onde ela está.
    if (antes !== null && !prender) {
      let cruzado = -1;
      for (let k = 0; k < CLAROES.length; k += 1) {
        const { ponto } = CLAROES[k];
        if (!((antes < ponto && progresso >= ponto) || (antes > ponto && progresso <= ponto))) continue;
        if (cruzado < 0 || Math.abs(ponto - progresso) < Math.abs(CLAROES[cruzado].ponto - progresso)) cruzado = k;
      }
      // Entra na fila, a não ser que já esteja nela.
      let jaEspera = false;
      for (let k = 0; k < linha.naFila; k += 1) jaEspera ||= linha.fila[k] === cruzado;
      if (cruzado >= 0 && !jaEspera) {
        linha.fila[linha.naFila] = cruzado;
        linha.naFila += 1;
      }
    }

    // A vez: um relâmpago só começa a ESPERA do começo do anterior.
    if (linha.tocando >= 0 && agora - linha.inicio >= DURACAO) linha.tocando = -1;
    const livre = linha.tocando < 0 && agora >= linha.ultimo + ESPERA;
    if (prender) {
      // Preso no pico: conta como um golpe só, quando acende.
      linha.naFila = 0;
      if (!linha.preso && livre) {
        linha.preso = true;
        linha.ultimo = agora;
        marcarGolpes(agora, 1);
      }
    } else if (livre && linha.naFila > 0) {
      linha.tocando = linha.fila[0];
      linha.naFila -= 1;
      for (let k = 0; k < linha.naFila; k += 1) linha.fila[k] = linha.fila[k + 1];
      linha.inicio = agora;
      linha.ultimo = agora;
      marcarGolpes(agora);
    }

    // O relâmpago de fundo deste ciclo, como sempre foi; a decisão de tocar é
    // tomada uma vez, quando ele começa: só se nenhum marcado toca nem espera
    // a vez, e se o limite deixa.
    const ciclo = Math.floor(segundos / CICLO_RELAMPAGO);
    const acaso = Math.abs((Math.sin(ciclo * 12.9898) * 43758.5453) % 1);
    const inicioFundo = ciclo * CICLO_RELAMPAGO + 1 + acaso * (CICLO_RELAMPAGO - 2.5);
    if (acaso >= 0.33 && segundos >= inicioFundo) {
      if (linha.ciclo !== ciclo) {
        linha.ciclo = ciclo;
        // Quando ele começou, no relógio dos clarões.
        const comecou = agora - (segundos - inicioFundo);
        linha.fundo =
          !linha.preso &&
          linha.tocando < 0 &&
          linha.naFila === 0 &&
          comecou >= linha.ultimo + ESPERA &&
          segundos - inicioFundo < DURACAO;
        if (linha.fundo) {
          linha.ultimo = comecou;
          marcarGolpes(comecou);
        }
      }
      if (linha.fundo) toque.fundo = doisGolpes(segundos - inicioFundo, SEGUNDO_GOLPE_DE_FUNDO);
    }

    // A força do marcado e a pose dele.
    if (linha.preso) {
      toque.forca = 1;
      toque.pose = true;
      toque.clarao = maisPerto(progresso);
    } else if (linha.tocando >= 0) {
      const d = agora - linha.inicio;
      toque.forca = suave(trecho(doisGolpes(d, 1), 0, PLATO));
      toque.pose = d >= POSE_ENTRA && d < POSE_SAI;
      toque.clarao = linha.tocando;
    }

    // O contador: os golpes que caíram no último segundo.
    let golpes = 0;
    for (let k = 0; k < linha.golpes.length; k += 1) {
      if (linha.golpes[k] <= agora && linha.golpes[k] > agora - 1) golpes += 1;
    }
    medidas.golpes = golpes;
    if (golpes > medidas.maximo) medidas.maximo = golpes;
  }

  // No primeiro quadro as silhuetas são desenhadas, invisíveis: a textura e o
  // shader delas ficam prontos antes do primeiro clarão.
  let aquecido = false;

  function atualizar(segundos, progresso, estado, transicao = {}) {
    const reduzir = estado.reduzirMovimento;
    const viagem = progresso - antesDaSecao(transicao.entrada);
    const {
      noite = 0,
      giro = 0,
      giroCamera = giro,
      caminho = progresso,
    } = cidade ? cidade.atualizar(viagem, segundos, camera, reduzir, FUNDO_FIGURAS) : {};

    // As figuras acompanham a câmera; o giro delas vem da cidade (o da câmera
    // menos o que a rua torce onde elas estão).
    frente.position.copy(camera.position);
    frente.quaternion.copy(camera.quaternion);
    frente.rotateZ(giro);
    const lx = LUGAR_ESCOLHIDO[0];
    const lz = LUGAR_ESCOLHIDO[2];

    tocarClaroes(segundos, progresso, reduzir);
    clarao.forca = toque.forca;
    medidas.forca = toque.forca;

    // O escolhido cai reto de fora da borda, freando devagar até parar. A luz
    // dele acende enquanto ele entra e estoura no fim de LUZ_ACENDE. No pico de
    // um clarão, a pose da imagem.
    // (alturaDele: a descida e, no fim, o meio da tela.)
    const ly = LUGAR_ESCOLHIDO[1] + alturaDele(progresso);
    const acendeu = 1 - (1 - trecho(progresso, LUZ_ACENDE[0], LUZ_ACENDE[1])) ** 2;
    const estouro = Math.sin(Math.PI * trecho(progresso, LUZ_ACENDE[1] - 0.03, LUZ_ACENDE[1] + 0.07));
    figura.position.set(lx, ly, lz);
    figura.scale.setScalar(Number(opcoes.tamanho) || 1);

    // A luz dele: onde ele está no mundo (o grupo da frente segue a câmera) e
    // na tela; acende enquanto ele entra e some no clarão branco.
    frente.updateMatrixWorld();
    figura.getWorldPosition(ondeEle);
    const acesa = opcoes.luz === 'ligada' ? acendeu * (1 - toque.forca) : 0;
    // Com o tom novo, a luz pontual apaga e a cidade recebe o escuro e a luz
    // difusa dele (TOM).
    const tomNovo = opcoes.tom === 'novo';
    if (tomNovo) {
      const ajuste = opcoes.ajusteTom;
      // O relâmpago acende a cidade de volta: no clarão marcado, inteira (o
      // fundo tem de estourar, como na imagem aprovada da F2c); no de fundo, um
      // pouco.
      const relampago = Math.max(toque.forca, TOM.relampagoDeFundo * toque.fundo);
      const resto = ajuste?.resto ?? Math.exp(curva(RESTO_NO_LOG, progresso));
      tomDaCidade.resto = resto + (1 - resto) * relampago;
      // As janelas apagam junto com o ambiente, até TOM.janelas.
      tomDaCidade.janelas = ajuste?.janelas ?? TOM.janelas + (1 - TOM.janelas) * tomDaCidade.resto;
      tomDaCidade.forca = (ajuste?.forca ?? curva(TOM.luz, progresso)) * acesa;
      tomDaCidade.raio = ajuste?.raio ?? TOM.raio;
      tomDaCidade.alcance = ajuste?.alcance ?? TOM.alcance;
      tomDaCidade.pintada = (ajuste?.pintada ?? curva(TOM.pintada, progresso)) * acesa;
      tomDaCidade.raioNaTela = ajuste?.raioNaTela ?? TOM.raioNaTela;
      tomDaCidade.aspecto = camera.aspect;
      ondeNaVista.copy(ondeEle).applyMatrix4(camera.matrixWorldInverse);
    }
    naTela.copy(ondeEle).project(camera);
    const naFrente = naTela.z < 1;
    luzNaTela.x = (naTela.x + 1) / 2;
    luzNaTela.y = (1 - naTela.y) / 2;
    const raiosDele = tomNovo ? (opcoes.ajusteTom?.raios ?? curva(TOM.raios, progresso)) : curva(RAIOS_DELE, progresso);
    luzNaTela.forca = naFrente ? acesa * raiosDele : 0;
    if (cidade) {
      cidade.acenderLuzDele(ondeEle, corEscolhido, tomNovo ? 0 : LUZ_DELE.intensidade * acesa, LUZ_DELE.alcance);
      cidade.ajustarTom(tomNovo ? tomDaCidade : null);
    }
    // Com o 3D, o atlas não aparece: rolado e maior, ele não casaria com a pose
    // de lado do atlas no pico do clarão (o clarão é refeito quando as mãos
    // chegarem, na Q5 de "A última luz").
    const em3d = escolhido3d && opcoes.escolhido === '3d';
    if (escolhido3d) {
      escolhido3d.grupo.visible = em3d;
      escolhido3d.irPara(reduzir ? 0 : escolhido3d.segundos * trecho(progresso, GRAVACAO[0], GRAVACAO[1]));
      // O tombo e o giro dele (cabecaNaTela). O grupo da frente já gira "giro"
      // com a rua: o dele desconta isso, para a cabeça apontar onde a tela pede.
      escolhido3d.virar(THREE.MathUtils.degToRad(cabecaNaTela(caminho) - CABECA_NA_MEIA_VOLTA) - giro);
      const brilhoDele = tomNovo ? (opcoes.ajusteTom?.ele ?? curva(TOM.ele, progresso)) : 1;
      escolhido3d.u.cor.value.copy(corEscolhido).multiplyScalar(LUZ_3D.forca * (1 + 1.5 * estouro) * brilhoDele);
    }
    if (escolhido) {
      escolhido.malha.visible = !em3d;
      escolhido.u.quadro.value = toque.pose ? quadrosNoClarao[toque.clarao] : quadroDele;
      escolhido.u.cor.value.copy(corEscolhido).multiplyScalar(FORCA_ESCOLHIDO * (1 + 1.5 * estouro));
    }

    // As silhuetas: presas a ele e só no clarão.
    if (silhuetas) {
      silhuetas.grupo.visible = toque.forca > 0 || !aquecido;
      if (toque.forca > 0) silhuetas.mostrar(CLAROES[toque.clarao].mascara);
      silhuetas.u.forca.value = suave(trecho(toque.forca, 0, SILHUETAS_INTEIRAS));
    }
    // As silhuetas paradas do tom novo: a da prancha mais perto, fora do clarão.
    let forcaDoTom = 0;
    if (silhuetasDoTom) {
      let perto = -1;
      let forca = 0;
      if (tomNovo && toque.forca <= 0) {
        for (let k = 0; k < SILHUETAS_DO_TOM.length; k += 1) {
          const d = Math.abs(progresso - SILHUETAS_DO_TOM[k].ponto);
          const f = d <= JANELA_DO_TOM.plena ? 1 : Math.max(0, 1 - (d - JANELA_DO_TOM.plena) / (JANELA_DO_TOM.some - JANELA_DO_TOM.plena));
          if (f > forca) {
            forca = f;
            perto = k;
          }
        }
      }
      silhuetasDoTom.grupo.visible = forca > 0 || !aquecido;
      if (perto >= 0) silhuetasDoTom.mostrar(SILHUETAS_DO_TOM[perto].mascara);
      silhuetasDoTom.u.forca.value = forca;
      forcaDoTom = forca;
    }
    aquecido = true;
    // Com alguma silhueta à vista, o pós faz o recorte dela.
    recorte.ligado = Boolean(silhuetas && toque.forca > 0) || forcaDoTom > 0;

    chuva.centro.set(lx, LUGAR_ESCOLHIDO[1], lz + 11);
    // A chuva gira com a câmera inteira, não com a rua onde ele está: o grupo
    // da frente gira "giro" (o da câmera menos a torção da rua), e a chuva
    // soma de volta a torção. Com os 90° da câmera, ela termina caindo da
    // esquerda para a direita (Braga, 2026-12-08; giroDaCamera).
    chuva.malha.rotation.z = giroCamera - giro;
    chuva.atualizar(segundos, reduzir);

    // O céu e a névoa do original, indo para a noite, e a luz dos relâmpagos:
    // fraca no de fundo; no clarão marcado, o fundo estoura.
    const luz = Math.max(toque.fundo, toque.forca);
    const estoura = Math.max(FUNDO_NO_RELAMPAGO * toque.fundo, FUNDO_NO_CLARAO * toque.forca);
    if (tons) {
      corFundo.copy(tons.ceuDia).lerp(tons.ceuNoite, noite);
      corNevoa.copy(tons.nevoaDia).lerp(tons.nevoaNoite, noite);
    }
    cena.background.copy(corFundo).lerp(corPico, estoura);
    cena.fog.color.copy(corNevoa).lerp(corPico, estoura);
    // Com o tom novo, a chuva escurece junto com a cidade, sem sumir.
    const restoDaChuva = tomNovo ? TOM.chuva + (1 - TOM.chuva) * tomDaCidade.resto ** 0.25 : 1;
    chuva.forca.value = 0.32 * (1 + 1.5 * luz) * restoDaChuva;
  }

  function pintar(paleta) {
    const { cores } = paleta;
    corPico.set(cores.pico);
    if (cidade) tons = cidade.pintar(paleta);
    chuva.cor.set(cores.recorte);
    clarao.sombra.set(cores.sombra);
    clarao.pico.set(cores.pico);
  }

  return { cena, camera, posicionar, atualizar, pintar, ajustar, opcoes, medidas, clarao, luz: luzNaTela, recorte };
}
