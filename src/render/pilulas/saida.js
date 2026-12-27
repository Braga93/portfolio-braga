// A saída do gigante (docs/portfolio/pilulas/Roteiro da entrada.md, "A saída, rolando para cima"): quem sobe vê o
// escuro levar o gigante. É o escuro que passa na espera (escuro.js), mais rápido, e que desta vez não solta
// a luz de volta: some a sala, a mão azul, o rosto e a mão vermelha; as pílulas apagam por último; e, depois
// de um instante de preto, a brasa da queda acende no lugar dela. A última imagem daqui é a do fim da queda.
//
// Anda no relógio, e a rolagem só apressa: quanto mais perto da queda, mais adiantada ela tem de estar, e por
// mais rápido que se role nada corta. O fim da queda é quase uma tela só com a brasa: se ele ainda não acabou
// de apagar quando se chega lá, as pílulas seguram a tela mais um pouco, e ninguém nota. Um toque pequeno para
// cima não desfaz nada (a folga). Quem volta a descer antes do preto vê o escuro recuar. E quem sobe quando só
// há a brasa e os óculos acendendo, ou enquanto a luz volta (volta.js), vê isso andar para trás, até a brasa da
// queda. Quando só resta a brasa ("acabou"), quem conduz volta a ser o gatilho (gatilho.js), que também recomeça
// a história: a entrada, ou a volta.
//
// "onde" é o lugar da rolagem, em telas depois da ponta de cá da queda: 2, o fim da página; 0, a queda;
// menos que isso, já dentro dela.

const limitar = (x) => Math.min(Math.max(x, 0), 1);
const degrau = (a, b, x) => {
  const q = limitar((x - a) / (b - a));
  return q * q * (3 - 2 * q);
};

export const SAIDA = {
  // Um toque pequeno para cima não o faz sair, em telas. Bem dentro da queda, menos: ali ainda só há a brasa e a frase
  // (gatilho.js), e a rua volta em "fundo".
  folga: 0.15,
  fundo: -0.99,
  volta: 0.1, // quanto se desce, em telas, para ele voltar (nunca mais do que se subiu para ele sair)
  acaba: -0.4, // onde tudo já acabou, em telas: dentro da queda, que ali só tem a brasa
  soBrasa: -0.97, // até onde isso vale, para quem sai já de dentro dela,
  caminho: 0.6, // que precisa de pelo menos isto, em telas
  // O mais depressa que o escuro anda, em segundos por segundo, enquanto houver caminho até "soBrasa": quem subia de
  // perto da queda via os óculos apagarem num quadro ou dois.
  corre: 8,
  // A pressa pesa mais perto da queda (o caminho andado, elevado a isto): numa rolada comum o escuro vai no
  // passo dele. Com a pressa por igual, o rosto apagava em 0,3 s, como um botão de luz.
  tarde: 1.6,
  // Os tempos, em segundos desde que ela começa.
  cobre: 3.1, // o escuro atravessa: a mão azul, o rosto, a mão vermelha
  // O resto do rosto com o fio dos óculos, a pílula azul e a vermelha, a última luz; e o cinza da sala.
  apaga: { resto: [1.95, 2.9], L: [2.1, 3.1], R: [2.4, 3.4], fundo: [2.9, 3.65] },
  brasa: [3.65, 4.85], // depois de um instante de preto
  recua: 1.25, // a pressa do escuro quando ele volta atrás
  freia: 0.1, // a entrada ainda anda isto, em segundos, antes de voltar
  fecha: 1.6, // a pressa da entrada andando para trás
};
const DURA = SAIDA.brasa[1];
const PRETO = SAIDA.brasa[0];

