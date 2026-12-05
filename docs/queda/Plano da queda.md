---
tags:
  - queda
  - plano
aliases:
  - Plano B7
criado: 2026-12-01
---

# Plano da queda

> [!info] Estado
> Etapa atual: reescrever as etapas F3 a F5 em volta dos três clarões, antes de qualquer código. A **F2c** passou em 2026-12-05 (tag `queda-f2c`): o Braga respondeu "sim, é isso" ao quadro do clarão de 0,80 (`testes/queda/clarao-080.png`). A F2b, protótipo da massa, rodou e ficou suspensa: o movimento melhorou, mas o desenho não agradou ao Braga. A F2 não passou: o nado em atlas ficou robótico, e os clones leram como cardume ([[Tentativas]]). A F1 passou em 2026-12-03 (tag `queda-f1`), na rodada 5: sim nas 9 perguntas de `testes/queda/animatic.html`; a torre e os dois cortes ficam. As rodadas 1 a 3 voltaram com correções de pose do Braga ([[Tentativas]]); as rodadas 4 e 5, fora do limite de 3, foram a pedido dele ([[Decisões]]). A F0b passou em 2026-12-02 (tag `queda-f0b`): altura de 1100vh e giro da câmera de 90°, escolhidos pelo Braga; pílulas e portal fora; [[Linha de base]] refeita, com 9 capturas e 8 qps. Os qps ficaram abaixo do piso da F0 em 0,80 e 0,95, porque o avanço e o portal saíram, e o Braga aceitou a tabela nova como régua das etapas F2 a F5. A F0 passou em 2026-12-02 (tag `queda-f0`). Esta nota é a versão viva; o documento externo "Plano de ação: a queda (B7)" foi a origem.

## Objetivo e definição de pronto

Objetivo: trocar as cápsulas de `queda.js` por corpos em quadros renderizados no Blender e contar a queda pelo roteiro abaixo, sem perder desempenho. A cidade, a chuva e os relâmpagos continuam como estão. A câmera cai sem avançar e gira de lado, devagar, no ritmo da torção da rua, até 90° ao fim da seção; a seção fica mais longa (F0b). As pílulas e o portal estão fora do site por enquanto: a queda é a última seção e vai até o fim dela.

Os tempos vêm do ensaio (`ensaio-queda.js`), que seguiu as referências aprovadas na etapa 0. O plano mantém todos, menos um: o giro chato saiu. O [[Escolhido]] não gira nem se debate; cai de costas, desfalecido e sereno, e só o vento ergue de leve os membros.

| Progresso | Batida | Plano | O que se vê |
| --- | --- | --- | --- |
| 0,00–0,10 | Só a cidade | aberto | A câmera cai pela cidade, sob chuva. Depois, inclina de lado com a torção da rua, até 90° no fim; as figuras inclinam junto na tela, até 64°. |
| 0,10–0,42 | O escolhido entra | aberto | Entra pela borda caindo de costas, desfalecido, e freia; a luz verde estoura em 0,42. |
| 0,12–0,40 | O enxame chega | aberto | Os clones entram de fora da borda e montam a pirâmide. |
| 0,30 | Primeiro relâmpago | aberto | O enxame inteiro aparece pela primeira vez, como silhueta preta contra um clarão claramente branco, puxado para o verde da cidade. O escolhido é o único ponto de cor. |
| 0,60–0,79 | A pirâmide se estica | aberto | O escolhido segue flutuando, sereno; a pirâmide se estica na direção dele. |
| 0,65 · 0,71 · 0,77 | Os três quase | aberto, com corte de 0,71 a 0,75 | A ponta da pirâmide erra; um clone é arremessado a cada vez. |
| 0,80–0,90 | O alcance | corte de 0,80 a 0,90 | As mãos fecham nele e ele é recolhido; a luz pisca três vezes e apaga. |
| 0,90–1,00 | O portal, fora por enquanto | aberto | Sem o portal, a queda segue até o fim da seção. Quando ele voltar: a câmera avança e gira até o portal, que cobre a tela. |

A seção está pronta quando os sete itens estão marcados:

- [ ] `queda.js` desenha o escolhido e os clones com quadros; nenhuma cápsula sobra.
- [ ] As 9 capturas de teste mostram o mesmo que o animatic aprovado na F1.
- [ ] Os qps na queda ficam no máximo 5% abaixo da [[Linha de base]], refeita na F0b, em WebGPU e em `?webgl`.
- [ ] Os atlas da queda somam no máximo 4 MB, e nenhum passa de 4096 px de lado.
- [ ] Rolar para frente e para trás pelos cortes não troca nem prende quadro.
- [ ] Com "reduzir movimento", as figuras ficam paradas no quadro-chave de cada batida.
- [ ] O site abre e roda a seção inteira no celular.

