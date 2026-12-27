---
tags:
  - habilidade
  - camera
aliases:
  - Câmera
  - Enquadramento
  - FOV
  - Campo de visão
  - Lente
  - Dolly zoom
  - Órbita
  - Paralaxe
  - Sensação de velocidade
  - Sensação de queda
---

# Câmera em 3D

## Quando usar

Ao planejar uma câmera guiada pela rolagem ou pelo tempo, levar um enquadramento aprovado para a cena, ou dar sensação de velocidade. Também quando a câmera "faz uma curva estranha".

## O essencial

- **Todo movimento precisa de um motivo.** Quando a cena muda, releia cada curva e pergunte por que ela existe. Um mergulho feito para uma câmera parada no ar perdeu o sentido quando ela passou a cair com o personagem.
- **Um eixo por vez, sem desfazer.** Olhar, órbita e giro, cada um no seu tempo, passavam sozinhos na checagem. Somados, viraram uma curva estranha.
- **Efeito que só mexe no fundo não se vê num fundo escuro.** Prefira o que muda o personagem na tela.
- **Velocidade vem do mundo passando.** Câmera em função da rolagem não deu sensação de queda: com a rolagem parada, tudo parava.
- **Mudar a câmera muda o personagem.** Uma pose feita para o plano aberto vira o assunto quando a câmera chega perto. Reveja pose e tempo no mesmo trecho.
- **A câmera reage, não copia.** Entre a meta e a câmera há sempre amortecimento.

## Receitas

**A conta do tamanho na tela.** Com campo de visão vertical `fov` e tela de altura `H`:

```
focal = (H / 2) / tan(fov / 2)
pixels por metro na profundidade D = focal / D
```

Com 60,655° e 1080 px, a focal é 923,1 px. A mesma conta diz quando uma malha já pode ser trocada por outra mais simples ([[Do Blender para a web]]).

**Pôr uma pose 3D onde estava num desenho 2D aprovado.**
1. Meça o ponto de apoio (palma, cabeça) no desenho.
2. Tire a profundidade da escala: `D = focal / pixels por metro`.
3. Ponha o ponto no raio da câmera que passa por aquele pixel, nessa profundidade.
4. Vire a peça para esse raio e aplique o giro do desenho.

Dois quadros refeitos assim bateram com as máscaras aprovadas (sobreposição de 0,75 e 0,86, de 0 a 1).

**Sensação de queda.** Depois de três rodadas que ninguém sentiu, funcionou isto:
- O cenário passa no relógio, sem parar, numa esteira que recicla os blocos longe da vista.
- A rolagem é o acelerador: 2,2 unidades por segundo em repouso, até 12 rolando.
- A chuva, a lente (até 9° mais aberta), o lugar do personagem no quadro e um tremor leve respondem à velocidade.

Parado, dois quadros a 0,4 s passaram a mudar 37% da imagem. Os efeitos de câmera anteriores mudavam de 6% a 14%, e só rolando.

**Duração em função da rolagem.** Nenhum movimento em menos de 0,14 da seção, numa seção de 10 telas. Mais curto, virou balanço.

**Amortecimento.** Valores da linguagem de câmera do projeto:
- meta para câmera: constante de tempo de pelo menos 0,15 s;
- seguir alguém: 0,3 a 0,6 s, com o olhar chegando antes da posição;
- impacto: mola de 0,5 a 3 Hz, amortecimento de 0,7 a 0,9, amplitude de centímetros;
- mouse: poucos centímetros, só deslize, com constante de 0,2 s; nada no toque.

O seguidor com mola foi escrito, mas nenhuma cena o usa: não testado em produção.

**Órbita em torno de alguém no centro da tela.** Se a câmera só gira no lugar, gire o corpo o mesmo ângulo para o outro lado, em volta do "para cima" da câmera. Parece uma volta em torno dele.

**Dolly zoom.** Para o personagem ficar igual e só o fundo mudar, multiplique tamanho e altura dele por `tan(lente/2) / tan(lente inicial/2)`.

**Emendar duas cenas sem corte.** Se as duas têm um ponto em comum (aqui, uma brasa), desloque o centro da projeção até ele cair no mesmo pixel. Depois devolva ao meio enquanto algo se move na cena. Compare o último quadro de uma com o primeiro da outra: aqui, no máximo 3 níveis em 255.

**Lente que deforma no pós.** O pós são os efeitos aplicados sobre a imagem pronta. Um tubo de TV ampliava o meio da imagem 1,32 vez. Abra o campo da câmera na mesma medida, e converta pela lente toda posição usada em efeitos de tela.

**Formatos de tela.**
- O que cresce na tela é limitado no pico, na proporção do formato, com a curva inteira encolhendo junto. Cortar só o topo faz o objeto parar de repente.
- Em pé, abra o campo (1,22 vez aqui) e aproxime as peças do meio.
- Acima de 16:9, não deixe a altura visível encolher: a cabeça era cortada.
- Confira a tela em pé antes de mostrar, não no fim.

**Capturar um ponto da rolagem.** O caminho é amortecido: role em passos de 0,01 e espere a câmera parar.

**"Reduzir movimento".** Câmera parada, lente fixa, sem mouse e sem reação.

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| A tela vira uma parede no meio do caminho | O limite foi testado em um só ponto, e o cenário muda adiante | Testar em vários pontos da rolagem |
| Fila de corpos cai em cima do personagem | O que recua converge para o centro da tela | Pôr o da frente no fundo, perto dele, e os outros vindo para a câmera |
| Objeto some da tela sem aviso | Estava preso a um grupo que cresceu 2,6 vezes | Descontar a escala do grupo |
| Personagem "gira sozinho" | Travado na tela enquanto a câmera rola | Prendê-lo ao cenário; "não girar" se mede em relação ao mundo |
| Zoom fechado, e a peça do fim fica fora do quadro | Foi feita para a lente aberta | Reabrir a lente quando a tela estiver preta |
| Peça cortada ao chegar muito perto | Plano de corte próximo da câmera | Diminuir essa distância durante a aproximação |
| Chuva fica a prumo quando a câmera gira | Presa ao eixo errado | Girar com a câmera inteira |
| Imagem um quadro fora de tamanho ao trocar de janela | A câmera leu a lente do quadro anterior | Calcular com o valor que vai valer |

## Vocabulário para conversar

- **Movimento induzido:** o parado parece andar porque o entorno anda.
- **Vecção:** quem assiste sente que é ele que se move.
- **Paralaxe:** o perto passa depressa, o longe quase não anda.
- **Plano em arco:** a câmera dá a volta no personagem.
- **Ângulo holandês:** a câmera inclina, e o horizonte junto.

## De onde veio (notas do projeto de origem)

[[Câmera do site e geometria]], [[camera-language]], [[Mudança de perspectiva]], [[Plano da sessão 4]], [[Roteiro da entrada]] e [[Tentativas]].

Ver também: [[Rolagem, relógio e gatilhos]], [[Movimento fluido]] e [[Escala, medo e composição]].
