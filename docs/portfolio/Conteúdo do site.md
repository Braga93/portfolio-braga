---
tags:
  - conteudo
---

# Conteúdo do site

O que o site ainda mostra como provisório, e o que o Braga precisa mandar para trocar. Pedido dele, 2026-12-23: "vamos começar a preencher os cards dos projetos e mudar os textos do site que só têm placeholders por enquanto". Os textos entram com as palavras dele; o que for proposta do assistente fica marcado como rascunho até ele aprovar.

## Os quatro projetos

Cada projeto aparece em três lugares, com os mesmos dados (`src/data/projetos.js`): o painel e a sala, no computador; o cartão, no celular; e a página dele (`/projetos/<nome>`).

| Campo | Onde aparece | Hoje |
| --- | --- | --- |
| Nome | no painel, na lista, na sala, no cartão | "Projeto um" a "Projeto quatro" |
| Resumo, uma ou duas frases | na sala e no cartão | "Texto provisório do … projeto." |
| Função dele no projeto | na sala e no cartão | inventada, para ocupar o lugar |
| Imagem deitada, de 1600 × 1012 px | no painel, na sala e no cartão | cor lisa com o nome |
| Link, se o projeto estiver no ar | ainda não tem lugar: entra na sala e na página | não há |

A lista aceita mais ou menos de quatro; no computador, a altura da seção (`520vh`, em `src/data/secoes.js`) muda junto: uma tela por projeto.

## Os textos

| Onde | Hoje | De quem é |
| --- | --- | --- |
| Início, embaixo do nome | "// condenado à perfeição" | do Braga, a assinatura dele (2026-12-24) |
| Início, a frase | "Full stack dev. Sites e design feitos só para você. Explicar não basta: veja com os próprios olhos." | escolhida pelo Braga em 2026-12-24 (abaixo) |
| Sobre | "Em um mundo repleto de sites feitos por “robôs”, eu procuro me destacar. Afinal, de que adianta ser absoluto quando se pode ser superior?" | do Braga (2026-12-24), com a grafia corrigida e sem complemento (abaixo) |
| A queda | "Um mundo pós-apocalíptico, completamente dominado por máquinas. Resta apenas uma única esperança para a humanidade." | do Braga |
| O fim da queda | "Abra os olhos" | escolhido pelo Braga |
| Página de cada projeto | "Imagens, descrição e função entram na B9." | nota interna que ficou à vista, no computador |

## O contato

Desde 2026-12-27, a pílula vermelha abre o contato ("Veja até onde vai a toca do coelho"). Sem a seção das pílulas, "Vamos conversar", no topo, e "Contato", no menu, abrem a mesma tela. O título é do pedido do Braga; "Conte a sua ideia. O resto é comigo." é rascunho do assistente. Hoje ela mostra só o GitHub dele. **Falta o e-mail:** ele pediu um, mas não disse qual, e o pessoal não entra sem o sim dele. É um campo só: `email`, em `src/data/contato.js`.

## Antes de publicar

- O link compartilhado sai sem imagem, sem descrição e sem ícone, e não há página de endereço errado (404).
- Os créditos ([[Créditos]]).

## A primeira tela (2026-12-24, escolhida a opção 1, já no site)

O pedido dele: o texto de então estava "bem profissional, porem bem vago, e nao tem uma cara de 'eu'". As frases que ele considera a assinatura dele: "Condenado à perfeição" e "Por que ser absoluto quando se pode ser superior?". O que ele diria que faz: full stack, sites e design feitos para o cliente. E uma referência a uma fala marcante de Matrix.

Nas três, "// condenado à perfeição" entra embaixo do nome, no lugar de "// portfólio" e "©2026". Muda só a frase da direita:

| Opção | Frase | De onde vem |
|---|---|---|
| 1, recomendada | Full stack dev. Sites e design feitos só para você. Explicar não basta: veja com os próprios olhos. | A fala em que Morpheus diz que a Matrix não se explica, só se vê: vem logo antes da escolha das pílulas, que é o fim do site, e conversa com "Abra os olhos" |
| 2 | Full stack dev. Sites e design feitos só para você. Eu abro a porta. Quem atravessa é você. | A fala da porta, no treino de luta ("mostrar a porta" também é mandar alguém embora; por isso "abro") |
| 3 | Por que ser absoluto quando se pode ser superior? Full stack dev. Sites e design feitos só para você. | As duas frases dele, sem o filme |

