# Princípios de animação deste projeto

Este documento diz o que "orgânico", "dramático" e "com peso" significam aqui, em termos que viram código ou chaves no Blender. Os outros documentos desta pasta detalham cada parte: `organic-motion.md` (camadas de movimento), `dramatic-timing.md` (tempos), `camera-language.md` (câmera), `rigging-conventions.md` (ossos e arquivos), `animation-checklist.md` (o que conferir) e `examples.md` (código bom e ruim).

## O que é "orgânico" aqui

Um movimento é orgânico quando ele vem de uma intenção e de um corpo com massa, e não de uma fórmula visível. Na prática:

1. **Tem causa.** Cada movimento começa por uma decisão (o olhar vai antes da mão), por uma força (o vento da queda empurra o braço) ou por uma reação (o tronco se arma antes de o braço disparar). Movimento sem causa lê como mecânico.
2. **Tem massa.** Acelera e freia; passa do ponto e volta (overshoot, follow-through); as partes pesadas atrasam as leves. O que para seco é máquina.
3. **Tem camadas.** O principal (a ação), o secundário (o que é arrastado), o terciário (respiração, tremor, ruído lento). Uma senoide só é uma camada só.
4. **Varia.** Nenhuma parte começa e termina junto com a vizinha; nenhum clone faz o mesmo gesto no mesmo instante que o do lado; nenhum ciclo se repete igual.
5. **É contínuo.** Posição, rotação e velocidade nunca saltam. Quando a meta muda, o valor mostrado corre atrás dela amortecido.

O oposto, que evitamos: `rotation.z = sin(t * 2) * 0.2` como "balanço", `Math.random()` por quadro como "tremor", `x += 0.01` por quadro como "deriva", todos os braços disparando no mesmo quadro, câmera que copia cada micro movimento do personagem.

## As onze etapas de um movimento

Quando fizer sentido (nem todo movimento tem todas), um gesto é lido nesta ordem. Os tempos são os medidos neste projeto; ver `dramatic-timing.md`.

1. **Pose inicial clara**: o corpo diz o que vai fazer antes de fazer. Silhueta legível.
2. **Antecipação**: recolhe no sentido contrário (o braço vem para trás, o tronco arqueia, a cabeça olha). Nos alcances medidos a pelve e o tórax se armam 50 a 375 ms antes da mão.
3. **Ação principal**: o disparo. Um alcance real leva 0,6 a 0,7 s do começo à extensão máxima.
4. **Aceleração**: a velocidade sobe num sino assimétrico, com o pico a 40% do trajeto.
5. **Impacto** (ou o quase): o instante do contato. Os dedos chegam ao fechamento mais rápido exatamente aí.
6. **Pausa ou acento dramático**: um ou dois quadros em que tudo lê. O quadro-alvo do storyboard.
7. **Overshoot**: a mão passa do ponto. Medido: pequeno quando se agarra algo (menos de 1 cm de recuo), 15 cm quando a mão volta vazia.
8. **Follow-through**: as partes de fora continuam depois que o centro parou: antebraço +110 a 175 ms, punho +240 a 310 ms, dedos depois.
9. **Recuperação**: volta amortecida, mais lenta que a ida (12 quadros para o braço, sem solavanco).
10. **Acomodação final**: o corpo assenta; micro ajustes de 1 a 3 graus.
11. **Micro movimentos secundários**: tremor de esforço (ruído lento, não `random`), respiração, o vento nos tecidos e membros soltos.

## Camadas de movimento (como se constrói)

Cada personagem ou objeto é uma soma de camadas, cada uma com a sua frequência e o seu atraso:

- **Movimento principal**: o gesto autorado (no Blender, por chaves) ou o trilho (no site, pelo scroll).
- **Movimento secundário**: o que é arrastado pelo principal, com atraso e decaimento (`cascata.js`).
- **Inércia**: o valor mostrado corre atrás da meta (`amortecer.js`, `Mola`).
- **Gravidade e vento**: pêndulos amortecidos com o equilíbrio deslocado pela força (o vento da queda em `tools/conceito_adao.py`).
- **Respiração e balanço**: periódicos, mas assimétricos e com período que varia um pouco (`ruido.js`: `respirar`, `ruidoLento`).
- **Ruído contínuo de baixa frequência**: um valor que anda devagar e não se repete (ruído 1D determinístico), nunca `Math.random()` por quadro.
- **Resposta ao ambiente**: o mouse, o relâmpago, o impacto de um vizinho, sempre amortecidos.
- **Recuperação amortecida**: toda saída de um estado volta por uma mola ou um amortecimento, nunca por um corte.

## Dois lugares para animar

- **Blender** (`tools/`): o que é gesto de personagem. Chaves com cascata e canais próprios (dedos), medido na mesa de revisão (tiras, rastros, curvas de velocidade e aceleração) antes de ser mostrado. Exportado como clipe.
- **Site** (`src/render/`): o que é função do scroll e do tempo real: trilho de câmera, amortecimentos, partículas, variação por instância, reação ao mouse. Usa `src/render/animacao/`.

A regra para decidir: se o movimento tem poses que um animador desenharia, é Blender; se é uma lei (amortecer, cair, balançar, reagir), é site.

## O que o tempo real exige

- Independência da taxa de quadros: tudo é função de `segundos` e `progresso`, ou integra com `dt` limitado.
- Determinismo: a mesma rolagem dá a mesma imagem (o banco de comparação depende disso). Sorteios saem de `sorteador(semente)` ou de `hash`, nunca de `Math.random()`.
- `reduzirMovimento`: a cena fica legível e parada.
- Nada alocado no laço; nenhum material ou textura criado por quadro.

## Como julgar (as seis perguntas)

Antes de mostrar qualquer coisa, responder por escrito, com evidência (tiras, rastros, curvas ou captura): 1) lê-se de relance o que acontece? 2) tem peso (antecipação, sobra, acelera e freia)? 3) há variedade (nenhum gesto igual ao vizinho no mesmo instante)? 4) a silhueta é legível (poucos braços ao mesmo tempo)? 5) a relação com a referência é a pedida? 6) eu vi em movimento antes de mandar? Detalhe em `animation-checklist.md`.
