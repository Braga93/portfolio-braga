---
tags:
  - habilidade
  - personagem
  - pose
aliases:
  - Pose de mão
  - Mão fechada
  - Punho
  - Dedos
  - Anatomia
  - Pose de corpo
  - Silhueta de personagem
---

# Mãos e corpos

## Quando usar

Ao posar, modelar ou animar mãos e corpos humanos, sobretudo quando a mão aparece grande ou em silhueta.
A mão foi a parte que mais falhou no projeto de origem: comece por aqui antes de girar o primeiro osso.

## O essencial

- **A mão erra de três jeitos.** A pose não é de mão de verdade, a vista esconde o que faz dela uma mão, ou o osso gira no eixo errado. Descubra qual antes de mexer.
- **Mão fechada pede uma mão fechada por gente.** Quatro rodadas dobrando uma mão escaneada, com esqueleto próprio e pesos automáticos (quanto cada osso puxa a pele), falharam: "grotescas", na palavra de quem aprovava. A mão nascera de dedos bem abertos, e dobrar não os juntava: virava garra. Das quatro mãos fechadas por modeladores, três foram aprovadas já na primeira comparação.
- **Nenhum dedo dobra igual ao vizinho.** A curvatura cresce do indicador para o mínimo.
- **Os dedos fechados convergem.** Eles apontam para um mesmo ponto, junto da base do polegar. A regra vem de pesquisa de anatomia e, sozinha, não salvou a mão dobrada por esqueleto.
- **A pose se julga do ângulo da câmera final.** Uma pose aprovada de cima virou uma tábua vista de baixo e de perfil.
- **O corpo vem antes da mão.** Um braço que entra pela borda não tem de onde vir.
- **Quem fez não serve de único juiz.** As mãos das quatro rodadas pareciam aceitáveis para quem as fez. Mostre a sua ao lado de uma feita por gente, na mesma câmera e no mesmo material.

## Receitas

### Vocabulário de mãos

Ângulos aproximados, tirados de fotos de uma mão real.

| Mão | Como é | O que diz |
| --- | --- | --- |
| Mole | Dedos juntos, de leve curvados, palma para baixo | Desacordado ou em repouso |
| Garra aberta | Nós retos, 60° no meio, 45° na ponta, polegar aberto | Alcançar |
| Fechando | Indicador reto, médio 30°, anelar 60°, mínimo 80° | O instante antes de pegar |
| Gancho | Dedos juntos, 90° no meio, 45° na ponta, polegar oposto | Agarrar |
| Espalmada | Tudo esticado | Só de passagem: parada, lê como "pare" |

O contato começa pelas pontas dos dedos, não pela palma. Os dedos começam a fechar uns 100 ms antes de tocar.

### Mão em silhueta

- Teste em preto puro sobre fundo claro.
- Mostre palma, dorso ou três quartos, com 20 a 45° de giro. De perfil, a mão vira um graveto.
- Mão curva nunca de dorso: vira um bolo. O dorso fica para a mão aberta.
- Separe o polegar e deixe frestas desiguais entre os dedos.
- Para medir: a área da mão dividida pela do casco convexo (o contorno esticado em volta dela, como um elástico). Mão aberta ou em garra passou com até 0,80 e três vãos ou mais; gancho, com até 0,88 e dois vãos. O número vem sempre com a imagem ao lado.

### Eixos dos dedos

Eixos tirados do corpo falham na mão esticada: o dedo torce em volta de si, sem fechar. Tire-os da própria mão:

- normal da palma = (punho→indicador) × (punho→mínimo);
- dobrar = em volta de (direção do dedo × normal);
- abrir o leque = em volta da normal; torcer = em volta do dedo.

Confira o sinal na pose de descanso. Depois dobre cada dedo sozinho e veja se ele fecha para a palma.

### Achar as juntas numa mão sem ossos

Desça um corte da ponta dos dedos até os vizinhos se juntarem: cada pedaço separado é um dedo. As duas juntas ficaram a 47% e 74,5% do comprimento, do nó à ponta. O polegar é tratado à parte.

### Passar de uma mão a outra sem que se note

Serviu para ir da mão animada de um modelador à mão escaneada. A ordem é do grosso ao fino, e o número é o quanto as silhuetas coincidiam:

1. a mesma pose: 74%;
2. o comprimento e o lugar de cada osso: 78%;
3. a grossura de cada falange: 79%;
4. a mão inteira, acertada na vista da câmera: 85%;
5. cada ponto até a pele da outra, no máximo 6 mm, e só entre superfícies viradas para o mesmo lado: 92%.

Faça a troca durante o movimento. Com a mão já parada, ela aparece como um segundo gesto. O passo 5, tentado primeiro, rasgou a malha: os pontos pulavam para o dedo vizinho.

### Segurar ou entregar um objeto

Testado com uma pílula, em um filme. A execução foi elogiada, mas o gesto ficou de fora por causar estranhamento.

- O objeto está na mão desde o primeiro quadro; nunca aparece do nada.
- Pare o objeto na curva do indicador, e não no vão entre os dedos: dali o polegar o alcança sem tapá-lo. Com a mão aberta, o polegar não chega à ponta dos outros dedos.
- Misture poses feitas pelo modelador da mão. Ângulos inventados saíram piores, alguns com a junta para trás.
- De frente, os dedos tapam o objeto. Com o antebraço girado uns 50°, ele aparece de comprido.
- Meça o contato em todos os quadros: ali o objeto não entrou mais de 1,2 mm na pele. Para saber se um ponto está dentro dela, lance três raios e fique com a maioria.
- O polegar passa por cima até a hora de pousar, senão atravessa o que ainda rola.
- O pulso vai primeiro, e os dedos soltos chegam um depois do outro. Juntos, viram um bloco rígido.
- O médio esticado sozinho, ou uma roda entre polegar e indicador, vira gesto obsceno.

Por formato (conhecimento geral, não testado no projeto): no cilindro, os quatro dedos dão a volta e o polegar fecha do outro lado; na esfera, os dedos abrem em leque, com as pontas na superfície; no objeto pequeno, pinça de polegar e indicador. Feche cada dedo da base para a ponta e pare cada junta quando a pele encostar.

### Corpo desacordado que cai

Braços e pernas nunca iguais, e mão calma. A pose, a torção do tronco e a simulação estão em [[Física e corpo solto]].

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| "Mãos ao alto" num corpo mole | Punho caído com a palma para o céu | Palma para o lado do chão |
| Parece um voo, e não uma queda | Mão no alto e pés para baixo | Mão à frente e abaixo, pés para o alto |
| Joelho ou cotovelo dobra de lado | Pose só com direções de osso, sem respeitar a dobradiça | Medir quanto cada dobra foge do lado certo |
| Polegar vira uma bola solta | Visto de ponta | Descer já apontado para o objeto |

## De onde veio (notas do projeto de origem)

[[Mãos]], [[Plano das pílulas]] (as quatro rodadas e a passagem entre as duas mãos), [[Roteiro da entrada]] (a entrega e o contato), [[Referências]] e [[Tentativas]].

Ver também: [[Física e corpo solto]], [[Modelagem 3D]], [[Movimento fluido]] e [[Do pedido ao aprovado]].
