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
> **E2 · A blocagem: PASSOU em 2026-12-14.** O Braga respondeu "sim, passou" a "rolando de 0 a 1 com as mãos de volta, a blocagem passa no portão da E2?", com a prancha `testes/queda/sessao4-e2-maos.jpg` e as três perguntas do portão à vista. Foram cinco rodadas, e não as três da regra, porque ele pediu uma abordagem nova na quarta. O que ficou como base, e é o padrão do site: a blocagem (o roteiro em `src/render/queda/roteiro.js`), a câmera que acompanha a passagem dele, **a queda no relógio** (a cidade passa por ele sem parar e a rolagem acelera; a exceção está em `regras/queda.md`), o corpo dele preso à cidade (tomba, fica de costas para onde cai e termina em pé; o giro de 270° saiu, a D1) e as mãos como poses seguradas, com a sombra, os três clarões, o apagar e a brasa, sobre o tom da E1. O portal, as pílulas e a linha de crédito estão fora por enquanto. Ficou sem teste, por a máquina estar em uso: os qps com a base nova (o orçamento da D7 é 10% abaixo da linha de base) e o vídeo de 0 a 1. O detalhe está no andamento da E2, abaixo.
> **Uma correção depois do portão (2026-12-14):** o Braga, com uma captura em 0,436: "a câmera está fazendo uma curva muito estranha, corrija isso antes de passar". A câmera agora faz um movimento só: sobe antes de ele aparecer, desce com ele até o perfil (0,36) e fica de perfil até o fim; o mergulho (40° de cima em 0,50, com a volta em 0,64) e a órbita de 22° saíram. O Braga viu rolando: "sim, sumiu". **Segunda correção, no mesmo dia:** "a câmera no começo pega o escolhido em uma posição não natural de queda... ela pega ele totalmente em pé". O corpo dele agora anda adiantado na entrada: quando aparece (0,16) já está de costas e solto, e a pose de pé e o tombo acontecem acima da tela. O Braga viu rolando: "sim, ficou natural". O estado de antes das duas fica na opção "efeito" do `?debug`, para comparar. Feitas depois do commit `432e88f` (tag `queda-e2`); estão no commit `0f65e37`.
> **A limpeza do portão foi feita em 2026-12-14**, com o sim do Braga ("sim, pode limpar"): saíram do código as opções que só comparavam com o que veio antes, e o roteiro ficou um só. O site ficou igual ao de antes da limpeza (capturas lado a lado em `material/queda/e2-limpeza/`). Está no commit seguinte ao `0f65e37`, pedido pelo Braga em 2026-12-14.
> Etapa atual: **E3 · Os planos**, começada em 2026-12-14 ("pode executar"). **Bloco E3.1 · A passagem.** Passo 1, a imagem parada: o Braga escolheu a B, em arco ("a B, em arco"), entre a de hoje (v7), a A (o ar vindo sempre das costas, a pose de sempre) e a B (o quadril na frente, pernas e braços levados pelo ar), com a prancha `testes/queda/sessao4-e3-1-pose.jpg`. Passos 2 e 3, a tira de quadros e a B no site ao lado da v7: feitos, com a prancha `testes/queda/sessao4-e3-1-b.jpg`. Passo 4, rolando: o Braga viu a B ao lado da v7 e respondeu "sim, a B ganha". **A B é a gravação do site desde 2026-12-14** (`public/queda/escolhido.glb`); a gravação anda junto com o mundo do começo ao fim (o adianto dela saiu do roteiro; só o tombo dele na tela segue adiantado) e as duas de teste saíram de `public/queda` e do `?debug`. **O quanto ele chega perto: feito.** Na prancha `testes/queda/sessao4-e3-1-tamanho.jpg` (até 2,6, 3,4 e 4,2 vezes) o Braga escolheu 3,4 e, rolando com ele no `?debug` ao lado do de antes, confirmou ("sim, fica em 3,4"). O pico da passagem é 3,4 no roteiro desde 2026-12-14; com a tela em pé ele é limitado pela largura e fica em 2,6. **O bloco E3.1 · A passagem PASSOU em 2026-12-14.** Com as três peças no site (a pose em arco, o corpo no relógio e o tamanho), o Braga rolou a passagem e respondeu "sim, passou" a "de perto ele cai sereno e com peso, e ela lê como câmera lenta?". O bloco **E3.2 · O clímax e o apagar** (o clarão 3, P10 e P11) começou em 2026-12-14 ("sim, comece"). Passo 1, a imagem parada: o Braga aprovou o rumo do bloco na prancha `testes/queda/sessao4-e3-2-agarrar-e-apagar.jpg` ("sim, é esse o rumo"): o tom do apagar, ele pendendo depois de agarrado, o clarão refeito e, por último, as mãos fechando sobre a luz. **A primeira peça, o tom do apagar, está feita:** o Braga o viu rolando, ao lado do de antes, e respondeu "sim, ganha"; desde 2026-12-14 ele é o tom do site de 0,80 em diante (`testes/queda/sessao4-e3-2-tom-site.jpg`). **A segunda peça, ele pendendo depois de agarrado:** na tira de quadros o Braga escolheu a leitura B, o peso para os pés ("a B, para os pés"). Rolando com os três modos no `?debug` (na rolagem, no relógio, e no relógio com o tranco), escolheu "pende, no relógio", sem o tranco. **Está feita:** desde 2026-12-14, ao cruzar 0,80, o clipe dele pendendo toca uma vez no relógio por cima do laço, e a regra fixa ganhou essa exceção (`testes/queda/sessao4-e3-2-agarrado-site.jpg`). **A terceira peça, o clarão do agarrar, fica como está** ("como está hoje"): o Braga viu a imagem aprovada ao lado do site e de três propostas (`testes/queda/sessao4-e3-2-clarao.jpg`) e manteve o clarão de hoje; o código de teste saiu. **A quarta peça, as mãos fechando sobre a luz, fica como estava** ("sim, fica como hoje"): as duas tentativas com a mão fechada do material não se liam como mão, e valeu a saída escrita do plano (as poses seguradas e os pulsos); o teste saiu do site. **O bloco E3.2 · O clímax e o apagar PASSOU em 2026-12-14:** com as quatro peças decididas, o Braga rolou do agarrar ao fim e respondeu "sim, pesa" a "a luz apagando pesa?" (`testes/queda/sessao4-e3-2-portao.jpg`). **Bloco E3.3 · A ameaça, começado em 2026-12-14** ("sim, comece"; P5 a P9 e os clarões 1 e 2). Passo 1, a imagem parada: o trecho de 0,42 a 0,78 como está no site, ao lado das imagens aprovadas (`testes/queda/sessao4-e3-3-ameaca-hoje.jpg`), com a ordem das peças. **O Braga aprovou o rumo** ("sim, é esse o rumo"): a sombra, a troca de 0,62, o tom do cerco e o clarão de 0,30, sem abrir mão animada. **Peça 1, a sombra antes do dono: feita** ("a A, só nas fachadas"): a sombra de uma mão na parede é a do site (`testes/queda/sessao4-e3-3-sombra-site.jpg`); a mancha e as opções de teste saíram. **Peça 2, a primeira mão e a troca de 0,62: feita** ("sim, a nova ganha"): a primeira mão fica até a maior do cerco a cobrir (`testes/queda/sessao4-e3-3-troca.jpg`). **Peça 3, o tom do cerco (0,58 a 0,80): feita** ("sim, a nova ganha"): a luz dele encolhe quando eles fecham o cerco (`testes/queda/sessao4-e3-3-cerco.jpg`). **Peça 4, o primeiro clarão: feita** ("a A, muitos e longe"): doze corpos inteiros caindo, longe, em 0,33 (`testes/queda/sessao4-e3-3-clarao1.jpg`). **O bloco E3.3 · A ameaça PASSOU em 2026-12-15:** o Braga rolou do primeiro clarão ao agarrar e respondeu "sim, passou" a "eles chegam cada vez mais perto, e dá medo?" (`testes/queda/sessao4-e3-3-portao.jpg`). **Dos quatro blocos da E3, três passaram.** O E3.4 · O despertar está fora por enquanto (o portal e as pílulas só voltam no fim do projeto, quando o Braga pedir). **E4 · Acabamento, feita em 2026-12-15 com o Braga ausente** ("prossiga sem necessidade de permissão e aplique sempre o seu recomendado"). Dos 12 requisitos, 8 passam, 2 passam com ressalva (R2 e R10) e 2 estão aceitos pelo sim geral do Braga (R1 e R4). O detalhe está em "E4 · Acabamento: andamento". **CORREÇÃO, no mesmo dia: a queda não está pronta. Os perseguidores recomeçam do zero** (o Braga: designs inferiores, sem impacto, e a seção poluída); a câmera, o escolhido e o cenário estão aprovados e não se mexem. O Braga escolheu a base (o Desabamento junto com o Erro), e o plano só deles está em [[Perseguidores]], à espera do sim dele. Antes disso, o Braga tinha mandado criar a tag `queda-pronta` em 2026-12-15 ("sim, crie a tag"), em resposta às três perguntas do fim da E4. Ele não respondeu a cada uma em separado: R1 e R4 ficam aceitos por esse sim geral. Do plano, falta o E3.4 · O despertar, para o fim do projeto. Seguem sem teste, por a máquina estar em uso: os qps com a base nova e o vídeo de 0 a 1. O detalhe está no andamento da E3.2, abaixo. Ficam pendentes: os qps com a base nova (a máquina segue em uso) e o tom, que hoje está mais claro que as pranchas em 0,45 e em 0,85 (medido com a captura corrigida; o acerto entra nos blocos E3.2 e E3.3, que refazem esses trechos). **Os "riscos de luz horizontais" saíram do bloco: não existem no site.** Eram o brilho esticado pelas capturas do assistente (janela estreita, captura em 16:9); a captura foi corrigida em 2026-12-14 e as pranchas da E2 e da E3 feitas antes disso mostram um brilho horizontal que o visitante não vê. O portão do bloco ("de perto, ele cai sereno e com peso?" e "lê como câmera lenta?") vem depois delas. **O corpo vivo: feito.** O Braga aprovou a proposta A ("sim, vá de A") e, parando e rolando com ela no `?debug`, escolheu o ritmo ("o de 0,3"). Desde 2026-12-14 a gravação dele é um laço de 19 s que anda no relógio, no ritmo da queda: a 0,3 do tempo real com a rolagem parada, perto do tempo real a uma tela por segundo, para trás rolando para cima. A regra fixa mudou com isso (o corpo dele ao vento anda no relógio; a história segue na rolagem). Seguem sem teste, por a máquina estar em uso: os qps com a base nova (o orçamento da D7 é 10% abaixo da linha de base) e o vídeo de 0 a 1. O detalhe está no andamento da E3.1, abaixo.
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
| 10 | 0,93–1,00 | P12 · O despertar | Avança para dentro da brasa | A brasa vira o portal; a chuva de código; as pílulas. **Fora desde 2026-12-13** (o Braga desfez a D2): por ora o silêncio segue até o fim | O portal e o despertar guardados (D2) |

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
- O fim devolve a escolha ao visitante: portal, chuva de código e pílulas (D2). **Fora desde 2026-12-13:** o Braga desfez a D2; o fim só entra no final do projeto. Por ora a queda é a última seção e acaba no escuro. O crédito ao Dominik Fojcik acompanha o fim real do site: hoje, o pé da queda.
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

