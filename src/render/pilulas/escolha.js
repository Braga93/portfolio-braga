// A escolha (docs/portfolio/pilulas/Roteiro da entrada.md, "O clique nas pílulas" e "A pílula que flutua"). Com o mouse numa mão, a
// pílula dela flutua (flutua.js), a cor se espalha na palma, e a outra mão perde luz. No clique, a mão recusada se fecha
// devagar sobre a pílula, com a luz vazando por entre os dedos, e se recolhe; a escolhida larga a mão e vem, enquanto o
// escuro leva o resto, até tomar o espaço. Então apaga, e o site volta ao começo por trás do preto (gerenciador.js e
// scripts/escolha.js). O mouse já conta com a mão ainda abrindo, e quem clica antes de ela abrir é atendido assim que
// ela abre.
//
// O relógio "e" conta do clique (do clique cedo, de quando a mão abre). Quem desiste, nos primeiros segundos, o vê andar
// para trás. Da segunda escolha da visita em diante, tudo é igual na metade do tempo.

import { AnimationClip, AnimationMixer, PropertyBinding } from 'three/webgpu';
import { Mola } from '../animacao/amortecer.js';

const limitar = (x) => Math.min(Math.max(x, 0), 1);
const degrau = (a, b, x) => {
  const q = limitar((x - a) / (b - a));
  return q * q * (3 - 2 * q);
};
// A curva de peso da receita da fluidez: arranca devagar e assenta mais devagar ainda.
const peso = (x) => {
  const v = limitar(x);
  return v * v * v * (20 - 45 * v + 36 * v * v - 10 * v * v * v);
};
const trecho = ([a, b], x) => limitar((x - a) / (b - a));
const vaiEVem = ([vai, volta], x) => peso(trecho(vai, x)) - peso(trecho(volta, x));

export const ESCOLHA = {
  // Os tempos, em segundos desde o clique. "desiste": até aqui dá para voltar atrás; "preto": já não há nada na tela.
  longa: {
    ritmo: 1, // o dos gestos pequenos (o rosto, o mergulho)
    desiste: 2,
    fecha: [0.05, 2.5],
    recolhe: [0.3, 4.4], // a mão que se fecha também se recolhe, e ainda vai quando o escuro a leva
    some: { rubor: [2.35, 3.1], frio: [2.3, 3.35], palma: [2.3, 3.1], pilula: [2.35, 3.35] }, // (a cor some com a pele: sobravam riscos no preto)
    vem: { y: [0, 5.2], x: [0.65, 5.2], z: [0.35, 5.9], segue: [3.2, 6.8], gira: [0.3, 6.4] }, // a pílula: sobe, vem ao meio, cresce, e segue vindo até apagar
    impulso: [0.35, 1.9], // a mão a acompanha na partida
    solta: [0.9, 4], // e depois cede e se afasta
    escuro: [2.2, 4.4],
    resto: [3.1, 4.2], // o que o auge deixa à vista (o fio dos óculos) apaga por último
    junta: [2.7, 4], // a mão vazia se perde
    apaga: [5.5, 6.6], // o escuro passa por ela também
    preto: 6.85,
  },
  curta: {
    ritmo: 1.8,
    desiste: 0.9,
    fecha: [0.05, 1.5],
    recolhe: [0.1, 2.4],
    some: { rubor: [1.2, 1.75], frio: [1.2, 1.9], palma: [1.15, 1.7], pilula: [1.1, 1.75] },
    vem: { y: [0, 2.9], x: [0.3, 3], z: [0.15, 3.3], segue: [1.8, 3.8], gira: [0.15, 3.6] },
    impulso: [0.2, 1.1],
    solta: [0.5, 2.2],
    escuro: [1.1, 2.5],
    resto: [1.6, 2.4],
    junta: [1.4, 2.3],
    apaga: [2.9, 3.6],
    preto: 3.7,
  },
  sobra: 0.22, // o quanto a mão fica aberta no fim (0, o punho): mais fechada, o polegar vira uma bola solta
  mira: { chega: 3, larga: 1.2 }, // Hz: a luz responde ao mouse na hora, e o solta mais devagar (de uma vez, parecia que a sala acendia)
  ergue: { frequencia: 1.5, amortecimento: 0.7 }, // a pílula sobe ao mouse numa mola macia: passa um nada e assenta
  mergulho: [1, 0.3], // no clique, ela cede (segundos, e a parte da altura em que está) antes de largar a mão
  volta: { vezes: 1.1, vira: 0.32 }, // quem desiste vê tudo andar para trás, tantas vezes mais depressa; vira em tantos segundos
  // A escolhida, com o mouse e no clique: quanto a cor dela se alarga, o quanto o cinza cede a mais debaixo dela, e
  // o quanto a cor toma o lugar do cinza (só somada, as pontas saem rosadas).
  acende: { alcance: 2.1, cede: 0.35, palma: 1.3, troca: 0.75 },
  sinal: { quanto: 0.5, sobe: [0, 0.22], desce: [0.3, 2.6] }, // no clique, a luz da escolhida responde na hora
  baixa: { frio: 0.42, palma: 0.55, pilula: 0.72 }, // o que resta da outra
  // A mão que se fecha. O cinza dela volta a subir: o gesto é dela.
  fechando: { L: 0.52, R: 0.64 },
  presa: 1.15, // a cor dentro da mão, sobre a do rubor da entrada
  cedeDentro: 0.65,
  rubor: 0.55, // fechada, a cor sai mais das frestas que da frente dos dedos
  dedos: 3, // no meio do gesto, a luz macia nas costas dos dedos: sem ela, viram tocos pretos
  fresta: 2.2,
  // Quanto ela se recolhe, em metros e graus: um nada no sentido contrário antes de ir, para trás e para baixo.
  pulso: { antes: [0.8, 0.06], recua: 0.17, desce: 0.034, tomba: 6 },
  // A mão que a pílula deixou, em metros e graus; "dedos": o quanto eles se fecham, soltos.
  vazia: { impulso: 0.006, ergue: 2.5, recua: 0.05, desce: 0.018, tomba: 4, dedos: 0.2 },
  // O rosto acompanha o gesto, por pouco: em graus, abaixa e pende para a mão que se fecha; depois segue a
  // pílula que sai da mão, e volta a encarar quem escolheu.
  rosto: { abaixa: 2, pende: 1.5, fecha: [[0.25, 1.9], [1.9, 3.5]], pilula: { abaixa: 3, pende: 1.2, dura: [[0.4, 1.9], [2.1, 3.9]] } },
};

