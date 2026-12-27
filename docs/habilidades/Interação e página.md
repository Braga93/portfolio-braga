---
tags:
  - habilidade
  - interacao
  - web
aliases:
  - Rolagem suave
  - Scroll
  - Teclado
  - Foco
  - Acessibilidade
  - Carrossel
  - Trava de rolagem
  - Transição de página
  - Reduzir movimento
  - Tremor com o mouse parado
---

# Interação e página

## Quando usar

Ao construir a camada HTML de um site com muita animação: rolagem, menu, janelas por cima, carrossel, troca de página.
Serve com ou sem 3D. O projeto de origem usa Astro com troca de página sem recarregar e a biblioteca Lenis.

## O essencial

- **O site tem de funcionar sem a cena.** Sem script, com o arquivo que não baixa ou com a placa que não responde, os textos e o menu aparecem. Uma tela de "carregando" precisa de alguém que a solte sempre.
- **Cada trava tem dono.** O menu, a janela aberta e o carregamento param a rolagem, cada um com o seu nome. A página só volta a rolar quando o último solta.
- **Posição se guarda em telas, e não em pixels.** Ao mudar o tamanho da janela, o mesmo pixel é outro ponto da história.
- **O gesto da pessoa ganha sempre.** Qualquer roda, tecla ou toque interrompe um movimento que o site começou sozinho.
- **O efeito começa quando alguém pode vê-lo.** Um texto que se forma atrás da tela de carregamento aparece pronto.
- **O que se clica é link ou botão de verdade,** mesmo em cima de uma cena 3D. Teclado, leitor de tela e "abrir em outra aba" vêm de graça.

## Receitas

**Trava com dono**

```js
// rolagem: a instância da biblioteca, new Lenis(...)
const travas = new Set();
function pausar(dono) { travas.add(dono); rolagem.stop(); }
function soltar(dono) {
  if (!travas.delete(dono) || travas.size > 0) return;
  rolagem.start();
}
```

**Rolagem suave no computador**

- Lenis com `lerp` de 0,08 (quanto menor, mais macia). O encaixe, que leva a página ao ponto mais perto, espera 500 ms depois do último giro da roda e só puxa se o ponto está a até meia tela. Fica desligado no toque e com "reduzir movimento".
- A viagem pelo menu dura 1,4 s até três telas, mais 0,12 s por tela além disso, até 2,8 s. A curva `1 - (1 - t ** 1.7) ** 3`, com `t` de 0 a 1, sai macia e freia longa. A de fábrica já saía na velocidade máxima e dava um tranco.
- Para interromper um deslize programado, use `lenis.reset()`. Um `scrollTo` imediato para onde já se está não o para.
- Meça a velocidade pela diferença de posição entre quadros. A da biblioteca fica parada no último valor depois de um salto.

**Janela por cima da página**

1. Ponha `inert` no conteúdo de trás: nem clique nem Tab chegam nele.
2. Leve o foco para a janela, e não para o botão de fechar, que aparecia marcado para quem usa mouse.
3. Use `:focus-visible` para o contorno.
4. Esc fecha só o que está por cima. Na janela de baixo, ouça com `addEventListener('keydown', f, true)`, que chega antes dos outros, e não faça nada se houver algo aberto sobre ela.
5. Ao fechar, devolva o foco ao botão que abriu.
6. Ponha `scrollbar-gutter: stable` no `html`. Ele guarda o lugar da barra de rolagem; sem isso, a página pulava 15 px.

**Área de clique maior que o texto**

Menu e botões tinham de 10 a 17 px, a altura da linha. Num botão já posicionado, aumente a área, e não a letra: `botao::before { content: ''; position: absolute; inset: -16px -20px; }`.

**A imagem que treme com o mouse parado**

Aconteceu na imagem de um projeto aberto em tela cheia. A conta da abertura escolhia entre subir até 1 e descer até 0:

