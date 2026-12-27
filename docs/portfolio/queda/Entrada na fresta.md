---
tags:
  - queda
  - plano
aliases:
  - Ele se arrasta pela fresta
criado: 2026-12-23
---

# Entrada na fresta

> [!info] Estado
> **NO SITE desde 2026-12-23.** O Braga viu o filme e respondeu "Sim, aplique": a entrada pela fresta, o concreto claro e a luz das paredes durando mais (a exceção dele ao cenário congelado). O que era a queda até ali está em `material/queda/guardados-2026-12-23-antes-da-entrada/`. Falta ver no celular de verdade.

## O pedido

Do Braga, em 2026-12-23, depois de o refino entrar no site ([[Refino da queda]]): "melhore a entrada dele e deixe ela mais orgânica, melhore a entrada como se ele estivesse se arrastando entre a fresta que ele já sai atualmente, porém de forma mais perceptível e natural, como uma criatura tentando alcançar o escolhido, são apenas refinos e talvez algumas mudanças cruciais para serem feitas, analise primeiro antes de agir".

A faixa de ruído da TV na mordida fica como está: ele respondeu "não" à proposta de enfraquecê-la.

## Por que hoje não parece que ele se arrasta

Medido com o código do site rodando fora do navegador, a uma tela de rolagem por segundo (o ritmo do filme). Uma "altura" é o tamanho do escolhido.

| | O que se mediu | O que causa |
| --- | --- | --- |
| 1 | **Ele vem reto para a câmera bem quando ganha forma.** De 0,58 a 0,60 cresce 16% e anda 0,7% da tela. De 0,50 a 0,60 ele até se afasta do escolhido na imagem | Parece um zoom |
| 2 | **Ele sai do meio da fresta.** De 0,56 em diante o caminho deixa de acompanhar a torção da rua. Em 0,60 uma parede abre 3,4 alturas, e a outra, 0,3 | Ele rasga uma parede só. Não está entre as duas |
| 3 | **A luz das paredes apaga quando ele aparece:** 100% em 0,50, 35% em 0,56, 7% em 0,58, zero em 0,60 | A fresta e ele nunca se veem juntos. Ele parece solto no ar |
| 4 | **Ele não encosta em nada:** a folga nunca é menor que 0,63 altura, e a parede já cedeu de 2,2 a 3,5 alturas à frente dele. A fresta tem 2,2 de largura, e a boca, 3 | A rua abre como porta automática. O aperto existe, só não é mostrado |
| 5 | **Não há esforço:** de 0,58 a 0,65 ele anda de 13 a 15 alturas por segundo, sem variar. Com a rolagem parada, a boca anda menos de 1% da tela | Ele desliza num trilho e congela no meio do caminho |
| 6 | **A boca é um anel redondo do começo ao fim** | Nada nele se espreme |

Dois leitores viram 18 quadros do filme aprovado sem saber o que era, um como espectador e outro como animador de criaturas. Os dois disseram o mesmo: "cresce mais do que se move", "falta contato", "nada se estica na direção da figura antes do resto do corpo".

## A cor também tira o impacto dele

O Braga perguntou, em 2026-12-23: "a questão de cores, talvez esteja influenciando também na perca de impacto do monstro talvez?". **Está, e mais que a claridade, mas não é a causa única.** O corpo dele é pintado com a mesma cor da luz do escolhido (`e.cor = corEscolhido`, em `scenes/queda.js`), que é também a que pinta a rua. A regra de `src/data/cores.js` diz que, na queda, "o escolhido é a única luz verde", e hoje os três são verdes.

Medido nos quadros do filme aprovado, o corpo dele contra o que está em volta (sem contar o brilho do escolhido):

| Rolagem | Matiz (ele e a volta) | Claridade (0 a 100) | Diferença total, hoje | Com o concreto claro |
| --- | --- | --- | --- | --- |
| 0,59, quando ganha forma | 128° e 128° | 9,4 e 9,2 | 0,4 | 3,1 |
| 0,61 | 126° e 128° | 11,2 e 13,2 | 3,1 | 7,3 |
| 0,63, quando chega perto | 126° e 128° | 14,4 e 13,1 | 2,8 | 5,4 |

De 0,65 em diante, a diferença medida não melhora: ali o que muda é o escolhido voltar a ser o único verde vivo.

