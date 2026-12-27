---
tags:
  - queda
  - referencias
---

# Referências

As imagens ficam fora do Git, em `material/queda/referencias/`. O `LEIAME.md` da pasta diz, imagem por imagem, o que vale como pose e o que vale só como composição. Nada daqui vai para o site.

## Situação

- **Poses prontas (9):** escolhido desfalecido, deriva, quase, puxado e fechado; clone nado (quadros 1 e 2), escala, arremessado A e B.
- **Segura:** a provisória vale só pelo braço de cima. O vídeo do clone mostra esse braço com o punho fechado no alto, e `gemini-segura.jpg` traz o corpo inteiro, ainda sem a mão no ombro (ver abaixo).
- **Só composição (5):** queda serena (a melhor), enxame chegando, torre viva, corte do quase e corte do alcance.
- **Descartadas:** o fechado antigo (mão no rosto: desespero, não serenidade) e as referências de paraquedismo.

## O que cada fonte externa dá

| Fonte | Para | O que tirar |
| --- | --- | --- |
| Vídeo das formigas-de-fogo (Georgia Tech / Science News) | Torre viva | As três regras, o sino invertido e a superfície que nunca para |
| Rubens, *A Queda dos Condenados* (c. 1620, Alte Pinakothek) | Torre e arremessados | Cascata de corpos em diagonal, cada um numa atitude |
| Rubens, *A Descida da Cruz* (1612–1614, Antuérpia) e o esboço da Courtauld | Alcance | Corpo sem vida amparado por muitas mãos, numa diagonal clara |
| Michelangelo, *A Criação de Adão* | Quase | O vão entre os dedos |
| Os dois filmes de multidão (análise de 2/12) | Enxame e alcance | Massa que se lê como líquido; todos mergulhando no mesmo ponto até o alvo sumir |

## Vídeos do Braga (2026-12-02)

Dois vídeos de celular, em pé e de frente, a 30 qps, começando e terminando em T. Os originais ficam em `material/queda/referencias/videos/`, fora do Git. As folhas de contato estão em `material/queda/referencias/`: `video-clone.webp` e `video-escolhido.webp`, um quadro por segundo, e `video-clone-alcance.webp`, uma braçada a 10 qps.

| Vídeo | Serve para | Medido | Não serve para |
| --- | --- | --- | --- |
| `clone.mp4`, 61 s | As poses `estica`, `agarra` e `puxa` do nado e da escala; a mão do alcance; o braço de cima do `segura` (punho fechado no alto, de 25,5 s a 26,6 s). | 18 braçadas, os braços alternando. Esticar leva 0,6 s (mediana), com a mão aberta em garra. Na braçada de 25 s, vista quadro a quadro, os dedos fecham no fim da subida, em cerca de 0,1 s. Puxar leva 1,4 s. Começa uma braçada a cada 2,6 s. | A profundidade do alcance: o braço vem na direção da câmera, então não se vê o quanto ele estica. |
| `escolhido_encenacao.mp4`, 37 s | A qualidade da deriva: cabeça caída para trás, punhos e dedos soltos, um braço de cada vez, nunca simétrico. | Não há ciclo: cada gesto leva de 2 s a 4 s. | A direção dos membros: em pé, a gravidade puxa os punhos para os pés, e na queda o vento puxa para o céu. As pernas ficaram paradas. |

Os tempos foram medidos pela área branca das mangas acima dos ombros, quadro a quadro, sem rastreador de pose.

## Mãos do Braga (2026-12-03)

Cinco fotos da mão dele, da mais solta à mais tensa, em `material/queda/referencias/` (`mao-*.jpg`). O `LEIAME.md` da pasta traz os ângulos aproximados de cada dedo, para posar no Blender. Só leem onde a mão tem tamanho na tela: nos cortes enquadrados de perto. No plano aberto, a mão tem poucos pixels.

