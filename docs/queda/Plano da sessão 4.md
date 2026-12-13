---
tags:
  - queda
  - plano
aliases:
  - Plano novo da queda
  - Plano do zero
  - Sessão 4
criado: 2026-12-13
---

# Plano da sessão 4

> [!info] Estado
> **Aprovado pelo Braga em 2026-12-13** ("o plano está aprovado, comece").
> **E0 · Chão firme: PASSOU em 2026-12-13,** nos quatro itens do portão (a tag e a cópia, as regras escritas, a [[Linha de base da sessão 4]] e o build).
> **E1 · O tom: PASSOU em 2026-12-13,** na rodada 1. O Braga respondeu "sim, passou" a "o site está com o escuro das pranchas?", com a prancha `testes/queda/sessao4-e1-tom.png`; o tom custa de 0% a 3% dos qps. O tom novo é o padrão do site desde então.
> Etapa atual: **E2 · A blocagem**, ainda não começada: espera o sinal do Braga.
> Feito na E0: o ramo `queda/do-zero`, o commit de guarda, a tag `queda-antes-do-zero` e a cópia do que fica fora do Git (`material/`, `bonecos/leimos/` e `local/`) em `D:\new_portifolio-copia-2026-12-13`; os planos antigos arquivados ([[A última luz]] e [[Coreografia de 0 a 1]] no cofre); `regras/queda.md`, o arquivo de regras, [[Início]] e [[Decisões]] em dia; `public/queda` sem os dois arquivos sem uso; a linha de base nova, com qps, capturas e o vídeo do antes.
> Este plano nasce de [[Recomeço da sessão 4]] e vale sobre o [[Plano da queda]], sobre o documento externo "A Queda — direção criativa e workflow da Sessão 04" (A última luz), sobre a aba "Coreografia de 0 a 1" e sobre `regras/queda.md`. Daqui em diante, o estado da queda mora só neste quadro e no "Agora" de [[Início]].

## O norte

A sessão mais importante do site: drama, impacto e atenção presa nas 10 telas de rolagem. Sem prazo, sem ferramenta paga, sem som.

**A frase da cena:** ele é a última luz da cidade; é essa luz que o denuncia, e é ela que eles apagam. Vem de A última luz e fica: foi a única direção em que as imagens paradas passaram ([[Decisões]], F2c e Q1).

O recomeço se apoia em três ideias:

1. **A câmera conta a história.** A seção deixa de ser um plano só e vira uma sequência de planos: a câmera chega perto dele, acompanha, abre, fecha a lente e desacelera o tempo.
2. **O escuro é o padrão.** A cidade só existe onde a luz dele toca ou onde um relâmpago recorta. O site passa a ter o escuro das pranchas aprovadas.
3. **O todo antes da parte.** A seção inteira existe no site, feia e completa, de 0 a 1, antes de qualquer peça ser polida.

### Por que virou pilha de areia

| Causa | O que muda no jeito de trabalhar |
| --- | --- |
| Três planos vivos ao mesmo tempo, cada um nascido da falha do anterior | Um plano e um quadro de estado |
| Cada peça foi polida sozinha (o corpo dele da v1 à v7, as mãos da v1 à v4) sem a seção existir de 0 a 1 | A blocagem: o todo feio no site antes de polir |
| As pranchas tinham truques que o site não tem; o site nunca chegou nelas | O tom se aprova no próprio site, antes de tudo |
| O ponto fraco do assistente (atuação de mãos) estava no caminho crítico | A cena fica pronta sem depender disso; a animação de mãos só entra se ganhar numa comparação |

## Diagnóstico conferido

Os seis achados de [[Recomeço da sessão 4]], conferidos em 2026-12-13 no código e nas capturas de 12/12. O site não rodou nesta conferência (servidor parado): o que depende de ver rolando está como NÃO TESTADO.

| # | Achado | Como foi conferido | Resultado |
| --- | --- | --- | --- |
| 1 | Luz clara por igual, ele pequeno, um ponto branco disputando | `ctx-0650.png` e `ctx-0850.png` ao lado de `ultima-luz-q1-prancha.png` | CONFIRMADO. A cidade se lê de borda a borda no mesmo verde médio; ele tem perto de 200 px numa tela de 1080; há uma fachada estourada em branco no alto. A causa do branco não foi procurada |
| 2 | Câmera parada, lente fixa | `FOV_CIDADE = 60.655` em `queda.js`; `GIRO`, `TORCAO` e `COM_FIM = false` em `cidade.js` | CONFIRMADO. Um giro de 90° de 0,24 a 1 e nenhum outro movimento |
| 3 | Ele em pé no clímax | `ctx-0850.png`; `GIRO_DELE` em `queda-coreografia.js` | CONFIRMADO, e conferido de novo nas capturas ao vivo da [[Linha de base da sessão 4]]: de 0,72 em diante ele está em pé no quadro. Os "braços à frente" de `ctx-0850.png` são do modo parado, que prende o corpo no primeiro quadro da gravação. O Braga não apontou isso como falha (resposta de 2026-12-13, em D1) |
| 4 | Ritmo e UX | `secoes.js`, `scripts/textos.js` | CONFIRMADO. Os dois blocos de texto ficam ativos a seção inteira; as pílulas estão fora de `SECOES` |
| 5 | Três planos sobrepostos | Leitura inteira dos três | CONFIRMADO. E `regras/queda.md` está no texto de 04/12 (F0 a F5, a massa da F2b), dois textos atrás |
| 6 | Arquivos sem uso em `public/queda` | `recursos.js` | CONFIRMADO. `enxame.glb` (11,7 MB, só com `?ensaio`), `escolhido-anterior.glb` e `escolhido-v4.glb` (sem nenhuma referência) |