export function criarSaida() {
  // O trecho do relógio que, para quem sobe nele, só anda para trás: na entrada, de quando só há a brasa da queda a
  // quando a cabeça começa a se mexer (a frase, que ainda pode estar na tela, é o gatilho que apaga); na volta
  // (volta.js), ela inteira. Vale o de quando se sobe. E o freio, para nada apagar num quadro só: "corre", o
  // mais depressa que ele anda para trás, em segundos por segundo; o que faltar se gasta até o ponto "ate" da queda,
  // que ali ainda só tem a brasa.
  let soBrasa = 0;
  let desfaz = 0;
  let corre = 0;
  let ate = 0;
  let ondeAntes = 0;
  let modo = null; // null: ele está presente; 'leva': o escuro; 'fecha': a entrada, ou a volta, para trás
  let alto = -Infinity; // o ponto mais baixo da página a que se chegou, em telas
  let baixo = 0; // o mais alto desde que a saída começou
  let voltando = false;
  let volta = SAIDA.volta;
  let q = 0; // o relógio da saída
  let relogio = 0; // o da entrada, quando ela anda para trás
  let passo = 1; // a velocidade dele
  let partiu = { onde: 0, acaba: SAIDA.acaba, q: 0, relogio: 0 };
  const sai = { cobre: 0, resto: 1, fundo: 1, pilulas: { L: 1, R: 1 }, brasa: null, relogio: null, recomeca: false, acabou: false };

  function partir(onde) {
    voltando = false;
    partiu = { onde, acaba: Math.max(Math.min(SAIDA.acaba, onde - SAIDA.caminho), SAIDA.soBrasa), q, relogio };
    baixo = onde;
  }

  // A parte do que falta apagar que cabe a este quadro, para chegar ao ponto "fim" sem nada na tela.
  const doCaminho = (onde, eraOnde, fim) => (onde > fim ? limitar((eraOnde - onde) / (eraOnde - fim)) : 1);

  function dizer() {
    const leva = modo === 'leva';
    const { apaga } = SAIDA;
    sai.brasa = leva && q > PRETO ? limitar((q - PRETO) / (DURA - PRETO)) : null; // (no PRETO em si, ainda nada)
    const escuro = leva && sai.brasa === null;
    sai.cobre = escuro ? limitar(q / SAIDA.cobre) : 0;
    sai.resto = escuro ? 1 - degrau(...apaga.resto, q) : 1;
    sai.fundo = leva ? 1 - degrau(...apaga.fundo, q) : 1;
    sai.pilulas.L = escuro ? 1 - degrau(...apaga.L, q) : 1;
    sai.pilulas.R = escuro ? 1 - degrau(...apaga.R, q) : 1;
    sai.relogio = modo === 'fecha' ? relogio : null;
    // Só resta a brasa: dali em diante, quem conduz é o gatilho (gatilho.js).
    sai.acabou = (leva && q >= DURA) || (modo === 'fecha' && passo < 0 && relogio <= soBrasa);
    return sai;
  }

  function zerar() {
    modo = null;
    alto = -Infinity;
    baixo = q = 0;
    voltando = false;
    sai.recomeca = false;
    dizer();
  }

  // correu: o relógio da entrada; trecho: [soBrasa, desfaz, corre, ate]; temBrasa: a queda já entregou a brasa
  // dela (sem ela, espera no preto).
  function andar(dt, onde, correu, trecho, temBrasa) {
    sai.recomeca = false;
    const eraOnde = ondeAntes;
    ondeAntes = onde;
    if (modo === null) {
      [soBrasa, desfaz, corre, ate] = trecho;
      // Só com a brasa da queda na tela, não há o que apagar.
      alto = correu <= soBrasa ? onde : Math.max(alto, onde);
      if (correu <= soBrasa || alto - onde <= Math.min(SAIDA.folga, (alto - SAIDA.fundo) * 0.8)) return dizer();
      modo = correu < desfaz ? 'fecha' : 'leva';
      q = 0;
      relogio = correu;
      passo = 1;
      volta = Math.min(SAIDA.volta, Math.max((alto - onde) * 0.9, 0.02));
      partir(onde);
    }
    baixo = Math.min(baixo, onde);
    // A pressa: a parte do caminho até a queda que já se andou.
    const pressa = voltando ? 0 : limitar((partiu.onde - onde) / Math.max(partiu.onde - partiu.acaba, 1e-3)) ** SAIDA.tarde;
    // (Dentro da queda não se volta atrás: ele acaba de apagar.)
    const desceu = onde > 0 && onde - baixo > volta;

    if (modo === 'fecha') {
      if (desceu) {
        // A entrada segue de onde ficou.
        modo = null;
        alto = onde;
        sai.recomeca = true;
        dizer();
        sai.relogio = relogio;
        return sai;
      }
      passo += (-SAIDA.fecha - passo) * (1 - Math.exp(-dt / 0.15));
      // (Ele freia antes de voltar: por isso o teto da pressa parte de um pouco adiante.)
      const teto = partiu.relogio + SAIDA.freia;
      if (relogio > soBrasa) {
        const pede = Math.min(relogio + passo * dt, teto + (soBrasa - teto) * pressa);
        relogio = Math.max(pede, relogio - Math.max(corre * dt, (relogio - soBrasa) * doCaminho(onde, eraOnde, ate)), soBrasa);
      }
      return dizer();
    }

    if (voltando) {
      alto = Math.max(alto, onde);
      if (onde <= 0 || alto - onde > volta) partir(onde);
      else {
        q = Math.max(q - dt * SAIDA.recua, 0);
        if (q === 0) {
          modo = null;
          alto = onde;
        }
        return dizer();
      }
    } else if (desceu && q <= PRETO) {
      voltando = true;
      alto = onde;
      return dizer();
    }
    const pede = Math.max(q + dt, partiu.q + (DURA - partiu.q) * pressa);
    const cabe = q + Math.max(SAIDA.corre * dt, (DURA - q) * doCaminho(onde, eraOnde, SAIDA.soBrasa));
    q = Math.min(pede, cabe, temBrasa ? DURA : PRETO);
    return dizer();
  }

  return {
    andar,
    zerar,
    get saindo() {
      return modo !== null;
    },
    get acabou() {
      return sai.acabou;
    },
    // O ponto mais alto da página a que se subiu, em telas.
    get baixo() {
      return baixo;
    },
  };
}
