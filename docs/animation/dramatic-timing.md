# Timing dramático

Como dar tempo a um movimento para que ele tenha peso e leitura. Os números são os medidos neste projeto (aba "Coreografia dos clones", seções "Medição nas capturas do CMU" e "Conceito recalibrado"); a base de tempo é 30 quadros por segundo.

## O gesto canônico: o alcance de Adão

É o gesto do vocabulário (`tools/gestos_alcance.py`) e serve de molde para qualquer ação com intenção.

| fase | quadros | o que acontece |
|---|---|---|
| pose inicial | 0 | a pose do mergulho, lida de relance |
| antecipação | 0 → 10 (0,33 s) | o braço recolhe, o tronco arqueia para trás, a cabeça sobe e olha; o corpo recua 10 cm |
| disparo | 10 → 28 (0,6 s) | sino assimétrico: pico de velocidade a 40% (quadro 17), desaceleração longa; o fim do sino já é a sobra (passa do ponto e para lá) |
| contato previsto | 28 | os dedos chegam ao fechamento mais rápido aqui |
| assenta | 28 → 35 | pequeno recuo elástico |
| segura | 35 → 52 (0,57 s) | tremor de esforço de ±0,9°, dedos crispados |
| recua | 52 → 64 (0,4 s) | o braço volta, o corpo de 0,52 a 0,30 m |
| solta | 64 → 78 | acomodação final |

Cascata (atraso por osso, em quadros): peito −5, coluna −6, cabeça e pescoço −4, clavícula −2, úmero 0, antebraço +4, punho +8. Dedos em canal próprio: abrem até o quadro 23 (70% do trajeto), começam a fechar no 25, fecham mais rápido no 28, crispam até 31.

Investida do tronco: 0,55 m de 10 a 35 em sino (0,83 s). Nunca em 6 quadros: o peito de um humano não anda a 6 m/s.

Velocidades resultantes: mão 2,6 m/s, dedos 3,3 m/s, peito 1,2 m/s. Antes da calibração o mesmo gesto tinha 8,6 m/s em 7 quadros: velocidade de soco, e lia como soco.

## Variantes e finais (variedade sem inventar poses novas)

- **desesperado**: tempo × 0,8, dois braços, investida × 1,2.
- **cansado**: tempo × 1,4, força × 0,85, o braço cede na pausa, dedos a 60%.
- **final "segura"**: treme, recua em 12 quadros, solta.
- **final "falha"**: fecha sobre o nada no contato, recolhe 15 cm em 9 quadros, pausa 8, tenta de novo menor (sino de 14 quadros a 80%), recua e solta.
- Espelhamento (lado L) e deslocamentos de início de 3 a 15 quadros entre vizinhos.

## As regras de tempo

1. **Antecipação proporcional à ação**: 1/3 a 1/2 da duração do disparo. Sem antecipação, o gesto nasce do nada.
2. **Pico cedo, freio longo**: a velocidade atinge o máximo a 40% e desce devagar. É isso que dá peso. Um pico a 50% com ida e volta simétricas lê como pêndulo; um pico no começo (ease-out puro) lê como tranco.
3. **Nunca reacelerar no fim**: a sobra é o fim da mesma curva, não um trecho novo começando em velocidade máxima. Na mesa isso aparece como um pico isolado na aceleração.
4. **Pausa de impacto**: 2 a 3 quadros (70 a 100 ms) em que a pose principal fica legível. No quase-toque de Adão a pausa é a mão tensa a 22 cm da mão mole.
5. **Recuperação mais lenta que a ida**: 1,5 a 2 vezes a duração do disparo.
6. **Partes de fora atrasam**: 3 a 5 quadros por elo. Dedos e tecidos ainda mais.
7. **Ninguém junto**: dois gestos iguais no mesmo instante se anulam. Deslocar o início, espelhar, trocar a variante.
8. **O corpo inteiro participa, pouco**: tronco 0,1 a 0,5 m em 0,6 a 1,0 s; cabeça olha antes (3 a 5 quadros).

## Traduzir um pedido vago em parâmetros

Pedido: "faça um ataque orgânico". Resposta esperada (antes de qualquer código):

- antecipação de 0,4 s: o corpo comprime, a cabeça já olha o alvo;
- disparo de 0,5 s em sino com pico a 40%, pico da mão perto de 3 m/s;
- pausa de impacto de 0,08 s com a pose legível;
- sobra de 3 a 5 cm;
- cabeça com atraso de 0,12 s em relação ao peito; braço de apoio reagindo com 0,2 s;
- recuperação amortecida de 0,9 s (tau 0,3 s);
- micro movimento de estabilização por 0,5 s (ruído lento, ±1°);
- câmera: nada no disparo; reação ao impacto por mola (0,5 Hz de frequência, 2 cm, amortecimento 0,8), sem jitter.

Todo pedido deve sair com: duração de cada fase, amplitude, direção, velocidade de pico, atrasos, frequência de qualquer oscilação, intensidade, easing, tempo de recuperação e comportamento da câmera. E o que o Braga pode ajustar depois (cada um desses números).

## Tempos de referência do site

- Scroll: Lenis com lerp 0,08 (a rolagem mostrada persegue a real); encaixe 500 ms depois do último giro da roda.
- Câmera do corredor pelo mouse: amortecida (tau em `CAMERA.suavizar`); abertura dos painéis: 8 por segundo (tau 0,125 s).
- Fita VHS: 30 quadros por segundo próprios, laço de 12 s (ruído determinístico por quadro de fita, não por quadro de tela).
- Relâmpagos: dois clarões em menos de 0,6 s, no máximo um por ciclo de 7 s.
- Queda (ensaio): 440 quadros gravados mapeados no progresso (0,12 → 0; 0,40 → 130; 0,65 → 250; 0,77 → 345; 0,80 → 375; 0,90 → 440).
