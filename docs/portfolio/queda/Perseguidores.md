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
> **Aprovado pelo Braga em 2026-12-15** ("sim, comece pela P0"), com as cinco recomendações (G1 a G5). A ideia de base: **o Desabamento junto com o Erro.** **P0 · A queda limpa: PASSOU em 2026-12-15** ("sim, siga para a P1"; `testes/queda/perseguidores-p0-limpa.jpg`). Da P1 em diante o assistente segue sozinho, com o Braga longe do PC ("pode prosseguir com o plano sem minha permissão"): em cada portão vale a recomendação do assistente, e o julgamento do Braga fica para o fim. **P1 a P7: feitas em 2026-12-15.** O Braga viu no site e pediu correções: a fera fica, mas ela e o Erro têm de conversar melhor. O plano está em [[#Rodada 2 · A fera e o Erro]]. **Ele comparou os três modos no site e confirmou o C, o puxão**; o A e o B saíram do código. Pediu de volta a aproximação da versão antiga, e a vinda foi refeita (`testes/queda/devorador-vinda.jpg`). Depois pediu a fera vindo de cima, a garganta viva e a pulsação rara: feito ("De cima", no fim; `testes/queda/devorador-de-cima.jpg`). Depois pediu que ela saísse da fresta por onde ele cai, e uma ideia nova para o Erro: feito ("Da fresta", no fim; `testes/queda/devorador-da-fresta.jpg`). **O novo Erro, a rua arrancada, está aprovado.** A correção que ele pediu junto, a fera atravessando prédios, está feita ("Sem atravessar", no fim) e **aprovada**. Da Rodada 2 falta a R4: os qps com a máquina parada e um celular de verdade.
> Este é o plano só dos perseguidores. Vale sobre as partes deles no [[Plano da sessão 4]]; para o resto da queda, o outro continua valendo.

**Congelado (só se mexe por exceção, com o sim do Braga):** a câmera, o escolhido e o cenário. Estão aprovados. (Exceção de 2026-12-23: o monstro, a entrada dele e os movimentos do personagem foram refinados e estão no site desde esse dia, em [[Refino da queda]] e em [[Entrada na fresta]], que levou também a cor de concreto claro e a luz das paredes durando mais. Onde este plano discordar, valem os dois.)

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
5. **Uma luz só, a dele.** O bicho é preto; o que se vê dele é o que a luz do escolhido toca. Quanto mais perto, mais se vê. *Mudou com a entrada nova (o Braga, 2026-12-23): o corpo é de concreto claro, com a garganta escura ([[Entrada na fresta]]).*
6. **Só verde, preto e o branco das janelas.** Vermelho e azul são das pílulas. *Com a entrada nova, no site desde 2026-12-23, entrou o cinza do concreto.*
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
| O Erro na página (**saiu em 2026-12-15**, a pedido do Braga: [[Fim da queda]]) | `src/scripts/erro-pagina.js` | As letras do topo já são peças soltas (o texto embaralhado); elas descolam e são puxadas |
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

## Rodada 2 · A fera e o Erro

> [!info] Estado
> **O Braga escolheu o C em 2026-12-15** ("C, mas gostaria de ter um vislumbre no site dos três modos"). Ele comparou os três rolando e confirmou o C no mesmo dia. A prancha da escolha: `testes/queda/devorador-conversa.jpg`. Nela, a cidade, ele e a fera são capturas do site; só a forma do que some é esboço.

### O que o Braga disse

- A versão da P1 tinha uma entrada boa e com sentido, e uma mordida só, que engolia o escolhido inteiro. A finalização piorou.
- A pulsação é boa, mas repetitiva demais.
- O crucial: o Erro não deixa espaço para o protagonismo da fera, e a tela fica poluída, sem tempo de digerir.
- A silhueta do raio de 0,33 não tem pé nem cabeça: sai, e fica só o raio comum.

### O diagnóstico

Hoje o Erro tem vida própria: rói sozinho, longe da boca, o tempo todo. Por isso disputa a tela com a fera em vez de contar o que ela faz. De 0,42 a 0,80 há sempre três ou mais coisas se mexendo além dela.

### A regra nova

1. **Só a fera come.** Nada some sem um gesto dela, e o que some tem a marca da boca dela.
2. **O preto é o palco.** O que foi comido é preto limpo, sem código e sem blocos soltos. Sobre ele a fera se lê inteira, com o tronco.
3. **Uma coisa por vez.** Um gesto, a consequência, um respiro. Nunca dois acontecimentos juntos até a engolida.
4. **A engolida é o único momento em que tudo acontece junto.** Ele, o resto da tela e as letras vão de uma vez só.

### A história, de 0 a 1 (no caminho A)

| Rolagem | A tela | A fera | O que se sente |
| --- | --- | --- | --- |
| 0,00–0,46 | Inteira. Em 0,33, um raio comum | Não existe | Ele cai sozinho |
| 0,46–0,48 | A primeira bocada: um pedaço do alto some de uma vez, com a marca dos dentes | Não se vê | Alguma coisa mordeu |
| 0,48–0,55 | Parada. A marca fica lá | — | **Respiro** |
| 0,55–0,57 | A segunda bocada, maior | — | Está mais perto |
| 0,57–0,70 | Nada mais some; o preto só abre passagem para o corpo dela | Sai da mordida já formada, num movimento só, e vem para ele | É isso que come |
| 0,70–0,76 | Parada | A boca aberta em volta dele, respirando | **O respiro mais longo: ela é a protagonista** |
| 0,76–0,82 | Tudo o que resta vai junto, com as letras do topo | Passa por cima dele e fecha de todo | Acabou |
| 0,82 | Preto | A pulsação: uma onda só corre pelo corpo | Ele foi engolido |
| 0,82–0,90 | Preto | A luz dele sai só pelas janelas, pisca três vezes e apaga | Está sendo digerido |
| 0,90–1,00 | Preto, a brasa e a frase | — | Silêncio |

### Os três caminhos (muda só como a tela é comida antes da engolida)

| | Como é | A favor | Contra |
| --- | --- | --- | --- |
| **A · A mordida** (recomendado) | Bocadas com a marca dos dentes, paradas entre uma e outra | O Erro vira prova da fera antes de ela aparecer, e a entrada ganha um motivo | O desenho da marca precisa ler como mordida, e não como recorte |
| **B · O rastro** | A tela só some onde ela já passou | O mais limpo | Perde o "falta alguma coisa" antes dela; o Erro quase some |
| **C · O puxão** | A imagem inteira é esticada para a boca | Tudo aponta para a fera | É o mais agitado, e mexe na cidade, que está aprovada |

### O que sai e o que fica

- **Sai:** os prédios voando na montagem, a mordida que erra, a fresta, o entulho sugado, o código no fundo, os blocos que roem sozinhos, os clarões em preto e branco de 0,33 e 0,69 e o apagão de 0,812 (com a boca fechando de todo, o preto já vem dela).
- **Fica:** a garganta, a coroa de torres, a luz dele nas peças, as janelas, as três piscadas, o aperto a cada uma, a frase das letras roubadas, o MENU sempre inteiro e o modo de reduzir movimento.
- **Muda:** as letras do topo vão todas na engolida, e não aos poucos. A pulsação acontece na engolida e, com a rolagem parada, de tempos em tempos (de 8 a 14 segundos, nunca no mesmo ritmo). O corpo fica um pouco mais visível sobre o preto.

### O workflow

Uma etapa por vez, cada uma com algo para rolar, uma pergunta e parada. No máximo três rodadas cada.

| Etapa | Entrega | Portão | Saída |
| --- | --- | --- | --- |
| **R1 · A fera sozinha** | A entrada da P1, uma mordida só, fechada de todo, sem nada do que sai. O preto, simples, atrás dela | "ela voltou a ser a protagonista?" | Voltar ao commit da P7 |
| **R2 · A mordida na tela** | A tela comida do jeito escolhido, com as letras indo na engolida | "parece que foi ela que comeu?" | O caminho B, o mais simples |
| **R3 · Os respiros** | Os tempos da tabela e a pulsação rara | "dá tempo de ver cada coisa?" | Esticar a pausa de 0,70 e tirar a segunda bocada |
| **R4 · A conferência** | Celular, `?webgl`, reduzir movimento, fluidez, a câmera, ele e o cenário iguais, e os qps com a máquina parada | O Braga rolar a queda inteira e dizer que está pronta | — |

#### Andamento da R1 e do vislumbre (2026-12-15; espera o Braga)

**Os modos A e B saíram do site em 2026-12-15,** com a opção `?erro=` e a escolha do `?debug`, depois de o Braga confirmar o C.

**A base, igual nos três:**

- A fera entra já formada, vinda de fora da tela, num movimento só (0,50 a 0,69). Fica de boca aberta em volta dele (0,69 a 0,76). Passa por cima e fecha de todo (0,76 a 0,82).
- Saíram a mordida que erra, os prédios voando, o entulho, o código, os blocos soltos, os dois clarões em preto e branco e o apagão. Em 0,33 fica um relâmpago comum.
- As torres do lado da câmera ficam recolhidas com a boca aberta e descem por último, como uma tampa. Assim a garganta aparece inteira e, no fim, não sobra fresta.
- A pulsação: uma na engolida; fora dela, a cada 9 a 15 segundos. A boca respira devagar, e no puxão a imagem cede junto com o fôlego.
- As letras do topo vão todas na engolida.
- Com ela em cena, a chuva passa por trás dela e somem as gotas coladas na câmera.

**O puxão mudou em relação ao esboço:** a imagem só estica em volta da boca, e a borda da tela não sai do lugar até a engolida. No esboço a tela inteira encolhia, e era por isso o mais agitado dos três.

| Conferência | Resultado |
| --- | --- |
| A câmera, ele e o cenário até 0,40, com reduzir movimento | PASSOU: nenhum ponto mudou |
| Celular em pé em `?webgl`, reduzir movimento | PASSOU |
| Fluidez das curvas; build | PASSOU |
| Custo por quadro, medida relativa com o PC em uso | Perto de 2% até 0,72, 7% em 0,80 |
| Qps pelo medidor | NÃO TESTADO, fica para a R4 |

#### A vinda (2026-12-15; a distância ficou, a direção mudou: ver "De cima")

O Braga, com os três modos no site: "o C continua sendo o escolhido, porém hoje ele está apenas aumentando de tamanho". Na versão antiga "o espectador conseguia ter uma dimensão da grandeza do monstro enquanto ele vinha": estava longe e agora está perto, e "sempre foi grande", por um pescoço "esticando e crescendo ao mesmo tempo".

**O que estava errado:** na base nova o assistente fez o rabo andar junto com a boca, e o raio crescer. O corpo se escondia atrás da própria boca, e só o tamanho mudava.

**Como ficou** (`CAMINHO`, `VINDA` e `faltaEm`, em `roteiro.js`; `montarEspinha`, em `devorador.js`):

- **O tamanho dela não muda.** Quem a faz crescer na tela é a distância, de mais de cem unidades até ele.
- **O rabo fica preso no horizonte,** no vão escuro da rua abaixo dele, o abismo para onde ele cai. A cabeça avança por uma curva fixa, e o pescoço estica atrás.
- **A curva dá a volta nele pela esquerda** e desce por cima. É isso que deixa o corpo à vista: vindo reto para a câmera, ele some atrás da boca.
- **De longe se veem só as janelas,** uma fileira de luzes. A luz dele acende o pescoço aos poucos, do lado virado para ele.
- **O puxão cresce com a proximidade.**
- **No celular em pé** o arco encolhe na largura, para caber.

| Rolagem | A fera |
| --- | --- |
| 0,48 a 0,54 | Um fio de luzes sai do abismo |
| 0,54 a 0,60 | Contorna pela esquerda |
| 0,60 a 0,68 | O corpo inteiro em volta dele, e a cabeça desce |
| 0,68 a 0,76 | De boca aberta, quase parada |
| 0,76 a 0,82 | Engole, como antes |

Para mexer no caminho: `material/queda/devorador/esquema.py` desenha o corpo na tela em doze pontos da rolagem, com a câmera do site, em segundos.

| Conferência | Resultado |
| --- | --- |
| A câmera, ele e o cenário até 0,40, com reduzir movimento | PASSOU: nenhum ponto mudou |
| Fluidez; solavancos, quadro a quadro, de 0,42 a 0,97 | PASSOU |
| Celular em pé em `?webgl`, reduzir movimento, build | PASSOU |
| Custo por quadro, medida relativa com o PC em uso | Até uns 10% a mais; duas medidas, e o ponto mais caro mudou de uma para a outra (0,68 e 0,50), dentro do ruído |
| Qps pelo medidor; um celular de verdade | NÃO TESTADO, ficam para a R4 |

#### De cima, e a garganta viva (2026-12-15; a garganta e os pulsos ficaram; o caminho mudou: ver "Da fresta")

O Braga, depois de ver a vinda: "o monstro vem de cima, não de baixo", como na P1; "o interior da boca perdeu um pouco de vida"; e "em alguns momentos pode se encaixar uma pulsação, como algo natural do próprio monstro, sem tornar excessivamente repetitivo".

- **O caminho** (`CAMINHO`, em `roteiro.js`): o rabo fica preso no alto, junto do vão da rua, de onde ele caiu. O corpo atravessa o topo da tela, e a cabeça desce em diagonal. Os pontos agora são dados na tela, e ela desconta 85% do giro da câmera (`fica`): presa à cidade, começava fora do quadro e acabava vindo do lado.
- **A garganta** (`ANEIS_DA_GARGANTA` e `FOME.garganta`, em `devorador.js`): sete anéis de prédios com a fachada virada para quem olha. Abrem e fecham um depois do outro, puxando para o fundo, e as janelas clareiam junto. A força vai e vem: tem hora que quase para.
- **A pulsação** (`PULSOS`, em `roteiro.js`; `FOME.engole`): em 0,635, com o pescoço à vista; em 0,725, de boca aberta, só se a anterior já passou; e na mordida. Parado, uma a cada 9 a 15 s. O corpo aperta antes de inchar, e a força e a velocidade mudam a cada vez.
- **O centro do puxão** (`ondeApareceNaTela`, em `pos/lente.js`): a lente de TV amplia a imagem uns 25%, e o puxão não contava com isso. A imagem ia para um ponto fora da boca, e a fera de longe tinha uma sombra solta.

| Rolagem | A fera |
| --- | --- |
| 0,48 a 0,54 | Um fio sai do alto, junto do vão da rua |
| 0,54 a 0,62 | Atravessa o topo, e o pescoço estica atrás |
| 0,62 a 0,70 | A cabeça desce sobre ele; a primeira pulsação |
| 0,70 a 0,76 | De boca aberta, com a garganta viva |
| 0,76 a 0,82 | Engole, como antes |

Para mexer no caminho: `material/queda/devorador/natela.py` desenha o corpo na tela em doze pontos da rolagem, com a câmera e a lente do site.

| Conferência | Resultado |
| --- | --- |
| A câmera, ele e o cenário, em 0,10, 0,20, 0,32 e 0,40, com reduzir movimento | PASSOU: nenhum ponto mudou |
| Fluidez; solavancos, quadro a quadro, de 0,42 a 0,97 | PASSOU |
| Celular em pé em `?webgl` (simulado), reduzir movimento, build | PASSOU |
| Custo por quadro, medida relativa com o PC em uso | Até uns 10% a mais, dentro do ruído da medida |
| Qps pelo medidor; um celular de verdade | NÃO TESTADO, ficam para a R4 |

#### Da fresta, e o Erro é a rua (2026-12-15; **aprovado pelo Braga**: "sim, fico com o novo Erro")

O Braga: "hoje a fera sai do absoluto nada, ela deve também estar parte do cenário"; tem de sair "no sentido da queda ou pela fresta que o escolhido cai". E, sobre o sugamento, pediu "uma nova ideia para a deterioração do Erro, para conversar com o cenário e a fera".

**O que estava errado:** ela era desenhada por cima de toda a cidade, e o rabo acabava no meio de uma parede. O caminho também ignorava que a rua se torce com a distância.

**A fresta** (`CAMINHO`, em `roteiro.js`; `maisPerto` e `porNaRua`, em `devorador.js`):

- A rua é uma trincheira de umas 2,4 unidades de largura, quase a grossura dela. O caminho agora é dado em coordenadas da rua (quanto acima dele, a que distância) e torce junto com ela.
- Longe, ela conta com a distância de verdade: as paredes a escondem, e só se vê o que a fresta deixa ver. Perto dele volta o truque de antes, para ficar inteira.
- **A rua abre para ela passar:** as paredes se afastam dos dois lados. Sem isso as da frente picotavam o corpo. (A conta mudou em "Sem atravessar".)

**A ideia nova: o Erro é a rua** (`ARRANCA` e `ENGOLE`, em `roteiro.js`; `morder`, `voar` e `ARRANCAR`, em `cidade/cidade.js`). Em vez de esticar a imagem, os prédios se soltam das paredes, giram e voam para dentro da boca. Como a cidade já sobe passando por ele, acontece até com a rolagem parada. É o Desabamento e o Erro na mesma coisa: ela é feita do que come. O puxão da imagem ficou só para a engolida (0,765 a 0,826), com a chuva e o fundo.

| Rolagem | O que se vê |
| --- | --- |
| 0,53 a 0,58 | Janelas acesas no alto da fresta, entre as paredes |
| 0,58 a 0,66 | Ela desce espremida, e a rua abre |
| 0,60 a 0,76 | Os prédios se soltam e voam para a boca |
| 0,76 a 0,82 | Vai a rua inteira, e ele |

Para ajustar: `soltos` (quantos se soltam), `pedaco` (o tamanho deles no ar) e `LUZ_NOS_SOLTOS` (o brilho), em `cidade.js`. Para o caminho: `material/queda/devorador/ver_corpo.py` desenha a rua torcida e o corpo, com o que as paredes tapam em cinza. (Desde a entrada nova, de 2026-12-23, quem serve é `material/queda/entrada/ver_caminho.py`: [[Entrada na fresta]].)

| Conferência | Resultado |
| --- | --- |
| A câmera, ele e o cenário, em 0,10, 0,20, 0,32 e 0,40, com reduzir movimento | PASSOU: nenhum ponto mudou |
| Fluidez; solavancos, quadro a quadro, de 0,42 a 0,97 | PASSOU |
| Celular em pé em `?webgl` (simulado), reduzir movimento, build, página normal ao vivo | PASSOU |
| Custo por quadro, medida relativa com o PC em uso | Igual com e sem ela, dentro do ruído |
| Qps pelo medidor; um celular de verdade | NÃO TESTADO, ficam para a R4 |

#### Sem atravessar (2026-12-15; **aprovado pelo Braga**: "sim, aprovada")

O Braga: "o monstro está meio que atravessando muitos prédios, meio que sem lógica alguma, tente corrigir isto sutilmente". Contado quadro a quadro com uma sonda (já tirada do código): eram **até 35 prédios ao mesmo tempo**, até 1,6 unidade para dentro do corpo.

- **O que estava errado:** a rua abria num tanto fixo pela rolagem, sem olhar a grossura nem a posição do corpo; quando a rua se torce, o pescoço sai do meio da fresta; e parte dos prédios que voavam parava no meio do caminho ou cortava por dentro dela.
- **A rua abre na medida do corpo** (`afastado` e `ABRIR`, em `cidade.js`; `corpoNaVista`, em `devorador.js`): a fera diz à cidade onde está, em 22 esferas, as do tronco e as da coroa. Cada prédio se afasta só o que falta para não ser atravessado, com uma folga, e os vizinhos cedem cada vez menos.
- **Os que voam dão a volta:** até a metade do voo contornam o corpo, e só entram nele pela boca. Só se soltam os que ainda estão abaixo dela, e o voo sempre termina antes de a rua os trazer até ela.

| Conferência | Resultado |
| --- | --- |
| Prédios atravessados, de 0,48 a 0,82 | PASSOU: nenhum (antes, até 35) |
| Prédios voando por dentro do corpo | PASSOU: nenhum |
| A câmera, ele e o cenário, em 0,10, 0,20, 0,32 e 0,40, com reduzir movimento | PASSOU: nenhum ponto mudou |
| Fluidez, solavancos, celular em pé em `?webgl` (simulado), reduzir movimento, build, página normal ao vivo | PASSOU |
| Custo por quadro, medida relativa com o PC em uso | Igual com e sem ela, dentro do ruído |
| Qps pelo medidor; um celular de verdade | NÃO TESTADO, ficam para a R4 |

(A contagem usa o corpo em esferas, sem as poucas torres que escapam da linha dele, e não vê o vaivém lento das paredes, que a folga cobre.)
