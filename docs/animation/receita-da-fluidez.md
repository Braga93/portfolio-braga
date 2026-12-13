---
tags:
  - animacao
aliases:
  - Receita da fluidez
  - Mesa de fluidez
---

# Receita da fluidez

O que faz um movimento parecer fluido neste projeto, em números, e o portão que todo movimento novo passa antes de chegar ao Braga. Escrita em 2026-12-04, depois de a F2 da queda sair robótica ([[Tentativas]]). Complementa [[organic-motion]] e [[principles]], que já tinham a teoria, mas ela nunca tinha virado portão.

## De onde vêm os números

- **O braço do corredor (B6),** o único movimento do site que o Braga considera fluido. É um clipe animado por uma pessoa, do site original, usado com a permissão do autor e com crédito: 121 chaves em 5 s, 24 por segundo. O site toca o clipe interpolando os ângulos a 60 quadros por segundo (`src/render/corredor/ciclo.js`). Os números dele servem de régua; o clipe não se copia para outras cenas.
- **A captura de movimento de alcances reais,** em [[organic-motion]].
- **O vídeo do clone gravado pelo Braga,** em [[Referências]].

## As cinco regras, medidas no braço

| Regra | No braço (medido em 2026-12-04) | Como vale aqui |
| --- | --- | --- |
| 1. Devagar, rápido, devagar | Em todo trecho, o pico de velocidade fica entre 42% e 62% do caminho | Pico entre 35% e 65% de cada trecho. Nunca começar nem terminar no pico |
| 2. As partes não começam juntas | Punho aos 0,25 s, cotovelo aos 0,33 s, ombro aos 0,62 s | Em gente, o centro vai primeiro: tórax, úmero, antebraço de 110 a 175 ms depois, punho de 240 a 310 ms depois ([[organic-motion]]). Nenhum par de partes começa ou para na mesma chave |
| 3. Ritmos em camadas | O ombro faz um arco de 1,08 s; dentro dele, o cotovelo e o punho fazem frases de 0,67 s | A parte grande tem frase longa; as pequenas, frases curtas dentro dela |
| 4. Pausas | 0,17 s parado antes de descer; 0,9 s parado no toque | Toda ação termina numa pausa curta antes da próxima. No clone: demora para sair e retardo antes de recomeçar ([[Decisões]], 2026-12-02) |
| 5. A parte leve é mais rápida | Punho até 5,5 rad/s; ombro até 2,2 rad/s | Mão e antebraço mais rápidos que o tronco, que carrega o peso |

No clone, o vídeo do Braga deu: esticar em 0,6 s, com a mão abrindo em garra; os dedos fecham no fim, em cerca de 0,1 s; puxar em 1,4 s.

## O meio: interpolar pose, não misturar imagem

- **Clipe:** o site calcula a pose intermediária de verdade a cada quadro da tela. É o que o braço faz, e por isso ele é fluido.
- **Atlas:** entre dois desenhos, a mistura mostra os dois ao mesmo tempo, o que dá uma imagem dupla. Nenhuma curva conserta isso. Serve para o que é lento ou pequeno, onde o salto não aparece.

Onde a fluidez é o ponto, o movimento vai em clipe.

## Como montar um movimento novo

1. **Fonte de tempo:** um vídeo do Braga ou uma medição, não só imagens. Anotar a duração de cada trecho.
2. **Poses-chave:** as aprovadas (na queda, as da F1).
3. **Atraso por parte,** pela regra 2.
4. **Espaçamento de cada trecho,** pela regra 1.
5. **Pausas entre ações,** pela regra 4.
6. **Velocidades por peso,** pela regra 5.
7. **A mesa de fluidez.** Só o que passa vai para o Braga, com o gráfico junto.
8. **O Braga julga o movimento no site,** rolando. Imagem parada serve só para julgar pose.

## A mesa de fluidez (o portão)

Um script lê as curvas do movimento (a ação no Blender ou o clipe exportado), desenha a velocidade de cada parte ao longo do tempo e reprova:

1. Duas partes que começam ou param na mesma chave.
2. Um trecho com o pico de velocidade fora da faixa de 35% a 65%.
3. Duas ações seguidas sem pausa entre elas.
4. Um laço com salto de velocidade na emenda (a velocidade no fim tem de ser igual à do começo).

O relatório traz o gráfico e a lista do que reprovou. Corrigir curvas é permitido só para passar nesses quatro itens, até 3 rodadas; ajustar curva fora disso continua proibido ([[Tentativas]]).

**O que anda com a rolagem** (o tombo, o giro e a descida do escolhido na queda, 2026-12-08): a mesma régua, medida na rolagem em vez do tempo, está em `tools/medicao/fluidez.mjs`. Ela corta cada curva de `src/render/scenes/queda-coreografia.js` em trechos e reprova o pico fora de 35% a 65%, o trecho que começa ou termina rápido, salto, quina, tranco, parada abrupta e trava (pausa longa entre duas ações). Passa antes de o Braga ver, com o gráfico junto. Nasceu de uma falha: o tombo de 2026-12-07 acelerava até deitar e parava de uma vez, e o Braga viu a parada antes da mesa.