```js
// antes: chegando a 1, "alvo > p" é falso; ela desce um passo, sobe no quadro seguinte, sem parar
p = alvo > p ? Math.min(p + passo, 1) : Math.max(p - passo, 0);
// depois: cada lado para no alvo
p = alvo > p ? Math.min(p + passo, alvo) : Math.max(p - passo, alvo);
```

Eram 3,7 px por quadro; ficou em 0,04 no máximo. Só se via com o mouse parado, porque ali o desenho caía de 120 para 60 quadros por segundo e o passo dobrava.

Num **botão ou cartão** que treme, olhe antes outra causa (conhecimento geral, não testado no projeto). Ao ser apontado, ele se move ou encolhe, sai de baixo do ponteiro, perde o estado e volta, em laço. Deixe parado o elemento que recebe o mouse e mova só um filho com `pointer-events: none`.

**Link sobre um objeto 3D**

- A cena manda à página o retângulo do objeto na tela. A página põe ali um link transparente, com o destino no nome.
- Só conte como "apontado" o mouse que andou.
- Respeite Ctrl, Shift, Alt e o botão do meio: abrir em outra aba é com o navegador.

**Voltar ao começo sem mostrar o caminho**

- Apague em 0,5 s, salte por trás do preto e acenda quando a cena avisar que o primeiro quadro saiu. Um tempo fixo mostraria o lugar antigo num aparelho lento.
- Tenha um limite de espera (2,5 s para a cena, 6 s para a página).

**Carrossel que aceita qualquer mão** (montado e testado numa cópia; ainda não aprovado nem publicado)

- Roda: uma foto por estalo, com no máximo duas pedidas à frente. Uma roda girada depressa não deixa fila.
- Touchpad: muitos passos miúdos. A fila acompanha o gesto e, 130 ms depois de parar, assenta na foto mais perto, no sentido em que ia.
- O que separa os dois é o tamanho do primeiro passo (60 px).
- Setas, Home, End, miniaturas e arrasto também passam. Menos de 8 px de arrasto é um clique.
- Ignore a roda com Ctrl: é o zoom do navegador.
- Fora da cena 3D, a cópia usa o `scroll-snap` do navegador.

**Reduzir movimento**

- Sem inércia, sem encaixe, sem viagem: o salto é direto. O texto aparece pronto. Clarões, tremores e balanço saem.
- A pessoa pode ligar ou desligar com a página aberta. Ouça a mudança.
- No celular, parar tudo pareceu defeito, e entrou uma versão calma: tudo se move, sem clarões, tremores nem balanço ([[Celular e navegadores]]).

Fonte com acento em português: [[Design de página e texto]].

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| O clique no menu recarrega ou salta, em vez de rolar | O roteador (quem troca a página sem recarregar) ouve no mesmo documento e chega antes | Ouvir com `capture: true` |
| Depois de trocar de página, o tamanho deixa de ser acompanhado | O observador ficou no `<body>` antigo, que foi jogado fora | Observar o novo a cada troca |
| Marcas no `<html>` somem na troca de página | A troca refaz os atributos dele | Copiá-las para o documento novo antes da troca |
| O embaralhar de letras pula etapas quando a página engasga | O tempo vinha do relógio | Limitar o avanço por quadro (50 ms) |
| O recuo do dedo ao soltar conta como "quis voltar" | Qualquer movimento para cima valia | Exigir distância, ou esperar mais |
| O segundo clique de um clique duplo desfaz o primeiro | O botão novo surge no mesmo lugar | Ignorar cliques por um instante |

**Não testado:** touchpad de verdade, Safari, Firefox e leitor de tela.

## De onde veio (notas do projeto de origem)

- [[Caça de bugs]]: quase todas as armadilhas, com o arquivo de cada uma.
- [[Conteúdo do site]]: o carrossel e as telas de dentro dos projetos.
- [[Roteiro da entrada]]: os links sobre a cena, desistir de uma escolha e a página que se acomoda.
- [[Erros que não se repetem]]: a seção "Página e interação".

Ver também: [[Rolagem, relógio e gatilhos]], [[Design de página e texto]], [[Movimento fluido]], [[Celular e navegadores]].