- [x] **R1 · Atenção.** Cada uma das 10 telas tem o acontecimento do mapa. O Braga responde "não" a "em alguma tela dá vontade de rolar mais rápido?". Desde 2026-12-13, mais que isso: a queda dá vontade de rolar mais devagar.
- [ ] **R2 · Tom.** As capturas do site em 0,45, 0,65 e 0,85 têm o escuro das pranchas aprovadas, vistas lado a lado.
- [x] **R3 · Câmera.** A decupagem aprovada na E2 está no site, sem salto fora dos clarões. Desde 2026-12-13: a câmera ou o cenário passam a sensação de movimento e de mudança de perspectiva, com ele caindo sem mudar de direção ([[Mudança de perspectiva]]).
- [x] **R4 · Câmera lenta.** Os três momentos lentos se leem como câmera lenta, no olho do Braga.
- [x] **R5 · Ele.** Cai desacordado, sereno e com peso, de perto e de longe; passa nas medidas de serenidade e de tranco.
- [x] **R6 · Eles.** Silhueta, um lado só, nunca com luz de frente; cada quadro-chave passa no teste de beleza com a imagem ao lado.
- [x] **R7 · Determinismo.** Rolar para frente e para trás dá o mesmo quadro; os clarões são a única exceção.
- [x] **R8 · Acesso.** Com reduzir movimento a história ainda se entende, sem clarão; nunca mais de 3 golpes de luz por segundo; a cena tem texto alternativo.
- [x] **R9 · Desempenho e peso.** Qps no máximo 10% abaixo da linha de base da E0, em WebGPU e em `?webgl` (proposta, D7). `public/queda` soma no máximo 4 MB, sem arquivo sem uso.
- [ ] **R10 · Celular.** A seção abre e roda no celular, e cada plano se lê com a tela em pé.
- [x] **R11 · Limites do Braga.** Sem som, sem ferramenta paga, sem dependência nova no site publicado.
- [x] **R12 · Licenças.** Todo ativo de terceiro com licença e crédito; `npm run build` passa.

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
    - Os três planos antigos arquivados: um aviso no topo de cada nota, e A última luz e a Coreografia de 0 a 1 exportadas para `docs/portfolio/queda/arquivo/`.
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
- **Andamento (2026-12-13):**
    - **A decupagem no papel está pronta:** `testes/queda/sessao4-e2-decupagem.jpg`, com um quadro por linha do mapa de atenção e, no fim, os dois arranjos lado a lado em 0,65 (D9). Dez quadros são capturas do site de hoje no tom novo; o P5 é a prancha de exploração de 12/12, o clarão 1 é montagem em 2D, o clarão 3 é a imagem aprovada da F2c e o P12 é a captura de 02/12, de antes de o portal sair.
    - **O que os quadros do site ainda não mostram:** a câmera nova. O P2 e o P4 são o enquadramento de hoje; o P3 só tem ele 2,3 vezes maior; do P7 ao P10 a lente fecha (54°, 44° e 30°), que a câmera livre das capturas já faz.
    - **O arranjo sino entrou no site** como figuras paradas, ao lado do fiel: a opção "figuras" do `?debug` troca (`public/queda/sino.webp` e `sino-b.webp`, de `tools/queda_tom_mascaras.py`). O sino tem um quadro a mais, o quase, em 0,71. O padrão continua o fiel até a D9.
    - **As decisões D2 a D9:** respondidas em 2026-12-13 com "sim, pode seguir", pelas recomendações ([[Decisões]]). A D1 (o giro dele) se decide na blocagem, lado a lado.
    - **A base no site, feita em 2026-12-13:**
        - **Desfeito no mesmo dia, a pedido do Braga** (ver a rodada 1 do portão, abaixo): `COM_FIM` desligado, a seção das pílulas fora de `SECOES` e a queda de volta a 1100vh. O que segue é o registro de como estava.
        - **O fim (D2):** `COM_FIM` ligado em `cidade.js` e a seção das pílulas de volta em `secoes.js`. A queda passa a ter 1160vh, para o progresso dela continuar com 10 telas (a altura menos a 1,6 tela do despertar). Conferido no site: o portal, o despertar e as pílulas funcionam, ida e volta (`material/queda/e2-blocagem/folha-fim.png`). PASSOU. O crédito ao Dominik Fojcik foi junto para o pé das pílulas, o fim real do site.
        - **Os textos (D3):** cada bloco da queda tem `de` e `ate` em `secoes.js`; `scripts/textos.js` liga e desliga. Conferido: "A queda" fica até 0,30, a frase do fim entra em 0,90 e sai quando o despertar passa de 0,15. PASSOU.
        - **O arranjo (D9):** o sino é o padrão das figuras paradas.
        - **A limpeza (D6):** o `?ensaio`, `ensaio-queda.js` e o `enxame.glb` saíram do site e estão em `material/queda/guardados-2026-12-13/` e na tag `queda-e0`. `public/queda` caiu de 12,1 MB para 0,5 MB.
        - **O Theatre.js (D8):** `@theatre/core` e `@theatre/studio` 0.7.2 em `devDependencies`, com `@theatre/dataverse` e `lodash-es` de carona. O registro do npm confirma as licenças da revisão de 05/12. O `core` carrega e funciona no site com o Astro 7: PASSOU. O editor (`studio`): NÃO TESTADO, fica para a montagem da bancada. O build não leva nada do Theatre.js.
    - **A blocagem no site, feita em 2026-12-13.** Fica atrás da opção "blocagem" do `?debug`; desligada (o padrão até o portão), o site é o da E1.
        - **O roteiro num arquivo só:** `src/render/queda/roteiro.js`, em funções puras do progresso: a câmera, o mapa do tempo, as figuras, os clarões, o apagar, a brasa e a sombra. `scenes/queda.js` desenha com elas.
        - **A câmera** (continua na origem: só gira e troca de lente). O olhar sobe 10° de 0,03 a 0,17 e desce de 0,21 a 0,35. Ele entra 2,6 vezes maior e chega ao tamanho de sempre em 0,34. A órbita vai a 22° de 0,30 a 0,44, para na sombra e volta devagar até 0,68. A lente fecha de 60,7° a 44° de 0,54 a 0,76 e a 30° em 0,90; reabre no escuro, até 0,93, porque o fim foi feito para a lente aberta.
        - **O mapa do tempo:** três câmeras lentas (0,19 a 0,34, 0,68 a 0,79 e 0,81 a 0,93). No fundo de cada uma o mundo anda a um quarto da rolagem, depois recupera. Atrasam juntos o deslize da rua, a chuva, a descida, o tombo, o giro e a gravação dele. A rolagem nunca é presa.
        - **As figuras:** as quatro máscaras do sino, seguradas, cada uma no trecho dela (0,52, 0,60, 0,71 e 0,80 em diante). As duas primeiras chegam por deriva; as trocas de 0,71 e de 0,80 se escondem nos clarões.
        - **Os três clarões:** em 0,30, a figura do cerco pequena e longe, no alto à esquerda; em 0,71, a figura do quase, que no escuro quase não se vê; em 0,80, a imagem aprovada da F2c, agora na medida dela (fora da blocagem ela segue 3 vezes maior, como desde 06/12) e com ele por cima da mão.
        - **O apagar e o fim:** três pulsos (0,825, 0,862 e 0,885), cada um mais fundo; a luz corta de 0,893 a 0,90. Fica a brasa, que cai até onde o portal abre e some dentro dele em 0,956.
        - **A sombra antes do dono (D4):** de 0,42 a 0,525. É a mão do clarão de 0,80 borrada (em `public/queda/sino-b.webp`), passando por cima da parede acesa.
        - **O giro dele (D1):** a opção "giro dele" do `?debug` troca entre os 270° de hoje e de costas até o fim.
        - **Com reduzir movimento:** a câmera aberta e parada, sem câmera lenta, sem deriva, sem clarão e sem pulsos. As figuras entram e saem em fusão, a luz cai devagar de 0,86 a 0,90 e a brasa não oscila.
        - **A bancada:** `src/scripts/bancada.js`, aberta com `?bancada` no `npm run dev`. A régua vai de 0 a 100 (o progresso em centésimos); a rolagem leva a agulha e a agulha leva a rolagem. Três objetos: `camera` (lente, olhar, orbita, passagem), `tempo` (atraso) e `luz` (sobra). "Salvar a bancada" grava `material/medicao/bancada-queda.json`, de onde as curvas aprovadas voltam para o roteiro.
    - **Conferido em 2026-12-13:**
        - `npm run build`: PASSOU. Nada do Theatre.js nem da bancada em `dist/`: PASSOU.
        - As curvas da câmera e o mapa do tempo em `node tools/medicao/fluidez.mjs --roteiro`: PASSOU, na segunda rodada (ver [[Tentativas]]).
        - A coreografia dele em `fluidez.mjs`: o giro e a descida passam. A inclinação da chuva tem dois trancos (0,239 e 0,949): FALHOU, e já falhava na tag `queda-e0`; não é desta etapa.
        - De 0 a 1 em capturas, 25 pontos, sem erro no console: PASSOU (`testes/queda/sessao4-e2-blocagem.jpg`).
        - Com reduzir movimento, 10 pontos: PASSOU. Tela em pé (780 × 1688), 10 pontos, ele na faixa central: PASSOU, com a mão do clarão de 0,80 passando das bordas (`testes/queda/sessao4-e2-conferencias.jpg`).
        - A bancada: as curvas batem com as do roteiro, a agulha leva a página, o botão grava e a cena responde à lente, ao olhar, à órbita, à passagem e à luz: PASSOU (`material/queda/e2-blocagem/folha-bancada.png`). Desenhar uma curva com a mão no editor: NÃO TESTADO.
        - Os qps com a blocagem ligada (o limite da D7 é 10% abaixo da linha de base): NÃO TESTADO. A máquina estava em uso, e o medidor só vale com ela parada.
        - O vídeo de 0 a 1: NÃO TESTADO, pelo mesmo motivo. A gravação desse dia pegou a tela de quem usava o PC e foi apagada.
    - **O que a blocagem mostrou, para o portão e para a E3:**
        - A sombra é uma mancha por cima da tela: escurece também o brilho em volta dele. A de verdade (só a luz nas fachadas) fica para a E3.3.
        - A troca da primeira figura pela segunda (0,60 a 0,645) é uma fusão à vista: não há clarão ali.
        - No clarão 1 a massa tem faixas pretas até a borda (a máscara é esticada); serve para julgar a ideia.
        - No clarão 3 a mão sai do tamanho aprovado, mas ele é 3 vezes maior que na imagem: a mão fica 3 vezes menor em relação a ele.
        - Na passagem ele é grande só enquanto atravessa o alto do quadro. A passagem de verdade é a E3.1.
        - O ponto claro à esquerda em 0,93 não aparece com a luz dele apagada. Perto da brasa, em 0,905, há uma mancha pálida de causa não procurada.
    - **Para limpar quando o portão passar:** o arranjo fiel e `tom.webp`, o tom antigo, e o caminho com a blocagem desligada.
    - **O portão, rodada 1 (2026-12-13): não passou.** As respostas do Braga, nas palavras dele:
        - A história se entende de 0 a 1? "A história se estende de 0 a 1, sendo 0 o início ou introdução, e 1 o final." Ele leu "se estende": a pergunta segue sem resposta e volta na rodada 2, com outras palavras.
        - A câmera ajuda? "A câmera deveria sim ajudar a passar a sensação de movimento e 'mudança' de perspectiva da queda." Leitura do assistente: ainda não ajuda o bastante.
        - Em alguma tela dá vontade de rolar mais rápido? "Não, não dá, mas deveria dar vontade de rolar mais devagar."
        - D1: "Gostaria de reformular isso, sinto que o giro não transmite sensação de movimento." Ele pediu uma pesquisa do termo técnico de quando alguém cai sem mudar a direção da queda, mas a câmera ou o cenário passam uma sensação de mudança de perspectiva. Está em [[Mudança de perspectiva]].
        - O fim: "Percebi que você voltou o portal e também os créditos, isso foi um erro. Os créditos são só ao final do projeto. E o portal talvez atrapalhe, já que a sessão 4 não está finalizada ainda."
    - **Feito depois da rodada 1 (2026-12-13):**
        - O portal e as pílulas saíram de novo: `COM_FIM` desligado em `cidade.js`, a seção fora de `SECOES` (guardada em `SECAO_PILULAS`) e a queda de volta a 1100vh. O crédito ao Dominik Fojcik voltou ao pé da queda, onde estava desde 06/12. Conferido no site e no build: quatro seções, sem portal, o crédito na queda: PASSOU.
        - Na blocagem, sem o portal, a brasa fica onde ele estava e encolhe devagar até o fim; a queda acaba no preto, com ela e a frase do fim (`material/queda/e2-blocagem/folha-sem-portal.png`): PASSOU.
        - A mancha pálida ao lado da brasa era o vão da rua ao fundo, que não escurecia com a cidade. Agora o céu e a névoa escurecem junto com a luz dele no apagar.
    - **A rodada 2, começada em 2026-12-13.** O Braga pediu para testar no site os efeitos da pesquisa e uma mistura deles, e para tirar os créditos completamente por enquanto.
        - **A linha de crédito** do pé da última seção está desligada (`CREDITO_NO_FIM`, em `src/data/secoes.js`); a página de créditos continua. Conferido no build: PASSOU.
        - **Os efeitos** estão em `EFEITOS`, no roteiro, e na opção "efeito (com a blocagem)" do `?debug`. Cada um é o roteiro de base com algumas curvas trocadas; ele cai do mesmo jeito em todos.
            - **Dolly zoom:** ele e as figuras ficam do mesmo tamanho na tela e só a lente muda: abre até 90° na deriva (o vão estica para longe) e fecha até 30° do cerco ao apagar (a cidade cresce em volta).
            - **Bullet time:** na passagem o mundo desce a 8% da rolagem e a câmera dá 40° de volta nele; fica lá na deriva e volta devagar no cerco.
            - **Paralaxe:** a câmera viaja pelo vão em vez de ficar presa no meio: balança entre as paredes, desce mais depressa que a cidade e avança um pouco; volta ao meio antes do cerco.
            - **Mistura:** o bullet time na passagem; depois o dolly zoom, com a câmera avançando e balançando na deriva.
        - **A câmera ganhou a viagem** (sai da origem; as figuras e ele vão junto) e a compensação do dolly zoom. A bancada ainda mostra só as curvas de base.
        - **Até onde a cidade deixa** (`material/queda/e2-efeitos/folha-teste-camera.png` e `-2.png`): órbita de -35° a +50° (além disso aparece o vazio atrás da câmera); lente até 100° sem órbita; 0,6 para cada lado (as paredes ficam a 1,2 do meio da rua); 10 para baixo; 8 para dentro, e só até a deriva, porque depois a rua torce.
        - **Conferido:** `fluidez.mjs --roteiro` nos cinco roteiros (o de base e os quatro efeitos): PASSOU. Build, sem Theatre.js em `dist/`: PASSOU. Oito pontos de cada efeito em capturas, sem erro no console e sem a câmera entrar em parede: PASSOU na segunda tentativa (`testes/queda/sessao4-e2-efeitos.jpg`). O movimento de cada efeito, rolando: NÃO TESTADO pelo assistente; é o julgamento do Braga. Qps: NÃO TESTADO (máquina em uso).
    - **A rodada 2 não passou (2026-12-13).** O Braga: "não percebi muita diferença mesmo com efeitos"; "até agora os efeitos não transmitiram nenhuma sensação para mim". E fechou a D1: "seria para a remoção também do giro do escolhido, e ele cai de costas, finalizando na posição de costas, de perfil para a câmera".
        - **Por que não se viram, medido nas capturas:** de 0,40 em diante os quatro efeitos mudavam de 6% a 14% da imagem, e ali a imagem é quase preta (claridade média de 0,03 a 0,13). Três deles só mexiam no fundo. Só o bullet time mexia nele, e só 40% da imagem em 0,27 e 0,32.
        - **O que a cena não tem, com ou sem efeito:** velocidade. A cidade anda 1 unidade por tela de rolagem, e um andar tem 1,34: leva mais de uma tela para passar. A chuva cai por ele como se ele estivesse parado no ar. E sem rolar tudo para, inclusive o corpo dele.
    - **A rodada 3, a última (2026-12-13):**
        - **A D1 feita:** o padrão do giro é "de costas" (ele tomba e fica de costas, de perfil, até o fim), com ou sem blocagem. Os 270° ficam na opção "giro dele", só para comparar. A gravação dele (v7) foi feita com o ar seguindo o giro; sem o giro, o ar dela fica fora do lugar até ele ser gravado de novo, na E3.
        - **Os quatro efeitos da rodada 2 saíram** do roteiro e do painel ([[Tentativas]]).
        - **A câmera acompanha a passagem** ("câmera acompanha"): ela fica parada no ar e o segue com o olhar. Olha 50° para cima antes de ele entrar, vê as costas dele chegando, o perfil quando ele passa (2,6 vezes maior, em 0,32) e a frente quando ele se afasta para baixo (40° de cima, em 0,50); volta ao perfil em 0,64. O corpo gira o mesmo tanto ao contrário: é ele que muda na tela, e não só o fundo.
        - **A chuva segue a queda** ("chuva segue a queda"): cai até 0,10, para no ar quando ele passa (0,25), sobe a duas vezes e meia a velocidade de sempre na deriva e no cerco (ele cai mais rápido que ela) e volta a cair de uma vez em 0,80, quando as mãos o agarram. As câmeras lentas seguram tudo isso. Ela anda pelo relógio: é a primeira coisa na cena que não para quando a rolagem para.
        - **"Os dois"** junta as duas.
        - **Limites medidos:** a câmera pode olhá-lo de baixo até 60° e de cima até 45° (`material/queda/e2-efeitos/folha-teste-camera-3.png`).
        - **Conferido:** `fluidez.mjs --roteiro` nos quatro roteiros: PASSOU. Build, sem Theatre.js em `dist/`: PASSOU. Capturas em oito pontos, sem erro no console e sem vazio: PASSOU. A chuva parando e subindo, na tela: NÃO TESTADO pelo assistente (não aparece em quadro parado). Qps: NÃO TESTADO (máquina em uso).
        - **Acerto de 2026-12-14, ainda na rodada 3.** O Braga, depois de rolar: "ele inicia deitado, e no final finaliza deitado, mas ele deveria finalizar 'em pé' continuando o mesmo sentido da queda inicial e retire por um momento os efeitos das mãos para eu analisar apenas a queda, eles atrapalham". Ele ainda não disse se sente a queda: a pergunta da rodada 3 segue aberta.
            - **O corpo dele:** travado na tela, ele girava 90° em relação à cidade, que rola com a câmera. Agora fica preso à cidade (soma o giro da câmera, o mesmo da chuva): deitado em 0,30, em pé no fim, de costas para onde cai, sem movimento próprio. É a leitura do assistente de "o mesmo sentido da queda inicial"; se não for isso, o Braga corrige. Opção "corpo dele" do `?debug` (a chave trocou de `giro` para `corpo`, para a escolha guardada não esconder o padrão novo); "deitado até o fim" e "gira 270°" ficam para comparar. A conta é `cabecaComACidade`, em `queda-coreografia.js`.
            - **As mãos:** opção "mãos" do `?debug`, desligadas por padrão. Saem as figuras, a sombra, os clarões marcados, o apagar e a brasa; a luz dele fica acesa até o fim e a lente não reabre em 0,90. O relâmpago de fundo, que é da tempestade, continua. A gravação dele acaba em 0,90: daí até o fim o corpo fica parado.
            - **Conferido:** `fluidez.mjs` (a curva nova do corpo na tela e o tombo): PASSOU. `fluidez.mjs --roteiro`: PASSOU. Build, sem Theatre.js em `dist/`: PASSOU. Capturas em 12 pontos, com e sem blocagem, sem mão, sem clarão e sem erro no console: PASSOU (`testes/queda/sessao4-e2-corpo.jpg`). Qps: NÃO TESTADO (máquina em uso).
    - **A rodada 3 não passou (2026-12-14).** O Braga, já com o corpo dele certo ("pronto") e sem as mãos: "em questão dos efeitos ainda não consigo sentir nada, quero que repense a forma que você está fazendo e tente uma nova approach para estes efeitos".
    - **A rodada 4, por decisão do Braga: a queda no relógio (2026-12-14).**
        - **O que estava errado na forma:** as três rodadas mexeram na câmera e na chuva em função da rolagem. Com a rolagem parada o mundo parava, e rolando a cidade andava 10 unidades na seção inteira, um bloco a cada tela e meia. Nada passava por ele.
        - **A forma nova:** a queda acontece sozinha, e a rolagem é o acelerador. A cidade passa por ele sem parar (uma esteira em `cidade.js`: as colunas que saem por cima voltam por baixo, longe e na névoa). Parada, anda a 2,2 unidades por segundo (um bloco e meio); rolando, chega a 12. Rolar para trás desfaz a queda. No começo da seção a câmera quase não cai, e passa a cair com ele enquanto ele chega.
        - **O que responde à velocidade:** a chuva (quase parada no ar no repouso; sobe e estica quando ele cai mais depressa), a lente (abre até 9°), ele no quadro (afunda e volta com sobra, por uma mola) e um tremor leve do quadro. O corpo dele balança no ar e a gravação respira, mesmo com a rolagem parada.
        - **Onde:** `QUEDA_VIVA`, em `src/render/queda/roteiro.js` (os números); `avancarQueda`, em `src/render/scenes/queda.js`; `ESTEIRA`, em `src/render/cidade/cidade.js`. Opção "a cidade passa" do `?debug`: "sim, e a rolagem acelera" (o padrão de teste), "sim, sempre igual" (5 unidades por segundo, sem o acelerador) e "não" (a de antes). O painel mostra a velocidade da queda.
        - **Regras dobradas, com o motivo:** "no máximo 3 rodadas": o próprio Braga pediu a abordagem nova. "Tudo é função do progresso": a história continua função da rolagem (onde ele está, a pose, a luz, o giro da câmera); só o que dá a sensação de queda anda no relógio, com dt limitado, como a chuva já andava. Com reduzir movimento, nada disso anda. Se o teste passar, `regras/queda.md` ganha a exceção; se não, sai tudo pela opção.
        - **Defeito achado e corrigido:** com os blocos passando, o reflexo do sol nas vidraças piscava em branco num ponto fixo (0,22 e 0,30). Um piso de aspereza com a esteira ligada tirou ([[Tentativas]]).
        - **Conferido:** com a rolagem parada em 0,50, dois quadros a 0,4 s mudam 37% da imagem (os efeitos das rodadas 2 e 3 mudavam de 6% a 14%, e só rolando). Velocidade no painel: 2,2 em repouso, 7,7 rolando uma tela por segundo, negativa rolando para trás: PASSOU. Reduzir movimento (velocidade 0, imagem parada): PASSOU. Build, sem Theatre.js em `dist/`: PASSOU. Capturas em 0,22, 0,30, 0,34, 0,50, 0,64, 0,86 e 1,00, sem emenda à vista e sem erro no console: PASSOU. Mesa de fluidez: as curvas em função da rolagem passam como antes (a inclinação da chuva segue com os dois trancos de sempre); o que anda no relógio (velocidade, balanço, tremor) não cabe na mesa: NÃO TESTADO nela. A sensação, rolando: NÃO TESTADO pelo assistente; é o julgamento do Braga. Qps e `?webgl`: NÃO TESTADO (máquina em uso).
        - **Não entrou:** o borrão de movimento (não há passo de pós para isso; o "rastro" é do mouse) e o corpo dele com vento de verdade (a gravação só respira).
    - **A rodada 4 passou (2026-12-14).** O Braga: "sim sinto, e fico com os dois". Perguntado quais dois, escolheu o efeito "os dois" da blocagem (a câmera acompanha a passagem dele e a chuva segue a queda), junto com a cidade passando.
        - **Virou o padrão:** blocagem ligada, efeito "os dois", "a cidade passa" com a rolagem acelerando, corpo preso à cidade, mãos desligadas por enquanto. Com a queda no relógio ligada, a chuva segue a velocidade dela, e não a curva do efeito "chuva segue a queda"; as câmeras lentas do roteiro seguram também a cidade.
        - **A regra:** `regras/queda.md` ganhou a exceção da queda no relógio.
        - **Conferido:** o site abre nesse conjunto sem escolher nada: PASSOU. `?webgl` igual ao WebGPU em 0,27, 0,32, 0,50 e 0,72, com a cidade passando (32% da imagem muda entre dois quadros com a rolagem parada): PASSOU (`material/queda/e2-efeitos/folha-base-gpu-gl.png`). `fluidez.mjs --roteiro`: PASSOU. Build, sem Theatre.js em `dist/`: PASSOU. Qps: NÃO TESTADO (máquina em uso).
        - **Pendências que a base nova deixa:** a bancada (`?bancada`) ainda só mostra as curvas de base, sem as do efeito; o borrão de movimento e o vento no corpo dele não entraram; a gravação dele ainda é a feita com o ar seguindo o giro de 270°.
    - **As mãos de volta sobre a queda nova (2026-12-14).** O Braga: "sim, traga as mãos".
        - **O encaixe pediu menos do que o assistente tinha dito.** A previsão era pela conta de ângulos: com ele preso à cidade, o corpo está de 50° a 95° longe do que tinha com o giro de 270° em 0,45, 0,65 e 0,71. Na imagem, lado a lado (`material/queda/e2-maos/folha-corpo-velho-novo.png`), as figuras servem como estão: elas chegam do alto e da esquerda, que na queda nova é de onde ele caiu, e caem sobre a frente dele, que está de costas para a queda. No quase (0,71) a palma fica por trás do tronco e das pernas, como ficava atrás dos ombros; em 0,85 e 0,88 a diferença de ângulo é de 8°. Nenhuma máscara foi refeita nem girada.
        - **O que precisou de acerto:**
            - **O clarão de 0,30 não mostrava a massa.** Ela é a figura do cerco, pequena e longe, presa ao grupo dele; com a câmera que acompanha, o grupo cresce 2,6 vezes na passagem, e a massa ia parar fora da tela. Agora ela não cresce com ele (`queda.js`): aparece no alto, à esquerda dele. As faixas pretas até a borda continuam (feio de propósito, desde a rodada 1).
            - **A lente depois do corte.** Ela reabria de 30° para 60° em 0,03 de rolagem, no escuro, para o portal. Sem o portal, e com as janelas ainda passando no escuro, isso aparecia como um salto: agora ela fica onde estava no corte e só reabre com o portal.
            - **A deriva da primeira mão** (a de 0,52): vinha reto de cima; vem agora pela direção da queda (`FIGURAS`, no roteiro).
        - **Como fica com a queda no relógio:** as figuras são presas a ele: balançam e afundam no quadro com ele, enquanto a cidade passa por todos. Eles caem com ele. As câmeras lentas do quase e do apagar seguram também a cidade (até um quarto da velocidade, com a rolagem parada). No silêncio, a cidade segue passando no escuro, com a brasa.
        - **Padrão:** "mãos: ligadas". "Desligadas (só a queda)" fica no `?debug`, para comparar.
        - **Conferido:** de 0 a 1 em 23 capturas, com os três clarões presos no pico, sem erro no console: PASSOU (`testes/queda/sessao4-e2-maos.jpg`). Reduzir movimento em 0,56, 0,71, 0,80, 0,85, 0,88 e 0,95 (as figuras ficam, nenhum clarão, a luz cai devagar, a brasa acende): PASSOU. Tela em pé (780 × 1688) em 0,56, 0,66, 0,85 e no clarão de 0,80: ele na faixa central: PASSOU; a mão do clarão de 0,80 passa das bordas, como na rodada 1. Rolando de 0,58 a 0,87 (7,7 e 6,4 unidades por segundo no painel), as figuras seguem com ele: PASSOU. `?webgl` igual ao WebGPU em 0,66, 0,85 e no clarão de 0,80 (claridade média a menos de 0,01): PASSOU (`testes/queda/sessao4-e2-maos-conferencias.jpg`). `fluidez.mjs --roteiro`: PASSOU; `fluidez.mjs`: as curvas dele passam, e a inclinação da chuva segue com os dois trancos de sempre (0,239 e 0,949). Build, sem Theatre.js em `dist/`: PASSOU. Os clarões disparando ao rolar (o limite de 3 golpes por segundo): NÃO TESTADO de novo; o código deles não mudou. Qps e vídeo de 0 a 1: NÃO TESTADO (máquina em uso).
        - **Feio de propósito ou por limite, para a E3:** a sombra é uma mancha; a troca da primeira figura pela segunda (0,62) é uma fusão à vista; no clarão 1 a massa tem faixas até a borda; não há acento na cena quando as mãos o agarram além do clarão (a queda não freia nem dá tranco); a bancada só mostra as curvas de base.
    - **O portão da E2 passou (2026-12-14).** O Braga, depois de rolar de 0 a 1 com as mãos de volta: "sim, passou".
        - **Conferido depois do sim:** os clarões disparando ao rolar. Devagar (de 0,22 a 0,90 em 9 s) e depressa (ida e volta em 1,2 s cada), o painel nunca passou de 3 golpes por segundo: PASSOU. O clarão de 0,80 aparece entre 0,805 e 0,822 em cinco passadas seguidas; numa passada longa ele só apareceu em 0,88, cerca de 1 s atrasado. A leitura do assistente, sem confirmar a causa: um relâmpago de fundo tinha acabado de cair, e a regra da vez (um relâmpago só começa a ESPERA do anterior) segurou o marcado. É comportamento de antes da sessão 4.
        - **Segue sem teste:** qps com a base nova e vídeo de 0 a 1 (máquina em uso); desenhar uma curva à mão na bancada.
        - **A limpeza do portão, que ficou para antes da E3** (feita no mesmo dia; ver adiante) (o que ficou no código só para comparar): o arranjo "fiel" das figuras e `public/queda/tom.webp`; o tom antigo (opção "tom"); o corpo "deitado até o fim" e "gira 270°"; "a cidade passa: sempre igual" e "não"; os efeitos "câmera acompanha", "chuva segue a queda" e "nenhum" sozinhos; a blocagem desligada; a viagem da câmera e o dolly zoom ("compensa"), sem uso. Cada item sai só se o Braga não quiser mais comparar com ele.
        - **O que a E2 deixa para a E3:** a queda dele gravada de novo, sem o ar do giro de 270° e com vento no corpo; um acento quando as mãos o agarram (hoje só há o clarão: a queda não freia nem dá tranco); a sombra de verdade no lugar da mancha; a troca da primeira figura pela segunda; as faixas da massa no clarão 1; o borrão de movimento, se couber no orçamento; a bancada com as curvas do efeito.
    - **A curva da câmera, corrigida depois do portão (2026-12-14).** O Braga, com uma captura em 0,436 (ele uma mancha achatada, a cidade uma massa na diagonal): "só uma correção, a câmera está fazendo uma curva muito estranha, corrija isso antes de passar".
        - **O que era:** três movimentos empilhados, em tempos diferentes. O olhar descia de 50° de baixo ao perfil (0,20 a 0,36), parava, e seguia até 40° de cima (0,50), para voltar ao perfil em 0,64. Por baixo, a órbita da base ia a 22° de 0,30 a 0,44 e voltava até 0,68, e andava mais depressa justo em 0,38, com o olhar parado. Por cima, a rua gira 90° do começo ao fim. Na tela: desce, para, vira de lado, desce de novo e volta desfazendo o que fez (`material/queda/e2-camera/folha-antes.png`).
        - **Por que o mergulho não cabia mais:** ele era de uma câmera parada no ar, vendo-o se afastar para baixo (a rodada 3). Desde a queda no relógio a cidade passa sem parar e a câmera cai com ele: uma câmera que cai ao lado dele não tem por que olhar para baixo e voltar.
        - **O que ficou:** um movimento só, numa direção só. O olhar sobe antes de ele aparecer (0,03 a 0,17), espera, desce com ele até o perfil (0,20 a 0,36) e fica de perfil até o fim; sem órbita. Daí em diante só a lente fecha (de 0,54) e a rua gira. As curvas até 0,36 não mudaram. De 0,42 a 0,54 ele volta a ser um corpo de perfil, e não uma mancha vista de cima, e a cidade é a mesma parede o tempo todo (`testes/queda/sessao4-e2-camera.jpg`). É o enquadramento em que o tom da E1 e as máscaras das mãos foram feitos.
        - **Para comparar:** a câmera de antes fica no `?debug`, em "efeito → os dois, com a câmera de antes (a curva)" (`ACOMPANHA_ANTES`, em `roteiro.js`). Entra na limpeza do portão.
        - **Conferido:** `fluidez.mjs --roteiro` (os cinco efeitos): PASSOU. Build, sem Theatre.js em `dist/`: PASSOU. Treze pontos de 0,18 a 0,66, antes e depois, sem erro no console: PASSOU. Rolando de 0,30 a 0,66 em 7 s (três capturas no meio do caminho): PASSOU. Tela em pé em 0,46 e 0,58: PASSOU. O movimento em si, rolando: é do olho do Braga. `?webgl`, reduzir movimento (que usa o plano aberto, sem estas curvas) e qps: NÃO TESTADO de novo.
        - **O que o Braga pode ajustar:** de onde a câmera o espera (50°), quando ela chega ao perfil (0,36; mais tarde, ela chega atrasada em relação a ele, que é maior em 0,32) e, se fizer falta, uma órbita lenta num sentido só, depois de o olhar pousar.
    - **A entrada dele, corrigida depois do portão (2026-12-14).** O Braga, depois de ver a câmera corrigida ("sim, sumiu"): "porém a câmera no começo pega o escolhido em uma posição não natural de queda, um erro de detalhe para consertar, ela pega ele totalmente em pé".
        - **O que era:** a gravação começa com ele na pose de pé (o corpo reto, as pernas juntas, os braços colados até 0,14, e só solto de todo em 0,30; `tools/ultima_luz_q3_queda.py`, `DE_PE`), e o tombo na tela vai de 0,11 a 0,33. Isso foi feito em 08/12 para o plano aberto, em que ele entra pequeno e tomba. Com a câmera que acompanha, ele entra mais cedo (0,16), maior, visto de baixo e bem na câmera lenta. Rolando é pior do que parado: o tombo segue o caminho amortecido da cidade e atrasa em relação à descida, então a uma tela por segundo ele entrava de pé na tela, na pose de pé, e só deitava perto de 0,24 (`testes/queda/sessao4-e2-entrada.jpg`, as duas linhas de cima).
        - **O que ficou:** o corpo anda adiantado ("adianta", em `ACOMPANHA`, `roteiro.js`): a gravação e o tombo ficam 0,24 de rolagem à frente até 0,265, e o adianto se desfaz em ritmo constante até 0,67. Quando ele aparece, a gravação já está em 0,40 (de costas, os braços e as pernas levados pelo ar) e o tombo acabou; a pose de pé e o tombo acontecem acima da tela. A descida dele na tela, a câmera e o tamanho não mudaram. De 0,67 em diante tudo está onde estava (as mãos do quase e do agarrar foram desenhadas para as poses de lá).
        - **Primeira tentativa, que não bastou:** 0,14 de adianto. Ele entrava em 0,30 da gravação, recém-solto: sem a pose de pé, mas ainda reto, com as pernas juntas. Os braços e os joelhos só sobem com o ar perto de 0,40.
        - **O custo:** de 0,265 a 0,67 a gravação anda a um quarto da rolagem (o mesmo piso das câmeras lentas), para devolver o adianto. O corpo se mexe mais devagar nesse trecho; o balanço e o fôlego da queda no relógio continuam.
        - **Conferido:** `fluidez.mjs --roteiro`, agora com o corpo adiantado (a gravação nunca para nem anda para trás; o tombo em relação à cidade): PASSOU. `fluidez.mjs` (o corpo): PASSOU, fora os dois trancos antigos da inclinação da chuva. Build, sem Theatre.js em `dist/`: PASSOU. A entrada parada em sete pontos e rolando a uma e a três telas por segundo, antes e depois, sem erro no console: PASSOU. De 0,50 a 0,66, com as mãos, igual a antes do adianto (`material/queda/e2-entrada/folha-meio.png`): PASSOU. Tela em pé, `?webgl` e qps: NÃO TESTADO de novo. Com reduzir movimento e fora da blocagem o adianto não vale (é do efeito).
        - **O Braga viu rolando (2026-12-14):** "sim, ficou natural".
        - **Fica para a E3:** visto de baixo, mesmo solto, ele ainda é um corpo quase reto, porque a pose da gravação foi feita para o perfil (os braços e os joelhos sobem no plano em que a câmera de baixo não vê). A gravação nova da queda dele, na E3, é que pode dar uma pose para esse ângulo.
    - **A limpeza do portão, feita (2026-12-14).** O Braga: "sim, pode limpar", à lista do que tinha ficado no código só para comparar.
        - **O que saiu:** o arranjo "fiel" das figuras e `public/queda/tom.webp` (guardado em `material/queda/guardados-2026-12-14/`); o tom antigo, com o material e a luz pontual dele na cidade; a blocagem desligada; os efeitos (a câmera de base com o olhar e a órbita, "câmera acompanha" e "chuva segue a queda" sozinhos, "nenhum" e "os dois, como antes"); o corpo "deitado até o fim" e "gira 270°"; a queda "sempre igual" e parada; a viagem de câmera e o dolly zoom. No painel `?debug` ficaram só as opções de teste: clarão, escolhido, luz dele, mãos e tamanho.
        - **O que ficou:** um roteiro só (`src/render/queda/roteiro.js`: `LENTE`, `ARCO`, `PASSAGEM`, `ADIANTA`, as câmeras lentas, as figuras, os clarões, o apagar, a brasa, a sombra e `QUEDA_VIVA`), e a cena (`src/render/scenes/queda.js`) sem ramificação de comparação: 465 linhas a menos em 12 arquivos. O que só vale com reduzir movimento continua (a câmera parada, sem câmera lenta, sem a queda no relógio, sem clarão nem pulsos). Tudo o que saiu está na tag `queda-e2` e no commit `0f65e37`.
        - **A bancada** (`?bancada`) passou a mostrar as curvas do roteiro de hoje (lente, arco e passagem; antes mostrava o olhar e a órbita da câmera de base, que já não valiam): a pendência "a bancada com as curvas do efeito" fica resolvida. Conferido em cinco pontos: os valores dela batem com os do roteiro.
        - **Ferramentas:** `fluidez.mjs --roteiro` confere o roteiro único; `qps-queda.mjs` perdeu o modo "tom" (comparava o tom antigo); `queda_tom_mascaras.py` só gera as máscaras do sino.
        - **Conferido (o site igual a antes da limpeza):** 9 pontos de 0,10 a 0,95, os três clarões presos no pico e 9 pontos com reduzir movimento, antes e depois, lado a lado: a mesma composição, e a claridade média igual até a segunda casa (o resto é a chuva e o ruído de TV, que mudam a cada quadro): PASSOU. Build, sem Theatre.js em `dist/`, e sem `tom.webp` em `dist/queda/`: PASSOU. `fluidez.mjs --roteiro`: PASSOU; `fluidez.mjs` (o corpo): só os dois trancos antigos da inclinação da chuva. Rolando devagar e depressa, ida e volta: no máximo 3 golpes por segundo: PASSOU. Tela em pé em 0,22, 0,47, 0,66 e 0,85: ele na faixa central: PASSOU. `?webgl` em 0,22, 0,47, 0,66, 0,85 e no clarão de 0,80, igual ao WebGPU: PASSOU. Sem erro no console no carregamento final (durante a edição, com um arquivo pela metade, a página recarregou sozinha duas vezes com erro). Qps e vídeo de 0 a 1: NÃO TESTADO (máquina em uso).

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

