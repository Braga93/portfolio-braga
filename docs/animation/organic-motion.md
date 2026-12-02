# Movimento orgânico: as camadas e como escrevê-las

Este documento é o manual das camadas de movimento no site (`src/render/animacao/`) e o espelho delas no Blender (`tools/`). O princípio está em `principles.md`; aqui está o como.

## 1. Inércia: o valor mostrado corre atrás da meta

Nunca mostre a meta diretamente nem mude o valor por uma fração fixa por quadro. Use amortecimento exponencial com constante de tempo `tau` (segundos) e `dt`:

```js
import { amortecer, criarRelogio } from '../animacao/amortecer.js';

const dtDe = criarRelogio(); // 0 no primeiro quadro, no máximo 0,1 s
let mostrado = 0;

function atualizar(segundos, progresso, estado) {
  const dt = dtDe(segundos);
  const meta = estado.ponteiro.dentro ? estado.ponteiro.x : 0;
  mostrado = amortecer(mostrado, meta, 0.25, dt); // chega a 63% em 0,25 s
}
```

Escolhendo `tau`: 0,05 s é quase imediato (resposta de interface); 0,15 a 0,3 s é "pesado mas vivo" (câmera, abertura de painéis); 0,5 a 1 s é lento e cinematográfico. Para subir rápido e descer devagar (ou o contrário), `amortecerAssimetrico(atual, meta, tauSobe, tauDesce, dt)`.

Quando o movimento precisa passar do ponto e voltar (uma batida, um susto, a câmera reagindo a um impacto), use a mola:

```js
import { Mola } from '../animacao/amortecer.js';

const mola = new Mola({ frequencia: 2.5, amortecimento: 0.8 }); // Hz; 1 = crítico, < 1 oscila
mola.impulso(0.6);                 // um empurrão
const x = mola.passo(0, dt);       // persegue a meta 0 e oscila até parar
```

## 2. Gravidade e vento: pêndulos com equilíbrio deslocado

Um membro solto numa queda não balança em volta do zero: o ar da queda o empurra para um ângulo de equilíbrio, e ele oscila em volta desse ângulo, amortecido, com rajadas lentas. É a física de `simular_vento` em `tools/conceito_adao.py` (um pêndulo por membro, período de 0,7 s nas mãos a 2,8 s nas coxas, amortecimento 0,3 a 0,4, 3 s de aquecimento para começar no equilíbrio). No site, o mesmo se escreve com `Mola` (a frequência é 1/período) somada a uma `Rajada`:

```js
import { Mola } from '../animacao/amortecer.js';
import { Rajada } from '../animacao/ruido.js';

const braco = new Mola({ frequencia: 1 / 1.2, amortecimento: 0.3, valor: 12 });
const rajada = new Rajada({ amplitude: 7, tau: 0.9, semente: 3 }); // graus, segundos
// por quadro:
const empurra = 12 + rajada.passo(dt);      // o equilíbrio deslocado pelo vento, com rajadas
const angulo = braco.passo(empurra, dt);    // graus, para o quaternion do osso
```

## 3. Cascata: as partes de fora atrasam

Num gesto, o centro vai primeiro e as pontas depois, com atraso crescente e amplitude que decai. Medido nos alcances reais: tórax antes; úmero no pico da mão; antebraço +110 a 175 ms; punho +240 a 310 ms. No Blender isso é o dicionário `atraso` de `tools/gestos_alcance.py`. No site:

```js
import { atrasosEmCadeia, emCascata } from '../animacao/cascata.js';

const atrasos = atrasosEmCadeia(['peito', 'braco', 'antebraco', 'mao'], 0.12, -0.15); // s
// peito −0,15 s, braco −0,03, antebraco +0,09, mao +0,21
const angulos = emCascata((t) => gesto(t), segundos - inicio, atrasos, 0.9); // 0,9: cada elo com 90% do anterior
```

Para multidões, a onda de intenção é a mesma ideia no espaço: quem está mais longe do foco reage mais tarde (`ondaDeIntencao(distancias, velocidade)` devolve o atraso de cada um). Nunca todos no mesmo quadro.

## 4. Respiração, balanço e ruído lento: periódico sem ser senoide

Uma senoide pura lê como relógio. Três saídas:

