---
tags:
  - site
  - desempenho
criado: 2026-12-15
---

# Desempenho

Pedido do Braga em 2026-12-15: deixar o site mais leve e a rolagem "premium e smooth", e trocar a barra de rolagem branca pela do original. Nada aqui muda a imagem: cada economia foi comparada com o que havia antes, no mesmo instante, ponto a ponto.

## O que pesava

A página e a cena usam a mesma placa de vídeo. Com a cena entupindo a placa, a página esperava na fila, e a rolagem engasgava. O pós-processamento, ao contrário do que parecia, quase não pesa.

| O que pesava | Antes | Agora |
| --- | --- | --- |
| Triângulos por quadro, na queda | 3 a 4 milhões | 0,9 a 1,4 milhão (com o Devorador refinado, desde 2026-12-23) |
| Triângulos por quadro, no corredor | 1,08 milhão | 0,37 milhão |
| Quadros por segundo com a página parada, num monitor de 240 Hz | até 240 | 60 a 80 |
| O que se baixa | | 1,1 MB a menos |

## O que mudou

- **A cidade** (`cidade.js`, `LEVEZA`): os prédios de longe usam malhas simplificadas, feitas por `tools/gerar_lod_bloco.mjs`, e todos são desenhados do perto para o longe, para a placa pular o que está escondido. A câmera, o escolhido, o cenário e o Devorador continuam iguais: de 0,003% a 0,2% dos pontos mudam, quase todos na névoa.
- **O corredor** (`corredor/original.js`, `LEVEZA`): do oitavo par de braços em diante, listas de triângulos mais curtas, feitas por `tools/gerar_corredor_leve.mjs`. Mudam menos de 1% dos pontos, só fios de contorno ao fundo. O arquivo do original, como veio, está em `material/corredor-original/`.
- **O ritmo** (`ritmo.js`): em movimento, o mais rápido que a placa aguenta sem atrasar, até 170 quadros por segundo; parado, perto de 60. Um intervalo sempre igual é mais macio do que um que varia. Em tela de 60 Hz nada muda.
- **A posição certa** (`amostra.js`): a página lê a rolagem num relógio e a cena desenha em outro. A cena agora calcula onde a rolagem está na hora de cada quadro. Na simulação, a tremida média cai de 40% a 80%, conforme o monitor.
- **A primeira passada** (`gerenciador.js`, `percorrer`): cada passagem é desenhada uma vez atrás da tela de carregamento. A travada de 87 ms ao sair do hero sumiu. Desde 2026-12-22 as peças do gigante também passam por ali: na primeira vez, a entrada parava 0,1 s nos óculos e 0,7 s nas mãos. **Medir sempre a primeira passagem depois de abrir a página:** da segunda em diante essa travada não aparece.
- **A carga:** modelos do corredor e da cidade comprimidos, e o decodificador Draco, que nenhum modelo usava, fora.
- **A barra de rolagem:** com mouse, não aparece. É o que o original faz: não há barra nenhuma lá, nem desenhada à parte.

## Como medir

Com `?debug`, no console:

- `await __medicao.custo(3)`: quadros por segundo, quadros perdidos, travadas, e o tempo do worker e da placa. Comparar pelo "melhor": o do meio sobe com os outros programas.
- `await __medicao.comparar('nome', 'queda', { cidade: 'antes' }, { cidade: 'leve' })`: os dois jeitos no mesmo instante, em `material/medicao/`. No corredor: `{ malhas: 'antes' }` e `{ malhas: 'leve' }`.

## O que falta medir

As medidas de 2026-12-15 foram feitas com um jogo aberto na mesma máquina. A quantidade de triângulos, o peso dos arquivos e a comparação das imagens não dependem disso. Os quadros por segundo, sim.

- Os quadros por segundo com a máquina livre, e se o monitor de 240 Hz chega aos 120 em movimento.
- O tempo da tela de carregamento, que agora faz mais trabalho escondido.
- Um celular de verdade.

## O celular (2026-12-23)

