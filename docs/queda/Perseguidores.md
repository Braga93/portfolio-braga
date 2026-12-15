---
tags:
  - queda
  - plano
aliases:
  - O Devorador
  - Workflow dos perseguidores
criado: 2026-12-15
---

# Perseguidores

> [!info] Estado
> **Aprovado pelo Braga em 2026-12-15** ("sim, comece pela P0"), com as cinco recomendações (G1 a G5). A ideia de base: **o Desabamento junto com o Erro.** **P0 · A queda limpa: PASSOU em 2026-12-15** ("sim, siga para a P1"; `testes/queda/perseguidores-p0-limpa.jpg`). Da P1 em diante o assistente segue sozinho, com o Braga longe do PC ("pode prosseguir com o plano sem minha permissão"): em cada portão vale a recomendação do assistente, e o julgamento do Braga fica para o fim. **P1 a P7: feitas em 2026-12-15**, com o Devorador inteiro no site (`testes/queda/perseguidores-devorador.jpg`). **Falta:** o Braga rolar a queda e dizer se está pronta, e a leitura oficial dos qps com a máquina parada. Só então a tag.
> Este é o plano só dos perseguidores. Vale sobre as partes deles no [[Plano da sessão 4]]; para o resto da queda, o outro continua valendo.

**Congelado (só se mexe por exceção, com o sim do Braga):** a câmera, o escolhido e o cenário. Estão aprovados.

**A sensação:** consumir. A todo custo, não importa o que está na frente. O alvo é ele.

## A criatura

Nome de trabalho: **o Devorador.** Um bicho só, feito dos prédios que ele arranca, que sai do buraco que ele mesmo come na imagem.

- **O corpo é o Desabamento.** O que ele arranca da cidade vira corpo. Ele começa pequeno e termina maior que a tela.
- **A mordida é o Erro.** O que ele arranca da imagem vira buraco: preto, em blocos, com o código do que foi comido correndo no fundo. O buraco avança com ele, e chega à página: as letras do site também são comida.
- **Os dois são um.** Nunca há buraco sem bicho por perto, nem bicho fora do buraco.

A história em sete quadros está em `testes/queda/perseguidores-historia.jpg`.

### Regras de desenho

Contra o que o Braga apontou (designs inferiores, sem impacto, poluído):

1. **Uma forma que se lê em um segundo:** um tronco que vem do alto e da esquerda e acaba numa boca em anel. Vista pequena e preta, a silhueta já diz o que é.
2. **Um lado só.** O lado direito da tela fica limpo até 0,80.
3. **Em volta dele, vazio.** Nenhuma peça solta a menos de um corpo de distância dele até 0,72. É o vão que dá medo.
4. **Peça grande na frente, miúdo no fundo.** Nunca entulho espalhado por igual: foi isso que poluía.
5. **Uma luz só, a dele.** O bicho é preto; o que se vê dele é o que a luz do escolhido toca. Quanto mais perto, mais se vê.
6. **Só verde, preto e o branco das janelas.** Vermelho e azul são das pílulas.
7. **Sem mãos, sem rosto, sem terno.** Nada dos perseguidores antigos volta.

## A história, de 0 a 1

A câmera, a passagem, o tom e o corpo dele ficam como estão. Muda só quem o persegue.

| Rolagem | O que o Devorador faz | O que ele consome | O que se sente |
| --- | --- | --- | --- |
| 0,00–0,33 | Nada. Só uma janela ou outra falha ao longe | — | Algo está errado |
| 0,33 (clarão) | Por um instante se vê, longe, uma massa onde deveria haver céu | — | É enorme |
| 0,42–0,52 | Um pedaço da imagem some no alto. A sombra dele cruza a parede | O canto da tela | Falta alguma coisa |
| 0,52–0,62 | O corpo sai do buraco, montando-se com os prédios | Prédios | É isso que faltava |
| 0,62–0,72 | Alcança-o. A boca abre atrás dele | A chuva e o entulho, sugados. O nome no topo da página | Vem por cima de tudo |
| 0,71 (clarão) | Vê-se por dentro da boca: andares e mais andares | — | Não tem fundo |
| 0,72–0,79 | Morde e erra por pouco, duas vezes | A imagem em volta dele, o resto do topo da página | Ele não vai parar |
| 0,79–0,82 | Os andares se fecham em volta dele | O escolhido | Acabou |
| 0,82–0,90 | Só resta o bicho no preto. A luz vaza pelas janelas e pulsa três vezes | O resto da imagem | Ele está sendo digerido |
| 0,90–1,00 | Nada. Preto, a brasa e a frase do fim | — | Silêncio |