#### Andamento da E3.1 · A passagem (2026-12-14)

**O que a base tem de errado para a passagem, visto no site e no Blender:**

- **O ar da gravação gira sozinho.** Na v7 o ar seguia o giro de 270° dele na tela. O giro saiu na E2 (ele fica preso à cidade, de costas para onde cai), e a gravação ficou com o ar vindo da cabeça, do peito e dos pés em trechos em que, na tela, ele cai de costas.
- **A pose de pé e o tombo estão na gravação, mas não na tela.** O site adianta a gravação 0,24 para escondê-los (`ADIANTA`, no roteiro) e, por isso, de 0,265 a 0,67 o corpo toca a cerca de metade da rolagem (0,48 em média; 0,25 no ponto mais lento).
- **De perto e de baixo, ele é uma tábua.** O tronco e as pernas numa linha só. A pose da F1 foi feita para ser vista de cima e pequena; a câmera da passagem o vê de baixo (0,17 a 0,30) e de perfil, 2,6 vezes maior (0,32).

**Passo 1, a imagem parada (feito; espera o Braga).** Duas gravações de teste, pela mesma física da v7 (`tools/queda_e3_ele.py`, que lê `tools/ultima_luz_q3_queda.py` sem mexer nele; roda no Blender sem abrir janela, em meio minuto):