const LADOS = ['R', 'L'];
const daMao = () => ({ alcance: 1, cede: 0, troca: 0, frio: 1, palma: 1, pilula: 1, rubor: 1, cedeDentro: 0, vira: 0, dentro: 0, fresta: 0, ergue: 0 });

// "abertura": o quanto a mão está aberta (0 a 1) quando as pontas dos dedos já andaram a parte "p" do caminho até
// "sobra" (repartirClipe, abaixo).
export function criarEscolha(abertura) {
  const alturas = { R: new Mola(ESCOLHA.ergue), L: new Mola(ESCOLHA.ergue) };
  const solta = { R: 1, L: 1 }; // o quanto os dedos já deixam a pílula subir, com a mão ainda abrindo
  const vem = { x: 0, y: 0, z: 0, segue: 0, gira: 0 };
  const miras = { R: new Mola(), L: new Mola() };
  let apontada = null; // a mão com o mouse (ou o foco do teclado)
  let escolhida = null;
  let pedida = null; // a mão clicada que ainda espera: antes da hora, ou enquanto a primeira se desfaz
  let podia = false;
  let voltando = false;
  let e = 0;
  let passo = 1;
  let vezes = 0; // quantas já se fizeram nesta visita
  let tempos = ESCOLHA.longa;
  // fecha: 0 aberta, 1 o punho; escuro e resto: a travessia (escuro.js); fundo: o cinza da sala; recolhe: a mão que se
  // fecha; solta: a pílula dela passa ao relógio dos dedos; parada: ela já não flutua; vem: o caminho da
  // escolhida (flutua.js), ou null; vazia: a mão que ela deixou, cedendo; rosto e olha: os dois gestos da cabeça.
  const sai = { R: daMao(), L: daMao(), escolhida: null, recusada: null, fecha: 0, solta: 0, parada: 0, escuro: 0, resto: 1, fundo: 1, recolhe: 0, antes: 0, vem: null, impulso: 0, vazia: 0, apaga: 0, rosto: 0, olha: 0 };

  function contar() {
    const E = ESCOLHA;
    for (const lado of LADOS) {
      const m = limitar(miras[lado].valor);
      const o = limitar(miras[lado === 'R' ? 'L' : 'R'].valor);
      const parte = sai[lado];
      parte.alcance = 1 + (E.acende.alcance - 1) * m;
      parte.cede = E.acende.cede * m;
      parte.troca = E.acende.troca * m;
      parte.frio = 1 - (1 - E.baixa.frio) * o;
      parte.palma = (1 + (E.acende.palma - 1) * m) * (1 - (1 - E.baixa.palma) * o);
      parte.pilula = 1 - (1 - E.baixa.pilula) * o;
      parte.rubor = 1;
      parte.cedeDentro = parte.vira = parte.dentro = parte.fresta = 0;
      parte.ergue = alturas[lado].valor * solta[lado];
    }
    sai.fecha = sai.solta = sai.parada = sai.escuro = sai.recolhe = sai.antes = sai.impulso = sai.vazia = sai.apaga = sai.rosto = sai.olha = 0;
    sai.vem = null;
    sai.resto = sai.fundo = 1;
    sai.escolhida = escolhida;
    sai.recusada = escolhida && (escolhida === 'R' ? 'L' : 'R');
    if (!escolhida) return sai;

    const T = tempos;
    const outra = sai[sai.recusada];
    sai.fecha = 1 - abertura(peso(trecho(T.fecha, e)));
    sai.solta = degrau(T.fecha[0], T.fecha[0] + 0.45 * (T.fecha[1] - T.fecha[0]), e);
    sai.parada = degrau(0, 0.5, sai.fecha);
    outra.ergue *= 1 - sai.parada; // (quem muda de ideia com o mouse já nela: a pílula só sobe com a mão aberta)
    sai.recolhe = peso(trecho(T.recolhe, e));
    const [dura, quanto] = E.pulso.antes;
    sai.antes = quanto * Math.sin(Math.PI * degrau(0, dura, e * T.ritmo)) ** 2;
    const f = sai.fecha;
    outra.palma += (E.presa - outra.palma) * degrau(0.2, 0.75, f);
    outra.frio += (E.fechando[sai.recusada] - outra.frio) * degrau(0.05, 0.6, f);
    outra.cedeDentro = E.cedeDentro * degrau(0.3, 0.8, f);
    outra.vira = E.dedos * degrau(0.03, 0.3, f) * (1 - degrau(0.5, 0.75, f));
    outra.dentro = 0.7 * degrau(0.2, 0.55, f);
    outra.fresta = E.fresta * degrau(0.4, 0.75, f);
    outra.rubor = 1 - (1 - E.rubor) * degrau(0.6, 0.95, f);
    outra.rubor *= 1 - degrau(...T.some.rubor, e);
    outra.frio *= 1 - degrau(...T.some.frio, e);
    outra.palma *= 1 - degrau(...T.some.palma, e);
    outra.pilula *= 1 - degrau(...T.some.pilula, e);
    sai.escuro = trecho(T.escuro, e);
    sai.resto = 1 - degrau(...T.resto, e);
    const junta = degrau(...T.junta, e);
    sai.fundo = 1 - junta;

    const ela = sai[escolhida];
    for (const qual in vem) vem[qual] = qual === 'segue' ? degrau(T.vem.segue[0], T.vem.segue[1], e) : peso(trecho(T.vem[qual], e));
    sai.vem = vem;
    sai.vazia = peso(trecho(T.solta, e));
    sai.impulso = Math.sin(Math.PI * degrau(...T.impulso, e)) ** 2;
    const [cede, quantoCede] = E.mergulho;
    ela.ergue *= 1 - quantoCede * Math.sin(Math.PI * degrau(0, cede, e * T.ritmo)) ** 2;
    sai.rosto = vaiEVem(E.rosto.fecha, e * T.ritmo);
    sai.olha = vaiEVem(E.rosto.pilula.dura, e * T.ritmo);
    const sinal = 1 + E.sinal.quanto * degrau(...E.sinal.sobe, e) * (1 - degrau(...E.sinal.desce, e));
    ela.frio *= 1 - junta;
    ela.palma *= sinal * (1 - junta);
    ela.pilula *= sinal;
    sai.apaga = trecho(T.apaga, e);
    return sai;
  }

  function comecar(lado) {
    escolhida = lado;
    voltando = false;
    e = 0;
    passo = 1;
    tempos = vezes > 0 ? ESCOLHA.curta : ESCOLHA.longa;
  }

  return {
    // pode: as duas mãos estão à vista, e o mouse já conta; escolhe: já dá para escolher (quem clica antes disso é
    // atendido assim que der); deixa: o quanto cada mão já abriu para a pílula. null: ninguém aponta nem escolheu, e nada
    // muda na cena.
    andar(dt, pode, escolhe = pode, deixa = null) {
      podia = pode;
      solta.R = deixa?.R ?? 1;
      solta.L = deixa?.L ?? 1;
      if (!escolhida && pedida && escolhe) {
        comecar(pedida);
        pedida = null;
      }
      if (!pode && !escolhida) pedida = null;
      if (escolhida) {
        passo += ((voltando ? -ESCOLHA.volta.vezes : 1) - passo) * (1 - Math.exp(-dt / ESCOLHA.volta.vira));
        e = Math.min(e + passo * dt, tempos.preto);
        if (e <= 0 && voltando) {
          escolhida = null;
          voltando = false;
          e = 0;
          if (pedida && escolhe) comecar(pedida);
          pedida = null;
        }
      }
      const vale = escolhida && !voltando ? escolhida : pode || escolhida ? (pedida ?? apontada) : null;
      let alguma = escolhida !== null;
      for (const lado of LADOS) {
        const meta = vale === lado ? 1 : 0;
        const mola = miras[lado];
        mola.w = 2 * Math.PI * (meta > 0 ? ESCOLHA.mira.chega : ESCOLHA.mira.larga);
        mola.passo(meta, dt);
        if (meta === 0 && mola.valor < 1e-3 && Math.abs(mola.velocidade) < 1e-2) mola.fixar(0);
        if (mola.valor > 0) alguma = true;
        const altura = alturas[lado];
        altura.passo(meta, dt);
        if (meta === 0 && Math.abs(altura.valor) < 1e-3 && Math.abs(altura.velocidade) < 1e-2) altura.fixar(0);
        if (altura.valor !== 0) alguma = true;
      }
      return alguma ? contar() : null;
    },
    apontar(lado) {
      apontada = lado;
    },
    escolher(lado) {
      if (escolhida ? voltando : podia) pedida = lado;
    },
    // Sem "deTodoJeito", só no começo: depois, a escolha está feita.
    desistir(deTodoJeito = false) {
      pedida = null;
      if (escolhida && (deTodoJeito || e < tempos.desiste)) voltando = true;
    },
    // null; 'indo', ainda dá para desistir (ou já se desistiu); 'firme'; 'preto', a página já pode ir ao começo.
    get fase() {
      if (!escolhida) return pedida ? 'indo' : null;
      if (e >= tempos.preto) return 'preto';
      return voltando || e < tempos.desiste ? 'indo' : 'firme';
    },
    // Alguém aponta ou escolheu: o escuro da espera aguarda (escuro.js).
    get ocupada() {
      return escolhida !== null || (podia && (pedida ?? apontada) !== null);
    },
    acabar() {
      vezes += 1;
      this.zerar();
    },
    zerar() {
      escolhida = apontada = pedida = null;
      voltando = podia = false;
      e = 0;
      miras.R.fixar(0);
      miras.L.fixar(0);
      alturas.R.fixar(0);
      alturas.L.fixar(0);
    },
    esquecer() {
      vezes = 0;
      this.zerar();
    },
    // ?debug: prende um momento, { lado, e }.
    prender(lado, instante) {
      tempos = ESCOLHA.longa;
      passo = 1;
      escolhida = lado;
      e = instante;
      miras[lado].fixar(1);
      alturas[lado].fixar(1);
      alturas[lado === 'R' ? 'L' : 'R'].fixar(0);
      miras[lado === 'R' ? 'L' : 'R'].fixar(0);
      solta.R = solta.L = 1;
      return contar();
    },
  };
}

