---
tags:
  - queda
  - plano
aliases:
  - Plano B7
criado: 2026-12-01
---

# Plano da queda

> [!warning] Arquivado em 2026-12-13
> Vale o [[Plano da sessão 4]]. Este plano parou em 2026-12-05, na F3, e fica como história e lição, não como ordem. O estado abaixo é o daquele dia.

> [!info] Estado
> Etapa atual: **F3 · Um clarão no site**, em andamento. Em 2026-12-05, a F3 ganhou a bancada de tempo, o teste do Theatre.js: o Braga acerta o tempo do clarão com o olho, numa linha do tempo que só existe no computador dele ([[Decisões]]). As etapas F3 a F6 foram reescritas em volta dos três clarões em 2026-12-05 e aprovadas pelo Braga, antes de qualquer código ([[Decisões]]). A **F2c** passou em 2026-12-05 (tag `queda-f2c`): o Braga respondeu "sim, é isso" ao quadro do clarão de 0,80 (`testes/queda/clarao-080.png`). A F2b, protótipo da massa, rodou e ficou suspensa: o movimento melhorou, mas o desenho não agradou ao Braga. A F2 não passou: o nado em atlas ficou robótico, e os clones leram como cardume ([[Tentativas]]). A F1 passou em 2026-12-03 (tag `queda-f1`), na rodada 5: sim nas 9 perguntas de `testes/queda/animatic.html`; a torre e os dois cortes ficam. As rodadas 1 a 3 voltaram com correções de pose do Braga ([[Tentativas]]); as rodadas 4 e 5, fora do limite de 3, foram a pedido dele ([[Decisões]]). A F0b passou em 2026-12-02 (tag `queda-f0b`): altura de 1100vh e giro da câmera de 90°, escolhidos pelo Braga; pílulas e portal fora; [[Linha de base]] refeita, com 9 capturas e 8 qps. Os qps ficaram abaixo do piso da F0 em 0,80 e 0,95, porque o avanço e o portal saíram, e o Braga aceitou a tabela nova como régua das etapas F2 a F5. A F0 passou em 2026-12-02 (tag `queda-f0`). Esta nota é a versão viva; o documento externo "Plano de ação: a queda (B7)" foi a origem.

## Objetivo e definição de pronto

Objetivo: contar a queda só nos clarões, sem perder desempenho. Entre os relâmpagos, só a cidade, a chuva e a luz verde do [[Escolhido]], que cai sozinho, em quadros renderizados no Blender. Em cada um dos três clarões marcados, uma imagem parada com silhuetas pretas grandes dos [[Clone|clones]], cada vez mais perto dele ([[Decisões]], 2026-12-04 e 2026-12-05). Nenhuma cápsula sobra em `queda.js`. A cidade e a chuva continuam como estão. A câmera cai sem avançar e gira de lado, devagar, no ritmo da torção da rua, até 90° ao fim da seção (F0b). As pílulas e o portal estão fora do site por enquanto: a queda é a última seção e vai até o fim dela.

Os tempos vêm do ensaio (`ensaio-queda.js`), que seguiu as referências aprovadas na etapa 0: a entrada dele, os três pontos dos relâmpagos marcados e a luta da luz. O [[Escolhido]] não gira nem se debate; cai de costas, desfalecido e sereno, e só o vento ergue de leve os membros.

| Progresso | Batida | O que se vê |
| --- | --- | --- |
| 0,00–0,10 | Só a cidade | A câmera cai pela cidade, sob chuva. Depois, inclina de lado com a torção da rua, até 90° no fim; ele e a chuva inclinam junto na tela, até 64°. |
| 0,10–0,42 | Ele entra | Entra pela borda caindo de costas, desfalecido, e freia; a luz verde estoura em 0,42. Sozinho. |
| 0,30 | Clarão 1: longe | Eles aparecem pela primeira vez: silhuetas pretas grandes vindo de cima, longe dele, contra um clarão claramente branco, puxado para o verde da cidade. Ele é o único ponto de cor. |
| 0,42–0,71 | O escuro | Só a cidade, a chuva e a luz dele. |
| 0,71 | Clarão 2: perto | O quase: uma garra aberta a um vão dele. |
| 0,80 | Clarão 3: sobre ele | A imagem aprovada na F2c: a garra fechando nele. |
| 0,86–0,90 | A luz luta | No escuro, a luz dele pisca três vezes, cada vez mais fraca e mais curta, e apaga em 0,90. |
| 0,90–1,00 | O fim | Só a cidade e a chuva, mais fraca, sem relâmpagos. O portal está fora por enquanto; quando voltar, a câmera avança e gira até ele, que cobre a tela. |

Depois de cada clarão, volta o escuro. Fora dos três pontos, os relâmpagos de fundo continuam fracos, como hoje, e não mostram figura.

A seção está pronta quando os sete itens estão marcados:

- [ ] `queda.js` não desenha cápsula nem clone: ele aparece em quadros, e as silhuetas, só nos três clarões.
- [ ] No pico, a captura de cada clarão mostra o mesmo que a imagem aprovada (0,30, 0,71 e 0,80).
- [ ] Os qps na queda ficam no máximo 5% abaixo da [[Linha de base]], refeita na F0b, em WebGPU e em `?webgl`, também com o clarão no pico.
- [ ] As imagens da queda (as máscaras dos clarões e o atlas dele) somam no máximo 4 MB, e nenhuma passa de 4096 px de lado.
- [ ] Rolar para frente e para trás pelos três pontos dispara o mesmo clarão, nenhuma silhueta fica presa na tela, e nunca há mais de 3 golpes por segundo.
- [ ] Com "reduzir movimento", não há clarão: cada quadro entra e sai em fusão lenta perto do seu ponto, ele fica parado, e a luz apaga sem piscar.
- [ ] O site abre e roda a seção inteira no celular, e os três quadros se leem com a tela em pé.

Ficam fora do escopo o pano com molas, a exportação GLB definitiva e as texturas assadas. Saíram com a nova direção a torre, o nado, os arremessados, os dois cortes e a massa em clipe ([[Tentativas]]).

## O que já foi tentado

O fato que decide: na tela, o escolhido tem cerca de 80 px de altura. Nesse tamanho não aparecem dedos, pano nem ossos; aparecem silhueta, gesto e luz. A lista completa do que não volta está em [[Tentativas]].

