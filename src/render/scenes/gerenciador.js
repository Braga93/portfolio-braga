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
import { criarEnsaioQueda } from './ensaio-queda.js';
import { criarEntradaNaCena, criarSaidaNaCena } from '../transicoes/na-cena.js';
import { criarDespertar } from '../transicoes/despertar.js';
import { criarChao } from '../transicoes/chao.js';
import { criarMistura } from '../transicoes/mistura.js';
import { MARGEM, ajustarMargem, ehCelular } from '../pos/lente.js';
import { criarCadeia, lerGrade } from '../pos/cadeia.js';
import { paletaDaSecao } from '../../data/cores.js';
import { criarRastro } from '../pos/rastro.js';
import { SECOES } from '../../data/secoes.js';

const CENAS = {
  hero: criarHero,
  projetos: criarProjetos,
  corredor: criarCorredor,
  queda: criarQueda,
  pilulas: criarPilulas,
};

// Ensaios (?ensaio na URL): trocam a cena da seção por uma versão de teste,
// sem mexer na de verdade.
const ENSAIOS = {
  queda: criarEnsaioQueda,
};

// Chave: "seção que sai>seção que entra".
const TRANSICOES = {
  'hero>projetos': criarEntradaNaCena,
  'projetos>corredor': criarSaidaNaCena,
  'corredor>queda': criarChao,
  'queda>pilulas': criarDespertar,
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
  // suavizam as bordas como o antialias da tela.
  return new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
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
export function criarGerenciador(nomes, recursos = {}, cores = {}, { ensaio = false } = {}) {
  const alvoA = criarAlvo();
  const alvoB = criarAlvo();
  const alvoTela = criarAlvo();
  const texturas = { texA: alvoA.texture, texB: alvoB.texture };
  const rastro = criarRastro();
  const cadeia = criarCadeia(alvoTela.texture, rastro);

  const lista = nomes.length ? nomes : ['sem-secoes'];
  const cenas = lista.map((nome) => {
    const fabrica = (ensaio && ENSAIOS[nome]) || CENAS[nome];
    if (!fabrica) console.warn(`[render] seção "${nome}" sem cena; usando a reserva`);
    return { nome, ...(fabrica ?? criarReserva)({ anterior: alvoA.texture, seguinte: alvoB.texture, recursos, ensaio }) };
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
  let celular = false;
  let segundosAntes = null;

  // A paleta de cada cena e a correção de cor que vem com ela.
  const GRADE_NEUTRA = lerGrade({});
  function pintar(cena, nomePaleta) {
    const paleta = paletaDaSecao(cena.nome, nomePaleta);
    cena.paleta = paleta?.nome ?? null;
    cena.grade = paleta ? lerGrade(paleta.grade) : GRADE_NEUTRA;
    if (paleta) cena.pintar?.(paleta);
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

  function preparar(cena, progresso, segundos, estado, transicao = {}) {
    cena.posicionar(cena.camera, progresso);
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

  // Desenha uma cena numa textura de apoio, ou na tela com alvo null.
  // Depois volta para a tela, onde as transições compõem a imagem final.
  function desenhar(cena, alvo) {
    renderizador.setRenderTarget(alvo ?? alvoTela);
    renderizador.render(cena.cena, cena.camera);
    renderizador.setRenderTarget(alvoTela);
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
      cenas.forEach((cena) => cena.reiniciarIntro?.());
    },

    // Um clique na tela (x e y de -1 a 1, y para cima): a cena na tela diz o
    // que foi clicado (hoje, o projeto de frente; -1 = nada).
    clicar(x, y) {
      if (!ultimoScroll) return -1;
      const { indice, t } = lerPosicao(ultimoScroll, cenas.length);
      if (t > 0) return -1;
      return cenas[indice].clicar?.(x, y) ?? -1;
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
      // pesar (a lente e o filtro de TV já suavizam a imagem).
      const densidade = Math.min(pixelRatio, 1.5);
      const w = Math.round(largura * densidade * MARGEM.x);
      const h = ajustarMargem(Math.round(altura * densidade), aspecto, celular);
      ajustarJanelas();
      cenas.forEach(({ camera }) => {
        camera.aspect = aspecto;
        camera.updateProjectionMatrix();
      });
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
    // aoProgredir(fração de 0 a 1), uma vez por cena compilada.
    async compilar(renderer, aoProgredir = () => {}) {
      const alvoCompilar = criarAlvo();
      renderer.setRenderTarget(alvoCompilar);
      for (const [i, { cena, camera }] of cenas.entries()) {
        await renderer.compileAsync(cena, camera);
        aoProgredir((i + 1) / cenas.length);
      }
      renderer.setRenderTarget(null);
      alvoCompilar.dispose();
      // O que as cenas assam uma vez na GPU, como o atlas das sombras do
      // corredor, fica pronto aqui.
      cenas.forEach((cena) => cena.aquecer?.(renderer));
      // O passo do clarão da queda só liga no primeiro clarão: o shader dele
      // fica pronto aqui, para não travar a rolagem na hora.
      cadeia.aquecer(renderer);
    },

    // Para o painel ?debug, para a captura de quadros e, na B4, para as cenas
    // que reagem ao rastro do mouse.
    cadeia,
    rastro,

    desenhar(renderer, segundos, estado) {
      renderizador = renderer;
      rastro.atualizar(renderer, estado.ponteiro, segundos);
      const { scroll } = estado;
      ultimoScroll = scroll;
      const { indice, t } = lerPosicao(scroll, cenas.length);
      const a = cenas[indice];
      // O cursor na imagem do hero, quando ele é painel do carrossel (a cena
      // que o mostra diz onde, pelo quadro anterior dela): na passagem do hero
      // para os projetos, o hero é a cena que sai.
      if (t > 0) a.apontarNoPainel?.(cenas[indice + 1]?.apontarHero?.(estado.ponteiro) ?? null);
      else a.apontarNoPainel?.(null);
      preparar(a, scroll.progressoSecoes[indice] ?? 0, segundos, estado, t > 0 ? { saida: t } : {});

      cadeia.ajustarCor(a.grade, cenas[indice + 1]?.grade ?? a.grade, t);
      const indiceCortina = cenas.findIndex(({ nome }) => nome === ESTATICA.cena);
      const topoCortina = scroll.toposTelas?.[indiceCortina];
      let estatica = 1;
      if (topoCortina !== undefined && scroll.telas !== undefined) {
        const x = Math.min(Math.abs(scroll.telas - (topoCortina - TRANSICAO_DA_CORTINA / 2)) / ESTATICA.alcance, 1);
        estatica = 1 + (ESTATICA.pico - 1) * (1 - x * x * (3 - 2 * x));
      }
      // A lente e a vinheta seguem o carrossel.
      const dt = segundosAntes === null ? 0 : Math.min(Math.max(segundos - segundosAntes, 0), 0.1);
      segundosAntes = segundos;
      const noCarrossel = indice === indiceCarrossel || (indice === indiceCarrossel - 1 && t > 0);
      const carrossel = noCarrossel ? cenas[indiceCarrossel].lente : null;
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
      });
      // O clarão marcado da cena na tela (só a queda tem): os dois tons.
      cadeia.ajustarClarao(a.clarao ?? null);
      // A luz da cena na tela (só a queda tem: a dele): os raios.
      cadeia.ajustarLuz(a.luz ?? null);
      // As silhuetas da cena na tela (só a queda tem): o recorte delas.
      cadeia.ajustarRecorte(a.recorte?.ligado ?? false);
      cadeia.ajustarTV(segundos, estado.reduzirMovimento, { estatica, carrossel: 1 - Math.min(aberto, 1), dt });

      if (t <= 0) {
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
          preparar(seguinte, 0, segundos, estado);
          desenhar(seguinte, alvoB);
        }
        desenhar(a, null);
      } else {
        const b = cenas[indice + 1];
        preparar(b, scroll.progressoSecoes[indice + 1] ?? 0, segundos, estado, { entrada: t });
        descricao = `${transicoes[indice].nome}  t ${t.toFixed(2)}`;
        renderer.setRenderTarget(alvoTela);
        transicoes[indice].compor(renderer, t, {
          a,
          b,
          alvoA,
          alvoB,
          desenhar,
          segundos,
          reduzirMovimento: estado.reduzirMovimento,
        });
      }

      cadeia.desenhar(renderer, null);
    },
  };
}
