---
tags:
  - aprendizado
  - animacao
  - maos
aliases:
  - Mão
  - Mãos dos clones
  - Mão em silhueta
criado: 2026-12-13
---

# Mãos

A parte que mais falhou e a que mais ensinou. A mão erra de três jeitos: a pose não é de mão de verdade, a vista esconde o que faz dela uma mão, ou o rig dobra o osso errado. As referências da mão do Braga estão em [[Referências]] e em `material/queda/referencias/LEIAME.md`.

## O vocabulário

| Mão | Como é | Onde |
| --- | --- | --- |
| Mole | Dedos de leve curvados e mais juntos: nem espalmada, nem punho, nem garra | O escolhido, o arremessado e a mão que não trabalha dos clones |
| Garra aberta | Leque, nós retos, uns 60° no meio e 45° na ponta, polegar bem aberto, palma para o alvo | O clone esticando para ele |
| Fechando | Cascata: o indicador reto, o médio a 30°, o anelar a 60°, o mínimo a 80° | Entre a garra e o gancho; o mínimo dobra primeiro, o indicador por último |
| Gancho | Dedos juntos, 90° no meio e 45° na ponta, polegar oposto | O agarrar, no instante antes de fechar |
| Espalmada | Tudo esticado e aberto | Só de passagem, um quadro. Parada, lê como "pare" |

- Nenhum dedo dobra igual ao vizinho: a curvatura cresce do indicador para o mínimo.
- O contato começa pelas pontas dos dedos, não pela palma. Os dedos começam a fechar uns 100 ms antes do contato e fecham mais rápido no contato ([[organic-motion]]).
- A mão mole cai para o lado do chão, com a palma para baixo. Punho virado para o céu lê como "mãos ao alto" (F1, rodada 4).
- O agarrar é gancho, não punho fechado.

## A mão em silhueta

Em contraluz, só contam o contorno e as frestas; dentro do preto não há detalhe. Toda pose se testa em preto puro sobre o brilho.

- A palma fica virada para a luz (alcançar, agarrar), ou o dorso (cobrir). Nunca de lado: de lado os dedos se somam numa linha.
- O polegar separado, fora do plano dos dedos, é o sinal mais forte de mão.
- Assimetria: os dedos do meio agrupados, o mínimo puxado, frestas desiguais.
- Um leve escorço, a mão girada uns 20 a 45° para a câmera. De frente ela fica chapada; de ponta, some.
- O braço e a mão afastados do corpo, para a silhueta ficar forte.

## O que a folha de silhuetas mostrou (2026-12-11)

Oito poses da mão do clone em três vistas, em preto sobre o brilho (`material/queda/ultima-luz/q4/maos/folha-silhuetas.png`, de `tools/ultima_luz_q4_maos.py`):

- As mãos abertas leem nas três vistas: palma, 3/4 e dorso.
- As curvas leem de palma ou de 3/4. De dorso, viram bolo. Regra: mão curva nunca de dorso; o dorso fica para a mão aberta que cobre.
- A mesma malha que lê bem de palma vira um graveto de perfil. As mãos da v4 eram vistas assim.
- As mãos aprovadas da F2c são vistas de 3/4 pelo dorso e leem porque os dedos ficam separados, com vãos de luz entre eles (`tools/queda_clarao.py`).

## O defeito do rig que a v4 escondia

- O vocabulário de gestos dobrava cada osso em volta de eixos tirados do corpo (`clone_enxame_comum.eixos_do_osso`). Na mão esticada do clone, esses eixos caem ao longo do próprio dedo e do próprio pulso. Os dedos só torciam em volta de si, sem fechar, e o pulso girava a mão em volta do antebraço.
- A correção: tirar os eixos da própria mão. A normal da palma é o produto da direção punho-indicador com a direção punho-mínimo; o eixo de dobrar um dedo é a direção do dedo vezes essa normal; abrir o leque é em volta da normal; torcer é em volta do dedo. Conferir o sinal no descanso: no clone em T, a palma olha para baixo.
- Antes de animar uma mão, posar cada dedo sozinho e olhar se ele fecha em direção à palma.

## A mão no rig do clone

- O reforço das mãos de 1/12 (`tools/clone_dedos.py`) deu três falanges a cada dedo e anéis novos nas juntas dos dedos, do cotovelo e do punho, sem mudar a silhueta. Segundo [[rigging-conventions]], ele está em `clone-agente-animado.blend` (52 ossos).
- As poses da F1, da F2c e dos quadros da Q4 carregam `clone-agente-rig.blend` (`tools/queda_poses.py`), que tem 42 ossos: duas falanges por dedo, sem o reforço (medido no Blender em 2026-12-12). Para mãos em close, posar com o rig reforçado.
- Mão grande na tela mostra as facetas da malha low poly no contorno. Mais anéis nas juntas melhoram a dobra sem mudar a aparência.

## Encenar mãos

- O corpo vem antes da mão: braço sem corpo, entrando pela borda, não tem de onde vir e lê como cobra (v4).
- Cada mão tem uma intenção (tatear, hesitar, agarrar, fechar), e uma é a protagonista por batida; as outras apoiam, defasadas, nunca espelhadas.
- As mãos agem perto do brilho dele: é o único claro atrás delas ([[Encenação e composição]]).
- A luz se perde aos poucos: primeiro a ponta de um dedo cruza o brilho, depois a palma, depois a mão inteira.

## Como medir uma mão

O teste de beleza mede cada mão na região em volta da palma: a solidez (área sobre o casco convexo), os vãos entre os dedos e a espessura. Uma mão aberta ou em garra passa com solidez de até 0,80 e 3 vãos ou mais; um gancho, com até 0,88 e 2 vãos. Abaixo de 0,30 de espessura é o graveto ([[Medição e testes]]).