| | O que muda | Serenidade | Tranco | Penetração |
| --- | --- | --- | --- | --- |
| A · o ar das costas | O ar vem sempre das costas; a gravação já começa com ele caindo (sem a pose de pé); a pose é a da F1 | Passa, menos a mão direita num trecho: 0,63 m/s em 0,43 (o teto é 0,60) | 3,1 no máximo (a v7 passou com 4,1) | Nenhuma |
| B · em arco | O mesmo da A, e a pose de partida das molas muda: o quadril é o ponto mais baixo, as pernas sobem quase retas (26° e 16° acima do corpo), os braços abrem para os lados e sobem pouco (17° e 7°) | Passa em todas as pontas (mãos até 0,53 m/s, pés até 0,33) | 3,4 no máximo | Nenhuma |

A B parte de como um corpo sem tônus cai de costas: o tronco, mais pesado, vai na frente, e os membros ficam para trás, levados pelo ar. De baixo ele deixa de ser um retângulo e vira uma pessoa de braços abertos. A primeira B tinha os braços 31° e 19° acima do corpo: com o ar, o antebraço direito ia quase à vertical e, de perfil, ele parecia estender a mão (o erro da F1); os braços baixaram antes de a prancha ser montada ([[Tentativas]]).

No site, as duas entram como `public/queda/escolhido-e3.glb` e `escolhido-e3-arco.glb` (366 e 363 KB), só baixadas com `?debug`, na opção "escolhido": "E3, teste A" e "E3, teste B". Com elas a gravação não se adianta (só o tombo dele na tela). A prancha: `testes/queda/sessao4-e3-1-pose.jpg`; as folhas de trabalho, em `material/queda/e3-1-passagem/`.

Conferido: build e nada de `@theatre` em `dist/` PASSOU; a checagem de fluidez do roteiro PASSOU (o roteiro não mudou); as 18 capturas (três versões, seis pontos) sem erro no console PASSOU. NÃO TESTADO: as duas de teste rolando; tela em pé e `?webgl` com elas; os qps.

**Passo 1, a resposta:** o Braga escolheu a B ("a B, em arco").

**Passos 2 e 3, a tira e o site (feitos; espera o Braga rolar).** A prancha `testes/queda/sessao4-e3-1-b.jpg`:

- **A tira da queda inteira** (12 quadros, de 0,16 a 0,89, de perfil e de baixo, no Blender): o arco se mantém do começo ao fim, com os braços e as pernas mudando devagar. Em dois momentos (perto de 0,69 e de 0,89) o antebraço direito sobe mais que no resto; fica anotado para o olho do Braga.
- **Rolando a uma tela por segundo** (cinco pontos, de 0,18 a 0,34, sem as mãos): ele entra já deitado e em arco, como a v7 entra hoje; a pose de pé não volta.
- **Com as mãos** (dez pontos, de 0,18 a 0,88): as figuras servem na B como servem na v7. Ligadas e olhadas, sem conta.
- **Reduzir movimento** (quatro pontos: fica o primeiro quadro, que é o arco), **reserva WebGL** (quatro pontos) e **tela em pé** (quatro pontos, ele na faixa central): PASSOU.
- Build e nada de `@theatre` em `dist/`, checagem de fluidez do roteiro, nenhum erro no console: PASSOU. Qps: NÃO TESTADO (máquina em uso).

Com a B a gravação anda junto com a rolagem do começo ao fim (3 s de física a cada tela), sem o adianto: de 0,265 a 0,67 o corpo dela se mexe cerca de 2 vezes mais por tela do que a v7 se mexe hoje. Se a B ganhar rolando, ela vira `public/queda/escolhido.glb`, o `ADIANTA` da gravação sai do roteiro e as duas de teste saem de `public/queda`.

**Passo 4, a resposta:** o Braga rolou com a B ao lado da v7: "sim, a B ganha".

**A troca (2026-12-14, feita):**

- `public/queda/escolhido.glb` é a B (363 KB; a v7 tinha 360). A v7 fica no Git (tag `queda-e2` e commits até `3a95dc6`) e em `material/queda/guardados-2026-12-14/escolhido-v7.glb`; as duas de teste, em `material/queda/e3-1-passagem/glb-de-teste/`.
- No roteiro, o `ADIANTA` (com a rampa que o desfazia até 0,67) virou `TOMBO_ADIANTADO`, um número só: a gravação já começa com ele caindo e anda com o mundo; o tombo dele na tela continua acabando acima da tela, para ele entrar de costas. A checagem de fluidez confere isso (`conferirTombo`) no lugar do ritmo da gravação adiantada.
- `tools/gerar_escolhido.mjs` sem argumentos gera a gravação do site a partir da B (`material/queda/e3-1-passagem/escolhido-bruto-arco.glb`); conferido: sai igual, byte a byte, ao arquivo que o Braga viu.
- A opção "escolhido" do `?debug` voltou a ter só "3D" e "atlas".

Conferido depois da troca: o site sem opção nenhuma em cinco pontos com as mãos, rolando a uma tela por segundo em quatro pontos (ele entra deitado e em arco) e com reduzir movimento em dois: PASSOU, sem erro no console (`material/queda/e3-1-passagem/site-depois-da-troca.png`). Build, nada de `@theatre` em `dist/`, `dist/queda` sem os arquivos de teste, checagem de fluidez do roteiro: PASSOU. A checagem do corpo segue com os dois trancos antigos da inclinação da chuva (0,239 e 0,949). NÃO TESTADO de novo depois da troca: tela em pé e `?webgl` (passaram com o teste B, que é o mesmo arquivo); qps e vídeo de 0 a 1 (máquina em uso). Três peças ficam para depois dessa, cada uma com a sua comparação: o corpo vivo com a rolagem parada (membros e sobretudo ao vento no relógio), o quanto ele chega perto (hoje, 2,6 vezes em 0,32) e os riscos de luz horizontais, que de perto ficam mais largos que ele. As gravações que perderem saem de `public/queda` no portão do bloco.

#### A proposta do corpo vivo (E3.1, 2026-12-14; espera o Braga)

**Como é hoje.** O instante da gravação dele é a posição da rolagem: uma tela são 3 s de física. Com a rolagem parada a gravação oscila 0,12 s para cada lado e o corpo inteiro balança poucos graus: os braços, as pernas e o sobretudo ficam, na prática, parados (as mãos andam uns 2 cm para cada lado, pela velocidade média medida). Rolando a uma tela por segundo, a física toca 3 vezes mais rápido que o tempo real. A cidade e a chuva, desde a E2, fazem o contrário: andam sozinhas, devagar, e a rolagem acelera.

**A. A gravação dele anda no relógio, no ritmo da queda (a recomendada).** A gravação da E3 não tem história dentro: são 24 s da mesma queda, sem pose de pé, sem tombo, sem o agarrar. Ela não precisa estar presa à rolagem.

