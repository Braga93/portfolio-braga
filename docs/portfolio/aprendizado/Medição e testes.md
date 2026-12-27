---
tags:
  - aprendizado
  - medicao
aliases:
  - Testes
  - Teste de beleza
criado: 2026-12-13
---

# Medição e testes

O projeto não tem testes automatizados de código. O que se mede é imagem, movimento e desempenho, e cada medida tem um jeito de mentir.

## Qps

- A régua é a [[Linha de base]]: o medidor abre um Chrome à parte em 1920 × 1080, fica 30 s em cada ponto e tira a média; cada número é a mediana de 3 rodadas.
- Uma aba a mais muda o resultado: uma rodada com a aba do Mixamo aberta saiu uns 6% mais baixa e não valeu.
- O modo controle mede as variantes intercaladas em cada ponto (com e sem o 3D, com e sem a luz), para separar o custo de cada peça da variação da máquina. Assim se viu que o escolhido 3D não custa nada no WebGPU e a luz custa uns 4 a 5%.
- Comparar código de dias diferentes pede medir a versão antiga no mesmo dia, na mesma máquina.
- Medir também a opção desligada. Na E1 (2026-12-13), o tom novo custava 1% contra o tom antigo, mas os dois estavam 8% abaixo da linha de base: as contas novas rodavam mesmo desligadas. Só a comparação com a linha de base mostrou.
- Achar o custo por eliminação: tirar uma peça por vez e medir, com o medidor em modo curto (`PONTOS` e `MODOS`, 12 s por ponto). Foi assim que a causa apareceu em quatro testes de um minuto e meio.
- Na cidade da queda, o que pesa não é a conta por ponto da tela, é cada dado a mais levado do vértice para a fachada: a cidade tem milhões de triângulos pequenos. Com a posição no mundo, a cidade perdeu 9% dos qps em WebGPU; com posição e normal próprias, 14%; com a posição e a normal na vista da câmera, que o material já tinha, nada.
- Os medidores leem o painel `?debug` pela posição: as duas primeiras linhas são o render e a cena na tela, e não se põe nada entre elas (E4, 2026-12-15).
- Antes de uma medida longa, uma curta, de um ponto: meia hora de medidor quebrado só aparece no fim.
- Uma queda de qualidade automática só se confia medida: numa tela de densidade 1, baixar o teto de 1,5 para 1 não muda nada, e só o medidor mostrou.
- O painel de navegador do app roda devagar quando está escondido. Para capturar por ele, o painel fica à mostra; para qps, só o medidor.

## Fluidez

- A mesa do Blender lê as curvas e reprova duas partes que começam ou param juntas, pico de velocidade fora de 35% a 65% do trecho, ação sem pausa antes da próxima e laço com salto ([[receita-da-fluidez]]).
- Para o que anda com a rolagem, `tools/medicao/fluidez.mjs` corta cada curva da coreografia em trechos e reprova também salto, quina, tranco, parada abrupta e trava. Passa antes de o Braga ver, com o gráfico junto.
- Física sem chaves não passa pela mesa: mede-se tranco, velocidade nas pontas e penetração ([[Corpo mole e a queda dele]]).
- Uma janela que corta uma curva no meio pode acusar um tranco que não existe. Conferir antes de corrigir.

## O teste de beleza

Fixado em 2026-12-12, antes dos quadros-chave das mãos, para que a régua não se ajustasse ao resultado (`material/queda/ultima-luz/q4/contexto/teste-de-beleza.md`, `tools/ultima_luz_q4_beleza.py`). Oito itens: a mão lê como mão, contraluz, agrupado e não estrela, três planos, a luz tomada aos poucos, nenhum braço cortado, frestas para os raios e parecido com o aprovado.

- O render das silhuetas sai com uma cor por clone, para separar quem é quem.
- As máscaras aprovadas foram refeitas com ele onde ele está hoje, e a sobreposição com as imagens aprovadas foi conferida antes de medir.
- Quando um teste briga com uma imagem aprovada, os dois não se forçam: registra-se o item, mostram-se as duas opções e o Braga escolhe.

## Como o número mente

