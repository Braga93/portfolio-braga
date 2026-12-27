// O Erro: o que o Devorador come da imagem (docs/portfolio/queda/Perseguidores.md, a
// segunda rodada). A regra: só a fera come. Nada some nem se mexe sem ela, e o
// que foi comido é preto limpo, para ela se ler inteira.
//
// Desde 2026-12-15 quem se desfaz é a própria rua: os prédios se soltam e voam
// para a boca (cidade/cidade.js, morder). Aqui fica só a engolida: o que resta da
// imagem (a chuva, o fundo) corre para dentro dela, em tiras. Cada ponto mostra o
// que estava mais longe da boca.
//
// É o primeiro passo do pós (cadeia.js), antes dos raios, do brilho e da fita.
// Só existe na engolida; fora disso não custa nada.
//
// Quem não é imagem não se come: o alfa da cena é 0 na fera (queda/
// devorador.js) e ALFA_DELE no escolhido (scenes/queda.js).

import * as THREE from 'three/webgpu';
import { atan, clamp, exp, float, floor, Fn, hash, length, max, mix, sin, smoothstep, step, uniform, uv, vec2, vec4 } from 'three/tsl';
import { ondeApareceNaTela } from './lente.js';

export const ALFA_DELE = 0.4;
const BLOCO = 1 / 60; // o degrau da borda das tiras, em alturas de tela
const TIRAS = 46; // em volta da boca

const ERRO = {
  aspecto: uniform(16 / 9),
  boca: uniform(new THREE.Vector2(0.5, 0.5)), // em alturas de tela
  puxa: uniform(0),
  alcance: uniform(1),
  rasga: uniform(0),
  prende: uniform(1), // 1 até a engolida: a borda da tela fica no lugar
};

// O nó do passo: lê a imagem ("entrada") e a mesma imagem noutro ponto.
export function corDoErro(entrada, amostrar) {
  const u = ERRO;
  const medida = vec2(u.aspecto, 1);
  return Fn(() => {
    const p = uv().mul(medida).toVar();
    const daBoca = p.sub(u.boca);
    const longe = length(daBoca).max(1e-3).toVar();
    // A tira: o pedaço de volta da boca a que o ponto pertence, em degraus.
    const noDegrau = floor(p.div(BLOCO)).add(0.5).mul(BLOCO).sub(u.boca);
    const volta = atan(noDegrau.y, noDegrau.x).div(2 * Math.PI).mul(TIRAS);
    const tira = floor(volta.add(sin(volta.mul(1.7)).mul(0.4)));
    const solta = mix(float(1), hash(tira.add(200)).mul(1.1).add(0.45), u.rasga);
    const x = longe.div(u.alcance);
    const anda = u.puxa.mul(solta).mul(exp(x.mul(x).negate()));
    const solto = p.add(daBoca.div(longe).mul(anda));
    const origem = mix(solto, clamp(solto, vec2(0.001), medida.sub(0.001)), u.prende).toVar();
    const dentro = step(0, origem.x).mul(step(origem.x, u.aspecto)).mul(step(0, origem.y)).mul(step(origem.y, 1));
    const la = amostrar(origem.div(medida));
    // (O que estava atrás dela ou dele não existe na imagem: fica preto.)
    const cor = la.rgb.mul(dentro).mul(smoothstep(0.94, 1, la.a));
    // Ela e ele ficam por cima, como são.
    const deles = entrada.a.oneMinus().div(1 - ALFA_DELE).saturate();
    return vec4(max(mix(cor, entrada.rgb, deles), 0), 1);
  })();
}

// O estado deste quadro (erroEm, em queda/roteiro.js), com onde a boca está na
// imagem da cena (uv, y para baixo). Na tela ela fica mais para fora: a lente de
// TV, que vem antes, amplia tudo uns 25%. Sem contar isso, a imagem era puxada
// para um ponto fora da boca, e a fera de longe ganhava uma sombra solta.
const naTela = new THREE.Vector2();
export function ajustarErro(e, aspecto) {
  ERRO.aspecto.value = aspecto;
  ondeApareceNaTela(2 * e.bocaX - 1, 2 * e.bocaY - 1, naTela);
  ERRO.boca.value.set(((naTela.x + 1) / 2) * aspecto, (naTela.y + 1) / 2);
  // Numa tela mais larga a imagem tem mais caminho até a boca.
  ERRO.puxa.value = e.puxa * Math.max(aspecto / (16 / 9), 1);
  ERRO.alcance.value = e.alcance;
  ERRO.rasga.value = e.rasga;
  ERRO.prende.value = e.prende;
}
