---
tags:
  - habilidade
  - threejs
  - webgpu
aliases:
  - three.js
  - WebGPU
  - WebGL
  - TSL
  - Shader
  - Worker
  - OffscreenCanvas
  - Compilar shaders
  - Placa perdida
---

# three.js e WebGPU

## Quando usar

Ao montar ou consertar uma cena 3D na web com three.js, sobretudo com `three/webgpu`, TSL (os shaders do three.js escritos em JavaScript) ou desenho num worker (um script que roda fora da página).
Tudo aqui foi visto no three.js 0.187, quase tudo no Chrome para Windows. Em outra versão, conferir antes de confiar.

## O essencial

- **WebGPU e WebGL são dois destinos, e não um.** O `WebGPURenderer` cai sozinho para WebGL 2, a reserva, onde não há WebGPU. O mesmo código TSL pode dar imagem diferente ali, ou nem carregar. Um parâmetro no endereço que force o WebGL (`forceWebGL: true`) faz esse teste custar segundos.
- **Shader que nasce na hora trava a página.** O shader é o programa que pinta cada material; o que só aparece no meio da visita compila ali, com a tela parada. Compile antes do primeiro quadro, inclusive o que está escondido.
- **Compilado não é pronto.** As texturas ainda sobem para a placa no primeiro desenho. "Pronto" é quando ela terminou de verdade.
- **Um worker tira a cena do caminho da página, mas a placa é uma só.** Se a cena entope a placa, a rolagem espera na mesma fila ([[Desempenho na web 3D]]).
- **No worker não há página.** Não existem `window` nem `<img>`. A posição da rolagem e o ponteiro chegam por mensagem, uma vez por quadro, só com números e booleanos. O tamanho vem numa mensagem à parte, quando muda.
- **O canvas se entrega uma vez só** (`transferControlToOffscreen`). Se a placa cai, não dá para refazê-lo: a saída é recarregar a página no mesmo ponto.

## Receitas

**Começar o renderer quando a tela só recebe o pós** (os efeitos aplicados sobre a imagem pronta)

Cada cena é desenhada num alvo (*render target*, uma imagem na memória da placa), e não direto na tela.

- `antialias: false`: as bordas se suavizam nos alvos das cenas (4 amostras). Suavizar de novo na tela custava um alvo quatro vezes maior, sem mudar nada.
- `depth: false` só no WebGL. No WebGPU, a compilação antecipada usa essa opção para todas as cenas, e elas se refazem no meio da rolagem (429 ms parados).
- `setDrawingBufferSize(largura, altura, densidade)` de uma vez. Chamar tamanho e densidade à parte refaz o canvas duas vezes.

**Carregar sem travar depois**

1. Baixe os arquivos.
2. Torne tudo visível e desligue o recorte pela câmera, por um momento. Não mexa nas luzes: a quantidade delas faz parte do shader.
3. Rode `compileAsync` uma cena por vez, num alvo próprio, com o mesmo formato dos alvos de verdade. Duas compilações juntas confundem o renderer.
4. Atrás da tela de carregamento, desenhe uma vez cada passagem entre cenas e cada peça que surge depois, um desenho por quadro.
5. Espere a placa: `queue.onSubmittedWorkDone()` no WebGPU, `fenceSync` no WebGL. Aqui valeu exigir quatro quadros seguidos abaixo de 45 ms e duas entregas da placa abaixo de 50 ms, com limite de 3 s.

Sumiram paradas de 87 ms a 0,7 s. O preço foi cerca de 1 s a mais de carregamento.

**Sobreviver à placa que cai**

1. Ouça `renderer.onDeviceLost`, pare o laço e avise a página.
2. A página recarrega no mesmo ponto.
3. Se cair de novo em menos de 1 minuto, deixe só os textos, com um aviso.
4. Ignore a queda que acontece ao sair da página (`pagehide`): o navegador também derruba a placa ali.
5. Tenha um botão de teste que finge a queda.

**Capturar um quadro com as cores certas**

- Desenhe num alvo de meio ponto flutuante, converta para sRGB num segundo alvo de 8 bits e leia esse. Converter depois, a partir de 8 bits lineares, apagava os tons quase pretos.
- No WebGL, as linhas chegam de baixo para cima.
- Ponha o renderer inteiro no tamanho da captura, e não só os alvos ([[Medir e testar]]).

**Máscaras iguais nos dois modos**

- Leia a imagem como dado: sem espaço de cor, sem mipmap (as cópias menores da textura), com filtro linear.

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| No WebGL, a carga não acaba em mais de 2 minutos | Uma terceira borda suave (`smoothstep`) por ponto num shader já grande. Visto num shader só | Reaproveitar uma das bordas. Testar a carga em WebGL a cada mexida |
| No WebGL, o brilho sai do lado errado | `sign()` do TSL usado para escolher um lado | Comparar com `select` |
| Disco preto na imagem | `smoothstep` com as pontas trocadas, ou exponencial de número grande: dão número inválido | Pontas em ordem crescente e valor limitado |
| Parada de 0,47 s ao esconder um grupo | Havia luzes no grupo: sem elas, os shaders se refazem | Esconder só a malha |
| No WebGL, a memória cresce a cada mudança de tamanho | O three.js 0.187 esquece parte dos alvos antigos (90 a 180 MB por vez) | Apagar o alvo inteiro na troca, e evitar trocas à toa |
| A tela pisca ao mudar de tamanho | Mudar o canvas o apaga, e isso acontecia fora do desenho | Guardar o tamanho novo e aplicá-lo no começo do quadro seguinte |
| Um corpo opaco some atrás de uma silhueta transparente | Os opacos são desenhados antes de todos os transparentes, seja qual for a ordem pedida | Marcar o corpo como transparente, para ele entrar na mesma ordem |
| Muitas camadas com `depthNode` ficam caras | A placa deixa de pular os pontos tapados antes de pintá-los | Se a profundidade só muda por um fator, trocar no vértice |
| Com `vertexNode`, a forma está certa e a luz some | `positionView` é refeito a partir do vértice trocado | Levar a posição verdadeira num dado à parte |
| Modelos sem textura no Chrome do iPhone | O three.js reconhece o Safari por "Version/" no nome do navegador e escolhe um leitor que usa `<img>`, que não existe no worker | Pôr `ImageBitmapLoader` à força no leitor de glTF |
| O pacote do site cresce 256 KB | O módulo `THREE` inteiro passado como argumento: o empacotador deixa de cortar o que não se usa | Importar pelo nome |
| Um valor da cena fica congelado | Um `get` num objeto copiado com `...` vira o valor daquele instante | Usar função |
| Animação de tocar uma vez trava no fim | O three.js pausa a ação ao acabar, e o instante pedido deixa de valer | Sem `LoopOnce`: prender o tempo um pouco antes do último quadro |

**Cuidado com o cache:** se um modelo muda e o nome não, quem já visitou o site junta a peça velha ao código novo. Um número de versão no endereço (`modelo.glb?v=2`) resolve.

**Não testado:** Firefox, e WebGPU em celular.

## De onde veio (notas do projeto de origem)

- [[Desempenho]]: a carga, a memória, o iPhone.
- [[Erros que não se repetem]]: a lista curta das armadilhas.
- [[Luz, cor e pós]]: ordem de desenho, profundidade e transparência.
- [[Caça de bugs]]: a placa que cai e a carga que não responde.
- [[Roteiro da entrada]]: os casos em que a reserva WebGL falhou.

Ver também: [[Do Blender para a web]], [[Materiais e texturas]], [[Luz e cor em 3D]], [[Desempenho na web 3D]].