Achados novos desta conferência:

- **A bancada de tempo não existe no projeto.** O `package.json` não tem `@theatre`, a pasta não está em `node_modules`, e não há `curvas.js` nem `tempos.json`. O arquivo de regras e a nota de recomeço a citam como pronta.
- **Só o clarão de 0,80 existe** no site (`CLAROES` em `queda.js`).
- **`queda.js` tem 34 KB** e carrega juntos o caminho antigo (atlas) e o novo (3D), a luz, os raios e o clarão.
- **O `?debug` cobre o site em três pontos.** No `npm run dev`, com `?debug`, as pranchas da Q1 aparecem por cima do site perto de 0,45, 0,65 e 0,85 (`src/scripts/revisao-q1.js`, ligado por padrão). Quem rola com `?debug` vê as pranchas, não o site, nesses pontos. Achado na E0; a E1 decide o destino dessa camada.
- **O site rodando e os qps de hoje:** testados na E0. Estão na [[Linha de base da sessão 4]].

## A direção

### O mapa de atenção: uma novidade por tela

Cada tela de rolagem (0,10 de progresso) traz um acontecimento novo: um plano, uma figura ou uma virada de luz. Os progressos são ponto de partida; quem fecha é a E2. Os três clarões e o apagar ficam onde já estavam (0,30, 0,71, 0,80 e 0,90).

| Tela | Progresso | Plano | Câmera e tempo | A novidade | Apoio que já existe |
| --- | --- | --- | --- | --- | --- |
| 1 | 0,00–0,10 | P1 · O vazio | Aberta (60,7°), caindo em reta | A cidade ao entardecer, a chuva, ninguém | A cidade e a chuva |
| 2 | 0,10–0,18 | P2 · A luz antes dele | Olha aos poucos para o lado de onde ele vem | Um verde acende a chuva e o alto das fachadas antes de ele aparecer | A curva da luz |
| 2–3 | 0,18–0,30 | P3 · A passagem | Ele passa rente à câmera, grande, e ela o acompanha. **Câmera lenta 1** | Ele de perto pela única vez: o tombo, o sobretudo, as mãos moles | O corpo v7 |
| | 0,30 | Clarão 1 | Corte para o plano aberto, escondido no pico | A massa inteira, longe, do lado de onde eles vão vir | — |
| 4 | 0,30–0,42 | P4 · A deriva | Aberta, de cima; órbita lenta; a noite fecha | Ele pequeno e sozinho; a cidade apaga em volta; a luz estoura em 0,42 | O giro de 90° e a noite |
| 5 | 0,42–0,52 | P5 · A sombra antes do dono | Parada: o acento é da sombra | A sombra de uma mão, maior que um andar, cruza a parede acesa | A exploração E1 (D4) |
| 6 | 0,52–0,60 | P6 · O dono | A lente começa a fechar | A mão entra de onde veio a sombra e para perto da luz | Q1 em 0,45 e o quadro do sino |
| 7 | 0,60–0,68 | P7 · O cerco | A lente fecha | Um corpo e três mãos, do mesmo lado; a cidade escurece | Q1 em 0,65 e o quadro do sino |
| 8 | 0,68–0,74 | P8 · O quase | Lente perto de 40°. **Câmera lenta 2.** Clarão 2 em 0,71 | A garra para a um vão dele; o clarão mostra quem vem atrás | O quadro do sino em 0,71 |
| 8 | 0,74–0,80 | P9 · O aperto | O tempo solta e acelera | As mãos convergem; os raios viram feixes entre os dedos | — |
| | 0,80 | Clarão 3 · O agarrar | Um tranco de mola na câmera | A imagem aprovada da F2c | `clarao-080.png` |
| 9 | 0,80–0,90 | P10 · O apagar | Aproximação lenta até a luz. **Câmera lenta 3** | As mãos fecham uma a uma; três pulsos; a luz corta em 0,90 | Q1 em 0,85 e o quadro do sino |
| 10 | 0,90–0,93 | P11 · O silêncio | Parada | Preto e uma brasa verde. Entra "E esta esperança está morta" | — |
| 10 | 0,93–1,00 | P12 · O despertar | Avança para dentro da brasa | A brasa vira o portal; a chuva de código; as pílulas | O portal e o despertar guardados (D2) |

A câmera nova se concentra de 0,10 a 0,42, o trecho que hoje é vazio e não tem imagem aprovada para respeitar. De 0,42 em diante valem os enquadramentos abertos já aprovados, com a lente fechando devagar.

### Câmera

