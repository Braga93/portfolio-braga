// Gerenciador de cenas: uma cena para cada seção [data-secao] da página,
// ligada pelo nome, e uma transição entre cada seção e a seguinte.
//
// Fora das transições, desenha direto na tela a cena da seção atual, com a
// câmera no ponto do trilho que o progresso daquela seção indica.
// Numa transição, a cena que sai está no fim do trilho (progresso 1) e a que
// entra no começo (progresso 0); a peça da transição decide o que desenhar em
// texturas e o que vai para a tela. Assim nenhuma câmera salta.
//
// Cada cena recebe as duas texturas de apoio (anterior = alvoA, seguinte = alvoB)
// para mostrar as vizinhas, como os projetos fazem com o hero e o corredor.
//
// "A tela" aqui é uma textura (alvoTela): no fim de cada quadro ela passa pela
// fila de pós-processamento (pos/cadeia.js), que começa pela lente de TV
// antiga, e só então vai para a tela de verdade. O rastro do mouse
// (pos/rastro.js) é atualizado uma vez por quadro, antes de tudo.
//
// Cores: cada seção tem a sua paleta do roteiro de cor (data/cores.js). A cena
// pinta as suas luzes, a névoa e os materiais com ela (pintar), e a correção
// de cor do pós (pos/cadeia.js) usa a da seção na tela, misturando a das duas
// seções durante uma transição. O painel ?debug troca a paleta de cada seção.

import * as THREE from 'three/webgpu';
import { criarCamera, criarTrilho, FOV_PADRAO } from './trilho.js';
import { criarHero } from './hero.js';
import { criarProjetos } from './projetos.js';
import { criarCorredor } from './corredor.js';
import { criarQueda } from './queda.js';
import { criarPilulas } from './pilulas.js';
import { criarEntradaNaCena, criarSaidaNaCena } from '../transicoes/na-cena.js';
import { criarChao } from '../transicoes/chao.js';
import { criarMistura } from '../transicoes/mistura.js';
import { criarPassagemDaBrasa } from '../transicoes/brasa.js';
import { MARGEM, ajustarMargem, buscarNaTela, ehCelular } from '../pos/lente.js';
import { criarCadeia, lerGrade } from '../pos/cadeia.js';
import { paletaDaSecao } from '../../data/cores.js';
import { criarRastro } from '../pos/rastro.js';
import { SECOES } from '../../data/secoes.js';
import { APARELHO } from '../aparelho.js';

const CENAS = {
  hero: criarHero,
  projetos: criarProjetos,
  corredor: criarCorredor,
  queda: criarQueda,
  pilulas: criarPilulas,
};

// Chave: "seção que sai>seção que entra".
const TRANSICOES = {
  'hero>projetos': criarEntradaNaCena,
  'projetos>corredor': criarSaidaNaCena,
  'corredor>queda': criarChao,
  // As pílulas em teste (só com ?pilulas, data/secoes.js): a brasa da queda passa a ser o olho do
  // gigante, e a passagem não se vê (2026-12-21). O despertar (transicoes/despertar.js, a chuva de código
  // que vinha do portal) fica guardado: o Braga tirou o portal em 2026-12-13.
  'queda>pilulas': criarPassagemDaBrasa,
};

// Para uma seção sem cena: fundo magenta, fácil de notar.
function criarReserva() {
  const cena = new THREE.Scene();
  cena.background = new THREE.Color('#ff00ff');
  const camera = criarCamera();
  const posicionar = criarTrilho({ posicoes: [[0, 0, 5], [0, 0, 5]], alvos: [[0, 0, 0], [0, 0, 0]] });
  return { cena, camera, posicionar, atualizar() {} };
}

// A onda de estática do original (handoverWeight, pos/cadeia.js): o granulado
// e o ruído de cor dobram no meio da cortina do corredor para a cidade (a
// transição que entra na queda) e voltam ao normal a ESTATICA.alcance telas de
// rolagem dali, por um smoothstep.
const ESTATICA = { pico: 2, alcance: 1.5, cena: 'queda' };
const TRANSICAO_DA_CORTINA = SECOES.find(({ nome }) => nome === ESTATICA.cena)?.transicao ?? 1;

function criarAlvo() {
  // Meio ponto flutuante evita faixas nos degradês escuros; 4 amostras
  // suavizam as bordas como o antialias da tela. Num aparelho leve, uma: são três
  // destes, e as amostras eram 108 dos 136 MB deles.
  return new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, samples: APARELHO.leve ? 0 : 4 });
}