Ficam fora do escopo o pano com molas, a exportação GLB definitiva e as texturas assadas: com os corpos em quadros, esses passos deixam de ser necessários.

## O que já foi tentado

O fato que decide: na tela, o escolhido tem cerca de 80 px de altura. Nesse tamanho não aparecem dedos, pano nem ossos; aparecem silhueta, gesto e luz. A lista completa do que não volta está em [[Tentativas]].

## A solução escolhida

Os corpos viram quadros renderizados no Blender; a cidade, a chuva, os relâmpagos e a câmera continuam em Three.js.

```mermaid
flowchart TB
  subgraph B["Blender, fora do site: roda de novo só quando uma pose muda"]
    B1["Bonecos e poses<br/>ver Escolhido e Clone"] --> B2["queda_quadros.py (novo)<br/>R escolhido · G clones<br/>B luz de trás · A silhueta"] --> B3["queda_atlas.py (novo)<br/>grade e JSON, até 4096 px"]
  end
  B3 --> P["public/queda/<br/>escolhido.webp · clones.webp · cortes.webp · quadros.json"]
  P -->|"carga.js, que já lê imagem e JSON"| N
  subgraph S["Site: queda.js, no worker de render"]
    I["Continua igual<br/>cidade, chuva, relâmpago<br/>câmera e altura fixadas na F0b, portal fora"]
    N["Novo: corpos em planos com quadros<br/>o progresso escolhe a sequência e o corte<br/>o tempo escolhe o quadro"]
  end
```

Três fatos do código sustentam a escolha:

- **A câmera nunca dá a volta nas figuras.** O grupo `frente` copia a posição e a rotação da câmera e só gira no eixo da tela. Um quadro renderizado desse ângulo fica igual ao modelo 3D na tela.
- **O site já faz isso.** O retrato do hero é um atlas de 213 quadros (`quadros.webp`, 1,47 MB) tocado num shader que mistura dois quadros vizinhos.
- **Nada novo para carregar.** `carga.js` já lê imagem e JSON; não entra nenhuma dependência.

Como cada quadro é feito, sempre do mesmo jeito:

1. Os bonecos são os das notas [[Escolhido]] e [[Clone]].
2. A câmera do Blender fica no mesmo ângulo e com o mesmo campo de visão da câmera do site (60,655°, uns 20 mm): olha ao longo do cânion, uns 17° para baixo.
3. Um material de identificação: o escolhido emite vermelho puro (canal R), os clones emitem verde puro (G), uma luz de trás acende só o azul (B) e o fundo é transparente (A). A transformação de vista é "Standard".
4. No site, o shader pinta: clones com a sombra da paleta, escolhido com `VERDE_CODIGO` × 6 (vai para o bloom), e o canal B soma a cor de recorte vezes a força do relâmpago.
5. Os cortes são dois grupos dentro de `frente`, o aberto e o de corte. Qual aparece depende só do progresso, então rolar para trás funciona igual.

| Sequência | Poses | Quadros | Ritmo | Célula | Atlas |
| --- | --- | --- | --- | --- | --- |
| escolhido · flutuando | `desfalecido-a` ↔ `desfalecido-b` | 60 | 15 qps, vaivém | 192 px | `escolhido.webp` |
| escolhido · preso | `fechado`, respiração leve | 8 | 15 qps, vaivém | 192 px | `escolhido.webp` |
| clone · nado | `estica` → `agarra` → `puxa`, um braço depois do outro | 24 | 15 qps, loop | 160 px | `clones.webp` |
| clone · segura | `segura`, respiração leve | 8 | 15 qps, vaivém | 160 px | `clones.webp` |
| clone · escala | `escala`, um passo por cima de outro | 12 | 15 qps, loop | 160 px | `clones.webp` |
| clone · arremessado A | `arremessado`, caindo de costas | 12 | 15 qps, loop | 160 px | `clones.webp` |
| clone · arremessado B | `arremessado-b`, de cabeça para baixo | 12 | 15 qps, loop | 160 px | `clones.webp` |
| corte · quase | escolhido em `quase` e um clone em `estica` | 12 | progresso de 0,71 a 0,75 | 640 px | `cortes.webp` |
| corte · alcance | escolhido de `puxado` a `fechado` e 4 clones em `agarra` | 24 | progresso de 0,80 a 0,86; segura o último até 0,90 | 640 px | `cortes.webp` |

