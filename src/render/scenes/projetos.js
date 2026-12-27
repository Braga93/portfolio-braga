// O carrossel dos projetos, copiado do site original (Dominik Fojcik, lido no
// código com a permissão do autor; material/medicao/b6-original-dados.md,
// "Carrossel e abertura do corredor"). As cores são as nossas.
//
// Os painéis ficam numa espiral em volta de um eixo vertical:
// - o painel i fica a CARROSSEL.raio do eixo, no ângulo i·π/12, virado para
//   fora, e CARROSSEL.subida·i abaixo do primeiro;
// - a espiral gira e sobe com a rolagem: girada de −giro·π/12 e erguida de
//   giro·subida, o painel "giro" fica de frente, na altura da câmera, a 1 dela.
//   O próximo fica embaixo, à direita, e o anterior em cima, à esquerda (o
//   ~20° na tela vem daí);
// - a câmera fica parada em z = 4 (5 no celular), com 110° de campo de visão;
//   a lente (pos/lente.js) aumenta o centro e curva as bordas;
// - o painel 0 é o hero e o último é o corredor; os projetos ficam entre eles
//   (src/data/projetos.js). Os projetos encolhem com a janela estreita
//   (ESCALA); o hero e o corredor não.
//
// O hero e o corredor são janelas. Para abrir, o painel anda para a frente,
// no próprio eixo, até ficar na distância em que cobre a tela (PORTAL); o do
// hero ainda passa dela um pouco (o empurrão), e fica 1% maior.
// - O corredor (nosso, como antes; pedido do Braga): o painel mostra a imagem
//   inteira da cena do corredor, presa a ele; aberto, fica idêntica à cena.
// - O hero: a imagem dele (desenhada na tela inteira) fica num plano RETRATO.atras
//   atrás do painel, que encolhe só RETRATO.segue do quanto o painel encolhe
//   na tela; o painel mostra esse plano, e preto em volta.
//
// Cada projeto mostra a capa dele, esticada no painel (como no original): a foto
// em que o carrossel da sala parou (estado.capas, da página). A primeira vem pelo
// preloader (render/recursos.js); as outras, depois do site aberto. A sala, com o
// carrossel, é render/projetos/sala.js.

import * as THREE from 'three/webgpu';
import {
  texture,
  uv,
  vec2,
  vec3,
  vec4,
  uniform,
  step,
  float,
  mix,
  clamp,
  screenUV,
  billboarding,
  positionWorld,
  cameraPosition,
} from 'three/tsl';
import { suave } from './trilho.js';
import { Mola } from '../animacao/amortecer.js';
import { MARGEM, TELA, buscarNaTela } from '../pos/lente.js';
import { APARELHO } from '../aparelho.js';
import { criarSala, PROPORCAO_FOTO } from '../projetos/sala.js';
import { pedirFotos } from '../projetos/fotos.js';
import { PROJETOS } from '../../data/projetos.js';
import { ABERTURA_CORREDOR, SAIDA_HERO } from '../../data/secoes.js';

// Um painel para cada projeto de src/data/projetos.js (a mesma lista da página).
export const QUANTIDADE_PROJETOS = PROJETOS.length;
const ULTIMO = QUANTIDADE_PROJETOS + 1; // o painel do corredor

const CARROSSEL = { raio: 3, passo: Math.PI / 12, subida: 1.7, subidaCelular: 2 };
const CAMERA = { fov: 110, z: 4, zCelular: 5, perto: 0.1, longe: 1000 };
// Os projetos: escala = proporção · porAspecto, entre minimo e maximo (no
// celular, 1).
const ESCALA = { porAspecto: 0.4497, minimo: 0.8019, maximo: 1 };
const PAINEL = { altura: 1.5, largura: 1.5 * (65 / 42) };
// A abertura dos painéis:
// - sobra: o hero e o corredor abertos ficam 1% maiores que a tela;
// - empurra: o quanto o painel do hero (e o do projeto, na sala) passa da
//   distância que cobre a tela, em fração dela: "rolar" vezes a abertura, mais
//   "dentro" entre 60% e 100% da abertura;
// - visivel: o hero aparece até "visivel" painéis de giro, e o corredor desde
//   "visivel" painéis antes do fim.
const PORTAL = { sobra: 1.01, folgaSala: 1.01, empurra: { rolar: 0.12, dentro: 0.08, de: 0.6 }, visivel: 1.7 };
// O retrato do hero: o plano fica "atras" do painel; na tela, encolhe "segue"
// do quanto o painel encolhe.
const RETRATO = { atras: 0.8, segue: 0.2 };