- **O que se vê:** parado, ele continua caindo em câmera lenta, com braços, pernas, sobretudo e dedos se mexendo devagar (a 0,3 do tempo real: em 3 s as mãos andam perto de 18 cm). Rolando a uma tela por segundo, o corpo anda perto do tempo real; rolando depressa, até 1,7 vez, e não 3 ou mais como hoje. Rolando para cima, anda para trás, como a cidade e a chuva. Dentro das três câmeras lentas, mais devagar ainda, com um piso para não congelar.
- **O laço:** a gravação vira um laço sem emenda, de uns 19 s (saem os 3 s do começo, em que o ar entra, e as pontas se fundem em 2 s, no gerador do GLB). A emenda passa pela medida de tranco antes de ir ao site.
- **Custo:** nenhum arquivo novo (o mesmo GLB, um pouco menor), nenhum custo de qps, umas 30 linhas na cena e 40 no gerador. Com reduzir movimento, fica o primeiro quadro e nada anda, como hoje.
- **O que muda na regra:** a regra fixa diz que a pose dele é função do progresso, e que no relógio anda "o balanço dele". Com a A, a pose dos membros num ponto da rolagem deixa de ser sempre a mesma, como já acontece com a chuva. O que conta a história continua na rolagem: onde ele está, o tombo, a luz, a câmera, as mãos, e as poses de história que vierem (a reação ao ser agarrado em 0,80, da E3.2, entra como um clipe preso à rolagem, por cima da queda).
- **Riscos:** a emenda do laço; a física tocada para trás quando se rola para cima; as capturas de comparação passam a precisar do relógio fixo.

**B. Uma camada de vento por cima.** A gravação segue presa à rolagem e uma segunda gravação, em laço, soma o balanço dos membros no relógio. Custa um arquivo a mais (estimo de 150 a 300 KB), a mistura de duas camadas na cena e duas coisas para afinar. E a camada de baixo não traz nada que a de cima não tenha, porque a gravação não tem história.

**C. Vento por fórmula no site** (ruído e pêndulos nos ossos). Nenhum arquivo, mas é atuação por fórmula, que já saiu mecânica ([[Erros que não se repetem]]), e de perto o corpo dele é o assunto do plano.

**D. Fica como está.**

Se for a A: ela entra no `?debug` ao lado da de hoje ("corpo: na rolagem" e "corpo: no relógio"), com o ritmo parado em dois ou três valores para o Braga escolher rolando; só vira o padrão se ganhar.

**A resposta:** "sim, vá de A" (2026-12-14).

**A A montada (2026-12-14; espera o Braga rolar).**

- **O laço:** `node tools/gerar_escolhido.mjs <entrada> <saída> --laco` corta os 3 s do começo e funde os 2 s do fim com os 2 s do começo do laço: 19 s, sem emenda. A medida da emenda (o salto de velocidade angular nela contra o maior salto no resto, trilha a trilha): a pior é `DEF-spine.004`, com 2,1 °/s na emenda contra 2,6 °/s no resto. PASSA. O arquivo de teste: `public/queda/escolhido-laco.glb` (326 KB), só baixado com `?debug`.
- **O ritmo** (`QUEDA_VIVA.corpo`, no roteiro): parado, 0,2, 0,3 ou 0,45 vez o tempo real (a opção do painel); a rolagem soma 0,75 a cada tela por segundo; tetos de 1,7 para a frente e 1,2 para trás; nas câmeras lentas do roteiro o corpo anda até 0,625 do ritmo, e na recuperação delas, até 1,3. Arranca depressa e freia devagar, como a queda.
- **Lido no painel, com "no relógio (0,3)":** parado, 0,30; rolando a uma tela por segundo, 1,06; rolando para cima a uma tela por segundo, -0,45; de volta ao repouso em cerca de 1,5 s; com reduzir movimento, 0 (e dois quadros a 2 s iguais em todos os pixels).
- **Na tela, parado em 0,32:** em 3 s o braço direito sobe e o sobretudo abre; na de hoje o corpo fica igual. Com as mãos, em 0,58, 0,71 e 0,85, as figuras servem como servem hoje.
- Build e nada de `@theatre` em `dist/`, checagem de fluidez do roteiro, nenhum erro no console: PASSOU. NÃO TESTADO: a emenda vista no site (são 19 s de laço; só a medida passou), tela em pé e `?webgl` com o corpo no relógio, e os qps (máquina em uso).

Se um ritmo ganhar: o laço vira `public/queda/escolhido.glb`, a opção e o arquivo de teste saem, o "fôlego" (a oscilação de 0,12 s) sai do roteiro, e a regra fixa da queda ganha a frase: no relógio andam também os membros e o sobretudo dele; a história (onde ele está, a luz, a câmera, as mãos e as poses de história) segue na rolagem.

**A resposta, rolando:** "o de 0,3" (2026-12-14).

**A troca (2026-12-14, feita):**

- `public/queda/escolhido.glb` é o laço (326 KB; a gravação inteira tinha 363). `tools/gerar_escolhido.mjs` gera o laço por padrão e falha se a emenda não passar; com `--inteira`, a gravação como veio do Blender. Conferido: sem argumentos, sai igual, byte a byte, ao laço que o Braga viu.
- No roteiro, `QUEDA_VIVA.corpo.parado` é 0,3 e o "fôlego" saiu. Na cena, o instante da gravação vem do relógio (`viva.gravacao`), e a faixa `GRAVACAO` da rolagem não é mais usada pelo site (segue em `queda-coreografia.js` para a checagem de fluidez gravar `coreografia.json`).
- A opção "corpo dele" e o arquivo de teste saíram; o painel `?debug` continua mostrando o ritmo do corpo ao lado da velocidade da queda.
- A regra fixa (`regras/queda.md` e a cópia dela neste plano) e o arquivo de regras dizem o mesmo.

Conferido depois da troca, sem opção nenhuma: parado em 0,32, o corpo muda em 3 s (15% dos pixels do recorte dele) e o painel marca 0,37 (0,3 vez a recuperação da câmera lenta da passagem); com as mãos em 0,66 e 0,85; com reduzir movimento, ritmo 0 e dois quadros iguais em todos os pixels: PASSOU, sem erro no console (`material/queda/e3-1-passagem/corpo-vivo-depois-da-troca.png`). Build, nada de `@theatre` em `dist/`, `dist/queda` sem arquivo de teste, checagem de fluidez do roteiro: PASSOU. NÃO TESTADO: a emenda do laço vista no site, tela em pé e `?webgl` depois da troca, e os qps (máquina em uso).

#### Os riscos de luz que não existiam, e o tamanho dele (E3.1, 2026-12-14)

**Os riscos.** O assistente listou como peça do bloco "os riscos de luz horizontais, que de perto ficam mais largos que ele". Ao montar a prancha, foi atrás da origem, desligando uma coisa de cada vez: com os raios dele em zero, os riscos continuavam; sem o passo de brilho, sumiam; e, com a janela do navegador em 16:9, sumiam também, com o brilho ligado. A causa era a captura: `__medicao.capturar` com largura e altura redimensionava os alvos das cenas, mas não o renderer, e o brilho (o bloom do three) mede os alvos dele pelo tamanho do renderer. O painel do navegador do assistente estava com 369 × 891; a captura, em 16:9; o halo saía esticado 4,5 vezes para os lados.

- **No site o visitante nunca viu os riscos.** O brilho em volta dele é um halo macio, igual em todas as direções (`material/queda/e3-1-passagem/riscos-janela.png` e `captura-corrigida.png`).
- **A correção:** a captura em tamanho pedido põe o renderer nesse tamanho e o devolve depois (`tamanhoDaCaptura`, em `src/render/app.js`; vale também para o banco de comparação). Conferido: com a janela estreita, a captura sai igual à da janela em 16:9.
- **O que isso atinge:** as pranchas que o assistente fez na E2 e na E3 até aqui têm esse brilho horizontal a mais (as de `testes/queda/sessao4-e2-*` e `sessao4-e3-1-pose`, `-b` e `-corpo-vivo-site`). As escolhas do Braga foram feitas rolando o site de verdade, e valem. Fica para conferir de novo, com a captura corrigida: as três capturas do tom da E1 contra as pranchas (a claridade perto dele pode ter sido medida com o brilho esticado).

**O tamanho dele na passagem (espera o Braga).** A prancha `testes/queda/sessao4-e3-1-tamanho.jpg`: no site, parado em 0,22, 0,26, 0,32 e 0,38, sem as mãos, com o pico da passagem em 2,6 (hoje), 3,4 e 4,2 vezes (o resto da curva `PASSAGEM` na mesma proporção). O que se vê:

- Em 0,32, medido na captura de 1280 × 720: com 2,6 ele ocupa 22% da largura e fica a 109 px do alto do quadro; com 3,4, 27% e 80 px; com 4,2, 33% e 47 px, com os pés rentes à borda de cima.
- Em 0,22 e 0,26 ele entra pelo alto e aparece cortado em todos os tamanhos: maior, só corta mais.
- Passar de 4,2 pede mais que tamanho: ele teria de passar mais baixo no quadro, e isso é a descida dele (a história), não só a escala.

A recomendação do assistente: 3,4, o maior que ainda deixa folga no alto do quadro no ponto mais perto. Depois da escolha, o tamanho entra no `?debug` ao lado do de hoje, para o Braga ver rolando.

**A resposta:** "3,4 vezes" (2026-12-14).

**O 3,4 no site (2026-12-14; espera o Braga rolar).** Opção "passagem" do `?debug`: "até 2,6× (hoje)" e "até 3,4× (em teste)" (`PASSAGEM_EM_TESTE`, no roteiro). A prancha: `testes/queda/sessao4-e3-1-tamanho-site.jpg`.

- **Checagem de fluidez da curva** (a mesma conta da ferramenta): PASSA, com pico de 26 vezes por rolagem (a de hoje, 17).
- **Rolando a uma tela por segundo** (perto de 0,24, 0,30 e 0,34), **o clarão de 0,30 preso no pico** (a massa não cresce com ele) e **as mãos em 0,45 e 0,50** (onde a passagem ainda não voltou a 1): PASSOU, lado a lado com o de hoje.
- **Tela em pé: FALHOU, e foi corrigido.** Com 3,4 ele passava das duas bordas (em 780 × 1688). Deitado, ele ocupa da largura perto de 0,146 vezes o tamanho, dividido pelo formato da tela; o pico agora é limitado a 5,65 vezes o formato (`PASSAGEM_POR_FORMATO`), e a curva inteira encolhe na mesma proporção, sem patamar. Em pé o pico fica em 2,6, o de hoje (medido: 68% da largura com o limite, 69% hoje); deitada, o limite não atua. O de hoje não muda em nenhum formato testado.
- Build, nada de `@theatre` em `dist/`, checagem de fluidez do roteiro, nenhum erro no console: PASSOU. NÃO TESTADO: `?webgl` com o 3,4, e os qps (máquina em uso).

**A resposta, rolando:** "sim, fica em 3,4" (2026-12-14).

**A troca (2026-12-14, feita):** `PASSAGEM` tem o pico em 3,4 no roteiro; `PASSAGEM_EM_TESTE` e a opção "passagem" do `?debug` saíram; o limite pela largura (`PASSAGEM_POR_FORMATO`) ficou. Build, nada de `@theatre` em `dist/` e checagem de fluidez do roteiro (o tamanho na passagem com pico de 26 vezes por rolagem): PASSOU.

#### O portão do bloco E3.1 passou (2026-12-14)

O Braga rolou a passagem no site, sem `?debug`, e respondeu "sim, passou" às duas perguntas do portão: de perto ele cai sereno e com peso, e a passagem lê como câmera lenta.

**O que o bloco deixou no site:** a gravação dele em arco, com o ar das costas, num laço de 19 s que anda no relógio (0,3 do tempo real com a rolagem parada); o pico da passagem em 3,4, limitado pela largura na tela em pé; o tombo adiantado no lugar do adianto da gravação. E, nas ferramentas: `tools/queda_e3_ele.py`, o laço no gerador do GLB e a captura que não estica mais o brilho.

**Conferido depois do portão** (`material/queda/e3-1-passagem/tom-e-webgl-depois.png`):

- O site sem opção nenhuma em 0,32, com o tamanho novo: PASSOU.
- A reserva `?webgl` em 0,24, 0,32 e 0,66, sem erro no console: PASSOU (ele no tamanho novo, o halo macio, as mãos).
- O peso: `public/queda` soma 428 KB (o teto do requisito R9 é 4 MB), sem arquivo de teste.
- **O tom contra as pranchas, com a captura corrigida: mais claro em dois pontos.**

| Ponto | Prancha: perto · meio · longe | Site hoje | Site na E1 (aprovado) |
| --- | --- | --- | --- |
| 0,45 | 0,47 · 0,19 · 0,06 | 0,56 · 0,28 · 0,08 | 0,51 · 0,20 · 0,07 |
| 0,65 | 0,48 · 0,18 · 0,05 | 0,45 · 0,23 · 0,07 | 0,46 · 0,21 · 0,06 |
| 0,85 | 0,11 · 0,06 · 0,01 | 0,21 · 0,14 · 0,05 | 0,16 · 0,11 · 0,04 |

Não dá para separar aqui o que é da captura (as da E1 podem ter sido medidas com o brilho esticado) do que mudou no site desde então (a câmera e a lente da E2, as mãos seguradas, o tamanho dele em 0,45). O que a imagem mostra hoje: em 0,45 o claro em volta dele é mais largo que a bola da prancha, e em 0,85 a cidade ainda se vê onde a prancha é quase preta. Os dois trechos são refeitos nos blocos seguintes (0,85 no E3.2, o apagar; 0,45 no E3.3, a ameaça): o tom volta à prancha dentro deles, e o requisito R2 se fecha na E4.

- NÃO TESTADO: qps com a base nova e o vídeo de 0 a 1 (a máquina segue em uso); a emenda do laço vista no site.

#### Andamento da E3.2 · O clímax e o apagar (2026-12-14)

**Passo 1, a imagem parada (feito; espera o Braga).** A prancha `testes/queda/sessao4-e3-2-agarrar-e-apagar.jpg`, em três partes. As capturas são do site, com a captura corrigida e a posição da rolagem conferida a cada uma.

**1 · O agarrar (o clarão de 0,80).** A imagem aprovada da F2c ao lado do site hoje. O que difere:

- Na aprovada ele é pequeno e está na palma: o que se vê é a mão preta e a luz verde dentro dela. No site ele está 3 vezes maior desde 06/12 e cresce mais com a lente fechada da E2, enquanto a mão sai na medida da aprovada: em relação à mão, ele é perto de 4,5 vezes maior.
- No site ele está em pé (a E2 o prendeu à cidade), ao lado da palma e por cima do preto, sem o halo (o brilho apaga no clarão).
- Antes e depois do clarão (0,78 e 0,82) as mãos estão na mesma escala do clarão.

**2 · O apagar (0,82 a 0,89).** A prancha aprovada de 0,85, o site hoje e uma proposta de tom, feita só com os ajustes do painel (`ajusteTom`), sem programar nada:

| | 0,82 | 0,85 | 0,875 | 0,888 |
| --- | --- | --- | --- | --- |
| A luz dele na cidade | 0,2 | 0 | 0 | 0 |
| A luz pintada (o halo atrás das mãos) | 0,2 | 0,12 | 0,1 | 0,07 |
| O raio do halo (alturas de tela) | 0,14 | 0,2 | 0,2 | 0,2 |
| Os raios | 0,9 | 0,55 | 0,4 | 0,25 |
| O brilho do corpo dele | 0,8 | 0,7 | 0,5 | 0,3 |