- **Canais, todos função do progresso:** a lente, a distância até ele, a órbita em volta dele, a inclinação (o giro de 90° que já existe) e o olhar.
- **Valem as regras de [[camera-language]]:** sem tremor, sem salto, aproximação lenta, o olhar chega antes da posição, a câmera reage ao impacto e não o acompanha, e para nos quadros-alvo.
- **Corte só no pico de um clarão,** que o esconde. Fora dos clarões, toda mudança é contínua.
- **Com reduzir movimento:** o plano aberto do começo ao fim, sem órbita, sem tranco e sem clarão.
- **O cenário pode ser adaptado** para a câmera nova: a grade de prédios tem fim, e um ângulo novo pode mostrá-lo. A blocagem diz onde falta cidade.

### Tempo: a câmera lenta

A rolagem continua sendo o relógio. Entra um **mapa do tempo**: uma curva que diz quanto o mundo anda a cada trecho da rolagem. Onde a curva deita, o mundo desacelera: a cidade desliza mais devagar, a chuva encurta até quase parar, o corpo dele e os clones tocam mais lentos e a lente fecha. O visitante nunca tem a rolagem presa nem desviada.

São três câmeras lentas: a passagem dele, o quase e o apagar. Entre o quase e o agarrar, o tempo acelera, para o contraste.

### Luz e tom

- A cidade fica quase preta à noite. O que acende as fachadas é a luz dele: a luz pontual que já existe mais uma luz pintada que segue a posição dele na tela.
- A cidade escurece mais conforme as mãos cobrem a luz. O brilho vaza pelas bordas pretas, e as mãos cortam os raios em feixes. São os três truques da prancha que o site ainda não tem ([[Luz, cor e pós]]).
- Brilho só no núcleo dele. A fachada estourada em branco sai.
- O clarão em dois tons fica como foi aprovado.

### Ele

- **A v7 é a base: melhora, não troca.** O Braga, em 2026-12-13: o resultado atual já é bastante satisfatório, mas pode melhorar, com mais detalhe, seguindo mais o rumo da câmera e do cenário, com efeito de câmera lenta, mudança e acompanhamento de câmera e uma física mais realista.
- **Mais detalhe, porque a câmera chega perto** uma vez (P3). Hoje a física da v7 é vista a uns 200 px.
- **Segue a câmera e o cenário:** a queda é gravada de novo lendo o roteiro novo (câmera, mapa do tempo e vento).
- **Câmera lenta de verdade:** gravado em velocidade real e tocado mais devagar pelo mapa do tempo, com a gravação mais densa nos trechos lentos.
- **Física com mais peso:** a reação do corpo ao ser agarrado em 0,80 (o tranco e o ficar pendurado), a chuva batendo nele no plano de perto e o vento coerente com a passagem. O sobretudo só ganha mais simulação se as seis abas parecerem duras de perto.
- **O giro de 270° se decide na blocagem (D1).** Ele nasceu para dar movimento a um quadro parado, e esse trabalho passa para a câmera. Como a v7 agrada, o giro só sai se a versão sem ele (de costas, desacordado, até o fim) ganhar lado a lado.
- Continua valendo [[Corpo mole e a queda dele]]: desacordado, sereno, com os tetos de velocidade nas pontas.

### Eles

- Silhuetas pretas em 3D, sem luz de frente, chegando de um lado só, em sino, a parte antes do todo ([[Encenação e composição]]).
- **A base não depende de animação de mãos:** poses aprovadas e seguradas (os quadros do sino), que chegam por deriva lenta; a troca de pose (garra aberta, agarrando, fechada) acontece escondida nos clarões. Quietude assusta mais que agitação.
- **Mão animada só entra por plano, e só se ganhar** da pose segurada numa comparação lado a lado, com o rig de mãos reforçado e o tempo tirado de um vídeo da mão do Braga ([[Mãos]]).

### Texto, UI e UX

- Cada bloco de texto ganha entrada e saída por progresso: "A queda" sai perto de 0,30; "E esta esperança está morta" só entra em 0,90 (D3).
- O fim devolve a escolha ao visitante: portal, chuva de código e pílulas (D2). O crédito ao Dominik Fojcik acompanha o fim real do site.
- Cada plano é conferido em 390 × 844 já na blocagem, com o assunto na faixa central. O celular deixa de ser a última etapa.
- A versão com reduzir movimento de cada plano nasce na blocagem.
- Rolar rápido não perde nada: os clarões esperam a vez. Rolar para trás dá o mesmo quadro.
- Um texto escondido conta a cena em duas frases para leitor de tela.

## O que fica, muda, sai e entra

