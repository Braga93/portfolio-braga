---
tags:
  - habilidade
  - animacao
  - rolagem
  - web
aliases:
  - Scroll
  - Scrollytelling
  - Animação por scroll
  - Gatilho de animação
  - Scroll suave
  - Encaixe
  - Máquina de estados da cena
---

# Rolagem, relógio e gatilhos

## Quando usar

Em páginas que contam uma história enquanto se rola, com ou sem 3D.
Serve para decidir o que a rolagem conduz, o que anda sozinho e o que dispara uma vez.

## O essencial

- **Pergunte de cada movimento: é história ou é o ar em volta dela?** A história (onde algo está, a luz, a câmera) segue a rolagem e dá o mesmo quadro na ida e na volta. O ar (chuva, vento, respiração) anda no relógio. Presa à rolagem, a cena morre quando a mão para.
- **A rolagem pode ser acelerador.** Uma sensação de queda feita só com câmera, em função da rolagem, falhou em três rodadas. Funcionou quando o mundo passou a andar sozinho e a rolagem só o apressava.
- **O que tem peso dispara e toca no relógio.** O peso de uma queda é o tempo dela. Presa à rolagem, ela dura o que a mão quiser e para no ar.
- **Quem rola faz de tudo.** Para no meio, volta, salta pelo menu, recarrega no fim. Cada caso precisa de uma resposta.
- **Folga e tempo mínimo.** Sem folga, um recuo do dedo desmancha a cena. Sem tempo mínimo, uma saída apressada vira corte seco.

## Receitas

### Três condutores

| Condutor | Para quê | Como |
| --- | --- | --- |
| Rolagem | Posição, luz, câmera, poses de história | Função pura do progresso, de 0 a 1 |
| Relógio | Chuva, vento, laços (animações que se repetem), espera | Estado que soma `dt` (os segundos desde o último quadro), limitado a 0,1 s |
| Gatilho | Reação, clarão, entrada, saída | Dispara ao cruzar um ponto e toca uma vez |

### Relógio com a rolagem de acelerador

Medido num laço de queda de um personagem, comparando três ritmos lado a lado:

- parado, 0,3 vez o tempo real; a uma tela por segundo, perto de 1;
- tetos de 1,7 para a frente e 1,2 para trás. Rolando para cima, anda para trás;
- arranca com constante de 0,25 s e freia com 0,9 s.

Preso à rolagem, o mesmo corpo congelava parado e, a uma tela por segundo, tocava 3 vezes mais rápido que o real.

### Curvas em função da rolagem

- Anote a régua. Numa seção de 1100vh (11 alturas de tela) rolam-se 10 telas: 0,01 de progresso é cerca de um clique da roda.
- Movimento de câmera em menos de 0,14 do progresso dessa seção virava balanço.
- Para passar por vários pontos sem parar em cada um, use uma curva Hermite monótona (uma só, que passa por todos sem recuar). Com uma curva suave entre cada par, ele para em todos.
- Guarde as curvas em funções puras, num arquivo só. A cena, o script de medida e o Blender leem o mesmo lugar.

### Um gatilho que dispara direito

1. Dispare ao **cruzar** o ponto, nos dois sentidos se fizer sentido.
2. Um salto que cruza vários pontos dispara só o último.
3. Se a cena ficou mais de 1 s sem ser desenhada, esqueça o que esperava a vez.
4. Voltando, desfaça mais depressa (num clipe de reação, 2,5 vezes).

### Uma cena que começa sozinha

O caso: no fim de uma seção escura, uma frase aparece e um personagem surge. Presa à rolagem, quem parava ficava preso no escuro, e quem vinha embalado nunca via a frase.

- A história passou a andar no relógio assim que a luz anterior apaga. Quem para um pouco antes do ponto espera 0,4 s.
- **Encurte a espera.** A primeira versão levava 12,7 s até algo novo surgir, e quem testou ficou na dúvida se o site tinha acabado. Sobrepor a frase ao evento seguinte baixou para 2,3 s.
- Quem sobe desmancha a história; a frase some em 0,35 s. Quem já a leu não a relê.
- Escreva isso como máquina de estados: longe, contando, presente, quieto.

### A saída

- Anda no relógio (4,9 s aqui), e a rolagem só apressa, com peso maior perto do fim do caminho. Por igual, um rosto apagava em 0,3 s, como um botão de luz.
- Folga de 15% de tela antes de começar. Descer 10% faz voltar atrás.
- Limite a pressa (aqui, 8 s de cena por segundo) e garanta um caminho mínimo (0,6 tela).

### A volta de quem já viu

Não repita a entrada inteira nem a acelere: acelerar tira o tamanho e o peso. Corte. Aqui o personagem já estava na pose final, e só a luz voltava, em 6,8 s, sem a frase. Recarregar conta como primeira vez.

### Passar de uma cena a outra sem notar

A cena nova desenha, no primeiro quadro, o último elemento da antiga: mesmo lugar, tamanho, cor e balanço. Compare os dois quadros no mesmo instante. A diferença máxima foi de 3 em 255.

### Clique antes da hora

Aceite o mouse assim que o objeto se lê e guarde o clique até a cena poder responder. Dê um tempo para desistir (2 s aqui), por Esc, clique fora ou rolagem.

### Rolagem suave, encaixe e travas

A biblioteca, os valores, a viagem pelo menu e a trava estão em [[Interação e página]].

Se a página precisa se acomodar sozinha, espere a mão parar (0,6 s), e mais tempo depois de um gesto para cima (2,5 s). Qualquer roda, tecla ou toque interrompe.

### Testar

Simule rolagens ao acaso só na conta do gatilho e da saída, sem desenhar: foram milhões de quadros, procurando corte, frase piscando e estado preso. Depois filme os casos: parar, subir no meio, descer logo, vir do menu, recarregar no fim, trocar de aba. Touchpad e telas de toque reais não foram testados nesses gatilhos.

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| A barra do celular que some conta como "a pessoa subiu" | O fim da página anda uns 56 px | Medir com a altura que não muda (só simulado; [[Celular e navegadores]]) |
| Travada na primeira aparição | Texturas e shaders só chegam à placa de vídeo ali | Desenhar as peças uma vez durante o carregamento ([[three.js e WebGPU]]) |

Com "reduzir movimento": nada dispara sozinho com clarão ou tremor, e a história aparece em fusão ou já na pose final. Sem essa versão, ela some para quem liga a opção.

## De onde veio (notas do projeto de origem)

- [[Animação pela rolagem]]: rolagem contra relógio, curvas e pouso.
- [[Plano da sessão 4]]: as três rodadas sem sensação de queda e o corpo no relógio.
- [[Roteiro da entrada]]: gatilho, saída, volta, passagem e clique.
- [[Tentativas]] e [[Erros que não se repetem]]: o que falhou.

Ver também: [[Movimento fluido]], [[Interação e página]], [[Celular e navegadores]].
