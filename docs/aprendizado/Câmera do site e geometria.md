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

## O que cresce na tela cabe em todos os formatos (2026-12-14)

- O tamanho dele na passagem foi escolhido em 16:9 (3,4 vezes: 27% da largura). Com a tela em pé, o mesmo número o punha para fora das duas bordas: o que ele ocupa da largura vai com o tamanho dividido pelo formato da tela.
- O limite se põe no pico, proporcional ao formato (`PASSAGEM_POR_FORMATO`), e a curva inteira encolhe junto. Cortar só o topo da curva faria ele crescer e parar de repente.
- Toda peça que muda de tamanho ou de lugar se confere com a tela em pé antes de ir ao Braga, não na etapa do celular.

## A câmera da blocagem (E2, 2026-12-13)

- A câmera fica na origem: na blocagem ela só gira (olhar e órbita) e troca de lente. As figuras andam com ela, então girar a câmera não tira o escolhido do lugar na tela; quem se mexe é a cidade.
- Para a órbita parecer uma volta em torno dele, o corpo gira o mesmo ângulo para o outro lado, em volta do "para cima" da câmera (o grupo da frente está inclinado pelo giro da rua, e o eixo leva isso em conta).
- Um movimento de câmera precisa de pelo menos 0,14 de rolagem. Mais curto, `fluidez.mjs --roteiro` acusa parada abrupta, e na tela ele vira um balanço. Ir e voltar no mesmo plano também: a órbita vai num sentido só e volta tão devagar que não se nota.
- A câmera pode ficar parada entre dois movimentos (ela para nos quadros-alvo); a trava é falha do personagem, não dela.
- Um eixo por vez, e sem desfazer. Na E2 o olhar (o arco), a órbita e o giro da rua andavam juntos, cada um com o seu tempo: o olhar parava no meio da descida bem quando a órbita andava mais depressa, e depois voltava. Cada curva passava sozinha na checagem de fluidez; juntas, o Braga viu "uma curva muito estranha" (2026-12-14). Conferir a soma dos eixos numa tira de quadros seguidos, e não cada curva em separado. Ao herdar as curvas da base num efeito, olhar o que vem junto (a órbita veio sem ninguém pedir).
- Um movimento de câmera vale enquanto vale o motivo dele. O mergulho (vê-lo de cima ao se afastar) era de uma câmera parada no ar; quando a queda passou a andar no relógio, com a cidade passando e a câmera caindo com ele, o motivo acabou e o movimento ficou. Ao mudar a base, reler cada curva da câmera perguntando por que ela existe.
- Mudar a câmera muda o que ela pega do personagem. A entrada dele (em pé, tombando) foi feita para o plano aberto, em que ele entra pequeno. A câmera que acompanha o pega mais cedo, maior, de baixo e na câmera lenta, e a pose de pé virou o assunto do plano. Ao trocar a câmera de um trecho, rever a pose e o tempo do personagem nesse trecho, e não só o fundo.
- A lente fechada aumenta tudo o que está preso a ele, inclusive as máscaras. O que foi aprovado como imagem parada tem de ser posto na medida da tela, e não na do grupo dele.
- O fim (o avanço até o portal) foi feito para a lente aberta: com ela fechada o portal abre fora da tela. A lente reabre no escuro.
- A cidade só existe à frente da câmera e é estreita: as fachadas ficam a 1,2 do meio da rua, a órbita aguenta de -35° a +50° (órbita mais metade da lente na horizontal até uns 92°), e para trás ou 20 para baixo ela acaba. Da deriva em diante a rua torce e estreita ao longe: o que cabe em 0,27 pode ser parede em 0,74. Limite de câmera se testa em vários pontos da rolagem.
- No dolly zoom, ele e as figuras são multiplicados por tan(lente/2) sobre tan(lente aberta/2), no tamanho e na altura: ficam iguais na tela e só o fundo muda.
- Efeito de câmera que só mexe no fundo não se vê quando o fundo é escuro: os quatro da rodada 2 da E2 mudavam de 6% a 14% da imagem de 0,40 em diante, e o Braga não sentiu nada. Antes de mostrar um efeito, medir quanto da imagem ele muda, e preferir o que muda o personagem (a câmera de outro ângulo, com o corpo girando ao contrário).
- A queda não parece queda só com câmera: a cidade anda 1 unidade por tela de rolagem (um andar tem 1,34), a chuva caía por ele como se ele estivesse parado no ar, e sem rolar tudo parava. Quem cai mais rápido que a chuva vê a chuva subir.
- A câmera pode olhá-lo de baixo até 60° e de cima até 45° sem a cidade acabar.
