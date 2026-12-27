// O ritmo dos quadros (docs/portfolio/Desempenho.md). Num monitor rápido o navegador pede um
// quadro a cada atualização da tela: num de 240 Hz, até 240 por segundo, mesmo com a
// página parada. A placa ficava em 100%, e quem pagava era a rolagem, que espera na
// mesma fila. Aqui se desenha um a cada "passo" atualizações da tela:
// - com movimento (rolagem, mouse, uma sala abrindo), o passo mais curto que não passa
//   de MOVIMENTO quadros por segundo;
// - parado há mais de ESPERA segundos, o mais longo que não fica abaixo de REPOUSO: a
//   cena continua viva, e o aparelho esfria;
// - se os quadros atrasam nesse passo, um mais longo, até PISO. Um quadro a cada quatro
//   atualizações, sempre, é mais macio do que dois, cinco, três, dois. Depois de um
//   tempo em dia, tenta de novo o mais curto; se não der, demora mais para tentar.
// Numa tela de 60 Hz nada muda: o passo é sempre 1.
//
// Num aparelho leve (render/aparelho.js), uns 60 por segundo, e 30 firmes quando não dá: 16, 33, 50 e 16 ms
// misturados se veem como tremida. E conta também parado: lá ninguém tem mouse, e o gigante se move sozinho. Se a carga
// já mostrou que 60 não cabem (app.js, escolherNivel), são 30 do começo ao fim: tentar de tempos em tempos era um tranco
// de tempos em tempos. Se cabem, um tropeço não basta para cair a 30 (são duas contas ruins seguidas), e ela volta a
// tentar mesmo com a página andando: no iPhone do Braga (2026-12-23), quatro quadros lentos no começo prenderam a cena em
// 30 por vinte e cinco segundos, até ele parar de rolar. E volta a 60 assim que os desenhos do worker cabem de novo com
// folga (CABE), rolando ou não: contar só o tempo prendia em 30 até o fim da visita quem tropeçava duas vezes, com o
// aparelho folgado. Se a volta não se segura, a seguinte pede mais contas folgadas (até 32, uns 26 s).
const TAXAS = { movimento: 170, repouso: 58, piso: 58 }; // qps: no máximo, no mínimo, e daqui para baixo não se espera
const TAXAS_LEVES = { movimento: 90, repouso: 58, piso: 28 }; // (90: uma tela de 120 Hz fica em 60, e a de 90 não cai para 45)
const ESPERA = 1.2; // segundos
const JANELA = 24; // quadros de cada conta
const ATRASADOS = 4; // quantos deles, atrasados, alongam o passo
const RUINS = 2; // num aparelho leve, contas ruins seguidas
const CABE = 11; // ms de worker que cabem com folga numa atualização da tela (a placa trabalha depois)
const FOLGADAS = 32; // no máximo, contas folgadas seguidas para voltar a 60
const TENTAR = { primeira: 3, vezes: 2, maxima: 40 }; // segundos em dia antes de encurtar