**O teste, numa cópia** (`material/queda/entrada/lab`, porta 4332, com `cor1.py`, `cor2.py` e `cor3.py`): só a cor do corpo muda. O desenho, o movimento, a câmera, as paredes e o escolhido são os mesmos, e a tomada "hoje" da cópia é idêntica, pixel a pixel, ao filme aprovado. A prancha: `testes/queda/entrada-cor-do-monstro.jpg`. Quatro leitores automáticos julgaram às cegas, em duas rodadas:

| Cor do corpo | O que é | Notas |
| --- | --- | --- |
| Hoje | O verde da luz do escolhido | 4, 3, 4,5 e 4,5: a última nas duas rodadas |
| Preto | Escuro, com janelas brancas | 6 e 4,5: some na chegada, e as janelas viram outra fonte de luz |
| Verde mais claro | A cor de hoje, com a claridade do concreto claro | 6 e 5,5: emenda nos prédios e se funde com o escolhido. Prova que clarear, sozinho, não resolve |
| 1. Cinza | Concreto sem cor, com a claridade de hoje | 7, 6,5, 7 e 7: o escolhido fica mais forte, mas o monstro chega apagado |
| **2. Concreto claro** | O cinza mais claro, com a garganta escura | **8, 8, 8,5 e 8** |

Depois das notas, a 2 recebeu o que eles pediram: o verde do escolhido bate no que está perto dele, para o corpo não parecer colado na cena, e as fachadas em volta dele escurecem. Os prédios arrancados perdem a cor a caminho da boca, em vez de voarem verdes sobre o corpo cinza. Valores: `{corpo:'#9cab9f', verdeAte:[1.1,7], claro:1.55, boca:1.2, soltos:0.55, perto:0.62, resta:0.2, goela:0.5}`.

**O que a cor não resolve:** de 0,50 a 0,57 ele ainda é pequeno demais, e a boca fechada (0,79 em diante) ainda se lê mais como destroços do que como bicho. O caminho, a hora e o aperto, abaixo, continuam necessários.

**Escolhido pelo Braga em 2026-12-23: "Concreto claro".** Entra no site junto com a entrada nova. As regras que mudam: "uma luz só, a dele: o bicho é preto" e "só verde, preto e o branco das janelas" (regras 5 e 6 de [[Perseguidores]]). Entra o cinza do concreto. Vermelho, azul e roxo continuam fora.

**Testado:** sem WebGPU, a imagem é praticamente a mesma. **Não testado:** em filme, no celular e com "reduzir movimento". A cópia ainda cria objetos a cada quadro: limpar antes de ir para o site.

## A etapa 1: os cinco momentos parados

As pranchas: `testes/queda/entrada-cinco-momentos.jpg` (o site de hoje e a entrada nova, no mesmo ponto da rolagem) e `testes/queda/entrada-luz-das-paredes.jpg` (a entrada nova com as duas luzes). A cópia é `material/queda/entrada/lab` (porta 4332); os números estão em `NOVA`, em `lab/src/render/queda/entrada.js`, e as mudanças em `ent1.py` a `ent15.py`.

| Momento | Rolagem | O que se vê |
| --- | --- | --- |
| 1. Surge | 0,51 | Um corpo estreito desce pela fresta, com as duas paredes acesas |
| 2. Entala | 0,555 | O corpo, comprido, ocupa o vão entre as duas paredes |
| 3. Força a passagem | 0,585 | Ele estica, fino atrás, com a cabeça na frente |
| 4. Alcança | 0,635 | A boca vira para ele, com a borda de baixo na frente |
| 5. Abre em volta | 0,70 | Como hoje, na cor nova |

**Os prédios que atravessavam o corpo.** A primeira prancha mostrada ao Braga (a versão 9) tinha o defeito que ele já reprovou: de 14 a 25 prédios entravam mais de 0,4 no corpo entre 0,51 e 0,67, porque a folga da parede caiu de 7 para 2. O revisor do código foi quem contou. O conserto foi em três passos:

1. A parede cede na medida exata do corpo. Zerou, mas a fresta sumiu: boa parte do corpo estava escondida dentro dos prédios.
2. Cada torre do corpo se dobra contra a parede na medida dela (`cabe`, em `NOVA`). Espremer trechos inteiros transformava o corpo em lascas.
3. Cada torre conta sempre para o mesmo trecho do corpo. Antes trocava de trecho a cada quadro, e a parede estalava com a rolagem parada.