| Foto | Estado | Onde |
| --- | --- | --- |
| `mao-solta.jpg` | Dedos juntos e de leve curvados, punho caído | A mão mole ([[Decisões]], 2026-12-03): o escolhido, o arremessado e a mão que não trabalha dos clones nos cortes |
| `mao-espalmada.jpg` | Tudo esticado e aberto | Só de passagem, antes da garra. Parada, lê como "pare", o erro da rodada 1 |
| `mao-garra-aberta.jpg` | Dedos abertos e dobrados nas pontas, palma para a frente | O `estica` do clone: palma para o escolhido |
| `mao-fechando.jpg` | O mínimo dobra primeiro e o indicador por último | Entre o `estica` e o `agarra`: os dedos não fecham juntos |
| `mao-gancho.jpg` | Dedos juntos em gancho, polegar oposto, tendões no dorso | O `agarra`, no instante antes de fechar no pulso ou no tornozelo |

Depois do gancho vem o punho fechado do `segura`, que está no vídeo do clone (de 25,5 s a 26,6 s).

### O contato (2026-12-03)

Duas fotos do Braga, recortadas nas mãos, e cinco imagens geradas a partir dos prompts do assistente. Nas imagens, a mão mole cai pela gravidade; na queda, ela cai para o lado do vento, para o céu.

| Arquivo | O que mostra | Onde |
| --- | --- | --- |
| `mao-quase.png` (gerada) | A garra e a mão mole a uns 3 cm, sem contato | O corte do quase (0,72). A melhor das sete |
| `foto-pulso-chegando.jpg` e `mao-pulso-chegando.png` (gerada) | O gancho descendo sobre o pulso mole | O alcance, antes do contato |
| `foto-pulso-tocando.jpg` | As pontas dos dedos pousam no pulso antes de a mão fechar | O alcance: o contato começa pelas pontas, não pela palma |
| `mao-pulso-fechada.png` (gerada) | A mão fechada no pulso; a outra continua mole | O alcance, de 0,82 a 0,88 |
| `mao-tornozelo.png` (gerada) | A mão fechada no tornozelo | A corrente do quase e o `segura`. Vale só a ideia: a mão pega a barra da calça, mais alto que o tornozelo, e os dedos de trás estão confusos |
| `mao-mole-pendurada.png` (gerada) | Punho caído, dedos juntos e de leve curvados | A mão mole. Girar 180° para o punho cair para o céu |

### Geradas no Gemini (2026-12-03)

Feitas pelo assistente no Gemini do Braga, com o contexto de `material/queda/referencias/prompts-gemini.md`, e conferidas imagem a imagem. Valem só pela pose.

| Arquivo | O que mostra | Onde |
| --- | --- | --- |
| `gemini-segura.jpg` | Corpo inteiro inclinado, joelhos dobrados, nuca para a câmera, a mão de cima fechada no tornozelo do clone de cima | O `segura` da torre. Falta a mão espalmada no ombro: o Gemini não acertou em 3 tentativas, então ela se posa pela descrição |
| `gemini-tornozelo-gancho.jpg` | O gancho descendo sobre o tornozelo, com o punho branco da camisa | A corrente do quase e o `segura`, antes de fechar. Substitui `mao-tornozelo.png` |
| `gemini-tornozelo-fechada.jpg` | A mão segurando o tornozelo, dedos em volta, tendões aparecendo; o pé continua mole | O mesmo, já fechada |
| `gemini-escolhido-deriva.jpg` | Deitado de costas no ar, braços flutuando em alturas diferentes, mãos moles, pernas desiguais e longe de 90° | O flutuando (F3). É a primeira referência do escolhido que segue as regras de pose de 2026-12-03. O sobretudo cai um pouco, em vez de subir |

Ficaram de fora: a corrente pelos tornozelos, porque o clone de baixo saiu com um braço a mais, e a mão mole no vento, que saiu em concha nas duas tentativas.

Outras imagens de estudo, mais antigas (Doré, Géricault, Rodin e a imagem-alvo de 1/12), estão em `material/referencias/` com o próprio `LEIA-ME.md`.
