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
- No tom novo da sessão 4 (E1, 2026-12-13), a luz dele são duas luzes sem reflexo, calculadas no material da cidade: uma difusa em volta dele e uma pintada na tela. É a pintada que põe claro atrás das mãos pretas, como nas pranchas, que foram pintadas do mesmo jeito.
- O ponto branco que disputava com ele era reflexo numa vidraça lisa: o do sol da cena e, perto dele, o da luz pontual. Um reflexo assim estoura mesmo com a luz fraca; só some apagando a luz ou tirando o reflexo.
- Silhueta que deixa a luz vazar: a silhueta não pinta cor na cena, só grava no alfa o quanto cobre, e o pós a deixa preta depois dos raios e do brilho. Assim a luz dele vaza em volta do preto e entre os dedos, mesmo com a mão na frente.
- O relâmpago acende a cidade de volta. Com a cidade escura, o clarão em dois tons perdia o fundo branco; no clarão, o escuro sai.
- O filtro de TV levanta o preto a 0,03 no site inteiro: nenhuma cena fica mais escura que isso sem mexer nele.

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

## O apagar: escuro, mas com as mãos à vista (E3.2, 2026-12-14)

- O escuro da prancha se mede por anéis em volta dele (perto, meio e longe). Chegar ao número dela apagando tudo fez as mãos sumirem de 0,875 em diante: mão preta só se lê contra alguma luz.
- O que apaga é a luz dele na cidade (longe e no meio). O que fica é a luz pintada atrás das mãos, mais fraca e mais larga, porque as mãos de hoje são maiores na tela que as da prancha (a lente fecha).
- O número da prancha é guia, não alvo: o tom do site fica um pouco acima dela de propósito, e a imagem decide.
- Uma curva nova que só vale de um ponto em diante ganha uma chave nesse ponto com o valor que a antiga tinha lá: antes dele, nada muda, e isso se confere pela conta e por uma captura.

## Luz por cima de uma silhueta (E3.2, 2026-12-14)

- As silhuetas não pintam cor: gravam no alfa o quanto deixam passar, e o preto delas é feito no pós (o recorte). Qualquer coisa desenhada na cena depois delas, por cima, regrava o alfa: em vez de luz sobre a mão, aparece um buraco na mão, com o fundo atrás.
- Luz que tem de ficar por cima do preto (um halo dentro da palma) se soma no pós, depois do recorte. O corpo dele fica por cima porque é opaco e entra na ordem das silhuetas; um brilho somado, não.

## Montagem sobre a captura

Para julgar uma ideia antes do site, a montagem sobre a captura serve, com cuidado:

- Fontes claras da captura que não são ele (um poste, uma janela) se apagam com a cor da cidade em volta, não com preto: escurecer para preto deixou manchas.
- A luz dele nas fachadas pode sair da textura da própria captura, caindo com a distância.
- A prancha é mais bonita que o site porque tem truques que o site não tem. Toda prancha diz quais truques usou.

## Cor

- O verde dele (#00d639), o preto e o branco puxado para o verde do relâmpago. Vermelho e azul só nas pílulas. Sem roxo.
- Uma máscara ou um atlas que precisa sair igual em WebGPU e em WebGL é lido como dado: sem espaço de cor, sem mipmap, com filtro linear (a configuração do retrato do hero).
- Num shader portado de um site com outra paleta, as cores recolorem no shader (os cabos do corredor foram para o verde pelo matiz).

## Silhuetas e ordem de desenho (E2, 2026-12-13)

- Um material opaco é desenhado antes de todos os transparentes, seja qual for o número da ordem. As silhuetas são transparentes: com o corpo dele opaco, toda silhueta passava por cima dele. Para ele ficar sobre a mão do clarão e fora da sombra, o material dele é marcado como transparente (segue opaco na imagem) e entra na ordem delas. O preço: a chuva deixa de riscar por cima dele.
- Várias máscaras num arquivo com perda vazam umas nas outras. No escuro não se vê; no clarão, com o fundo branco e o limiar baixo dos dois tons, o preto sai roído. As figuras são lidas quase em dois valores (dentro e fora).
- Uma sombra feita como mancha por cima da tela escurece também o brilho em volta dele. Serve para julgar a ideia; a de verdade tira só a luz dele das fachadas, no material da cidade.
- A sombra de verdade (E3.3, 2026-12-14) precisou de três coisas para se ler: uma mão só, de dedos abertos (três mãos borradas são um vulto); parede acesa atrás dela (a luz dele abre enquanto ela passa); e um lugar longe do vão da rua, que já é escuro e engole a forma. Com a tela em pé, o lugar muda.
- Para um corpo preto sumir no escuro e só a mão aparecer, o que conta é até onde a luz dele alcança, e não a força dela: menos alcance na cidade e a luz pintada mais junta dele (E3.3, 2026-12-14). Baixar só a força apagava também o claro atrás das mãos.
- Captura para medir tom: conferir se não caiu num relâmpago de fundo (o vão da rua fica cinza). O vermelho médio da imagem denuncia: perto de 12, contra 6 a 8 sem relâmpago.

## O que o Devorador ensinou (2026-12-15)

- **Profundidade por pixel sai cara com muitas camadas.** Com `depthNode`, a placa perde o teste antecipado e pinta tudo o que está escondido. Se a profundidade só muda por um fator da distância, dá para trocar no vértice, e sai exata (`maisPerto`, em `src/render/queda/devorador.js`).
- **Com `vertexNode`, o `positionView` do pixel é refeito a partir do vértice trocado.** A forma fica certa e a luz some. A posição verdadeira vai num dado à parte.
- **Opaco com alfa próprio:** `transparent: false` com `NoBlending` grava o alfa que se pede, e o objeto entra antes da cidade, escondendo o que está atrás.
- **Esconder um grupo com luzes refaz os shaders.** Esconder só a malha.
- **`smoothstep` com as pontas trocadas e exponencial de número grande** dão número inválido: um disco preto na imagem.