## A solução escolhida

Ele vira quadros renderizados no Blender, tocados em atlas. Os clones só aparecem nos três clarões, como silhuetas paradas: a máscara de uma imagem que o Braga aprovou antes de qualquer código. O clarão em dois tons é feito pelo site, no pós-processamento. A cidade, a chuva, os relâmpagos de fundo e a câmera continuam em Three.js.

```mermaid
flowchart TB
  subgraph B["Blender, fora do site: roda de novo só quando uma imagem muda"]
    B1["O clone posado<br/>queda_clarao.py<br/>só a forma, no canal A"] --> B2["queda_clarao_montar.py<br/>a imagem para aprovar<br/>e a máscara para o site"]
    B3["O escolhido posado<br/>queda_quadros.py<br/>o flutuando"] --> B4["queda_atlas.py<br/>grade e JSON, até 4096 px"]
  end
  B2 --> P["public/queda/<br/>claroes.webp · escolhido.webp · quadros.json"]
  B4 --> P
  P -->|"carga.js, que já lê imagem e JSON"| N
  subgraph S["Site, no worker de render"]
    I["Continua igual<br/>cidade, chuva, relâmpagos de fundo<br/>câmera e altura fixadas na F0b, portal fora"]
    N["Novo em queda.js<br/>ele em quadros, sozinho<br/>três clarões marcados: 0,30 · 0,71 · 0,80<br/>a máscara do quadro, presa a ele"]
    C["Novo em cadeia.js<br/>o clarão em dois tons, antes do filtro de TV"]
    N -->|"a força do clarão"| C
  end
```

Quatro fatos do código sustentam a escolha:

- **A câmera nunca dá a volta nas figuras.** O grupo `frente` copia a posição e a rotação da câmera e só gira no eixo da tela. Uma imagem feita desse ângulo fica no lugar em qualquer ponto da seção.
- **O site já toca atlas.** O retrato do hero é um atlas de 213 quadros (`quadros.webp`, 1,47 MB) tocado num shader que mistura dois quadros vizinhos.
- **O filtro de TV vem depois da cor.** Em `cadeia.js`, a ordem dos passos é lente, brilho, cor e TV. Um passo de dois tons antes da TV recebe dela o tremor de cada linha, o grão e o nível de preto. Na imagem aprovada, essa textura de fita foi feita à mão; a F3 confere se o filtro a entrega.
- **Nada novo para carregar.** `carga.js` já lê imagem e JSON; no site publicado não entra nenhuma dependência. A bancada de tempo da F3 usa o Theatre.js só no `npm run dev`, no computador do Braga.

Como um clarão acontece:

1. **O disparo.** Quando a rolagem cruza o ponto, descendo ou subindo, o clarão dispara e toca pelo relógio. Parado em cima do ponto, nada pisca de novo; para repetir, é preciso sair e cruzar outra vez. Um salto que cruza mais de um ponto dispara só o último.
2. **Os golpes.** Dois, em menos de 0,6 s, como o relâmpago de hoje em `queda.js` (0,09 s e 0,14 s). Os quatro golpes do ensaio passam do limite de 3 por segundo ([[Decisões]], 2026-12-03). Um contador único vale para tudo o que pisca (os clarões marcados, os relâmpagos de fundo e a luta da luz): nunca mais de 3 golpes em 1 s. Se dois clarões marcados caem no mesmo segundo, o segundo espera; nunca some. Desde a bancada de tempo (F3), a forma e o tempo dos golpes de um clarão marcado são as curvas que o Braga desenha; o limite fica no código, fora delas.
3. **Os dois tons.** No pico, o escuro vira a sombra da paleta (`#030604`) e o claro vira o pico (`#e8fff0`, o branco puxado para o verde). Só a luz dele fica de fora: é a única cor.
4. **As silhuetas.** Um plano dentro de `frente`, preso a ele, com a máscara do quadro aprovado; visível só durante o clarão.
5. **Ele no clarão.** Aparece na pose da imagem aprovada. A troca de pose acontece no pico, que esconde a emenda.

Como cada imagem de clarão é feita, sempre do mesmo jeito (o da F2c):

1. O fundo é a captura real do site naquele ponto, no pico do clarão, sem figuras.
2. As silhuetas são renders de `clone-agente-rig.blend`, só a forma (canal A), posadas pelas poses da F1 e pelas [[Referências]] de mãos (`tools/queda_clarao.py`).
3. `tools/queda_clarao_montar.py` põe as silhuetas sobre o fundo, com ele como a única cor, e grava a imagem para aprovar. A partir da F3, grava também a máscara que o site usa.
4. A imagem passa pela pergunta "é isso?", ao lado do hero e do corredor, antes de qualquer código.

| Arquivo | O que guarda | Ritmo | Tamanho |
| --- | --- | --- | --- |
| `escolhido.webp` | `flutuando`, de `desfalecido-a` a `desfalecido-b`, em 60 quadros; mais a pose dele em cada clarão | 15 qps, vaivém | células de 192 px; cabe em 4032 × 576 px |
| `claroes.webp` | as máscaras das silhuetas de 0,30, 0,71 e 0,80 | paradas | definido na F3, até 4096 px de lado |
| `quadros.json` | onde fica cada quadro e cada máscara | | |

## Limitações explícitas

Esta solução troca movimento por imagem. Estes são os limites, aceitos antes de começar:

1. **O clarão dura uma fração de segundo.** Quem rolar muito rápido ou piscar pode perder um quadro. Rolar de volta repete.
2. **Silhuetas paradas, de um ângulo só.** Não se movem nem reagem ao mouse. Mudar uma silhueta custa um render e uma nova aprovação.
3. **Compostas para tela deitada.** Os quadros nascem em 16:9. Em tela em pé, valem se a F4 mostrar que se leem; senão, entra um segundo arranjo.
4. **Clarão de tela cheia.** Mesmo dentro do limite de 3 golpes por segundo, é um clarão forte. Com reduzir movimento, ele não acontece.
5. **Vaivém.** Ele é o único corpo em movimento e toca para frente e para trás, como o retrato. Sozinho na tela, quem olhar por mais de 4 s seguidos pode notar a volta.
6. **Ângulo fixo.** Ele só existe do ângulo renderizado. Uma câmera que dê a volta nele exige renderizar de novo; a câmera atual não faz isso.
7. **O clarão segue o relógio.** Disparado pela rolagem, toca no tempo dele: rolando muito rápido, a cidade atrás já andou quando o segundo golpe cai.
8. **Só na máquina do Braga.** O render usa o Blender 5.3 em `D:/blender/blender.exe` e o Python de `.venv-retrato`, como as ferramentas que já existem.
9. **O julgamento é do Braga.** O plano define as perguntas e as saídas, mas só ele decide se a cena emociona. Por isso cada imagem passa parada, antes de qualquer código.

