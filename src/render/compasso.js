// O compasso do worker num iPhone (docs/portfolio/Desempenho.md, 2026-12-23). No Safari, e em todo navegador do iPhone, o pedido de
// quadro de um worker não segue a tela: é um relógio solto de uns 15 ms (medido no aparelho do Braga: de 15 a 16), contra
// os 16,7 da tela. A cada dez quadros um não chegava a aparecer, e o que se movia dava um passo dobrado, seis vezes por
// segundo. A página, essa sim, é chamada na hora da tela, e diz essa hora a cada recado (render-bridge.js, "quando"): o
// worker passa a pedir os quadros nesse compasso, sempre no mesmo ponto entre duas atualizações da tela.
const TELA = 1000 / 60; // ms
const SEGUE = 0.08; // o quanto cada recado acerta a hora: a dele treme de um a três ms
const FOLGA = 2; // ms: o que o relógio pode adiantar
const ENTREGA = 2; // ms, do quadro pronto até a tela poder mostrá-lo

export function criarCompasso(periodo = TELA) {
  let fase = null; // uma hora da tela, no relógio do computador (ms)
  let ultimo = -Infinity;
  let desvio = 0; // quando pedir, depois da hora da tela
  return {
    receber(quando) {
      if (fase === null) fase = quando;
      const erro = quando - fase;
      const resto = erro - Math.round(erro / periodo) * periodo;
      fase = quando - resto + resto * SEGUE;
    },
    // A hora do quadro seguinte: a próxima da tela que ainda não teve um.
    proximo(agora) {
      if (fase === null) return agora + periodo;
      const de = fase + desvio;
      let hora = de + Math.ceil((agora - FOLGA - de) / periodo) * periodo;
      if (hora < ultimo + periodo / 2) hora += periodo;
      ultimo = hora;
      return hora;
    },
    // "levou": ms que um quadro leva para ficar pronto. Ele tem de acabar no meio do intervalo da tela: pronto bem na hora
    // dela, ora aparecia, ora não.
    mirar(levou) {
      desvio = (((periodo / 2 - levou - ENTREGA) % periodo) + periodo) % periodo;
    },
  };
}

// Troca o pedido de quadro do worker (o three usa o de "self"). Como no navegador, todos os pedidos entre dois quadros
// saem no mesmo: um a um, cada pedido da compilação empurrava os outros para o quadro seguinte.
export function seguirATela(compasso) {
  const fila = new Map();
  let numero = 0;
  let marcado = false;
  self.requestAnimationFrame = (desenhar) => {
    numero += 1;
    fila.set(numero, desenhar);
    if (marcado) return numero;
    marcado = true;
    const agora = performance.timeOrigin + performance.now();
    const hora = compasso.proximo(agora);
    setTimeout(() => {
      marcado = false;
      for (const n of [...fila.keys()]) {
        const pedido = fila.get(n);
        fila.delete(n);
        pedido?.(hora - performance.timeOrigin);
      }
    }, Math.max(hora - agora, 0));
    return numero;
  };
  self.cancelAnimationFrame = (n) => fila.delete(n);
}