- **Oclusão.** Uma mão tapada por outro clone mede como bolo e parece cortada. A mão tapada passou a ser medida pela silhueta junta, que é o que se vê.
- **O clone escondido.** Um corpo atrás dos outros, invisível, fez o item "não estrela" passar sem mudar o desenho. A medição passou a contar só o clone que se vê. Quem achou foi a imagem, não o número.
- **A métrica que passa com a imagem errada.** A v4 das mãos passou na fluidez e era feia.
- **A estimativa rápida.** O teste a um quarto do tamanho bate com o inteiro em uns 0,02; serve para procurar, não para aprovar.
- **Quadro parado.** O teste de beleza mede quadros; a fluidez mede curvas. Nenhum dos dois diz se assusta. Isso é do Braga, rolando.

- A captura parada em cada ponto mente sobre o que depende do caminho amortecido da cidade. O tombo dele segue esse caminho, e a descida segue a rolagem: parado, os dois se encontram; rolando, o tombo atrasa. Nas capturas paradas ele entrava quase deitado; a uma tela por segundo, entrava de pé na tela, e foi isso que o Braga viu (2026-12-14). Entrada, saída e tudo o que anda com a rolagem se conferem também com a rolagem andando, em duas velocidades.
- **A captura que não é o site.** Em 2026-12-14 as capturas do assistente mostravam dois riscos de luz horizontais em volta dele, e o assistente chegou a listá-los como peça a consertar. Não existiam no site: a captura em tamanho pedido redimensionava os alvos das cenas e não o renderer, e o brilho (o bloom do three) mede os alvos dele pelo renderer. Com o painel estreito e a captura em 16:9, o halo saía esticado para os lados. Como se achou: desligar uma coisa de cada vez (sem os raios, continuava; sem o brilho, sumia) e conferir com a janela na forma da captura. Antes de tratar como defeito do site algo que só aparece em captura, ver na janela de verdade, na forma em que o visitante vê.
- **A página que rola sozinha no meio das capturas.** O painel do navegador é do Braga também: numa rodada de 2026-12-14 a página foi rolada entre um pedido e a captura, e quatro quadros saíram de outros pontos da queda. Cada captura agora confere a seção e o progresso antes e depois (`estado.scroll.secao` e `progressoSecao`) e repete se não bater. E um relâmpago de fundo pode cair no quadro: captura de tom que sai clara demais se olha antes de medir.

- **O brilho atrasado do banco.** Em 2026-12-15 uma manchinha aparecia ao lado da brasa, e o apagão mostrava um halo que o site não tinha. No banco de captura o contador de quadros do three não andava, e o bloom ficava o da última captura. `rodarBanco` passou a avançá-lo.

## O custo sem o medidor

Com o PC em uso o medidor de qps não abre. O banco serve de medida relativa: desenhar os mesmos 120 a 200 quadros, em 1920 × 1080, com e sem a peça, alternando, e comparar o tempo por quadro (`__medicao.banco` com a rolagem parada num ponto; as opções `ajusteDevorador` e `ajusteBuraco` desligam o Devorador). Diz se a peça pesa, não quantos qps o visitante tem.

## Regras

- Olhar a imagem e escrever o que se vê antes de medir.
- Todo número que passa vem com a imagem ao lado.
- Limiar não muda depois de ver o resultado; medição errada se corrige com registro, e a correção vale também quando faz o quadro falhar.
- Relatório com PASSOU, FALHOU ou NÃO TESTADO.
- O medidor de qps e a gravação da queda abrem um Chrome por cima de tudo, e a gravação pega a tela inteira. Só rodam com a máquina parada por 60 s (`tools/medicao/maquina.mjs`); com alguém usando o PC, o que vale são as capturas pelo painel do navegador, que não tomam a tela (E2, 2026-12-13).
- Uma captura com reduzir movimento ligado só naquele quadro mistura o quadro anterior nos passos do pós que guardam imagem, e ele sai em dobro. Para conferir reduzir movimento, ligar para todos os quadros antes de capturar.
- No painel do navegador do app, uma aba de fundo quase não desenha (2 quadros em 2 s): captura só na aba da frente. E se o Braga mexe nessa aba durante uma sequência, a rolagem sai do lugar: conferir onde a rolagem parou e refazer o trecho.
