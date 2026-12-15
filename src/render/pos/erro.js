// O Erro: a mordida do Devorador na imagem (docs/queda/Perseguidores.md). Onde
// ele passa, a imagem some em blocos: fica o preto, com o código do que foi
// comido correndo no fundo. Na beira, o que ainda não foi comido é puxado para
// dentro, e os blocos da borda acendem com a luz do escolhido.
//
// É o primeiro passo do pós (cadeia.js), antes dos raios, do brilho e da fita:
// a luz dele continua acesa por cima do buraco, e a fita de TV passa por cima
// de tudo. Só existe enquanto há buraco; fora disso não custa nada.
//
// - O buraco é uma parábola virada para de onde o bicho vem ("rumo"), com a
//   ponta a "avanco" alturas de tela do escolhido (negativo: já passou dele).
//   A borda é quebrada em blocos de quatro tamanhos, e os dois menores mudam
//   devagar com o tempo: ela rói, não pisca.
// - Ele nunca come o escolhido ("protege", o raio em volta dele) nem o próprio
//   bicho, que grava 0 no alfa da cena (queda/devorador.js).

import * as THREE from 'three/webgpu';
import { exp, float, floor, fract, hash, length, max, mix, smoothstep, step, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { corDoCodigo } from '../transicoes/codigo.js';

const BLOCO = 1 / 60; // o menor bloco, em alturas de tela
// Os tamanhos (em blocos) e o peso de cada um na borda; "vivo" muda com o tempo.
const ESCALAS = [
  { blocos: 9, peso: 0.36, vivo: false },
  { blocos: 4, peso: 0.3, vivo: false },
  { blocos: 2, peso: 0.2, vivo: true },
  { blocos: 1, peso: 0.14, vivo: true },
];
const ROER = 1.7; // segundos para um bloco mudar de ideia
const PUXA = 0.2; // a faixa em volta do buraco em que a imagem é puxada (alturas)

export const ERRO = {
  rumo: uniform(new THREE.Vector2(0, -1)),
  ele: uniform(new THREE.Vector2(0.5, 0.5)),
  aspecto: uniform(16 / 9),
  avanco: uniform(2),
  curva: uniform(1),
  quebra: uniform(0.3),
  protege: uniform(0.1),
  codigo: uniform(0.5),
  luz: uniform(1),
  tempo: uniform(0),
  apagao: uniform(0),
};

const sorteio = (c, semente) => hash(c.x.add(c.y.mul(521)).add(semente));

// O quanto o ponto p (em alturas de tela) já foi comido: acima de 0, é buraco.
function comido(p) {
  const u = ERRO;
  const dele = u.ele.mul(vec2(u.aspecto, 1));
  // A conta da distância é feita no meio do menor bloco: a borda é de degraus.
  const meio = floor(p.div(BLOCO)).add(0.5).mul(BLOCO).sub(dele);
  const ao = meio.dot(u.rumo);
  const de = meio.x.mul(u.rumo.y).sub(meio.y.mul(u.rumo.x));
  let soma = float(0);
  ESCALAS.forEach(({ blocos, peso, vivo }, i) => {
    const c = floor(p.div(BLOCO * blocos)).add(400);
    let v;
    if (vivo) {
      const t = u.tempo.div(ROER).add(sorteio(c, 91 + i));
      const f = fract(t);
      const n = floor(t).mul(1733);
      v = mix(sorteio(c, n), sorteio(c, n.add(1733)), f.mul(f).mul(float(3).sub(f.mul(2))));
    } else {
      v = sorteio(c, 17 + i * 7);
    }
    soma = soma.add(v.mul(peso));
  });
  const perto = length(meio);
  return {
    // Em volta dele, nada é comido.
    s: ao.sub(u.avanco).sub(de.mul(de).mul(u.curva)).add(soma.sub(0.5).mul(u.quebra)).sub(float(1).sub(smoothstep(u.protege, u.protege.mul(1.6), perto)).mul(9)),
    perto,
  };
}

// O nó do passo: lê a imagem ("entrada", com o bicho no alfa) e a mesma imagem
// noutro ponto ("amostrar").
export function corDoErro(entrada, amostrar) {
  const u = ERRO;
  const p = uv().mul(vec2(u.aspecto, 1)).toVar();
  const { s: conta, perto } = comido(p);
  const s = conta.toVar();
  const buraco = step(0, s);
  const bloco = floor(p.div(BLOCO)).add(400);

  // Fora: a imagem é puxada para dentro, cada faixa de blocos um tanto.
  const faixa = smoothstep(-PUXA, 0, s).mul(smoothstep(u.protege, u.protege.mul(2.4), perto));
  const solto = step(sorteio(bloco, 7), faixa.mul(0.3));
  const puxao = faixa.mul(faixa).mul(sorteio(floor(bloco.div(2)), 3).mul(0.07).add(0.012)).add(solto.mul(0.05));
  const la = amostrar(p.sub(u.rumo.mul(puxao)).div(vec2(u.aspecto, 1)));
  // (Nunca puxa um pedaço do bicho para fora dele.)
  const puxada = mix(entrada.rgb, la.rgb, step(0.5, la.a));
  const fora = puxada.mul(solto.mul(0.5).add(1));

  // Dentro: preto, com o código ao fundo, que some para o fundo do buraco. Os
  // blocos rentes à borda ainda acendem.
  const claro = float(1).div(perto.mul(perto).mul(7).add(1)).mul(u.luz);
  // (Só de 0 para dentro: fora do buraco a exponencial estouraria.)
  const fundo = s.max(0);
  const beira = exp(fundo.mul(-26)).mul(step(0.45, sorteio(bloco, 29)));
  const codigo = corDoCodigo(uv(), { densidade: float(0.5), forca: u.codigo.mul(exp(fundo.mul(-1.5)).mul(0.85).add(0.15)) });
  const dentro = codigo.add(vec3(0.05, 0.62, 0.16).mul(beira.mul(claro)));

  // O bicho fica por cima do buraco.
  const bicho = float(1).sub(entrada.a).saturate();
  // No apagão a imagem inteira vai ao preto e só sobra quem tem luz própria (o
  // que passa do branco: ele).
  const inteira = max(mix(mix(fora, dentro, buraco), entrada.rgb, bicho), 0).toVar();
  const aceso = smoothstep(0.75, 1.5, inteira.g);
  return vec4(inteira.mul(float(1).sub(u.apagao.mul(float(1).sub(aceso)))), 1);
}

// O estado deste quadro: { avanco, curva, quebra, protege, codigo, luz, giro
// (a câmera rolada, radianos), x, y (ele, em uv), tempo, apagao (0 a 1: a
// imagem no preto, menos ele) }.
export function ajustarErro(e, aspecto) {
  ERRO.rumo.value.set(-Math.sin(e.giro), -Math.cos(e.giro));
  ERRO.ele.value.set(e.x, e.y);
  ERRO.aspecto.value = aspecto;
  ERRO.avanco.value = e.avanco;
  ERRO.curva.value = e.curva;
  ERRO.quebra.value = e.quebra;
  ERRO.protege.value = e.protege;
  ERRO.codigo.value = e.codigo;
  ERRO.luz.value = e.luz;
  ERRO.tempo.value = e.tempo;
  ERRO.apagao.value = e.apagao;
}