Os atlas ficam com 4032 × 768 px (escolhido), 4000 × 480 px (clones) e 3840 × 3840 px (cortes). Cada clone recebe uma fase e um espelhamento próprios; a onda da pirâmide é a fase atrasada 0,14 s por camada, como no ensaio.

A pirâmide segue as três regras das torres de formigas: quem tem alguém por cima fica parado (`segura`); quem está por cima escala a superfície até achar vaga (`escala`); quem acha vaga ao lado de outros se agarra (`agarra`, depois `segura`). A ordem de chegada de cada clone é fixa e depende só do progresso, então rolar para trás desfaz a torre do mesmo jeito. A forma é um sino invertido: larga em cima, flancos côncavos e ponta fina de um ou dois corpos. Cada clone também recebe um desvio e um giro sorteados, para a pilha não parecer uma grade.

## Limitações explícitas

Esta solução troca liberdade de câmera e de física por controle. Estes são os limites, aceitos antes de começar:

1. **Ângulo fixo.** Os corpos só existem do ângulo renderizado. Uma câmera que dê a volta neles exige renderizar de novo; a câmera atual não faz isso.
2. **Movimento fixo.** As figuras não reagem ao mouse nem à física. A variedade vem de deslocar a fase e espelhar cada clone.
3. **Vaivém.** "Flutuando", "preso" e "segura" tocam para frente e para trás, como o retrato. Quem olhar uma figura por mais de 4 s seguidos pode notar a volta.
4. **Mudar uma pose custa um render.** Corrigir um gesto é rodar o Blender e remontar o atlas, não trocar um número no JS.
5. **Luz de um lado só.** O relâmpago acende as figuras pela luz de trás gravada no canal B; ela não muda de direção.
6. **Cortes mais macios em tela 2×.** Os quadros dos cortes têm 640 px e ficam ampliados em telas de alta densidade. A lente de TV do site disfarça parte disso.
7. **Memória.** Os três atlas ocupam cerca de 79 MB na placa de vídeo, sem compressão, depois que a queda é desenhada pela primeira vez. O retrato já ocupa cerca de 55 MB.
8. **Pano.** O sobretudo não tem simulação de pano. Numa silhueta de 80 px isso não aparece.
9. **Download.** Até 4 MB a mais no preloader.
10. **Só na máquina do Braga.** O render usa o Blender 5.3 em `D:/blender/blender.exe` e o Python de `.venv-retrato`, como as ferramentas que já existem.
11. **O julgamento é do Braga.** O plano define as perguntas e as saídas, mas só ele decide se a cena emociona. Por isso a F1 testa a história com imagens paradas, antes de qualquer produção.

## Etapas com portões

São nove etapas (F0, F0b, F1, F2, F2b, F2c e F3 a F5), e uma só começa quando a anterior passou no portão; a F2b entrou porque a F2 não passou, e a F2c, porque nenhum teste agradou no desenho. Cada etapa que passa termina num commit com a tag dela (`queda-f0`, `queda-f0b`, `queda-f1`, `queda-f2b` e assim por diante). Regra de todas: no máximo 3 rodadas de correção; na terceira, vale a saída escrita, nunca uma técnica nova.

```mermaid
flowchart TB
  F0["F0 · Preparar e medir"] --> G0{"linha de base com 8 qps e 9 capturas"}
  G0 --> F0b["F0b · Ritmo e câmera da queda"] --> G0b{"altura escolhida, giro da câmera aprovado, nova linha de base"}
  G0b --> F1["F1 · Animatic com imagens paradas"] --> G1{"sim nas 9 perguntas"}
  G1 --> F2["F2 · Um ciclo no site"] --> G2{"qps ≥ base − 5%, sem halo, WebGL igual"}
  G2 -->|"não passou: robótico"| F2b["F2b · Protótipo da massa"] --> G2b{"mesa de fluidez, 4 sins, qps"}
  G2b -->|"desenho não agradou"| F2c["F2c · O quadro do clarão"] --> G2c{"uma imagem: é isso?"}
  G2c -->|"não"| V["Volta: tag queda-antes-quadros ou cena sem figuras"]
  G2c -->|"sim: plano reescrito"| F3["F3 · Plano aberto completo"] --> G3{"capturas iguais ao animatic, peso e memória no limite"}
  G3 --> F4["F4 · Os dois cortes"] --> G4{"ida e volta sem erro, cortes aprovados"}
  G4 --> F5["F5 · Acabamento e entrega"] --> G5{"os 7 itens de pronto"}
  G5 --> OK["Pronto · tag queda-pronta"]
```

