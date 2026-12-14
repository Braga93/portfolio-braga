// A coreografia do escolhido na queda, em funções puras (sem three): onde ele
// está e para onde a cabeça dele aponta, em cada ponto da rolagem.
// - scenes/queda.js desenha com elas;
// - tools/medicao/fluidez.mjs confere se nenhum movimento para de repente, trava
//   ou dá tranco, e grava coreografia.json para o Blender: o ar da gravação 3D
//   vem de onde ele cai e segue o giro dele (tools/ultima_luz_q3_queda.py).
// Progresso e caminho vão de 0 a 1 na seção; o caminho é o progresso amortecido
// da câmera (cidade.js), o mesmo do giro da cidade.

export const trecho = (p, inicio, fim) => Math.min(Math.max((p - inicio) / (fim - inicio), 0), 1);
export const suave = (x) => x * x * (3 - 2 * x);
const suaveSeno = (v) => -(Math.cos(Math.PI * v) - 1) / 2;

// Uma "lombada" de velocidade, somada: o movimento sai do repouso, acelera,
// tem um pico e volta ao repouso, sem quina nem tranco. É a distribuição beta
// com expoentes inteiros a e b: a velocidade cresce como t^(a-1) no começo e
// morre como (1-t)^(b-1) no fim, com o pico em (a-1)/(a+b-2). Vai de 0 a 1.
export function lombada(t, a, b) {
  const n = a + b - 1;
  let soma = 0;
  for (let j = a; j <= n; j += 1) soma += binomial(n, j) * t ** j * (1 - t) ** (n - j);
  return soma;
}

function binomial(n, k) {
  let r = 1;
  for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i;
  return r;
}

// O trecho da rolagem que toca a gravação 3D inteira (de 0 aos segundos dela):
// da entrada dele até a luz apagar.
export const GRAVACAO = [0.1, 0.9];

// A descida dele na tela:
// - até perto de 0,18, só a cidade: ele já está caindo desde ESCOLHIDO[0], logo
//   além da borda da tela (nunca surge do nada);
// - entra por ela, caindo reto e freando até parar à frente da câmera em
//   ESCOLHIDO[1]. A descida é longa e quase constante: ele segue caindo devagar
//   pelo meio da seção antes de parar (Braga, 2026-12-07; antes caía de 0,1 a
//   0,42). A velocidade é (1 - t^POUSO)², quase constante no começo e que pousa
//   sem tranco: velocidade e aceleração chegam juntas a zero. A curva anterior,
//   1 - (1 - t)^1,6 até 0,6, parava com a freada indo ao infinito no último
//   instante (a checagem de fluidez apontou o tranco); esta faz o mesmo caminho
//   até 0,55 e assenta até perto de 0,65, antes do clarão.
export const ESCOLHIDO = [0, 0.68];
export const POUSO = 3;
// Quanto acima ele está no começo: o bastante para ficar só um pouco além da
// borda da tela, e entrar nela perto de 0,18.
export const DE_ONDE_CAI_ESCOLHIDO = 18;
// 0 no alto, 1 no lugar dele.
export function chegada(p) {
  const t = trecho(p, ESCOLHIDO[0], ESCOLHIDO[1]);
  const k = POUSO;
  const soma = (x) => x - (2 * x ** (k + 1)) / (k + 1) + x ** (2 * k + 1) / (2 * k + 1);
  return soma(t) / soma(1);
}

// O meio da tela no fim (Braga, 2026-12-08): ele pousava 2,5 abaixo do eixo da
// câmera e, com o giro da rua (o grupo da frente gira em volta desse eixo), no
// fim da seção ficava embaixo e à direita. Agora, enquanto desce, ele vai
// pousando mais alto, até 0,3 abaixo do eixo: no meio da tela. É uma lombada
// somada à descida, e as duas param juntas sem tranco; a descida segue sempre
// para baixo (a lombada sobe mais devagar do que ele desce, até o fim).
export const CENTRO = { sobe: 2.2, de: 0.3, ate: 0.64, a: 3, b: 4 };
// Quanto acima do lugar dele ele está (unidades da cena da frente).
export function alturaDele(p) {
  const centro = CENTRO.sobe * lombada(trecho(p, CENTRO.de, CENTRO.ate), CENTRO.a, CENTRO.b);
  return DE_ONDE_CAI_ESCOLHIDO * (1 - chegada(p)) + centro;
}