**A frase do fim** ("E esta esperança está morta") se monta com as letras que ele comeu do topo da página: umas brancas e tortas, vindas do nome e do menu, e o resto apagado.

## Como entra no site

| Parte | Onde | Como |
| --- | --- | --- |
| O roteiro | `src/render/queda/roteiro.js` | Curvas novas, funções puras do progresso: a espinha, a grossura, a boca, o fechar e o avanço do buraco |
| As peças | `public/queda/devorador.glb` | De 6 a 8 pedaços de prédio, refeitos leves no Blender (no máximo 150 triângulos cada um), com a textura do quarteirão da cidade |
| O corpo | `src/render/queda/devorador.js` | Perto de 440 peças em instâncias, postas ao longo da espinha por quadro no worker, como os blocos da cidade, sem esqueleto |
| A luz | a mesma conta da cidade | A luz dele nas peças, igual à das fachadas |
| O Erro na imagem | `src/render/pos/erro.js` | Um passo no pós, antes da fita de TV, para ela passar por cima. Fora do trecho fica desligado e não custa nada |
| O Erro na página | `src/scripts/erro-pagina.js` | As letras do topo já são peças soltas (o texto embaralhado); elas descolam e são puxadas |
| O movimento | relógio e rolagem | A história na rolagem; a fome (engolir, tremer, sugar) no relógio. Rolando para cima, ele cospe de volta |

**O que sai do site:** os homens de terno, as mãos, a sombra da mão, a massa e as máscaras dos clarões, com as ferramentas e o código delas. Ficam na tag `queda-pronta` e em `material/`.

**Nada a instalar e nada a baixar.** O prédio já tem crédito (Colin.Greenall, CC BY 4.0).

## O workflow

Uma etapa por vez. Cada uma acaba com uma imagem ou com o site para rolar, uma pergunta, e para. No máximo três rodadas por etapa; na terceira, vale a saída escrita.

### P0 · A queda limpa

- **Entrega:** o site sem perseguidor nenhum. A luz dele continua apagando no fim, com os pulsos e a brasa.
- **Conferência:** a câmera, o escolhido e o cenário comparados com os de antes, ponto a ponto, em dez posições, com reduzir movimento.
- **Portão:** "a queda está limpa, e nada do que você aprovou mudou?"
- **Saída:** voltar ao commit anterior.

#### Andamento da P0 (2026-12-15; o Braga: "sim, siga para a P1")

- **Saiu do site:** os homens de terno, as mãos, a sombra da mão, a massa, as máscaras e os três clarões marcados, com a opção "mãos" do `?debug`. São cinco imagens a menos em `public/queda` (533 para 422 KB) e mais de 400 linhas a menos no código do site. Ficam na tag `queda-pronta` e em `material/queda/guardados-2026-12-15/`.
- **Ficou, porque é do cenário ou dele:** a luz dele que abre na parede de 0,37 a 0,60 (nasceu com a sombra da mão; é onde a do Devorador vai passar), a reação dele em 0,80, os três pulsos, o corte, a brasa, e o relâmpago de fundo, que é da tempestade.
- **Ficou esperando o Devorador, sem custo:** o motor dos clarões (a lista está vazia), o recorte do pós e o lugar da sombra no material da cidade.
- **O modelo dos clones continua na página de créditos** até o fim da P7.

| Conferência | Resultado |
| --- | --- |
| Doze pontos de 0,10 a 0,95, com reduzir movimento, antes e depois | PASSOU: em 0,10, 0,20, 0,32, 0,40 e 0,95 nenhum ponto da imagem mudou; nos outros, só mudou a forma dos perseguidores |
| Ao vivo, em doze pontos, sem erro no console | PASSOU |
| Rolando de 0,20 ao fim: no máximo 2 golpes de luz por segundo | PASSOU |
| Celular em pé, na reserva `?webgl` | PASSOU |
| Build, sem `@theatre`, e fluidez do roteiro | PASSOU |
| Qps, com a máquina parada (20 s por ponto) | PASSOU: 204 · 161 · 176 · 204 em WebGPU e 164 · 131 · 140 · 167 em `?webgl`. É a base para medir o Devorador |

### P1 · O desenho

