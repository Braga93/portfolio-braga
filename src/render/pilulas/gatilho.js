// O gatilho do gigante (docs/portfolio/pilulas/Roteiro da entrada.md, "O gatilho"): ele vem sozinho. Quando a luz do
// escolhido apaga e só resta a brasa, a história passa a andar no relógio, role a pessoa ou não: a frase "Abra os
// olhos" clareia, os óculos acendem com ela ainda na tela, e segue a entrada aprovada (scenes/pilulas.js; os tempos,
// em data/secoes.js). Quem para ali não fica preso na brasa, e quem chega depressa vê a frase inteira.
//
// Enquanto isso, a queda é "rolada" por este relógio no último trecho dela, em que só há a brasa ("queda", o
// progresso dela): a imagem é a de lá, e só muda quem a conduz. As pílulas entram na tela em "relogio" 0, e a
// queda acaba por baixo delas: a brasa que se vê ainda é a de lá, e encolhe até o fim.
//
// Quem sobe antes de os óculos acenderem desmancha a história: a frase some, e a queda volta com a rolagem.
// Depois disso, quem para no preto a vê recomeçar pela frase, e quem volta a descer, de onde faz sentido. Com
// o gigante já na tela, quem manda é a saída (saida.js).
//
// Quem já o viu não relê a frase: a história é só um instante de brasa, e o que começa é a volta (volta.js).
//
// "onde" é o lugar da rolagem, em telas depois da ponta de cá da queda: 2, o fim da página; 0, a queda;
// menos que isso, já dentro dela. "relogio" é o da entrada: antes dela, é negativo.

import { PASSAGEM_PARA_AS_PILULAS as PASSAGEM } from '../../data/secoes.js';

const limitar = (x) => Math.min(Math.max(x, 0), 1);

export const GATILHO = {
  de: -0.88, // onde a história começa: 0,912 da queda, a brasa já inteira
  sai: -0.5, // e onde a página tem de estar para ele aparecer: mais para dentro, quem sobe não deixa caminho para a saída
  saiNaVolta: -0.7, // (e para a volta, que apaga mais depressa)
  soBrasa: -0.99, // dali para cima ainda há a luz dele, e a queda volta a ser da rolagem
  acende: 0.904, // o progresso da queda em que a brasa começa a acender: quem para no preto, antes dele, já a tem
  acesa: 0.912, // e em que ela já está inteira
  folga: 0.15, // um toque pequeno para cima não desmancha nada (a mesma da saída)
  volta: 0.1, // quanto se desce para ela seguir
  chega: 0.4, // segundos sem rolar, no preto, um pouco antes do ponto, para ela começar
  quieto: 2, // e para ela recomeçar, depois de ele ir embora
  lida: 0.5, // segundos com a frase inteira na tela: dali em diante, quem volta já a leu
  naVolta: 1, // segundos só com a brasa, sem a frase, para quem já o viu (volta.js): de outra seção, ou parado nela
  corta: 0.35, // segundos que a frase leva para sumir quando a pessoa sobe: a rua reaparece logo atrás dela
  // A brasa encolhe até o tamanho do fim da queda: a parte da queda por segundo, como arranca e como freia.
  encolhe: { passo: 0.07, arranca: 0.25, freia: 0.7 },
};
const COMECO = -PASSAGEM.entra;
const ACENDE = COMECO + PASSAGEM.frase.de; // a frase começa a clarear,
const APAGA = COMECO + PASSAGEM.frase.ate; // e a sumir
const LIDA = PASSAGEM.frase.clareia + GATILHO.lida; // há quanto tempo acesa, para já estar lida
const OLHO = COMECO + PASSAGEM.olho; // os óculos começam a acender
const PRONTO = -1e-3; // o último instante antes de a volta começar