## Etapas com portões

São dez etapas (F0, F0b, F1, F2, F2b, F2c e F3 a F6), e uma só começa quando a anterior passou no portão. A F2b entrou porque a F2 não passou, e a F2c, porque nenhum teste agradou no desenho. As etapas F3 a F6 foram reescritas em 2026-12-05, em volta dos três clarões, depois que a F2c passou ([[Decisões]]). Cada etapa que passa termina num commit com a tag dela (`queda-f0`, `queda-f0b`, `queda-f1`, `queda-f2c` e assim por diante). Regra de todas: no máximo 3 rodadas de correção; na terceira, vale a saída escrita, nunca uma técnica nova. Desde a F2c, beleza é portão: nenhuma imagem vai para o código sem passar parada pela pergunta "é isso?", ao lado do hero e do corredor.

```mermaid
flowchart TB
  F0["F0 · Preparar e medir"] --> G0{"linha de base com 8 qps e 9 capturas"}
  G0 --> F0b["F0b · Ritmo e câmera da queda"] --> G0b{"altura escolhida, giro da câmera aprovado, nova linha de base"}
  G0b --> F1["F1 · Animatic com imagens paradas"] --> G1{"sim nas 9 perguntas"}
  G1 --> F2["F2 · Um ciclo no site"] --> G2{"qps ≥ base − 5%, sem halo, WebGL igual"}
  G2 -->|"não passou: robótico"| F2b["F2b · Protótipo da massa"] --> G2b{"mesa de fluidez, 4 sins, qps"}
  G2b -->|"desenho não agradou"| F2c["F2c · O quadro do clarão"] --> G2c{"uma imagem: é isso?"}
  G2c -->|"sim: plano reescrito"| F3["F3 · Um clarão no site"] --> G3{"o pico é a imagem aprovada, lê rolando, qps"}
  G3 -->|"não, depois das saídas"| V["Volta: tag queda-antes-quadros ou cena sem figuras"]
  G3 --> F4["F4 · Os quadros de 0,30 e 0,71"] --> G4{"é isso? nas duas, a sequência e a tela em pé"}
  G4 --> F5["F5 · A queda inteira"] --> G5{"os três picos, a história rolando, a mesa, os orçamentos"}
  G5 --> F6["F6 · Acabamento e entrega"] --> G6{"os 7 itens de pronto"}
  G6 --> OK["Pronto · tag queda-pronta"]
```

### F0 · Preparar e medir

- **Entregável:** a tag `queda-antes-quadros`; `regras/queda.md` (seção "Regras para o assistente"); `docs/portfolio/queda/Linha de base.md` com os qps e 9 capturas. [[Tentativas]] já existe.
- **Quem faz:** o assistente cria os arquivos; o Braga lê os qps no painel `?debug`.
- **Teste:** capturar a queda de hoje em 0,05 · 0,25 · 0,30 · 0,50 · 0,65 · 0,72 · 0,82 · 0,88 · 0,95 (comando em "Orçamentos e testes"). Anotar os qps em 0,20 · 0,50 · 0,80 · 0,95, em WebGPU e em `?webgl`.
- **Passa se:** a nota tem os 8 números de qps e as 9 capturas.
- **Se não passa:** completar o que faltou. Esta etapa não tem outra saída.

### F0b · Ritmo e câmera da queda

- **Por quê:** a queda de hoje é rápida demais e, a partir da metade, a câmera avança e gira. Isso acelera as batidas e tira o espaço delas. A queda fica mais longa e cai em reta vertical, sem ficar lenta demais: a velocidade ajuda a esconder pequenas faltas de fluidez ([[Decisões]], 2026-12-02).
- **Entregável:**
    - Primeiro, `regras/queda.md` recebe o texto atual da seção "Regras para o assistente" deste plano. A regra antiga dizia que a câmera e o portal não mudam.
    - A seção das pílulas sai da lista de `src/data/secoes.js`, por enquanto. `pilulas.js` e os arquivos dela ficam guardados; a queda vira a última seção.
    - Em `src/render/cidade/cidade.js`, o avanço, o giro do fim e o portal ficam desligados por enquanto (`COM_FIM`); quando voltarem, ocupam o trecho de 0,90 a 1,00. A câmera cai sem avançar e inclina de lado, devagar, do começo ao fim, no ritmo da torção da rua e para o mesmo lado em que ela torce na tela (`GIRO`). A torção da rua ao longe, as paredes e a chuva não mudam.
    - A altura da seção da queda em `secoes.js` passou de `910vh` para `1100vh`, escolhida no teste. Só a rolagem fica mais longa; as batidas do roteiro continuam nos mesmos progressos.
    - A [[Linha de base]] refeita com a câmera nova: 9 capturas e 8 qps. As capturas antigas vão para `linha-de-base/antes-f0b/`.
- **Quem faz:** o assistente muda e captura; o Braga rola e escolhe.
- **Teste:** três alturas, rolando a seção inteira com `?debug`: 1100vh (a queda a 75% da velocidade de antes da F0b), 1300vh (63%) e 1500vh (54%). Uma quarta, 1000vh (83%), entrou no teste: a conta antiga não descontava a transição das pílulas (o progresso da queda levava 750vh de rolagem, e não 910). Os botões ficaram no painel `?debug` durante o teste e já saíram. Capturas em 0,65 e 0,82 em cada uma.
    - Segunda parte do teste, depois da altura: rolar a seção com o deslizador "giro da queda" do painel `?debug`, de 0° (câmera reta) a 90° ao fim da seção. Escolhido: 90°, no sentido anti-horário; as figuras e a chuva inclinam junto, até 65°. O deslizador já saiu do painel.
- **Passa se:** o Braga escolhe a altura (feito: 1100vh) e a medida do giro (feito: 90°); nas capturas de 0,65 e 0,82 não há portal nem avanço; o site vai até o fim sem erro no console; os qps continuam acima do piso da F0.
    - Resultado em 2026-12-02: passou em tudo, menos nos qps de 0,80 e 0,95. O Braga aceitou a tabela nova como régua ([[Decisões]]), e a etapa fechou.