// Fundo: do branco no alto ao cinza embaixo (#ffffff → #d2d2d2 no original;
// aqui, da nossa cor de fundo a FUNDO_BAIXO dela).
const FUNDO_BAIXO = 0xd2 / 0xff;

// Portal do projeto (B5): o clique no painel do centro abre a sala em ~0,5 s;
// enquanto abre, a imagem encolhe para o retângulo dela na sala e em volta
// aparece a sala, com as outras fotos ao lado (render/projetos/sala.js) e, embaixo,
// nome, resumo, função e miniaturas (HTML, scripts/sala.js). Rolar passa as fotos.
const DURACAO_PORTAL = 0.5; // segundos
const DURACAO_PORTAL_REDUZIDO = 0.15;
const FUNDO_SALA = '#0b0e0d';
const SALA_LARGURA = { deitada: 0.36, em_pe: 0.8 }; // da imagem na sala, em fração da largura da tela
const SALA_CENTRO = 0.4; // altura do centro da imagem, do topo, em fração da tela
// Ampliada (estado.salaMaior): no meio da tela, até onde a largura ou a altura deixarem.
// "imagem": o que sobra da faixa e das falhas da fita na tela, para se ler o que está escrito nela.
const SALA_MAIOR = { largura: 0.92, altura: 0.82, centro: 0.505, imagem: { faixa: 0, falhas: 0.35 }, mola: { frequencia: 1.5, amortecimento: 1 }, mouse: 0.25 };

// O texto de terminal atrás dos painéis, como no original: duas colunas de
// monoespaçada branca num painel sempre de frente para a câmera, no eixo da
// espiral, que sobe com ela; o texto ainda corre para cima devagar e sai
// borrado (o mipmap). Some em 0,3 s quando o hero ou o corredor começam a
// abrir. Texto nosso, aprovado pelo Braga.
const TERMINAL = {
  largura: 15,
  repete: 4, // a textura se repete 4 vezes na altura do painel
  anda: 0.03, // da altura da textura por segundo
  borrao: 0.17,
  borraoCelular: 0.08,
  sumir: 0.3, // segundos
  fonte: 20,
  coluna: 840,
  linha: 32,
  margem: 20,
};
const TERMINAL_ESQUERDA = [
  'braga@construto:~$ tail -f /var/log/construto/render.log',
  '[00:00:01] adaptador: gpu dedicada, backend webgpu, limites ok',
  '[00:00:01] retrato: 147 quadros, 83 blocos de altura',
  '[00:00:02] hero: grade com aura, nivel 4',
  '[00:00:02] projetos: 04 paineis no carrossel',
  '[00:00:03] corredor: 2 pistas, bracos ligados',
  '[00:00:04] queda: 3 camadas de predios, chuva ligada',
  '[00:00:05] pilulas: vermelha ok, azul ok',
  '[00:00:07] quadro 16.6 ms   chamadas 42   triangulos 1.2M',
  '[00:00:09] scroll parado ha 7.0 s',
  'braga@construto:~$ npm run build',
  '[build] 6 pagina(s) geradas',
  '[build] pronto.',
];
const TERMINAL_DIREITA = [
  'braga@construto:~$ ./operador --conectar',
  'conectando ... sinal estavel',
  '[sistema] programa de treinamento carregado',
  '[sistema] agentes ativos: 3',
  '[sistema] anomalia detectada no setor 01',
  'braga@construto:~$ echo "siga o coelho branco"',
  'siga o coelho branco',
  'braga@construto:~$ cat colher.txt',
  'cat: colher.txt: arquivo nao encontrado',
  '[sistema] nao existe colher',
  'braga@construto:~$ ./despertar --pilula vermelha',
  'aguardando escolha_',
];

const trecho = (t, inicio, fim) => Math.min(Math.max((t - inicio) / (fim - inicio), 0), 1);
const misturar = (a, b, t) => a + (b - a) * t;