// O clipe da entrada repartido: a cabeça e cada mão andam cada uma no seu relógio.
//
// Os dedos do clipe já trazem a freada deles (60 formas, a passo desigual). Guiar o fechar pela forma dava meio
// segundo parado, o pico tarde e uma parada seca: aqui ele é guiado pelo caminho que as pontas dos dedos andam.
export function repartirClipe(raiz, clipe, partes) {
  const deQuem = (trilha) => {
    const { nodeName } = PropertyBinding.parseTrackName(trilha.name);
    for (let o = PropertyBinding.findNode(raiz, nodeName); o; o = o.parent) {
      for (const nome in partes) if (partes[nome].includes(o)) return nome;
    }
    return 'cabeca';
  };
  const trilhas = { cabeca: [] };
  for (const nome in partes) trilhas[nome] = [];
  for (const trilha of clipe.tracks) trilhas[deQuem(trilha)].push(trilha);
  const andam = {};
  const curvas = {};
  for (const nome in trilhas) {
    const misturador = new AnimationMixer(raiz);
    misturador.clipAction(new AnimationClip(nome, clipe.duration, trilhas[nome])).play();
    andam[nome] = misturador;
    const dedos = trilhas[nome].find((trilha) => trilha.name.endsWith('morphTargetInfluences'));
    if (!dedos) continue;
    // De cada chave, [o instante, o quanto a mão está aberta].
    const formas = dedos.values.length / dedos.times.length;
    curvas[nome] = Array.from(dedos.times, (t, i) => {
      let a = 0;
      for (let k = 0; k < formas; k += 1) a += dedos.values[i * formas + k] * (k + 1);
      return [t, limitar(a / formas)];
    });
  }
  return {
    // "outras": o instante de cada mão que não está no da entrada.
    ir(t, outras) {
      for (const nome in andam) andam[nome].setTime(outras?.[nome] ?? t);
    },
    // Em que instante do clipe a mão está aberta "a".
    abertaEm(nome, a) {
      const c = curvas[nome];
      let i = c.length - 1;
      while (i > 0 && c[i - 1][1] >= a) i -= 1;
      if (i === 0) return c[0][0];
      const [t0, a0] = c[i - 1];
      const [t1, a1] = c[i];
      return t0 + ((t1 - t0) * (a - a0)) / Math.max(a1 - a0, 1e-6);
    },
  };
}