- **Se não passa:** outra medida do giro, até 3 rodadas; depois, fica a melhor. Se nenhuma servir, a câmera volta a cair reta (0°).

### F1 · Animatic com imagens paradas

- **Entregável:** 9 imagens 1920 × 1080, uma por progresso, sobre as capturas refeitas na F0b, posadas a partir das [[Referências]]. As poses novas (`desfalecido-a`, `desfalecido-b`, `escala` e `arremessado-b`) nascem aqui, e a pose `quase` é refeita com o escolhido desfalecido. São as poses-chave renderizadas com o material de identificação e pintadas por script sobre essas capturas. Cada pose é girada na tela pelo ângulo das figuras naquele progresso (36° em 0,65, 56° em 0,82, 64° em 0,95; tabela em [[Linha de base#Limites destas capturas]]). Os cortes giram pelo mesmo ângulo, porque são do mesmo ponto de vista e a mão tem de vir do mesmo lado da tela que no plano aberto. Mais `testes/queda/animatic.html`, que troca as imagens conforme a rolagem e abre direto no navegador.
- **Quem faz:** o assistente renderiza e monta; o Braga rola e responde.
- **Teste:** uma pergunta de sim ou não por imagem. Por exemplo: "Em 0,30, dá para ver que é um enxame de pessoas?", "Em 0,72, a mão quase alcança?", "Em 0,82, dá para ver que ele foi pego?". Duas perguntas são fixas: "Em 0,65, a torre se lê contra os prédios escuros?" e "Em 0,82, dá para ver de que lado a mão vem?". A partir de 0,60 o facho de luz da rua já não fica atrás do enxame, e os clones escuros podem sumir no fundo escuro.
- **Passa se:** sim nas 9.
    - Resultado em 2026-12-03: sim nas 9, na rodada 5 (a 4 e a 5 foram exceção ao limite de 3, a pedido do Braga). Nenhuma batida foi reprovada: a torre não vira a nuvem e os dois cortes ficam. A etapa fechou.
- **Se não passa:** refazer só as imagens com não (pose, enquadramento, tamanho ou a força da luz de trás, no canal B), até 3 rodadas. Se for pose de clone, a referência da segunda rodada é um vídeo do Braga: os de 2026-12-02 (em [[Referências]]) ou um novo, gravado de lado, para o braço atravessar o quadro. Depois da terceira: um corte reprovado sai e a batida fica no plano aberto; uma pirâmide reprovada vira a nuvem de `queda.js` (o código já existe); qualquer outra batida fica com a melhor das 3 versões.

### F2 · Um ciclo no site

- **Entregável:** primeiro, `regras/queda.md` recebe o texto atual da seção "Regras para o assistente" deste plano (mudou em 2026-12-03, com os efeitos). Depois, `tools/queda_quadros.py` (render no Blender) e `tools/queda_atlas.py` (atlas e JSON, no modelo do `gerar_retrato.py`); `public/queda/clones.webp` só com o nado; em `queda.js`, as 120 cápsulas dos clones viram 120 planos instanciados com esse atlas. O escolhido continua cápsula nesta etapa.
    - O relógio dos ciclos em três modos, trocados no painel `?debug` (ideia do Braga, 2026-12-02: ligar a animação à rolagem):
        - **A · relógio:** 15 qps fixos, como está na tabela das sequências.
        - **B · rolagem:** o quadro vem da posição da rolagem. Rolagem parada, corpo parado; rolando para cima, o ciclo toca ao contrário.
        - **C · vento:** um relógio de 15 qps que nunca para e acelera com a velocidade da rolagem (para cima ou para baixo, sem nunca tocar ao contrário), até o teto de 2× quando se rola uma altura de tela por segundo. A aceleração é suavizada com `amortecer` (0,3 s). Quanto mais rápido ele cai, mais forte o vento.
    - A velocidade já existe: `estado.scroll.velocidade`, que vem do Lenis e chega ao worker a cada quadro. Nada novo para instalar.
    - Em qualquer modo, com `parado: true` ou com reduzir movimento, o ciclo fica num quadro fixo, para as capturas continuarem comparáveis.
    - O borrão de movimento no próprio render do Blender (ideia do Braga, 2026-12-03: detalhes mínimos que escondem o salto entre quadros). Depois que o nado passa sem ele, sai uma segunda versão com borrão leve, e as duas são trocadas no `?debug`. No site não custa nada: o borrão já vem desenhado no quadro.
- **Teste:** capturas em 0,30 e 0,50; qps nos 4 pontos; as mesmas capturas com `?webgl`; recorte das bordas ampliado 4×. O Braga rola o trecho de 0,25 a 0,55 nos três modos: devagar, rápido, parando e subindo. Depois, no modo escolhido, o nado com e sem borrão.
- **Passa se:** qps no máximo 5% abaixo da base; nenhuma borda clara ou escura em volta das silhuetas; WebGL igual ao WebGPU; o Braga responde sim a "em 0,30, os clones parecem pessoas?"; o Braga escolhe um modo, que passa a valer para todos os ciclos e entra na tabela das sequências e nas [[Fichas das sequências]]. As cortinas (`quase`, `alcance`) e a torre continuam presas ao progresso, como já estão. O Braga escolhe com ou sem borrão, e a escolha vale para todas as sequências.
- **Se não passa:** halo → o atlas estende a cor por baixo da transparência e é remontado. Qps abaixo → os planos usam corte por alfa (0,5) em vez de mistura. WebGL diferente → a textura recebe a mesma configuração do retrato (`NoColorSpace`, sem mipmap, `LinearFilter`). Resposta não → a pose do nado volta à F1, com as mesmas 3 rodadas. O C agrada mas fica agitado → o teto cai para 1,5×, uma vez. Nenhum modo agrada → fica o A. O borrão suja a silhueta → fica sem.
- **Resultado em 2026-12-04:** não passou. Nos três modos, o nado ficou robótico, e os clones, pequenos e separados, leram como cardume. Não houve escolha de modo nem de borrão, porque o problema é o meio. A saída é a F2b; o enxame em atlas fica guardado como saída dela.

### F2b · Protótipo da massa

- **Por quê:** na F2, o nado em atlas ficou robótico nos três modos, porque a mistura de imagens a 15 qps não interpola pose. E os 120 clones, pequenos e separados, leram como um cardume, cada um caindo sozinho ([[Tentativas]], 2026-12-04). Ideia do Braga: uma massa só, uma "bola líquida" em que se entendem vários corpos e de onde só três ou quatro mãos saem para alcançar ([[Decisões]], 2026-12-04).
- **Entregável:**
    - Primeiro, `regras/queda.md` recebe o texto atual da seção "Regras para o assistente" deste plano (mudou em 2026-12-04).
    - No Blender: de 15 a 20 cópias de `clone-agente-rig.blend` entrelaçadas numa massa. Por dentro, corpos passando por cima de corpos, sem parar: as três regras das formigas vistas de dentro. Por fora, três ou quatro braços que se esticam pela [[receita-da-fluidez|Receita da fluidez]] (devagar, rápido, devagar, com atraso entre as partes e pausa entre as ações). Os braços contam os três quase (0,65, 0,71 e 0,77) e o alcance (0,80), que fecha.
    - Dois clipes: o da história, tocado pela rolagem (`AnimationMixer.setTime`, como o resto do site), e o laço de dentro, tocado pelo relógio. Exportados pelo caminho de clipes que o site já tem (`tools/gerar_enxame.mjs` como modelo) para `public/queda/massa.glb`.
    - Em `queda.js`, a massa no lugar dos 120 planos. O escolhido e os dois cortes ficam como a F1 aprovou.
    - O material da massa casa com os cortes: a cor de sombra da paleta e um fio de luz de trás; no relâmpago, silhueta ([[Decisões]], 2026-12-03).
    - A mesa de fluidez: `tools/queda_fluidez.py`, que lê as curvas dos dois clipes e gera o gráfico e o relatório ([[receita-da-fluidez#A mesa de fluidez (o portão)|os quatro itens]]).
- **Quem faz:** o assistente monta e passa na mesa; o Braga rola e responde.
- **Teste:** o relatório da mesa; capturas em 0,30, 0,65, 0,72 e 0,82; qps nos 4 pontos. O Braga rola de 0,12 a 0,90 e responde a quatro perguntas: "lê como uma massa de corpos?", "as mãos contam o quase e o alcance?", "o movimento é contínuo, sem tranco?" e "a massa casa com os cortes?".
- **Passa se:** a mesa sem reprovação; sim nas 4 perguntas; qps no máximo 5% abaixo da base; limites de "Orçamentos e testes" cumpridos (o `massa.glb` entra na conta do download).
- **Se não passa:** a mesa reprova → corrigir só as curvas apontadas, até 3 rodadas. Qps, peso ou memória acima → reduzir para 12 corpos, uma vez. Resposta não depois de 3 rodadas → fica o enxame em atlas da F2, e a F3 segue com ele.
- **Resultado em 2026-12-04:** suspensa. O movimento melhorou de forma notável, mas o desenho não agradou: a massa não tem forma, presença nem impacto ao lado do resto do site. A saída é a F2c.

### F2c · O quadro do clarão

- **Por quê:** a F2 e a F2b melhoraram a leitura e o movimento, mas nenhum teste agradou no desenho: sem forma, sem presença, sem impacto ao lado do resto do site. Os portões mediam leitura e fluidez; beleza nunca foi portão ([[Tentativas]], 2026-12-04). Nova direção, escolhida pelo Braga: a história só nos clarões ([[Decisões]], 2026-12-04).
- **A ideia:** entre os relâmpagos, só a cidade escura, a chuva e a luz verde do escolhido caindo sozinho, sem nenhuma figura. Em cada clarão, por um instante, a tela fica em preto e branco e mostra silhuetas pretas grandes de mãos e corpos, cada vez mais perto: longe em 0,30, perto em 0,71, sobre ele em 0,80. Depois, escuro. Cada clarão é uma imagem parada, então não há movimento de corpo para ficar robótico.
- **Entregável:** uma imagem só, `testes/queda/clarao-080.png`, 1920 × 1080, do clarão de 0,80, o de maior drama. Nenhuma linha de código no site.
    - O fundo é a captura real do site em 0,80 (`__medicao`), com a lente, o granulado e a cidade, no pico do clarão em silhueta: sombras esmagadas e claros estourados em branco puxado para o verde ([[Decisões]], 2026-12-03).
    - As silhuetas são renders de `clone-agente-rig.blend` no Blender, só a forma em preto (canal A), posadas pelas [[Referências]] de mãos (`gemini-tornozelo-*`, `mao-garra-aberta`, `mao-gancho`). São de três a cinco mãos e braços, com os corpos atrás perdidos no escuro, entrando por um lado da tela e convergindo nele.
    - Escala: as silhuetas ocupam entre 40% e 60% do quadro. Nada pequeno: a presença vem do tamanho.
    - Um só ponto focal, a mão mais próxima fechando nele, com o verde dele como a única cor da imagem. O resto do quadro é vazio, preto ou branco.
    - Dedos separados por vãos de luz, para a mão se ler como mão, e a diagonal seguindo o giro da câmera em 0,80 (56°).
    - Junto, `testes/queda/clarao-080-comparar.png`: a imagem ao lado das melhores capturas do hero e do corredor, no mesmo tamanho.
- **Quem faz:** o assistente monta; o Braga olha.
- **Teste:** uma pergunta, com a imagem ao lado do resto do site: "é isso?".
- **Passa se:** sim. Então o plano das etapas F3 a F5 é reescrito em volta dos três clarões, antes de qualquer código.
- **Se não passa:** não há segunda rodada. A queda volta ao estado da tag `queda-antes-quadros` ou à cena sem figuras, como o Braga escolher, e o plano fecha.
- **Resultado em 2026-12-05:** passou. O Braga respondeu "sim, é isso" a `testes/queda/clarao-080.png`, ao lado do hero e do corredor (`testes/queda/clarao-080-comparar.png`): três garras, a principal na diagonal da queda e fechando nele, e os corpos numa massa preta de contorno duro, sobre o branco puxado para o verde; as silhuetas cobrem 42% do quadro. O clarão em silhueta e a textura de fita foram feitos na imagem, não pelo site, e as posições são colagem 2D; o como está no cabeçalho de `tools/queda_clarao.py` e de `tools/queda_clarao_montar.py`. A seguir, as etapas F3 a F5 são reescritas.

### F3 · Um clarão no site

- **Por quê:** a imagem de 0,80 passou parada. O que ninguém viu ainda é se um clarão de fração de segundo, com a rolagem andando, entrega essa imagem. É o risco da direção inteira, então vem antes das outras duas imagens ([[Decisões]], 2026-12-05).
- **Entregável:**
    - Primeiro, `regras/queda.md` recebe o texto atual da seção "Regras para o assistente" deste plano (mudou em 2026-12-05).
    - Um commit guarda a F2 e a F2b como estão, com a tag `queda-f2b-suspensa`, inclusive a linha de crédito do modelo dos clones, que fica. Depois, a massa, o enxame em atlas e as cápsulas saem do site (`queda.js`, `recursos.js`, `public/queda` e as opções deles no painel `?debug`). Ficam `tools/queda_quadros.py`, `tools/queda_atlas.py` e `tools/queda_fluidez.py`, que o flutuando da F5 usa; as ferramentas e os testes só da massa e do nado ficam na tag.
    - O clarão de 0,80, como em "A solução escolhida": dispara ao cruzar o ponto, descendo ou subindo, e toca pelo relógio, com dois golpes em menos de 0,6 s.
    - Os dois tons, num passo novo de `cadeia.js`, antes do filtro de TV.
    - As silhuetas: a máscara da imagem aprovada, num plano preso a ele (grupo `frente`), visível só durante o clarão. `tools/queda_clarao_montar.py` passa a gravar a máscara em `public/queda/claroes.webp`.
    - Ele deixa de ser cápsula: um plano com dois quadros da F1 em `public/queda/escolhido.webp`, `desfalecido-a` fora do clarão e `quase` nele. Ainda sem movimento, que entra na F5.
    - No painel `?debug`: prender o clarão no pico, para a captura sair igual em toda rodada, e um contador de golpes por segundo.
    - **A bancada de tempo,** o teste do Theatre.js (revisão de código e licenças em [[ferramentas]]). Só no `npm run dev`, com `?debug&tempo`: a linha do tempo do Theatre.js abre sobre o site, e o Braga desenha com o olho as duas curvas do clarão de 0,80.
        - **As curvas:** a `força` (os golpes, o tempo no pico e a saída) e as `silhuetas` (quando a máscara entra e sai). A linha do tempo dura 1 s. As curvas começam iguais ao site de hoje (`GOLPES`, `PLATO` e `SILHUETAS_INTEIRAS`, em `queda.js`).
        - **Ver o que desenha:** mover a agulha ou tocar a linha do tempo mostra aquele instante do clarão no site. Rolar a página solta a agulha, e o clarão volta a disparar ao cruzar 0,80.
        - **A pose dele** segue a curva: troca quando a força chega ao pico pela primeira vez e volta quando ela deixa o pico pela última.
        - **Os limites ficam no código, fora das curvas:** no máximo 3 golpes por segundo (cada subida da força acima de 0,5 conta um golpe; o contador e a espera entre relâmpagos passam a contar os golpes da curva), nenhuma silhueta fora do clarão, nenhum clarão com reduzir movimento e a força entre 0 e 1. Uma curva que passe de um limite não chega ao site, e o painel diz qual.
        - **Gravar:** o Braga exporta as curvas pelo próprio Theatre.js. O assistente copia o arquivo para `public/queda/tempos.json`, que `recursos.js` carrega como carrega o `quadros.json`.
        - **O site publicado não leva o Theatre.js.** Ele lê `tempos.json` com um avaliador próprio, `src/render/animacao/curvas.js`, conferido contra o `@theatre/core`: no máximo 0,001 de diferença em 200 pontos por curva. Os relâmpagos de fundo continuam com `GOLPES`.
        - **Instalação:** `@theatre/core` e `@theatre/studio` na versão exata 0.7.2, em `devDependencies`, carregados por import dinâmico só dentro de `import.meta.env.DEV`. Nenhum outro pacote.
- **Quem faz:** o assistente implementa e captura; o Braga rola e responde.
- **Teste:** a captura do pico em 0,80 ao lado da imagem aprovada, do hero e do corredor, em WebGPU e em `?webgl`. O Braga rola de 0,70 a 0,90: devagar, rápido, parando no ponto e subindo. Qps nos 4 pontos e com o clarão preso no pico. A inclinação da captura pode diferir em até 2° da imagem: ela usou os 56° de 0,82, e em 0,80 as figuras inclinam 54°.
- **Teste da bancada:** antes do Braga, o assistente confere o avaliador contra o `@theatre/core`, roda `npm run build` e busca `@theatre` e `theatrejs` em `dist/` (nenhum resultado), mede os qps com a bancada fechada e captura o pico com as curvas iniciais, que sai igual à captura de antes da bancada. Depois, o Braga acerta o clarão na bancada pelo tempo que quiser e exporta as curvas. As três perguntas valem para as curvas dele, já em `tempos.json`, e entra uma quarta: "acertar o tempo com o olho na linha do tempo foi melhor do que pedir rodadas ao assistente?".
- **Passa se:** sim a três perguntas: "a captura do pico é a imagem que você aprovou?", "rolando, deu para ver as mãos nele?" e "o clarão tem a força do resto do site?". Qps no máximo 5% abaixo da base, também com o clarão preso. WebGL igual ao WebGPU. Nunca mais de 3 golpes por segundo. Nenhuma silhueta na tela fora do clarão. A pergunta da bancada não segura a F3: com sim, a bancada fica para a F5 (os três clarões e a luta da luz); com não, ela sai.
- **Se não passa:**
    - O acabamento difere da imagem aprovada (fita, serrilhado, branco) → o passo do clarão recebe os números dela (`tools/queda_clarao_montar.py`), até 3 rodadas.
    - Não deu para ver as mãos → na bancada, o Braga alonga o segundo golpe (de 0,14 s para uns 0,3 s); se ainda não, desenha um terceiro golpe, que é o teto do limite.
    - Qps abaixo com o clarão no pico → os dois tons entram no passo de cor, em vez de serem um passo a mais.
    - WebGL diferente → a máscara recebe a configuração do retrato (`NoColorSpace`, sem mipmap, `LinearFilter`).
    - A bancada quebra algo (erro no console, qps abaixo com ela fechada, `@theatre` em `dist/`, avaliador diferente do `@theatre/core`) → corrigir, até 3 rodadas; depois, ela sai como na linha de baixo.
    - Não à pergunta da bancada → o Theatre.js sai (`npm uninstall @theatre/core @theatre/studio`), e a bancada sai do painel. O clarão fica com as últimas curvas gravadas ou volta à fórmula, como o Braga escolher; o avaliador e `tempos.json` só ficam se as curvas ficarem.
    - Nada disso resolve → não entra técnica nova: a queda fica na cena sem figuras ou volta à tag `queda-antes-quadros`, como o Braga escolher, e o plano fecha.

### F4 · Os quadros de 0,30 e 0,71

- **Por quê:** a lição da F2b ([[Tentativas]]): beleza é portão antes de código. As duas imagens que faltam passam paradas, como a de 0,80.
- **Entregável:** só imagens; nenhuma linha de código no site.
    - `testes/queda/clarao-030.png` e `testes/queda/clarao-071.png`, 1920 × 1080, feitas como a de 0,80. O fundo já sai do site em dois tons, pelo passo da F3, com o clarão preso no pico.
    - **0,30, longe.** Eles aparecem pela primeira vez, vindo de cima. Grandes e perto da câmera, cortados pela borda. Ele perto do centro, pequeno. Entre eles e ele, o maior vão de branco dos três quadros.
    - **0,71, perto.** O quase: uma garra aberta a um vão dele (`mao-garra-aberta` e `mao-quase`, em [[Referências]]). Esse vão de luz é a leitura principal.
    - A inclinação segue a conta de `cidade.js`: as figuras inclinam 1° em 0,30 e 44° em 0,71.
    - Valem as regras da F2c: silhuetas grandes, um só ponto focal, dedos separados por vãos de luz, o resto vazio, e ele como a única cor. Nenhuma silhueta se repete entre os três quadros.
    - `testes/queda/claroes-sequencia.png`: os três em ordem, ao lado do hero e do corredor. E `testes/queda/claroes-em-pe.png`: os três no recorte da tela em pé, como o celular mostra.
- **Quem faz:** o assistente monta; o Braga olha.
- **Teste:** quatro perguntas: "é isso?" para cada imagem, "em ordem, os três contam que eles chegam cada vez mais perto?" e "com a tela em pé, ainda se lê?".
- **Passa se:** sim nas quatro.
- **Se não passa:** refazer só a imagem com não, até 3 rodadas (pose, tamanho ou enquadramento). Depois da terceira, o quadro reprovado sai, e naquele ponto o clarão mostra só a cidade em dois tons e ele. Se o problema for a tela em pé, entra um segundo arranjo das mesmas silhuetas para ela, aprovado do mesmo jeito.

### F5 · A queda inteira

- **Entregável:**
    - Os três clarões no site, com as máscaras aprovadas em `claroes.webp`. Se dois caem no mesmo segundo, o segundo espera; nunca some.
    - Ele entre os clarões: a sequência `flutuando` das [[Fichas das sequências]] (de `desfalecido-a` a `desfalecido-b`, 60 quadros, em vaivém), em `escolhido.webp`. É o único movimento de corpo da seção: segue a [[receita-da-fluidez|Receita da fluidez]] e passa na mesa (`tools/queda_fluidez.py`) antes de chegar ao Braga.
    - O fim, pelos tempos do ensaio: a luz dele luta a partir de 0,86 (três voltas, cada uma mais fraca e mais curta) e apaga em 0,90. Dali em diante, sem relâmpagos e com a chuva mais fraca.
    - Se a bancada de tempo ficou na F3, ela ganha as curvas dos clarões de 0,30 e 0,71 e as da luta da luz, e os tempos desta etapa são desenhados nela pelo Braga.
    - Pergunta ao Braga no começo da etapa, ainda sem resposta: de 0,80 a 0,90, depois de pego, ele continua no `flutuando` ou passa à pose `fechado` da F1?
- **Quem faz:** o assistente implementa e passa na mesa; o Braga rola e responde.
- **Teste:** os três picos ao lado das três imagens aprovadas. O relatório da mesa. O Braga rola a seção inteira, ida e volta. Qps nos 4 pontos, peso e memória. O contador de golpes, rolando o mais rápido possível de 0,25 a 0,95.
- **Passa se:** sim a quatro perguntas: "cada pico é a imagem aprovada?", "rolando, a história se entende: longe, perto, pego, a luz apaga?", "o escuro entre os clarões segura?" e "ele cai sereno, sem parecer troca de imagens?". A mesa sem reprovação. Limites de "Orçamentos e testes" cumpridos.
- **Se não passa:**
    - Pico diferente da imagem → corrigir posição ou tamanho no código, nunca a imagem, até 3 rodadas; depois, fica a melhor.
    - A mesa reprova → corrigir só as curvas apontadas, até 3 rodadas.
    - O flutuando parece troca de imagens → fica uma pose só, parada (`desfalecido-a`).
    - O escuro pesa → um teste de alturas da seção, como o da F0b. Hoje são 4 telas de rolagem entre o primeiro e o segundo clarão. Nunca uma figura nova entre os clarões.
    - A história não se entende → até 3 rodadas só de tempo (os golpes e a luta da luz); depois, fica a melhor.

### F6 · Acabamento e entrega

- **Entregável:** reduzir movimento (nenhum clarão; cada quadro entra e sai em fusão lenta perto do seu ponto; ele parado; a luz cai sem piscar de 0,86 a 0,90); teste no celular e numa tela ultralarga; `README.md` atualizado; a linha de crédito do modelo dos clones dizendo o que o site publica de verdade; [[Tentativas]], [[Decisões]], [[Direção da cena]] e [[Fichas das sequências]] com o resultado; a tag `queda-pronta`.
- **Quem faz:** o assistente ajusta e mede; o Braga confere no celular e responde.
- **Teste:** a definição de pronto, item por item.
- **Passa se:** os 7 itens marcados.
- **Se não passa:** corrigir o item que falhou; nenhuma ideia nova entra nesta etapa. Tela em pé sem leitura → vale o arranjo em pé da F4.

## Orçamentos e testes

Todo teste usa o que o projeto já tem: o painel `?debug` e as capturas do `__medicao`. Quando um limite estoura, vale a saída escrita na etapa.

| Medida | Limite | Como medir | Etapas |
| --- | --- | --- | --- |
| Qps na queda | no máximo 5% abaixo da base, também com o clarão preso no pico | painel `?debug`, lido por `tools/medicao/qps-queda.mjs`: 30 s parado em 0,20 · 0,50 · 0,80 · 0,95 (ver [[Linha de base]]) | F3 a F6 |
| Download das imagens | até 4 MB somados | tamanho de `claroes.webp`, `escolhido.webp`, `quadros.json` e `tempos.json` em `public/queda` | F3 a F6 |
| Bancada de tempo | fora do site publicado; o avaliador igual ao `@theatre/core` | `npm run build` e uma busca por `@theatre` e `theatrejs` em `dist/` (nenhum resultado); o teste do avaliador, com no máximo 0,001 de diferença em 200 pontos por curva | F3 a F6 |
| Memória de textura | até 85 MB | largura × altura × 4 bytes de cada imagem | F3, F5 |
| Lado de uma imagem | até 4096 px | o JSON gerado pelo `queda_atlas.py` e o tamanho da máscara | todas |
| Halo nas bordas | nenhum em volta dele | recorte da captura ampliado 4× | F3, F5 |
| WebGL | igual ao WebGPU | as mesmas capturas com `?debug&webgl` | F3, F5, F6 |
| Imagem de clarão | cor só nele: na imagem montada, nenhum pixel com vermelho ou azul acima do verde; na captura do site, nenhuma cor forte longe dele | conta sobre a imagem (`tools/queda_clarao_montar.py`) e sobre a captura do pico | F3 a F5 |
| Rolar para trás | o mesmo clarão nos dois sentidos; nenhuma silhueta presa na tela | 0,25 → 0,95 → 0,25, cinco vezes | F3, F5 |
| Clarões | no máximo 3 golpes por segundo, somando os clarões marcados, os relâmpagos de fundo e as piscadas da luz; nenhum com reduzir movimento | o contador do painel `?debug`, rolando o mais rápido possível de 0,25 a 0,95 | F3 a F6 |
| Fluidez | a mesa sem reprovação: nenhuma parte começa ou para junto com outra, pico entre 35% e 65% de cada trecho, pausa entre ações, laço sem salto | `tools/queda_fluidez.py`, com gráfico ([[receita-da-fluidez]]) | F5 |
| Janelas | os quadros se leem, e nenhuma borda de máscara aparece | 1920 × 1080, uma tela em pé (390 × 844) e uma ultralarga (2560 × 1080) | F4, F6 |
| Reduzir movimento | nenhum clarão; os quadros em fusão lenta; ele parado | ligar a opção no sistema e rolar a seção | F6 |
| Celular | carrega e roda a seção inteira | o site publicado no GitHub Pages | F6 |

As capturas saem do console, com o site aberto em `?debug`. A queda é a quarta seção de `secoes.js` (índice 3), e `instante: 100` fixa o relógio do render, então a mesma captura sai igual em toda rodada:

```js
await __medicao.irPara(3, 0.30);
await __medicao.capturar('queda-030.png', { largura: 1920, altura: 1080, parado: true, instante: 100 });
```

`parado: true` desenha com reduzir movimento, sem clarão. Para capturar o pico de um clarão, o painel `?debug` prende o clarão (F3), e a captura sai sem `parado`, com o mesmo `instante`.

## Regras para o assistente

A regra abaixo fica em `regras/queda.md` (entrou na F0; este é o texto de 2026-12-05) e só carrega quando o assistente lê ou edita um destes arquivos:

```markdown
---
paths:
  - "src/render/scenes/queda.js"
  - "src/render/scenes/ensaio-queda.js"
  - "bonecos/**"
  - "tools/bonecos_*.py"
  - "tools/queda_*.py"
  - "public/queda/**"
  - "src/render/cidade/**"
  - "src/data/secoes.js"
---
# Queda (B7): regras fixas
- Ler docs/Início.md e seguir docs/portfolio/queda/Plano da queda.md, uma etapa por vez, de F3 a F6.
- A história é contada só nos clarões. Entre eles, nenhuma figura além do escolhido: nunca clone, massa ou enxame fora dos três clarões marcados (0,30, 0,71 e 0,80).
- Cada clarão é uma imagem parada. Nenhuma imagem de clarão vai para o código sem o Braga responder "é isso?" a ela, parada, ao lado do hero e do corredor. No site, as silhuetas são a máscara dessa imagem; nunca corpo animado.
- O escolhido é quadro pré-renderizado em atlas. Nunca animação procedural de pose em tempo real.
- Não adicionar ossos nem procurar outro modelo 3D. Curvas só se corrigem para passar na mesa de fluidez, até 3 rodadas.
- ensaio-queda.js está congelado: só leitura, fonte dos tempos e das posições.
- Cidade e chuva não mudam. Do relâmpago, só muda o que o plano manda: os três clarões marcados, em dois tons; os de fundo ficam como estão. A câmera, o portal e a altura da seção só mudam por decisão do Braga (a F0b e a saída de ritmo da F5).
- Clarões: no máximo 3 golpes por segundo, somando os marcados, os de fundo e as piscadas da luz; nenhum com reduzir movimento.
- Nenhum efeito visual novo além do clarão em dois tons. Efeito acompanha, não conserta, e nunca é a saída de uma etapa que falhou. Nenhuma ideia nova na F6.
- No máximo 3 rodadas de correção por etapa; na terceira, aplicar a saída escrita no plano.
- Antes de propor qualquer técnica, ler docs/portfolio/Tentativas.md.
- Todo movimento novo segue docs/animation/receita-da-fluidez.md e passa na mesa de fluidez antes de chegar ao Braga.
- As curvas de tempo dos clarões são do Braga, desenhadas na bancada de tempo (?debug&tempo, só no npm run dev). O assistente grava e confere as curvas, nunca as redesenha. O Theatre.js nunca entra no site publicado.
```

A pasta `local/` está no `.gitignore`, então a regra fica só na máquina do Braga. Para versioná-la, troque a linha `local/` por `local/*` e `!regras/`.

Para abrir cada sessão com uma etapa só:

```text
Leia docs/Início.md e docs/portfolio/queda/Plano da queda.md. Execute só a etapa atual, indicada em Estado.
No fim, mostre o teste e o critério de passar dessa etapa e pare.
```
