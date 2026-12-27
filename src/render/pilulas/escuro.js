// O escuro que passa (docs/portfolio/pilulas/Roteiro da entrada.md, "O escuro passa por ele", aprovado pelo Braga em
// filme em 2026-12-22): na espera, o escuro atravessa a sala devagar, da direita para a esquerda, com uma
// borda larga e macia, e a luz volta pelo mesmo lado. No auge sobram as duas pílulas, a cor delas nas palmas,
// um fio da armação dos óculos e um resto do rosto. Nada nele se mexe por causa disso; não se diz o que o causa.
//
// Uma conta fechada no relógio da espera (o mesmo instante dá a mesma imagem; quem aponta uma mão atrasa esse relógio:
// criarEsperaDoEscuro) e outra na placa, sem textura.
// "t" é o ponto da tela de verdade, de -1 a 1 nos dois lados, como em sala.js.

import { abs, clamp, float, mix, smoothstep, uniform } from 'three/tsl';
import { sortearEm } from '../animacao/ruido.js';

export const ESCURO = {
  comeca: 2, // segundos depois da oferta pronta; a borda vem de fora da tela, e o primeiro canto baixa aos 4
  cruza: 22, // o tempo que uma borda leva de fora a fora
  atras: 13, // a luz volta este tanto depois de o escuro entrar: o auge, só com as pílulas, dura uns 4 s
  descansa: 48, // em média; à vista, de 40 a 70
  varia: 7.5,
  meia: { sala: 0.6, rosto: 0.2, maos: 0.44 }, // meia largura da borda (em t)
  // No rosto a sombra anda mais devagar, em volta do meio dele: a cabeça é funda, e assim se vê o escuro
  // atravessá-la, de um lado para o outro. Na medida das mãos, o rosto baixava por igual, como um botão de luz.
  // Ela chega um nada depois do ponto dele na tela (atrasa), entre uma mão e a outra, sem parada no caminho.
  rosto: { meio: 0.063, estica: 1.8, atrasa: 0.05 },
  inclina: 0.14, // o alto escurece um pouco antes: é de lá que a luz vem
  canto: 1.25, // até onde a tela mostra: no computador a lente passa de 1 (pos/lente.js)
  // O que resta no auge. Um fio de luz no rosto segura os óculos: sem ele, pareciam flutuar. O fio da
  // armação só guarda a luz que tem: acima de 1, acendia quando tudo escurecia.
  resta: { sala: 0.05, rosto: 0.26, armacao: 0.16, fio: 1, lente: 0.25, maos: 0.14 },
  lentes: 0.4, // o quanto o preto das lentes cede: num fundo já preto, viravam dois recortes
};

// De onde as bordas saem, à direita, e aonde chegam, à esquerda: fora da tela, com a borda mais larga inteira.
const FORA = ESCURO.canto * (1 + ESCURO.inclina) + ESCURO.meia.sala + 0.02;
// Fora da passagem elas ficam bem longe: na entrada a cabeça enche a tela, e a conta esticada do rosto
// alcançaria a borda parada em FORA.
const LONGE = 9;
const PASSAGEM = ESCURO.cruza + ESCURO.atras;
const PERIODO = PASSAGEM + ESCURO.descansa;

// Onde estão as duas bordas: a que cobre e a que solta a luz de volta.
const aQueCobre = uniform(LONGE);
const aQueSolta = uniform(LONGE);
const pesoDaEspera = uniform(1); // o que resta do escuro da espera quando alguém põe o mouse numa mão
// A da saída (saida.js), que cobre e não solta, e quanto ainda resta do que o auge deixa à vista: na saída,
// isso também se apaga.
const aQueLeva = uniform(LONGE);
const doAuge = uniform(1);
// Na volta (volta.js), a mesma borda ao contrário (1): ela traz a luz de um preto inteiro. Uma conta só, de
// propósito: com mais uma aqui, a reserva WebGL passava de 2 minutos sem acabar de carregar.
const aoContrario = uniform(0);

// Sai e chega de leve, com o meio por igual: quem passa é enorme e não acelera.
const anda = (u) => {
  const v = Math.min(Math.max(u, 0), 1);
  return 0.8 * v + 0.2 * v * v * (3 - 2 * v);
};

