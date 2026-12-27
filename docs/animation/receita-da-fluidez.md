---
tags:
  - animacao
aliases:
  - Receita da fluidez
  - Mesa de fluidez
---

# Receita da fluidez

O que faz um movimento parecer fluido neste projeto, em números, e o portão que todo movimento novo passa antes de chegar ao Braga. Escrita em 2026-12-04, depois de a F2 da queda sair robótica ([[Tentativas]]). Complementa [[organic-motion]] e [[principles]], que já tinham a teoria, mas ela nunca tinha virado portão.

## De onde vêm os números

- **O braço do corredor (B6),** em 2026-12-04, o único movimento do site que o Braga considerava fluido. É um clipe animado por uma pessoa, do site original, usado com a permissão do autor e com crédito: 121 chaves em 5 s, 24 por segundo. O site calcula as poses dele uma vez, 60 por segundo, com os ângulos interpolados, e a placa as lê (`assarOssos`, em `src/render/corredor/original.js`). Os números dele servem de régua; o clipe não se copia para outras cenas.
- **A captura de movimento de alcances reais,** em [[organic-motion]].
- **O vídeo do clone gravado pelo Braga,** em [[Referências]].

## As cinco regras, medidas no braço

| Regra | No braço (medido em 2026-12-04) | Como vale aqui |
| --- | --- | --- |
| 1. Devagar, rápido, devagar | Em todo trecho, o pico de velocidade fica entre 42% e 62% do caminho | Pico entre 35% e 65% de cada trecho. Nunca começar nem terminar no pico |
| 2. As partes não começam juntas | Punho aos 0,25 s, cotovelo aos 0,33 s, ombro aos 0,62 s | Em gente, o centro vai primeiro: tórax, úmero, antebraço de 110 a 175 ms depois, punho de 240 a 310 ms depois ([[organic-motion]]). Nenhum par de partes começa ou para na mesma chave |
| 3. Ritmos em camadas | O ombro faz um arco de 1,08 s; dentro dele, o cotovelo e o punho fazem frases de 0,67 s | A parte grande tem frase longa; as pequenas, frases curtas dentro dela |
| 4. Pausa viva | 0,17 s parado antes de descer; 0,9 s parado no toque | Entre duas ações há um vale de velocidade baixa, e nunca tudo parado: a primeira acaba numa cauda longa, que ainda anda devagar enquanto a seguinte começa. Nenhum trecho de mais de 0,2 s com tudo parado; entre os dois picos, um vale abaixo de um quarto do pico por pelo menos 0,15 s |
| 5. A parte leve é mais rápida | Punho até 5,5 rad/s; ombro até 2,2 rad/s | Mão e antebraço mais rápidos que o tronco, que carrega o peso |

No clone, o vídeo do Braga deu: esticar em 0,6 s, com a mão abrindo em garra; os dedos fecham no fim, em cerca de 0,1 s; puxar em 1,4 s.

## O meio: interpolar pose, não misturar imagem

- **Clipe:** o site calcula a pose intermediária de verdade a cada quadro da tela. É o que fazem o escolhido e o gigante. O braço lê poses de verdade já calculadas, 60 por segundo, e por isso é fluido.
- **Atlas:** entre dois desenhos, a mistura mostra os dois ao mesmo tempo, o que dá uma imagem dupla. Nenhuma curva conserta isso. Serve para o que é lento ou pequeno, onde o salto não aparece.

Onde a fluidez é o ponto, o movimento vai em clipe.

## Como montar um movimento novo

1. **Fonte de tempo:** um vídeo do Braga ou uma medição, não só imagens. Anotar a duração de cada trecho.
2. **Poses-chave:** as aprovadas (nas pílulas, as pranchas da E1).
3. **Atraso por parte,** pela regra 2.
4. **Espaçamento de cada trecho,** pela regra 1.
5. **Pausa viva entre as ações,** pela regra 4: nunca tudo parado.
6. **Velocidades por peso,** pela regra 5.
7. **A mesa de fluidez.** Só o que passa vai para o Braga, com o gráfico junto.
8. **O Braga julga o movimento no site,** rolando. Imagem parada serve só para julgar pose.

## A mesa de fluidez (o portão)

Um script lê as curvas do movimento (a ação no Blender ou o clipe exportado), desenha a velocidade de cada parte ao longo do tempo e reprova:

1. Duas partes que começam ou param na mesma chave.
2. Um trecho com o pico de velocidade fora da faixa de 35% a 65%.
3. Uma pausa morta: mais de 0,2 s com tudo parado entre o começo e o fim do movimento. Ou uma pausa que não se lê: entre os picos de duas ações seguidas, a velocidade não fica abaixo de um quarto do pico por pelo menos 0,15 s.
4. Um laço com salto de velocidade na emenda (a velocidade no fim tem de ser igual à do começo).

O relatório traz o gráfico e a lista do que reprovou. A mesa do gigante é `tools/gigante_fluidez.py`. A da massa dos clones, que saiu do site (`tools/queda_fluidez.py`), ainda cobra a pausa antiga no item 3. Corrigir curvas é permitido só para passar nesses quatro itens, até 3 rodadas; ajustar curva fora disso continua proibido ([[Tentativas]]).

**O que anda com a rolagem** (o tombo, o giro e a descida do escolhido na queda, 2026-12-08): a mesma régua, medida na rolagem em vez do tempo, está em `tools/medicao/fluidez.mjs`. Ela corta cada curva de `src/render/scenes/queda-coreografia.js` em trechos e reprova o pico fora de 35% a 65%, o trecho que começa ou termina rápido, salto, quina, tranco, parada abrupta e trava (pausa longa entre duas ações). Passa antes de o Braga ver, com o gráfico junto. Nasceu de uma falha: o tombo de 2026-12-07 acelerava até deitar e parava de uma vez, e o Braga viu a parada antes da mesa.