Hoje, em 0,85: a luz na cidade 0,5, a pintada 0,3, os raios 1,4 e o corpo 0,8. A claridade em 0,85 (perto · meio · longe): prancha 0,11 · 0,06 · 0,01; hoje 0,22 · 0,13 · 0,06; proposta 0,17 · 0,09 · 0,04.

- A primeira proposta apagava também o halo e batia com a prancha no número (0,10 · 0,06 · 0,03), mas de 0,875 em diante as mãos sumiam no escuro: mão preta sobre cidade apagada não se lê, a lição da E1. A que ficou mantém o halo, mais largo, e as mãos se leem até o último pulso.
- Longe dele o site segue um pouco acima da prancha: a chuva, as janelas e o preto do filtro de TV (o limite já conhecido da E1).

**3 · Ele depois de agarrado.** Um estudo no Blender (`tools/queda_e3_ele.py`, variante "pendurado"): agarrado, a queda dele para; o ar que levava os membros para trás some e o peso os puxa para onde ele caía. A pose de partida é a do arco; a física troca o vento por um peso de 3 m/s² (menos que 9,8, para os membros não baterem no batente das juntas). Em 1 s os braços e as pernas pendem; a 4 s está assentado. Sem penetração; o tranco máximo foi 7,3 (o arco tem 3,4), que é a própria queda dos membros e ainda não foi alisado. É estudo de pose: não entrou no site.

**Três coisas que a prancha mostra e pedem decisão:**

- De 0,875 em diante a mão não fecha sobre ele: ele aparece inteiro ao lado dela. As mãos do sino foram posadas em volta de um corpo 3 vezes menor, e a figura de 0,85 só encolhe.
- O clarão do agarrar não é mais a imagem aprovada (ele cresceu e ficou em pé).
- A pose dele pendendo muda o que sobra à vista: em pé na tela, os braços e as pernas pendem para a direita, o lado para onde a chuva cai.

**A resposta:** "sim, é esse o rumo" (2026-12-14).

**Peça 1, o tom do apagar (2026-12-14; espera o Braga rolar).** Opção "apagar" do `?debug`: "o tom de hoje" e "no escuro da prancha (em teste)" (`TOM_ESCURO`, em `scenes/queda.js`). De 0,80 em diante a luz dele na cidade vai a zero em 0,85, a luz pintada cai e abre (o halo atrás das mãos), e os raios e o brilho do corpo caem até o último pulso. Os pulsos e o corte continuam multiplicando tudo. A prancha: `testes/queda/sessao4-e3-2-tom-site.jpg`.

- Até 0,80 o tom em teste é o de hoje: a maior diferença entre as curvas é de 2 × 10⁻¹⁶ (a conta), e a captura de 0,79 mostra o mesmo quadro.
- Em 0,85 (perto · meio · longe): prancha 0,11 · 0,06 · 0,01; hoje 0,21 · 0,14 · 0,05; em teste 0,14 · 0,09 · 0,03. As mãos se leem até 0,875 e ainda se adivinham em 0,888, no fundo do último pulso.
- Com reduzir movimento, em 0,87: o tom em teste vale, sem os pulsos (a luz cai devagar): PASSOU.
- Build e nada de `@theatre` em `dist/`: PASSOU. A cada captura a posição da rolagem foi conferida (numa rodada anterior a página tinha sido rolada no meio das capturas, e os quadros saíram de outros pontos). NÃO TESTADO: `?webgl` com o tom em teste; qps.

**A resposta, rolando:** "sim, ganha" (2026-12-14).

**A troca (2026-12-14, feita):** as curvas do apagar entraram em `TOM` (`scenes/queda.js`): cada uma ganhou a chave de 0,80 com o valor que tinha lá e segue pelas chaves novas; o raio da luz pintada virou curva; `TOM_ESCURO` e a opção "apagar" saíram. Até 0,80 o tom é o de antes (a chave do brilho do corpo foi arredondada de 0,8909 para 0,891).

Conferido depois da troca, sem opção nenhuma (`material/queda/e3-2-apagar/tom-depois-da-troca.png`): 0,79, 0,85 e 0,875 no site e 0,85 e 0,875 na reserva `?webgl`: PASSOU, sem erro novo no console. A claridade em 0,85: 0,17 · 0,10 · 0,04 no WebGPU e 0,14 · 0,09 · 0,03 no WebGL (a diferença entre as duas é do balanço dele e da chuva, que andam no relógio). Build e nada de `@theatre` em `dist/`: PASSOU. NÃO TESTADO: qps.

Uma observação: o console guardava, de um carregamento anterior da página, erros do WebGPU ao desmontar a cena e um "captura: Cannot read properties of undefined" (uma captura pedida enquanto a janela era redimensionada). Não se repetiram nos carregamentos seguintes; ficam anotados para a captura corrigida.

**Peça 2, ele pendendo depois de agarrado: a tira de quadros (2026-12-14; espera o Braga).** `tools/queda_e3_ele.py`, variantes "agarrado" e "agarrado-pes": ele cai em arco no ar de sempre e, no quadro do agarrar, o vento e as rajadas vão a zero e um peso entra aos poucos (18 quadros, 0,6 s), sem degrau. A prancha: `testes/queda/sessao4-e3-2-agarrado-tira.jpg`, com as duas tiras viradas como na tela em 0,82 (a cabeça para cima).

- **Três rodadas de física na leitura A** (o peso para onde ele caía), medidas nas pontas: com peso 3,0 as mãos iam a 1,35 m/s e os pés a 2,0; com 2,0, mãos a 0,94 e o pico no meio da queda, mas os pés ainda paravam de uma vez no batente do quadril (pico a 72%); com o limite das pernas aberto, todos os picos entre 49% e 63%. **As curvas passaram e a imagem reprovou:** virada como na tela, a A põe os braços esticados na horizontal e uma perna chutada para trás. Os membros dobram para onde um corpo não dobra (o ombro e o quadril para trás), e de pé na tela ele parece estender os braços, o erro da F1. O assistente mediu antes de olhar ([[Erros que não se repetem]]).
- **A leitura B** (o peso para os pés): pendurado pelas mãos deles, os membros pendem ao longo do corpo, como quem é erguido pelo tronco. As juntas ficam nos limites de sempre: o braço desce para o lado do corpo, a perna só estica, a cabeça cai para a frente. Mãos até 0,72 m/s, pés até 0,44, picos entre 52% e 60% (a cabeça, a 33%, um pouco antes da faixa); sem penetração.
- A recomendação do assistente: a B. Ela se lê de relance como um corpo sem tônus segurado no ar, e não pede nada que o corpo não faça. Na ficção o peso dela aponta para os pés, e não para onde a chuva cai; na tela, é o que o olho espera de um corpo em pé.

**A resposta:** "a B, para os pés" (2026-12-14).

**A B no site (2026-12-14; espera o Braga rolar).** Opção "agarrado" do `?debug`: "como hoje (segue no ar)", "pende, na rolagem", "pende, no relógio" e "pende, no relógio, com o tranco". A prancha: `testes/queda/sessao4-e3-2-agarrado-site.jpg`.

- **O clipe:** `public/queda/escolhido-agarrado.glb` (199 KB, só baixado com `?debug`), 5 s cortados da gravação "agarrado-pes", do quadro em que as mãos o seguram até os membros assentarem (`tools/gerar_escolhido.mjs --trecho=90,240`).
- **A mistura:** as duas gravações tocam no mesmo esqueleto, cada uma no seu instante, e se misturam por peso (`criarEscolhido3d`, em `scenes/queda.js`): o laço da queda segue no relógio, e de 0,80 em diante o clipe entra por cima. Os números estão em `AGARRADO`, no roteiro.
- **Na rolagem:** o clipe anda com a posição da rolagem, 3 s por tela, e entra em 0,012 de rolagem. É o que a regra fixa pede de uma pose de história. Parar a rolagem no meio da queda dos membros os deixa parados no ar.
- **No relógio:** ao cruzar 0,80 o clipe toca uma vez, no tempo real, como os clarões; voltando para antes de 0,80, desfaz-se 2,5 vezes mais depressa. O peso de uma queda é o tempo dela, e a rolagem o estica ou o encolhe. **É exceção nova à regra** (hoje só os clarões e a queda no relógio andam sozinhos): só entra com o sim do Braga.
- **O tranco:** no instante em que o seguram, o quadro dele e das mãos leva um empurrão numa mola (2,6 Hz): afunda um pouco e volta com sobra.
- **Com reduzir movimento:** a pose assentada entra em fusão em volta de 0,80, sem tocar o clipe e sem tranco.
- **O que se vê:** a mão cobre quase todo o corpo dele de 0,80 em diante. A diferença à vista é nas pernas: hoje saem em ângulo debaixo da palma (o arco); pendendo, descem retas.
- Conferido, com a posição da rolagem checada a cada captura: "na rolagem" em 0,78 (antes: igual a hoje), 0,815 e 0,85; "no relógio, com o tranco" antes de cruzar e a 0,3 s, 2,4 s e 3,8 s depois, e a volta para antes de 0,80: PASSOU, sem erro novo no console. Build, nada de `@theatre` em `dist/`, checagem de fluidez do roteiro: PASSOU. NÃO TESTADO: o tranco visto em movimento (não aparece em quadro parado), reduzir movimento e `?webgl` com o clipe, e os qps.

**A resposta, rolando:** "pende, no relógio" (2026-12-14), o modo sem o tranco.

**A troca (2026-12-14, feita):**

- `public/queda/escolhido-agarrado.glb` (199 KB) passou a ser baixado por todos, e não só com `?debug`. Traz as malhas junto, que a cena não usa (só as trilhas): enxugar o arquivo fica para o acabamento. `public/queda` soma 627 KB (o teto do R9 é 4 MB).
- No roteiro, `AGARRADO` ficou só com o modo escolhido: o ponto (0,80), os tempos da mistura com o laço, a volta e a fusão com reduzir movimento. O modo preso à rolagem e o tranco saíram do código; a opção "agarrado" saiu do `?debug`.
- **A regra fixa mudou** (`regras/queda.md`, a cópia neste plano e o arquivo de regras): no relógio anda também a reação dele ao ser agarrado, que dispara ao cruzar 0,80 e toca uma vez, como um clarão.

Conferido depois da troca, sem opção nenhuma (`material/queda/e3-2-apagar/agarrado-depois-da-troca.png`): antes de 0,80 ele segue em arco; 3,5 s depois de cruzar, em 0,85, as pernas pendem retas debaixo da palma; com reduzir movimento, em 0,79 e 0,83, a pose entra em fusão e nada toca; a reserva `?webgl` em 0,85: PASSOU, sem erro novo no console. Build, nada de `@theatre` em `dist/`, checagem de fluidez do roteiro: PASSOU. NÃO TESTADO: qps.

**Peça 3, o clarão do agarrar: fica como está (2026-12-14).** A prancha `testes/queda/sessao4-e3-2-clarao.jpg` pôs lado a lado, com o clarão preso no pico: a imagem aprovada da F2c; o site hoje (ele em pé, no tamanho de sempre, por cima da mão); A, ele na medida da imagem aprovada, dentro da palma, com um halo verde (o corte para o plano aberto, escondido no pico); A2, o halo maior; B, a mão por cima dele. O Braga: "como está hoje".

- A B escondia a luz inteira: sobrava só a mão preta.
- O halo da A foi primeiro um ponto de luz na cena, por cima da mão: saiu um disco branco. As silhuetas só gravam no alfa o quanto deixam passar, e o recorte é feito no pós; um ponto de luz desenhado depois delas regrava o alfa e deixa passar o fundo claro do clarão. Somado no pós, depois do recorte, o halo saiu verde sobre o preto, como na aprovada.
- O código de teste (a opção "clarão do agarrar", o halo no passo do clarão, a medida do corpo e a ordem da máscara) saiu: `pos/cadeia.js`, `scenes/queda.js` e `scripts/debug.js` voltaram ao último commit.

**Peça 4, as mãos fechando sobre a luz: a imagem parada (2026-12-14; espera o Braga).** A prancha `testes/queda/sessao4-e3-2-maos-fecham.jpg`, tirada do site em 0,875, 0,885, 0,891 e 0,896.

- **O que existia:** nos quadros da Q4 há uma mão fechada de perto para 0,89, de uma exploração antiga (`q4-0890-e4`). Virou a máscara "089", num arquivo próprio (`public/queda/sino-c.webp`, 6 KB, só baixado com `?debug`; `tools/queda_tom_mascaras.py`, conjunto "sinoC"). No roteiro, `FECHAR`: no fundo do último pulso (0,885) as mãos abertas de 0,85 dão lugar a ela, e a luz corta em seguida.
- **Tentativa 1, a mão no tamanho em que foi renderizada:** com a lente fechada ela cobre quase a tela inteira. No escuro vira uma mancha: não se lê como mão, e a luz some de uma vez, sem os pulsos.
- **Tentativa 2, a mão na medida das outras (0,42):** cobre o corpo dele e deixa só a ponta dos pés. Lê como alguma coisa fechada sobre ele, mas o contorno é um bolo: mão curva vista de dorso, no escuro ([[Mãos]]).
- **Hoje:** as mãos ficam abertas, a luz cai nos pulsos e as pernas dele seguem acesas até o corte.
- O assistente não recomenda nenhuma das duas: nenhuma se lê como mão fechando. Fazer isso de verdade pede uma pose nova, pensada para esta câmera (os dedos à vista, de palma ou de três quartos, contra o halo), no rig reforçado: é o trabalho de mão que mais falhou até aqui. A saída escrita do plano para este bloco vale: ficam as poses seguradas e os pulsos.
- Build: PASSOU. NÃO TESTADO: as duas tentativas rolando, `?webgl` e reduzir movimento com elas.

**A resposta:** "sim, fica como hoje" (2026-12-14). Vale a saída escrita do plano: ficam as poses seguradas e os pulsos. O teste saiu: `roteiro.js`, `recursos.js`, `scenes/queda.js`, `scripts/debug.js`, `tools/queda_tom_mascaras.py` e `public/queda/quadros.json` voltaram ao último commit, e a máscara de teste foi para `material/queda/e3-2-apagar/sino-c-teste.webp`.

**O bloco, como ficou (espera o portão).** A prancha `testes/queda/sessao4-e3-2-portao.jpg`, do agarrar ao silêncio em oito pontos, tirada do site sem opção nenhuma:

| Peça | Como ficou |
| --- | --- |
| 1 · O tom do apagar | Trocado: de 0,80 em diante a cidade apaga até perto do escuro da prancha, com o halo atrás das mãos |
| 2 · Ele depois de agarrado | Trocado: ao cruzar 0,80 os membros pendem ao longo do corpo, no relógio |
| 3 · O clarão do agarrar | Como estava, por decisão do Braga |
| 4 · As mãos fechando | Como estava: as poses seguradas e os pulsos (a saída do plano) |

