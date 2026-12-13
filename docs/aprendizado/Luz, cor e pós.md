---
tags:
  - aprendizado
  - luz
aliases:
  - Luz
  - Pós-processamento
  - Cor
criado: 2026-12-13
---

# Luz, cor e pós

Uma regra resume tudo: ou a luz dele toca, ou um relâmpago recorta.

## Uma fonte de luz

- A cidade continua com a névoa e as janelas do original, mas a única luz que age na cena é o verde dele. Os clones nunca recebem luz de frente: existem como sombra, recorte ou silhueta.
- A luz pontual dele nas paredes cai com a distância, não com o quadrado dela. Com o quadrado, ela estourava num ponto quando ele passava colado nas paredes.
- Uma luz pontual não alcança paredes que ele, na prática, não toca. Para a luz ler longe, a saída é uma luz pintada, que segue a posição dele na tela.

## Brilho só no núcleo

- O brilho (bloom) vazou em manchas onde o original não tem: os LEDs e os reflexos do corredor. O corredor ficou com a cor presa em 1 e o brilho fora; o original usa curva AgX, névoa preta e nenhum brilho ([[Porte do corredor]]).
- Num personagem aceso, uma cor só muito acima do branco engole a forma. Ele acende por dentro, com as facetas visíveis, e só a borda passa de 1 e vaza no brilho.
- Os raios saem da posição dele na tela, num passo feito a um quarto da resolução. Fortes demais, viram um cone que engole o corpo dele; ficaram em dois terços dos números das imagens da Q1.

## O clarão

- No clarão, a imagem vira dois tons: o fundo estoura em branco puxado para o verde, tudo que é escuro vira recorte preto, e ele é o único ponto de cor.
- O brilho apaga enquanto dura o clarão: a mão toda preta e só o escolhido, pequeno, em verde, ficou melhor que um brilho na palma ([[Decisões]], 2026-12-05).
- Dois golpes em menos de 0,6 s, com um tempo no pico para a imagem se ler. Nunca mais de 3 golpes de luz por segundo, somando tudo. Com reduzir movimento, nenhum.

## A luz que é tomada

Nas pranchas dos quadros-chave (2026-12-12), o que fez a cena pesar foi a cidade escurecer conforme as mãos cobrem a luz, a luz dele acender as fachadas perto, as mãos cortarem essa luz na parede, e o brilho vazar por cima das bordas pretas, mostrando a luz escapando entre os dedos. O site ainda não tem o escurecer nem o vazamento: é a primeira diferença a medir quando as mãos chegarem ao site.

## Montagem sobre a captura

Para julgar uma ideia antes do site, a montagem sobre a captura serve, com cuidado:

- Fontes claras da captura que não são ele (um poste, uma janela) se apagam com a cor da cidade em volta, não com preto: escurecer para preto deixou manchas.
- A luz dele nas fachadas pode sair da textura da própria captura, caindo com a distância.
- A prancha é mais bonita que o site porque tem truques que o site não tem. Toda prancha diz quais truques usou.

## Cor

- O verde dele (#00d639), o preto e o branco puxado para o verde do relâmpago. Vermelho e azul só nas pílulas. Sem roxo.
- Uma máscara ou um atlas que precisa sair igual em WebGPU e em WebGL é lido como dado: sem espaço de cor, sem mipmap, com filtro linear (a configuração do retrato do hero).
- Num shader portado de um site com outra paleta, as cores recolorem no shader (os cabos do corredor foram para o verde pelo matiz).
