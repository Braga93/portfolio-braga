---
tags:
  - queda
  - texto
criado: 2026-12-15
---

# Fim da queda

Pedido do Braga em 2026-12-15: o efeito que tirava as letras do topo e montava com elas "E esta esperança está morta" "ficou bem clichê e esteticamente feio, ficou imaturo comparado ao resto do site". O fim tem de continuar sério e tenso.

**O que saiu:** as letras comidas e a frase montada (`scripts/erro-pagina.js`, guardado no commit `8150152`). O topo agora fica parado a queda inteira. O Devorador continua comendo a imagem e a rua, que é o que foi aprovado.

## Por que não funcionava

- A frase explicava o que a imagem tinha acabado de mostrar. Ele foi engolido e a luz apagou: dizer que a esperança morreu tira o peso disso.
- As letras tortas e de fontes misturadas lembram cartaz de terror ou bilhete de resgate.
- O olho ia para o truque das letras, e não para a brasa.

## A regra nova

O texto diz menos que a imagem, aparece uma vez e não se mexe.

## Os três caminhos

Estão no site, para rolar e comparar. A prancha é `testes/queda/fim-da-queda.jpg`.

| | O que é | Efeito | Outras palavras possíveis |
| --- | --- | --- | --- |
| **A** · `?fim=a` | O silêncio: nenhum texto | Só a brasa | |
| **B** · `?fim=b` | O registro: uma linha no canto, como a leitura de um aparelho. O mundo é das máquinas, e elas só anotam | Aparece de uma vez, sem clarear | "Nenhum sinal de vida." (no site) · "Sinal perdido." · "Sem resposta." |
| **C** · `?fim=c` | A frase debaixo da brasa, que a ilumina: clara no meio, mais escura nas pontas | Clareia em 2,4 s e para | "Abra os olhos" (no site) · "Acorde" |

**Recomendação: C.** É o único que leva a algum lugar: a frase é a deixa para as pílulas, onde os olhos se abrem de verdade ([[Plano das pílulas]]). Por isso ele é o que aparece sem `?fim=` enquanto o Braga não escolhe.

Escolhido um, os outros saem de `src/data/secoes.js`, `src/scripts/textos.js` e `src/styles/global.css`.

## O texto do começo

"Um mundo pós-apocalíptico, completamente dominado por máquinas. Resta apenas uma única esperança para a humanidade" tem o mesmo problema: explica a história, e a "esperança" dele respondia à frase que saiu. O texto é do Braga e não foi mexido. Uma sugestão, que combina com o C:

> A cidade não dorme. Ele nunca acordou.