// O texto num canvas: branco sobre transparente, uma coluna ao lado da outra.
function texturaDoTerminal(colunas) {
  const { fonte, coluna, linha, margem } = TERMINAL;
  const linhas = Math.max(...colunas.map((c) => c.length));
  const tela = new OffscreenCanvas(colunas.length * coluna, linhas * linha);
  const g = tela.getContext('2d');
  // (No iPhone, a "monospace" é a Courier, fina demais: as linhas quase sumiam. A Menlo tem o traço da que se vê no Windows.)
  g.font = `${fonte}px ${APARELHO.leve ? 'Menlo, ' : ''}monospace`;
  g.fillStyle = '#ffffff';
  g.textBaseline = 'middle';
  colunas.forEach((c, i) => c.forEach((texto, k) => g.fillText(texto, i * coluna + margem, (k + 0.5) * linha)));
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.wrapT = THREE.RepeatWrapping;
  return { textura, proporcao: tela.width / tela.height };
}

// A distância da câmera em que o painel cobre a tela (o lado que cobre por
// último). folgaAltura > 1 aproxima um pouco mais, pela altura.
function distanciaQueCobre(camera, folgaAltura = 1) {
  const tg = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  return Math.min(PAINEL.altura / (2 * tg * folgaAltura), PAINEL.largura / (2 * tg * Math.max(camera.aspect, 1e-4)));
}

// A escala do plano do retrato (no próprio plano, além da do painel), para
// ele encolher na tela só RETRATO.segue do quanto o painel encolhe. painel: a
// escala do painel; distancia: dele à câmera; cobre: a distância que cobre.
function escalaDoRetrato(painel, distancia, cobre) {
  const naTela = (painel * cobre) / (distancia * PORTAL.sobra);
  return (misturar(1, naTela, RETRATO.segue) / naTela) * (1 + (RETRATO.atras * painel) / distancia);
}

// O empurrão, com a abertura de 0 a 1.
function empurrao(abertura) {
  const { rolar, dentro, de } = PORTAL.empurra;
  return Math.min(Math.max(abertura, 0), 1) * rolar + THREE.MathUtils.smoothstep(abertura, de, 1) * dentro;
}