| | O quê |
| --- | --- |
| **Fica** | A ideia da última luz e as regras da imagem (uma fonte de luz, o vão é a história, uma direção dominante, a parte antes do todo). A cidade, a chuva e o giro de 90°. O escolhido 3D v7 como base. As funções puras da coreografia e `fluidez.mjs`. As imagens aprovadas (F2c, Q1) e os quadros do sino com o teste de beleza. Portões, 3 rodadas, beleza antes de código, imagem antes de número, tudo função do progresso, reduzir movimento, no máximo 3 golpes de luz por segundo. As lições de [[Aprendizado]] |
| **Muda** | A câmera: de um plano fixo para uma decupagem. O tom: escuro por padrão, aprovado no site. Ele: a v7 gravada de novo para a câmera e o tempo novos, com mais detalhe e mais peso; o giro e a pose do clímax se decidem na blocagem (D1). O ritmo: acontecimento em toda tela. Os textos: entram e saem. O código: `queda.js` vira módulos pequenos guiados por um roteiro só. O processo: o todo antes da parte |
| **Sai** | "A história só nos clarões" e o escolhido em atlas (o caminho antigo em `queda.js`, `escolhido.webp`). A massa como sombra física. As mãos da ponta da v4. O som. As ferramentas pagas. Os três planos antigos como planos vivos. `enxame.glb`, `escolhido-anterior.glb` e `escolhido-v4.glb` de `public/` (D6) |
| **Entra** | A decupagem e o mapa de atenção. O mapa do tempo (câmera lenta). O escuro ligado à luz dele. Os clones como silhuetas 3D no site. Os clarões 1 e 2. O apagar com três pulsos e a brasa. O portal e as pílulas de volta. A blocagem. A bancada de tempo de verdade (D8). A comparação lado a lado no `?debug` |

## Requisitos

### Da cena (a definição de pronto)

- [ ] **R1 · Atenção.** Cada uma das 10 telas tem o acontecimento do mapa. O Braga responde "não" a "em alguma tela dá vontade de rolar mais rápido?".
- [ ] **R2 · Tom.** As capturas do site em 0,45, 0,65 e 0,85 têm o escuro das pranchas aprovadas, vistas lado a lado.
- [ ] **R3 · Câmera.** A decupagem aprovada na E2 está no site, sem salto fora dos clarões.
- [ ] **R4 · Câmera lenta.** Os três momentos lentos se leem como câmera lenta, no olho do Braga.
- [ ] **R5 · Ele.** Cai desacordado, sereno e com peso, de perto e de longe; passa nas medidas de serenidade e de tranco.
- [ ] **R6 · Eles.** Silhueta, um lado só, nunca com luz de frente; cada quadro-chave passa no teste de beleza com a imagem ao lado.
- [ ] **R7 · Determinismo.** Rolar para frente e para trás dá o mesmo quadro; os clarões são a única exceção.
- [ ] **R8 · Acesso.** Com reduzir movimento a história ainda se entende, sem clarão; nunca mais de 3 golpes de luz por segundo; a cena tem texto alternativo.
- [ ] **R9 · Desempenho e peso.** Qps no máximo 10% abaixo da linha de base da E0, em WebGPU e em `?webgl` (proposta, D7). `public/queda` soma no máximo 4 MB, sem arquivo sem uso.
- [ ] **R10 · Celular.** A seção abre e roda no celular, e cada plano se lê com a tela em pé.
- [ ] **R11 · Limites do Braga.** Sem som, sem ferramenta paga, sem dependência nova no site publicado.
- [ ] **R12 · Licenças.** Todo ativo de terceiro com licença e crédito; `npm run build` passa.

### Do ambiente

Conferido em 2026-12-13 no PC do Braga:

| Peça | Estado |
| --- | --- |
| Blender 5.3 (`D:/blender/blender.exe`) | Instalado; fechado na conferência |
| MCP do Blender | Sem conexão com o Blender fechado |
| Node 24.22, npm 11.19, git 2.56 | Instalados |
| ffmpeg, Python e `.venv-retrato` | Instalados |
| Chrome | Instalado |
| Servidor de desenvolvimento (porta 4321) | Parado |
| OBS (`D:/obs`) | Funciona, e o assistente pode usar (Braga, 2026-12-13) |

## Ferramentas

A falta era de rumo, não de ferramenta. Quase nada precisa ser baixado.

### O que se usa (já está no PC)

| Ferramenta | Para quê |
| --- | --- |
| Blender 5.3, pelo MCP e sem interface | Física e gravação dele, poses dos clones, quadros parados, prévias na câmera do site |
| three.js 0.187 (WebGPU e TSL), Astro 7, Lenis | O site |
| gltf-transform e meshoptimizer | Os GLB |
| `tools/medicao/fluidez.mjs`, `qps-queda.mjs`, `gravar-queda.mjs`, `ultima_luz_q4_beleza.py` e o `__medicao` do `?debug` | Fluidez, qps, o vídeo da queda rolando, o teste de beleza e as capturas |
| ffmpeg | Tiras de quadros a partir das prévias e das gravações de tela |
| Chrome e o painel `?debug` | Ver, capturar e medir |
| Os sete clipes do Mixamo em `material/queda/mixamo` e as capturas do CMU | Reserva para os corpos do fundo, se precisarem de vida |

### O que baixar (grátis, cada um só com o sim do Braga)

| O quê | Para quê | Licença | Quando | Se não entrar |
| --- | --- | --- | --- | --- |
| `@theatre/core` e `@theatre/studio` 0.7.2, em `devDependencies` | A bancada de tempo: o Braga desenha câmera, tempo e luz com o olho | Apache 2.0 e AGPL 3.0 (o editor, só no desenvolvimento); revisão de 2026-12-05 em [[ferramentas]]. Compatibilidade com o Astro 7 a conferir na instalação | E2 | Deslizadores no `?debug` |
| MediaPipe (rastreio de mão), no `.venv-retrato` — opcional | Tirar o tempo dos dedos de um vídeo da mão do Braga | A conferir antes de instalar | E3, só se uma mão animada for tentada | Ler o vídeo quadro a quadro, como em 02/12 |

