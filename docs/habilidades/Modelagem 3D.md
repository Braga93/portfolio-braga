---
tags:
  - habilidade
  - modelagem
aliases:
  - Low poly
  - Kitbash
  - Rig e pesos
  - Esqueleto 3D
  - Criatura de peças
---

# Modelagem 3D

## Quando usar

Ao criar ou refinar um modelo que vai aparecer em tempo real: personagem, criatura, prédio ou objeto pequeno visto de perto.
Para mãos e poses, veja [[Mãos e corpos]]. Sombra assada, vincos e dados por vértice: [[Materiais e texturas]]. Para levar o modelo ao navegador, [[Do Blender para a web]].

## O essencial

- **O detalhe entra só onde a tela o mostra.** Bonecos com 97 e 63 ossos, cadeias de pano e versões simplificadas foram abandonados: na tela, a figura tinha uns 80 pixels. Decida primeiro o tamanho na tela, depois a malha e os ossos.
- **Mais malha, mais ossos ou outro modelo não consertam leitura.** Se a forma não se entende, o problema está na silhueta, na pose ou na câmera.
- **A forma se lê em um segundo.** Olhe a peça pequena e toda preta antes de detalhar. O que parecia uma boca aberta pode ler como outra coisa.
- **Relevo de verdade vence a foto na parede.** Prédios em forma de caixa, com janelas pintadas, pareciam um túnel de caixas de perto. Janelas fundas, sacadas, vãos quebrados e pontas arrancadas mudaram a leitura.
- **Partir de uma base escaneada poupa o mais difícil.** A cabeça, as linhas da palma e as dobras dos dedos vieram do pacote Human Base Meshes, do Blender Studio (CC0, uso livre). Uma base lisa, já com ossos, perdeu na comparação. O preço foi criar os ossos e os pesos (quanto cada osso puxa cada ponto).
- **A base escaneada serve para a mão aberta ou quase parada.** Para a mão que fecha ou segura, parta de uma fechada por modelador ([[Mãos e corpos]]).
- **Peças ajustadas nascem das medidas do que as recebe.** Os óculos saíram das medidas da própria cabeça: um pouco mais estreitos que o rosto, com a barra de cima na sobrancelha. Uma versão anterior ficou grande demais.
- **Modelo feito por script se refaz.** Medidas no topo do arquivo, um script por etapa e a base de terceiros só para leitura. Mudar um número não obriga a refazer nada à mão.
- **Nem tudo precisa de malha.** Uma cápsula de gel ficou melhor calculada no shader (o programa que pinta cada ponto na placa de vídeo), como forma perfeita, do que modelada em peças ([[Materiais e texturas]]).

## Receitas

### Criatura grande feita de peças rígidas

Funcionou numa fera feita de pedaços de prédio, com umas 540 peças.

1. Modele poucos pedaços diferentes. Foram dez, de 257 a 1.922 triângulos.
2. Dê a todos a mesma convenção: raiz na origem, crescendo para um eixo, frente e costas fixas, mesma unidade.
3. Distribua as peças ao longo de uma curva, em instâncias (cópias da mesma malha, desenhadas de uma vez). As peças não dobram; quem dobra é a curva.
4. Ponha um forro preto por dentro. Ele fecha os vãos e faz a silhueta ser uma forma só, e não entulho.
5. Varie tamanho e giro. A boca da versão aprovada tem 12 torres de tamanhos diferentes.
6. Faça cada peça também numa versão leve (de 62 a 454 triângulos), com a mesma forma geral, para longe e para o celular.

### Cabelo em volume

A versão aceita é uma casca de 3,6 cm sobre o couro cabeludo, mais fina na linha do cabelo, com caroços de uns 2 cm (engrossar, subdividir e deslocar com ruído Voronoi, que é em células). Uma segunda rodada, para deixá-lo mais pesado, não ganhou dela.

### Juntas que dobram sem mudar a aparência

- Num modelo facetado, corte anéis coplanares nas faces que atravessam a junta. O contorno e o sombreado ficam iguais; só a dobra melhora.
- Troque o corte seco entre dois ossos por uma mistura suave. No cotovelo e no punho, ela ocupou 10 cm.
- Com pesos automáticos, espalhe-os pela malha (14 passadas), fique com 4 ossos por ponto e faça a soma dar 1.
- Ligue a preservação de volume do esqueleto e, depois dele, ponha o modificador Corrective Smooth, que alisa a dobra. A pele parou de rasgar, mas isso não salvou uma pose ruim.

### Um osso novo

Gire cada eixo sozinho e olhe na tela o que acontece, antes de animar. Num rig do Rigify (o gerador de esqueletos do Blender), confira se o membro está em FK, o modo em que se gira junta por junta, antes de posar assim.

## Armadilhas

As quatro primeiras linhas são de uma criatura montada com pedaços de prédio, cuja boca é um anel de torres.

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| A boca aberta parece uma mão gigante | Dez torres compridas e abertas viram dedos | Coroa curta de torres encostadas, que só estica ao fechar |
| A garganta vira um tubo liso | De frente, as lajes tapam as janelas | Anéis com a fachada virada para quem olha |
| A curva do corpo fura a si mesma | A dobra tem raio menor que a grossura | Calcular o ponto atrás da cabeça pela direção dela |
| A criatura atravessa o cenário, e a imagem parada não mostra | Folga fixa ou pequena demais | Contar as interseções por script antes de mostrar; o cenário cede na medida exata do corpo |
| O cabelo parece cérebro, boina, peruca ou turbante | Cachos pequenos, gomos ou massa larga no alto | Massa rente à testa, mais larga na têmpora |
| A cápsula parece torta | Emenda fora do lugar e brilho chapado, preso à peça | Emenda no lugar, tampa um pouco mais larga e brilho preso à luz |
| A melhoria de um rig some em outra ferramenta | Dois arquivos do mesmo rig se separaram, sem ninguém notar por 11 dias | Um arquivo só, ou o reforço levado para os dois |
| Uma conferência automática acusa mão aberta no pulso e peças soltas | São escolhas do modelo | Anotar o que é de propósito e olhar só o resto |

## De onde veio (notas do projeto de origem)

- [[Modelagem e rig]]: as regras de malha, ossos e eixos.
- [[Perseguidores]] e [[Refino da queda]]: a criatura de prédios, o que falhou e as peças refeitas.
- [[Entrada na fresta]]: a contagem de prédios atravessados.
- [[Plano das pílulas]] e [[Roteiro da entrada]]: a cabeça, os óculos, o cabelo e as cápsulas.
- [[Tentativas]]: as rodadas reprovadas, com o motivo.
- [[rigging-conventions]]: nomes de ossos e convenções de arquivo.

Ver também: [[Mãos e corpos]], [[Materiais e texturas]], [[Do Blender para a web]] e [[Escala, medo e composição]].
