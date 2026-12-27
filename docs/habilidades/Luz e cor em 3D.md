---
tags:
  - habilidade
  - luz
  - cor
aliases:
  - Iluminação 3D
  - Luz
  - Cor
  - Pós-processamento
  - Bloom
  - Brilho
  - Névoa
  - Silhueta
  - Contraluz
---

# Luz e cor em 3D

## Quando usar

Ao iluminar uma cena 3D, escolher a cor de um personagem ou montar o pós-processamento (o pós: os efeitos aplicados sobre a imagem pronta). Também quando algo some no fundo ou parece colado.

## O essencial

- **Decida quem é a luz.** Uma fonte principal, com dono, dá hierarquia. O resto existe como sombra, recorte ou reflexo dela.
- **Forma preta precisa de claro atrás.** Apagar tudo para ficar dramático faz a silhueta sumir. Escureça o longe e guarde um claro atrás dela.
- **Contraste com o fundo é distância.** O que se destaca parece perto; o que chega ao tom do fundo se afasta ([[Escala, medo e composição]]).
- **Matiz separa mais que claridade.** Uma criatura feita de prédios, tingida com a cor da luz e do cenário, some, mesmo mais clara. Trocar o matiz dela resolveu; só clarear, não.
- **O alcance pesa mais que a força.** Para um corpo sumir e só a mão aparecer, encurte até onde a luz chega. Baixar a força apaga também o que devia ficar.
- **Luz que se move se julga em filme, parte por parte.** A imagem parada e a média do quadro inteiro escondem apagões locais.

## Receitas

**Luz de um personagem numa rua de prédios.** Uma luz pontual não alcança paredes que ele quase não toca, e estoura quando passa rente. Funcionou somar duas luzes sem reflexo, no material do cenário: uma difusa em volta dele, caindo com a distância (não com o quadrado), e uma pintada na tela, que segue a posição dele.

**Silhueta com luz vazando.** A silhueta não pinta cor: grava no alfa (o canal da transparência) o quanto cobre. Raios e brilho são feitos com a luz inteira, e só depois o pós a deixa preta. A luz escapa entre os dedos.

**Luz de muito alto numa sala vazia.** Larga, sem miolo à vista, vinda de fora da tela e morrendo antes de chegar embaixo. A testa tem de ficar mais clara que a boca; ao contrário, parece luz de baixo. De 0 a 255, o rosto foi de testa 78, nariz 130 e queixo 125 para 65, 60 e 31. O fundo ao lado subiu de 9 para 19 e 29.

**Ar entre quem olha e o objeto.** Um véu liso, no tom exato do fundo, que cresce com a profundidade dentro do próprio objeto (de 26% na frente do rosto a 91% nas orelhas). Ele cede no que precisa ser lido: testa, boca e óculos. O ganho de distância é moderado.

**Escuro que atravessa a cena.** Uma borda larga e macia cruza a tela em 22 s, e a luz volta pelo mesmo lado 13 s depois. O auge dura uns 4 s, com descanso de 40 a 70 s.
- Deixe um resto no auge (26% no rosto). Sem ele, os óculos flutuavam sozinhos.
- A borda tem de ser mais estreita que a peça. No rosto, a sombra anda 1,8 vez mais devagar que nas mãos, para se ver atravessar.

**Trocar uma luz por outra.** Cruze as duas. Numa mão que abre, o rubor por dentro sumia antes de o halo nascer, e a cor caía a menos de um décimo no meio. Cruzando (o rubor some de 20% a 70% da abertura), o vermelho cedeu só uns 30%. A versão final cruza mais tarde: o rubor some de 25% a 80%, e o halo nasce de 20% a 60%.

**Brilho (bloom).** Só para o que passa de 1. Personagem aceso: luz por dentro com as facetas visíveis, e só a borda acima de 1. O bloom do three.js escolhe pela luminância (a claridade que o olho percebe), e vermelho e azul puros quase não têm: meça pelo canal mais forte. Meia resolução basta para um halo.

**Raios feitos na tela.** Um quarto da resolução, 40 leituras no caminho até a luz e um empurrão sorteado no começo do caminho, para apagar os degraus. O `hash()` do three.js lê um número só: com um par (x, y), o sorteio saiu por coluna, e não por pixel, e isso ainda não foi corrigido. Fortes demais, engolem o corpo.

**Clarão em dois tons.** O fundo estoura, o escuro vira recorte preto, e só um ponto guarda cor. Apague o bloom durante o clarão. No máximo 3 golpes de luz por segundo; com "reduzir movimento", nenhum.

**Igualar o brilho de duas peças.** Meça um percentil alto de cada uma (o ponto 98% mais claro do rosto, o 90% das mãos), sem o pós, e corrija com um ganho fixo. Mudou a luz, meça de novo.

**Cor de um corpo contra o cenário.** Mude só a cor, mantenha o resto idêntico e compare às cegas. No caso medido, quatro leitores automáticos deram de 3 a 4,5 ao verde igual ao da cena e de 8 a 8,5 à criatura em concreto claro com a garganta escura. Depois da troca, três ajustes evitam o efeito de adesivo:
- a luz do personagem tinge o que está perto dela;
- as fachadas em volta escurecem;
- os pedaços arrancados mudam de cor no caminho.

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| Ponto branco que disputa com o personagem | Reflexo do sol ou da luz pontual num vidro liso | Tirar o reflexo ou subir a aspereza; baixar a força não resolve |
| Parte da mão apaga em seis quadros | Luz quase vertical numa superfície quase plana: ela vira toda de costas ao mesmo tempo | Deixar a luz passar um pouco da quina, conforme a inclinação |
| Facho de luz parece refletor numa parede próxima | Miolo e origem à vista | Luz larga, com a origem fora da tela |
| Raios, poeira, tufos e nuvens encolhem a cena | Leem como palco, sujeira, fumaça ou céu | Véu liso no tom do fundo |
| O véu desenha o contorno em vez de apagá-lo | Véu mais claro que o fundo | Usar a mesma conta de cor do fundo |
| Um halo sobre a silhueta vira um buraco nela | O que se desenha depois regrava o alfa | Somar o halo no pós, depois do recorte |
| Roxo no escuro que ninguém pôs | Ruído de cor no eixo magenta–verde, com o verde cortado em zero | Ruído só no eixo laranja–ciano |

Defeitos de shader e de ordem de desenho: [[three.js e WebGPU]].

## De onde veio (notas do projeto de origem)

[[Luz, cor e pós]], [[Roteiro da entrada]], [[Pesquisa do gigante no mar]], [[Entrada na fresta]], [[Refino da queda]] e [[Tentativas]]. Safari, Firefox e celular de verdade ficaram sem teste na maior parte destas receitas.

Ver também: [[Materiais e texturas]], [[Escala, medo e composição]], [[three.js e WebGPU]] e [[Medir e testar]].