## A pausa viva e a emenda entre as ações (pesquisa de 2026-12-20)

Nasceu de uma reprovação. Nas mãos do gigante das pílulas ([[Roteiro da entrada]], E3, parte 2) o movimento passava nos quatro itens da mesa, e o Braga disse: "a pausa seguida do movimento brusco deixou sem fluidez, faça uma pesquisa para utilizar de técnicas que deem uma fluidez natural para o movimento antes de testar linhas". Medido, o que ele viu era isto: 0,62 s com todos os canais em zero (uma pausa morta), e logo depois o punho indo de parado a 218°/s em 0,29 s, sem nada que o preparasse. A regra 4 daqui dizia então "toda ação termina numa pausa curta": estava cumprida ao pé da letra e era a causa.

O que as fontes dizem, e como passa a valer:

| Técnica | O que as fontes dizem | Como vale aqui |
| --- | --- | --- |
| **Pausa viva** (moving hold) | Numa pausa o personagem segura a pose, mas nunca fica parado de todo. Dois jeitos: passar do ponto e assentar, ou uma chegada longa e sutil à pose. Movimento demais fica flutuante; de menos, congela. O impulso de onde ele veio tem de continuar na pausa | É a regra 4, para todo movimento novo: entre duas ações há um vale de velocidade baixa, e não um zero. A ação anterior acaba numa cauda longa, que ainda anda devagar enquanto a seguinte começa |
| **Antecipação** | Antes da ação, um movimento pequeno no sentido contrário, que arma a energia e avisa o olho. Coisa pesada demora mais para sair | De um terço à metade da duração da ação (já estava em [[dramatic-timing]]). Sem ela, o gesto nasce do nada |
| **Quem puxa e quem é arrastado** | As partes não se mexem juntas: o pulso puxa a mão e os dedos, e o que é arrastado fica para trás; o mais pesado atrasa mais. É o que dá continuidade de uma frase de movimento para a seguinte | A raiz (o pulso) sai antes; a ponta (o punho) primeiro fica para trás e só depois vai. A antecipação e o arrasto são o mesmo gesto, com motivo físico |
| **Frases sobrepostas** | Na medida de gente, um movimento composto são sinos de velocidade que se sobrepõem: o segundo começa antes de o primeiro acabar, e a velocidade não volta a zero entre eles | Nenhum instante com tudo parado entre o começo e o fim da parte |
| **Peso e escala** | O leve é rápido, o pesado é lento; velocidade constante não tem peso; nos monstros de cinema, a escala se vende com a subida lenta e a aceleração para o impacto. Rápido demais quebra o tamanho | Um gesto do gigante não dura menos que os outros gestos dele (a cabeça leva 2 s para desfazer 22°; o tombo das mãos levava 0,7 s para 90°) |
| **Arcos** | A mão de gente desacelera onde o caminho curva mais | No gigante, o arco vem do punho girando no pulso, que avança reto (subir um pouco o pulso na antecipação foi testado e saiu: quase não se via) |

O item 3 da mesa, para todo movimento novo (`tools/gigante_fluidez.py` já mede assim):

- **Sem pausa morta:** entre o começo e o fim da parte, nenhum trecho de mais de 0,2 s com todos os canais parados.
- **A pausa se lê:** entre os picos de duas ações seguidas há um vale em que a velocidade fica abaixo de um quarto do pico por pelo menos 0,15 s. A ferramenta só mede isto nas mãos, entre a viagem e o tombo.
- O item 3 antigo (pausa de verdade entre duas ações do mesmo canal) não vale mais para nenhum movimento novo: reprovava justamente a emenda que dá a fluidez.

Fontes: [Animation Mentor, sobre a pausa viva](https://animationmentor.com/blog/why-all-animators-need-to-master-the-moving-hold); [AnimSchool, "Animating Nothing"](https://blog.animschool.edu/?p=858); [Blender 2.5 Character Animation Cookbook, "Hold, but not still"](https://www.oreilly.com/library/view/blender-25-character/9781849513203/ch09s03.html); [UIC, os princípios da animação: arrasto e sobreposição](https://www.evl.uic.edu/ralph/508S99/follow.html); [Brian Lemay, a quebra sucessiva das juntas](https://brianlemay.com/Pages/animationschool/animation/1stsemesteranimation/successivebreaking.html); [School of Motion, a antecipação](https://www.schoolofmotion.com/blog/understanding-the-principles-of-anticipation); [VFX Voice, o peso dos monstros de Rampage](https://www.vfxvoice.com/weta-digital-gives-weight-to-the-giant-monsters-of-rampage/); [befores & afters, o andar do Godzilla](https://beforesandafters.com/2024/05/01/for-godzillas-walk-we-put-a-speedometer-on-his-feet-just-to-see-how-fast-they-go/); [Todorov e Jordan, o movimento do braço com pontos de passagem](https://homes.cs.washington.edu/%7Etodorov/papers/TodorovJNeurophys98.pdf); [Lee, Port e Georgopoulos, submovimentos sobrepostos](https://experts.umn.edu/en/publications/manual-interception-of-moving-targets-ii-on-line-control-of-overl/); [a lei de potência entre velocidade e curvatura](https://pmc.ncbi.nlm.nih.gov/articles/PMC2799626). As de animação são prática de estúdio e de escola, e não estudo; as de movimento humano são artigos.
