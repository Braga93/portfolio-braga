---
tags:
  - aprendizado
  - animacao
aliases:
  - Movimento pela rolagem
  - Coreografia por progresso
criado: 2026-12-13
---

# Animação pela rolagem

No site, quem toca a animação é a rolagem. Isso muda as regras do tempo: o visitante pode parar, voltar e acelerar. A teoria geral está em [[receita-da-fluidez]] e [[organic-motion]]; aqui fica o que a queda ensinou.

## A régua

- A seção da queda tem 1100vh: 10 telas de rolagem. 0,10 de progresso é uma tela; 0,01 é um décimo de tela, mais ou menos um clique da roda do mouse. Uma batida de 0,06 dura uns seis cliques.
- A queda é a última seção, então o percurso dela é a altura menos uma tela.
- Rolando rápido, os eventos se juntam. Nada pode se perder: um clarão que cai junto de outro espera a vez.

## Tudo é função do progresso

- Pose, luz e sombra são funções de `progresso` (0 a 1 da seção) e de `segundos`. Rolar de 0,80 a 0,30 e voltar dá o mesmo quadro.
- O que evolui no tempo (amortecimento, molas, partículas, contadores) usa `dt` limitado ([[organic-motion]]).
- A câmera e o giro da cidade andam num progresso amortecido, o "caminho". O que precisa casar com o giro (o giro do escolhido) usa o mesmo caminho; o que precisa casar com a rolagem crua (a descida dele) usa o progresso.
- A exceção são os clarões: disparam ao cruzar o ponto, descendo ou subindo, e tocam pelo relógio. Um salto que cruza mais de um ponto dispara só o último; se a cena fica mais de 1 s sem ser desenhada, o clarão que esperava é esquecido.

## As curvas num lugar só

- As curvas do personagem vivem em `src/render/scenes/queda-coreografia.js`, em funções puras, sem three. A cena desenha com elas, `tools/medicao/fluidez.mjs` confere e grava `coreografia.json`, e o Blender lê esse arquivo (o vento da gravação 3D segue o giro dele).
- Quando uma conta precisa existir em dois arquivos (o giro da rua em `cidade.js` e na coreografia), a cópia leva o aviso "se lá mudar, muda aqui".

## Velocidade sem quina: a lombada

- Um movimento que sai do repouso, acelera, tem um pico e volta ao repouso se escreve pela velocidade, não pela posição. A lombada é a distribuição beta com expoentes inteiros a e b: a velocidade cresce como t^(a−1), morre como (1−t)^(b−1) e tem o pico em (a−1)/(a+b−2). Com a = 3 e b = 4, o pico fica a 40% do trecho, como num alcance real.
- Duas lombadas que se encostam dão uma pausa curta sem trava: a velocidade passa um instante quase em zero e a ação seguinte sai dela de leve. Foi assim que o tombo e o giro dele pararam de ter uma parada seca.
- Movimentos somados (a descida e a subida até o meio da tela) param juntos, e a soma continua indo sempre para o mesmo lado.

## Pousar sem tranco

- A freada boa leva velocidade e aceleração a zero juntas. A descida dele usa a velocidade (1 − t^k)², com k = 3: quase constante no começo e assenta sem tranco.
- A curva anterior, 1 − (1 − t)^1,6, parava com a freada indo ao infinito no último instante. A checagem apontou o tranco.

## O personagem na tela

- O escolhido gira só no plano da tela, uma volta inteira: entra em pé fora da tela, tomba de costas e gira 270° até ficar em pé de novo. Termina na pose em que entra.
- Para a cabeça entrar pelo lado certo sem ele ficar de bruços, o corpo dá meia volta em volta do próprio "para cima" e daí em diante só gira no plano.
- O grupo das figuras já gira com a rua; o giro do personagem desconta esse giro para a cabeça apontar onde a tela pede.
- Uma entrada totalmente reta parece dura. Entrar já inclinado uns 20 a 25° resolveu (v7).

## Clipes tocados pela rolagem

- Um clipe gravado no Blender toca por `AnimationMixer.setTime`, numa faixa da rolagem (a gravação inteira dele vai de 0,10 a 0,90). Com reduzir movimento, fica o primeiro quadro.
- Atlas a 15 qps ficou robótico: misturar imagens não interpola pose ([[receita-da-fluidez]]).

## Reduzir movimento

Com reduzir movimento: nenhum clarão nem tremor; o que conta a história entra em fusão lenta perto do seu ponto, e o personagem fica parado. Sem isso, a história some para quem liga a opção ([[Decisões]], 2026-12-05).