Conferido com o site de volta ao commit `506c88e`: build, nada de `@theatre` em `dist/`, checagem de fluidez do roteiro, `public/queda` com 627 KB, e as oito capturas com a posição conferida, sem erro novo no console: PASSOU. NÃO TESTADO: qps com a base nova e o vídeo de 0 a 1 (a máquina segue em uso).

Fica anotado para depois do bloco, sem ser pedido: no corte (0,893 a 0,90) a brasa já aparece sobre a palma enquanto as pernas dele ainda estão acesas embaixo dela.

#### O portão do bloco E3.2 passou (2026-12-14)

O Braga rolou do agarrar ao fim, no site sem `?debug`, e respondeu "sim, pesa" à pergunta do portão: a luz apagando pesa.

**O que o bloco deixou no site:** o tom do apagar (de 0,80 em diante a cidade apaga, com o halo atrás das mãos) e a reação dele ao ser agarrado (os membros pendem ao longo do corpo, no relógio, por cima do laço). O clarão do agarrar e as mãos de 0,85 ficaram como estavam, por decisão dele.

**O que o bloco deixou nas ferramentas e nas notas:** as variantes do agarrar em `tools/queda_e3_ele.py`, o corte de um trecho em `tools/gerar_escolhido.mjs`, e as lições (a pose se olha do ângulo da tela antes de se medir a curva; luz por cima de silhueta se soma no pós; a captura confere a posição da rolagem).

**Pendente, fora do portão:** os qps com a base nova e o vídeo de 0 a 1 (a máquina segue em uso); enxugar o arquivo do clipe do agarrar, que traz as malhas junto; a brasa que aparece antes de as pernas dele apagarem, no corte.

#### E3.3 · A ameaça: andamento

**Passo 1, a imagem parada (2026-12-14; o rumo aprovado pelo Braga: "sim, é esse o rumo").** A prancha `testes/queda/sessao4-e3-3-ameaca-hoje.jpg`: doze pontos de 0,42 a 0,78 e os dois clarões presos no pico, tirados do site com a posição da rolagem conferida, ao lado das pranchas da Q1 (a primeira mão e o cerco) e da exploração de 12/12 (só a sombra).

O que a imagem mostra hoje:

- **A sombra (0,42 a 0,52):** manchas escuras por cima dele e do brilho dele. Em 0,45 há riscos que lembram dedos; em 0,47 e 0,50, um borrão. Não se lê como a sombra de uma mão na parede.
- **A primeira mão (0,52 a 0,60):** um braço que desce do alto e chega perto dele em 0,59, como na prancha da Q1.
- **A troca (0,62):** a primeira mão e o cerco aparecem os dois pela metade. Por um instante a ameaça some, o contrário de "cada vez mais perto".
- **O cerco, o quase e o aperto (0,65 a 0,78):** um corpo e as mãos, do alto e da esquerda, cada vez maiores e mais perto; em 0,76 e 0,78 os raios passam entre os dedos. O corpo inteiro se vê recortado sobre a cidade acesa; na prancha da Q1 os corpos somem no escuro e só as mãos entram no claro.
- **O clarão de 0,30:** a massa é uma mancha pequena no canto de cima, cortada pela borda, e ele, grande por causa da passagem, também está cortado pelo alto.
- **O clarão de 0,71:** o corpo e as mãos em preto, ele pequeno e verde na ponta dos dedos. Lê-se de relance.

**O tom (0,45 e 0,65).** A claridade perto dele, no meio e longe, numa captura de cada (o balanço dele, a cidade e o relâmpago de fundo andam no relógio, e a mesma medida varia perto de 0,03 de uma captura para outra):

| | Prancha | Site hoje |
| --- | --- | --- |
| 0,45 | 0,47 · 0,19 · 0,06 | 0,53 · 0,25 · 0,08 |
| 0,65 | 0,48 · 0,18 · 0,05 | 0,50 · 0,23 · 0,08 |

- Quatro ajustes pelo painel (`ajusteTom`), sem programar: menos luz na cidade e menos raios (A e B), e a luz dele alcançando menos da cidade (C com alcance 3,5, D com 2,4; hoje é 6).
- Em 0,45 nenhum muda a imagem à vista: o claro ali é o corpo dele e os raios, maiores que na prancha porque ele ainda volta do tamanho da passagem. A diferença é de enquadramento, e não de escuro.
- Em 0,65 só o alcance menor aparece: a cidade longe dele escurece e o corpo da figura fica mais no escuro (D: 0,41 · 0,21 · 0,06).
- Uma das capturas (B em 0,65) pegou um relâmpago de fundo e saiu cinza: descartada.

**A ordem do bloco (aprovada),** cada peça com a sua comparação:

1. **A sombra antes do dono:** a de verdade (só a luz nas fachadas escurece; ele e o brilho dele ficam inteiros) contra a de hoje e contra sem sombra, com a primeira mão entrando mais cedo. Vem primeiro porque decide quando a primeira mão entra. A saída do plano: ela sai se parecer adesivo.
2. **A primeira mão e a troca de 0,62:** a primeira mão fica no quadro até as outras chegarem, sem a ameaça sumir.
3. **O tom do cerco (0,60 a 0,78):** a luz dele alcançando menos, para os corpos caírem no escuro e só as mãos entrarem no claro.
4. **O clarão de 0,30:** a massa recomposta para se ver de relance (maior, sem a borda cortando).
5. **Mão animada, onde ganhar:** a de maior risco e a que mais falhou. O assistente recomenda não abrir: ficam as poses seguradas, que é a saída escrita do plano.

NÃO TESTADO: qps e vídeo (a máquina segue em uso). Nada foi trocado no site.

**Peça 1, a sombra antes do dono (2026-12-14; o Braga: "a A, só nas fachadas").** A prancha `testes/queda/sessao4-e3-3-sombra.jpg`, tirada do site em 0,45, 0,48, 0,51 e 0,54, com a posição da rolagem conferida:

- **Hoje:** a mancha por cima da tela. Escurece também o brilho dele, e em 0,48 é um vulto sem forma.
- **A, só nas fachadas:** a sombra tira a luz dele da parede, no material da cidade; ele e o brilho dele ficam inteiros. Uma mão só, aberta, maior que um prédio, vem da esquerda com os dedos para ele e cresce. Em 0,45 e 0,48 lê-se como mão de relance; em 0,51 os dedos de cima já caem no vão escuro da rua.
- **B, sem sombra:** a primeira mão entra em 0,43, e não em 0,52, e desce devagar até 0,595.

O que foi preciso para a A ler, por tentativa:

- A máscara de antes tinha três mãos borradas, e por isso virava vulto. A nova é uma mão só, do render `q4-0850-sino`, pouco borrada (`public/queda/sombra.webp`, só baixada com `?debug`).
- Vinda do alto e da esquerda, como a primeira mão, ela caía em cima do vão da rua, que já é escuro, e sumia. Vindo da esquerda, cai na parede.
- Sombra só se vê em parede acesa: a luz dele abre na cidade enquanto ela passa (o raio na tela vai de 0,14 a 0,42, de 0,39 a 0,58) e os raios baixam. Custo: o trecho fica mais claro que a prancha da Q1, e mais claro que hoje.

No código: `SOMBRA_NA_FACHADA` e `PRIMEIRA_MAO_CEDO` (`roteiro.js`), a conta em `cidade.js` (só existe quando a imagem da sombra é baixada), a opção `sombra` em `scenes/queda.js` e `debug.js`. O site sem `?debug` não muda.

Build, capturas sem erro no console e a A com reduzir movimento (em 0,48, parada): PASSOU. NÃO TESTADO: as três rolando, tela em pé, `?webgl`, a checagem de fluidez das curvas novas e os qps (a A soma uma leitura de imagem por ponto da cidade).

**A A no site (2026-12-14).** É o padrão, sem opção no `?debug`. Saíram a mancha, a versão sem sombra, e a máscara da mancha em `sino-b.webp`. A mão nova é gerada por `tools/queda_tom_mascaras.py` (`public/queda/sombra.webp`, 2 KB), igual, ponto a ponto, à que o Braga viu. O que mudou depois da escolha, ao conferir:

- **O caminho ficou mais longo:** de 0,405 a 0,545 (era de 0,42 a 0,53). Com 0,11 de rolagem a checagem de fluidez acusava parada abrupta; com 0,14, passa. A sombra aparece de 0,42 a 0,56, como antes.
- **A luz abre e fecha mais devagar:** de 0,37 a 0,465, e de 0,505 a 0,60. É claridade, não movimento: não entra na régua da fluidez.
- **Com a tela em pé o caminho é outro** (`SOMBRA_EM_PE`): não há parede à esquerda dele, e a mão saía da tela. Ali ela desce do alto, pela parede da direita.

| Conferência | Resultado |
| --- | --- |
| Rolando a uma tela por segundo, em 0,43, 0,48, 0,51 e 0,54 | PASSOU |
| Tela em pé, de 0,45 a 0,55 | FALHOU na primeira vez; PASSOU com o caminho próprio |
| `?webgl`, em 0,48 | PASSOU |
| Reduzir movimento: a sombra entra e sai parada; dois quadros iguais em todos os pixels | PASSOU |
| Fluidez do roteiro, com a distância e o lado da sombra; build, sem `@theatre` | PASSOU |
| Qps (uma leitura de imagem a mais por ponto da cidade, na queda inteira) | NÃO TESTADO, a máquina está em uso |

**Peça 2, a primeira mão e a troca de 0,62 (2026-12-14; o Braga: "sim, a nova ganha").** A prancha `testes/queda/sessao4-e3-3-troca.jpg`, em 0,62, 0,635, 0,65 e 0,665:

- **Hoje:** a primeira mão some de 0,60 a 0,645, enquanto o cerco chega de 0,60 a 0,67. Em 0,62 a mão mais perto dele é um fantasma, e as outras ainda estão na borda.
- **Em teste:** a primeira mão fica. O cerco chega em volta dela, e a mão maior dele para no mesmo lugar, por cima. Só então, de 0,66 a 0,69, a primeira sai, preta atrás de preto. É uma linha no roteiro (o "sai" da primeira figura, em `FIGURAS`), sem imagem nova.
- **Uma versão caiu antes:** a primeira mão ficando até o clarão de 0,71, com o cerco sem um dos braços. As duas mãos paravam no mesmo lugar e viravam uma mão só, com dedos demais. Foi o que mostrou que a maior a cobre.
- Em 0,65, por um instante, a mão maior ainda mostra dedos da primeira.

Depois da escolha, a opção de teste saiu e a troca nova é a do site. Rolando a uma tela por segundo (0,60 a 0,69), tela em pé no `?webgl` (0,595 a 0,68), reduzir movimento (0,62 e 0,675), build, fluidez do roteiro, sem erro no console: PASSOU. NÃO TESTADO: qps (nada novo se desenha, só por mais tempo).

**Peça 3, o tom do cerco (2026-12-14; o Braga: "sim, a nova ganha").** A prancha `testes/queda/sessao4-e3-3-cerco.jpg`, de 0,625 a 0,76, ao lado da prancha aprovada da Q1.

- **O que muda (em teste):** de 0,58 a 0,65 a luz dele encolhe e fica assim até 0,80. Alcança um terço da cidade (o alcance vai de 6 a 2), a força cai (de 2 a 0,8), e a luz pintada fica mais forte e mais junta dele (o raio na tela de 0,14 a 0,10). De 0,80 em diante valem as curvas do apagar; só o alcance menor continua, e some com a luz até 0,85.
- **O que se vê:** o alto e a esquerda escurecem, os corpos se perdem no escuro e as mãos ficam contra o claro. Em 0,725 e 0,76 a diferença é menor, porque as mãos já estão em cima da luz.
- **A claridade em 0,65** (perto dele, no meio e longe): prancha 0,48 · 0,18 · 0,05; hoje 0,43 · 0,21 · 0,06; em teste 0,45 · 0,18 · 0,05. Em 0,725: hoje 0,45 · 0,21 · 0,07; em teste 0,41 · 0,20 · 0,05. Uma captura de cada, com a folga de 0,03.
- Duas capturas pegaram um relâmpago de fundo (o vão da rua cinza) e foram refeitas; a régua para isso é o vermelho médio da imagem.

Depois da escolha, as curvas entraram no `TOM` (`scenes/queda.js`) e a opção de teste saiu. Pela conta, o tom é o de antes até 0,58 e de 0,80 em diante, menos o alcance, que fica em 2.

| Conferência | Resultado |
| --- | --- |
| Rolando a uma tela por segundo, de 0,58 a 0,79 | PASSOU |
| Tela em pé no `?webgl`, em 0,65, 0,69, 0,76 e 0,82 | PASSOU |
| Reduzir movimento, em 0,65 | PASSOU |
| Os clarões de 0,71 e 0,80 presos no pico, antes e depois (o fundo deles é a cidade acesa) | PASSOU: iguais |
| Build, sem `@theatre`, e fluidez do roteiro | PASSOU |
| Qps (só números mudam; nenhuma conta nova) | NÃO TESTADO, a máquina está em uso |

**Peça 4, o clarão de 0,30 (2026-12-15; o Braga: "a A, muitos e longe").** A prancha `testes/queda/sessao4-e3-3-clarao1.jpg`, o clarão preso no pico, tirado do site:

- **Hoje:** é a figura do cerco, reduzida. Como os corpos dela são cortados pela borda da imagem, a borda se estica em faixas pretas até o canto da tela.
- **A, muitos e longe:** doze clones inteiros, de vários tamanhos, caindo do alto e da esquerda com a mão à frente.
- **B, poucos e mais perto:** cinco, o primeiro já perto dos pés dele.
- **As massas novas são do Blender, sem janela:** o mesmo clone, com as poses de mão que já existiam, pela ferramenta dos quadros (`tools/ultima_luz_q4_quadros.py`); desde a escolha, a massa A tem a ferramenta dela, `tools/queda_e3_massa.py`. Nenhum corpo toca a borda da imagem.
- **Nas duas o clarão vai de 0,30 para 0,33:** em 0,30 ele ainda está cortado pelo alto da tela.
- **Uma versão caiu antes:** a massa vinda de baixo, apontando para ele. Os corpos pareciam voar para cima, e eles caem.

**A A no site (2026-12-15).** É o primeiro clarão, sem opção no `?debug`: `MASSA` e `CLAROES` no roteiro, `public/queda/massa.webp` (19 KB), gerada por `tools/queda_tom_mascaras.py`; a ferramenta dá a mesma imagem que o Braga viu, ponto a ponto. Com a tela em pé a massa é menor e fica embaixo dele, à esquerda (`emPe`).

| Conferência | Resultado |
| --- | --- |
| O clarão solto, rolando a uma tela por segundo: a massa aparece no estouro e some em menos de 0,2 s | PASSOU |
| Rolando devagar e depressa, ida e volta: no máximo 3 golpes por segundo | PASSOU |
| Tela em pé, preso no pico | PASSOU, com o lugar próprio |
| `?webgl`, preso no pico | PASSOU |
| Reduzir movimento, em 0,318, 0,33 e 0,36: nenhum clarão e nenhuma massa, como antes | PASSOU |
| Build, sem `@theatre`, e fluidez do roteiro; `public/queda` com 639 KB | PASSOU |
| Qps e vídeo de 0 a 1 | NÃO TESTADO, a máquina está em uso |