export function criarRitmo({ leve = false } = {}) {
  const { movimento: MOVIMENTO, repouso: REPOUSO, piso: PISO } = leve ? TAXAS_LEVES : TAXAS;
  // O tempo entre duas atualizações da tela: o menor que se repete.
  const intervalos = new Float32Array(120);
  const emOrdem = new Float32Array(120);
  let guardados = 0;
  let pedidoAntes = null;
  let periodo = 1000 / 60;

  let desenhou = -Infinity;
  let mexeu = -Infinity;
  let passo = 1;
  let aMais = 0; // atualizações a mais entre dois quadros, porque estavam atrasando
  let quadros = 0;
  let atrasados = 0;
  let ruins = 0;
  let pesados = 0; // quadros desta conta em que o worker não coube
  let folgadas = 0; // contas seguidas em que ele coube
  let precisa = 1; // quantas delas para voltar a 60
  let emDia = 0; // desde quando (ms) nenhuma conta estourou
  let espera = TENTAR.primeira;
  let tentou = -Infinity;
  let so30 = false; // 60 não cabem neste aparelho
  let calmo = 0; // as atualizações a mais que isso custa, nesta tela
  const antes = { telas: 0, x: 0, y: 0, sala: -1, foto: 0 };

  function medirTela(tempoMs) {
    if (pedidoAntes !== null) {
      const passou = tempoMs - pedidoAntes;
      if (passou > 2 && passou < 100) {
        intervalos[guardados % intervalos.length] = passou;
        guardados += 1;
        if (guardados % 60 === 0) {
          const n = Math.min(guardados, intervalos.length);
          emOrdem.set(intervalos);
          periodo = emOrdem.subarray(0, n).sort()[Math.floor(n * 0.1)];
        }
      }
    }
    pedidoAntes = tempoMs;
  }

  function notarMovimento(tempoMs, estado) {
    const { scroll, ponteiro } = estado;
    const sala = estado.projetoAberto ?? -1;
    const foto = estado.capas?.[sala] ?? 0;
    const maior = estado.salaMaior;
    if (scroll.telas !== antes.telas || ponteiro.x !== antes.x || ponteiro.y !== antes.y || sala !== antes.sala || foto !== antes.foto || maior !== antes.maior) mexeu = tempoMs;
    antes.telas = scroll.telas;
    antes.x = ponteiro.x;
    antes.y = ponteiro.y;
    antes.sala = sala;
    antes.foto = foto;
    antes.maior = maior;
  }

  // Um quadro saiu "passou" ms depois do anterior: em dia ou atrasado?
  function contar(tempoMs, passou, teto, curto, mexendo, levou) {
    if (passou > 250) return; // a aba que voltou
    quadros += 1;
    if (passou > (passo + 0.8) * periodo) atrasados += 1;
    if (levou > CABE) pesados += 1;
    if (quadros < JANELA && atrasados < ATRASADOS) return;
    ruins = atrasados >= ATRASADOS ? ruins + 1 : 0;
    folgadas = !ruins && pesados <= 1 ? folgadas + 1 : 0;
    pesados = 0;
    if (ruins >= (leve ? RUINS : 1)) {
      ruins = 0;
      if (curto + aMais < teto) aMais += 1;
      // Uma tentativa de encurtar que não deu: a próxima demora mais.
      if (tempoMs - tentou < (leve ? 8000 : 2000)) espera = Math.min(espera * TENTAR.vezes, TENTAR.maxima);
      precisa = tempoMs - tentou < 8000 ? Math.min(precisa * 2, FOLGADAS) : 1;
      emDia = tempoMs;
    } else if (leve && aMais > calmo && folgadas >= precisa) {
      aMais -= 1;
      tentou = emDia = tempoMs;
    } else if (!ruins && aMais > calmo && tempoMs - emDia > espera * 1000 && !(leve && mexendo && espera > TENTAR.primeira)) {
      aMais -= 1;
      tentou = tempoMs;
      emDia = tempoMs;
    }
    quadros = 0;
    atrasados = 0;
  }

  return {
    get estado() {
      return { periodo, passo, aMais };
    },
    // A cada pedido do navegador: é a vez de desenhar? "levou": ms do worker no quadro anterior.
    vez(tempoMs, estado, levou = Infinity) {
      medirTela(tempoMs);
      notarMovimento(tempoMs, estado);
      const curto = Math.max(Math.ceil(1000 / MOVIMENTO / periodo - 0.05), 1);
      const longo = Math.max(Math.floor(1000 / REPOUSO / periodo + 0.05), curto);
      const teto = Math.max(Math.floor(1000 / PISO / periodo + 0.05), curto);
      calmo = so30 ? teto - curto : 0;
      aMais = Math.max(aMais, calmo);
      const passou = tempoMs - desenhou;
      if (passou < (passo - 0.5) * periodo) return false;
      desenhou = tempoMs;
      const mexendo = tempoMs - mexeu < ESPERA * 1000;
      if (mexendo || leve) contar(tempoMs, passou, teto, curto, mexendo, levou);
      passo = mexendo ? Math.min(curto + aMais, teto) : leve ? Math.min(longo + aMais, Math.max(teto, longo)) : longo;
      return true;
    },
    // Algo que se move por conta própria (a introdução). A conta dos atrasos recomeça: os quadros longos do aquecimento
    // deixavam a abertura do celular presa em 30 por segundo.
    acordar(tempoMs = performance.now()) {
      mexeu = tempoMs;
      aMais = quadros = atrasados = ruins = pesados = folgadas = 0;
    },
    // 60 por segundo não cabem: fica em 30.
    ficarEm30() {
      so30 = true;
    },
  };
}
