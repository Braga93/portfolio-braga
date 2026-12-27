---
tags:
  - site
  - bugs
criado: 2026-12-15
---

# Caça de bugs

Pedido do Braga em 2026-12-15: uma caça de bugs de interação no site inteiro, a partir de dois que ele viu, as letras da abertura e o clique no nome "Braga". Nada daqui toca na câmera, no escolhido, no cenário nem no Devorador.

## Corrigidos

| # | O que acontecia | Por quê | Onde |
| --- | --- | --- | --- |
| 1 | As letras do início apareciam prontas, sem embaralhar | O efeito rodava com o bloco ainda invisível, atrás da tela de carregamento | `textos.js`, `embaralhar.js` |
| 2 | Um congelamento de 0,5 a 0,7 s logo depois do carregamento (WebGPU) | O worker dizia "pronto" antes de a placa desenhar os primeiros quadros. Agora esquenta antes; a tela de carregamento fica cerca de 1 s a mais | `app.js` |
| 3 | O clique em "Braga" e em "Início" recarregava a página no lugar, sem subir | O roteador do Astro ouvia o clique primeiro | `menu.js` |
| 4 | Projetos, Sobre e A queda, no menu, saltavam e deixavam `#` no endereço | O mesmo | `menu.js` |
| 5 | A viagem longa até uma seção arrancava em velocidade máxima | A curva padrão da biblioteca, com tempo fixo | `scroll.js` |
| 6 | Fechar o menu com a sala aberta soltava a rolagem atrás dela; o Esc fechava os dois; "Braga" não fazia nada com a sala aberta | Uma trava só para todos. Agora cada um tem a sua | `scroll.js`, `sala.js`, `menu.js` |
| 7 | No celular, arrastar o dedo não fechava a sala | Só a roda do mouse fechava | `sala.js` |
| 8 | Mudar o tamanho da janela levava a outro ponto (de 0,47 para 0,84 da queda) | A posição ficava guardada em pixels | `scroll.js` |
| 9 | Alvos de clique baixos demais: MENU com 10 px, Braga com 12, FECHAR com 17 | A altura da linha | `global.css` |
| 10 | Abrir o menu ou a sala empurrava a página 15 px | A barra de rolagem sumia | `global.css` |
| 11 | Se a cena 3D não iniciasse, o topo e os textos nunca apareciam | Só o "pronto" os liberava | `render-bridge.js` |
| 12 | Sala no celular: a coluna "Função" saía da tela | Três colunas em 375 px | `global.css` |
| 13 | "Loading" piscava pronto antes de embaralhar | A primeira pintura vinha antes do script | `global.css`, `preloader.js` |
| 14 | O carrossel nunca usava o arranjo de celular do original (a câmera mais longe, os painéis mais separados) | A cena perguntava o tamanho à janela, e o worker não tem janela | `projetos.js`, `lente.js` |
| 15 | Se a placa de vídeo cai com o site aberto, a cena ficava parada ou em branco para sempre | Ninguém ouvia a queda da placa. Agora a página recarrega no mesmo ponto; se cair de novo em menos de 1 minuto, ficam os textos e o aviso | `app.js`, `render-bridge.js` |
| 16 | A sala abria com o FECHAR marcado mesmo para quem usa o mouse | O foco ia para o botão. Agora vai para a sala, e o Tab seguinte, para ele | `sala.js`, `index.astro` |
| 17 | O texto e a cena se separavam (quase uma tela) ao mudar o tamanho da janela depois de abrir outra página | O observador do tamanho ficava no `<body>` antigo, que a troca de página joga fora. Agora ele passa para o novo | `scroll.js` |
| 18 | A tela ficava presa em "Loading" para sempre sem JavaScript, com o script que não baixa ou com a cena que não responde | Ninguém soltava a tela. Sem script, ou se ele não baixar, o site vira uma página de texto, com tudo à vista; com a cena muda por 20 s, os textos entram com um aviso, e a cena ainda entra se chegar depois | `Base.astro`, `render-bridge.js`, `global.css` |
| 19 | Sem a cena, os textos dos projetos eram escuros no fundo escuro | A cor contava com o branco da cena. Agora fica a clara | `global.css` |
| 20 | Com "reduzir movimento", a página ainda pulava até meia tela sozinha para encaixar no projeto | O encaixe não olhava para o pedido. Agora fica desligado | `scroll.js` |
| 21 | No celular em pé, os lados do painel do corredor viravam listras esticadas | A imagem da cena em pé é mais estreita que o painel, e a última coluna se repetia. Agora ela cobre o painel fechado e vai ao tamanho normal conforme ele cresce. No computador nada muda | `scenes/projetos.js` |
| 22 | Ao sair do último projeto, a imagem do painel do corredor saltava | A câmera da "queda mais alta" esperava embaixo e aparecia no alto num quadro só (4,33 unidades). O Braga escolheu a B, entre três jeitos sem salto: ela sobe devagar desde que o painel aparece, e a queda é a mesma. Com reduzir movimento, ela já espera no alto. Filmes em `material/corredor/painel/` | `scenes/corredor.js` (`PREVIA`), `scenes/gerenciador.js` |
| 23 | No celular, "Projetos selecionados" sumia: letra escura presa na tela, por cima dos painéis escuros e dos nomes dos projetos | O título ficava fixo num ponto da tela. Agora sobe junto com a faixa branca embaixo do primeiro projeto e se apaga antes do segundo | `textos.js` |
| 24 | No celular, os nomes dos projetos cortados na beirada | O painel é mais largo que a tela em pé. O celular ganhou imagens próprias, com o nome mais para dentro | `recursos.js`, `public/projetos/*-leve.webp` |
| 25 | No celular, o nome e a frase do início sumiam no primeiro toque, com o rosto ainda na tela | O texto só ficava com o painel aberto por inteiro. Agora fica até o rosto começar a encolher | `textos.js` |
| 26 | No celular, as últimas linhas do "Sobre" sumiam cedo e o texto passava por cima do "Braga" | O corte era por fração da tela. Agora é na linha da cortina e embaixo do topo | `textos.js` |
| 27 | No celular, "Abra os olhos" não aparecia para quem parava um pouco antes do fim | Agora entra assim que a brasa acende | `textos.js` |
| 28 | No Chrome do iPhone, os prédios da queda sem pintura e sem janelas | [[Desempenho]], "Quarta volta" | `carga.js` |
| 29 | "Ó", "Í" e "Ú" menores que as outras maiúsculas, e o "Ê" com um ponto só em cima | É o desenho da Doto. O site ganhou essas letras com o corpo inteiro, num arquivo pequeno por cima dela (com o sim do Braga) | `src/fontes/doto-acentos.woff`, `global.css`, `tools/gerar_doto_acentos.mjs` |
| 30 | Com a sala de um projeto aberta e o mouse parado, a imagem tremia sem parar | Aberta por inteiro, a conta da abertura perdia um passo num quadro e o ganhava no seguinte: a altura mudava 3,7 px de um quadro para o outro. Aparecia só com o mouse parado, quando o desenho cai de 120 para 60 quadros e o passo dobra. Agora ela pára no alvo: 0,01 a 0,04 px, nos quatro projetos e sem WebGPU | `src/render/scenes/projetos.js` |
| 31 | No celular, a lista de 01 a 04 dos projetos não aparecia | Estava escondida de propósito, por falta de espaço ao lado dos painéis. Agora os projetos são cartões, com número e nome | [[Desempenho]], "Quinta volta" |

