---
tags:
  - habilidade
  - processo
aliases:
  - Processo de aprovação
  - Portões
  - Revisão às cegas
  - Opções escritas
  - Reprovação
  - Cópia de teste
---

# Do pedido ao aprovado

## Quando usar

Em trabalho visual em que outra pessoa decide: animação, cena 3D, página, texto.
Serve sobretudo quando as rodadas se repetem e ninguém sabe o que falta.

## O essencial

- **Uma imagem aprovada vem antes do código.** Uma animação passou em todos os testes de movimento e foi reprovada porque o desenho era feio. Nenhum teste perguntava sobre beleza.
- **Uma coisa por vez.** Um vídeo com tempo, luz, névoa e gesto mudando juntos recebeu "ainda falta ajustar", sem ninguém conseguir apontar o quê.
- **Olhar primeiro, medir depois.** O número confirma. Mãos feias passaram na medida de fluidez.
- **Portar vence imitar.** Portar é levar a técnica da referência para o seu projeto, lendo o código dela. Um cenário refeito a partir de vídeos chegou perto; portado, com permissão do autor, ficou igual.
- **Quem fez não serve de único juiz.** Quatro versões de uma mão pareceram aceitáveis a quem as fez, e nenhuma foi aceita.

## Receitas

### A escada

Cada degrau custa mais que o anterior. Só se sobe com um sim. As opções vão numa **folha** (ou **prancha**): uma imagem só, com todas lado a lado, na mesma câmera e luz.

1. **Opções escritas.** Três caminhos, cada um com o que se vê, o risco e uma recomendação. Três ideias já desenhadas foram recusadas de uma vez. Na volta, só por escrito, a escolhida chegou até o produto. O texto serve para escolher a ideia, não a aparência.
2. **Imagem parada**, na câmera e na luz reais, ao lado da versão atual. Uma pergunta fechada: "é isso?".
3. **Filme em tempo real**, com os casos de uso: o normal, o apressado, quem desiste no meio, quem volta.
4. **Aplicar** no produto e conferir que a imagem é a do filme aprovado.

O filme não é formalidade. Só nele apareceram uma luz que apagava no meio do gesto e um dedo que atravessava o objeto.

Movimento descrito em palavras se confirma com referência ou esboço. Uma descrição confirmada por escrito estava errada na posição, no giro e no caminho; um vídeo de 8 s resolveu.

### Quando nenhuma opção serve

- Recusou as três: pare de ajustá-las e volte com ideias novas, por escrito. Se quem decide preferir fazer a própria, use a dela: a frase de uma página saiu assim.
- (Conhecimento geral, não testado no projeto.) Pergunte o que se salvaria de cada uma. Se a pessoa só decide vendo, junte a cada opção um esboço, os três com o mesmo acabamento. Se quer misturar duas, combine qual manda e o que vem da outra.

### A cópia de teste

- Copie o projeto e mude só a cópia. O produto continua inteiro enquanto se decide.
- Ao aplicar, leve só o necessário e compare quadro a quadro com o filme aprovado. Num caso: 57 quadros, diferença zero.

### Portões

Portão é o ponto em que o trabalho para até receber o sim.

- Cada etapa tem entregável, teste, critério de passar e uma saída escrita para quando não passa.
- Neste projeto, no máximo três rodadas por etapa. Depois vale a saída escrita, e não mais um ajuste. Mais uma rodada só a pedido de quem decide.
- Fixe o critério antes de ver o resultado. Medida errada se corrige com registro.
- Junte numa rodada só as perguntas que dependem de quem decide. A mudança grande vai em separado: um "sim" a uma lista não a cobre.

### Comparação lado a lado

- Mesma janela, mesmo ponto, mesmo instante. Partículas e luzes que andam sozinhas enganam capturas tiradas em momentos diferentes.
- Ponha sempre a versão atual entre as opções. Ela pode ganhar.

### Revisão às cegas