Nada mais: nenhum modelo, add-on ou textura.

### O que o Braga produz

- Uma gravação de tela da seção inteira rolando, em cada portão.
- Um vídeo curto da própria mão em contraluz, se a E3 tentar mão animada.
- As palavras dos textos.

### O que fica fora

Som (ElevenLabs, Freesound, Web Audio). Cascadeur, Rokoko e geradores de vídeo pagos. Add-ons de corpo mole. VAT e KTX2 ficam de reserva, só se o orçamento apertar.

## Workflow

### Cinco princípios

1. **Um plano, um estado.** Só este quadro de Estado diz onde a queda está.
2. **O todo antes da parte.** Nenhuma peça é polida antes de existir no todo.
3. **Três aprovações antes de produzir:** o tom, a decupagem e o todo feio.
4. **Troca só com comparação.** Uma peça nova só entra se ganhar da que já está, lado a lado, no olho do Braga.
5. **Uma sessão, um portão.** Cada sessão trabalha uma etapa e para no portão dela.

Continuam valendo as regras de [[Processo e portões]]: no máximo 3 rodadas por etapa e, na terceira, a saída escrita; uma pergunta fechada por portão; decisões do Braga numa rodada só; relatório com PASSOU, FALHOU ou NÃO TESTADO.

```mermaid
flowchart TB
  E0["E0 · Chão firme<br/>guardar, limpar, medir"] --> G0{"tag, cópia, regras e linha de base"}
  G0 --> E1["E1 · O tom<br/>três quadros no site"] --> G1{"o site tem o escuro das pranchas?"}
  G1 --> E2["E2 · A blocagem<br/>decupagem, o todo feio, a bancada"] --> G2{"a história se entende de 0 a 1?"}
  G2 --> E3["E3 · Os planos<br/>um bloco por vez, com comparação"]
  E3 --> A["A passagem"] --> B["O clímax e o apagar"] --> C["A ameaça"] --> D["O despertar"]
  D --> E4["E4 · Acabamento"] --> G4{"os 12 requisitos"}
  G4 --> OK["Pronto · tag queda-pronta"]
```

### E0 · Chão firme

- **Entregável:**
    - O commit e a tag `queda-antes-do-zero` e a cópia de `material/` (7,2 GB, fora do Git) para fora do projeto: feitos em 2026-12-13. A cópia está em `D:\new_portifolio-copia-2026-12-13`, no mesmo disco do projeto, por escolha do Braga: protege de apagar ou sobrescrever por engano, não de uma falha do disco.
    - Os três planos antigos arquivados: um aviso no topo de cada nota, e A última luz e a Coreografia de 0 a 1 exportadas para `docs/queda/arquivo/`.
    - `regras/queda.md` com o texto de "Regras para o assistente" deste plano; o trecho da queda no arquivo de regras e o "Agora" de [[Início]] reescritos; as linhas de 2026-12-13 em [[Decisões]].
    - `public/queda` sem arquivo sem uso.
    - A linha de base nova: 9 capturas, os qps do estado da tag pelo medidor e um vídeo da seção inteira rolando (o "antes").
- **Quem faz:** o assistente executa; o Braga dá os sins, grava o vídeo e deixa a máquina parada na medição.
- **Passa se:** a tag e a cópia existem; as regras escritas dizem o mesmo que este plano; a linha de base tem os números; `npm run build` passa.
- **Se não passa:** completar o que faltou. Esta etapa não tem outra saída.

### E1 · O tom

