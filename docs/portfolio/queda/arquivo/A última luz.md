---
tags:
  - queda
  - arquivo
aliases:
  - A Queda — direção criativa e workflow da Sessão 04
  - Última luz
criado: 2026-12-06
arquivado: 2026-12-13
---

> [!warning] Arquivado em 2026-12-13
> Vale o [[Plano da sessão 4]]. Esta nota é a exportação, feita em 2026-12-13, da aba principal do documento externo "A Queda — direção criativa e workflow da Sessão 04". Fica como história e lição, não como ordem. As duas figuras do documento (a arquitetura e o workflow) não vieram na exportação. A outra aba está em [[Coreografia de 0 a 1]].

# A Queda — direção criativa e workflow da Sessão 04

Dec 6, 2026 · @Braga

## A ideia: a última luz

**Ele é a única luz da cidade. É a própria luz dele que denuncia quem vem buscá-lo, e é essa luz que eles apagam.**

O visitante nunca vê os clones de frente. Vê o que a luz dele faz com eles: sombras enormes subindo pelas fachadas, buracos de escuro na chuva acesa e, nos três relâmpagos, silhuetas pretas. A ameaça cresce no escuro entre os clarões, onde hoje só há um ponto verde caindo.

No fim, mãos cobrem a luz, e ela apaga em 0,90. O último ponto verde vira o portal: a câmera entra nele, a chuva vira código e as pílulas voltam. O texto da seção já diz "E esta esperança está morta"; as pílulas respondem "A escolha é sua". Quem herda a luz é o visitante.

O que o visitante sente, em ordem: vazio, ternura (a luz dele pinta a chuva), estranhamento (uma sombra que não devia estar ali), cerco, perda e despertar.

## O que as tentativas ensinaram

Cada tentativa falhou num ponto e acertou em outro. Esta direção guarda o acerto de cada uma e desvia da falha.

| Tentativa | O que mostrou | O que esta direção faz com isso |
| --- | --- | --- |
| Cápsulas e 120 clones (até 01/12 e F2) | Pequenos e separados, leram como cardume; nenhum gesto aparece a 80 px | A escala vem da sombra, que pode ser maior que um andar. O corpo dos clones deixa de precisar aparecer |
| Nado em atlas a 15 qps (F2) | Robótico: misturar imagens não interpola pose | Corpo em movimento vira clipe 3D tocado pela rolagem. Atlas só para imagem parada |
| Ensaio com atuação por funções | Tempos certos, atuação mecânica | O movimento vem de física (corpo mole) e de captura (mocap), não de fórmula |
| Massa em clipe (F2b) | Movimento muito melhor; desenho sem forma, sem presença | Aproveita o movimento gravado da massa e esconde a superfície: ela só existe como sombra e silhueta |
| Bonecos de 97 e 63 ossos (29/11) | Complexidade para uma figura de 80 px | Rig simples. Complexidade só onde a tela mostra |
| Portões de leitura e fluidez (F0 a F2b) | Tudo passava na régua e nada agradava | Beleza é o primeiro portão: três imagens paradas antes de qualquer código |

O que funcionou e fica:

- As imagens paradas aprovadas: a F1 e o clarão de 0,80 da F2c, que continua sendo o clímax.
- A silhueta grande, de contorno duro, contra o branco puxado para o verde.
- O corredor portado do código do original: ficou "igual" onde a versão feita por vídeos não ficava. Copiar uma técnica que já funciona venceu reinventar. Por isso a seção do original vem antes das ferramentas.
- A bancada de tempo: o olho do Braga desenha o tempo, o assistente não chuta curvas.

Um risco que o plano atual já previa e esta direção resolve: entre 0,30 e 0,71 são 4 telas de rolagem só com um ponto verde ("o escuro pesa"). Aqui, esse escuro é onde a ameaça mora.

## A história em seis atos

Os três clarões do plano atual ficam nos mesmos pontos (0,30, 0,71 e 0,80). O que muda é o escuro entre eles: agora ele tem sombra, som e cerco. Os progressos são da seção de 1100vh, já aprovada.

| Ato | Progresso | O que se vê | O que se ouve | Como é feito |
| --- | --- | --- | --- | --- |
| I · O vazio | 0,00–0,10 | A cidade do original anoitece, as janelas acendem, a câmera cai. Nenhuma figura | Chuva longe e um zumbido grave de cidade | Como hoje (`cidade.js`) |
| II · A luz | 0,10–0,30 | Ele entra de costas, desfalecido. A luz verde pinta a chuva em volta e passa pelas fachadas mais perto | Entra o tom dele: uma nota grave e contínua. Vento | Clipe 3D do corpo, feito com corpo mole no Blender; luz pontual de verdade na posição dele |
| III · A sombra | 0,30–0,55 | Clarão 1: silhuetas longe, no alto. No escuro que vem depois, a primeira sombra grande cruza a parede acesa. Ninguém à vista | Trovão seco. Depois, um murmúrio baixo de tecido e respiração | A massa gravada no Blender projeta sombra pela luz dele |
| IV · O cerco | 0,55–0,80 | As sombras sobem pelas fachadas: primeiro forma, depois braços, depois dedos. A chuva acesa ganha buracos com o formato deles. Janelas apagam quando a sombra passa. Clarão 2 (0,71): a garra a um vão dele. A câmera se aproxima devagar | O murmúrio cresce e chega dos dois lados. O tom dele treme | Massa de 60 + 80 corpos como projetora de sombra; a ponta com mocap; aproximação da câmera escolhida num teste |
| V · O apagar | 0,80–0,90 | Clarão 3: a imagem aprovada. Depois, a luz vaza em feixes entre os dedos, que se fecham. Três pulsos, cada um mais fraco. Apaga em 0,90 | O tom pulsa com a luz e corta. Quase silêncio | Luz volumétrica com sombra; curvas desenhadas pelo Braga na bancada de tempo |
| VI · O despertar | 0,90–1,00 e as pílulas | Preto. Sobra uma brasa verde. A câmera avança até ela cobrir a tela; dentro, a chuva de código. As pílulas surgem: "A escolha é sua" | Silêncio, depois os cliques do código | O portal do original com a brasa no lugar; `despertar.js`; a seção das pílulas volta |

## Regras da imagem

Tudo o que aparece na tela obedece a uma regra só: ou a luz dele toca, ou um relâmpago recorta.