O Braga abriu o site no celular dele: lentidão, travamentos, e no fim o site caiu. A causa provável é a memória: numa tela de celular, a cena guardava 342 MB na placa, e cada vez que a barra do navegador aparecia ou sumia a tela mudava de altura e o three.js 0.187 deixava para trás os alvos antigos (até 1,4 GB, no pior caso simulado). Não vi o aparelho dele: é a explicação que cabe no que ele contou, não uma prova.

**O que mudou.** Os itens marcados com "leve" só valem num celular ou tablet (`src/scripts/aparelho.js`; `?leve` testa no computador, `?leve=0` tira):

- **A memória não cresce mais:** o tamanho antigo de cada alvo é apagado na troca (`app.js`), no computador também; e a cena não muda mais de altura com a barra do navegador (`lvh`, em `global.css`).
- **Leve: imagens menores.** O retrato com um ponto por bloco (`public/retrato/quadros-leve.webp`, de `tools/retrato_leve.py`), as dos projetos com 800 de largura, e a cópia de cada imagem na memória é solta depois de subir.
- **Leve: menos desenho.** Densidade de 1,25 no começo e quatro degraus até 0,8 (`nivel.js`); sem suavização de bordas nas cenas; menos blocos no início; a luz da cabeça do gigante com um ponto em vez de quatro; 30 quadros firmes quando 60 não cabem (`ritmo.js`).
- **A carga em passos:** as cenas se preparam uma por quadro, e a barra anda com a compilação.
- **Se cair, não insiste:** cada queda à vista volta mais leve; na terceira em 10 minutos, o site fica só com os textos, em vez de recarregar para sempre.

| Medida, num celular simulado (393×851, sem WebGPU) | Antes | Agora |
| --- | --- | --- |
| Memória da placa | 342 MB, e subia com a barra | 128 MB, e não sobe |
| Triângulos por quadro no início | 141 mil | 24 mil |
| Tempo da placa no início | 2,2 ms | 1,0 ms |

No computador a imagem não muda: 54 quadros do site inteiro, antes e depois, no mesmo instante, com e sem WebGPU (diferença de até 6 em 255 fora da abertura, quase sempre 0 ou 1).

### Segunda volta (2026-12-23, à noite)

O Braga abriu de novo: a queda melhorou, mas os braços não se mexiam, o rosto do início ficava de lado, sem abertura, e a rolagem ainda travava.

**Por que nada se mexia.** O celular dele pede "reduzir movimento" (era um palpite; o registro dele confirmou depois, e é um iPhone). O site obedecia parando tudo. No celular simulado com esse pedido, a tela era igual à que ele descreveu. Agora, num aparelho leve, esse pedido dá a **versão calma** (`estado.calmo`, em `store.js`): tudo se move, mas sem clarões, tremores, piscadas nem balanço de câmera. No computador, "reduzir movimento" continua parando a cena (`estado.reduzirMovimento`).

**O que pesava na rolagem, e o que mudou** (só num aparelho leve):

- **O toque de rolar abria o rosto.** Cada dedo que encostava contava como um salto do mouse, e o início desenhava 143 mil triângulos em vez de 24 mil por uns 4 s. Agora só vale o dedo que fica 0,12 s (`TOQUE_QUE_FICA`, em `hero.js`).
- **Cenas inteiras para aparecer num pedaço da tela.** O corredor visto pelo painel, a passagem do corredor para a cidade e as bordas que a lente nunca mostra: só se desenha o pedaço que aparece (`recortar`, em `gerenciador.js`; `medirJanelas`, em `chao.js`).
- **O rosto parado no carrossel** não se desenha de novo a cada quadro (`parado`, em `hero.js`).
- **O pós em menos passadas:** cor, lente e TV juntas quando dá, em 8 bits, e a TV com 5 leituras em vez de 11 (`cadeia.js`).
- **A qualidade se escolhe atrás do carregamento**, pelo tempo que a placa leva num quadro (`escolherNivel`, em `app.js`): até 12 ms, e um degrau só fica se ajudou. Se 60 quadros por segundo não cabem (mais de 10 ms), são 30 do começo ao fim, sem ficar trocando.
- **O navegador não espera mais a página** antes de cada arrasto do dedo (ouvintes passivos, em `scroll.js`).
- **Um celular vai sempre pelo WebGL** (`?webgpu` testa o outro): é nele que tudo isto foi medido. No endereço de casa já era assim; no site publicado, em https, ele iria pelo WebGPU, nunca testado num celular.