// O giro dele na tela (Braga, 2026-12-06 e 2026-12-08). Ele cai de perfil, como
// na F1, e não vira o corpo: tudo é giro no plano da tela. Graus na tela: 0 é a
// cabeça para a direita, 90 para cima. Uma volta inteira, no sentido horário:
// - cai de costas de um prédio, de perfil, olhando para a esquerda: começa em
//   pé (90°) fora da tela e já aparece inclinado, uns 20 a 25° (o Braga achou a
//   entrada totalmente reta; 2026-12-08); quando a gente já está na seção ele
//   cai quase de costas e então fica de costas (0°, a cabeça para a direita):
//   TOMBO;
// - o giro de 270° começa de leve, junto com a câmera, e freia até ele ficar
//   em pé de novo, olhando para a esquerda, com as costas para a direita:
//   GIRO_DELE.
// Cada um é uma lombada de velocidade com o pico a 40% do trecho (devagar,
// rápido, devagar: a regra 1 da receita da fluidez), e as duas se encostam: o
// tombo assenta de costas, a velocidade passa um instante quase em zero (a
// pausa da regra 4, sem parada seca) e o giro sai dela de leve. A primeira
// versão tombava cada vez mais rápido, parava de uma vez ao deitar (o pico no
// fim do trecho) e ficava parada até 0,40: o Braga viu a parada
// (tools/medicao/fluidez.mjs aponta as quatro falhas dela).
// Entra na tela perto de 0,17 a uns 70° (antes, quase em pé, a 85°); quase de
// costas (17°) em 0,24; de costas em 0,30; o giro aparece a partir de 0,35.
export const TOMBO = { de: 0.11, ate: 0.33, a: 3, b: 4 };
export const GIRO_DELE = { volta: 270, de: 0.3, ate: 0.9, a: 3, b: 4 };
// "volta": quantos graus tem o giro. Com 0, ele tomba e fica de costas até o
// fim (a comparação da decisão D1 do Plano da sessão 4, na blocagem).
export function cabecaNaTela(c, volta = GIRO_DELE.volta) {
  const tombo = lombada(trecho(c, TOMBO.de, TOMBO.ate), TOMBO.a, TOMBO.b);
  const giro = lombada(trecho(c, GIRO_DELE.de, GIRO_DELE.ate), GIRO_DELE.a, GIRO_DELE.b);
  return 90 * (1 - tombo) - volta * giro;
}

// Ele preso à cidade (Braga, 2026-12-14; o padrão desde então): ele tomba, fica
// de costas para onde cai e não gira mais por conta própria. Quem o vira na
// tela é a câmera, que rola 90° e leva junto os prédios e a chuva: deitado (0°)
// em 0,30, ele termina em pé (90°), ainda de costas para a queda, que no fim
// vai da esquerda para a direita. É a mesma pose final dos 270°, pelo caminho
// curto e sem nenhum movimento dele em relação à cidade.
// (Na cena, o giro vem da própria cidade, com o amortecimento dela: esta conta
// é a cópia para a checagem de fluidez.)
export function cabecaComACidade(c) {
  return cabecaNaTela(c, 0) + giroDaCamera(c);
}

// A cabeça da F1 sobe um pouco: o eixo do corpo na gravação, dos pés para a
// cabeça, é (-1, SUBIDA_DA_CABECA, 0) (cabeça em -x, para cima em +y).
export const SUBIDA_DA_CABECA = 0.28;

// Quanto a rua, onde ele está, girou na tela (graus, anti-horário): para onde
// ele cai. É o giro que cidade.js dá às figuras: o da câmera (90° no fim) menos
// o que a rua torce a 6 da câmera (180° × 60/430). Cópia das contas de
// cidade.js (GIRO, TORCAO, progressoTorcao, torcaoEm): se lá mudar, muda aqui.
export function giroDaRua(c) {
  const prog = suaveSeno(trecho(c, 0.24, 1));
  return 90 * prog - 180 * (60 / 430) * prog;
}

// O giro da câmera inteiro (graus, anti-horário na tela), sem descontar a
// torção da rua: é com ele que a chuva gira (Braga, 2026-12-08). Começa em pé
// e termina deitada, caindo da esquerda para a direita. Cópia de giroEm em
// cidade.js (sem o fim): se lá mudar, muda aqui.
export function giroDaCamera(c) {
  return 90 * suaveSeno(trecho(c, 0.24, 1));
}