1. **Uma fonte de luz: a dele.** A cidade continua com a névoa e as janelas do original, mas a única luz que age na cena é o verde dele.
2. **Os clones nunca recebem luz de frente.** Existem como sombra na parede, vazio na chuva e silhueta no clarão. Nunca como superfície, material ou rosto.
3. **A escala vem da sombra.** Ele pode continuar pequeno. A sombra de uma mão pode ser maior que um andar.
4. **Forma antes de pessoas.** Até 0,55 a sombra é uma mancha que se mexe como bicho. Braços a partir de 0,65. Dedos só perto de 0,71.
5. **O vão é a história.** A distância entre o escuro e o verde diz o quanto eles estão perto. É a regra da imagem aprovada, mantida.
6. **Cor:** o verde dele (`#00d639`), o preto e o branco puxado para o verde do relâmpago. Vermelho e azul só nas pílulas. Sem roxo.
7. **Ele cresce na tela devagar, se o teste aprovar:** de uns 80 px em 0,15 a uns 200 px em 0,71. A medida sai de um deslizador no `?debug`, como o giro da F0b.
8. **Menos pós-processamento.** O brilho (bloom) fica só no núcleo dele; o resto é luz de verdade e a cor final. O corredor do original não usa bloom, e o nosso vazava.
9. **Nada linear.** A Receita da fluidez e a mesa continuam valendo para todo movimento.
10. **Fluidez conferida antes de mostrar (Braga, 08/12).** A regra 9 vale também para o que anda com a rolagem (o tombo, o giro e a descida dele) e para a gravação 3D. Antes de qualquer movimento ir ao Braga: `node tools/medicao/fluidez.mjs` passa sem reprovação (devagar-rápido-devagar com o pico entre 35% e 65% de cada trecho; sem salto, quina, tranco nem parada abrupta; pausa curta entre ações, nunca trava), as curvas vivem só em `scenes/queda-coreografia.js` (o Blender lê a mesma coreografia em `coreografia.json`), e a física passa na medida do Blender com os trancos contados a partir de quando ele aparece, comparados com a versão aprovada, e na serenidade (SERENO: ele cai desacordado, então mãos, pés e cabeça abaixo dos tetos de velocidade, sem agitação nem vai e volta). O gráfico da velocidade vai junto. O que reprovar se corrige antes, sem esperar o Braga apontar. A falha que motivou: o tombo de 07/12 acelerava até deitar, parava de uma vez e ficava parado até 0,40, o que a régua da receita já reprovaria.

## O que vem do original

O original resolve multidão, sombra e luz com truques baratos, não com força bruta. Tudo abaixo já foi lido no código dele, com a permissão do autor, e está anotado no nosso repositório.