1. Mostre as versões sem dizer qual é a atual.
2. Use revisores que não conhecem o trabalho. Aqui foram agentes de IA, em geral de dois a cinco por rodada.
3. Pergunte o que leem primeiro, qual preferem e o tamanho da diferença ("clara" ou "pequena").
4. Corrija o que se repete e refaça a rodada.

O que ela faz bem: achar defeitos. Numa imagem, apontou que a boca não existia no tamanho real; numa revisão de código, sete defeitos antes da entrega.
O que ela não faz: prever a aprovação. Um cabelo novo venceu na rodada final e foi recusado. Quando a folga é pequena, diga isso.

### Ler uma reprovação

| O que se ouve | O que costuma ser | O que fazer |
| --- | --- | --- |
| "Muito feio", "grotesco", várias vezes | O método, e não o ajuste | Parar. Montar uma folha de diagnóstico com alternativas de outra origem e perguntas fechadas |
| "Ainda falta ajustar" | Mudou coisa demais de uma vez | Voltar ao roteiro, uma etapa por vez |
| "Não percebi diferença" | O efeito é pequeno, ou age onde ninguém olha | Medir quanto da imagem muda; trocar a abordagem |
| "Sem fluidez" | Pausa morta ou arranque brusco | Ver [[Movimento fluido]] |
| "Causa estranhamento, mesmo sendo legal" | A ideia, e não a execução | Guardar o trabalho e tentar outra ideia |
| "Um pouco mais escuro" | Aprovado, com um ajuste | Ajustar só isso |

A folha de diagnóstico foi a virada da mão recusada em quatro rodadas. Mostrou mãos fechadas de modeladores, intactas, ao lado do punho reprovado, com regiões numeradas. Três das mãos prontas foram aceitas na hora. O defeito era o método, e não o gesto.

Guarde o que agradou dentro do reprovado: de um filme recusado ficou a cena final.

### Portar em vez de imitar

1. Peça a permissão por escrito: código, modelos, texturas, fontes e a forma do crédito, item por item (a lista é conhecimento geral). Ela só vale para o que é do autor: aqui, a fonte do site dele era de outra empresa.
2. Leia o código. Aqui a leitura foi no navegador, com o código minificado (encurtado, com nomes de uma ou duas letras). Nas ferramentas do Chrome, "Network" lista os arquivos e "Sources" mostra o código (conhecimento geral).
3. Anote o nome de cada peça da referência ao lado da sua, e meça os valores com a página rodando, em mais de um tamanho de janela.
4. Porte peça por peça: geometria, depois luz, depois passagem. Compare em três colunas: referência, nova e anterior.
5. Escreva o que ficou diferente de propósito.

A leitura derrubou suposições: as "paredes de reflexo" não eram objetos, eram um cálculo.

### Relatório

PASSOU, FALHOU ou NÃO TESTADO, com a evidência. "Celular simulado" não é "celular". Uma prancha ou um filme por pergunta.

## Armadilhas

- **Ajustar curvas em laço.** Três rodadas de números corretos, com uma pose impossível vista da câmera. Olhe a pose no ângulo final antes de medir.
- **Confiar na montagem.** Uma prancha montada sobre uma captura não é o produto. Teste um pedaço nele antes de produzir tudo.
- **Repetir o que já falhou.** Mantenha uma tabela com o que se tentou, o que mostrou e a decisão. Leia antes de propor.
- **Regra velha.** Quando a direção muda, atualize as regras escritas no mesmo dia.
- **Deduzir a referência.** Descreva só o que ela mostra; dúvida vira pergunta.

## De onde veio (notas do projeto de origem)

[[Processo e portões]] · [[Erros que não se repetem]] · [[Tentativas]] · [[Porte do corredor]] · [[Plano das pílulas]] · [[Roteiro da entrada]] · [[Refino da queda]] · [[animation-checklist]]

Ver também: [[Medir e testar]] · [[Design de página e texto]] · [[Mãos e corpos]]