| Tempo da placa por quadro, em ms (tela simulada de 1500×3250, na placa deste computador) | Antes | Agora |
| --- | --- | --- |
| Início | 6,3 | 3,7 |
| Projetos | 8,5 | 2,9 |
| O corredor aparecendo no painel | 6,9 | 4,7 |
| Corredor | 4,7 | 3,7 |
| Passagem para a cidade | 16,4 | 7,1 |
| Queda | 10,0 | 10,1 |

A imagem: no computador, idêntica (54 quadros do site e 10 instantes da abertura, diferença máxima de 2 em 255). No celular, quase igual: média de até 0,8 em 255 na abertura, pela TV com menos leituras.

**Medir no aparelho dele.** `tools/medicao/servidor_celular.mjs` abre `dist/` na rede de casa e anota, só neste computador (`material/celular/medidas/`), a placa, a tela, se ele pede "reduzir movimento", os quadros por segundo em cada ponto da rolagem e os erros. O medidor é posto na página na hora de servir: não está em `src/` nem em `dist/`.

**Testado** no celular simulado (2026-12-23), por cima do site construído: a abertura, a cabeça e os braços com e sem "reduzir movimento"; o dedo nos dois sentidos; o toque num projeto; a sala aberta, que segura a página; a tela deitada; o "Braga" de sete lugares; a cena que já caiu três vezes (ficam os textos, e o menu); a rede que para no meio da volta; e a qualidade que desce sozinha, forçada numa cópia. **Não testado:** o celular dele, iPhone e Safari.

**O que ainda pesava no celular** (até a terceira volta, abaixo)**:** a queda, com até 1,26 milhão de triângulos por quadro (no celular simulado de 2026-12-23, já com o Devorador refinado, até 0,83 milhão em treze pontos). Prédios mais simples ao longe, só no celular, cortam cerca de metade; o Braga disse sim na terceira volta. **Testado em fotos, fora do site** (`testes/celular/queda-predios-leves.png`): com as distâncias de 110 e 260 para 50 e 140 (`LEVEZA`, em `cidade.js`), de 835 para 436 mil triângulos no ponto mais pesado, com até 3,5% dos pontos mudando mais de 10 em 255. Lado a lado não se vê diferença. Falta ver em movimento, na hora em que um prédio troca de malha.

### Terceira volta (2026-12-23, mais tarde)

O Braga: "sim pode usar, o scroll continua bem travado no celular. a tela pisca as vezes, e o scroll nao parece bem implementado para mobile".