// O quanto a mão está aberta quando as pontas dos dedos já andaram a parte "p" do caminho, da mão aberta até
// "sobra". As pontas são os pontos da malha que mais andam.
export function caminhoDosDedos(geometria, sobra) {
  const formas = geometria.morphAttributes.position;
  const n = formas.length;
  const total = formas[n - 1].count;
  const longe = Array.from({ length: total }, (_, i) => [Math.hypot(formas[n - 1].getX(i), formas[n - 1].getY(i), formas[n - 1].getZ(i)), i]);
  const pontas = longe.sort((a, b) => b[0] - a[0]).slice(0, Math.ceil(total * 0.12));
  const andado = [0];
  for (let k = 0; k < n; k += 1) {
    let soma = 0;
    for (const [, i] of pontas) {
      const de = k > 0 ? [formas[k - 1].getX(i), formas[k - 1].getY(i), formas[k - 1].getZ(i)] : [0, 0, 0];
      soma += Math.hypot(formas[k].getX(i) - de[0], formas[k].getY(i) - de[1], formas[k].getZ(i) - de[2]);
    }
    andado.push(andado[k] + soma);
  }
  const em = (a) => {
    const k = Math.min(Math.floor(a * n), n - 1);
    return andado[k] + (andado[k + 1] - andado[k]) * (a * n - k);
  };
  const [de, ate] = [em(1), em(sobra)];
  return (p) => {
    if (p <= 0) return 1;
    const alvo = de + (ate - de) * p;
    let k = n - 1;
    while (k > 0 && andado[k] > alvo) k -= 1;
    return Math.max((k + (alvo - andado[k]) / Math.max(andado[k + 1] - andado[k], 1e-9)) / n, sobra);
  };
}