### F0 · Preparar e medir

- **Entregável:** a tag `queda-antes-quadros`; `regras/queda.md` (seção "Regras para o assistente"); `docs/queda/Linha de base.md` com os qps e 9 capturas. [[Tentativas]] já existe.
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

### F3 · Plano aberto completo

- **Entregável:** todas as sequências do plano aberto (escolhido: flutuando, preso; clones: nado, segura, escala, arremessado A e B). Em `queda.js`, o roteiro da primeira seção, com as posições e a onda tiradas do ensaio e a torre pelas três regras, ou a nuvem, se a F1 decidiu assim. Nenhuma cápsula sobra.
    - Se a F2b passou, os clones do plano aberto são a massa em clipe, e as sequências de clone em atlas (nado, segura, escala, arremessado A e B) saem desta etapa; o escolhido continua em atlas.
    - O relâmpago em silhueta (ideia do Braga, 2026-12-03), no clarão de 0,30. No pico, o passo de cor do pós-processamento (`cadeia.js`) esmaga as sombras e sobe os claros: o fundo estoura em branco puxado para o verde, os clones viram silhueta preta, e o canal B sobe, deixando um fio de luz de trás na borda. O escolhido, que já passa do branco no bloom, continua verde e vira o único ponto de cor. Com e sem, trocados no `?debug`.
- **Teste:** as 9 capturas lado a lado com o animatic; qps; tamanho dos arquivos de `public/queda`. O clarão de 0,30 capturado no pico, com e sem a silhueta.
- **Passa se:** o Braga responde sim a "cada captura mostra o mesmo que a imagem aprovada?" nas batidas do plano aberto; qps e limites de "Orçamentos e testes" cumpridos; no pico do clarão, os clones são silhueta preta contra o fundo claro e o escolhido é o ponto mais forte da tela, e o Braga escolhe com ou sem a silhueta.
- **Se não passa:** peso ou memória acima do limite → cortar nesta ordem até caber: flutuando de 15 para 10 qps (60 → 40 quadros), alcance de 24 para 16 quadros, célula dos cortes de 640 para 512 px. Captura diferente do animatic → corrigir posição ou tempo no código, nunca a pose, até 3 rodadas; depois, fica a melhor. A silhueta apaga a pose de algum clone → o canal B sobe mais, uma vez; depois, fica sem.

### F4 · Os dois cortes

- **Entregável:** `public/queda/cortes.webp`. Em `queda.js`, o grupo de corte dentro de `frente`: o quase de 0,71 a 0,75 (entra no relâmpago) e o alcance de 0,80 a 0,90 (entra no relâmpago e sai no escuro do apagar). A luz que luta, com as três piscadas do ensaio, passa para o canal R.
    - Se a silhueta passou na F3, ela vale também nos clarões de entrada dos cortes (0,71 e 0,80): o corte acontece no quadro do pico, que esconde a emenda.
    - Os respingos de chuva no contato (ideia do Braga, 2026-12-03): um punhado de gotas se soltando da mão no `agarra` e do sobretudo quando ele é puxado, com o sistema de partículas da chuva (`criarParticulas`). Só nos cortes; com e sem, trocados no `?debug`.
    - De reserva, só se a emenda ainda aparecer: as falhas do filtro de TV (`cadeia.js`) sobem por 2 ou 3 quadros na entrada de cada corte.
- **Teste:** rolar de 0,60 a 0,95 e voltar, 5 vezes; capturas em 0,72, 0,82 e 0,88. Os dois cortes com e sem respingos.
- **Passa se:** nenhum quadro mostra os dois grupos juntos ou nenhum dos dois; o Braga responde sim a "os cortes contam o quase e a captura?"; o Braga escolhe com ou sem respingos, e nenhum respingo cobre a mão.
- **Se não passa:** erro de troca → o grupo visível passa a ser decidido por uma única comparação do progresso com as bordas fixas. Na aprovação, até 3 rodadas; depois, o corte reprovado sai e a batida fica no plano aberto. Respingo cobrindo a mão ou o vão → fica sem.

### F5 · Acabamento e entrega

- **Entregável:** reduzir movimento (cada sequência mostra o quadro-chave; sem relâmpago, como hoje); teste no celular; `README.md` atualizado; [[Tentativas]] e [[Decisões]] com o resultado; a tag `queda-pronta`.
- **Teste:** a definição de pronto, item por item.
- **Passa se:** os 7 itens marcados.
- **Se não passa:** corrigir o item que falhou; nenhuma ideia nova entra nesta etapa. Celular sem memória → o atlas dos cortes em 512 px só quando a variável `celular`, que o gerenciador já calcula, estiver ligada.

