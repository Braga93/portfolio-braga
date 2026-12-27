// O aparelho é leve? Um celular ou um tablet tem menos memória e uma placa mais fraca, e a imagem vai numa tela
// pequena: lá a cena é desenhada com menos pontos e guarda imagens menores (render/aparelho.js; docs/portfolio/Desempenho.md).
// No computador nada muda, nem numa janela estreita. ?leve testa isso em qualquer aparelho, e ?leve=0 tira.

const parametros = new URLSearchParams(window.location.search);

function ehLeve() {
  if (parametros.has('leve')) return parametros.get('leve') !== '0';
  if (window.matchMedia('(pointer: coarse)').matches) return true;
  // (Há celular com caneta que se apresenta como quem tem mouse.)
  return navigator.maxTouchPoints > 1 && Math.min(window.screen.width, window.screen.height) < 600;
}
export const leve = ehLeve();

// No motor do Safari (o de todo navegador do iPhone) o worker pede os quadros num relógio próprio, fora do passo da tela:
// render/compasso.js.
export const relogioSolto = leve && /AppleWebKit/u.test(navigator.userAgent) && !/Chrome\//u.test(navigator.userAgent);

// Quantas vezes a cena caiu há pouco nesta aba: a placa que se perdeu, ou o navegador que matou a página por falta de
// memória. Cada queda faz a cena voltar mais leve (só num aparelho leve), e na terceira o site fica só com os textos,
// em vez de cair e recarregar para sempre. (No computador, na segunda em um minuto, e quem recarrega tenta de novo.)
export const QUEDAS_DEMAIS = leve ? 3 : 2;
const HA_POUCO = leve ? 10 * 60_000 : 60_000; // ms
const QUEDAS = 'render-quedas';
const ABERTA = 'render-aberta';

function guardar(chave, valor) {
  try {
    if (valor === null) sessionStorage.removeItem(chave);
    else sessionStorage.setItem(chave, valor);
    return true;
  } catch {
    return false;
  }
}
function lerQuedas() {
  try {
    const { vezes, quando } = JSON.parse(sessionStorage.getItem(QUEDAS)) ?? {};
    return Date.now() - quando < HA_POUCO ? vezes : 0;
  } catch {
    return 0;
  }
}
// Conta mais uma, e devolve quantas já são. (Sem sessionStorage não dá para saber: melhor não insistir.)
export function contarQueda() {
  const vezes = lerQuedas() + 1;
  return guardar(QUEDAS, JSON.stringify({ vezes, quando: Date.now() })) ? vezes : QUEDAS_DEMAIS;
}

// Ao abrir: se a marca de "aberta" ficou, a página não saiu, ela morreu. (Escondida, a marca sai: uma aba ao fundo que o
// sistema fecha para ganhar memória não caiu.) Só num aparelho leve: no computador, fechar o navegador à força a deixaria.
// A marca leva a hora: a de uma aba restaurada dias depois não conta.
export function quedasAteAqui() {
  if (!leve) return 0;
  let morreu = false;
  try {
    morreu = Date.now() - Number(sessionStorage.getItem(ABERTA)) < HA_POUCO;
  } catch {
    // Sem sessionStorage, nada a saber.
  }
  const marcar = () => guardar(ABERTA, document.hidden ? null : String(Date.now()));
  document.addEventListener('visibilitychange', marcar);
  window.addEventListener('pagehide', () => guardar(ABERTA, null));
  window.addEventListener('pageshow', marcar);
  setInterval(marcar, 60_000);
  const vezes = morreu ? contarQueda() : lerQuedas();
  marcar();
  return vezes;
}
