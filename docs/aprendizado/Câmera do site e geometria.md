---
tags:
  - aprendizado
  - camera
aliases:
  - Geometria da queda
  - Câmera da queda
criado: 2026-12-13
---

# Câmera do site e geometria

As contas que levam uma pose feita no Blender para o lugar certo da tela do site. Sem elas, uma imagem aprovada não vira cena. Os números de cada batida estão em `material/queda/ultima-luz/q4/contexto/geometria.json`.

## A câmera da queda

- Campo de visão vertical de 60,655°, o mesmo do corredor. Em 1920 × 1080, a distância focal é 540 / tan(30,33°) = 922,8 px.
- Pixels por metro a uma profundidade D: 922,8 / D. É a conta que diz a que distância da câmera um objeto precisa ficar para ter, na tela, o tamanho de uma colagem aprovada.
- A câmera fica parada e o mundo anda. Ela gira 90° de lado de 0,24 a 1, devagar no começo e no fim.

## O grupo da frente

- Ele, a chuva e as figuras ficam num grupo que segue a câmera e gira com a rua: o giro das figuras é o giro da câmera menos o quanto a rua torce onde elas estão (uns 60° em 0,85, contra os 90° da câmera).
- A chuva gira com a câmera inteira, não com a rua: termina caindo da esquerda para a direita.
- O grupo é encolhido em volta da câmera (6/16): na tela fica igual, mas ele fica a 6 unidades em vez de 16, à frente do portal e dos prédios que a torção traz para perto.
- Um objeto pode ficar onde está e, no teste de profundidade, contar como se estivesse mais perto: assim ele parou de atravessar os prédios sem mudar de tamanho nem de luz.

## Uma pose do Blender na tela do site

Para pôr um clone em 3D exatamente onde estava numa colagem 2D aprovada (`tools/ultima_luz_q4_quadros.py`):

1. Medir o ponto de apoio (a palma, a cabeça) na vista em que a colagem foi feita.
2. Escolher a profundidade pela escala: D = 922,8 / pixels por metro da colagem.
3. Pôr o ponto de apoio no raio da câmera que passa pelo pixel da colagem, nessa profundidade.
4. Virar o clone para esse raio (a vista de longe da colagem vira a mesma vista na perspectiva) e girar na tela como na colagem.

Refeitos assim, os quadros aprovados bateram com as máscaras deles (0,75 em 0,85 e 0,86 em 0,80, medidos por sobreposição).

## Perspectiva

- O que recua para o fundo converge para o meio da tela, e ele está no meio da tela: uma fila de corpos recuando cai em cima dele. Para uma corrente vir do lado e chegar nele, o corpo da frente fica no fundo, perto dele, e os de trás vêm para a câmera.
- Corpo inteiro perto da câmera estoura a tela: uma corrente de três ou quatro pessoas ocupa uns 7 m, e a cena não tem esse espaço na frente dele.
- A escala de cada corpo da corrente sai da profundidade calculada do anterior, não do olho.

## Capturar o site num ponto

O caminho da câmera é amortecido. Pular direto para um ponto da rolagem pega a câmera ainda andando. A captura certa rola até o ponto em passos de 0,01 e espera a câmera parar (`tools/capturar_contexto.py`).