(As linhas 17 a 22 são de 2026-12-21; as de 23 a 31, de 2026-12-23.)

Teste novo, com `?debug`: `__medicao.perderPlaca()` finge que a placa caiu.

## Achado e não corrigido

- **No computador, com a internet lenta:** clicar em "Braga" enquanto a página de um projeto ainda está chegando leva ao topo, e a página do projeto abre por cima um instante depois (`recomeco.js`; lido no código em 2026-12-23, não reproduzido). No celular já está resolvido (`simples.js`, `trocando`).

## Não explicado

- Uma vez, no formato de celular, os projetos abriram em branco, sem painel nenhum. Não se repetiu em cinco cargas seguidas iguais. O console tinha um aviso de placa perdida, então o 15 é a causa provável, não provada. (Esse mesmo aviso também aparece ao sair da página.)

## Falta testar

- Um celular de verdade: só houve o formato emulado, com toque simulado.
- O Safari e o Firefox.

## Esperando o Braga

- **"Vamos conversar" e "Contato" não levam a lugar nenhum.** Apontam para as pílulas, que estão fora do site até o fim do projeto.

## Para os refinos do final do projeto (revisão de 2026-12-21)

O Braga pediu para guardar aqui e deixar para o fim: "ao final do projeto iremos fazer alguns refinos".