A conta agora (`lab/atravessa.mjs`): nenhum prédio entra mais de 0,4 no corpo de 0,47 a 0,74, deitado, nem de 0,51 a 0,67 com o celular em pé. Entram de leve, até 0,31, no máximo 5. No site de hoje há 1 com mais de 0,4 em 0,67. Em 0,78 há 1, que é o de hoje.

**As notas, às cegas** (de 0 a 10, contra a entrada do site): um espectador deu 6 a 5, e um animador, 6,5 a 3. As versões anteriores ficam só como história: a primeira perdeu num dos julgamentos (5 a 6), porque o corpo só crescia, e na segunda a boca sumia no momento 4. A 9 tinha 7 a 5,5 e 6 a 3, mas com os prédios atravessados.

**Conferido:** com a opção desligada, a cópia é idêntica ao site. Com a mesma cor, em 0,74, 0,82 e 0,90 a entrada nova é idêntica à de hoje, pixel a pixel; em 0,70, 4,5% da imagem muda.

**A luz das paredes:** fica inteira até 0,59 e apaga em 0,65 (hoje, de 0,505 a 0,60). Com a de hoje, a parede da esquerda quase some no momento 3, e ele parece solto. A que dura mais deixa a rua mais clara nesse trecho. À espera do sim do Braga: é o cenário congelado.

**O que ainda falta, dito pelos revisores:**

- Ele encosta na parede da esquerda, mas sobra vão na direita. Nada raspa, cede ou quebra onde ele passa. É do filme.
- No momento 3 a boca quase some, e ele parece um monte de escombros. Falta a pose do meio, com a boca começando a abrir.
- No momento 4, o braço do escolhido se perde sobre o corpo claro do monstro, e um bloco mais verde fica no meio do corpo dele (o de hoje também tem).
- Longe da luz do escolhido, o cinza ainda pode parecer colado na cena.

**O que a etapa 2 tem de resolver primeiro** (medido fora do navegador, sem filme):

- **A parede dá trancos quando se rola.** A uma tela por segundo, ela pula até 1,9 unidade num quadro, perto de 0,62; no site de hoje, 0,33 (`lab/estalo.mjs`). Parado em 0,62, não pula (0,04).
- **O corpo chicoteia em 0,60,** quando o caminho volta ao de hoje: segundo o revisor, cerca de 4 vezes mais rápido que hoje na tela. A volta tem de ser mais longa.
- **As travas murcham e incham em 0,2 s:** pode parecer pulsação, não peso. E a rua continua correndo por ele enquanto está entalado.
- **Muita coisa muda junta de 0,64 a 0,70.** Separar.
- **"Reduzir movimento"** ainda não desliga o esforço.
- A cópia faz contas pesadas a cada quadro. Aliviar antes de levar ao site.

**Não testado:** o movimento em filme, rolar para trás, a imagem no celular, sem WebGPU, "reduzir movimento" e os quadros por segundo.

## A etapa 2: o movimento, em filme

O filme é `testes/queda/entrada-na-fresta.mp4` (34 s): hoje, a nova, lado a lado, na metade da velocidade e com a rolagem parada. A cópia de teste é `material/queda/entrada/lab/`; os números estão em `NOVA`, em `src/render/queda/entrada.js` de lá, e os passos em `ent16.py` a `ent26.py`.

**O que se vê** (a uma tela por segundo): ele aparece no alto da fresta 0,8 s antes do que hoje, desce entre as duas paredes com a rua acesa, a boca se abre aos poucos, virada para quem olha, e a borda dela chega ao escolhido antes do resto. De 0,77 em diante é a queda de hoje, só com a cor nova.

**De onde vem o movimento:** três causas somadas.

1. **A rolagem** diz onde a cabeça está. O corpo a segue com atraso: quando ela freia, ele chega por trás, encurta e engrossa; quando ela escorrega, ele estica e afina.
2. **Os apoios** são as partes em que ele engrossa contra a parede. Andam com a rua, e não com ele: o mesmo prédio fica empurrado enquanto o corpo desce por ele, e estremece.
3. **O esforço, no relógio,** para quem para de rolar: junta o corpo devagar (1 a 1,5 s), dá o bote em cerca de meio segundo, segura no quase-toque e escorrega de volta. Cada tentativa dura de 2,9 a 4,3 s e tem a sua força. Ao rolar ele diminui, e com "reduzir movimento" não existe.

**O que foi corrigido no caminho:**