- **Entrega:** em imagem parada, a folha da criatura (longe, perto, a boca aberta, fechada) e quatro quadros-chave finais, em 0,58, 0,70, 0,80 e 0,86, no nível do resto do site.
- **Portão:** "é esse bicho? ele parece que consome?"
- **Saída:** voltar à escolha das ideias. Nada é programado antes deste sim.

#### Andamento da P1 (2026-12-15; julgada pelo assistente, espera o olho do Braga)

A prancha: `testes/queda/perseguidores-p1-desenho.jpg`.

- **Como foi feita:** direto no desenhista do site, em imagem parada, e não no Blender. O plano dizia "nada é programado antes deste sim", para não gastar código num desenho que não servisse; com o Braga fora, valeu mais a lição de que prancha montada não é o site. Se o desenho não passar, é só voltar ao commit da P0.
- **A forma:** um verme de prédios. Um anel de torres é a boca; por dentro, anéis de andares sem fim; por fora, escamas de prédio e um tronco de janelas que some no preto.
- **As peças:** nove pedaços, 55 KB, com a textura que a cidade já carrega (`tools/devorador_pecas.py`). Nenhuma imagem nova.
- **O que foi reprovado no caminho:** torres compridas e abertas formavam uma mão gigante, com palma e dedos. Viraram uma coroa curta, que só estica para fechar ([[Tentativas]]).
- **A fresta:** falta a torre virada para quem olha. Com a boca fechada, é por ali que se vê a luz dele até apagar.

| Pergunta | Julgamento do assistente |
| --- | --- |
| Parece que consome? | Sim, de 0,66 a 0,89 |
| Lê-se pequeno e em preto? | De 0,66 a 0,86, sim. Em 0,58 e 0,62 ainda pouco: a boca longe se mistura com a cidade. Vai para a P3 |
| O lado direito fica limpo até 0,80? | Sim |

### P2 · A blocagem

- **Entrega:** a história inteira no site, de 0 a 1, feia: caixas simples no lugar das peças, buraco simples no lugar do Erro, com os tempos da tabela.
- **Conferência:** qps já medidos aqui, para o resto nascer dentro do orçamento.
- **Portão:** "a história se entende sem explicação, e dá vontade de rolar devagar?"
- **Saída:** cortar momentos, começando pela segunda mordida.

### P3 · O corpo

- **Entrega:** as peças de verdade, a forma, as janelas e a luz dele nelas, no site, ao lado dos quadros do P1.
- **Portão:** "está no nível do escolhido e do cenário?"
- **Saída:** menos peças e maiores.

### P4 · A fome

- **Entrega:** o movimento: arrancar, engolir (uma onda que corre do rabo à boca), crescer, sugar a chuva e o entulho, morder e errar.
- **Conferência:** a checagem de fluidez e as fases de cada mordida (armar, avançar, fechar, recolher).
- **Portão:** "ele parece vivo e faminto, rolando e parado?"
- **Saída:** só a onda de engolir e o crescer.

### P5 · O Erro

- **Entrega:** primeiro na imagem (os blocos, o código no fundo, a borda viva); depois na página (as letras).
- **Conferência:** o MENU nunca é comido e sempre funciona; as letras voltam ao passar o mouse, ao usar o teclado, ao abrir o menu e ao sair da seção; o leitor de tela lê o texto de sempre.
- **Portão:** "a página parece devorada, e não quebrada?"
- **Saída:** o Erro fica só na imagem.

### P6 · O fechar

- **Entrega:** de 0,76 a 1: os andares fechando, a luz vazando, os três pulsos, o preto, a brasa e a frase das letras roubadas.
- **Portão:** "a luz apagando dentro dele pesa mais do que antes?"
- **Saída:** fechar direto para o preto, com a brasa.

### P7 · O acabamento

- **Entrega:** celular em pé, ultralarga, reduzir movimento, `?webgl`, níveis de qualidade, qps e peso.
- **Passa se:** tudo conferido de 0 a 1 e o Braga rolar a queda inteira e disser que está pronta. Só então a tag.

### Andamento da P2 à P7 (2026-12-15; julgadas pelo assistente, esperam o olho do Braga)

A prancha: `testes/queda/perseguidores-devorador.jpg`. O vídeo, só neste computador: `material/queda/devorador/queda-devorador.mp4`.

**O que mudou em relação ao plano, e por quê:**

