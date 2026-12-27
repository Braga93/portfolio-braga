---
tags:
  - habilidade
  - desempenho
aliases:
  - Performance
  - FPS
  - Quadros por segundo
  - Travadas
  - Engasgo
  - LOD
  - Triângulos
  - Otimização
  - Carregamento
---

# Desempenho na web 3D

## Quando usar

Quando uma página com 3D engasga, esquenta o aparelho ou demora a abrir. Também antes de somar uma peça nova a uma cena que já pesa.
Os números são de um computador com RTX 3050 e monitor de 240 Hz, salvo quando dito.

## O essencial

- **A página e a cena dividem a mesma placa.** Com a placa cheia, a rolagem espera na fila. Aliviar a cena é o que deixa a página macia, mesmo com o desenho num worker (um script fora da página).
- **Meça antes de escolher o culpado.** O pós (os efeitos aplicados sobre a imagem pronta) parecia o vilão e quase não pesava no computador. Quem entupia a placa eram milhares de prédios inteiros com um pixel de tamanho. Num celular é diferente: ali o que mais pesa são as passadas (cada desenho de tela inteira).
- **Regularidade vale mais que velocidade.** Um quadro a cada quatro atualizações da tela, sempre, é mais macio do que dois, cinco, três, dois. Trinta firmes ganham de sessenta com tropeços.
- **Parado também custa.** Num monitor de 240 Hz, a cena desenhava até 240 vezes por segundo com ninguém mexendo.
- **Economia boa não se vê.** Cada uma foi comparada com o antes, no mesmo instante, ponto a ponto ([[Medir e testar]]).
- **O primeiro uso trava, o segundo não.** Meça sempre a primeira passagem depois de abrir a página.

## Receitas

**Geometria repetida (uma cidade, um corredor)**

1. Use versões simplificadas da peça ao longe (LOD). Um prédio de 2.956 triângulos ganhou uma de 900 e uma de 319. Como gerar: [[Do Blender para a web]].
2. Desenhe em instâncias (muitas cópias num pedido só), uma malha por versão, com o mesmo material.
3. Escolha a versão pela distância. No celular, uma folga de 5% impediu a peça na divisa de ficar trocando.
4. Desenhe do mais perto para o mais longe. A placa pula o que os da frente tapam.

Vale quando há centenas de cópias e a maioria ocupa poucos pixels.

| Cena | Triângulos por quadro, antes | Depois | Pontos da imagem que mudaram |
| --- | --- | --- | --- |
| Rua de prédios | 3 a 4 milhões | 0,9 a 1,4 milhão | 0,003% a 0,2% |
| Corredor de braços mecânicos | 1,08 milhão | 0,37 milhão | menos de 1% |

A imagem dos prédios foi comparada em 15/12; os triângulos são de 23/12, com uma peça nova na cena.

**Shader com milhões de triângulos pequenos**

- O caro não é a conta por ponto da tela. É cada dado a mais levado do vértice ao ponto.
- Medido em WebGPU: levar a posição no mundo tirou 9% dos quadros por segundo. Levar posição e normal próprias tirou 14%. Usar a posição e a normal na vista da câmera, que o material já tinha, não tirou nada.

**Ritmo dos quadros**

- Com movimento, o passo mais curto que a placa aguenta sem atrasar, com teto (170 por segundo aqui).
- Parado há mais de 1,2 s, perto de 60.
- Se os quadros atrasam, alongue o passo. Depois de um tempo em dia, tente encurtar. Se não der, espere mais antes da próxima tentativa.

**A cena no passo da página**

A página lê a rolagem num relógio e o worker desenha em outro. Às vezes a cena andava um passo, às vezes nenhum, às vezes dois. O conserto foi mandar a hora junto com a posição e calcular onde a rolagem está na hora de cada quadro. Na simulação, a tremida média caiu de 40% a 80%.

- No computador, prever até 34 ms à frente funcionou.
- No toque, prever fez a cena passar do ponto. Ali é melhor andar um recado atrás ([[Celular e navegadores]]).

**Qualidade que desce sozinha**

- Baixe só a densidade de pixels. A cena e a história continuam iguais.
- Comece no melhor nível. Abaixo de 40 quadros por segundo em duas medidas seguidas de 2 s, desça um.
- Se descer não melhorou pelo menos 10%, volte e pare de medir: a placa não era o problema.
- Pule níveis que não mudam nada. Numa tela de densidade 1, baixar o teto de 1,5 para 1 não muda coisa alguma.

**Passadas e áreas**

- Raios macios ficaram bons a um quarto da resolução, e o halo do brilho à metade.
- Se nada na cena brilha o bastante para ter halo, pule o passo: eram 13 passadas para somar zero.
- Uma cena que aparece só num painel pode ser desenhada só naquele pedaço. Num celular simulado, uma passagem entre duas cenas foi de 16,4 para 7,1 ms de placa, somando isto e menos passadas.

**Carga**

- Comprima os modelos e tire o decodificador que nenhum usa (um tinha 345 KB).
- Conte os bytes que chegam, para a barra ser honesta. Reserve parte dela para a compilação.
- Baixe só o que as cenas presentes pedem.
- Se um arquivo falha, a cena usa uma forma provisória, e o site abre.

**Achar o custo por eliminação**

1. Tire uma peça por vez e meça por pouco tempo. Uma causa apareceu assim em quatro testes de um minuto e meio.
2. Meça também com a peça desligada. Uma opção custava 1% contra a antiga, mas as duas estavam 8% abaixo da linha de base: as contas novas rodavam mesmo desligadas.

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| Travada só na primeira vez que algo aparece | Shader compilado ou textura enviada ali | Desenhar tudo uma vez atrás do carregamento ([[three.js e WebGPU]]) |
| A página engasga logo depois de abrir | O aviso de "pronto" saiu antes de a placa terminar | Esperar a placa |
| A cena fica presa em 30 depois de um tropeço | Um trecho ruim bastava para cair, e a volta só valia com a página parada | Exigir dois trechos ruins e voltar assim que o gasto por quadro mostrar folga |
| Parada de 0,13 s ao abrir um painel de texto | Sublinhado com sombra borrada no texto, na primeira vez | Trocar por uma borda |
| Tirar faces "que nunca se veem" abre buracos | A cena mudou, e as costas apareceram | Simplificar, em vez de cortar |
| Trocar uma conta por outra mais leve melhora o número e piora a imagem | Mediu antes de olhar: uma luz tinha sumido | Olhar primeiro |

Defeitos de shader e de ordem de desenho: [[three.js e WebGPU]].

**Em aberto:** no computador, a carga na primeira visita levou 8 s, contra 1,9 s na segunda, com os arquivos prontos em 1 s. A causa provável é a placa preparar os shaders do zero. Num iPhone houve uma visita de 29,4 s, sem causa provada.

## De onde veio (notas do projeto de origem)

- [[Desempenho]]: todas as voltas, com as tabelas.
- [[Medição e testes]]: o custo dos dados levados do vértice e a eliminação.
- [[Linha de base da sessão 4]]: a régua e a máquina.
- [[Conteúdo do site]]: a parada do sublinhado.
- [[Tentativas]]: as economias que deram errado.

Ver também: [[three.js e WebGPU]], [[Celular e navegadores]], [[Do Blender para a web]], [[Medir e testar]].