As falas são adaptadas, não copiadas. As duas cenas foram conferidas no Wikiquote em inglês; a tradução oficial brasileira não foi achada. Três leitores automáticos às cegas (cliente, contratante e revisor), com uma redação um pouco anterior ("construídos" no lugar de "feitos", "mostro" no lugar de "abro"): 1, média 8,2; 2, 7,7; 3, 6,2; a de hoje, 5,2. As imagens e o modo de refazê-las estão em `material/textos/hero/`.

## O "Sobre" (2026-12-24)

Parte da outra frase dele, "Por que ser absoluto quando se pode ser superior?", e da cena em que o texto aparece: braços iguais fazendo peças iguais. O texto de hoje compara o Braga a uma máquina, no lugar em que as máquinas são a ameaça.

| Opção | Texto |
|---|---|
| 1, recomendada | Máquinas repetem a mesma peça. Eu nunca faço o mesmo site duas vezes: cada um tem que superar o anterior. Por que ser absoluto quando se pode ser superior? |
| 2 | Por que ser absoluto quando se pode ser superior? O absoluto já parou. Eu continuo: cada projeto tem que superar o anterior. |
| 3 | Quem só segue as regras entrega tudo igual. Eu aprendo cada uma para saber qual dobrar e qual quebrar. Por que ser absoluto quando se pode ser superior? |

A 3 adapta a fala de Morpheus no treino de luta, conferida no Wikiquote em inglês. O sentido da frase dele (absoluto é o que parou; superior é o que segue melhorando) é leitura do assistente: o Braga confirma.

Nove textos, três leitores automáticos às cegas (cliente, contratante e revisor): 1, média 8,6; 2, 7,3; 3, 6,8; o de hoje, 3,8, o último. Depois das notas, a 1 ganhou "cada um tem que superar o anterior" (os leitores pediram uma ligação com a pergunta final) e a 2 trocou "só termina quando supera" por "tem que superar". Imagens em `material/textos/sobre/`.

**A escolha:** nenhuma das três. O Braga escreveu a dele, que já está no site: "Em um mundo repleto de sites feitos por “robôs”, eu procuro me destacar. Afinal, de que adianta ser absoluto quando se pode ser superior?" Para ele a frase "ficou perfeita", só "um pouco curta". Viu dois complementos em imagem e ficou só com a frase dele ("Deixe só a minha frase"). Os que ficaram de fora:

| Complemento | Média às cegas |
|---|---|
| "A esteira só entrega cópias. Eu saio da linha." | 8,5 |
| "Seguir o padrão é uma escolha. Eu fiz a outra." (aponta para as pílulas) | 7,0 |
| Sem complemento | 7,2 |

Cuidado do assistente para os próximos textos: não prometer "feito à mão" nem "sem inteligência artificial", porque o site é feito com a ajuda dela.

## O carrossel dos projetos (2026-12-24, em teste, à espera do Braga)

O pedido dele: "eles devem ter uma lista de 4 fotos para um mini 'carroceu' dentro do clique dos projetos e por exemplo quando eu rolo e paro na foto essa foto que vira a capa, ou seja todas tem que ter um potencial de capa".

Está pronto na cópia de teste (`material/projetos/lab/`, `sala-lab` em `launch.json`, porta 4334); o site não mudou. O filme é `material/projetos/prints-no-carrossel.mp4` (o de antes das telas de dentro: `carrossel-dos-projetos.mp4`).

- **Na sala:** a foto do meio, as vizinhas ao lado num arco (como no original), a luz da foto no escuro em volta, o reflexo no chão, as miniaturas e os links. Rolar passa uma foto por estalo da roda; no touchpad a fila acompanha o gesto e assenta na foto mais perto. Também passam: setas, Home e End, clique nas vizinhas e nas miniaturas, dedo.
- **Muda uma regra antiga:** rolar fechava a sala. Agora ela fecha no "FECHAR" ou no Esc.
- **A capa:** a foto em que se para fica no painel, na lista. Vale até recarregar a página.
- **A página de cada projeto** (e o celular) ganha as mesmas imagens, a função e os links; sai a nota interna da B9.
- **As fotos:** geradas no Gemini, baixadas pelo Braga. `material/projetos/prepara.py` recorta e corrige três coisas: a mesa dos cubos encostava nas beiradas, a parede clara do Agente sumia no branco da página, e a comanda vinha em branco (ganhou um pedido à mão). As que não são capa chegam depois de o site abrir.

### As telas de dentro