## Orçamentos e testes

Todo teste usa o que o projeto já tem: o painel `?debug` e as capturas do `__medicao`. Quando um limite estoura, a única resposta é a ordem de cortes da F3.

| Medida | Limite | Como medir | Etapas |
| --- | --- | --- | --- |
| Qps na queda | no máximo 5% abaixo da base | painel `?debug`, lido por `tools/medicao/qps-queda.mjs`: 30 s parado em 0,20 · 0,50 · 0,80 · 0,95 (ver [[Linha de base]]) | F2 a F5 |
| Download dos atlas | até 4 MB somados | tamanho dos arquivos de `public/queda` | F3 a F5 |
| Memória de textura | até 85 MB (o plano usa cerca de 79) | largura × altura × 4 bytes de cada atlas | F3, F4 |
| Lado de um atlas | até 4096 px | o JSON gerado pelo `queda_atlas.py` | todas |
| Halo nas bordas | nenhum | recorte da captura ampliado 4× | F2 |
| WebGL | igual ao WebGPU | as mesmas capturas com `?debug&webgl` | F2, F5 |
| Rolar para trás | nenhum quadro trocado ou preso | 0,60 → 0,95 → 0,60, cinco vezes | F4 |
| Fluidez | a mesa sem reprovação: nenhuma parte começa ou para junto com outra, pico entre 35% e 65% de cada trecho, pausa entre ações, laço sem salto | `tools/queda_fluidez.py`, com gráfico ([[receita-da-fluidez]]) | F2b a F4 |
| Clarões | no máximo 3 por segundo, contando as três piscadas do alcance; desligados com reduzir movimento | rolar de 0,25 a 0,95 contando os clarões | F3 a F5 |
| Reduzir movimento | figuras paradas, sem relâmpago | ligar a opção no sistema e rolar a seção | F5 |
| Celular | carrega e roda a seção inteira | o site publicado no GitHub Pages | F5 |

As capturas saem do console, com o site aberto em `?debug`. A queda é a quarta seção de `secoes.js` (índice 3), e `instante: 100` fixa o relógio do render, então a mesma captura sai igual em toda rodada:

```js
await __medicao.irPara(3, 0.30);
await __medicao.capturar('queda-030.png', { largura: 1920, altura: 1080, parado: true, instante: 100 });
```

## Regras para o assistente

A regra abaixo entra na F0, em `regras/queda.md`, e só carrega quando o assistente lê ou edita um destes arquivos:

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
- Ler docs/Início.md e seguir docs/queda/Plano da queda.md, uma etapa por vez, de F0 a F5 (com a F0b entre a F0 e a F1).
- Os corpos são quadros pré-renderizados em atlas, exceto a massa de clones da F2b, que é clipe animado no Blender e tocado pela rolagem. Nunca animação procedural em tempo real.
- Não adicionar ossos nem procurar outro modelo 3D. A massa da F2b usa de 15 a 20 cópias do clone que já existe. Curvas só se corrigem para passar na mesa de fluidez, até 3 rodadas.
- ensaio-queda.js está congelado: só leitura, fonte dos tempos e das posições.
- Cidade, chuva e relâmpago não mudam, a não ser pelos efeitos que o plano manda testar (o relâmpago em silhueta, na F3 e na F4). A câmera, o portal e a altura da seção só mudam na F0b, como está no plano.
- Efeito visual acompanha, não conserta: cada sequência passa primeiro sem efeito; o efeito entra depois, com e sem, e nunca é a saída de uma etapa que falhou. Nenhum efeito novo na F5.
- No máximo 3 rodadas de correção por etapa; na terceira, aplicar a saída escrita no plano.
- Antes de propor qualquer técnica, ler docs/Tentativas.md.
- Todo movimento novo segue docs/animation/receita-da-fluidez.md e passa na mesa de fluidez antes de chegar ao Braga.
```

A pasta `local/` está no `.gitignore`, então a regra fica só na máquina do Braga. Para versioná-la, troque a linha `local/` por `local/*` e `!regras/`.

Para abrir cada sessão com uma etapa só:

```text
Leia docs/Início.md e docs/queda/Plano da queda.md. Execute só a etapa atual, indicada em Estado.
No fim, mostre o teste e o critério de passar dessa etapa e pare.
```
