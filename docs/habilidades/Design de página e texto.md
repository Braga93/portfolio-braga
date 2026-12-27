---
tags:
  - habilidade
  - design
  - texto
aliases:
  - Tipografia
  - Legibilidade sobre 3D
  - Texto do site
  - Fontes com acento
  - Cartões
  - Hierarquia
---

# Design de página e texto

## Quando usar

Ao pôr texto sobre uma cena 3D ou imagem em movimento, escolher tamanhos de letra, escrever as frases de um site ou resumir projetos em cartões.
Os números vêm de um portfólio 3D em tela cheia, com pouco texto.

## O essencial

- **O texto diz menos que a imagem.** Uma frase que explicava a cena tirou o peso dela e foi reprovada. Ficaram três palavras, uma vez, sem se mexer (exemplos abaixo).
- **O efeito não pode roubar o olho.** Letras tortas de fontes misturadas levavam a atenção para o truque, e não para a cena.
- **Frase específica vence frase vaga.** Diga o que a pessoa faz, para quem, e algo que só ela diria.
- **A letra cresce com a tela.** Tamanho fixo só parece certo na largura em que foi copiado.
- **O fundo claro é o inimigo do texto claro.** Sobre 3D o fundo muda a cada instante. O texto leva a própria proteção.
- **Uma informação por nível.** Nome grande, uma linha de assinatura, uma frase à direita.

## Receitas

### Tamanho que acompanha a tela

Tudo em `rem` (medida relativa ao tamanho de letra da página), com a base no `html`:

```css
html { font-size: clamp(16px, 9.33333px + 0.555556vw, 32px); }
```

Dá 16 px até 1200 de largura e 20 px em 1920. Para copiar a tipografia de uma referência, meça em várias larguras (aqui foram sete) e procure a regra.

### Texto claro sobre cena 3D

```css
text-shadow: 0 0 3px rgb(0 0 0 / .8), 0 0 12px rgb(0 0 0 / .75), 0 0 28px rgb(0 0 0 / .6);
```

- A camada curta segura o contorno; as largas apagam o que é claro em volta.
- No celular, onde o texto cruzava uma área acesa, entrou também um `radial-gradient` escuro atrás do bloco, com 62% no centro e zero na borda.
- No fundo branco, texto escuro e sem sombra.
- Linhas de no máximo 42 caracteres (`max-width: 42ch`).

### Fonte de pontos ou de pixels

- Nos pesos de 400 a 800 o fundo aparece entre os pontos, e o texto fica cinza em qualquer tamanho. O peso 900 resolveu.
- Escuro sobre claro, os pontos parecem menores: um contorno de 0,45 px na mesma cor os devolve.

### Fonte com acento em português

- Antes de escolher a fonte, compare "Ó", "Í", "Ú", "Ê" e "Ã" com as maiúsculas sem acento. Na fonte de pontos, "Ó", "Í" e "Ú" eram menores que as outras, e o circunflexo do "Ê" era um ponto só.
- O conserto foi um arquivo pequeno só com essas letras: a maiúscula de sempre com o acento por cima. Ele usa o mesmo nome de família, e o `unicode-range` diz em que letras vale:

```css
@font-face {
  font-family: 'Doto'; /* a mesma família da fonte original */
  src: url('acentos.woff') format('woff');
  font-weight: 900;
  font-display: swap;
  unicode-range: U+C0-C3, U+C9-CA, U+CD, U+D3-D5, U+DA;
}
```

- A licença precisa permitir a mudança. Ali era a SIL OFL, sem nome reservado.
- Pré-carregue a fonte dos títulos (`<link rel="preload" as="font" crossorigin>`), para a letra não trocar à vista.

### Entrada e saída do texto

- Entra em 0,5 s, freando forte; sai em 0,15 s.
- O efeito de letras embaralhadas durou 700 ms. Com "reduzir movimento", o texto aparece pronto.

### Frases reais, antes e depois

| Lugar | Antes | Depois | O que mudou |
| --- | --- | --- | --- |
| Fim de uma cena trágica | "E esta esperança está morta" | "Abra os olhos" | Não repete a imagem; aponta para a cena seguinte |
| Primeira tela | "Desenvolvedor. Sites e experiências em 3D para a web, construídos peça por peça." | "Full stack dev. Sites e design feitos só para você. Explicar não basta: veja com os próprios olhos." | Diz para quem é e convida a olhar |
| "Sobre" | "Trato cada projeto como uma máquina: cada peça no lugar [...]" | "Em um mundo repleto de sites feitos por “robôs”, eu procuro me destacar. Afinal, de que adianta ser absoluto quando se pode ser superior?" | Na cena, as máquinas são a ameaça, e a antiga punha o autor do lado delas. A nova traz a assinatura dele |

Tamanho: as duas apresentações aprovadas têm 99 e 137 caracteres. Como alvo, até uns 140; sobre uma cena que já emociona, poucas palavras. O alvo sai desses casos, e não de um teste de leitura.

### Escrever a frase principal

1. Peça à pessoa as frases que ela considera dela e o que ela responde quando perguntam o que faz.
2. Escreva três opções e diga de onde vem cada uma.
3. Mostre no lugar de verdade, em imagem, no computador e no celular.
4. Peça notas às cegas (sem dizer qual texto é o atual) a leitores com papéis diferentes: cliente, contratante, revisor. Aqui foram leitores automáticos, e o texto antigo ficou em último nas duas vezes (5,2 e 3,8, contra 8,2 e 8,6 do primeiro).
5. A nota ordena; quem escolhe é o dono do texto. Num dos casos ele não quis nenhuma das três e escreveu a própria.

Não prometa o que não é verdade, como "feito à mão" num site feito com ferramentas.

### Resumo de projeto (modelo de rascunho, ainda não aprovado)

- O que a pessoa faz ali, o que o sistema devolve, e um detalhe que só aquele projeto tem. Frases curtas, uma ideia em cada.
- Ao lado, função exercida e links. Confira cada afirmação no código do projeto.

### Imagens de projeto

- Se qualquer foto pode virar a capa, todas precisam de um assunto central e respiro nos lados.
- Misture telas reais do projeto às imagens de clima: só elas mostram o que ele faz.
- No celular, cartões simples tomaram o lugar dos painéis 3D, mais largos que a tela em pé ([[Celular e navegadores]]).
- A mecânica do carrossel está em [[Interação e página]].

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| A coluna sai da tela no celular | Três colunas em 375 px | Menos colunas abaixo dessa largura |
| O nome do projeto é cortado | Letra dentro de uma imagem mais larga que a tela | Imagem própria para o celular, com o nome longe da beirada |
| Um título fixo some sobre a cena | Letra escura presa na tela enquanto o fundo muda | Fazê-lo subir com a faixa clara, ou trocar a cor |
| A tela para 0,13 s na primeira vez | Sublinhado com sombra borrada (visto uma vez) | Usar borda no lugar de `text-decoration` |
| Texto invisível quando o 3D falha | A cor contava com o fundo da cena | Uma cor segura para quando não há cena |

Botão difícil de acertar e página que pula ao abrir o menu: [[Interação e página]].

Antes de publicar, confira: textos provisórios, botões sem destino, imagem e descrição do link compartilhado, ícone e página 404.

## De onde veio (notas do projeto de origem)

[[Conteúdo do site]] · [[Fim da queda]] · [[Caça de bugs]] · [[Decisões]] · [[Tentativas]] · [[Créditos]]

Ver também: [[Interação e página]] · [[Do pedido ao aprovado]] · [[Escala, medo e composição]]