A ideia do Braga, no mesmo dia: "acho que seria viavel algumas prints do dentro do projeto, do pages em tela cheia e por ai dentro talvez? mostraria um pouco do projeto em si". Cada projeto passa a ter sete imagens: as quatro fotos e, entre elas, três telas (`telas`, em `src/data/projetos.js`). Elas também viram capa.

| Projeto | Telas | De onde vêm |
|---|---|---|
| Agente de Campanhas | campanha de exemplo; a conversa; outros estilos | O código do projeto, rodado no computador dele em modo simulação, com um cliente de exemplo (`prints/agente.py`). Ele não tem página no ar. Em "a conversa", os textos, os botões e as peças são os do bot; a janela em volta é nossa (`prints/conversa.py`), e não uma captura do Telegram: o rodapé dela diz que é um exemplo, em simulação. Os textos são os modelos prontos do bot: sem chave de IA, nenhum foi escrito por ela |
| Habit Tracker | o painel do dia; o coach; as medalhas | A demonstração no ar, com os dados de exemplo dela |
| Fenda do Burguer | a loja; a comanda; no celular | A página no ar |
| Braga Effects | as duas pílulas; os efeitos; os cards | "As duas pílulas" e "os cards", a página de exemplo do repositório (a primeira, com os dois modos lado a lado). "Os efeitos" é uma prancha nossa (`prints/efeitos.html`), feita com as classes e as variáveis da biblioteca: a chuva, o botão, o cubo e o card de revelação, apagado e aceso |

- **Ampliar:** um clique na foto do meio a leva a quase a tela inteira, para se ler o que está escrito; a faixa da fita para, e as falhas diminuem. Outro clique, "VOLTAR" ou Esc a põem no lugar.
- **Arrastar com o mouse** também passa as fotos. Quem volta atrás no meio do arrasto fica na foto em que estava.
- `prints/print.mjs` tira as capturas, e `prints/prepara.py` as monta e grava. A luz de cada tela na sala fica ao lado do nome dela, em `src/data/projetos.js`: o brilho da TV estoura as claras e apaga as escuras. Na página do projeto e no celular, a imagem é a original.
- **Retoque numa captura:** no título da loja da Fenda, a vírgula de "VERDADE," encosta no "O" de "FUNDO", e se lê "FUNDÓ". Na imagem, as linhas do título ficaram um pouco mais afastadas. O conserto no projeto é a entrelinha do `h1`, de 0,9 para 1,08. Em "as duas pílulas", o subtítulo da página saiu da imagem (o motivo está no fim desta nota).

### Os textos

Os textos, rascunhos do assistente até o Braga aprovar, conferidos no código de cada projeto:

| Projeto | Resumo | Função |
|---|---|---|
| Agente de Campanhas | O dono do negócio conversa com um bot no Telegram e manda a foto do produto. O bot devolve textos, carrossel e anúncio para aprovar. A IA escreve. O código confere. Quem decide é o dono. | Produto, back-end em Python e agentes de IA |
| Habit Tracker | Todo hábito tem um gatilho, uma rotina e uma recompensa. Aqui ele também tem XP, medalhas e um coach que mostra quais hábitos estão em risco. | Full stack: telas em React, servidor em FastAPI e testes |
| Fenda do Burguer | Uma hamburgueria no fundo do mar. O cliente monta a comanda, e o pedido sai pronto para o WhatsApp. O cardápio se edita num painel. A loja é fictícia. A fome é real. | Design e front-end em React |
| Braga Effects | Os 26 efeitos visuais para sites que eu queria ter encontrado quando comecei, perdido e sem rota. Copie, misture e faça o seu. | Criação, CSS e documentação |

Os três pontos abaixo ficaram para 2026-12-26, a pedido do Braga (há um lembrete agendado no aplicativo, às 10h).

**No projeto da Fenda, fora deste site:** o pedido vai para um número de exemplo (5511999999999, em `src/data/seedData.js`), e a página da loja não avisa que é fictícia. Quem testar pode mandar os dados a um desconhecido.

**No projeto do Braga Effects, fora deste site:** o subtítulo da página de exemplo, "Efeitos extraídos e generalizados dos projetos enviados.", soa como resposta de assistente. Vale trocar; precisa do sim do Braga. Na tela do carrossel, essa linha ficou de fora.

**No projeto do Habit Tracker, fora deste site:** o coach às vezes monta uma frase sem sentido ("logo depois de 'Antes de dormir'") e escreve "dia(s)" e "hábito(s)".

**Um tranco que ensinou:** sublinhado (`text-decoration`) com sombra borrada no texto parava a tela por 0,13 s na primeira vez que aparecia. A linha dos links é uma borda.
