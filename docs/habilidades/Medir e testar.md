---
tags:
  - habilidade
  - medicao
aliases:
  - Testes
  - Medição
  - Benchmark
  - Captura de tela
  - Comparar imagens
  - Linha de base
  - Regressão visual
---

# Medir e testar

## Quando usar

Antes de dizer que algo ficou mais rápido, igual ou consertado, sobretudo em imagem, movimento e desempenho.
Aqui estão os jeitos de medir que funcionaram e as vezes em que o número ou a captura enganou.

## O essencial

- **Olhe antes de medir.** Uma animação de mãos passou em todas as medidas de fluidez e era feia. O número confirma o que se viu; não decide sozinho.
- **Meça o que o visitante vê.** Uma captura, um painel de teste ou uma aba coberta podem mostrar outra coisa.
- **Mude uma coisa por vez.** A causa quase sempre apareceu por eliminação, e não por palpite.
- **O limite se escreve antes do resultado.** Medição errada se corrige, com registro. A correção vale também quando faz o teste falhar.
- **Relate em três palavras:** PASSOU, FALHOU, NÃO TESTADO. Celular simulado não é celular, e isso se escreve.
- **Verifique o caminho inteiro.** Um teste que desenha direto na cena não vê um clique morto na página. Teste com mouse e teclado de verdade.

## Receitas

**Quadros por segundo que se podem comparar**

1. Um navegador à parte, com perfil limpo, tamanho fixo e na frente das outras janelas.
2. Máquina parada: aqui, 60 s sem teclado nem mouse. O medidor se recusa a rodar com alguém usando o computador.
3. Os mesmos pontos sempre, 30 s em cada um, mediana (o valor do meio) de três rodadas.
4. Leituras repetidas já diferiam em até 4%. Diferença menor que isso não é resultado.
5. Para saber o custo de uma peça, intercale com e sem ela no mesmo ponto, trocando a ordem.
6. Para comparar com outro dia, meça a versão antiga de novo hoje.
7. Antes de meia hora de medida, faça uma de um ponto só.

O que estragou leituras: máquina em uso (7% a 15% a menos), uma aba a mais (uns 6%), janela atrás de outra (travou perto de 92) e um jogo aberto usando metade da placa.

**Além da média**

- Guarde o pior intervalo, os quadros perdidos e cada parada acima de 60 ms, com a hora. A média esconde a travada.
- Separe o tempo de quem monta o desenho do tempo da placa.
- Com outros programas abertos, compare os 10% mais rápidos. A mediana sobe com o que os outros fazem.
- Meça a primeira passagem depois de abrir a página. Da segunda em diante, a travada some.

**Provar que a imagem não mudou**

1. Trave o que muda sozinho: a densidade de pixels e a qualidade automática.
2. Desenhe os dois jeitos no mesmo instante do relógio, um logo depois do outro.
3. Meça o ruído: a versão antiga contra ela mesma (conhecimento geral, não testado no projeto).
4. Compare ponto a ponto, com a maior diferença e a fração de pontos que mudou:

   ```python
   # conhecimento geral, não é o script do projeto; precisa de numpy (np) e de Pillow (Image)
   a, b = (np.asarray(Image.open(f).convert('RGB')).astype(int) for f in (antes, depois))
   d = np.abs(a - b).max(axis=2)
   print(d.max(), (d > 2).mean())
   ```

5. Passa se ficar no ruído. Acima dele, olhe ampliados os pontos que mudaram. Referências daqui: economia que não devia mudar nada, até 6 em 255, quase sempre 0 ou 1; prédios simplificados ao longe, 0,003% a 0,2% dos pontos.
6. Faça isso em muitos pontos do site (aqui, 54), de página recém-aberta nas duas vezes: cenas guardam estado.
7. Repita em WebGPU, em WebGL (os dois modos de desenho do navegador) e em tela em pé.

**Um banco de teste que não depende da máquina**

É um modo da página que desenha quadro a quadro, com relógio próprio.

- Pare o laço normal e avance o relógio exatamente 1/60 s por quadro, com uma trilha gravada de rolagem ou de cursor. Todo filme sai igual, em qualquer computador.
- Isso exige que a animação seja função do relógio e da rolagem ([[Rolagem, relógio e gatilhos]]).
- Serve para comparar custo: os mesmos 120 a 200 quadros, com e sem a peça, alternando.

**Movimento**

- Confira a curva de velocidade de cada parte ([[Movimento fluido]]).
- A emenda de um laço: [[Física e corpo solto]].
- Confira parado e também rolando, em duas velocidades. Um personagem que parecia deitado nas capturas paradas entrava de pé para quem rolava.

**Achar um defeito que só aparece às vezes**

- Simule muitas sessões ao acaso, só com a lógica, sem desenhar. Um relâmpago fora de hora em 2,6% das saídas apareceu assim, e depois do conserto deu zero em 1.500.
- Peça uma revisão do código por quem não o escreveu. Uma achou 17 defeitos numa página só.

**Interação: a lista mínima**

Roda, setas, Page Up e Page Down, Home e End, Esc, Tab e Enter, clique duplo. Mudar o tamanho da janela, girar, trocar de aba no meio, recarregar no meio, ir a outra página e voltar. Internet lenta, sem script, sem a cena, e "reduzir movimento" ligado, desligado e trocado com a página aberta.

## Armadilhas

| Sintoma | O que enganou | O que fazer |
| --- | --- | --- |
| Riscos de luz que o visitante nunca viu | A captura pedia 16:9 numa janela estreita, e o brilho media o tamanho da janela | Pôr tudo no tamanho da captura, e conferir na janela de verdade |
| Halo de algo que já saiu da tela | No banco de teste, o contador de quadros da biblioteca não andava, e o brilho era o da captura anterior | Avançar o contador a cada quadro do banco |
| Quadros de outro ponto da página | Alguém rolou entre o pedido e a captura | Ler a posição antes e depois, e repetir se não bater |
| O site parece travado | A aba estava coberta: ela quase não desenha | Aba à vista |
| Imagem em dobro com "reduzir movimento" | A opção foi ligada só naquele quadro, e os efeitos guardam o anterior | Ligar antes, por vários quadros |
| Tom claro demais | Um relâmpago de fundo caiu na captura | Olhar a imagem antes de medir |
| O teste passou sem o desenho mudar | Contava um corpo escondido atrás de outros | Medir só o que se vê |
| As medidas estão certas e o vídeo, errado | Mediam a pose recém-posta; o vídeo lia a linha do tempo, onde o giro não tinha sido gravado | Ler de volta pelo mesmo caminho que se mostra |
| Um tranco que não existe | A janela da medida cortava a curva no meio | Conferir a curva inteira antes de consertar |

**A gravação de tela pega a tela de quem está usando o computador.** A ferramenta passou a exigir a máquina parada e a apagar a gravação se outra janela toma a frente.

## De onde veio (notas do projeto de origem)

- [[Medição e testes]]: o método e os casos em que o número mentiu.
- [[Linha de base]] e [[Linha de base da sessão 4]]: o protocolo e o que estraga a leitura.
- [[Desempenho]]: a comparação no mesmo instante e as medidas no aparelho.
- [[Erros que não se repetem]] e [[Tentativas]]: os enganos, um a um.
- [[Roteiro da entrada]]: as sessões simuladas e as listas de testes.

Ver também: [[Desempenho na web 3D]], [[Movimento fluido]], [[Do pedido ao aprovado]].
