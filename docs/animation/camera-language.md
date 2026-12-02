# A linguagem da câmera

A câmera participa do drama sem competir com o objeto principal e sem enjoar. Este documento diz como ela se move hoje, o que fica proibido e como se escreve uma câmera que reage.

## Como a câmera funciona hoje

- Cada cena tem a sua `PerspectiveCamera` (`scenes/trilho.js`, FOV padrão 50) e um **trilho**: duas curvas Catmull-Rom (posição e alvo) percorridas pelo progresso do scroll, com trilhas opcionais de giro e de FOV interpoladas por um ease quíntico. O gerenciador chama `posicionar(camera, progresso)` e depois `atualizar(...)`, que pode mexer na câmera por cima.
- Todas as câmeras enxergam uma área maior que a tela (a margem da lente de TV) e a lente compensa.
- Nas transições, a cena que sai está no fim do trilho e a que entra no começo: nenhuma câmera salta.
- O mouse inclina a câmera do corredor com amortecimento (`seguirMouse`, tau em `CAMERA.suavizar`), nunca no toque, nunca com reduzir movimento.
- A entrada do corredor desce do alto por uma Hermite cúbica com arranque e chegada controlados.
- A queda: câmera parada na origem com FOV 60,655° (a da cidade do original). O zoom que fechava no escolhido saiu a pedido do Braga (29/11). A fase 4 do plano da massa redefine essa câmera: lateral ou 3/4, perto, com a massa e ele grandes no quadro.
- A cidade segue a rolagem amortecida (`AMORTECER` em `cidade/cidade.js`): a câmera da cidade persegue o scroll, nunca o copia.

## Regras

1. **Sem jitter.** A câmera nunca copia micro movimentos do personagem nem do mouse: entre a meta e a câmera há sempre um amortecimento com tau de pelo menos 0,15 s. Um ruído na câmera, se houver, é lento (período maior que 2 s) e minúsculo.
2. **Sem saltos.** Mudança de posição, alvo ou FOV é sempre contínua; ao trocar de trilho ou de alvo, amortece.
3. **Lenta na aproximação.** Dolly e zoom ao longo de segundos, com ease quíntico ou amortecimento; nunca um pulo de FOV.
4. **Reação ao impacto, não acompanhamento.** Um impacto empurra a câmera por uma mola (frequência 0,5 a 3 Hz, amortecimento 0,7 a 0,9, amplitude de centímetros) que volta sozinha. A câmera não segue a mão: reage ao que a mão fez.
5. **Atraso em relação ao personagem.** Quando segue alguém, a câmera chega depois (tau 0,3 a 0,6 s), e o alvo do olhar chega antes da posição (o olho vai primeiro).
6. **Composição da silhueta.** A câmera escolhe o ângulo em que a ação lê: lateral para um alcance (o braço contra o céu), 3/4 para volume. O storyboard (`tools/storyboard_massa.py`) fixou a câmera A lateral a 6,3 m para a massa.
7. **Pausas.** Nos quadros-alvo a câmera para (ou quase): o acento é do personagem.
8. **Parallax, pouco.** O mouse pode deslocar a câmera alguns centímetros e girar alguns graus, amortecido; o toque não.
9. **Reduzir movimento**: câmera fixa no trilho, sem mouse, sem reação.

## Escrevendo uma câmera que reage

`src/render/animacao/camera.js` tem um seguidor com atraso e mola de impacto:

```js
import { criarSeguidor } from '../animacao/camera.js';

const seguidor = criarSeguidor({ tauPosicao: 0.45, tauOlhar: 0.25, impacto: { frequencia: 2.5, amortecimento: 0.85 } });

function atualizar(segundos, progresso, estado) {
  const dt = dtDe(segundos);
  posicionar(camera, progresso);                // o trilho dá a meta
  if (bateuAgora) seguidor.impulso(0.04, eixo);  // 4 cm no eixo do golpe, uma vez
  seguidor.passo(camera, { dt, reduzirMovimento: estado.reduzirMovimento });
}
```

O seguidor guarda a posição e o alvo mostrados, persegue a meta que o trilho deixou na câmera e soma a mola ao longo do eixo do impulso. Com reduzir movimento, copia a meta e zera a mola.

## A câmera do site e o Blender

Para julgar no Blender o que o site vai mostrar (`tools/cena_luz.py`, `camera_do_site`): FOV vertical 60,655°, proporção 9:16; 1 unidade do site dentro do grupo "frente" = 2 m no Blender; a câmera fica 32 m atrás e 5 m acima do escolhido (`LUGAR_ESCOLHIDO` (0, −2,5, −16) do site). Eixos: y do site para cima vira z do Blender; −z do site (a frente da câmera) vira +y do Blender.

## O que fica para a fase 4 (câmera da queda)

- Câmera A lateral (6,3 m, FOV do site) como base; talvez um 3/4.
- Aproximação lenta no trecho do toque (0,77 a 0,80 de progresso), amortecida.
- Reação ao impacto no quase-toque e nos relâmpagos (mola pequena).
- Luz de recorte e relâmpagos são luz, não aparência dos clones.
- Tudo medido primeiro na mesa de revisão com a câmera do site antes de entrar em `queda.js`.