**O bloco, como ficou (espera o portão).** A prancha `testes/queda/sessao4-e3-3-portao.jpg`, em oito pontos, tirada do site sem opção nenhuma:

| Peça | Como ficou |
| --- | --- |
| 1 · A sombra antes do dono | Trocada: a sombra de uma mão nas fachadas, com a luz dele abrindo na parede |
| 2 · A primeira mão e a troca de 0,62 | Trocada: a primeira fica até a maior do cerco a cobrir |
| 3 · O tom do cerco | Trocado: a luz dele encolhe, e os corpos caem no escuro |
| 4 · O primeiro clarão | Trocado: doze corpos inteiros, longe, em 0,33 |
| 5 · Mão animada | Não se abriu: ficam as poses seguradas (a saída do plano) |

#### O portão do bloco E3.3 passou (2026-12-15)

O Braga rolou do primeiro clarão ao agarrar, no site sem `?debug`, e respondeu "sim, passou" à pergunta do portão: eles chegam cada vez mais perto, e dá medo.

**Com isso a E3 tem três dos quatro blocos passados** (a passagem, o clímax e o apagar, a ameaça). O quarto, o despertar, depende do portal e das pílulas, que só voltam no fim do projeto.

**O que fica para a E4, anotado ao longo da E3:**

- os qps com a base nova e o vídeo de 0 a 1: nunca medidos, porque a máquina esteve em uso. Mudaram, desde a última medida (a da E1), a cidade e o corpo no relógio, ele maior na passagem, duas gravações misturadas no mesmo corpo e a sombra nas fachadas (uma leitura de imagem por ponto da cidade, na queda inteira). O limite é 10% abaixo da linha de base (D7);
- enxugar `escolhido-agarrado.glb`, que traz as malhas junto;
- no corte da luz (0,893 a 0,90), a brasa aparece antes de as pernas dele apagarem;
- a emenda do laço da gravação, vista no site;
- a inclinação da chuva na checagem de fluidez (dois trancos, em 0,239 e 0,949), que já falhava na `queda-e0`.

**A ordem que o assistente propõe para o bloco,** cada peça com a sua comparação: (1) o tom do apagar; (2) ele pendendo depois de agarrado, como um clipe preso à rolagem por cima do laço, com o tranco da câmera; (3) o clarão do agarrar refeito para o tamanho dele; (4) as mãos fechando sobre a luz, que é a única peça que pede pose nova de mão e a de maior risco (a saída escrita do plano vale: ficam as poses seguradas e os pulsos).

### E4 · Acabamento

- **Entregável:** celular e tela ultralarga; reduzir movimento; níveis de qualidade; qps e peso finais; créditos; `README.md`; [[Decisões]], [[Tentativas]] e [[Aprendizado]] em dia; a tag `queda-pronta`.
- **Passa se:** os 12 requisitos marcados.
- **Se não passa:** corrigir o item que falhou. Nenhuma ideia nova entra nesta etapa.

#### E4 · Acabamento: andamento (2026-12-15)

Feita com o Braga ausente, aplicando a recomendação do assistente em cada passo, como ele pediu. Nada foi instalado, nada foi para push, e ficaram de fora o portal, as pílulas e a linha de crédito. A prancha é `testes/queda/sessao4-e4-acabamento.jpg`; o vídeo de 0 a 1, em 75 s, é `material/queda/e4-acabamento/queda-0-a-1.mp4`.

**Os 12 requisitos:**

| Requisito | Estado | Como foi visto |
| --- | --- | --- |
| R1 · Atenção | Aceito | Pelo sim geral do Braga à tag `queda-pronta`; a pergunta (em alguma tela dá vontade de rolar mais rápido?) não teve resposta em separado |
| R2 · Tom | Com ressalva | 0,65 bate com a prancha (0,45 · 0,18 · 0,05 contra 0,48 · 0,18 · 0,05). 0,85 está perto, um pouco acima para as mãos se lerem. 0,45 é mais claro que a prancha desde a E3.3, por escolha dele: é onde passa a sombra, e sombra pede parede acesa |
| R3 · Câmera | PASSOU | O portão da E2 e as duas correções depois dele |
| R4 · Câmera lenta | Aceito | A da passagem ele aprovou rolando (E3.1). As do quase (0,68 a 0,79) e do apagar (0,81 a 0,93), pelo mesmo sim geral, sem resposta em separado |
| R5 · Ele | PASSOU | O portão da E3.1, e as medidas de serenidade e de tranco |
| R6 · Eles | PASSOU | Os portões da E3.2 e da E3.3 |
| R7 · Determinismo | PASSOU | Com reduzir movimento, chegando por cima e por baixo a 0,30, 0,48, 0,66 e 0,85, o quadro é o mesmo, ponto a ponto. Sem ele, andam no relógio só as exceções da regra |
| R8 · Acesso | PASSOU | A história de 0 a 1 com reduzir movimento, sem clarão; no máximo 3 golpes por segundo, rolando devagar e depressa; a cena tem descrição para leitor de tela |
| R9 · Desempenho e peso | PASSOU | A tabela abaixo; `public/queda` com 533 KB (o teto é 4 MB) |
| R10 · Celular | Com ressalva | Passa em 12 pontos com a tela em pé e na página de verdade, com o celular emulado. **Num aparelho de verdade: NÃO TESTADO** |
| R11 · Limites | PASSOU | Sem som, sem ferramenta paga; nada de `@theatre` em `dist/` |
| R12 · Licenças | PASSOU | Os quatro ativos estão na página de créditos. A linha do pé da última seção continua desligada, a pedido do Braga, e volta antes de publicar |

**Os qps,** mediana de três rodadas de 30 s por ponto, com a máquina parada, contra a [[Linha de base da sessão 4]]:

| Progresso | WebGPU | Linha de base | `?webgl` | Linha de base |
| --- | --- | --- | --- | --- |
| 0,20 | 203 | 189 | 163 | 155 |
| 0,50 | 161 | 165 | 131 | 137 |
| 0,80 | 169 | 162 | 136 | 134 |
| 0,95 | 204 | 165 | 168 | 137 |

O pior caso é 0,50, com 2% a menos em WebGPU e 4% em `?webgl` (o limite é 10%). Nos pontos novos, numa rodada só: 0,33 181 e 145; 0,48 164 e 133; 0,65 156 e 127; 0,725 165 e 133; 0,85 185 e 146. A sombra nas fachadas cabe no orçamento: não foi preciso ligá-la só no trecho dela.

**O que mudou:**

- **A brasa** acende de 0,903 a 0,912, depois do corte (0,90), com um instante de preto no meio. Antes aparecia sobre a palma com as pernas dele acesas.
- **O clipe do agarrar** leva só o movimento: de 199 para 93 KB, com as 176 trilhas iguais (`tools/gerar_escolhido.mjs --so-movimento`).
- **Níveis de qualidade** (`src/render/nivel.js`): abaixo de 40 qps por duas medidas seguidas, o site baixa a densidade de pixels, até dois degraus; se não ajudar, volta. Nesta máquina o nível 2 sobe os qps em 14% (0,65: 181 contra 158). `?nivel=` prende um degrau. A descida automática foi testada com taxas simuladas, em telas de densidade 1 e 2; num aparelho lento de verdade, NÃO TESTADO.
- **A descrição da cena** para leitor de tela, em `src/data/secoes.js`: rascunho do assistente, para o Braga ajustar as palavras.
- **No celular,** a sombra do texto da queda ficou mais forte: ele passa por cima do vão aceso da rua.

**O que foi conferido sem mudar:** a tela ultralarga (21:9), de 0 a 1, com os clarões; a emenda do laço da gravação dele, medida como o site a toca (`tools/medicao/emenda-do-laco.mjs`: a pior ponta, a mão direita, com 92% do maior solavanco do resto, PASSA); os dois trancos da inclinação da chuva, que são a senoide do site original (o `fluidez.mjs` os mostra como conhecidos e não falha mais por eles).

**Dois erros do assistente nesta etapa:** uma linha nova no painel `?debug` ocupou o lugar da que o medidor de qps lê, e três rodadas caíram antes de ele notar; e o primeiro desenho dos níveis não descia em tela de densidade 1, em que o nível 1 é igual ao 0 (a medida mostrou).

**O que o assistente perguntou ao Braga, para ele julgar rolando de 0 a 1:**

1. Em alguma tela dá vontade de rolar mais rápido? (R1)
2. O quase (0,68 a 0,79) e o apagar (0,81 a 0,93) leem como câmera lenta? (R4)
3. A brasa depois do preto fica melhor que antes?
4. As palavras da descrição da cena.

**A resposta:** "sim, crie a tag" (2026-12-15). A tag `queda-pronta` fica no commit deste registro. Se algum dos quatro pontos incomodar depois, é ajuste no que está pronto. Faltam, para o fim do projeto: o despertar (E3.4: o portal, as pílulas e a linha de crédito) e um teste num celular de verdade.

### Os perseguidores, do zero (2026-12-15)

O Braga reprovou os perseguidores com a queda inteira na frente: designs inferiores, sem impacto e sem relevância, e a seção poluída. **Congelado, só se mexe por exceção:** a câmera, o escolhido e o cenário. **A sensação principal:** consumir, a todo custo, não importa o que está na frente, com o escolhido como alvo. **A ordem que ele pediu:** primeiro uma lista de ideias de base; ele escolhe; depois um workflow só deles.

**Passo 1, a lista (o Braga: "gostei da do desabamento juntamente de o ERRO"; o workflow está em [[Perseguidores]]).** A prancha `testes/queda/perseguidores-ideias.jpg`: seis esboços em 3D (Blender, sem janela), iluminados só pela luz dele, montados sobre o mesmo quadro do site, em 0,70, sem perseguidor nenhum. São esboços da ideia, e não o desenho final. Os arquivos estão em `material/queda/perseguidores/`.

| | Ideia | Como consome |
| --- | --- | --- |
| 1 | O Desabamento | Um bicho feito dos prédios que arranca; cresce com o que come, e a boca é um anel de andares |
| 2 | A Raiz | Uma rede que sai da cidade, prende-o e bebe a luz, que se vê correr por dentro dela |
| 3 | A Boca | Dentes maiores que prédios fecham em volta: a rua era uma garganta |
| 4 | Os Ocos | Cópias vazias dele, na mesma queda; cada uma que chega perto leva um pedaço da luz |
| 5 | A Nuvem | Milhares de lascas que andam como um corpo só e roem o que tocam |
| 6 | O Erro | Come a imagem em blocos, e com ela a página: o menu, o nome, as letras |

O assistente recomenda o Desabamento. Uma sétima, um gigante faminto de corpo inteiro, caiu antes de ser mostrada: o esboço saiu fraco.

Em qualquer uma, saem da queda: as silhuetas de terno, as mãos, a sombra da mão e as máscaras dos três clarões. O site ainda está com eles, até a nova ganhar.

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

> [!info] Respondidas em 2026-12-13
> As decisões D2 a D9 foram respondidas com "sim, pode seguir", pelas recomendações abaixo ([[Decisões]]). No mesmo dia, ao ver a blocagem, o Braga desfez a D2 (o portal e as pílulas saem de novo) e reformulou a D1 (o giro não transmite movimento; a sensação vem da câmera ou do cenário).

Podem vir junto com a aprovação do plano ou na decupagem da E2. A recomendação do assistente vem primeiro.

- **D1 · Ele no clímax.** Respondido em parte em 2026-12-13: o Braga não apontou uma falha específica; a v7 já é bastante satisfatória e pode melhorar em detalhe, câmera, câmera lenta e física. Fica aberto: ele termina em pé, com o giro de 270° como hoje, ou de costas até o fim. A blocagem mostra as duas versões lado a lado, e o Braga escolhe.
- **D1, reformulada e fechada em 2026-12-13.** Ele cai sem mudar de direção, e quem passa a sensação de movimento e de mudança de perspectiva é a câmera ou o cenário. O giro de 270° sai: ele cai de costas e termina de costas, de perfil para a câmera. Segue aberto só qual efeito dá a sensação ([[Mudança de perspectiva]]).
- **D1, acertada em 2026-12-14.** Ele não gira por conta própria, mas termina em pé: tomba, fica de costas para onde cai e segue preso à cidade; a câmera, que rola 90°, o põe em pé no fim ([[Decisões]]).
- **D2 · O fim.** O portal e as pílulas voltam (recomendado), ou a seção acaba no preto. **Desfeita em 2026-12-13:** a seção acaba no preto; o fim só entra no final do projeto.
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
- Ler docs/Início.md e seguir docs/portfolio/queda/Plano da sessão 4.md: só a etapa do quadro de Estado, até o portão dela.
- O Plano da queda, A última luz e a Coreografia de 0 a 1 estão arquivados: valem como história e lição, não como ordem.
- O todo antes da parte: nenhuma peça é polida antes de existir na blocagem, de 0 a 1.
- Beleza antes de código: imagem parada aprovada, ao lado da base, antes de animar ou programar a peça.
- Troca só com comparação: uma peça nova só entra se ganhar, lado a lado, da que já está.
- A história é função do progresso, num roteiro só (onde ele está, as poses de história, a luz, a câmera). Andam no relógio, com dt limitado, só os clarões, a queda no relógio, aprovada pelo Braga em 2026-12-14 (a cidade passando por ele, a chuva, o corpo dele ao vento, que é o balanço e a gravação em laço dos membros e do sobretudo, e o que a câmera sente da velocidade), e a reação dele ao ser agarrado, que dispara ao cruzar 0,80 e toca uma vez, como um clarão. Com reduzir movimento, nada anda sozinho.
- Uma fonte de luz, a dele. Os clones nunca recebem luz de frente e chegam de um lado só.
- Clarões: no máximo 3 golpes por segundo; nenhum com reduzir movimento. A rolagem nunca é presa nem desviada.
- O tempo é do olho do Braga: o assistente grava e confere curvas, não as redesenha em loop.
- Imagem antes de número; todo número que passa vem com a imagem ao lado.
- No máximo 3 rodadas por etapa; na terceira, a saída escrita no plano. Técnica nova só por decisão do Braga.
- Sem som, sem ferramenta paga, sem dependência nova no site publicado. Nada se baixa nem se instala sem o sim do Braga.
- Antes de propor uma técnica, ler docs/portfolio/Tentativas.md e docs/portfolio/aprendizado/Erros que não se repetem.md.
```

## Como abrir cada sessão

```text
Leia o arquivo de regras, docs/Início.md e docs/portfolio/queda/Plano da sessão 4.md.
Execute só a etapa do quadro de Estado. No fim, mostre o teste e a pergunta
do portão dessa etapa, atualize o Estado e pare.
```