- **Assimetria**: respirar enche rápido e esvazia devagar: `respirar(t, periodo, 0.4)` (40% do período subindo).
- **Período que varia**: módulo o período por um ruído lento: `periodo * (1 + 0.15 * ruidoLento(t, 7, semente))`.
- **Ruído de valor**: para uma deriva que não se repete, `ruido1d(t / periodo, semente)` devolve −1 a 1, contínuo, determinístico; `ruidoFractal` soma oitavas quando se quer um pouco de detalhe.

```js
import { respirar, ruidoLento, ruido1d } from '../animacao/ruido.js';
const peito = 0.02 * respirar(segundos, 3.4);                        // 0 a 1, assimétrico
const deriva = 0.6 * ruidoLento(segundos, 5, 11) * movimento;        // graus, lento
```

O que não se faz: `Math.sin(t * 2) * 0.2` como único balanço; `Math.random()` por quadro como tremor (não é determinístico, muda com a taxa de quadros e lê como estática). Um tremor de esforço é ruído lento de amplitude pequena (0,5 a 1,5 graus, período 0,15 a 0,3 s) ou, no Blender, o `tremor` de `gestos_alcance.py` só na janela de esforço.

## 5. Resposta ao ambiente

O mouse, um relâmpago, um impacto do vizinho: tudo entra como meta ou como impulso, e o que aparece é a saída de um amortecimento ou de uma mola. Exemplo que já existe: a inclinação da câmera do corredor pelo mouse (`scenes/corredor.js`, `seguirMouse`, tau 0,x) e a abertura do buraco do retrato (`scenes/hero.js`, com tempos diferentes para abrir e fechar).

## 6. Rotações contínuas

Interpolar rotações por quaternion, sempre no mesmo hemisfério (senão o giro dá a volta longa):

```js
import { amortecerGiro, olharQuaternion } from '../animacao/quaternion.js';
olharQuaternion(objeto.position, alvo, metaQ);           // a rotação que olharia o alvo
amortecerGiro(objeto.quaternion, metaQ, 0.3, dt);        // slerp amortecido, hemisfério alinhado
```

Euler só em eixos fixos (um giro em Z, uma inclinação em X), sem trocar a ordem no meio e sem somar ângulos que passem de 180° sem tratar.

## 7. Determinismo e taxa de quadros

- Tudo o que é função de `segundos` e `progresso` já é independente de fps.
- O que integra (`Mola`, `Rajada`, partículas, contadores) integra com `dt` limitado (0,1 s). A `Mola` subdivide passos grandes para não explodir.
- Sorteios: `sorteador(semente)` (gerador congruente, o mesmo de `scenes/queda.js`) ou `sortearEm(n, semente)` para um valor por índice. O banco de comparação (`?debug`, `__medicao.banco`) só funciona porque a cena é determinística.

## 8. No Blender, o mesmo vocabulário

- Chaves com `ease_sino` (pico a 40%) no disparo, `ease_inout` no resto, nunca `ease_out` para começar um trecho que continua outro (dá estalo de aceleração; foi o defeito corrigido em 1/12/2026).
- Cascata por `atraso` por osso; dedos com canal próprio (`especiais`).
- Tremor só na janela de esforço, com semente.
- O vento como pêndulos amortecidos com aquecimento.
- Toda prévia passa pela mesa: `tiras` (lê de relance?), `rastros` (arco e sobra), `curvas` (velocidade em sino, aceleração sem picos isolados).

## O que a captura de movimento ensinou (referência rápida)

| medida | valor real | fonte |
|---|---|---|
| duração de um alcance | 0,71 a 0,73 s (21 a 22 quadros a 30 fps) | CMU 13 e 144, 23 alcances |
| pico da mão | 1,7 a 1,9 m/s (até 2,7) | idem |
| pico em que ponto | 40 a 42% do trajeto | idem |
| média ÷ pico | 0,63 | idem |
| cascata (pico, em relação à mão) | pelve −375 a 0 ms, tórax −54 a +83, úmero 0 a +83, antebraço +110 a +175, punho +240 a +310 | idem |
| depois da extensão | agarra: segura (recua < 1 cm); falha: recua 15 cm em 300 ms | idem |
| dedos | começam a fechar 90 a 110 ms antes do contato; pico de fechamento no contato | Cesqui e outros 2016 |
| soco (para comparar) | 7 a 12 m/s | Walilko e outros 2005 |
| afundo de esgrima (corpo todo) | ponta a 2 a 4 m/s | Gutierrez-Davila 2013; Hassan e Klauck 1998 |