- **Por quê:** é o achado 1 e o maior risco que a autoanálise de 13/12 apontou, a distância entre a prancha e o site.
- **Entregável:** o site, de verdade, em 0,45, 0,65 e 0,85 com o tom novo: a cidade escura, a luz dele acendendo as fachadas, o escurecer conforme a luz é tomada, o vazamento do brilho e os raios cortados. As silhuetas entram como máscara parada, pelo caminho que o clarão de 0,80 já usa, só para julgar o tom. Nenhuma animação.
- **Teste:** as três capturas ao lado das três pranchas da Q1, do hero e do corredor. Primeiro olhar e escrever; depois medir a claridade fora do raio dele contra a prancha. O custo em qps no modo controle.
- **Passa se:** sim a "o site está com o escuro das pranchas?" nas três, e o tom custa no máximo 5% dos qps.
- **Se não passa:** até 3 rodadas. Depois, fica a melhor, com a diferença escrita. Se o escuro apagar a leitura da cidade, o Braga escolhe entre os dois.
- **Andamento (2026-12-13):**
    - **O alvo, medido** (claridade média de 0 a 1, na imagem como se vê; perto é até 0,15 da altura da tela em volta dele, longe é além de 0,40):

      | Ponto | Prancha: perto · meio · longe | Site na linha de base: perto · meio · longe |
      | --- | --- | --- |
      | 0,45 | 0,47 · 0,20 · 0,06 | 0,68 · 0,44 · 0,22 |
      | 0,65 | 0,48 · 0,18 · 0,05 | 0,35 · 0,25 · 0,15 |
      | 0,85 | 0,11 · 0,06 · 0,01 | 0,40 · 0,24 · 0,15 |

      Longe dele, o site está de 3 a 11 vezes mais claro que as pranchas, e o contraste entre perto e longe é de 2 a 3 vezes no site contra 7 a 9 nas pranchas.
    - **O ponto branco:** é o reflexo do sol da cena numa vidraça lisa (e, perto dele, o da luz pontual dele); o brilho o estoura e o passo de cor tira a cor do que passa muito do branco.
    - **A noite chegava tarde:** em 0,45 ela estava pela metade (ia de 0,20 a 0,68), e o fundo da rua ainda era claro.
    - **Rodada 1, pronta em 2026-12-13, espera o olho do Braga.** A prancha do portão é `testes/queda/sessao4-e1-tom.png`: a prancha aprovada, o site antes e o site agora em 0,45, 0,65 e 0,85, e o clarão de 0,80. No site, a opção "tom" do `?debug` troca entre antigo e novo; o padrão continua o antigo até o portão passar.

      | Ponto | Prancha: perto · meio · longe | Site com o tom novo: perto · meio · longe |
      | --- | --- | --- |
      | 0,45 | 0,47 · 0,19 · 0,06 | 0,51 · 0,20 · 0,07 |
      | 0,65 | 0,48 · 0,18 · 0,05 | 0,46 · 0,21 · 0,06 |
      | 0,85 | 0,11 · 0,06 · 0,01 | 0,16 · 0,11 · 0,04 |

    - **O que o tom novo faz:** a noite fecha de 0,14 a 0,42; o sol e o ambiente caem com o escuro, e o sol apaga de todo (some o ponto branco); a luz dele deixa de ser luz pontual e vira duas luzes sem reflexo, uma difusa em volta dele e uma pintada na tela, que põe claro atrás das mãos; as janelas e a chuva escurecem junto; o relâmpago acende a cidade de volta, e o clarão de 0,80 fica igual ao de antes.
    - **O recorte:** as silhuetas não pintam mais cor na cena, só gravam o quanto cobrem; o pós as deixa pretas depois dos raios e do brilho. Por isso a luz vaza em volta das mãos e entre os dedos, mesmo com a mão na frente dele. As silhuetas da E1 são as máscaras paradas das três pranchas, só para julgar o tom.
    - **Custo, pelo medidor (controle, máquina parada):** tom antigo contra novo, em 0,20 · 0,50 · 0,65 · 0,80 · 0,95: 187 · 165 · 160 · 161 · 164 contra 189 · 164 · 156 · 161 · 165 em WebGPU, e 154 · 137 · 133 · 133 · 136 contra 156 · 135 · 129 · 133 · 136 em `?webgl`. O tom custa de 0% a 3%; o limite da etapa é 5%. PASSOU.
    - **`?webgl`:** igual ao WebGPU em 0,65 e 0,85, com as capturas lado a lado (`material/queda/e1-tom/folha-webgl.png`). PASSOU. O build passa.
    - **Resultado em 2026-12-13: PASSOU.** O Braga respondeu "sim, passou". O tom novo virou o padrão (`TOM_AO_ABRIR` em `queda.js`); o antigo fica na opção "tom" do `?debug`, para comparar, até a blocagem.
    - **Depois do sim, conferido com o tom já como padrão** (`material/queda/e1-tom/folha-conferencias.png`): com reduzir movimento, o tom e as silhuetas ficam, sem a faixa do filtro de TV; com a tela em pé (780 × 1688), o tom se mantém e ele fica no meio. PASSOU nos dois. A composição da tela em pé é assunto da E2.
    - **Para ver rolando:** `material/queda/e1-tom/tom-novo-0-a-1.mp4`, ao lado de `material/queda/linha-de-base-sessao-4/antes-0-a-1.mp4`. Perto de 0,25, enquanto a noite fecha, ainda passa um reflexo pequeno do sol.
    - **O que ainda difere da prancha, à vista:** em 0,85 o site é mais claro longe dele (0,04 contra 0,01), porque o filtro de TV levanta o preto a 0,03 no site inteiro; o claro em volta dele é feito de raios e brilho, e na prancha é uma bola lisa; ele aparece como corpo, e na prancha era um ponto; a chuva se vê mais no site.
    - **Fora do tom, para a E2:** o clarão de 0,80 no site mostra a mão 3 vezes maior que a imagem aprovada da F2c, desde que ele cresceu 3 vezes (06/12); a E1 não mudou isso.

### E2 · A blocagem

- **Por quê:** é a primeira vez que a queda existe inteira. Ritmo, câmera e atenção se julgam no todo.
- **Entregável:**
    - **A decupagem no papel:** um quadro parado por linha do mapa de atenção, sobre capturas do site já no tom da E1. Com ela, a primeira rodada de decisões (D1 a D9).
    - **O todo feio no site:** a câmera nova e o mapa do tempo guiados pelo roteiro; ele com o clipe v7 como está; os clones como poses seguradas; os três clarões; a curva da luz e os pulsos; os textos nos tempos novos; a brasa e o fim.
    - **A bancada:** o Braga acerta com o olho as curvas da câmera, do tempo e da luz.
    - A conferência em 390 × 844 e com reduzir movimento.