// Para compilar: o que está escondido ou fora do quadro nascia depois, num desenho comum, uma peça de cada vez e com tudo
// parado (os óculos e as mãos do gigante são os maiores shaders do site). As luzes ficam como estão: quantas são muda o
// shader de quem elas acendem. Devolve o que põe tudo como era.
function mostrarTudo(cena) {
  const antes = [];
  cena.traverse((objeto) => {
    if (objeto.isLight || objeto.userData.molde) return;
    antes.push([objeto, objeto.visible, objeto.frustumCulled]);
    objeto.visible = true;
    objeto.frustumCulled = false;
  });
  return () => antes.forEach(([objeto, visivel, recorta]) => Object.assign(objeto, { visible: visivel, frustumCulled: recorta }));
}

// Qual cena está na tela e, se houver, a transição para a seguinte.
// As transições já completas (t = 1) contam quantas cenas ficaram para trás.
function lerPosicao(scroll, totalCenas) {
  const transicoes = scroll.transicoes ?? [];
  let indice = 0;
  while (indice < transicoes.length && transicoes[indice] >= 1) indice += 1;
  indice = Math.min(indice, totalCenas - 1);
  const t = indice < totalCenas - 1 ? (transicoes[indice] ?? 0) : 0;
  return { indice, t };
}