// Quando começa a passagem de número k.
const comecoDe = (k) => ESCURO.comeca + k * PERIODO + (k > 0 ? ESCURO.varia * (2 * sortearEm(k, 53) - 1) : 0);

// Põe as bordas no lugar, "e" segundos depois da oferta pronta. Sem número (reduzir movimento), sem escuro.
export function passarOEscuro(e) {
  aQueCobre.value = aQueSolta.value = LONGE;
  if (!Number.isFinite(e) || e <= ESCURO.comeca) return;
  let k = Math.floor((e - ESCURO.comeca) / PERIODO + 0.5);
  if (e < comecoDe(k)) k -= 1;
  const q = e - comecoDe(Math.max(k, 0));
  if (q >= PASSAGEM) return;
  aQueCobre.value = FORA * (1 - 2 * anda(q / ESCURO.cruza));
  aQueSolta.value = FORA * (1 - 2 * anda((q - ESCURO.atras) / ESCURO.cruza));
}

// O escuro da saída: "u", de 0 a 1, a travessia; "resto", o que ainda resta do auge. Ele é mais rápido que o
// da espera, e por isso o rosto se estica mais: a sombra leva quase 1 s nele, de um lado ao outro. No começo da
// entrada a cabeça enche a tela, e a conta esticada fica dentro do caminho da borda ("ate").
// A borda sai de mais perto da tela, na sala é menos larga, e chega já andando ("chega" do caminho, com o tempo
// "em"): quem rola para cima vê logo que algo mudou.
const NA_SAIDA = { fora: 1.86, sala: 0.42, estica: 3.2, ate: [-1.6, 1.4], chega: 0.13, em: 0.05 };
export function levarAoEscuro(u, resto) {
  const { fora, chega, em } = NA_SAIDA;
  aQueLeva.value = u > 0 ? fora * (1 - 2 * ((1 - chega) * anda(u) + chega * (1 - Math.exp(-u / em)))) : LONGE;
  doAuge.value = resto;
}

// A luz da volta, no lugar do escuro da saída (depois de levarAoEscuro): "u", de 0 a 1, a travessia; null, fora
// dela. Também chega já andando, e no meio da tela vai devagar: mais de 1 s da mão azul à vermelha, com o rosto
// entre as duas.
const NA_VOLTA = { de: 1.5, ate: -1.9, chega: 0.25, em: 0.05 };
export function trazerALuz(u) {
  aoContrario.value = u === null ? 0 : 1;
  if (u === null) return;
  const { de, ate, chega, em } = NA_VOLTA;
  aQueLeva.value = u > 0 ? de + (ate - de) * ((1 - chega) * u + chega * (1 - Math.exp(-u / em))) : LONGE;
  doAuge.value = 0;
}
// O quanto dela já chegou a uma mão, num ponto da tela: a conta da placa, aqui.
export function luzNaMao(x, y) {
  const { maos } = ESCURO.meia;
  const q = Math.min(Math.max((x + y * ESCURO.inclina - aQueLeva.value + maos) / (2 * maos), 0), 1);
  return q * q * (3 - 2 * q);
}

// Os dois escuros num ponto da tela, de 0 a 1: o da espera e o da saída (ou da volta); "plano": 'sala', 'rosto'
// ou 'maos'.
const escurosAqui = (t, plano) => {
  const naTela = t.x.add(t.y.mul(ESCURO.inclina));
  const { meio, estica, atrasa } = ESCURO.rosto;
  const s = plano === 'rosto' ? naTela.sub(meio).mul(estica).add(meio - atrasa) : naTela;
  const meia = ESCURO.meia[plano];
  const cobre = smoothstep(aQueCobre.sub(meia), aQueCobre.add(meia), s);
  const solta = smoothstep(aQueSolta.sub(meia), aQueSolta.add(meia), s);
  const { estica: mais, ate, sala } = NA_SAIDA;
  const borda = plano === 'sala' ? sala : meia;
  const naSaida = plano === 'rosto' ? clamp(naTela.sub(meio).mul(mais).add(meio - atrasa), ate[0], ate[1]) : naTela;
  return {
    espera: cobre.mul(float(1).sub(solta)).mul(pesoDaEspera),
    saida: abs(aoContrario.sub(smoothstep(aQueLeva.sub(borda), aQueLeva.add(borda), naSaida))),
  };
};
// Do que há sem escuro ao que o auge deixa: na espera ele fica, na saída ele se apaga.
const entre = (t, plano, auge) => {
  const { espera, saida } = escurosAqui(t, plano);
  return mix(mix(float(1), auge, espera), auge.mul(doAuge), saida);
};