| Técnica do original | Onde está anotada | Como entra na queda |
| --- | --- | --- |
| O mundo anda e a câmera fica; duas paredes de blocos com tamanho e giro variados | `cidade.js` | Continua. A luz dele é calculada no espaço do mundo a partir do grupo `frente` |
| Janelas que acendem uma a uma ao anoitecer | `cidade.js` (`NOITE`) | As janelas cobertas pela sombra apagam: a cidade fica cega em volta dele |
| 64 braços com um clipe só: os ossos numa textura e 0,125 s de atraso por par (`uStagger`) | `corredor/original.js` | A massa: um clipe por papel (rastejar, alcançar, agarrar), ossos numa textura e atraso por corpo. Multidão orgânica pelo custo de um clipe |
| Sombras dos braços feitas de cápsulas presas aos ossos (sete por braço), calculadas no shader | Porte do corredor, E2 | Opção B da sombra: as mãos da ponta viram cápsulas no shader das fachadas, sem mapa de sombra |
| Luz assada: mapa de luz, máscara e sonda em harmônicos esféricos; o atlas de sombra do chão feito uma vez na carga | Porte do corredor, E2 | O que não se mexe é assado ou feito na carga, como a resposta molhada das fachadas |
| Cor final com AgX, névoa preta e nenhum bloom | Porte do corredor, E2 | Teste de cor da queda: AgX e bloom só no núcleo dele |
| O portal no fim da cidade, que mostra a cena seguinte; a câmera avança até ele cobrir a tela | `cidade.js` (`PORTAL`) | A brasa dele vira o portal para a chuva de código e as pílulas |
| A cortina a passo constante; cada cena com a sua câmera | `transicoes/chao.js` | A passagem para as pílulas segue a mesma lógica; o despertar já existe |
| Níveis de qualidade: 32 pares no alto, 20 no médio | Porte do corredor | Níveis para a massa e para a resolução da sombra: alto, médio e celular |
| Pede o sensor de movimento e orientação no celular | [página do original](https://fojcikdominik.com/) | Opcional, na Q8: no celular, inclinar o aparelho move de leve a luz dele |

Uma coisa o original não tem: som. A página dele não mostra controle de som nem música. O som é a parte desta direção que não se apoia nele.

## Arquitetura técnica

O corpo e a massa nascem no Blender e chegam prontos; a luz e a sombra acontecem no site, a cada quadro, a partir da rolagem.

&#91;embedded content: arquitetura da queda · o que nasce fora do site e onde cada peça roda\]

Nada do que é caro roda no site: corpo e massa chegam gravados, e o site só decide luz, sombra e tempo pela rolagem.

- **Ele:** um clipe 3D de uns 12 s (corpo mole em gravidade zero, vento de baixo para cima), tocado por `AnimationMixer.setTime` como o resto do site. Material emissivo verde e uma luz pontual verde no mesmo lugar, no espaço do mundo.
- **A massa:** a coreografia gravada de `clone_massa_ensaio.py` (60 com esqueleto e 80 por dentro), retemporizada para os atos III a V. No site ninguém a vê: ela só projeta sombra. Dois caminhos medidos na Q2: A, o mapa de sombra da luz dele com uma versão leve da malha; B, cápsulas presas aos ossos no shader das fachadas, como os braços do original.
- **A chuva:** a que já existe, calculada na placa de vídeo. Cada gota ganha luz pela distância até ele e perde luz onde a sombra da massa cai.
- **Os clarões:** máscaras paradas, como na F3. O de 0,80 é o aprovado; os de 0,30 e 0,71 saem da mesma massa, para combinar com as sombras.
- **O apagar:** feixes de luz entre os dedos, pelo caminho do exemplo de luz volumétrica do three.js para WebGPU, ou por planos de luz se o volumétrico pesar.
- **O som:** na página, não no worker, porque o `AudioContext` vive na página. Lê o mesmo progresso do `store.js`.
- **Determinismo:** pose, sombra e luz são função do progresso. Rolar de 0,80 a 0,30 e voltar dá o mesmo quadro.

## Ferramentas externas

O Blender continua no centro; as ferramentas novas entram só onde o Blender sozinho já falhou (movimento com intenção) ou onde não existe nada (som). Preços conferidos em dezembro de 2026.

| Ferramenta | Para quê | Custo e licença | Risco |
| --- | --- | --- | --- |
| [Blender 5.x e o MCP oficial do Blender](https://www.meshy.ai/tutorials/blender-mcp-guide) | Bloqueio das cenas, render das imagens paradas, corpo mole, exportação. O MCP oficial pede o Blender 5.1 ou mais novo e deixa o assistente operar o Blender aberto | Grátis | Nenhum novo: a pipeline já é Blender |
| Corpo mole no Blender: física do próprio Blender ou um add-on como [Super Easy Ragdoll](https://superhivemarket.com/products/super-easy-ragdoll/docs), [Auto Ragdoll Ultimate](https://superhivemarket.com/products/auto-ragdoll-ultimate) ou [Ragdoll Dynamics](https://blendermarket.com/products/ragdoll-dynamics) | A queda dele: gravidade zero e vento turbulento de baixo para cima, gravado em quadros-chave | Do grátis ao pago; conferir cada add-on antes, como manda o arquivo de regras | Membros tremendo ou explodindo; resolve-se com limites nas articulações |
| [Cascadeur](https://cascadeur.com/plans) | AutoPhysics para dar peso aos botes da ponta da massa; ragdoll embutido | O grátis só exporta `.casc` e não é comercial; o Indie custa US$ 19/mês, exporta FBX e vale até US$ 100 mil de receita por ano | Só se o Blender não der conta. Um mês pago basta |
| [Rokoko Create (Vision 3.0)](https://www.rokoko.com/products/video) | Mocap a partir de vídeos do Braga, para as 3 a 5 mãos da ponta | 30 s de processamento por mês no grátis; exporta FBX | Câmera única erra em oclusão; a mesa de fluidez filtra. Alternativa: QuickMagic, que também tem plano grátis |
| [ElevenLabs Sound Effects](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform) | Camadas de som: murmúrio de corpos, vento em fenda, cliques de código | O grátis não é comercial; todo plano pago inclui licença comercial | Som genérico; misturar com gravações próprias |
| Freesound e gravações no celular | Chuva, trovão, tecido, respiração | Cada arquivo tem a sua licença (CC0, CC BY); crédito na página de créditos | Conferir arquivo por arquivo |
| Web Audio API | A mistura presa à rolagem | Nativo do navegador, nenhuma dependência | Nenhum |
| three.js 0.187 (já instalado) e o exemplo [webgpu\_volume\_lighting](https://threejs.org/examples/webgpu_volume_lighting) | A luz dele com sombra e os feixes do apagar | Já é a stack | Custo de GPU; medido na Q2 |
| Theatre.js (já no `npm run dev`) | A bancada de tempo cresce: curva da luz, chegada das sombras, aproximação da câmera | Só no desenvolvimento | Nenhum novo |
| Gerador de vídeo por imagem, como [Veo 3.1 ou Kling 3.0](https://getimg.ai/blog/best-ai-video-generator) (opcional) | Testar o clima da sombra na parede a partir de uma captura do site, antes do Blender | Pago por crédito | Rostos e mãos derivam, como nas imagens do Gemini: vale só como clima, nunca se publica |

**[Mixamo](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html)** (sugestão do Braga): movimentos de captura reais, grátis com Adobe ID e sem royalties em projetos comerciais; o que não se pode é distribuir os arquivos crus. Entra só na massa: rastejar, escalar e puxar para os 140 corpos, retargetados para o rig do clone e editados até passar na receita (tempo, atraso por corpo, nada sincronizado). Não entra nele: quem atuou estava consciente, e o escolhido não está, o mesmo erro da rodada 1 da F1. O site publica um GLB que dá para baixar; por isso vai só a coreografia nossa, gravada e misturada, nunca o clipe cru. Se a dúvida pesar, a opção C (sombra pré-renderizada) não publica animação nenhuma. O serviço teve falhas de login em 2025: conferir no primeiro acesso.

## Som

O som conta o que a imagem esconde: os clones se ouvem antes de se ver. Cinco camadas e um silêncio, todas presas ao progresso da rolagem.

O Braga prefere o site sem som e liberou o teste. Por isso o som é a última camada e a única opcional: se o ouvido dele não aprovar, sai inteiro, e nada na imagem depende dele.

| Camada | O que é | De onde vem | Como segue a rolagem |
| --- | --- | --- | --- |
| Cidade | Chuva longe e um zumbido elétrico grave | Freesound ou gravação própria | Constante; o filtro abre devagar com a queda |
| Vento | Ar passando numa fenda | ElevenLabs ou Freesound | Volume e brilho seguem a velocidade da rolagem, que já chega ao `store.js` |
| A luz dele | Uma nota grave e contínua, feita por osciladores do Web Audio, sem arquivo | Gerada na página | Segue a força da luz: entra em 0,10, treme no cerco, pulsa três vezes e corta em 0,90 |
| A massa | Murmúrio de muitos corpos: tecido, arrasto, respiração | ElevenLabs e gravações, em camadas | O volume segue quanto da parede a sombra cobre; o lado segue a parede da sombra |
| Os clarões | Trovão seco e perto, sem cauda longa | Freesound ou ElevenLabs | Dispara junto com cada clarão, no mesmo contador de golpes |
| O silêncio | Tudo cai para quase nada de 0,90 a 0,93 | — | Depois, os cliques da chuva de código sobem com o portal |

Regras do som:

- Mudo ao abrir o site. Um botão SOM no cabeçalho, na mesma fonte do menu, liga e desliga; a escolha fica guardada no navegador.
- O áudio só começa depois de um clique do visitante, como os navegadores exigem.
- Com reduzir movimento, sem trovão: o som do clarão vira um sopro grave em fusão lenta.
- Download de todo o som em até 1,5 MB, em Opus, com uma reserva para o Safari se o teste mostrar falta.

## Workflow: nove etapas com portões

Uma imagem parada decide antes de qualquer código, e cada etapa tem uma saída escrita. Se a Q1 não passar, o plano atual (F3 a F6) continua de onde está, e nada se perde. Regra de todas: no máximo 3 rodadas de correção; relatório PASSOU, FALHOU ou NÃO TESTADO.

&#91;embedded content: workflow da Sessão 04 · 9 etapas, 2 portões\]

O som corre ao lado desde que a Q1 passa, e a Q3 e a Q4 correm juntas; um "não" na Q2 não para a história, só troca a sombra.

1. **Q0 · Guardar e arrumar** (meio dia)
   - Entregável: a tag `queda-antes-ultima-luz` no estado de hoje, com o clarão de 0,80 da F3; os comentários de "20 clones" corrigidos para 60 + 80; este doc exportado para `docs/portfolio/queda/A última luz.md`; uma linha nova em Decisões, se o Braga aprovar a direção.
   - Passa se: o build passa e a tag existe.
2. **Q1 · Três imagens paradas** (o portão de beleza)
   - Entregável: três quadros 1920 × 1080, feitos como a F2c. O fundo é a captura real do site; por cima, o render de um bloqueio no Blender com duas fachadas, a luz verde dele e a massa gravada como sombra. Pontos: 0,45 (a primeira sombra na parede), 0,65 (as sombras subindo e a chuva com buracos) e 0,85 (a luz vazando entre os dedos).
   - Teste: os três ao lado da imagem aprovada de 0,80, do hero e do corredor. "É isso?" para cada um e "em ordem, contam o cerco?".
   - Passa se: sim nas quatro.
   - Saída: depois de 3 rodadas, a direção cai e o plano F3 a F6 segue. Rodada 1 (06/12): a sombra projetada nas fachadas não se lê com a câmera do site, porque as fachadas ficam quase paralelas ao olhar e a massa gravada vira um tufo. Os quadros foram refeitos em contraluz: mãos posadas pretas contra a luz dele, e sombra e raios feitos na tela a partir da posição dele. Estão em testes/queda/ultima-luz-q1-\*.png. PASSOU em 06/12: sim nas quatro perguntas, vistas no ?debug, por cima do site.
3. **Q2 · A luz dele no site** (o teste técnico)
   - Entregável: em `queda.js`, uma luz pontual verde na posição dele; as fachadas e a chuva respondem. Duas sombras de teste, trocadas no `?debug`: A, o mapa de sombra da massa; B, cápsulas no shader das fachadas.
   - Teste: capturas em 0,30, 0,50 e 0,65; qps nos quatro pontos da Linha de base, em WebGPU e em `?webgl`.
   - Passa se: a parede acesa e a sombra se leem, e os qps ficam no máximo 10% abaixo da Linha de base. A luz é um custo novo; o Braga confirma o número.
   - Saída: luz física fraca demais vira luz pintada, projetada na fachada como um refletor. Sombra pesada vira a opção C: sombra pré-renderizada no Blender, tocada como textura projetada. Se nenhuma servir, as sombras ficam só nos clarões.
   - Andamento (06/12): a Q1 trocou as sombras nas fachadas por contraluz, então a Q2 mede a luz dele e os raios na tela. Feito: uma luz pontual verde onde ele está (`cidade.js`, `acenderLuzDele`; a terceira luz dos prédios, intensidade 2,2, alcance 9, caindo com a distância e não com o quadrado dela, que estourava num ponto quando ele passava colado nas paredes), acesa com a chegada dele e apagada no clarão; o passo "raios" em `pos/cadeia.js`, feito em um quarto da resolução (40 leituras por pixel pequeno), saindo da posição dele na tela; a chave "luz dele" no `?debug`. Capturas em 0,30, 0,50 e 0,65 (luz ligada e desligada): as paredes acendem em volta dele, fraco em 0,30 e claro em 0,65. Os raios ficaram em dois terços dos números da Q1 (0,4, 0,6 e 1,05), porque a 1,6 viravam um cone que engolia o corpo dele no fim. Por enquanto são um halo: sem a massa (Q4) não há o que os corte em feixes. Qps (08/12, no PC do Braga, pelo medidor, numa rodada de controle que lê 3D, atlas e sem a luz lado a lado em cada ponto): WebGPU 186 · 161 · 159 · 162 com tudo ligado (a Linha de base dá 211 · 181 · 178 · 182: de −11% a −12%), o mesmo com o atlas, e 193 · 169 · 166 · 168 sem a luz; em ?webgl, 151 · 134 · 131 · 133 (de −9% a −11%), 159 · 138 · 135 · 138 com o atlas e 160 · 140 · 137 · 139 sem a luz. O escolhido em 3D não custa nada no WebGPU e uns 3 a 5% no ?webgl; a luz e os raios custam uns 4 a 5%. Sobram uns 7 a 9% no WebGPU que nenhuma das duas chaves explica: falta medir a tag queda-f0b no mesmo dia, para separar máquina e código. Uma rodada anterior, com a aba do Mixamo aberta no Chrome dele, saiu uns 6% mais baixa e não vale. O medidor ganhou o modo controle (``node tools/medicao/`qps-queda.mjs 30 controle`).
4. **Q3 · O corpo dele** (em paralelo com a Q4)
   - Entregável: `escolhido-rig.blend` com um rig de deformação simples; corpo mole em gravidade zero, com vento turbulento de baixo para cima (para quem cai, é isso que o ar faz); uns 12 s gravados, em laço sem emenda; GLB com Meshopt; material emissivo verde; tocado pela rolagem.
   - Teste: a mesa de fluidez antes do Braga; rolar de 0,10 a 0,90, ida e volta; o deslizador da aproximação da câmera.
   - Passa se: sim a "ele cai sereno, sem parecer boneco?", e o Braga escolhe o tamanho dele na tela.
   - Saída: se parecer boneco, o mesmo movimento renderizado em atlas a 30 qps; se ainda não, a pose parada `desfalecido-a`.
   - Andamento (06/12): o movimento PASSOU na prévia do Blender ("é isso"). Corpo mole por física (corpos rígidos com molas, vento de baixo e turbulência), mãos e antebraços colidindo com o corpo, e física mínima nos dedos (chaves de forma por dedo, cada um com sua mola). A pose de queda baixa os braços da `desfalecido-a`: o antebraço direito subia 70° e lia como mão estendida. São 24 s tocados pela rolagem, sem laço (troca os "12 s em laço" acima). Arquivos: `tools/ultima_luz_q3_queda.py` (função `tudo()`), `material/blender/ultima-luz-q3.blend`, `testes/queda/ultima-luz-q3-previa-v2.mp4`. Sobretudo aprovado em 06/12: a saia virou seis abas com três ossos cada, presas ao quadril, com física, amarras entre vizinhas e colisão com pernas e mãos. Lapela (as duas metades da pala do peito) e punhos ganharam um osso cada com movimento mínimo, aprovados. No site (06/12): public/queda/escolhido.glb (391 KB, Meshopt, por tools/gerar\_escolhido.mjs, que também põe de volta no rig um osso que o exportador deixava fora da cena), o escolhido 3D no lugar do atlas, a rolagem de 0,10 a 0,90 tocando os 24 s, o atlas só no pico dos clarões, e no ?debug as opções escolhido (3D/atlas) e tamanho. A mesa de fluidez não se aplica a física sem chaves: no lugar dela, tranco, velocidade e penetração medidos. Rodada 2 no site (06/12, pedido do Braga): ele estava pequeno e o brilho apagava a forma. Agora fica 3× maior por padrão (2× a 4× no ?debug, com as silhuetas do clarão crescendo junto), aceso por dentro com a borda mais forte (só a borda vaza no brilho), e o corpo rola 90° em volta do próprio eixo junto com o giro da câmera (mesma curva e amortecimento, cidade.js devolve "rolar"): de lado no começo, quase de frente em 0,80. No modo 3D o atlas não entra mais no pico do clarão; o clarão é refeito na Q5. Mãos (06/12): o pulso caía 35–45° (a mão mole da F1) e, grande, lia como mão torta; agora a mão segue a linha do antebraço, 8° (direita) e 3° (esquerda) acima dela, e na queda o pulso dobra 11–12° em média. PASSOU em 06/12 ("ok, pode prosseguir"), no site, com o tamanho padrão de 3×. Giro, como ficou depois de três rodadas com o Braga (06/12): ele cai deitado de costas, de perfil, sem virar o corpo (a rolagem em volta do eixo e o "Vamos conversar" saíram). Entra com a cabeça para a direita (meia volta em volta do "para cima" dele, para não ficar de bruços) e gira 270° no sentido horário, só no plano da tela, de 0,10 a 0,90, no caminho amortecido da câmera e desacelerando até parar em pé, de perfil, olhando para a esquerda, com as costas para a direita (GIRO\_DELE em queda.js; cidade.js devolve "caminho"). Queda mais lenta (Braga, 07/12): ele cai reto de cima para baixo, sem desvio lateral (uma curva para a esquerda por cima das casas foi testada e descartada). A descida vai de 0 a 0,60 (ESCOLHIDO) em vez de 0,10 a 0,42, com desaceleração mais suave (QUEDA\_FREIA 1,6; era 2). Ele entra pelo alto da tela perto de 0,18, como antes, e segue descendo devagar pelo meio da seção até parar perto de 0,60. A luz ficou como estava (LUZ\_ACENDE 0,10 a 0,42, estouro em 0,42). Entrada de costas (Braga, 08/12): ele entra em pé, de perfil, olhando para a esquerda, como quem se joga de costas de um prédio; inclina para trás devagar e tomba de costas, acelerando, de 0,14 a 0,29, com um pequeno balanço ao parar (TOMBO). Fica deitado de costas até 0,40, e só então o giro de 270° começa, leve, e freia até 0,90 (GIRO\_DELE, curva suave). No todo, uma volta inteira: termina na mesma pose em que entra. Prédios: a figura usava a profundidade de verdade, e os blocos que vão e vêm pela rua (DERIVA) passavam à distância dele e cortavam o corpo; agora, no teste de profundidade, ele conta como se estivesse a um quarto da distância (PERTO\_DOS\_PREDIOS), sem mudar de lugar, de tamanho nem de luz. Vento: com o tombo e o giro, o ar (que vem de onde ele cai, rua abaixo) muda de lado no corpo dele: pés na entrada, costas deitado, e no giro passa por cabeça, peito e pés até voltar perto das costas. A gravação atual tem o ar sempre nas costas. Revisão de 08/12, depois de o Braga ver uma parada seca ao deitar: o tombo e o giro viraram duas lombadas de velocidade que se encostam (o tombo assenta de costas devagar perto de 0,31 e o giro sai de leve, sem parar), e a descida pousa sem tranco até perto de 0,65. Gravação v5: o ar gira com ele (o Blender lê coreografia.json), ele entra de pé, com o corpo esticado e os pés apontados, e amolece osso a osso enquanto tomba, até chegar parado à pose da F1 em 0,28, quando se solta na física. O degrau da soltura é alisado depois. Medida: tranco máximo 4,2 com ele na tela (v4: 3,0), nada acima de 5, sem penetração. A v4 fica guardada (escolhido-v4.glb, ultima-luz-q3-v4.blend, VENTO\_GIRA = False). v6, desacordado (Braga, 08/12: a queda nova ficou, mas a parte deitada parecia alguém acordado se mexendo, e a entrada, dura). Medido nas pontas (serenidade, SERENO), a v5 levava as mãos a 2 m/s ao deitar e a 0,7-1,3 m/s em boa parte da queda. Agora o ar é mais calmo (turbulência 90, padrão maior, rajadas 3, vento 2,5, juntas mais amortecidas), os dedos respondem mais devagar e quase sem agitação própria, e os encostos são alisados mais largo. Na entrada ele já está desacordado: o tronco e as coxas tombam como uma peça só (o drama), mas a cabeça cai para trás primeiro, os braços sobem aos poucos levados pelo ar, as mãos ficam moles e as pernas amolecem por último; solta na física em 0,30. Mãos no máximo 0,58 m/s (média 0,19), pés 0,35, nada reprovado; tranco máximo 4,6, sem penetração. v7 (Braga, 08/12: entrar mais inclinado, não totalmente reto): o tombo começa em 0,11, fora da tela, e ele aparece a uns 70° (20 a 25° de inclinação), quase de costas em 0,24 e de costas em 0,30; os braços chegam mais devagar à pose da queda e a soltura é alisada um pouco mais. Passa na fluidez e na serenidade (mãos até 0,50 m/s, pés 0,38), tranco máximo 4,1, sem penetração. PASSOU em 08/12 com a v7 ("perfeito, fica a v7"); a comparação no ?debug saiu. Guardadas: a v4 (escolhido-v4.glb, ultima-luz-q3-v4.blend) e as prévias v5 a v7 em testes/queda (o que vale está em public/queda/escolhido.glb e material/blender/ultima-luz-q3.blend).

     Meio da tela e chuva (Braga, 08/12): no fim da seção ele ficava embaixo e à direita, e a chuva continuava inclinada com ele já em pé. Agora, enquanto desce, ele pousa mais alto, até o meio da tela (CENTRO e alturaDele em queda-coreografia.js; a descida continua sempre para baixo), e a chuva gira com a câmera inteira (os 90° dela, não os 65° da rua onde ele está) e termina caindo da esquerda para a direita (giroDaCamera; cidade.js devolve giroCamera). Uma primeira versão endireitava a chuva até a prumo; o Braga corrigiu. Passa na fluidez; o único aviso, um tranco em 0,24 na inclinação da chuva, é o começo do giro da câmera na cidade, que já existia e a chuva só acompanha.
5. **Q4 · A massa como sombra** (em paralelo com a Q3)
   - Entregável: a coreografia de `clone_massa_ensaio.py` retemporizada para os atos III a V; a casca e o miolo com uma camada de movimento do Mixamo (rastejar, escalar, puxar), retargetada e editada até passar na receita; a ponta (3 a 5 mãos) com alcances do Rokoko sobre o gesto calibrado de `gestos_alcance.py`; um clipe por papel, ossos numa textura e atraso por corpo, como no original. Só a forma importa: nenhum material visível.
   - Teste: rolar de 0,40 a 0,90; a mesa de fluidez.
   - Passa se: sim a "as sombras contam que eles chegam?" e a "primeiro forma, depois braços, depois dedos?".
   - Saída: até 3 rodadas só de tempo; depois, fica a melhor.
   - Andamento (08/12), o plano depois da Q1: a Q1 trocou a sombra nas fachadas por contraluz, então a massa entra no site como braços e mãos pretos contra a luz dele, em 3D (para os raios passarem entre os dedos e o movimento ser de clipe, não de atlas). Três passos: (1) a ponta: 3 a 5 clones fora do quadro, só os braços entrando pelas bordas, com os gestos de alcance já calibrados (gestos\_alcance.py), gravados no Blender e tocados pela rolagem nos tempos da Q1 e da regra 4 da imagem (uma mão em 0,45, quatro braços em 0,65, dedos perto de 0,71, o agarrar em 0,80, as mãos fechando em volta da luz em 0,85); (2) a forma: a massa gravada (clone\_massa\_ensaio.py) retemporizada como a mancha que se mexe como bicho nas bordas de 0,40 a 0,60, com a camada do Mixamo na casca (rastejar, escalar, puxar), que depende do Braga baixar os clipes com a conta dele; (3) a mesa de fluidez e a serenidade adaptada (aqui eles estão acordados e famintos: a medida é de fluidez, não de calma). Tudo só forma: material preto, sem luz. Primeiro teste (08/12, tools/ultima\_luz\_q4\_ponta.py): o espaço é o da câmera do site, na escala dele, e a mão mira onde ele está de fato (coreografia.json ganhou a trilha da seção inteira, com a altura dele). De cada clone da ponta fica só o braço que alcança (da clavícula aos dedos): com o corpo inteiro fora do quadro, o giro da rua e a investida do gesto traziam pernas e o outro braço pelos cantos. O clone fica deitado ao longo da borda, como quem se debruça de um parapeito, e o gesto de alcance (variante alcance, final falha) leva a palma até 0,6 m para dentro do quadro em 0,45. Prévia sobre a captura do site, girada com a rua: material/queda/ultima-luz/q4. Os quatro braços e o fim (08/12, prévia v4): cinco clones. De 0,62 a 0,68, quatro braços entram pelas bordas e falham (um deles cansado); perto de 0,71, a primeira mão volta como garra, com os dedos abertos a um palmo dele, erra e recua; em 0,80 uma mão agarra; de 0,84 a 0,87 as outras fecham em volta da luz e ficam fechadas, apertando devagar, até 0,90. Com o ombro fora do quadro, um braço só entra nele o próprio comprimento: as mãos que chegam nele ficam perto da câmera (0,5 a 1,4 m, calculado por gesto), grandes, cobrindo a luz. Entre um gesto e outro, o clone muda de fundo por fora do quadro, sem cruzá-lo. Fluidez das mãos medida na tela (fluidez() no mesmo script): sem batida, tranco nem trava. Os fins de gesto e o avanço até ele acabam em smootherstep, e uma vida leve (delta\_location) mantém vivas as mãos paradas. Mixamo: sete clipes baixados (rastejar, escalar, puxar) em material/queda/mixamo, para a forma.

     **A v4 da ponta foi reprovada (Braga, 08/12: "muito feias").** As mãos pareciam invertidas e nem pareciam mãos, os movimentos não tinham propósito, e elas saíam de pontos quase aleatórios das bordas, formando uma estrela. O que deu errado:
     - Fugi das imagens aprovadas da Q1. Lá, figuras inteiras em silhueta descem pelas bordas e só as mãos chegam à luz dele. Na v4 eram braços soltos, com o corte do ombro, e mãos pequenas nas bordas.
     - A mão não foi pensada para a câmera. O clone, deitado ao longo da borda, mostrava o dorso e o polegar do lado errado; de lado, os dedos viravam uma pá.
     - O movimento era um gesto genérico de alcance, calibrado em corpos vistos de lado, empurrado para dentro do quadro. O braço deslizava como uma vara, sem intenção.
     - Cinco direções espalhadas em volta dele fizeram a estrela.
     - No processo, medi a fluidez antes de olhar a imagem. Os números passaram com a imagem errada.

     **Plano novo da Q4 (08/12, espera o sim do Braga):**
     1. As três imagens da Q1 (0,45, 0,65 e 0,85) são o storyboard e a régua. Toda etapa é comparada lado a lado com elas, no mesmo ponto, antes de chegar ao Braga.
     2. Os corpos voltam, inteiros e pretos, entrando pelo alto e pelos lados como nas imagens, descendo pelas fachadas na direção dele. Só as mãos chegam à luz. Nada de braço cortado.
     3. As mãos são posadas para a câmera: a palma para a luz, os dedos abertos e separados, o polegar à vista. Uma folha de silhuetas valida a mão antes de qualquer movimento.
     4. Cada mão tem uma intenção, e todas vêm atrás da luz. A primeira desce e tateia. No cerco, várias se aproximam do mesmo lado de onde os corpos vêm. A garra passa diante da luz. Depois vem o agarrar, e por fim as mãos se fecham sobre a luz, deixando frestas para os raios da Q5.
     5. Na composição, as entradas se agrupam em um lado ou em dois lados vizinhos, com corpos sobrepostos e em fundos diferentes. Nunca em roda.
     6. As imagens da Q1 eram mais escuras que o site. Se a silhueta não ler sobre a cidade, ela escurece em volta dele conforme as mãos chegam: a luz sendo tomada. O custo disso é medido em qps.

     **As etapas, cada uma com um portão do Braga:**
     1. Referências, com a Perplexity e o Manus: como cinema e animação encenam figuras e mãos em contraluz, figuras descendo paredes e mãos que se leem em silhueta. Sai uma página curta de princípios, com links, sem copiar quadros.
     2. A mão: a do clone vista de perto (dedos separados, juntas, polegar), ajustada se for preciso, sem sair do desenho dele. Portão: uma folha de silhuetas sobre a captura do site, com a pergunta "lê como mão?".
     3. Os quadros-chave de 0,45, 0,65, 0,71, 0,80 e 0,85, posados no espaço da câmera do site, sobre a captura e ao lado das imagens da Q1. Portão: "é isso?" em cada um.
     4. Um animatic, só com os quadros-chave e passagens simples no tempo da rolagem, para aprovar o ritmo e as intenções antes de animar.
     5. A animação, pose a pose: chaves, quebras, arcos do pulso e dedos que vêm um pouco depois do pulso. Os corpos usam os clipes do Mixamo (rastejar, escalar) onde servirem. Como referência opcional, um vídeo do Braga com a própria mão em contraluz, para o tempo e a silhueta.
     6. A conferência, nesta ordem: a imagem e o vídeo lado a lado com a Q1, depois a fluidez medida na tela, e só então o site (GLB, material preto, a mesma compressão de profundidade dele).

     Saída: se a folha de silhuetas ou os quadros-chave não passarem em duas rodadas, a massa vira só escuro e corpos em silhueta, sem mãos em primeiro plano.

     **Etapa 1: referências e princípios (09/12).** As fontes vêm da busca na web, da Perplexity e do Manus. As referências de cinema que eu não consegui confirmar ficaram de fora.

     *A mão em contraluz (a régua da folha de silhuetas, etapa 2)*
     - Em silhueta só contam o contorno e as frestas; dentro do preto não há detalhe. Toda pose é testada em preto puro contra o brilho dele.
     - A palma fica virada para ele (alcançar, agarrar), ou o dorso (cobrir). Nunca de lado, porque de lado os dedos se escondem uns atrás dos outros ([Meta, gestos de mão](https://developers.meta.com/horizon/design/hands-gesture-design/)).
     - O polegar separado, fora do plano dos dedos, é o sinal mais forte de mão. Ele fica em ângulo, com a unha virada para outro lado ([Clip Studio](https://tips.clip-studio.com/en-us/articles/8230)).
     - Assimetria: os dedos do meio agrupados, o mindinho puxado, frestas desiguais e uma leve rotação do polegar ([AnimSchool](https://blog.animschool.edu/tag/hand-silhouette/)).
     - Um leve escorço, com a mão girada uns 20 a 45° para a luz. De frente ela fica chapada; de ponta, some. É uma regra prática da Perplexity, para testar na folha.
     - O braço e a mão afastados do corpo, para a silhueta ficar forte ([Taylor & Francis](https://www.taylorfrancis.com/books/9781315381329/chapters/10.1201/9781315381329-26)).

     *A encenação (a régua dos quadros-chave, etapa 3)*
     - O corpo vem antes da mão. A figura chega como uma massa escura e a mão sai dela; nunca um braço sem corpo. É o que as imagens da Q1 já faziam.
     - Uma direção dominante, não um cerco em roda. Em *A Tomada de Cristo* (Caravaggio, 1602), as figuras se apertam junto ao plano do quadro, sem cenário, só escuro, e avançam de um lado só ([National Gallery of Ireland](https://www.nationalgallery.ie/art-and-artists/highlights-collection/taking-christ-michelangelo-merisi-da-caravaggio)). Em *O Três de Maio* (Goya, 1814), uma lanterna no chão isola a vítima, e o pelotão inteiro vem de um lado, em diagonal ([Prado](https://www.museodelprado.es/en/the-collection/art-work/the-3rd-of-may-1808-in-madrid-or-the-executions/5e177409-2993-4240-97fb-847a02c6496c)).
     - Três planos: na frente, uma mão grande cortada pela borda, que é a protagonista; no meio, duas ou três silhuetas; ao fundo, cabeças e ombros pequenos. Sugerido pela Perplexity e pelo Manus.
     - A parte antes do todo. Em *O Chamado*, aparecem primeiro a mão e o cabelo na borda do poço, depois o rastejar até a borda da tela, e só então o corpo inteiro ([Jump Cut](https://www.ejumpcut.org/archive/jc49.2007/bensonAllott/text.html)). Aqui, em 0,45 a mão chega antes do corpo.
     - A luz se perde aos poucos: primeiro a ponta de um dedo cruza o brilho, depois a palma, depois a mão inteira, e a luz responde.
     - A silhueta precisa de claro atrás dela ([ASC](https://theasc.com/article/shot-craft-halloween-horrors-creating-visual-cues-to-foster-fright/)). Aqui o único claro é o brilho dele, então as mãos agem perto desse brilho, não nas bordas.
     - Alternar massa e vazio: corredores de escuro entre os grupos dão direção às diagonais (Manus).

     *Intenção e tempo (as réguas do animatic e da animação, etapas 4 e 5)*
     - Cada alcance tem fases. A mão mira (o pulso gira até a palma encarar ele), hesita (para antes, com os dedos se mexendo), decide (o antebraço avança em arco e acelera tarde), fecha e assenta (segura com um resto de movimento, sem parada seca).
     - O pulso lidera; os dedos seguem e param depois ([follow through](https://www.evl.uic.edu/ralph/508S99/follow.html)).
     - Arcos, não retas.
     - Nada de mãos espelhadas ou em par sincronizado: começos defasados e durações diferentes ([Animation Mentor](https://www.animationmentor.com/blog/tutorial-how-to-animate-hand-gestures/)).
     - Uma mão protagonista por batida; as outras apoiam, mais lentas ou só em parte.
     - Quietude e movimento contido assustam mais que agitação. O Manus aponta o *Nosferatu* de Murnau como modelo.
     - Uma referência em vídeo ajuda: animadores gravam as próprias mãos antes de animar (Animation Mentor).

     *Aplicado às imagens da Q1*
     - 0,45: um corpo desce pelo alto e só a mão chega perto da luz, com a palma para ele, os dedos abertos e desiguais e o polegar à vista. Ela mira e hesita.
     - 0,65: o cerco vem do mesmo lado (o alto e a esquerda, como na Q1), em três planos, com uma mão protagonista e as outras em parte.
     - 0,71: a garra protagonista passa diante do brilho, com os dedos abertos e frestas entre eles.
     - 0,80: o agarrar, pela mesma diagonal.
     - 0,85: duas ou três mãos de lados vizinhos se fecham sobre a luz, sobrepostas, deixando frestas para os raios da Q5.

     Outras referências levantadas pelo Manus, para consulta: *A Vocação de São Mateus* (Caravaggio), *A Ronda Noturna* (Rembrandt), *Inferno*, canto III (Doré), *O Labirinto do Fauno*, *A Viagem de Chihiro*, *INSIDE* e *Little Nightmares*.

     Próximo passo: a etapa 2, a folha de silhuetas da mão.

     **Etapa 2: a folha de silhuetas (09/12, espera o "lê como mão?" do Braga).** Oito poses da mão do clone (A a H) e a mão da v4 para comparar, cada uma em três vistas (palma, 3/4 e dorso). Todas em preto puro sobre o brilho dele, recortado da captura do site. A folha está em material/queda/ultima-luz/q4/maos/folha-silhuetas.png e sai de tools/ultima\_luz\_q4\_maos.py.
     - **Um defeito da v4 achado aqui.** O vocabulário de gestos dobra cada osso em volta de eixos tirados do corpo. Na mão esticada do clone, esses eixos caem ao longo do próprio dedo e do próprio pulso. Por isso os dedos só torciam em volta de si, sem fechar, e o pulso girava a mão em volta do antebraço; todos os dedos ainda dobravam igual. Agora os eixos saem da própria mão (a normal da palma e a direção de cada osso), e cada falange de cada dedo tem o seu ângulo.
     - **A malha da mão serve.** Com a palma de frente, até a mão da v4 lê como mão. Em 3/4 ela vira um graveto, e era assim, de lado e de dorso, que a v4 mostrava as mãos.
     - **O que lê, pela folha.** As mãos abertas (A tatear, D alcançar, G cobrir) leem nas três vistas. As curvas (B hesitar, C garra, E concha, F agarrar, H fechar sobre a luz) só leem de palma ou de 3/4; de dorso viram um bloco. F e H já estão na segunda versão: na primeira os dedos fechavam juntos e a mão virava um bloco, e agora cada dedo fecha um pouco mais que o vizinho, com frestas entre eles.
     - **Regra para os quadros-chave:** as mãos curvas aparecem de palma ou de 3/4, nunca de dorso; o dorso fica para a mão aberta que cobre.

     **Etapa 3: os quadros-chave (12/12, de madrugada, espera o "é isso?" do Braga).** Primeiro a base de contexto, depois um teste de beleza fixado antes de qualquer quadro, depois os quadros e as rodadas de ajuste. Tudo em material/queda/ultima-luz/q4/: contexto/ (README, geometria, capturas do site em oito pontos, as máscaras das imagens aprovadas e o teste) e quadros/final/prancha-quadros.png.
     - **Como foram feitos.** Os mesmos clones e as mesmas mãos aprovadas da F2c (garra, alcance, gancho, palma para trás), agora em 3D no espaço da câmera do site: cada clone fica na profundidade em que a mão tem a escala da colagem aprovada e virado para o raio da câmera (tools/ultima\_luz\_q4\_quadros.py). A montagem sobre a captura segue a receita da Q1: a cidade escurece conforme a luz é tomada, a luz dele acende as fachadas perto e as mãos cortam essa luz, e o brilho vaza pelas frestas (tools/compor\_q4\_quadros.py). O 0,80 usa o clarão da F2c.
     - **O teste de beleza** (contexto/teste-de-beleza.md, oito itens: lê como mão, contraluz, agrupado e não estrela, três planos, a luz tomada aos poucos, nenhum braço cortado, frestas, igual ao aprovado). Os limiares não mudaram durante a noite. Três correções de medição ficaram registradas; uma delas pegou um clone escondido que fazia o item "não estrela" passar sem mudar o desenho.
     - **Duas colunas para escolher.** Fiel: as imagens aprovadas refeitas com corpos posados. Sino: tudo chega de um lado só, como a torre viva (sino invertido) e o corte do alcance. O sino passa em todos os itens que se aplicam a ele.
     - **Onde o teste briga com o aprovado.** Em 0,85, o arranjo da Q1 tem braços de três lados (a estrela, R̄ 0,39), e nenhum dos 50 arranjos procurados passa no "não estrela" sem se afastar da imagem aprovada; por isso o sino. Em 0,45, trazer a mão para perto da luz afasta da imagem aprovada. Em 0,80, o clarão aprovado cobre o disco inteiro de propósito.
     - **Explorações minhas, fora do plano** (quadros/exploracoes/prancha-exploracoes.png): E1, só sombra (elas nunca aparecem, só as sombras nas fachadas e os raios cortados); E4, uma mão só, colossal, fechando de 0,71 a 0,89 enquanto a rua gira; E5, a corrente do quase (mergulham de cabeça, um segura o tornozelo do outro, com a escala tirada da profundidade).
     - **Próximo passo:** o Braga escolhe fiel ou sino (e se alguma exploração entra); só então a etapa 4, o animatic.

     **Coreografia completa (13/12):** a seção inteira de 0 a 1, o plano destrinchado em pacotes e a autoanálise estão em Coreografia de 0 a 1.
6. **Q5 · Os clarões e o apagar**
   - Entregável: os clarões de 0,30 e 0,71 renderizados da mesma massa; o de 0,80 fica o aprovado; os feixes entre os dedos e os três pulsos até 0,90, com as curvas desenhadas pelo Braga na bancada.
   - Passa se: cada pico é a imagem aprovada, e sim a "a luz apagando pesa?".
   - Saída: feixes volumétricos pesados viram planos de luz.
7. **Q6 · O despertar**
   - Entregável: o fim da cidade volta (`COM_FIM`), com a brasa dele no lugar do portal; a seção das pílulas volta ao fim de `SECOES`; o `despertar.js` liga as duas.
   - Passa se: sim a "da brasa às pílulas, sem emenda?" e a "'A escolha é sua' chega como resposta?".
8. **Q7 · Som** (em paralelo, depois que a Q1 passar)
   - Entregável: as camadas da seção Som em `public/som`, um misturador no Web Audio preso ao progresso e o botão SOM.
   - Passa se: o Braga ouve no fone e na caixa e diz sim a "o silêncio do apagar pesa?"; todo o som cabe em 1,5 MB. Saída: o som sai inteiro, e nada mais muda.
9. **Q8 · Acabamento**
   - Entregável: celular (no nível baixo, sombra só nos clarões, se preciso; o sensor de orientação, opcional), tela ultralarga, reduzir movimento (sem clarão nem pulso, sombras em fusão lenta, som sem trovão), créditos (sons CC BY, modelo dos clones, Dominik Fojcik), README e a tag `queda-pronta`.
   - Passa se: todos os itens de pronto, os do plano atual mais os novos de luz e som.

## Riscos e saídas

O maior risco é geométrico: hoje ele fica no grupo `frente`, encolhido em volta da câmera (a 6 unidades, não a 16), justamente para não sumir atrás dos prédios. A luz dele precisa alcançar paredes que ele, na prática, não toca. A Q2 existe para medir isso cedo.

| Risco | Sinal | Saída |
| --- | --- | --- |
| A luz não alcança as fachadas de forma legível | Parede escura nas capturas da Q2 | Luz pintada: uma projeção na fachada que segue a posição dele na tela |
| A sombra em tempo real pesa | Qps mais de 10% abaixo da Linha de base | Cápsulas (opção B); depois, sombra pré-renderizada (opção C) |
| A sombra não se lê como ameaça | "Não" na Q1 | A direção cai antes de qualquer código; o plano F3 a F6 segue |
| Ele em 3D parece boneco | "Não" na Q3 | O mesmo movimento em atlas a 30 qps; depois, a pose parada |
| O escopo cresce | Uma etapa pede outra técnica | Nenhuma técnica nova fora da saída escrita; cada etapa fecha sozinha |
| O celular não aguenta | Qps baixos no nível celular | Sombras só nos clarões nesse nível, como os 20 pares do original |
| O som incomoda | Reclamação no teste | Mudo por padrão; nunca toca sem clique |
| Licenças | Ferramenta no plano grátis | Cascadeur grátis e ElevenLabs grátis não servem para o site publicado: só plano pago ou fonte CC0 |

## O que muda nas regras

O Braga liberou todas as limitações da queda. Algumas caem com esta direção; outras eu mantenho por escolha, porque foram elas que quebraram o loop.

Caem com esta direção:

- "Nenhuma figura fora dos três clarões": os clones passam a existir o tempo todo, como sombra.
- "O escolhido é quadro em atlas": ele vira clipe 3D tocado pela rolagem.
- "A câmera não muda": entra um teste de aproximação, com deslizador.
- "Pílulas e portal fora do site": voltam, como fim da história.
- "Nenhum efeito novo além do clarão": entram a luz real dele, os feixes do apagar e o som.
- "O ensaio está congelado": a massa gravada dele vira a fonte das sombras.
- Ferramentas novas: Cascadeur, Rokoko e ElevenLabs entram, cada uma com a licença conferida.

Ficam, por escolha:

- Portões com critério de passar e saída escrita; no máximo 3 rodadas.
- Beleza antes de código: imagem parada, ao lado do hero e do corredor.
- Determinismo: tudo é função do progresso, e rolar para trás desfaz igual.
- Reduzir movimento respeitado; no máximo 3 golpes de luz por segundo.
- Nenhum osso a mais e nenhum modelo novo: o rig dele fica mais simples, não mais complexo.
- Tentativas e Decisões atualizadas a cada rodada; nada publicado sem o sim do Braga.
- Licenças e créditos: os do original, os do modelo dos clones e os dos sons.

Fica guardado: a imagem aprovada de 0,80, que continua sendo o clímax, e as tags da F2 e da F2b.

## A primeira tarefa

A sessão abre só com a Q0 e a Q1: guardar o estado de hoje e fazer as três imagens paradas. Nenhuma linha de código no site antes do "é isso?" da Q1. O pedido para colar no assistente, depois de exportar este doc para `docs/portfolio/queda/A última luz.md`:

```text
Leia docs/Início.md, docs/portfolio/Decisões.md, docs/portfolio/Tentativas.md e docs/portfolio/queda/A última luz.md.
Execute só a Q0 e a Q1 de "A última luz".
Q0: crie a tag queda-antes-ultima-luz, corrija os comentários de "20 clones" para 60 + 80
(gerar_enxame.mjs, ensaio-queda.js, recursos.js) e rode npm run build.
Q1: monte no Blender o bloqueio (duas fachadas, a luz verde dele, a massa gravada de
clone_massa_ensaio.py só como sombra) e componha os três quadros de 0,45, 0,65 e 0,85
sobre capturas reais do site, como a F2c. Monte a prancha ao lado do clarão de 0,80,
do hero e do corredor.
Não mexa em queda.js. No fim, mostre a prancha e as quatro perguntas da Q1 e pare.
```

## Fontes

- [Cascadeur: planos e preços](https://cascadeur.com/plans)
- [Rokoko Vision 3.0 e Rokoko Create](https://www.rokoko.com/products/video)
- [ElevenLabs: uso comercial do que se gera](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform)
- [three.js: exemplo webgpu\_volume\_lighting](https://threejs.org/examples/webgpu_volume_lighting)
- [Guia do MCP oficial do Blender](https://www.meshy.ai/tutorials/blender-mcp-guide)
- [Super Easy Ragdoll](https://superhivemarket.com/products/super-easy-ragdoll/docs), [Auto Ragdoll Ultimate](https://superhivemarket.com/products/auto-ragdoll-ultimate) e [Ragdoll Dynamics](https://blendermarket.com/products/ragdoll-dynamics)
- [Geradores de vídeo de 2026 (getimg.ai)](https://getimg.ai/blog/best-ai-video-generator)
- [Site original de Dominik Fojcik](https://fojcikdominik.com/)
- No repositório: `docs/portfolio/Tentativas.md`, `docs/portfolio/Decisões.md`, `docs/portfolio/queda/Plano da queda.md`, `docs/portfolio/corredor/Porte do corredor.md`, `src/render/cidade/cidade.js` e `tools/clone_massa_ensaio.py`