| No plano | Ficou | Motivo |
| --- | --- | --- |
| Duas mordidas de 0,72 a 0,79 | Uma, em 0,742 | São 0,7 tela de rolagem: duas viravam um tique. Era a primeira a cortar, pela saída da P2 |
| A sombra dele cruzando a parede em 0,42 a 0,52 | Não tem | O buraco já conta que algo falta; os dois juntos poluíam. A luz na parede continua |
| A chuva sugada pela boca | Só o entulho | A chuva é do cenário, que está congelado |
| A onda de engolir do rabo à boca | Da boca para trás | Engolir anda nesse sentido |
| O clarão de dentro da boca em 0,71 | 0,69 | Caía em cima da mordida |
| Apagão: dois instantes de preto | Preto, com só ele aceso | Ele sozinho no escuro pesa mais que a tela vazia |
| Peças postas na placa de vídeo | No worker, por quadro | É o que a cidade já faz com 1.728 blocos; são 470 peças |

**Os números que o Braga pode mexer** estão em `src/render/queda/roteiro.js` (`DEVORADOR`, `BURACO`, `MASSA`, `CLAROES`, `MORDIDAS`), em `src/render/queda/devorador.js` (`FOME`: engolir, nadar, mastigar, seguir) e em `src/scripts/erro-pagina.js` (quando cada palavra é comida).

| Conferência | Resultado |
| --- | --- |
| A câmera, ele e o cenário, contra a queda limpa, em nove pontos, com reduzir movimento | PASSOU: até 0,40 nada mudou; depois, só o Devorador, o buraco e a luz em volta |
| Solavancos, quadro a quadro, rolando de 0,16 a 1 | PASSOU: só os golpes dos clarões saltam |
| Fluidez das curvas | PASSOU; na mordida (0,69 a 0,825) a parada brusca é a batida, de propósito |
| No máximo 3 golpes de luz por segundo, rolando depressa e indo e voltando | PASSOU (3, no limite) |
| Celular em pé, ultralarga, `?webgl`, nível 2 e reduzir movimento | PASSOU |
| As letras: voltam com o mouse, o teclado e o menu; o MENU nunca é comido; o leitor de tela lê o texto de sempre; a ida e a volta aos créditos | PASSOU |
| Primeira passada sem travar | PASSOU em WebGPU; em `?webgl`, nada preso a um ponto, mas a máquina estava em uso |
| Build, sem `@theatre` | PASSOU |
| Peso | PASSOU: `devorador.glb` tem 55 KB; `public/queda`, 477 KB |
| Qps pelo medidor | **NÃO TESTADO:** o PC estava em uso. Medida relativa, no banco, com e sem ele: perto de 0% em 0,50 e 0,60, 6% em 0,72, 13% em 0,80 e mais leve de 0,86 em diante. A folga sobre o piso é de 7% em 0,50 e 17% em 0,80 |
| Um celular de verdade | NÃO TESTADO |

## Limites

| | Limite |
| --- | --- |
| Qps | No máximo 10% abaixo da [[Linha de base da sessão 4]], em WebGPU e `?webgl` |
| Peso novo | `devorador.glb` até 150 KB; `public/queda` continua abaixo de 1 MB |
| Clarões | No máximo 3 golpes por segundo. O buraco não pisca: só avança ou recua |
| Reduzir movimento | O corpo e o buraco existem e avançam com a rolagem; nada anda sozinho, e a página não é comida |

## Riscos

| Risco | O que se faz |
| --- | --- |
| Virar entulho poluído | As regras 1 a 4; o teste de olhar o quadro pequeno e em preto antes de aprovar |
| O Erro parecer defeito do site | Nunca aparece sem o bicho; a borda é viva; o MENU fica |
| Cansar na tela cheia | O vazio até 0,42 e o silêncio de 0,90 em diante |
| Pesar no celular | Menos peças no celular; o buraco tira desenho da tela, não põe |

## Decisões do Braga

Aceitas em 2026-12-15, todas como recomendadas.

| | Decisão | O que ficou |
| --- | --- | --- |
| G1 | Tirar os perseguidores antigos do site já, na P0, ou só quando o novo ganhar | Já: a queda limpa é melhor que a de hoje, e é a base de comparação |
| G2 | O Erro comer também a página (o nome e o "Vamos conversar"), ou só a imagem | A página também, com o MENU sempre inteiro |
| G3 | A frase do fim montada com as letras comidas | Sim |
| G4 | O clarão branco de 0,80 | Trocar por um apagão: dois instantes de preto quando a boca fecha |
| G5 | O nome | "O Devorador", até ele achar um melhor |