// recursos: os arquivos já carregados (render/carga.js), por nome; cada cena
// pega os seus. cores: a paleta escolhida para cada seção, por nome
// (data/cores.js); sem escolha, a primeira opção da seção.
export function criarGerenciador(nomes, recursos = {}, cores = {}) {
  const alvoA = criarAlvo();
  const alvoB = criarAlvo();
  const alvoTela = criarAlvo();
  const texturas = { texA: alvoA.texture, texB: alvoB.texture };
  const rastro = criarRastro();
  const cadeia = criarCadeia(alvoTela.texture, rastro);

  const lista = nomes.length ? nomes : ['sem-secoes'];
  const cenas = lista.map((nome) => {
    const fabrica = CENAS[nome];
    if (!fabrica) console.warn(`[render] seção "${nome}" sem cena; usando a reserva`);
    return { nome, ...(fabrica ?? criarReserva)({ anterior: alvoA.texture, seguinte: alvoB.texture, recursos }) };
  });
  // Todas as câmeras enxergam uma área mais alta que a tela, na medida da
  // margem da lente (MARGEM.y, que muda com a janela); a lente compensa, então
  // o tamanho visto na tela não muda. (A janela de visão fica guardada na
  // câmera e vale a cada updateProjectionMatrix.)
  const ajustarJanelas = () =>
    cenas.forEach(({ camera }) => {
      camera.setViewOffset(1, 1, -(MARGEM.x - 1) / 2, -(MARGEM.y - 1) / 2, MARGEM.x, MARGEM.y);
    });
  ajustarJanelas();
  // O carrossel (projetos) diz à lente o quanto o hero e o corredor estão
  // abertos; antes dele, o hero está aberto; depois, o corredor.
  const indiceCarrossel = cenas.findIndex(({ nome }) => nome === 'projetos');
  // A cena que começa sozinha, no relógio, ainda no fim da anterior (as pílulas; render/pilulas/gatilho.js).
  const indiceSozinha = cenas.findIndex((cena) => cena.conduzir);
  // A escolha de uma pílula, lá (render/pilulas/escolha.js), leva o site de volta ao começo.
  const escolha = cenas[indiceSozinha]?.escolha ?? null;
  const DO_PRETO = { acende: 0.7, agita: 2.5 }; // segundos em que o começo do site acende, e em que a TV deixa a calma das pílulas
  const calmaDeLa = { desde: null, imagem: {}, agora: {} };
  let conduz = null; // o que a história dela diz deste quadro; null: quem conduz é a rolagem
  let celular = false;
  let segundosAntes = null;
  let historia = null; // o que ela diz à página (daHistoria), ou null
  const daHistoria = { frase: false, some: 0.15, assenta: false };

  let congelada = null; // a cena parada que já está em alvoA: não se desenha de novo

  // A paleta de cada cena e a correção de cor que vem com ela.
  const GRADE_NEUTRA = lerGrade({});
  function pintar(cena, nomePaleta) {
    const paleta = paletaDaSecao(cena.nome, nomePaleta);
    cena.paleta = paleta?.nome ?? null;
    cena.grade = paleta ? lerGrade(paleta.grade) : GRADE_NEUTRA;
    if (paleta) cena.pintar?.(paleta);
    congelada = null;
  }
  cenas.forEach((cena) => pintar(cena, cores[cena.nome]));

  const transicoes = cenas.slice(1).map((cena, i) => {
    const chave = `${cenas[i].nome}>${cena.nome}`;
    const fabrica = TRANSICOES[chave];
    if (!fabrica) console.warn(`[render] transição "${chave}" sem peça própria; usando a mistura`);
    return { nome: `${cenas[i].nome} → ${cena.nome}`, ...(fabrica ?? criarMistura)(texturas) };
  });

  let descricao = cenas[0].nome;

  let renderizador;
  let ultimoScroll = null; // para o clique

  // Cada quadro tem um número; a cena guarda o do último em que foi preparada. Quem estava na tela no
  // quadro anterior e saiu fica sabendo (saiuDaTela): as pílulas zeram o relógio delas.
  let quadro = 0;
  function preparar(cena, progresso, segundos, estado, transicao = {}) {
    cena.vistaNoQuadro = quadro;
    cena.posicionar(cena.camera, progresso, { celular }); // celular: as pílulas abrem a câmera pela lente
    cena.atualizar(segundos, progresso, estado, transicao, renderizador);
    if (cena.cameraLivre) aplicarCameraLivre(cena.camera, cena.cameraLivre);
  }

  // Banco de comparação (?debug): a câmera de uma cena num lugar pedido, por
  // cima do trilho e do mouse, para casar com um quadro do original.
  // posicao [x, y, z]; inclinacao (radianos para baixo) e giro (para a
  // esquerda) ou alvo [x, y, z]; fov em graus.
  function aplicarCameraLivre(camera, { posicao, alvo, inclinacao = 0, giro = 0, fov }) {
    camera.position.fromArray(posicao);
    if (alvo) camera.lookAt(...alvo);
    else camera.rotation.set(-inclinacao, giro, 0, 'YXZ');
    if (fov && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }

  // Num aparelho leve, só se desenha o pedaço da imagem que aparece: "janela" vai de 0 a 1, com y para baixo.
  const FOLGA = 3; // pontos em volta
  const inteira = { x0: 0, y0: 0, x1: 1, y1: 1 };
  function recortar(alvo, { x0, y0, x1, y1 } = inteira) {
    if (!APARELHO.leve) return;
    const { width: w, height: h } = alvo;
    const de = (v, n) => Math.min(Math.max(Math.floor(v * n) - FOLGA, 0), n - 1);
    const ate = (v, n) => Math.min(Math.max(Math.ceil(v * n) + FOLGA, 1), n);
    const [x, y] = [de(x0, w), de(y0, h)];
    alvo.scissorTest = true;
    alvo.scissor.set(x, y, ate(x1, w) - x, ate(y1, h) - y);
  }
  // O que a lente deixa ver da imagem da tela: ela amplia, e as bordas nunca aparecem.
  const daLente = { ...inteira };
  function recortarATela() {
    let [x0, y0, x1, y1] = [1, 1, 0, 0];
    for (let k = -4; k <= 4; k += 1) {
      const v = k / 4;
      const yCima = buscarNaTela(v, -1)[1];
      const yBaixo = buscarNaTela(v, 1)[1];
      const xEsquerda = buscarNaTela(-1, v)[0];
      const xDireita = buscarNaTela(1, v)[0];
      y0 = Math.min(y0, yCima * 0.5 + 0.5);
      y1 = Math.max(y1, yBaixo * 0.5 + 0.5);
      x0 = Math.min(x0, xEsquerda * 0.5 + 0.5);
      x1 = Math.max(x1, xDireita * 0.5 + 0.5);
    }
    Object.assign(daLente, { x0, y0, x1, y1 });
    recortar(alvoTela, daLente);
  }
  // O pedaço do corredor que o painel dele mostra, no fim dos projetos.
  const noPainel = { ...inteira };
  function janelaNoPainel(cena) {
    const meia = cena.janelaDaSeguinte?.();
    if (!meia) return inteira;
    const x = Math.min(meia.x / 2, 0.5);
    const y = Math.min(meia.y / 2, 0.5);
    return Object.assign(noPainel, { x0: 0.5 - x, y0: 0.5 - y, x1: 0.5 + x, y1: 0.5 + y });
  }

  // Desenha uma cena numa textura de apoio, ou na tela com alvo null.
  // Depois volta para a tela, onde as transições compõem a imagem final.
  function desenhar(cena, alvo, janela = inteira) {
    if (alvo !== alvoA) {
      if (congelada === cena) congelada = null; // (ela voltou a andar)
    } else {
      const para = cena.parado?.() ?? false;
      if (para && congelada === cena) return;
      congelada = para ? cena : null;
    }
    if (alvo) recortar(alvo, janela);
    renderizador.setRenderTarget(alvo ?? alvoTela);
    renderizador.render(cena.cena, cena.camera);
    renderizador.setRenderTarget(alvoTela);
  }

  // O estado como se a rolagem estivesse noutro ponto do site, para desenhar atrás do preloader.
  function vistoEm(estado, indice, t, progresso) {
    const { scroll } = estado;
    const total = cenas.length;
    return {
      ...estado,
      aquecendo: true,
      scroll: {
        ...scroll,
        secao: indice,
        progressoSecao: progresso,
        progressoSecoes: cenas.map((_, i) => (i < indice ? 1 : i === indice ? progresso : 0)),
        transicoes: Array.from({ length: total - 1 }, (_, i) => (i < indice ? 1 : i === indice ? t : 0)),
        telas: scroll.toposTelas?.[Math.min(indice + (t > 0 ? 1 : 0), total - 1)] ?? 0,
      },
    };
  }

  return {
    // Para o painel ?debug: a cena ou a transição na tela.
    get descricao() {
      return descricao;
    },

    // A paleta de cada seção, para o painel ?debug.
    get cores() {
      return Object.fromEntries(cenas.map(({ nome, paleta }) => [nome, paleta]));
    },

    // Começa de novo a introdução das cenas que têm uma (painel ?debug).
    reiniciarIntro() {
      congelada = null;
      cenas.forEach((cena) => cena.reiniciarIntro?.());
    },

    // A abertura do site de novo (o nome no topo e "Início", no menu).
    voltarAoComeco() {
      congelada = null;
      cenas[0].reiniciarIntro?.();
    },

    // O site abriu: o que cada cena deixou para baixar depois.
    depoisDaCarga(subir) {
      cenas.forEach((cena) => cena.depoisDaCarga?.(subir));
    },

    // Um clique na tela (x e y de -1 a 1, y para cima): a cena na tela diz o
    // que foi clicado (hoje, o projeto de frente; -1 = nada).
    clicar(x, y) {
      if (!ultimoScroll) return -1;
      const { indice, t } = lerPosicao(ultimoScroll, cenas.length);
      // Num aparelho leve a página não para sozinha em cada projeto: o toque vale também nas pontas do carrossel.
      if (APARELHO.leve && t > 0 && (indice === indiceCarrossel || indice === indiceCarrossel - 1)) return cenas[indiceCarrossel].clicar(x, y);
      if (t > 0) return -1;
      return cenas[indice].clicar?.(x, y) ?? -1;
    },

    // As pílulas: a página diz qual mão tem o mouse (null: nenhuma), qual foi escolhida e se a pessoa desistiu, e
    // pergunta se já se pode escolher, onde elas estão na tela e em que pé está (scripts/escolha.js).
    apontarPilula: (lado) => escolha?.apontar(lado),
    escolherPilula: (lado) => escolha?.escolher(lado),
    desistirDaPilula: (deTodoJeito) => escolha?.desistir(deTodoJeito),
    maosProntas: () => cenas[indiceSozinha]?.maosProntas() ?? false,
    maosNaTela: () => cenas[indiceSozinha].maosNaTela(),
    get faseDaEscolha() {
      return escolha?.fase ?? null;
    },

    // Devolve os blocos do retrato ao lugar e esquece o mouse (banco de
    // comparação, que começa sempre do repouso).
    zerarMouse() {
      cenas.forEach((cena) => cena.zerarMouse?.());
    },

    // Fixa a pose dos braços de uma seção (banco de comparação, ?debug); null solta.
    fixarPose(indice, angulos, opcoes) {
      cenas[indice]?.fixarPose?.(angulos, opcoes);
    },

    // Fixa a câmera de uma seção (banco de comparação, ?debug); null solta.
    fixarCamera(indice, opcoes) {
      const cena = cenas[indice];
      if (!cena) return;
      cena.cameraLivre = opcoes ?? null;
      if (!opcoes && cena.camera.fov !== FOV_PADRAO) {
        cena.camera.fov = FOV_PADRAO;
        cena.camera.updateProjectionMatrix();
      }
    },

    // Põe a introdução num instante exato (captura de quadros).
    irParaIntro(t, segundos) {
      cenas.forEach((cena) => cena.irParaIntro?.(t, segundos));
    },

    // Troca a paleta de uma seção (painel ?debug).
    pintarSecao(nome, nomePaleta) {
      const cena = cenas.find((c) => c.nome === nome);
      if (cena) pintar(cena, nomePaleta);
    },

    // Opções de teste de uma cena (painel ?debug), como prender no pico o
    // clarão da queda.
    ajustarCena(nome, opcoes) {
      cenas.find((c) => c.nome === nome)?.ajustar?.(opcoes);
    },

    // As opções de teste de cada cena que tem alguma, para o painel ?debug.
    get opcoes() {
      return Object.fromEntries(cenas.filter((c) => c.opcoes).map(({ nome, opcoes }) => [nome, opcoes]));
    },

    // O que cada cena mede para o painel ?debug, como os golpes de clarão por
    // segundo da queda.
    get medidas() {
      return Object.fromEntries(cenas.filter((c) => c.medidas).map(({ nome, medidas }) => [nome, medidas]));
    },

    // opcoes.rastro = false mantém o rastro do mouse como está (a captura de
    // quadros desenha num tamanho próprio e não pode apagar o rastro).
    redimensionar(largura, altura, pixelRatio, opcoes = {}) {
      const aspecto = largura / altura;
      celular = ehCelular(largura, altura);
      // As texturas cobrem a área com margem; crescem na mesma medida para o
      // centro da tela continuar nítido. A densidade fica em até 1,5 para não
      // pesar (a lente e o filtro de TV já suavizam a imagem), e menos num
      // aparelho lento (nivel.js).
      const densidade = Math.min(pixelRatio, opcoes.densidadeDaCena ?? 1.5);
      const w = Math.round(largura * densidade * MARGEM.x);
      const h = ajustarMargem(Math.round(altura * densidade), aspecto, celular);
      ajustarJanelas();
      cenas.forEach(({ camera }) => {
        camera.aspect = aspecto;
        camera.updateProjectionMatrix();
      });
      congelada = null;
      alvoA.setSize(w, h);
      alvoB.setSize(w, h);
      alvoTela.setSize(w, h);
      transicoes.forEach((transicao) => transicao.redimensionar(aspecto));
      // A fila do pós desenha no tamanho da tela de verdade; o rastro, menor.
      cadeia.redimensionar(Math.round(largura * pixelRatio), Math.round(altura * pixelRatio));
      if (opcoes.rastro !== false) rastro.redimensionar(largura, altura);
    },

    // Compila os shaders de todas as cenas antes de começar, para a primeira
    // troca não travar. Todas desenham em texturas do mesmo formato; compila
    // num alvo próprio, porque compilar no alvoA ou no alvoTela confundiria
    // as cenas que leem essas texturas. Uma por vez: o renderer não aceita
    // duas compilações ao mesmo tempo.
    // aoProgredir(fração de 0 a 1), a cada programa: na primeira visita de um iPhone são
    // muitos segundos, e a página precisa saber que a carga continua.
    async compilar(renderer, aoProgredir = () => {}) {
      const alvoCompilar = criarAlvo();
      const CENAS = 0.9; // o que sobra é do que nasce depois delas
      renderer.setRenderTarget(alvoCompilar);
      for (const [i, { cena, camera }] of cenas.entries()) {
        const devolver = mostrarTudo(cena);
        try {
          await renderer.compileAsync(cena, camera, null, ({ loaded, total }) => aoProgredir((CENAS * (i + loaded / (total || 1))) / cenas.length));
        } finally {
          devolver();
        }
        aoProgredir((CENAS * (i + 1)) / cenas.length);
      }
      renderer.setRenderTarget(null);
      alvoCompilar.dispose();
      // O que as cenas assam uma vez na GPU, como o atlas das sombras do
      // corredor, fica pronto aqui.
      for (const cena of cenas) {
        while (cena.aquecer?.(renderer)) {
          aoProgredir(CENAS);
          await new Promise((ok) => setTimeout(ok));
        }
      }
      // O passo do clarão da queda só liga no primeiro clarão: o shader dele
      // fica pronto aqui, para não travar a rolagem na hora.
      cadeia.aquecer(renderer, (fracao) => aoProgredir(CENAS + (1 - CENAS) * fracao));
    },

    // Passa uma vez por cada passagem entre as cenas, atrás da tela de carregamento: as
    // texturas sobem para a placa e o que a compilação não alcança nasce aqui, e não na
    // primeira rolagem de quem chegou (eram 87 ms parados ao sair do hero). Tudo no mesmo
    // instante do relógio, para nenhuma cena andar. A queda só no começo da cortina, que
    // é por onde ela sempre começa: a câmera dela parte de onde foi vista primeiro.
    // Um desenho por passo (render/app.js dá um por quadro); devolve quanto já andou, de 0 a 1.
    *percorrer(renderer, segundos, estado) {
      const total = cenas.length;
      const visto = (indice, t, progresso) => vistoEm(estado, indice, t, progresso);
      const fim = cenas[total - 1];
      const pecas = fim.pecas ?? [];
      const passos = 2 * (total - 1) - 1 + pecas.length;
      let dados = 0;
      for (let i = 0; i < total - 1; i += 1) {
        const ultima = i === total - 2;
        this.desenhar(renderer, segundos, visto(i, ultima ? 0.01 : 0.4, 1));
        yield (dados += 1) / passos;
        if (ultima) continue;
        this.desenhar(renderer, segundos, visto(i + 1, 0, 0));
        yield (dados += 1) / passos;
      }
      // O gigante chega aos poucos, e cada peça travava a entrada na primeira vez que aparecia (as mãos,
      // 0,7 s): aqui elas se desenham todas.
      try {
        for (const peca of pecas) {
          fim.ajustar(peca);
          this.desenhar(renderer, segundos, visto(total - 1, 0, 0));
          yield (dados += 1) / passos;
        }
      } finally {
        if (pecas.length) fim.ajustar({ instante: null, escolha: null });
      }
    },

    // Uma passagem entre duas cenas, para medir a placa atrás do preloader (render/app.js, escolherNivel).
    desenharPassagem(renderer, segundos, estado, { indice, t }) {
      congelada = null;
      this.desenhar(renderer, segundos, vistoEm(estado, indice, t, 1));
    },

    // A história das pílulas, para a página: a frase do fim da queda (scripts/textos.js) e se a página pode ir
    // sozinha para o fim (scripts/scroll.js). null: não há pílulas, ou quem conduz é sempre a rolagem.
    get historia() {
      return historia;
    },

    // Para o painel ?debug, para a captura de quadros e, na B4, para as cenas
    // que reagem ao rastro do mouse.
    cadeia,
    rastro,

    desenhar(renderer, segundos, estado) {
      renderizador = renderer;
      quadro += 1;
      if (cadeia.verRastro) rastro.atualizar(renderer, estado.ponteiro, segundos);
      const { scroll } = estado;
      ultimoScroll = scroll;
      let { indice, t } = lerPosicao(scroll, cenas.length);
      // Feita a escolha, a tela é das pílulas até o preto, onde quer que a rolagem esteja: a página salta para o
      // começo por trás dele, e só então o começo acende.
      const fase = escolha?.fase ?? null;
      if (fase === 'preto' && indice === 0) {
        escolha.acabar();
        cenas[0].reiniciarIntro?.(DO_PRETO.acende);
        calmaDeLa.desde = segundos;
        Object.assign(calmaDeLa.imagem, cenas[indiceSozinha].imagem);
      } else if (fase === 'firme' || fase === 'preto') [indice, t] = [indiceSozinha, 0];
      const progressoDe = (i) => scroll.progressoSecoes[i] ?? 0;
      // As pílulas começam sozinhas, no relógio, no fim da queda, em que só há a brasa. Até o gigante chegar, a
      // tela é da queda, no ponto em que o relógio a põe; com ele, é das pílulas, mesmo que a rolagem ainda (ou
      // já) esteja na queda.
      const topos = scroll.toposTelas ?? [];
      const onde = t > 0 ? t : indice === indiceSozinha ? 1 + progressoDe(indice) : (progressoDe(indice) - 1) * Math.max(topos[indice + 1] - topos[indice] - 1, 1);
      const sozinha = cenas[indiceSozinha];
      if (sozinha && !estado.aquecendo) {
        if (estado.comeca) sozinha.reiniciarIntro(); // o banco de comparação conta sempre uma primeira visita
        if (estado.comeca || (estado.reduzirMovimento && !estado.captura)) sozinha.soltar(estado.reduzirMovimento && onde > 0);
        const perto = indice >= indiceSozinha - 1;
        const diz = estado.reduzirMovimento ? null : sozinha.conduzir(segundos, perto ? onde : -Infinity, perto ? progressoDe(indiceSozinha - 1) : 0);
        // (Num salto para longe ele ainda responde uma vez, e a tela já é de outra seção.)
        conduz = perto ? diz : null;
        if (!estado.captura) {
          historia = estado.reduzirMovimento ? null : daHistoria;
          daHistoria.frase = conduz?.frase ?? false;
          daHistoria.some = conduz?.some ?? 0.15;
          daHistoria.assenta = conduz?.assenta ?? false;
        }
        if (conduz && !conduz.gigante) [indice, t] = [indiceSozinha - 1, 0];
      }
      const a = cenas[indice];
      const doRelogio = (i) => (conduz && i === indiceSozinha - 1 ? conduz.queda : null);
      const segura = t <= 0 && indice === indiceSozinha - 1 && Boolean(conduz?.gigante);
      const passa = t > 0 || segura;
      // E a queda anda por trás enquanto ele sai, para a brasa dela acender já no lugar; na entrada, ela só segue
      // andando se já vinha.
      const deTras = cenas[indice - 1];
      const vinha = deTras?.vistaNoQuadro === quadro - 1;
      if (t <= 0 && deTras?.brasaDoFim && (a.querBrasa?.() || (vinha && a.seguraNaBrasa?.()))) {
        preparar(deTras, doRelogio(indice - 1) ?? 1, segundos, estado, { silencio: true });
        a.receberBrasa(deTras.brasaDoFim);
      }
      // O cursor na imagem do hero, quando ele é painel do carrossel (a cena
      // que o mostra diz onde, pelo quadro anterior dela): na passagem do hero
      // para os projetos, o hero é a cena que sai.
      if (t > 0) a.apontarNoPainel?.(cenas[indice + 1]?.apontarHero?.(estado.ponteiro) ?? null);
      else a.apontarNoPainel?.(null);
      const noRelogio = doRelogio(indice);
      const silencio = noRelogio !== null;
      preparar(a, noRelogio ?? progressoDe(indice), segundos, estado, t > 0 ? { saida: t, silencio } : { silencio });

      // A cena que entra pode guardar a cor da que saiu por um tempo (heranca.cor, de 1 a 0): as pílulas
      // guardam a da queda até o gigante aparecer, para a passagem não se ver, e quem para no meio dela o vê na
      // cor certa. A nitidez da TV vai junto.
      const seguinte = cenas[indice + 1];
      const anterior = cenas[indice - 1];
      let [de, para, quanto] = [a, seguinte ?? a, 0];
      if (passa) quanto = seguinte.heranca && !estado.reduzirMovimento ? 1 - seguinte.heranca.cor : t * (1 - (seguinte.heranca?.cor ?? 0));
      else if (anterior && a.heranca?.cor > 0) [de, para, quanto] = [anterior, a, 1 - a.heranca.cor];
      cadeia.ajustarCor(de.grade, para.grade, quanto);
      const nitidezDe = (cena) => cena.nitidez ?? cadeia.nitidez;
      const nitidez = nitidezDe(de) + (nitidezDe(para) - nitidezDe(de)) * quanto;
      const indiceCortina = cenas.findIndex(({ nome }) => nome === ESTATICA.cena);
      const topoCortina = scroll.toposTelas?.[indiceCortina];
      let estatica = 1;
      if (topoCortina !== undefined && scroll.telas !== undefined) {
        const x = Math.min(Math.abs(scroll.telas - (topoCortina - TRANSICAO_DA_CORTINA / 2)) / ESTATICA.alcance, 1);
        estatica = 1 + (ESTATICA.pico - 1) * (1 - x * x * (3 - 2 * x));
      }
      // A calma da imagem: o balanço da lente e a faixa da TV que a cena pede (as pílulas, e os projetos com a foto ampliada). Na passagem,
      // vale a da cena que entra: é ela que está na tela, e ao voltar rolando nada salta.
      let calma = (passa ? seguinte.imagem : a.imagem) ?? null;
      if (calma?.pede === false) calma = null;
      if (calmaDeLa.desde !== null) {
        // Do preto da escolha, a calma de lá se desfaz aos poucos: os riscos da TV não pulam na tela preta.
        // Quem desce logo a leva junto: só uma cena com a sua própria calma a corta.
        const u = (segundos - calmaDeLa.desde) / DO_PRETO.agita;
        if (calma || u >= 1) calmaDeLa.desde = null;
        else {
          const anda = u * u * (3 - 2 * u);
          for (const qual in calmaDeLa.imagem) calmaDeLa.agora[qual] = calmaDeLa.imagem[qual] + (1 - calmaDeLa.imagem[qual]) * anda;
          calma = calmaDeLa.agora;
        }
      }
      // Com reduzir movimento, a passagem mistura as duas imagens: os riscos e a vinheta da TV vão na medida dela.
      const naTela = t > 0 && estado.reduzirMovimento ? t : 1;
      const daCena = (quer = 1) => 1 + (quer - 1) * naTela;
      // A lente e a vinheta seguem o carrossel.
      const dt = segundosAntes === null ? 0 : Math.min(Math.max(segundos - segundosAntes, 0), 0.1);
      segundosAntes = segundos;
      const noCarrossel = indice === indiceCarrossel || (indice === indiceCarrossel - 1 && t > 0);
      // (Vindo do hero, os projetos só se preparam depois da lente: ela ficava com a da última vez em que eles apareceram, e
      // o primeiro quadro da rolagem dava um zoom de um terço e voltava.)
      const oCarrossel = cenas[indiceCarrossel];
      const carrossel = !noCarrossel ? null : indice === indiceCarrossel ? oCarrossel.lente : oCarrossel.lenteDaEntrada(t);
      const retrato = carrossel ? carrossel.retrato : indice < indiceCarrossel ? 1 : 0;
      const aberto = carrossel ? carrossel.aberto : 1;
      cadeia.lente.ajustar({
        retrato,
        aberto,
        sala: (estado.projetoAberto ?? -1) >= 0,
        celular,
        segundos,
        dt,
        reduzirMovimento: estado.reduzirMovimento,
        balanco: estado.calmo ? 0 : (calma?.balanco ?? 1),
      });
      recortarATela();
      // O clarão marcado da cena na tela (só a queda tem): os dois tons.
      cadeia.ajustarClarao(segura ? null : (a.clarao ?? null));
      cadeia.tirarHalo(!passa && Boolean(a.semHalo?.()));
      // A luz da cena na tela (só a queda tem: a dele): os raios.
      cadeia.ajustarLuz(a.luz ?? null);
      // As silhuetas da cena na tela (só a queda tem): o recorte delas.
      cadeia.ajustarRecorte(a.recorte?.ligado ?? false);
      // O que o Devorador come da imagem (só a queda tem).
      cadeia.ajustarErro(a.buraco?.ligado ? a.buraco.estado : null);
      cadeia.ajustarTV(segundos, estado.reduzirMovimento, { tremor: estado.calmo ? 0 : 1, estatica, carrossel: 1 - Math.min(aberto, 1), dt, nitidez, faixa: calma?.faixa ?? 1, falhas: estado.calmo ? 0 : daCena(calma?.falhas), vinheta: daCena(calma?.vinheta) });

      if (!passa) {
        descricao = a.nome;
        // A cena pode mostrar uma vizinha; ela é desenhada só enquanto aparece.
        const anterior = cenas[indice - 1];
        const seguinte = cenas[indice + 1];
        if (anterior && a.precisaAnterior?.()) {
          anterior.apontarNoPainel?.(a.apontarHero?.(estado.ponteiro) ?? null);
          preparar(anterior, 1, segundos, estado);
          desenhar(anterior, alvoA);
        }
        if (seguinte && a.precisaSeguinte?.()) {
          // espera: o quanto falta para a passagem começar (o corredor prepara a queda dele).
          preparar(seguinte, 0, segundos, estado, { espera: scroll.progressoSecoes[indice] ?? 0 });
          desenhar(seguinte, alvoB, janelaNoPainel(a));
        }
        desenhar(a, null);
      } else {
        const b = cenas[indice + 1];
        // A brasa do fim da queda vai para as pílulas, que a continuam (scenes/queda.js, brasaDoFim).
        if (a.brasaDoFim && b.receberBrasa) b.receberBrasa(a.brasaDoFim);
        preparar(b, scroll.progressoSecoes[indice + 1] ?? 0, segundos, estado, { entrada: onde });
        descricao = `${transicoes[indice].nome}  t ${t.toFixed(2)}`;
        renderer.setRenderTarget(alvoTela);
        transicoes[indice].compor(renderer, t, {
          a,
          b,
          alvoA,
          alvoB,
          desenhar,
          janelaDeB: janelaNoPainel(a),
          segundos,
          reduzirMovimento: estado.reduzirMovimento,
        });
      }

      cadeia.desenhar(renderer, null);
      for (const cena of cenas) if (cena.vistaNoQuadro === quadro - 1) cena.saiuDaTela?.();
    },
  };
}