export function criarProjetos({ anterior, seguinte, recursos = {} } = {}) {
  const cena = new THREE.Scene();
  // O fundo em degradê na altura da tela visível (sem a margem da lente).
  const fundoAlto = uniform(new THREE.Color('#ffffff'));
  const fundoBaixo = uniform(new THREE.Color('#d2d2d2'));
  const margemY = uniform(1);
  cena.backgroundNode = mix(fundoAlto, fundoBaixo, screenUV.y.sub(0.5).mul(margemY).add(0.5));

  const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, CAMERA.perto, CAMERA.longe);
  let celular = false;
  // A câmera fica parada; quem se move é a espiral.
  function posicionar(cam) {
    celular = TELA.celular;
    cam.position.set(0, 0, celular ? CAMERA.zCelular : CAMERA.z);
    cam.rotation.set(0, 0, 0);
    if (cam.fov !== CAMERA.fov) {
      cam.fov = CAMERA.fov;
      cam.updateProjectionMatrix();
    }
  }

  // A espiral: um grupo que gira e sobe; dentro, um lugar por painel.
  const espiral = new THREE.Group();
  cena.add(espiral);
  const lugares = Array.from({ length: ULTIMO + 1 }, (_, i) => {
    const lugar = new THREE.Group();
    const angulo = i * CARROSSEL.passo;
    lugar.position.set(CARROSSEL.raio * Math.sin(angulo), 0, CARROSSEL.raio * Math.cos(angulo));
    lugar.rotation.set(0, angulo, 0);
    espiral.add(lugar);
    return lugar;
  });
  const geometria = new THREE.PlaneGeometry(PAINEL.largura, PAINEL.altura);
  const criarTela = (indice, colorNode) => {
    const material = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
    material.colorNode = colorNode;
    const tela = new THREE.Mesh(geometria, material);
    lugares[indice].add(tela);
    return tela;
  };

  // Os projetos.
  const alvoSala = uniform(new THREE.Vector4(0.5, 0.5, 0.2, 0.2));
  const fundoSala = uniform(new THREE.Color(FUNDO_SALA));
  const paineis = PROJETOS.map(({ slug, fotos }, k) => {
    const sala = criarSala({ capa: recursos[`projeto-${slug}`], lista: fotos, alvo: alvoSala, fundo: fundoSala });
    return { tela: criarTela(k + 1, sala.cor), sala };
  });
  // O hero: o raio da câmera até o ponto do painel continua até o plano do
  // retrato; o ponto do plano diz onde ler a imagem do hero (escalaRetrato:
  // do plano para a imagem, medida com o painel aberto). Fora dela, preto.
  const inversaRetrato = uniform(new THREE.Matrix4());
  const escalaRetrato = uniform(new THREE.Vector2(1, 1));
  let janelaHero = null;
  if (anterior) {
    const origem = inversaRetrato.mul(vec4(cameraPosition, 1)).xyz;
    const direcao = inversaRetrato.mul(vec4(positionWorld.sub(cameraPosition), 0)).xyz;
    const acerto = origem.add(direcao.mul(origem.z.negate().div(direcao.z)));
    const ponto = vec2(float(0.5).add(acerto.x.mul(escalaRetrato.x)), float(0.5).sub(acerto.y.mul(escalaRetrato.y)));
    const dentro = step(0, ponto.x).mul(step(ponto.x, 1)).mul(step(0, ponto.y)).mul(step(ponto.y, 1));
    janelaHero = criarTela(0, texture(anterior, clamp(ponto, 0, 1)).rgb.mul(dentro));
  }
  // O corredor: a imagem inteira da cena, presa ao painel (escalaCorredor: do
  // uv do painel para a imagem, medida com o painel aberto).
  const escalaCorredor = uniform(new THREE.Vector2(1, 1));
  const janelaCorredor = seguinte
    ? criarTela(
        ULTIMO,
        texture(
          seguinte,
          clamp(vec2(float(0.5).add(uv().x.sub(0.5).mul(escalaCorredor.x)), float(0.5).sub(uv().y.sub(0.5).mul(escalaCorredor.y))), 0, 1),
        ).rgb,
      )
    : null;

  // O terminal, sempre de frente para a câmera.
  const { textura: texturaTerminal, proporcao } = texturaDoTerminal([TERMINAL_ESQUERDA, TERMINAL_DIREITA]);
  const terminalDesvio = uniform(0);
  const terminalBorrao = uniform(TERMINAL.borrao);
  const terminalOpacidade = uniform(1);
  const materialTerminal = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const letras = texture(texturaTerminal, vec2(uv().x, uv().y.mul(TERMINAL.repete).add(terminalDesvio))).blur(terminalBorrao);
  materialTerminal.colorNode = vec3(1);
  materialTerminal.opacityNode = letras.a.mul(terminalOpacidade);
  materialTerminal.vertexNode = billboarding({ horizontal: true, vertical: true });
  const terminal = new THREE.Mesh(
    new THREE.PlaneGeometry(TERMINAL.largura, (TERMINAL.largura * TERMINAL.repete) / proporcao),
    materialTerminal,
  );
  cena.add(terminal);
  const sumico = { de: 1, para: 1, inicio: null };

  // Estado entre quadros.
  let abertura = 0; // da sala, de 0 a 1
  const ampliacao = new Mola(SALA_MAIOR.mola); // da foto do meio, de 0 a 1
  const imagem = { pede: false, faixa: 1, falhas: 1 }; // a calma que ela pede à TV (gerenciador.js): só com a foto ampliada
  let aberturaHero = 1; // a mostrada (amortecida ao fechar)
  let aberturaCorredor = 0; // a mostrada (amortecida)
  let voltou = true; // a cena não estava na tela no quadro de antes: as aberturas nascem no lugar
  let projetoDaSala = -1;
  let segundosAntes = null;
  let mostraHero = false;
  let mostraCorredor = false;
  // Para a lente (gerenciador.js): o quanto o hero e o corredor estão abertos.
  const lente = { retrato: 1, aberto: 1 };
  // Para o clique: o giro do último quadro.
  const pose = { giro: 0, transicao: false };

  const ponto = new THREE.Vector3();
  const direcao = new THREE.Vector3();
  // Abre o painel de um lugar: anda no próprio eixo até a distância que cobre
  // a tela (com o empurrão) e cresce. projeto: a abertura da sala (a escala
  // compensa a do lugar, para o painel cobrir a tela como o hero).
  function abrir(tela, lugar, aberto, { empurra = 0, projeto = false } = {}) {
    lugar.updateWorldMatrix(true, false);
    ponto.setFromMatrixPosition(lugar.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    direcao.set(0, 0, 1).transformDirection(lugar.matrixWorld).transformDirection(camera.matrixWorldInverse);
    const distancia = -ponto.z;
    const passo = direcao.z * lugar.scale.z;
    let cobre = 0;
    let passa = 0;
    if (passo > 1e-4) {
      const alvo = distanciaQueCobre(camera, projeto ? PORTAL.folgaSala : 1);
      cobre = (distancia - alvo) / passo;
      passa = (alvo * empurra) / passo;
    }
    const perto = cobre < 0;
    tela.position.z = perto ? cobre : aberto * cobre + passa;
    if (projeto) {
      const quanto = cobre > 0 ? Math.min(Math.max(tela.position.z / cobre, 0), 1) : aberto;
      tela.scale.setScalar((perto ? aberto : 1) * misturar(1, 1 / lugar.scale.x, quanto));
    } else {
      tela.scale.setScalar(perto ? aberto : 1 + aberto * (PORTAL.sobra - 1));
    }
  }

  // Onde um ponto da tela (x e y de −1 a 1, y para baixo, como o mouse) cai
  // no painel "tela": devolve o uv dele (y para cima) ou null.
  const raio = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pontoNoPainel(tela, x, y) {
    const [bx, by] = buscarNaTela(x, y);
    ndc.set(bx, -by);
    raio.setFromCamera(ndc, camera);
    const [acerto] = raio.intersectObject(tela, false);
    return acerto?.uv ?? null;
  }

  // Onde o cursor cai na imagem do hero, com ele como painel (como no
  // original, o mouse desmancha o retrato também aí): o raio da câmera pelo
  // cursor acerta o painel e continua até o plano do retrato, como no shader
  // da janela; o ponto do plano vira o ponto da imagem (bx e by de −1 a 1, y
  // para baixo, a imagem com a margem). null fora do painel ou da imagem.
  const raioRetrato = new THREE.Ray();
  const naImagemHero = { bx: 0, by: 0 };
  function apontarHero(ponteiro) {
    if (!janelaHero || !mostraHero || !ponteiro?.dentro) return null;
    const [bx, by] = buscarNaTela(ponteiro.x, -ponteiro.y);
    ndc.set(bx, -by);
    camera.updateMatrixWorld();
    raio.setFromCamera(ndc, camera);
    janelaHero.updateMatrixWorld();
    if (raio.intersectObject(janelaHero, false).length === 0) return null;
    raioRetrato.copy(raio.ray).applyMatrix4(inversaRetrato.value);
    if (Math.abs(raioRetrato.direction.z) < 1e-6) return null;
    const t = -raioRetrato.origin.z / raioRetrato.direction.z;
    const u = 0.5 + (raioRetrato.origin.x + raioRetrato.direction.x * t) * escalaRetrato.value.x;
    const v = 0.5 - (raioRetrato.origin.y + raioRetrato.direction.y * t) * escalaRetrato.value.y;
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    naImagemHero.bx = u * 2 - 1;
    naImagemHero.by = v * 2 - 1;
    return naImagemHero;
  }

  // O plano do retrato do hero, preso ao painel (RETRATO), e a medida que leva
  // o plano à imagem: a do painel aberto, para o hero aberto ficar idêntico à
  // própria cena.
  const matriz = new THREE.Matrix4();
  const passo = new THREE.Matrix4();
  function prenderRetrato() {
    janelaHero.updateMatrixWorld();
    const cobre = distanciaQueCobre(camera);
    ponto.setFromMatrixPosition(janelaHero.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    const distancia = Math.max(-ponto.z, Number.EPSILON);
    const escalaPainel = janelaHero.matrixWorld.getMaxScaleOnAxis();
    const escala = escalaDoRetrato(escalaPainel, distancia, cobre);
    matriz
      .copy(janelaHero.matrixWorld)
      .multiply(passo.makeTranslation(0, 0, -RETRATO.atras))
      .multiply(passo.makeScale(escala, escala, 1));
    inversaRetrato.value.copy(matriz).invert();
    // Aberto: o painel a (1 − empurrão) da distância que cobre, de frente.
    const distanciaAberto = cobre * (1 - empurrao(1));
    const escalaAberto = PORTAL.sobra * escalaDoRetrato(PORTAL.sobra, distanciaAberto, cobre);
    const fundo = distanciaAberto + RETRATO.atras * PORTAL.sobra;
    const tg = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    escalaRetrato.value.set((0.5 * escalaAberto) / (fundo * tg * camera.aspect), (0.5 * escalaAberto) / (fundo * tg * MARGEM.y));
  }

  function atualizar(segundos, progresso, estado, transicao = {}) {
    const dt = segundosAntes === null ? 0 : Math.min(Math.max(segundos - segundosAntes, 0), 0.1);
    segundosAntes = segundos;
    camera.updateMatrixWorld();
    margemY.value = MARGEM.y;

    // O giro, em painéis: 0 com o hero de frente, ULTIMO com o corredor.
    let giro = 1 + progresso * (QUANTIDADE_PROJETOS - 1);
    if (transicao.entrada !== undefined) giro = transicao.entrada;
    if (transicao.saida !== undefined) {
      // Do último projeto ao corredor (ABERTURA_CORREDOR): o giro segue no
      // passo dos projetos e depois freia enquanto o corredor se abre.
      const { linear, abrir: abre, giro: resto, desacelera } = ABERTURA_CORREDOR;
      const telas = transicao.saida * (linear + abre);
      const freio = 1 - (1 - trecho(telas, linear, linear + abre)) ** desacelera;
      giro = QUANTIDADE_PROJETOS + Math.min(telas, linear) + resto * freio;
    }
    pose.giro = giro;
    pose.transicao = transicao.entrada !== undefined || transicao.saida !== undefined;

    // A espiral.
    const subida = celular ? CARROSSEL.subidaCelular : CARROSSEL.subida;
    espiral.rotation.y = -giro * CARROSSEL.passo;
    espiral.position.y = giro * subida;
    const escala = celular
      ? 1
      : Math.min(Math.max(ESCALA.porAspecto * camera.aspect, ESCALA.minimo), ESCALA.maximo);
    lugares.forEach((lugar, i) => {
      lugar.position.y = -i * subida;
      lugar.scale.setScalar(i === 0 || i === ULTIMO ? 1 : escala);
    });

    // O quanto o hero e o corredor estão abertos: pelo giro; o mostrado é
    // amortecido (o do hero, só ao fechar).
    const { fechar } = SAIDA_HERO;
    const heroAberto = 1 - trecho(giro, 0, fechar);
    const corredorAberto = trecho(giro, ULTIMO - ABERTURA_CORREDOR.giro, ULTIMO);
    const amortece = (taxa) => (estado.reduzirMovimento ? 1 : 1 - Math.exp(-taxa * dt));
    aberturaHero = heroAberto >= aberturaHero ? heroAberto : misturar(aberturaHero, heroAberto, amortece(SAIDA_HERO.amortecer));
    aberturaCorredor = misturar(aberturaCorredor, corredorAberto, amortece(ABERTURA_CORREDOR.amortecer));
    // Quem volta à cena a encontra como a rolagem pede: com o valor de antes, o corredor aberto virava uma faixa no meio do
    // branco e crescia de novo. (Vindo do hero, ele estava aberto na tela, e fecha amortecido, como sempre.) E no fim da
    // passagem o painel já cobre a tela, por mais depressa que se role.
    const voltouAgora = voltou;
    if (voltou) {
      if (transicao.entrada === undefined) aberturaHero = heroAberto;
      aberturaCorredor = corredorAberto;
      voltou = false;
    }
    if (transicao.saida !== undefined) aberturaCorredor = Math.max(aberturaCorredor, corredorAberto * trecho(transicao.saida, 0.3, 0.92));
    lente.retrato = heroAberto;
    lente.aberto = Math.min(1, heroAberto + corredorAberto);

    lugares.forEach((lugar) => lugar.updateWorldMatrix(true, false));
    if (janelaHero) {
      mostraHero = Math.max(aberturaHero, 1 - trecho(giro, 0, PORTAL.visivel)) > Number.EPSILON;
      janelaHero.visible = mostraHero;
      abrir(janelaHero, lugares[0], aberturaHero, { empurra: empurrao(aberturaHero) });
      prenderRetrato();
    }
    if (janelaCorredor) {
      const visivel = trecho(giro, ULTIMO - PORTAL.visivel, ULTIMO);
      mostraCorredor = Math.max(aberturaCorredor, visivel) > Number.EPSILON;
      janelaCorredor.visible = mostraCorredor;
      abrir(janelaCorredor, lugares[ULTIMO], aberturaCorredor);
      // Aberto, o painel fica na distância que cobre, PORTAL.sobra maior.
      const tg = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const k = (0.5 * PORTAL.sobra) / (distanciaQueCobre(camera) * tg);
      const escalaImagem = escalaCorredor.value.set((k * PAINEL.largura) / camera.aspect, (k * PAINEL.altura) / MARGEM.y);
      // Com a tela em pé, a imagem da cena é bem mais estreita que o painel, e os lados dele
      // esticavam a última coluna em listras. Fechado, ela cobre o painel; conforme ele cresce
      // na tela, ela vai ao tamanho de sempre, e o que falta fica fora da tela.
      const falta = Math.max(escalaImagem.x, escalaImagem.y);
      if (falta > 1.02) {
        janelaCorredor.updateWorldMatrix(true, false);
        ponto.setFromMatrixPosition(janelaCorredor.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        const naTela = distanciaQueCobre(camera) / Math.max(-ponto.z, 1e-3);
        escalaImagem.multiplyScalar(Math.min(Math.max(naTela ** 1.15, 1 / falta), 1));
      }
    }

    // A sala do projeto aberto (estado.projetoAberto, da página) abre ou
    // fecha; o painel dele anda até cobrir a tela.
    const pedido = estado.projetoAberto ?? -1;
    if (pedido >= 0 && abertura === 0) {
      projetoDaSala = pedido;
      buscarFotos(pedido, { antes: true });
    }
    const duracao = estado.reduzirMovimento ? DURACAO_PORTAL_REDUZIDO : DURACAO_PORTAL;
    const alvo = pedido >= 0 && pedido === projetoDaSala ? 1 : 0;
    // (Até o alvo, e não até 0 ou 1: aberta, ela perdia um passo num quadro e o ganhava no outro, e a imagem tremia.)
    abertura = alvo > abertura ? Math.min(abertura + dt / duracao, alvo) : Math.max(abertura - dt / duracao, alvo);
    const sala = suave(abertura);
    const maior = estado.salaMaior ? 1 : 0;
    if (abertura === 0 || estado.reduzirMovimento) ampliacao.fixar(maior);
    else ampliacao.passo(maior, dt);
    const ampliada = Math.min(Math.max(ampliacao.valor, 0), 1) * sala;
    imagem.pede = ampliada > 0;
    imagem.faixa = misturar(1, SALA_MAIOR.imagem.faixa, ampliada);
    imagem.falhas = misturar(1, SALA_MAIOR.imagem.falhas, ampliada);
    paineis.forEach((painel, k) => {
      const aqui = k === projetoDaSala ? sala : 0;
      const pula = voltouAgora || estado.reduzirMovimento;
      painel.sala.aberta.value = aqui;
      painel.sala.chao.value = 1 - ampliada;
      const capa = estado.capas?.[k] ?? 0;
      if (aqui === 0 && capa !== capaPedida[k] && painel.sala.falta(capa)) {
        capaPedida[k] = capa;
        buscarFotos(k, { antes: true });
      }
      const mouse = estado.ponteiro?.dentro && !estado.calmo ? estado.ponteiro.x * misturar(1, SALA_MAIOR.mouse, ampliada) : 0;
      painel.sala.atualizar(capa, mouse, dt, pula);
      abrir(painel.tela, lugares[k + 1], aqui, { empurra: empurrao(aqui), projeto: true });
    });
    // O retângulo da imagem na sala, no uv do painel: o ponto da tela onde a
    // imagem fica, levado ao painel como a lente faz.
    const painelSala = paineis[projetoDaSala];
    if (sala > 0 && painelSala) {
      painelSala.tela.updateMatrixWorld();
      const inteira = Math.min(SALA_MAIOR.largura, (SALA_MAIOR.altura * PROPORCAO_FOTO) / camera.aspect);
      const meiaX = misturar(camera.aspect < 1 ? SALA_LARGURA.em_pe : SALA_LARGURA.deitada, inteira, ampliada);
      const meiaY = (meiaX * camera.aspect) / PROPORCAO_FOTO;
      const centroY = 2 * misturar(SALA_CENTRO, SALA_MAIOR.centro, ampliada) - 1;
      const a = pontoNoPainel(painelSala.tela, -meiaX, centroY - meiaY);
      const b = pontoNoPainel(painelSala.tela, meiaX, centroY + meiaY);
      if (a && b) alvoSala.value.set((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2);
    }

    // O terminal: sobe com a espiral, corre devagar e some com o hero ou o
    // corredor abrindo.
    terminal.position.y = giro * subida;
    terminalDesvio.value = estado.reduzirMovimento ? 0 : (-(segundos * TERMINAL.anda) % 1 + 1) % 1;
    terminalBorrao.value = celular ? TERMINAL.borraoCelular : TERMINAL.borrao;
    const some = lente.aberto > 0 ? 0 : 1;
    if (some !== sumico.para) Object.assign(sumico, { de: terminalOpacidade.value, para: some, inicio: segundos });
    const p = estado.reduzirMovimento || sumico.inicio === null ? 1 : Math.min((segundos - sumico.inicio) / TERMINAL.sumir, 1);
    terminalOpacidade.value = misturar(sumico.de, sumico.para, 1 - (1 - p) ** 2);
    terminal.visible = terminalOpacidade.value > 0;
  }

  // Cores do roteiro (data/cores.js): o construto branco, estéril, quase sem
  // cor. Os painéis mostram as imagens dos projetos como elas são.
  function pintar({ cores }) {
    fundoAlto.value.set(cores.fundo);
    fundoBaixo.value.set(cores.fundo).convertLinearToSRGB().multiplyScalar(FUNDO_BAIXO).convertSRGBToLinear();
  }

  // Clique na tela (x e y de -1 a 1, y para cima, como estado.ponteiro): devolve
  // o projeto, se o clique caiu no painel de frente e parado; senão, -1. O
  // ponto da tela é levado ao painel como a lente faz.
  // Num aparelho leve vale o painel mais perto do meio, parado onde estiver: lá a página não se encaixa em cada um, e
  // quem o leva ao meio antes de abrir a sala é ela (scripts/sala.js).
  function clicar(x, y) {
    if ((pose.transicao && !APARELHO.leve) || abertura > 0) return -1;
    const k = Math.round(pose.giro) - 1;
    if (k < 0 || k >= QUANTIDADE_PROJETOS || Math.abs(pose.giro - (k + 1)) > (APARELHO.leve ? 0.5 : 0.12)) return -1;
    return pontoNoPainel(paineis[k].tela, x, -y) ? k : -1;
  }

  let subir = null; // põe uma textura na placa, fora de um quadro (app.js)
  const capaPedida = PROJETOS.map(() => 0); // a última capa que faltava e já foi pedida
  const buscarFotos = (k, opcoes) => pedirFotos(k, paineis[k].sala.faltam(), (i, imagem) => paineis[k].sala.receber(i, imagem, subir), opcoes);

  return {
    cena,
    camera,
    posicionar,
    atualizar,
    pintar,
    clicar,
    // O site já abriu: as outras fotos vêm agora (num aparelho leve, só as da sala que se abre).
    depoisDaCarga(paraAPlaca) {
      subir = paraAPlaca;
      if (!APARELHO.leve) PROJETOS.forEach((_, k) => buscarFotos(k));
    },
    // A sala que ficou aberta (o nome no topo leva a página embora por trás do preto) não se fecha na próxima visita.
    saiuDaTela() {
      abertura = 0;
      projetoDaSala = -1;
      voltou = true;
      ampliacao.fixar(0);
      imagem.pede = false;
    },
    lente,
    imagem,
    // A lente da passagem vinda do hero (t, de 0 a 1), antes de a cena se preparar.
    lenteDaEntrada(t) {
      lente.retrato = lente.aberto = 1 - trecho(t, 0, SAIDA_HERO.fechar);
      return lente;
    },
    apontarHero,
    // O gerenciador desenha a cena vizinha numa textura só quando o painel dela aparece.
    precisaAnterior: () => mostraHero,
    precisaSeguinte: () => mostraCorredor,
    // O pedaço da imagem do corredor que o painel mostra: do meio dela, "x" e "y" para cada lado (0,5 é inteira).
    janelaDaSeguinte: () => escalaCorredor.value,
  };
}
