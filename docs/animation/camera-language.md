# A linguagem da câmera

A câmera participa do drama sem competir com o objeto principal e sem enjoar. Este documento diz como ela se move hoje, o que fica proibido e como se escreve uma câmera que reage.

## Como a câmera funciona hoje

- Cada cena tem a sua `PerspectiveCamera` (`scenes/trilho.js`, FOV padrão 50) e uma função `posicionar`. A peça comum é o **trilho**: duas curvas Catmull-Rom (posição e alvo) percorridas pelo progresso do scroll, com trilhas opcionais de giro e de FOV interpoladas por um ease quíntico. O gerenciador chama `posicionar(camera, progresso)` e depois `atualizar(...)`, que pode mexer na câmera por cima. Hoje só o corredor anda num trilho: no hero e nos projetos (FOV 110) a câmera fica parada, e a queda e as pílulas têm contas próprias (abaixo).
- Todas as câmeras enxergam uma área maior que a tela (a margem da lente de TV) e a lente compensa.
- Nas transições, a cena que sai está no fim do trilho e a que entra no começo: nenhuma câmera salta.
- O mouse desliza a câmera do corredor para o lado dele, e na vertical ao contrário, sem girar (`seguirMouse`, com os números em `PARALAXE`: 5 por segundo, tau 0,2 s). Some antes da cortina para a cidade; nunca no toque, nunca com reduzir movimento.
- A entrada do corredor desce do alto por uma Hermite cúbica com arranque e chegada controlados.
- A queda: a câmera fica na origem e só gira e troca de lente; quem anda é o mundo (`ARCO`, `LENTE` e `QUEDA_VIVA`, em `queda/roteiro.js`). Ela olha até 50° para cima, de onde o escolhido vem, desce com ele até o perfil em 0,36 da rolagem e fica de perfil até o fim. A lente sai de 60,655° (a da cidade do original) em 0,54, passa por 44° em 0,76 e chega a 30° em 0,90. Quando a queda acelera, a lente abre até 9° a mais e o quadro treme de leve. O giro de 90° da tela vem da cidade (`GIRO`, em `cidade/cidade.js`). Com reduzir movimento, a câmera fica parada, com a lente em 60,655°. Está aprovada e congelada: só se mexe nela com o sim do Braga.
- As pílulas (só com `?pilulas`): a câmera é a do Blender, que vem no `gigante.glb`, e fica parada; nem a rolagem nem o mouse mexem nela (`scenes/pilulas.js`). O campo é o de lá (42,55° na vertical, em 16:9), aberto na medida em que a lente de TV amplia o meio da imagem (1,32 vez; 1,09 no celular) e mais 1,22 vez com a tela em pé. No começo quem anda é a imagem: a projeção é deslocada até a lente dos óculos cair debaixo da brasa da queda, e volta ao meio enquanto a cabeça anda (de 2,3 a 5,5 s do clipe).
- O giro da câmera na cidade segue a rolagem amortecida (`AMORTECER` em `cidade/cidade.js`): persegue o scroll, nunca o copia. A rua passa no relógio, e a rolagem acelera a queda (`QUEDA_VIVA`).

## Regras

1. **Sem jitter.** A câmera nunca copia micro movimentos do personagem nem do mouse: entre a meta e a câmera há sempre um amortecimento com tau de pelo menos 0,15 s. Um ruído na câmera, se houver, é lento (período maior que 2 s) e minúsculo.
2. **Sem saltos.** Mudança de posição, alvo ou FOV é sempre contínua; ao trocar de trilho ou de alvo, amortece.
3. **Lenta na aproximação.** Dolly e zoom ao longo de segundos, com ease quíntico ou amortecimento; nunca um pulo de FOV.
4. **Reação ao impacto, não acompanhamento.** Um impacto empurra a câmera por uma mola (frequência 0,5 a 3 Hz, amortecimento 0,7 a 0,9, amplitude de centímetros) que volta sozinha. A câmera não segue a mão: reage ao que a mão fez.
5. **Atraso em relação ao personagem.** Quando segue alguém, a câmera chega depois (tau 0,3 a 0,6 s), e o alvo do olhar chega antes da posição (o olho vai primeiro).
6. **Composição da silhueta.** A câmera escolhe o ângulo em que a ação lê: lateral para um alcance (o braço contra o céu), 3/4 para volume. (História: o storyboard da massa, `tools/storyboard_massa.py`, usava uma câmera lateral a 6,3 m; a massa de clones foi suspensa em 2026-12-04.)
7. **Pausas.** Nos quadros-alvo a câmera para (ou quase): o acento é do personagem.
8. **Parallax, pouco.** O mouse pode deslocar a câmera alguns centímetros e girar alguns graus, amortecido; o toque não.
9. **Reduzir movimento**: câmera fixa no trilho, sem mouse, sem reação.

## Escrevendo uma câmera que reage

`src/render/animacao/camera.js` tem um seguidor com atraso e mola de impacto (nenhuma cena o usa hoje):

```js
import { criarSeguidor } from '../animacao/camera.js';

const seguidor = criarSeguidor({ tauPosicao: 0.45, tauOlhar: 0.25, impacto: { frequencia: 2.5, amortecimento: 0.85 } });

function atualizar(segundos, progresso, estado) {
  const dt = dtDe(segundos);
  posicionar(camera, progresso);                // o trilho dá a meta
  if (bateuAgora) seguidor.impulso(1.6, eixo);  // 1,6 unidade por segundo no eixo do golpe: pico de uns 0,04, uma vez
  seguidor.passo(camera, { dt, reduzirMovimento: estado.reduzirMovimento });
}
```

O seguidor guarda a posição e o alvo mostrados, persegue a meta que o trilho deixou na câmera e soma a mola ao longo do eixo do impulso. Com reduzir movimento, copia a meta e zera a mola.

## A câmera do site e o Blender

Para julgar no Blender o que o site vai mostrar (`tools/cena_luz.py`, `camera_do_site`): FOV vertical 60,655°, proporção 9:16; 1 unidade do site dentro do grupo "frente" = 2 m no Blender; a câmera fica 32 m atrás e 5 m acima do escolhido (`LUGAR_ESCOLHIDO` (0, −2,5, −16) do site). Eixos: y do site para cima vira z do Blender; −z do site (a frente da câmera) vira +y do Blender. É o plano aberto da queda: não tem o `ARCO`, a `LENTE` que fecha nem o tamanho de hoje dele (3 vezes, e até 3,4 vezes isso na passagem). Nas pílulas é o contrário: a câmera nasce no Blender e o site usa a dela.

## A câmera da fase 4 (história) e a das pílulas

- A fase 4 pedia, para a queda, uma câmera lateral a 6,3 m, com a massa de clones grande no quadro. Esse plano venceu: a massa e os clones saíram, e a câmera da queda que ficou é a de "Como a câmera funciona hoje".
- Nas pílulas, o Braga viu três câmeras novas e ficou com a de hoje (2026-12-21, `docs/portfolio/Decisões.md`): o tamanho do gigante vem de ilusão de ótica ou de jogo de perspectiva, não da câmera.
- Para olhar a cena das pílulas de outro lugar, com `?debug`: `__medicao.opcao('pilulas', { camera: { posicao, alvo, lente } })`; `{ camera: null }` volta à de hoje.