- **Teste:** o Braga rola de 0 a 1 e grava a tela. O assistente lê a tira de quadros, confere o mapa de atenção tela a tela e passa `fluidez.mjs` nas curvas.
- **Passa se:** sim a "a história se entende de 0 a 1?" e a "a câmera ajuda?", e não a "em alguma tela dá vontade de rolar mais rápido?".
- **Se não passa:** até 3 rodadas, mexendo só no plano apontado. Um plano que não convencer volta ao enquadramento aberto de hoje, com o tom novo. Uma câmera lenta que não se ler sai, e o tempo fica reto naquele trecho.

### E3 · Os planos

Um bloco por vez. Dentro de cada bloco, a mesma volta:

1. O quadro parado ao lado da base aprovada: "é isso?".
2. A tira de quadros ou a prévia, com as medidas (fluidez, serenidade, teste de beleza) e a imagem ao lado.
3. No site, lado a lado com a versão da blocagem.
4. O Braga rola, grava e escolhe: a nova ou a que já estava.
5. Qps e peso do bloco; o Estado atualizado.

| Bloco | Planos | O trabalho | Pergunta do portão | Saída escrita |
| --- | --- | --- | --- | --- |
| E3.1 · A passagem | P2, P3, P4 | A queda dele gravada de novo para a câmera e o tempo; o plano de perto; a órbita | "De perto, ele cai sereno e com peso?" e "lê como câmera lenta?" | Se de perto ele parecer boneco, a câmera não chega tão perto; nenhum osso novo |
| E3.2 · O clímax e o apagar | Clarão 3, P10, P11 | A pose dele ao ser agarrado; as mãos fechando; os três pulsos; a brasa | "A luz apagando pesa?" | Ficam as poses seguradas e os pulsos da blocagem |
| E3.3 · A ameaça | P5 a P9, clarões 1 e 2 | A sombra, o dono, o cerco, o quase; mão animada onde ganhar | "Eles chegam cada vez mais perto, e dá medo?" | Depois de 2 rodadas sem ganhar, a mão fica na pose segurada; a sombra antes do dono sai se parecer adesivo |
| E3.4 · O despertar | P12 e as pílulas | A brasa vira o portal; a chuva de código; as pílulas e o crédito no fim | "Da brasa às pílulas, sem emenda?" | A seção acaba no preto com a brasa |

### E4 · Acabamento

- **Entregável:** celular e tela ultralarga; reduzir movimento; níveis de qualidade; qps e peso finais; créditos; `README.md`; [[Decisões]], [[Tentativas]] e [[Aprendizado]] em dia; a tag `queda-pronta`.
- **Passa se:** os 12 requisitos marcados.
- **Se não passa:** corrigir o item que falhou. Nenhuma ideia nova entra nesta etapa.

### Se for preciso cortar

Nesta ordem: as mãos animadas (ficam as poses seguradas), a sombra antes do dono, a órbita da deriva, as linhas de texto a mais. Não se cortam: o tom, a passagem, o clímax e o fim.

### O ritual de cada sessão

- **Abre:** arquivo de regras, [[Início]], o Estado deste plano, [[Decisões]], [[Tentativas]] e a nota do tema em [[Aprendizado]].
- **Trabalha:** só a etapa do Estado, até o portão.
- **Fecha:** uma prancha ou um vídeo com a pergunta; PASSOU, FALHOU ou NÃO TESTADO; o Estado, [[Decisões]] e [[Tentativas]] atualizados; commit e tag só com o pedido do Braga.

### Quem faz o quê

| | assistente | Braga |
| --- | --- | --- |
| Imagem parada | Monta, compara e mede | Diz "é isso?" |
| Movimento | Grava, lê tiras e curvas, mede | Julga rolando: peso, câmera lenta e impacto são do olho dele |
| Tempo | Grava e confere as curvas | Desenha as curvas na bancada |
| Qps | Roda o medidor | Deixa a máquina parada, com uma aba |
| Git, instalações, downloads | Propõe | Dá o sim |
| Texto do site | Marca os lugares | Escreve as palavras |

## O site por dentro

| Peça | Hoje | Depois |
| --- | --- | --- |
| O roteiro | As curvas dele em `scenes/queda-coreografia.js`; câmera e giro em `cidade.js`; luz, clarão e raios em `queda.js`; contas copiadas entre arquivos | Um arquivo só, em funções puras, com todos os canais por progresso: câmera, tempo, luz, escuro, ele, eles, clarões e texto. O Blender e `fluidez.mjs` leem o mesmo roteiro |
| A cena | `scenes/queda.js`, 34 KB | Módulos pequenos numa pasta da queda (câmera, tom, ele, eles, clarão, fim), cada um nascendo na etapa que o pede; `queda.js` só orquestra |
| A cidade | Constantes próprias de câmera e de noite | Recebe a câmera, o tempo e o escuro do roteiro |
| O pós | Lente, brilho, raios, cor, dois tons, TV | Igual, mais a curva do tom |
| Os textos | Ligados a seção inteira | Entrada e saída por progresso |
| O `?debug` | Opções soltas de cada rodada | A blocagem, a comparação lado a lado por plano e a bancada |