| Defeito | Causa | Conserto |
| --- | --- | --- |
| O corpo dava uma chicotada em 0,60 | O caminho inteiro voltava ao de hoje de uma vez | Cada ponto volta no seu tempo, da cabeça para o rabo (`volta`) |
| As paredes davam trancos ao rolar (até 6,2 unidades num quadro) | A zona em que elas cedem era estreita para o quanto tinham de andar, e o fio do rabo também empurrava | A zona cresce com o quanto a parede anda (`CEDE`), e o rabo sem corpo não empurra; daí até 0,765 a rua volta à de sempre, misturada (`cede`) |
| De 1,7 a 2,4 s, a boca virava entulho | As torres da frente ficavam na frente do buraco | Dobram para fora e encurtam só nesse trecho (`tampa`, `encolhe`), e as pétalas abrem mais cedo |
| O esforço parado ia e voltava na mesma velocidade | A curva da tentativa era simétrica | Junta devagar, bote rápido, tranco ao escorregar (`TENTATIVA`) |
| A parede abria um quadro atrasada | A rua era escolhida antes de ele se mexer | `cidade.abrir`, depois de `morder`, no mesmo quadro |
| O tremor do raspar podia pular | Vinha só da parte do corpo que mais empurrava | Vem do maior contato de todos |

**As medidas** (fora do navegador, com as mesmas contas do site):

| O quê | Hoje | Nova |
| --- | --- | --- |
| Maior pulo de um prédio num quadro, rolando a uma tela por segundo (unidades da cena) | 0,84 | 0,90, e 0,92 ao rolar para trás |
| Pior prédio dentro do corpo, com o balanço (unidades) | 0,93 | 0,67, no mesmo ponto em que hoje há um igual (0,75); na fresta, 0,40 |
| Conta do processador por quadro, neste PC | 1,1 a 1,3 ms | cerca de 2 ms |

Com a rolagem parada, o maior pulo é 0,52, de um prédio que a rua recicla fora da tela. A cópia sem a entrada é idêntica ao site (diferença 0), e com "reduzir movimento" nada se mexe.

**O julgamento às cegas:** na primeira volta, 6 a 7 e 6 a 4,5 (a entrada nova perdeu numa delas, pela boca tapada). Depois dos consertos, 7,5 a 5,5 e 7,5 a 4. O esforço parado levou 6,5.

**O que ainda pesa contra:** no primeiro meio segundo ele parece um pedaço de entulho, por ser pequeno; as paredes estremecem, mas nada quebra nelas; o escorregão se lê mais como recuo do que como perder a pegada; e há menos susto, porque agora se vê ele chegar.

**O que falta na etapa 3:** celular simulado e sem WebGPU, 60 quadros por segundo com uma aba só, trocar as medidas de cada torre pelos cantos por uma conta mais leve (`espremerCorpo`, `medirEsferas`), escolher a rua uma vez só por quadro, tirar as alocações por quadro e a proteção para cor preta.

## A etapa 3: no site

**Onde está cada coisa:** a entrada é um arquivo novo, `src/render/queda/entrada.js` (`ENTRADA`, os números; `entradaEm`, o que vale em cada rolagem, de 0,44 a 0,765). Quanto falta para ele chegar, a boca e a luz das paredes seguem no roteiro (`FALTA`, `DEVORADOR`, `LUZ_NA_PAREDE`). O corpo que aperta, incha e faz força está em `devorador.js`; a rua que cede na medida dele, em `cidade.js` (`morder` e `FRESTA`); a cor, em `NO_DEVORADOR`, em `scenes/queda.js`. As opções de teste ficaram na cópia.

**O que mudou ao levar para o site**, sem mudar a imagem:

- A rua é escolhida uma vez só por quadro, depois de ele se mexer (`cidade.escolherPredios`). Antes ela abria um quadro atrasada. É a única diferença do filme: em 0,79 os prédios que voam para a boca estão um quadro adiante.
- As medidas de cada torre saem de uma conta mais leve, e não mais dos oito cantos: o corpo e a rua juntos custam 1,4 ms por quadro neste PC, contra 2,2 a 2,5 na cópia e 0,8 na queda de antes.
- Nada novo é criado por quadro.

**O que se conferiu:**