**Antes de publicar**

- [ ] **Os créditos voltam** ([[Créditos]]): sem eles o site não pode ser publicado. Um push na `main` publica sozinho (`.github/workflows/pages.yml`), e nada o impede enquanto eles estão fora.
- [ ] Os quatro projetos são provisórios ([[Conteúdo do site]]), e textos públicos ainda falam das nossas etapas ("entram na B9", em `src/pages/projetos/[slug].astro`).
- [ ] Não há nenhum meio de contato.
- [ ] O link compartilhado sai sem imagem, sem descrição e sem ícone; não há página 404.
- [ ] O e-mail do autor nos commits: trocar pelo endereço privado do GitHub antes do próximo push.
- [ ] `bonecos/leimos/` (referência) não está no `.gitignore`: um `git add .` a levaria junto.

**Visual e movimento**

- [ ] Na página de um projeto aberta pela lista (clicando no nome), "Vamos conversar" fica quase branco sobre o branco dos painéis: a página troca a cor do texto, e a cena atrás continua clara (visto em 2026-12-23, no computador). A página ainda é provisória.
- [ ] **Na queda (congelada, só com o sim dele):** os raios de luz em volta do escolhido tremem só por coluna, e não ponto a ponto (`cadeia.js`: `hash()` recebe um par de números e só usa o primeiro).
- [ ] No hero, a velocidade do mouse depende da taxa de quadros acima de 125 Hz (`hero.js`).
- [ ] Na queda, um número inválido é possível na chuva quando `gotaMaisPerto` é 0 (`queda.js`). Lido no código, nunca visto na tela.
- [ ] Com `?pilulas`, a câmera da cidade desliza por meio segundo na primeira entrada da queda (`gerenciador.js`, `percorrer`). Fica para a E6.
- [ ] No celular, os painéis dos projetos saem cortados dos lados. Rever com as imagens de verdade.

**Leitor de tela e teclado**

- [ ] Os blocos de texto só existem para o leitor de tela depois que se chega a eles.
- [ ] Com a sala do projeto aberta, o Shift+Tab chega a links que não se veem.

**Peso e código parado**

- [ ] A primeira visita baixa cerca de 6,2 MB. Sobram no site: `public/corredor/braco.glb` (134 KB), uma cópia repetida do decodificador de texturas (585 KB) e o pacote da fonte Silkscreen, sem uso.
- [ ] Código sem uso: o clarão de dois tons e o recorte de silhuetas em `cadeia.js`, parte de `transicoes/comum.js` e de `retrato/analise.js`, o parâmetro `sombra` de `cidade.js`, `PLANOS` e `planoEm` em `queda/roteiro.js`. `rodarBanco`, em `app.js`, usa uma peça interna do three.js.
- [ ] Economias possíveis, não medidas: o corredor em meia resolução enquanto é só um painel; o mapa da aura do hero pronto na carga; parar de escolher blocos da cidade depois de 0,826; o rastro do mouse só com `?debug`.

## Vistos, sem mexer (são escolha, não defeito)

- O MENU não vira "fechar" quando está aberto.
- O painel do projeto é clicável, mas o cursor não muda.
- O MENU, os itens do menu, a lista de projetos e o FECHAR não embaralham com o mouse; no original, todo link e botão embaralha.
- ~~No celular, a lista de projetos fica por cima do painel e se lê mal sobre os escuros.~~ Corrigido no mesmo dia, com a fonte maior: com a tela em pé, o título vai para a faixa branca embaixo do painel.