Valem os padrões técnicos do arquivo de regras: relógio por `segundos` e `progresso`, `dt` limitado, quaternion, nada alocado no laço, shaders compilados antes do primeiro quadro.

## Riscos e saídas

| Risco | Sinal | Saída |
| --- | --- | --- |
| O site não chega ao escuro das pranchas sem perder a cidade | "Não" na E1 | O Braga escolhe entre o escuro e a leitura da cidade; a E1 existe para saber isso cedo |
| A câmera nova mostra o fim da cidade, pesa ou enjoa | Buraco na blocagem, qps abaixo, "a câmera atrapalha" | O plano volta ao aberto, só com a lente fechando; cidade a mais só onde a câmera olha |
| De perto, ele parece boneco | "Não" no bloco E3.1 | A câmera chega menos perto |
| A câmera lenta não se lê com a rolagem na mão do visitante | "Não" na E2 | O tempo fica reto naquele trecho |
| Mão animada sai mecânica | A pose segurada ganha a comparação | Fica a pose segurada; a cena já está pronta sem a animação |
| Luz piscando demais | O contador passa de 3 golpes por segundo | O contador único segura; os relâmpagos de fundo cedem a vez |
| A pilha de areia volta | Uma peça sendo polida fora do todo, ou uma técnica nova no meio de uma etapa | Parar e voltar ao Estado; técnica nova só como decisão do Braga em [[Decisões]] |
| O Theatre.js não funciona com o Astro 7 | Erro na instalação | Deslizadores no `?debug` |

## Decisões do Braga (primeira rodada)

Podem vir junto com a aprovação do plano ou na decupagem da E2. A recomendação do assistente vem primeiro.

- **D1 · Ele no clímax.** Respondido em parte em 2026-12-13: o Braga não apontou uma falha específica; a v7 já é bastante satisfatória e pode melhorar em detalhe, câmera, câmera lenta e física. Fica aberto: ele termina em pé, com o giro de 270° como hoje, ou de costas até o fim. A blocagem mostra as duas versões lado a lado, e o Braga escolhe.
- **D2 · O fim.** O portal e as pílulas voltam (recomendado), ou a seção acaba no preto.
- **D3 · Os textos.** "A queda" sai em 0,30 e "E esta esperança está morta" entra em 0,90 (recomendado). Quer linhas curtas a mais ao longo da queda, com as suas palavras?
- **D4 · A sombra antes do dono** de 0,42 a 0,52: entra (recomendado, se passar no tom) ou não.
- **D5 · O clarão 2:** a massa do sino (recomendado) ou a corrente pelos tornozelos.
- **D6 · O `?ensaio` e o `enxame.glb`** (11,7 MB): saem do site e ficam na tag e em `material/` (recomendado), ou ficam.
- **D7 · O orçamento de qps:** no máximo 10% abaixo da linha de base nova da E0 (proposta). Com os números de 2026-12-13, o piso seria 170 · 149 · 146 · 149 em WebGPU e 140 · 123 · 121 · 123 em `?webgl` ([[Linha de base da sessão 4]]).
- **D8 · O Theatre.js** para a bancada, só no desenvolvimento: instala (recomendado) ou ficam os deslizadores.
- **D9 · Fiel ou sino:** sino (recomendado; passa no teste de beleza, e o fiel cai na estrela em 0,85).

## Regras para o assistente

Na E0, este texto substitui o de `regras/queda.md`:

```markdown
# Queda (sessão 4): regras fixas
- Ler docs/Início.md e seguir docs/queda/Plano da sessão 4.md: só a etapa do quadro de Estado, até o portão dela.
- O Plano da queda, A última luz e a Coreografia de 0 a 1 estão arquivados: valem como história e lição, não como ordem.
- O todo antes da parte: nenhuma peça é polida antes de existir na blocagem, de 0 a 1.
- Beleza antes de código: imagem parada aprovada, ao lado da base, antes de animar ou programar a peça.
- Troca só com comparação: uma peça nova só entra se ganhar, lado a lado, da que já está.
- Tudo é função do progresso, num roteiro só. Os clarões são a única exceção.
- Uma fonte de luz, a dele. Os clones nunca recebem luz de frente e chegam de um lado só.
- Clarões: no máximo 3 golpes por segundo; nenhum com reduzir movimento. A rolagem nunca é presa nem desviada.
- O tempo é do olho do Braga: o assistente grava e confere curvas, não as redesenha em loop.
- Imagem antes de número; todo número que passa vem com a imagem ao lado.
- No máximo 3 rodadas por etapa; na terceira, a saída escrita no plano. Técnica nova só por decisão do Braga.
- Sem som, sem ferramenta paga, sem dependência nova no site publicado. Nada se baixa nem se instala sem o sim do Braga.
- Antes de propor uma técnica, ler docs/Tentativas.md e docs/aprendizado/Erros que não se repetem.md.
```

## Como abrir cada sessão

```text
Leia o arquivo de regras, docs/Início.md e docs/queda/Plano da sessão 4.md.
Execute só a etapa do quadro de Estado. No fim, mostre o teste e a pergunta
do portão dessa etapa, atualize o Estado e pare.
```
