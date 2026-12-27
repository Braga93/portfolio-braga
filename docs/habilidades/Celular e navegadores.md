---
tags:
  - habilidade
  - celular
aliases:
  - Mobile
  - iPhone
  - iOS
  - Safari
  - Chrome do iPhone
  - Barra do navegador
  - Viewport
  - Toque
  - Modo Pouca Energia
---

# Celular e navegadores

## Quando usar

Ao levar para o celular um site com 3D, tela cheia ou história contada pela rolagem.
O aparelho de verdade medido aqui foi um só: um iPhone com iOS 18, no Chrome. O resto foi celular simulado. Safari, Firefox e Android de verdade não foram testados.

## O essencial

- **Decida cedo se o celular precisa do 3D.** Foram quatro rodadas de conserto na versão com 3D. A cena chegou a 60 quadros por segundo, e quem usava ainda sentia travar. Pelos números, a causa era a própria página do iPhone, presa em 30. A saída foi uma página simples, com imagens tiradas das cenas. No celular simulado, ela abre em 0,3 s, contra 4,8 s.
- **Deixe o navegador rolar.** Sem laço por quadro e sem biblioteca de rolagem, não há o que atrasar o dedo.
- **A altura da tela não é um número fixo.** A barra do navegador some e volta no meio do gesto. Se o tamanho das seções depende dela, a página pula.
- **A memória pode derrubar a página, e não só a lentidão.** Ali a placa e o aparelho dividem a mesma memória. Quando ela acaba, o navegador mata a página sem erro. Foi a causa provável da queda no aparelho, sem prova.
- **"Reduzir movimento" no celular é comum.** Parar tudo pode parecer defeito: num aparelho com esse pedido, o dono achou que o site estava quebrado.
- **O aparelho simulado não basta.** Ele tem a placa do computador e não tem a barra, o modo de economia nem o relógio do iPhone.

## Receitas

**Trava no celular: por onde começar**

1. Meça os quadros da página e os da cena em separado. Página presa em 30, mesmo parada: o problema não é a cena.
2. Só na primeira passagem: shader compilado ou textura enviada ali ([[three.js e WebGPU]]).
3. A página morre sem erro: memória.
4. Lento sempre: passadas (desenhos de tela inteira) e densidade de pixels.
5. Nada resolve no aparelho: página simples.

**A página simples no lugar da cena**

1. Decida no `<head>`, antes de a página se desenhar, e marque o `<html>`. Assim nada pisca e nada do 3D é baixado.
2. Este teste está em uso. A segunda parte pega o celular com caneta, que se apresenta como mouse; um notebook com tela de toque fica com a versão completa.

   ```js
   const celular = matchMedia('(pointer: coarse)').matches ||
     (navigator.maxTouchPoints > 1 && /Android|iPhone|iPad/.test(navigator.userAgent));
   ```

3. Tire as imagens das próprias cenas, uma série em pé e outra deitada.
4. Troque as imagens com `IntersectionObserver` (avisa quando algo entra na tela) e deixe o CSS fundir. Mantenha as anteriores acesas por baixo, para a fusão não escurecer no meio.
5. Guarde um parâmetro no endereço para ver a versão simples no computador e a completa no celular.
6. Num salto, a seção pulada não cruza a tela, e o observador não avisa. Acerte o estado dela depois do salto.

**Altura que não pula**

- Use `100lvh` (a altura sem a barra), e não `100dvh` nem `window.innerHeight`, para o que ocupa a tela inteira.
- No Chrome do iPhone, até `lvh` muda com a barra (medido: 726, 816 e 848 px). Ali, meça uma vez e prenda a altura em pixels.
- Refaça a medida só quando a largura muda ou quando a janela encolhe mais do que uma barra explica (tela dividida).
- Defina a altura no `<head>`. Definida depois, uma recarga no meio da página voltava a outro ponto.
- Mantenha os textos dentro da menor altura vista, a que tem a barra.

Num teste simulado de seis gestos, o maior empurrão caiu de 1.207 px para zero.

**Toque**

- Ouvintes de toque passivos: sem isso, o navegador espera a página antes de cada arrasto.
- Só trate como gesto na cena o dedo que fica parado um pouco (0,12 s serviu). Senão, todo toque de rolar vira um salto do mouse.
- Desligue o encaixe automático (a página que vai sozinha ao ponto mais perto): ele puxa no meio do embalo do dedo.
- Ao fechar uma janela por cima, solte a rolagem na hora. Meio segundo de espera matava o arrasto seguinte.

**Se o 3D ficar no celular**

- Densidade de pixels menor desde o começo (1,25) e degraus até 0,8.
- Sem suavização de bordas nos alvos (as imagens em que a cena é desenhada antes da tela): eram 108 dos 136 MB deles.
- Texturas menores, e a cópia da imagem solta depois de subir para a placa.
- Escolha a qualidade durante o carregamento, pelo tempo de um quadro pesado. Se 60 por segundo não cabem, fique em 30 do começo ao fim.
- Desenhe a cena entre duas posições por onde a página já passou, em vez de adivinhar a próxima. Fica 40 a 60 ms atrás do dedo, mas não treme.

Num celular simulado, a memória da placa foi de 342 para 128 MB e parou de crescer.

**Quando a cena cai**

- Marque a sessão ao abrir e tire a marca ao sair ou esconder. Se a marca ficou, a página morreu.
- A cada queda, volte mais leve. Na terceira em 10 minutos, mostre só os textos. Recarregar para sempre é pior que não ter a cena.

**Medir no aparelho de verdade**

- Sirva o site construído na rede de casa e ponha o medidor na página só na hora de servir. O site publicado não mede nada.
- Anote a placa, a tela, "reduzir movimento", os quadros por segundo da página e da cena em separado, o ponto da rolagem e os erros.

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| A página roda a 30, mesmo parada | O iOS faz isso no Modo Pouca Energia. Combina com o que foi medido, mas não ficou provado no aparelho | Não depender de laço por quadro na página |
| Um quadro em cada dez se perde, no motor do Safari | Dentro de um worker (um script fora da página), o pedido de quadro é um relógio solto de uns 15 ms, fora do passo da tela | Acertar o worker pela hora que a página manda em cada mensagem |
| A tela pisca quase preta, ou a memória cresce ao rolar | A altura seguia a barra, e cada mudança refazia o canvas e os alvos | Altura firme; o resto em [[three.js e WebGPU]] |
| "Subiu a página" dispara sozinho | A barra some e puxa o fim da página uns 56 px | Medir com a altura firme (só simulado) |
| Nome cortado na beirada da imagem | A imagem deitada é mais larga que a tela em pé | Imagem própria para a tela em pé |
| Texto importante só aparece no último pixel da página | No toque, a pessoa para em qualquer ponto | Mostrar o texto antes do fim |

## De onde veio (notas do projeto de origem)

- [[Desempenho]]: "O celular" e as cinco voltas, com o que cada uma mediu.
- [[Caça de bugs]]: os textos e as imagens no celular.
- [[Decisões]]: a escolha de deixar o celular simples.
- [[Erros que não se repetem]]: a altura da tela e a barra.

Ver também: [[Desempenho na web 3D]], [[Interação e página]], [[Medir e testar]].
