# Checklist de animação

Use antes de começar, enquanto implementa e antes de mostrar. Responder por escrito no relatório, com PASSOU, FALHOU ou NÃO TESTADO e a evidência.

## Antes de começar

- [ ] Li arquivo de regras e o guia desta pasta que serve ao pedido (a lista está no arquivo de regras, "Como responder a um pedido de animação").
- [ ] Localizei a implementação atual (cena, arquivo, função) e o que já existe que faz parte do pedido.
- [ ] Confirmei os nomes reais dos objetos, malhas, ossos e clipes (diagnóstico com `?debug` no console do worker, ou `bpy` no Blender). Nada inventado.
- [ ] Decidi onde o movimento mora: Blender (gesto com poses) ou site (lei: amortecer, cair, reagir).
- [ ] Escrevi a estratégia em fases com duração (quadros a 30 fps e segundos), antecipação, impacto, overshoot, follow-through, recuperação, secundários e câmera.
- [ ] Traduzi o pedido vago em parâmetros (duração, amplitude, direção, velocidade, atraso, frequência, intensidade, easing, recuperação, câmera) e listei o que o Braga poderá ajustar.
- [ ] É a menor alteração necessária. Sem dependência nova. Sem reescrever o que não é da tarefa.

## Enquanto implementa (site)

- [ ] Tudo é função de `segundos` e `progresso`, ou integra com `dt` de `criarRelogio()` (limitado a 0,1 s).
- [ ] Suavizações com `amortecer`/`Mola`, nunca `x += (meta − x) * k` por quadro.
- [ ] Rotações por quaternion no mesmo hemisfério, ou Euler em eixo fixo.
- [ ] Nada de `Math.random()`; sorteios com `sorteador(semente)` ou `sortearEm(n, semente)`; ruído com `ruido1d`/`ruidoLento`/`Rajada`.
- [ ] Nenhum `new Vector3/Quaternion/Matrix4/Color` dentro de `atualizar`; nenhum material, geometria ou textura por quadro.
- [ ] `estado.reduzirMovimento` respeitado (movimento 0, sem tremor, sem relâmpago, câmera fixa).
- [ ] Multidão por `InstancedMesh`/GPU; `frustumCulled = false` só com motivo escrito.
- [ ] Partes secundárias com atraso (`cascata.js`) e amplitude decaindo.
- [ ] Nenhuma senoide única como "vida": assimetria, período variável ou ruído lento.

## Enquanto implementa (Blender)

- [ ] Gesto em `tools/gestos_alcance.py` ou derivado dele: disparo em `ease_sino` (pico a 40%), cascata por osso, dedos em canal próprio, tremor só na janela de esforço, semente fixa.
- [ ] Nenhum trecho começa em velocidade máxima depois de outro (estalo). Conferir na curva de aceleração da mesa.
- [ ] Colocação por medição (duas passadas), não por chute.
- [ ] Prévia renderizada e passada pela mesa (`tools/mesa_revisao.py` + `tools/mesa_montar.py`): tiras, rastros, curvas.
- [ ] Exportado por `tools/gerar_enxame.mjs` (ou equivalente) com crédito no `extras`.

## Validação técnica

- [ ] `npm run build` passa.
- [ ] `?debug`: fps medido com UMA aba do site na frente, antes e depois; nenhuma queda inexplicada.
- [ ] Funciona em 60 e em 120 Hz (ou com `?debug` e o banco a 1/60 s fixo): mesmo resultado.
- [ ] Console do worker sem erros nem avisos novos.
- [ ] WebGL de reserva (`?webgl`) ainda abre.
- [ ] Celular (ou janela estreita): legível e sem travar.

## As seis perguntas (julgamento, antes de mostrar)

1. **Lê-se de relance o que acontece?** Evidência: as tiras (um quadro a cada 3).
2. **Tem peso?** Antecipação, aceleração em sino, sobra, freio longo, recuperação amortecida. Evidência: curvas de velocidade e aceleração (nenhum pico isolado).
3. **Há variedade?** Nenhum gesto igual ao vizinho no mesmo instante; inícios deslocados, espelhos, variantes.
4. **A silhueta é legível?** Poucos braços ao mesmo tempo; o contorno contra o fundo lê.
5. **A relação com a referência é a pedida?** O quadro-alvo do storyboard ou da imagem de referência.
6. **Eu vi em movimento antes de mandar?** Vídeo, tiras e rastros vistos por mim, não só números.

## Critérios finais (do prompt de direção)

- A pose é legível e a silhueta permanece clara.
- Existe intenção; existe aceleração e desaceleração; o objeto parece ter peso.
- Partes secundárias reagem com atraso; há continuidade entre movimentos.
- Não há jitter nem mudanças angulares abruptas.
- Funciona em diferentes taxas de quadros.
- A câmera ajuda a ação e não enjoa.
- O low poly continua expressivo.
- A performance permanece aceitável.
- Não parece uma senoide repetida.

## No relatório

- O que mudou (arquivos, funções) e o que não mudou.
- As medidas (curvas, fps) e as seis respostas.
- Os defeitos conhecidos, com a correção proposta.
- Os parâmetros ajustáveis.
- O que não foi testado.