**O que o aparelho dele anotou** (`material/celular/medidas/`): um iPhone com iOS 18, no Chrome, tela de 414×896, sem WebGPU, com "reduzir movimento" ligado. A placa leva 9 ms por quadro. A cena quase sempre a 60 quadros por segundo, mas a **página presa em 30, mesmo parada**. É o que o iOS faz de propósito no Modo Pouca Energia ([bug 215745 do WebKit](https://bugs.webkit.org/show_bug.cgi?id=215745)); combina, mas não está provado no aparelho.

**Por que travava, e o que mudou:**

| Causa | Conserto |
| --- | --- |
| No Chrome do iPhone, a barra que some e volta muda a altura de tudo (726, 816 e 848). Cada mudança refazia as seções e empurrava a página, até 1.200 px, no meio do gesto, e o embalo morria | A altura é medida uma vez e fica presa em pixels (`firmarTela`, em `scroll.js`; `--tela`, em `global.css`): cresce, no máximo, uma vez, e só muda de novo ao girar o aparelho ou quando a janela encolhe mais do que uma barra explica (tela dividida) |
| A cena adivinhava onde a página estaria dali a 34 ms. Com a página em 30, passava do ponto e voltava quando o dedo parava | Num aparelho leve, a cena anda sempre entre dois lugares por onde a página já passou (`amostra-leve.js`). Fica de 40 a 60 ms atrás do dedo, mas não treme |
| No Safari e no Chrome do iPhone, o relógio de um worker é um temporizador de 15 ms, fora do passo da tela: um quadro em dez se perdia | A cena se acerta pela hora em que a página desenha (`compasso.js`, só com `relogioSolto`, em `aparelho.js`) |
| Um tropeço de quatro quadros prendia a cena em 30 até a pessoa parar de rolar (de 9 a 32 s, no registro dele) | Precisa de dois trechos ruins seguidos, e a primeira tentativa de voltar a 60 vale com a página andando (`ritmo.js`) |
| Fechar um projeto segurava a página por meio segundo, e o arrasto seguinte morria | No toque, a página se solta na hora (`sala.js`) |

**Por que piscava:**

| Causa | Conserto |
| --- | --- |
| Mudar o tamanho do canvas o apaga, e isso acontecia fora do desenho: podia aparecer um quadro vazio, quase preto | O tamanho muda no começo do quadro que se desenha em seguida (`mudouDeTamanho`, em `app.js`) |
| O primeiro quadro da rolagem usava a lente da última vez em que os projetos apareceram: um zoom de um terço, por um quadro | `lenteDaEntrada`, em `projetos.js` |
| Voltando da queda ou do corredor para os projetos, uma faixa branca de um quadro para o outro | As aberturas nascem no lugar que a rolagem pede (`voltou`, em `projetos.js`), e numa rolagem forte o painel do corredor cobre a tela antes do fim |
| Depois de um salto pelo menu, a cidade entrava deitada e girava até o lugar | `esquecer`, em `cidade.js` |
| Com "reduzir movimento", o menu cortava seco de uma cena para outra | Passa por trás do preto, como o "Braga" (`irPeloPreto`, em `recomeco.js`) |

A lente, as aberturas e a cidade valem também no computador. O resto, só num aparelho leve.

**Os prédios simples ao longe** (com o sim dele, só no celular): as malhas simples começam em 50 e 140, em vez de 110 e 260 (`LEVEZA_LEVE`, em `cidade.js`), com folga de 5% para um prédio não ficar trocando na divisa. Em movimento, as trocas mudam de 0,5% a 0,9% da imagem por quadro (no pior, 1,7%); o próprio movimento muda de 4% a 10%.

| Medida, em celular simulado | Antes | Agora |
| --- | --- | --- |
| A barra some no meio do gesto: maior empurrão, em 6 gestos | 1.207 px | 0 (o maior passo é o do dedo, 50 px) |
| Vezes que o canvas se refaz com a barra | uma por troca | nenhuma (simulando um Android, uma, no primeiro gesto) |
| Passos em dobro com a página a 30 (conta feita, sem aparelho) | 12% a 18% | 0% a 1% |
| Maior recuo da cena quando o dedo para (idem) | 72 px | 3 px |
| Quadros por segundo da cena, com a página a 30, nas cinco seções | | 60 |

**A imagem:** no computador, idêntica com a rolagem parada; nas passagens, mudam só os quadros consertados. **Testado** no celular simulado: a barra em seis pontos, o menu, "Braga", abrir e fechar projeto e rolar em seguida, sair do site e voltar, deitado, `?pilulas`. **Não testado:** o iPhone dele com esta versão, Safari e Firefox.

**A revisão às cegas** (três leituras do código, cada achado conferido por outra) pegou sete defeitos meus antes de irem para ele, todos consertados no mesmo dia. Os que ensinam:

- Trocar o pedido de quadro de um worker exige juntar os pedidos numa fila, como o navegador faz: um a um, a compilação da carga levava quase o dobro no iPhone (simulado: 28 ms por espera, em vez de 17).
- Uma altura presa que só cresce não serve em tela dividida: metade da cena ficava fora.
- "Voltar sem reescrever" o nome do topo só vale para quem o viu começar a sumir. Quem sobe dos projetos tem de vê-lo se formar.
- O painel do início, na saída, continua fechando amortecido: sem isso, numa arrancada forte, a borda branca surgia de um quadro para o outro.

Duas das piscadas, quadro a quadro, antes e agora: `testes/celular/piscadas-antes-e-agora.jpg`. O medidor de casa passou a guardar à parte (`testes-…`) o que vem deste computador.

**Uma ideia guardada:** com a página em 30, o worker pode perguntar a posição a cada quadro por mensagem, e a página responder fora do quadro. O WebKit atualiza `scrollY` entre quadros, então daria 60 leituras por segundo. O medidor de casa passou a contar isso (`le`) na próxima visita dele.

**O que falta:** o celular dele de novo, e Safari e Firefox.

### Quarta volta (2026-12-23, 20 h)

O Braga, no iPhone: "ainda trava um pouco mas melhorou bastante", com "alguns erros de fonte" e textos que não apareciam. As anotações dele (visita `pgzr6i`) e um celular simulado acharam o resto. Os textos estão em [[Caça de bugs]], linhas 23 a 28.

| Causa | Conserto |
| --- | --- |
| Depois de dois tropeços, a cena ficava em 30 quadros por segundo até a pessoa parar de rolar, mesmo com folga | A volta a 60 olha quanto a própria cena gasta por quadro: com a conta folgada (menos de 11 ms), volta com a página andando (`ritmo.js`). Refeito em simulação com os números dele: de 12 s presos para 6 s, e de 41,6 para 8 |
| **No Chrome do iPhone, os prédios da queda ficavam lisos, sem pintura nem janelas acesas.** O three.js procura "Version/" no nome do navegador, que só o Safari escreve, e escolhia um leitor de imagens que não existe dentro de um worker | O leitor certo entra à força (`imagensNoWorker`, em `carga.js`). Vale também para Firefox e Edge no iPhone |
| Uma conta por prédio, a cada quadro, para abrir a rua ao Devorador | Só para os prédios perto do corpo dele (`cidade.js`); as posições são idênticas |

Antes e agora, na queda do iPhone: `testes/celular/queda-no-iphone-antes-e-agora.jpg`. Os textos: `testes/celular/textos-antes-e-agora.jpg`.

**A carga de 29,4 s** (uma visita só; as outras, de 3 a 5 s). Causa provável, ainda sem prova no aparelho: na primeira visita, a placa do iPhone prepara os 46 programas do site do zero; nas seguintes, já os tem guardados. Neste computador o desenho é o mesmo: 8 s na primeira visita, com os arquivos prontos em 1 s, e 1,9 s na segunda. O que mudou: a barra anda a cada programa, e, com os arquivos já baixados, a página espera 45 s sem notícia (eram 20) antes de abrir sem a cena. Para provar: abrir duas vezes seguidas no iPhone e comparar as `etapas`. O medidor de casa passou a anotar as etapas da carga, os erros da cena e o estado das fontes.

**Se for isso, o próximo passo é** encurtar o maior programa, o dos braços do corredor (22% do total): `escondido()`, em `corredor/original.js`, é copiada 15 vezes, e como função do próprio shader ele cairia de 78 para 34 KB. Precisa de comparação de imagem, porque o corredor é porte fiel.

**Cuidado:** cada imagem de projeto agora tem um par para o celular (`projeto-um-leve.webp`), com o nome longe das beiradas. Quando entrarem as imagens de verdade, cada uma precisa do seu par, senão o painel fica vazio no celular. O gerador das provisórias está em `material/celular/projetos-leve/`.

**A olhar na próxima visita dele:** com a pintura dos prédios, a queda pesa mais no iPhone do que tudo o que foi anotado lá até aqui (as medidas em celular simulado já tinham a pintura).

**Testado:** no computador, 50 de 54 quadros idênticos; os outros 4 são o rosto do início e a saída dele, que mudam sozinhos de uma carga para outra. No iPhone simulado, a cena a 60 do corredor ao fim da queda, com a página a 30. **Não testado:** o iPhone dele com esta versão, Safari e Firefox.

### Quinta volta (2026-12-23, 22 h): o celular sem 3D

O Braga testou a quarta volta: "segunda carga foi mais rápida, ainda trava". As anotações do iPhone dele (visitas `q68mzf` e `elqiks`): 5,8 s na primeira carga e 3,8 s na segunda, a cena a 60 quadros por segundo no site inteiro, e a página presa em 30 o tempo todo, até parada. Pelos números, o que ele ainda sentia vinha da página do iPhone, e não da cena. Ele decidiu: "pode deixar o mobile mais simples possível para apenas rodar" ([[Decisões]]).

**O que é.** Num aparelho de toque não há mais worker, WebGL, Lenis nem laço por quadro. Quem rola é o navegador.

| Parte | O que ficou no celular |
| --- | --- |
| Início | O rosto se mexendo: uma imagem animada de 7,7 s, em laço, gravada da nossa cena |
| Projetos | Quatro cartões, de [01] a [04], com imagem, nome, resumo e função. O toque abre a página do projeto, e a volta cai no mesmo cartão |
| Sobre | Os braços e a esteira, em duas imagens que se fundem, com o texto no pé |
| A queda | Seis imagens que se fundem enquanto se rola: a rua, ele caindo, a criatura, a mordida, lá dentro, e a brasa com "Abra os olhos" |
| Menu e "Braga" | Passam pelo preto, como o "Braga" no computador |

**Onde está.** O `<head>` decide antes de a página se desenhar (`src/layouts/Base.astro`, `data-simples` no `<html>`). O resto: `src/scripts/simples.js`, `src/styles/simples.css`, `src/data/simples.js` (que imagens, em que ordem, e quanto se rola em cada uma: `PASSO`), `src/components/Quadros.astro`.

**Para ver.** `?simples` mostra a página simples no computador. `?simples=0`, num celular, mostra a versão com o 3D, a das voltas de antes; `?leve` continua sendo ela no computador.

**As imagens** (`public/simples/`, 20 arquivos) saem do próprio site: em pé, da página de 414 × 870 a 2 pontos por pixel; deitadas, de 1280 × 720. Se uma cena mudar no computador, a imagem dela se tira de novo: `material/celular/simula.mjs` (o passo `g` fotografa, o `v` grava) e `simples_rosto.py` (o laço do rosto). Cuidado com a faixa de interferência da TV, que passa a cada 12 s: tirar três fotos e ficar com a limpa.

**A altura** da tela é a do aparelho, em pixels (`--tela`), e não muda com a barra do navegador; os textos ficam dentro do que se vê com a barra aberta (`--vista`). As duas nascem no `<head>`, antes da página: postas depois, uma recarga no meio do site voltava a outro ponto. Ao girar o celular ou dividir a tela, a página fica na mesma seção e no mesmo trecho dela.

| | Com o 3D | Simples |
| --- | --- | --- |
| Abre em (celular simulado, neste computador) | 4,8 s | 0,3 s |
| Trabalho por quadro ao rolar | a cena inteira | nenhum |

**No computador nada muda:** os 144 elementos da página têm a mesma posição, cor e letra de antes em cinco pontos da rolagem, no menu e numa página de projeto, e nada a mais é baixado (`material/celular/pc.mjs`).

**Testado em celular simulado:** o site inteiro com "reduzir movimento"; tela pequena (320 px), deitada e de tablet; a barra sumindo e voltando; girar, dividir a tela e recarregar no meio da queda; o cartão, a página do projeto e a volta ao mesmo cartão; o menu com a internet lenta; sem JavaScript; e `?simples=0`. Uma revisão do código achou 17 defeitos nesta página, todos já corrigidos. **Não testado:** o iPhone dele com esta versão, Safari e Firefox.

**Falta:** as pílulas. Quando entrarem no site, o celular precisa de uma imagem delas e do que o toque faz. Hoje o `?pilulas` não faz nada na página simples.
