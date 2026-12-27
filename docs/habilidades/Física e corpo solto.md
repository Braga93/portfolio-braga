---
tags:
  - habilidade
  - fisica
  - animacao
  - blender
aliases:
  - Ragdoll
  - Corpo mole
  - Simulação de queda
  - Corpos rígidos com molas
  - Laço sem emenda
  - Roupa com física
  - Objeto que flutua
---

# Física e corpo solto

## Quando usar

Para um corpo desacordado, pendurado ou levado pelo vento, uma roupa que acompanha, ou um objeto solto que segue uma mão.
Também para transformar uma simulação em clipe que roda em laço na web.

## O essencial

- **Atuação por fórmula sai mecânica.** Senos e curvas nos ossos deram tempos certos e um boneco sem vida. A física gravada deu causa a cada balanço.
- **Simula-se fora, toca-se gravado.** A física roda no Blender e chega ao site como clipe (uma animação pronta dentro do arquivo do modelo).
- **Calma é o que diz "desacordado".** Com as mãos entre 0,7 e 1,3 m/s em boa parte da queda, ele parecia alguém acordado se mexendo. Com no máximo 0,58 m/s, parecia inconsciente.
- **O tronco precisa se mexer.** Com o tronco rígido, o corpo inteiro parece boneco, por mais soltos que estejam os membros.
- **Quem segura a junta é a mola, não o limite.** O batente é duro, e cada encontro com ele vira um tranco. O limite é só a parede de segurança.
- **Muda-se a pose de partida, não as chaves** (as poses marcadas no tempo). A mola puxa de volta para a pose em que nasceu, e a física continua fazendo o balanço.
- **A pose se julga do ângulo em que será vista.** Uma simulação passou em três rodadas de medida e, na tela, mostrava braços esticados e uma perna chutada para trás.

## Receitas

### Um corpo que cai solto, no Blender

Medido num personagem de 1,8 m, em 24 s de gravação.

1. Um corpo rígido por segmento, ligado ao anterior por uma junta com mola (`GENERIC_SPRING`). O tronco é guiado; o resto é solto.
2. Escolha o **período** de cada mola, e não a rigidez: `rigidez = inércia × (2π / período)²`. Funcionaram 0,9 a 1 s nas mãos, uns 1,2 s nos braços e 2,1 a 2,3 s nas coxas.
3. A mola do pescoço conta o peso da cabeça. Sem isso, ela era quase nula.
4. Cotovelo e joelho dobram num eixo só, com os outros travados. Com folga de 3 a 4° neles, a junta vivia no batente e tremia.
5. O ar vem **de onde o corpo cai**. O vento constante só levanta os membros; quem dá vida é a turbulência, que sobe com ele.
6. Mãos e antebraços colidem com o corpo. Depois de gravar, alise só a janela de cada impacto e meça a penetração de novo.

Para acalmar: turbulência mais fraca (de 220 para 90, nas unidades do Blender) e de padrão maior, rajadas mais fracas, juntas mais amortecidas.

### Soltar a coluna

Peito e quadril torcem ao contrário um do outro, devagar: 6 e 7°, com o quadril meio segundo atrás. Os corpos rígidos do tronco têm de seguir a coluna; presos ao esqueleto inteiro, ficavam parados, e os membros não sentiam nada.

### A pose da queda

- Um corpo sem tônus que cai de costas vai em arco: quadril embaixo, pernas quase retas para cima, braços abertos.
- Braço aberto sobe mais com o ar. Partindo de 31° acima do corpo, ele ia quase à vertical e parecia estender a mão. Partindo de 17°, ficou bem. A gravação aprovada partiu de 42° no braço direito, com o vento constante mais fraco (de 2,5 para 1,7) e a coluna solta. Os três mudaram juntos: não se sabe qual permitiu o ângulo maior. Por um trecho, ele ainda pode parecer estender a mão.
- Para ficar pendurado, troque o vento por um peso que entra em 0,6 s, puxando **para os pés**. Para as costas, os membros dobravam para onde um corpo não dobra.

### Dedos e roupa

- Dedos: duas formas gravadas na malha por dedo (dobrar e abrir), movidas por uma mola lenta.
- Saia de sobretudo: seis abas de três ossos, presas ao quadril, com amarras entre vizinhas e colisão com pernas e mãos.

### Fechar o laço sem emenda

Laço é a gravação que recomeça sem se notar.

1. Corte o começo, em que a simulação ainda assenta (3 s).
2. Funda o fim com o começo por 2 a 2,5 s, com uma curva suave e os giros em quaternions, no mesmo hemisfério (se o produto escalar der negativo, inverta um deles). Quanto mais o corpo se mexe, mais longa a fusão: com a coluna solta, 2 s deram tranco e 2,5 s passaram.
3. Meça a emenda: o salto de velocidade nela não pode passar do maior salto do resto da gravação. Faça o gerador do arquivo falhar se passar.

Só vira laço uma gravação sem história dentro. Quedas, tombos e reações saem em clipe à parte.

### Reação por cima do laço

O laço segue por baixo e o clipe da reação entra por peso, no mesmo esqueleto. Cobrindo tudo, o personagem parecia em pé, parado. Cobrindo 45%, os braços seguiram vivos.

### Um objeto solto que acompanha uma mão

Uma pílula parada no ar, com a palma girando embaixo, parecia uma figura colada. O que funcionou:

1. presa à mão até os dedos a soltarem;
2. depois, uma mola a puxa para um ponto que **anda com a palma**, com uns 2 mm de atraso;
3. ao ser solta, sobe 6 mm além do lugar e assenta.

Não foi preciso corpo rígido, porque ela não encosta em nada.

### Peso de gigante

Para alguém de 6 a 9 vezes o tamanho de uma pessoa, a gravidade usada foi de 1,1 a 1,6 m/s². Visto uma vez, em filme de teste: o gesto não foi adotado, por causar estranhamento.

### Um corpo comprido que se espreme

O volume é constante: encurtou, engrossa; esticou, afina. Um trecho trava nas paredes, a frente avança e o resto chega atrasado. Aprovado em filme, numa criatura enorme feita de prédios.

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| Membros tremem | Junta vivendo no limite | Limite largo, mola que segura |
| Mão para de uma vez ao encostar | Contato duro do simulador | Alisar a janela do impacto |
| Tranco ao soltar da pose guiada | Degrau de velocidade | Chegar parado à pose, soltar e alisar |
| Mão parece torta, um gancho | Punho caído 35 a 45°, grande na tela | A mão segue a linha do antebraço |
| Objetos atravessam o corpo sem ninguém notar | Imagem parada esconde | Contar as interseções por script antes de mostrar |

A conferência de curvas de [[Movimento fluido]] não serve para física sem chaves. No lugar dela, meça tranco, velocidade nas pontas e penetração, só a partir de quando o corpo aparece, e compare com a última versão aprovada.

## De onde veio (notas do projeto de origem)

- [[Corpo mole e a queda dele]]: as versões, as medidas e o que a tela pediu.
- [[Refino da queda]]: a coluna solta e a reação a 45%.
- [[Plano da sessão 4]]: o laço, o corpo pendurado e as três rodadas que mediram antes de olhar.
- [[Roteiro da entrada]]: a pílula na mão e o peso de gigante.
- [[Entrada na fresta]]: o corpo que se espreme. [[Tentativas]]: as poses reprovadas.

Ver também: [[Mãos e corpos]], [[Do Blender para a web]], [[Rolagem, relógio e gatilhos]].
