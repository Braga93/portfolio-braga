---
tags:
  - habilidade
  - materiais
  - texturas
aliases:
  - Material
  - Textura
  - Shader
  - Vidro e gel
  - Translúcido
  - Linhas de varredura
  - Hachura
  - Sombra assada
  - Oclusão por vértice
  - AO
  - Mapa de luz
---

# Materiais e texturas

## Quando usar

Ao dar superfície a um modelo 3D na web: um estilo de desenho próprio, um material translúcido, fachadas, sombras assadas. Também quando a peça parece plástico, caixa ou adesivo.

## O essencial

- **A textura pode ser o estilo.** Linhas que seguem o relevo e a luz dão identidade a um modelo comum e escondem pele e detalhe que cairiam no quase real.
- **Contraste de superfície é foco.** Num mundo de linhas, o objeto liso e colorido salta.
- **Detalhe se modela onde a luz pega.** Janela pintada em parede lisa lê como caixa ([[Modelagem 3D]]).
- **Imperfeição pequena e larga.** Um material perfeito parece plástico com degradê. Duas ondas suaves bastam.
- **Asse o que a luz em tempo real não faz.** Assar é calcular antes e guardar no modelo ou na textura. Sem sombras, os dedos não escurecem entre si e o queixo se funde ao pescoço.
- **Se você tem o original e a permissão, porte peça por peça.** Refazer um cenário a partir de vídeos chegou perto; só ficou igual com os arquivos e a conta do sombreamento.

## Receitas

**Forma desenhada por linhas horizontais.** Uma linha a cada 6 pontos de um quadro de 1080. Ela se desloca até 34 pontos com a proximidade (para baixo, na conta usada) e engrossa com a luz. O espaçamento é um ângulo fixo do olhar, então o objeto tem o mesmo número de linhas em qualquer tela. A borda é suavizada em um ponto da imagem. Em TSL, a linguagem de shader do three.js:

```js
// v: a posição vertical no olhar, em linhas, crescendo para baixo; relevo e cinza: de 0 a 1
const corrida = v.sub(relevo.mul(34 / 6));
const meia = pow(clamp(cinza.mul(1.7), 0, 1), 0.8).mul(0.46);
const linha = clamp(
  meia.sub(abs(fract(corrida).sub(0.5)))
    .div(max(fwidth(corrida), 1e-4)).add(0.5), 0, 1);
```

- Use a profundidade real do modelo. Com profundidade estimada de um vídeo, o rosto não se lia.
- Para um rosto não parecer placa, faça as linhas subirem em arco em volta do meio da cabeça.
- Para afastar uma parte, troque um tanto da linha pela média dela (30% aqui): a luz é a mesma, com menos risco.
- Em 313 quadros de filme no computador, não cintilou.

**Gel translúcido sem malha de espessura.** Serve para formas que têm fórmula, como uma cápsula. O shader calcula por onde o olhar entra, como dobra (índice 1,38), quanto gel atravessa e por onde sai.
- A cor vem da absorção: `exp(-absorção × caminho)`, com um valor por canal.
- A luz se junta na parede oposta à fonte: uma mancha larga mais um fio.
- O que faz parecer gel é a luz correr pelo comprimento e acender uma ponta. Pela largura, vira uma bola sombreada.
- O miolo fica escuro, e o reflexo é curto, preso à luz e não ao objeto.
- As ondas ficam presas à peça, e assim também mostram que ela gira.
- O que muda de uma peça para outra entra por uniform (um valor passado ao shader): as duas usam o mesmo programa na placa.

De perto, ainda parece mais liso que um gel de verdade.

**Fachadas que aguentam a câmera perto.** Dez peças modeladas, com janelas fundas, vãos quebrados, lajes e ferros à mostra.
- Cada face usa um pedaço da textura do tamanho dela: o grão do concreto tem a mesma escala em toda parte.
- Cada prédio recebe um tom próprio (de 0,6 a 1,12), e só alguns têm janelas acesas.
- Vidro apagado não é preto: fica a 20% da parede. Preto, virava grade vazada.

**Dados na cor do vértice.** Cada canal da cor de um ponto da malha guarda uma coisa. Nas fachadas: a sombra do canto, o tipo de material (concreto, ferro ou vidro), um sorteio por janela e o andar. Um material só desenha tudo, e cada janela acende por conta própria, sem textura nova.

**Sombra assada por vértice.** Mede, no Blender, quanto de cada ponto o próprio modelo tapa. Lance raios fixos da superfície (96 por ponto aqui), com alcance curto: 6 cm na mão e 9 cm na cabeça, na escala do modelo. Guarde o resultado num atributo do ponto, com um byte por canal.
- Mão que abre: asse em quatro aberturas, uma por canal, e misture.
- Rosto: um segundo canal diz quanto chega de uma luz do alto. Foi esse canal que desenhou a boca; subir a luz só clareava o lugar.

**Mapa de vincos.** Dá detalhe fino a uma malha leve: a mão do site tem 2,9 mil pontos, e a escaneada, 98 mil triângulos. O relevo (a pele escaneada menos ela mesma alisada) foi lido em cada ponto de uma textura de 1.024 pixels, e só o cavado ficou.
- Um canal leva as linhas finas; outro, as covas largas. O arquivo tem 24 KB.
- Estenda a cor da borda para fora da malha (dez pontos aqui), senão a textura reduzida puxa preto.
- Use mipmap (cópias menores da textura, para longe) e anisotropia 8 (nitidez em superfície inclinada).

**Recolorir uma textura alheia.** Troque o matiz no shader, só nas faixas escolhidas, e faça o mesmo no emissivo (a textura do que acende sozinho).

**Ponto de luz no lugar de uma esfera.** O reflexo sai duro. Suba a aspereza na medida da esfera: para uma de 6 mm a 5 a 8 cm, deu 0,22 na lente e 0,33 no metal.

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| Reflexo pisca num ponto fixo da tela | Vidros lisos passam em fila pelo mesmo ângulo do sol | Piso de aspereza (0,6 aqui) |
| Manchas escuras nos dedos durante o gesto | As normais das formas se estragam na compressão | Ver [[Do Blender para a web]] |
| Bolha na ponta da cápsula ao tombar | A transição da normal passava de 1 no polo | Fazê-la chegar a 1 exatamente no polo |
| O objeto rola e ninguém vê | A forma é igual em todos os ângulos | Dar uma marca ou uma irregularidade presa a ele |
| Figura roída, com pontos brancos | Duas máscaras num arquivo com perda vazam uma na outra | Ler quase em dois valores, ou separar |
| Contorno preto em volta das peças | Filtro de nitidez do pós (os efeitos sobre a imagem pronta) forte demais | Baixar a nitidez naquela cena |
| Reflexos vazam em manchas | Bloom (o brilho que vaza) sobre um cenário cheio de LEDs e metal | Prender a cor em 1 e tirar o bloom dali |
| Pele com poro, ruga ou crosta | Lê como doença ou pessoa ampliada, não como gigante (vem da pesquisa, não de um teste) | Planos largos e luz |

Depois de mexer num shader, abra o site também sem WebGPU. Defeitos de shader e de ordem de desenho: [[three.js e WebGPU]].

## De onde veio (notas do projeto de origem)

[[Roteiro da entrada]] (a varredura, a pílula de gel, as sombras assadas), [[Plano das pílulas]], [[Refino da queda]], [[Porte do corredor]], [[Luz, cor e pós]], [[Erros que não se repetem]] e [[Tentativas]].

Ver também: [[Modelagem 3D]], [[Luz e cor em 3D]], [[Do Blender para a web]] e [[Desempenho na web 3D]].
