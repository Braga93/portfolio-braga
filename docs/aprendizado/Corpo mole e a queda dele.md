---
tags:
  - aprendizado
  - animacao
  - blender
aliases:
  - Corpo mole
  - Ragdoll
  - Física da queda
criado: 2026-12-13
---

# Corpo mole e a queda dele

Como o [[Escolhido]] ganhou um corpo em 3D que cai desacordado, sem parecer boneco. Aprovado como v7 em 2026-12-08. Os arquivos: `tools/ultima_luz_q3_queda.py`, `material/blender/ultima-luz-q3.blend`, `public/queda/escolhido.glb`.

## A física

- Corpo mole por física no Blender: corpos rígidos ligados por molas, vento de baixo com turbulência (para quem cai, é isso que o ar faz), mãos e antebraços colidindo com o corpo.
- Dedos com física mínima: chaves de forma por dedo, cada uma com a sua mola. Os dedos respondem mais devagar que o resto e quase sem agitação própria.
- Roupa: a saia do sobretudo em seis abas de três ossos, presas ao quadril, com física, amarras entre vizinhas e colisão com pernas e mãos. A lapela e os punhos com um osso cada e movimento mínimo. É pouca coisa, e lê como roupa de verdade.
- Gravação de 24 s, sem laço, tocada pela rolagem.

## Desacordado, não acordado

- A v5 caía bem, mas a parte deitada parecia alguém acordado se mexendo. Medido nas pontas, as mãos chegavam a 2 m/s ao deitar e de 0,7 a 1,3 m/s em boa parte da queda.
- O que resolveu: ar mais calmo (menos turbulência, padrão maior, rajadas e vento mais fracos), juntas mais amortecidas e encostos alisados mais largos. Na v6 as mãos ficaram em no máximo 0,58 m/s (média 0,19) e os pés em 0,35.
- A serenidade virou medida: tetos de velocidade para mãos, pés e cabeça, sem agitação nem vai e volta. Ele está desacordado, então a régua é de calma. Para os clones, que estão acordados e famintos, a régua é de fluidez, não de calma.

## A entrada

- Ele entra já desacordado. O tronco e as coxas tombam como uma peça só (é o drama); a cabeça cai para trás primeiro, os braços sobem aos poucos levados pelo ar, as mãos ficam moles e as pernas amolecem por último. Depois disso ele se solta na física.
- O degrau da soltura (quando a pose guiada passa para a física) é alisado depois.
- O ar vem de onde ele cai, rua abaixo. Com o tombo e o giro, o vento muda de lado no corpo dele (pés, costas, cabeça, peito); a gravação lê a coreografia para o ar girar com ele.

## Como medir

- A mesa de fluidez não se aplica a física sem chaves. No lugar dela: tranco, velocidade nas pontas e penetração, contados a partir de quando ele aparece e comparados com a versão aprovada. A v7 passou com tranco máximo de 4,1 e nenhuma penetração.

## O que a tela pediu

- Pequeno demais na tela, ele não lia. Ficou 3 vezes maior por padrão (de 2 a 4 no `?debug`), e as silhuetas dos clarões crescem junto.
- Uma cor só, a 6 vezes o branco, o brilho engolia a forma e o movimento. Agora ele acende por dentro, com as facetas visíveis, e a borda é a parte mais forte; só a borda passa de 1 e vaza no brilho ([[Luz, cor e pós]]).
- A mão mole com o pulso caído 35 a 45°, grande na tela, lia como mão torta. A mão passou a seguir a linha do antebraço, poucos graus acima dela.
- Os blocos das paredes passavam à distância dele e cortavam o corpo, como se ele entrasse nos prédios. Ele continua no mesmo lugar, mas no teste de profundidade conta como se estivesse a um quarto da distância ([[Câmera do site e geometria]]).
- No fim da seção ele ficava embaixo e à direita. Agora ele vai pousando mais alto enquanto desce, até o meio da tela.

## Guardado

A v4 fica em `escolhido-v4.glb` e `ultima-luz-q3-v4.blend`; as prévias v5 a v7, em `testes/queda`.