| O quê | Resultado |
| --- | --- |
| Site e filme, as posições quadro a quadro (rolando nos dois sentidos, parado, reduzir movimento, celular em pé) | PASSOU: até 0,70, no máximo 0,0009 unidade de diferença; depois, 0,03, e 0,19 num prédio que voa durante a mordida |
| Site e filme, a imagem em 18 instantes | PASSOU: a mesma, fora o quadro adiantado em 0,79 |
| Corredor, começo da queda, brasa e chegada às pílulas, contra a cópia | PASSOU: idênticos, ponto a ponto, em 11 instantes |
| Sem WebGPU, em 10 instantes | PASSOU: a mesma imagem |
| Reduzir movimento, parado | PASSOU: nada se mexe (diferença 0) |
| 1920×1080, rolando nos dois sentidos | PASSOU: 93 a 104 quadros por segundo, como antes, e nenhum quadro passou de 17 ms |
| Celular simulado, em pé | PASSOU: 750 a 830 mil triângulos, como antes, e a queda inteira nos dois sentidos sem travada. Ele se vê desde 0,52; antes, eram só umas janelas até perto de 0,65 |
| Celular de verdade, Safari e Firefox | NÃO TESTADO |

**A revisão do código achou um defeito, criado ao limpar a cópia para o site:** os prédios que voam para a boca tinham deixado de contornar o corpo dele (faltou guardar o raio das esferas em `morder`). Poucos por quadro, mas até 20% da altura da tela fora do lugar. Consertado no mesmo dia: agora batem com o filme (diferença de 0,002 na chegada). A conferência quadro a quadro só olhava as paredes; passou a olhar também os que voam, e acusa uma cópia quebrada de propósito.

Em `tools/medicao/fluidez.mjs --roteiro`, as curvas novas reprovam na regra em nove pontos, anotados lá um a um: são os da boca, que abre um pouco em 0,57 e segura, e os da chegada. O tamanho dele na tela, ali, é uma aproximação: a mesa supõe que ele vem reto do fundo. O movimento da entrada se julga em filme.

## O que a pesquisa diz