// O quanto resta da luz: na sala, nas mãos, e nas partes do rosto ('rosto', 'lente').
export const restaDaLuz = (t, parte) => entre(t, parte === 'lente' ? 'rosto' : parte, float(ESCURO.resta[parte]));

// O quanto resta do preto das lentes, e do corpo do rosto e das mãos: este só se perde na saída (e na volta).
export const restaDoPreto = (t) => entre(t, 'rosto', float(1 - ESCURO.lentes));
export const restaDoCorpo = (t, plano) => {
  const { saida } = escurosAqui(t, plano);
  return mix(float(1), doAuge, saida);
};

// A armação: o fio de cima guarda mais luz, e mais do lado de onde ela vem; o toco da haste, que sem o
// rosto em volta parecia um pedaço quebrado, some ("lado" e "acima" em alturas da cabeça, do meio dela).
export const restaNaArmacao = (t, lado, acima) => {
  const { armacao, fio } = ESCURO.resta;
  const noFio = smoothstep(-0.235, -0.19, acima).mul(smoothstep(-0.34, 0.1, lado).mul(0.7).add(0.3));
  const haste = float(1).sub(smoothstep(0.285, 0.31, lado));
  return entre(t, 'rosto', mix(float(armacao), float(fio), noFio).mul(haste));
};

// O escuro da escolha (escolha.js): sai do lado da mão recusada e não solta. Da direita é o da saída; da esquerda,
// a mesma borda ao contrário, como na volta.
const NA_ESCOLHA = { fora: 1.86, chega: 0.13, em: 0.05 };
export function cobrirDe(lado, u, resto) {
  const { fora, chega, em } = NA_ESCOLHA;
  const x = fora * (1 - 2 * ((1 - chega) * anda(u) + chega * (1 - Math.exp(-u / em))));
  const daEsquerda = lado === 'R'; // a mão direita dele está à esquerda na tela
  aoContrario.value = daEsquerda ? 1 : 0;
  aQueLeva.value = daEsquerda ? -x : x;
  doAuge.value = resto;
}

// O escuro da espera aguarda quem está escolhendo. Se ele já está na tela, para onde está e se desfaz (correr a borda
// acendia o rosto em 0,15 s, como um botão de luz); e só torna a vir uns segundos depois de a pessoa largar as mãos.
const AGUARDA = { dura: 1.6, depois: 10 };
export function criarEsperaDoEscuro() {
  let desvio = 0;
  let sumindo = null; // de 0 a 1, o quanto já se desfez
  const passagemEm = (x) => {
    let k = Math.max(Math.floor((x - ESCURO.comeca) / PERIODO + 0.5), 0);
    if (k > 0 && x < comecoDe(k)) k -= 1;
    return x > comecoDe(k) + PASSAGEM ? k + 1 : k; // a que está na tela, ou a próxima
  };
  return {
    // "x": segundos depois da oferta; devolve o relógio do escuro.
    em(x, dt, aguarda) {
      if (!Number.isFinite(x)) return x;
      if (!aguarda && sumindo === null) return x + desvio;
      let agora = x + desvio - dt;
      const comeca = comecoDe(passagemEm(agora));
      if (sumindo === null && agora > comeca) sumindo = 0;
      if (sumindo !== null) {
        sumindo += dt / AGUARDA.dura;
        if (sumindo >= 1) {
          sumindo = null;
          agora = comeca;
        }
      }
      pesoDaEspera.value = sumindo === null ? 1 : 1 - sumindo * sumindo * (3 - 2 * sumindo);
      if (sumindo === null) agora = Math.min(agora, comecoDe(passagemEm(agora + 1e-6)) - AGUARDA.depois);
      desvio = agora - x;
      return agora;
    },
    zerar() {
      desvio = 0;
      sumindo = null;
      pesoDaEspera.value = 1;
    },
  };
}