export function criarGatilho() {
  // longe: a rolagem conduz a queda; conta: a história anda; ele: há gigante; quieto: só a brasa, à espera.
  let modo = 'longe';
  let relogio = COMECO;
  let volta = false; // a história que anda é a de quem já o viu: sem a frase, e o "relogio" 0 é o começo da volta
  let acesa = 0; // há quanto tempo a frase está acesa, em segundos,
  let leu = false; // se já ficou inteira na tela,
  let semFrase = false; // e a história que anda não a repete
  let retoma = ACENDE; // de onde a história segue, para quem volta a descer
  let alto = 0; // o ponto mais baixo da página a que se chegou, em telas
  let baixo = 0; // o mais alto desde que ela parou
  let parado = 0; // há quanto tempo não se rola, em segundos
  let ondeAntes = null; // a rolagem do quadro anterior
  let realAntes = 1;
  let queda = 1;
  let passo = 0;
  let subiuDe = 0; // de onde a pessoa começou a subir,
  let sobra = 0; // e quanto a brasa estava adiantada ali
  // queda: o progresso dela; gigante: as pílulas é que estão na tela; volta: e é a volta que começa; frase: ela
  // está acesa; some: em quantos segundos ela apaga; assenta: a página pode ir sozinha para o fim (scripts/scroll.js).
  const diz = { queda: 1, gigante: false, relogio: 0, segura: false, volta: false, frase: false, some: 0, assenta: false };

  function parar(onde, de) {
    modo = 'quieto';
    retoma = de;
    baixo = onde;
    parado = 0;
  }
  function contar(onde, de, pulaAFrase = false) {
    modo = 'conta';
    relogio = de;
    alto = onde;
    semFrase = pulaAFrase;
    acesa = 0;
  }
  // O relógio anda, mas ele (os óculos; na volta, a luz) espera a página sair do fundo da queda. Só um dedo na tela a
  // prende ali, e de lá quem sobe não deixa caminho para a saída: ele sumia num quadro só.
  function correr(dt, onde) {
    const teto = volta ? PRONTO : OLHO;
    const espera = relogio <= teto && onde < (volta ? GATILHO.saiNaVolta : GATILHO.sai);
    relogio = espera ? Math.min(relogio + dt, teto) : relogio + dt;
    diz.segura = espera && relogio === teto;
    if (volta || semFrase || relogio < ACENDE) return;
    acesa += dt;
    if (acesa >= LIDA) leu = true;
  }

  // real: o progresso da queda pela rolagem; saida: a do gigante (saida.js); jaViu: ele já foi visto de mãos
  // abertas nesta visita (volta.js).
  function andar(dt, onde, real, saida, jaViu = false) {
    const { soBrasa, encolhe } = GATILHO;
    const eraOnde = ondeAntes ?? onde;
    const eraReal = ondeAntes === null ? real : realAntes;
    ondeAntes = onde;
    realAntes = real;
    parado = Math.abs(onde - eraOnde) < 1e-4 ? parado + dt : 0;
    diz.segura = false;

    if (modo === 'longe') {
      const espera = onde >= soBrasa && parado > GATILHO.chega;
      if (onde < GATILHO.de && !espera) return null;
      volta = jaViu;
      if (volta) contar(onde, -GATILHO.naVolta);
      else contar(onde, COMECO);
      queda = real;
      passo = dt > 0 ? limitar((real - eraReal) / dt / 0.6) * 0.6 : 0;
    } else if (modo === 'conta') {
      correr(dt, onde);
      alto = Math.max(alto, onde);
      if (relogio > 0) modo = 'ele'; // (dali em diante, quem sobe o faz sair)
      else if (alto - onde > GATILHO.folga || onde < soBrasa) parar(onde, volta ? PRONTO : leu ? 0 : ACENDE);
    } else if (modo === 'ele') {
      // (A frase, que pode passar daqui, some com quem sobe, e não volta no meio.)
      if (!saida.saindo) correr(dt, onde);
      else if (leu) semFrase = true;
      // (Quem já desceu de volta enquanto a brasa reacendia não espera de novo.)
      if (saida.acabou) {
        volta = jaViu;
        parar(onde, volta ? PRONTO : 0);
        baixo = Math.min(onde, saida.baixo);
      } else if (onde < soBrasa) {
        // Um salto para longe: a tela já não é só a brasa.
        modo = 'longe';
        return null;
      }
    } else {
      baixo = Math.min(baixo, onde);
      if (onde < soBrasa) {
        modo = 'longe';
        return null;
      }
      // (Se a brasa apagou enquanto se subia, a volta espera ela acender: começando já, ela só piscava.)
      if (onde - baixo > GATILHO.volta) contar(onde, volta && queda < GATILHO.acesa ? -GATILHO.naVolta : retoma, leu);
      else if (parado > GATILHO.quieto) contar(onde, volta ? -GATILHO.naVolta : ACENDE);
    }

    // A brasa encolhe no relógio enquanto a história anda. Para quem sobe, o que ela se adiantou à rolagem
    // se desfaz no caminho, e já não há nada disso quando o resto da queda aparece.
    if (modo === 'quieto' || saida.saindo) passo = 0;
    else {
      passo += (Math.min(encolhe.passo, (1 - queda) / encolhe.freia) - passo) * (1 - Math.exp(-dt / encolhe.arranca));
      queda = Math.min(queda + passo * dt, 1);
    }
    if (onde < eraOnde) queda = Math.min(queda, real + sobra * limitar((onde - soBrasa) / Math.max(subiuDe - soBrasa, 1e-3)));
    else {
      subiuDe = onde;
      sobra = Math.max(queda - real, 0);
    }

    if (onde >= soBrasa) queda = Math.max(queda, GATILHO.acende);
    diz.queda = queda;
    diz.relogio = relogio;
    diz.gigante = modo === 'ele' || (modo === 'conta' && relogio >= 0);
    diz.volta = volta;
    diz.frase = (modo === 'conta' || modo === 'ele') && !volta && !semFrase && !saida.saindo && relogio >= ACENDE && relogio < APAGA;
    diz.some = modo === 'quieto' || saida.saindo ? GATILHO.corta : PASSAGEM.frase.some;
    diz.assenta = modo !== 'quieto' && !saida.saindo;
    return diz;
  }

  return {
    andar,
    // jaEsta: ele já está na tela, sem ter passado por aqui (com reduzir movimento).
    zerar(jaEsta = false) {
      modo = jaEsta ? 'ele' : 'longe';
      volta = false;
      relogio = jaEsta ? Infinity : COMECO;
      leu = semFrase = false;
      queda = 1;
      ondeAntes = null;
      parado = 0;
    },
  };
}