- **Corpo comprido em fenda anda em sanfona:** um trecho engrossa e se trava nas duas paredes, a frente estica, e o resto é recolhido. O bicho nunca para inteiro: em média, 56% do corpo está andando (cobras em túnel, [Astley 2018](https://blogs.uakron.edu/astleylab/wp-content/uploads/sites/1471/2018/11/Astley-2018-Traversing-Tight-Tunnels.pdf); [Marvi e Hu 2012](https://hoogle.gatech.edu/Publications/Hu12-marvi-concertina.pdf)).
- **Para baixo, ele escorrega freando:** aperta a parede, segura, cede e escorrega de novo ([resumo de congresso](https://sicb.org/abstracts/effects-of-incline-and-surface-width-on-the-climbing-performance-in-crevices-versus-on-cylinders-of-corn-snakes-elaphe-gutatta)). É o caso dele, que vem de cima.
- **O volume é constante:** anel que encurta engrossa, anel que estica afina ([modelo clássico de verme](https://education.siggraph.org/static/HyperGraph/animation/art_life/snakes.htm)).
- **Peso é muito esforço com pouco resultado.** Pelo menos uma tentativa tem de render quase nada ([AnimSchool](https://blog.animschool.edu/tag/animating-force/)).
- **Gigante não é lento o tempo todo:** é preparo longo, avanço mais curto e freada longa, com um tranco que corre pelo corpo com atraso ([before & afters](https://beforesandafters.com/2024/05/01/for-godzillas-walk-we-put-a-speedometer-on-his-feet-just-to-see-how-fast-they-go/)).

Os tempos medidos são de bichos pequenos (3 a 6 s por ciclo). Passar isso para um gigante é inferência nossa, a conferir em filme.

## O roteiro: cinco momentos

O esquema do movimento: `testes/queda/entrada-na-fresta-esquema.png`.

| Rolagem | O que se vê | O que muda de hoje |
| --- | --- | --- |
| 0,46 a 0,51 | **Surge entre as paredes.** O punhado de luzes vira uma ponta estreita, que desce pela fresta com a rua ainda acesa | Hoje ele só tem forma em 0,59 |
| 0,51 a 0,56 | **Entala e força.** Os ombros (a coroa e a primeira costela) não passam. O corpo chega por trás e engrossa. As duas paredes estufam. Ele ganha quase nada | Hoje não há resistência |
| 0,56 a 0,60 | **A parede cede.** Ele escorrega raspando e freia mais perto. O resto do corpo chega atrasado | Hoje a parede abre antes |
| 0,60 a 0,645 | **Estica para ele.** Vira a cabeça para o escolhido. Os ombros ficam presos, o pescoço afina, e a borda da boca do lado dele vai na frente | Hoje a boca não procura ninguém |
| 0,645 a 0,70 | **Abre em volta.** Alcança, e ele amolece no mesmo ponto de hoje | Quase igual. Daí em diante, nada muda |

Com a rolagem parada antes de 0,645, ele continua tentando: estica, quase encosta e escorrega, em tentativas diferentes e espaçadas, para não virar laço.

## As mudanças, da mais importante para a menos

1. **O caminho.** Ele fica no meio da fresta e desce na tela, em vez de vir reto para a câmera. São poucas constantes (`CAMINHO.torce`, de 0,34 para perto de 0,5, e as alturas de `CAMINHO.pontos`). Sem isso, qualquer puxão vira um zoom que pulsa.
2. **A hora.** Ele chega perto mais cedo e devagar (`FALTA`, `existe`, `afina`).
3. **A luz das paredes dura mais:** até 0,59, em vez de 0,505 (`LUZ_NA_PAREDE.aberta`). É a luz que já existe. **Mexe na claridade do cenário congelado: precisa do sim do Braga, vendo o antes e depois.**
4. **O corpo aperta e incha.** Cada anel ganha uma largura na direção das paredes, menor que a altura: estreito para passar, largo para travar. A parede cede na medida dele, com pouca folga, e não antes. A boca só achata: não encolhe.
5. **O esforço, no relógio.** A rolagem continua dizendo onde ele está. Por cima dela entra um atraso limitado, que ele acumula enquanto força e gasta quando avança. Zera antes de 0,645. Quem rola depressa quase não o vê; quem para vê a tentativa.
6. **A mira e o alcance:** a cabeça vira para ele, e a borda desse lado estica primeiro.

## O caminho escolhido, e os que saíram

**Fica o corpo:** é ele que trava e puxa. As três provas do plano (o código, a animação e as decisões do projeto) escolheram este, separadas.

| Ideia | Por que saiu |
| --- | --- |
| Torres que se cravam nas paredes e puxam | Três ou quatro torres puxando viram dedos ou patas. A mão já foi reprovada ([[Tentativas]]) |
| Ele quase alcança, falha, e depois dá o bote | "Uma mordida só" ([[Decisões]]), e a parada antes do bote é o defeito das mãos do gigante. A falha só existe com a rolagem parada |
| Cacos e janelas apagando antes de ele aparecer | Mexe na cidade, que está congelada, e conta uma coisa a mais. Os cacos ficam poucos, só onde ele raspa, e nunca perto do escolhido |
| Mais telas de rolagem nesse trecho | Muda o ritmo da câmera e a medida de 10 telas que ele escolheu. Só volta se faltar tempo |
| Muitos puxões, cada vez mais curtos | A uma tela por segundo cabem dois. E gesto curto tira o peso |

## O que não muda

A câmera, a cor e os movimentos do escolhido, os prédios, de onde o monstro vem, o desenho dele, o vazio em volta do escolhido, a boca aberta respirando, a mordida, a engolida, a luz morrendo e a brasa.

Com "reduzir movimento": o caminho e a luz novos, sem o esforço.

## O que pesa contra

- **O tempo é curto.** De 0,46 a 0,70 são 2,4 telas: a uma tela por segundo cabem dois esforços, e a meia tela, três ou mais. Quem rola depressa vê pouco. Ainda não se mediu em que ritmo o Braga rola esse trecho.
- **Menos folga pode trazer de volta prédio atravessando o corpo.** A contagem tem de continuar em zero, de 0,46 a 0,82.
- **A dobra do pescoço** fica mais fechada com o caminho novo (de 2,7 para 2,1 raios do corpo, em 0,70).
- **O trecho em que "ele cai sozinho" encurta,** de 0,50 para perto de 0,46.

## As etapas

Uma por vez, cada uma com o sim dele.

1. **Feita em 2026-12-23: imagens paradas** dos cinco momentos, ao lado da entrada de hoje: o caminho, a hora, a luz e o aperto. É onde se decide a luz das paredes.
2. **Feita em 2026-12-23: o movimento** em filme, a meia tela e a uma tela por segundo, e parado em dois pontos. Antes dele: a mesa de curvas, a contagem de prédios atravessados, rolar para trás e rolar depressa.
3. **Feita em 2026-12-23: no site,** com celular simulado, sem WebGPU, "reduzir movimento" e 60 quadros por segundo ([[#A etapa 3: no site]]).
