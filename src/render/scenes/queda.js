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
// - escolhido.webp: os quadros dele num atlas (tools/queda_atlas.py). Só a
//   forma: a cor é a luz dele;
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
import { float, floor, mod, texture, uniform, uv, vec2, vec3 } from 'three/tsl';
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

// Roteiro do escolhido, em progresso (0 a 1):
// - até ESCOLHIDO[0], só a cidade;
// - ele já está caindo logo além da borda da tela (nunca surge do nada) e
//   entra por ela, freando até parar à frente da câmera em ESCOLHIDO[1]; a luz
//   dele estoura por um instante ao chegar.
const ESCOLHIDO = [0.1, 0.42];
// Quanto acima ele está no começo: o bastante para ficar só um pouco além da
// borda da tela.
const DE_ONDE_CAI_ESCOLHIDO = 18;
const trecho = (p, inicio, fim) => Math.min(Math.max((p - inicio) / (fim - inicio), 0), 1);
const suave = (x) => x * x * (3 - 2 * x);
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
// A pose dele fora dos clarões. Ainda parado: o movimento entra na F5.
const POSE_DELE = 'desfalecido-a';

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
  const cidade = criarCidade(recursos.cidade);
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

  const dados = recursos['queda-quadros'];
  const silhuetas =
    recursos['queda-claroes'] && dados?.claroes ? criarSilhuetas(recursos['queda-claroes'], dados.claroes) : null;
  if (silhuetas) frente.add(silhuetas.grupo);

  // O escolhido acende: é a única luz verde da cena.
  const corEscolhido = new THREE.Color(VERDE_CODIGO);
  const escolhido =
    recursos['queda-escolhido'] && dados?.escolhido ? criarEscolhido(recursos['queda-escolhido'], dados.escolhido) : null;
  if (escolhido) frente.add(escolhido.malha);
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

  // O que a fila do pós precisa para os dois tons (pos/cadeia.js,
  // ajustarClarao): a força deste quadro e as duas cores da paleta.
  const clarao = { forca: 0, sombra: new THREE.Color(), pico: new THREE.Color() };
  // Opções de teste (painel ?debug): "preso" segura o clarão no pico, para a
  // captura sair igual em toda rodada.
  const opcoes = { clarao: 'solto' };
  function ajustar(novas = {}) {
    if (novas.clarao === 'solto' || novas.clarao === 'preso') opcoes.clarao = novas.clarao;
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
    const { noite = 0, giro = 0 } = cidade ? cidade.atualizar(viagem, segundos, camera, reduzir, FUNDO_FIGURAS) : {};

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

    // O escolhido cai de fora da borda: rápido ao entrar, freando ao chegar.
    // A luz dele estoura quando chega. No pico de um clarão, a pose da imagem.
    const chegada = 1 - (1 - trecho(progresso, ESCOLHIDO[0], ESCOLHIDO[1])) ** 2;
    const ly = LUGAR_ESCOLHIDO[1] + DE_ONDE_CAI_ESCOLHIDO * (1 - chegada);
    const estouro = Math.sin(Math.PI * trecho(progresso, ESCOLHIDO[1] - 0.03, ESCOLHIDO[1] + 0.07));
    if (escolhido) {
      escolhido.malha.position.set(lx, ly, lz);
      escolhido.u.quadro.value = toque.pose ? quadrosNoClarao[toque.clarao] : quadroDele;
      escolhido.u.cor.value.copy(corEscolhido).multiplyScalar(FORCA_ESCOLHIDO * (1 + 1.5 * estouro));
    }

    // As silhuetas: presas a ele e só no clarão.
    if (silhuetas) {
      silhuetas.grupo.visible = toque.forca > 0 || !aquecido;
      aquecido = true;
      if (toque.forca > 0) silhuetas.mostrar(CLAROES[toque.clarao].mascara);
      silhuetas.grupo.position.set(lx, ly, lz);
      silhuetas.u.forca.value = suave(trecho(toque.forca, 0, SILHUETAS_INTEIRAS));
    }

    chuva.centro.set(lx, LUGAR_ESCOLHIDO[1], lz + 11);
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
    chuva.forca.value = 0.32 * (1 + 1.5 * luz);
  }

  function pintar(paleta) {
    const { cores } = paleta;
    corPico.set(cores.pico);
    if (cidade) tons = cidade.pintar(paleta);
    chuva.cor.set(cores.recorte);
    clarao.sombra.set(cores.sombra);
    clarao.pico.set(cores.pico);
  }

  return { cena, camera, posicionar, atualizar, pintar, ajustar, opcoes, medidas, clarao };
}
