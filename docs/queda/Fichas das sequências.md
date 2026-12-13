---
tags:
  - queda
  - direcao
origem: rascunho do Manus, revisado em 2026-12-02 e reescrito em 2026-12-05
---

# Fichas das sequências

> [!warning] Arquivado em 2026-12-13
> Vale o [[Plano da sessão 4]]. Estas fichas são da direção de 2026-12-05 (o escolhido em atlas, os clones só nos clarões) e ficam como história, não como ordem.

> [!info] Origem
> Rascunho do Manus, revisado contra as [[Decisões]] e o [[Plano da queda]], e reescrito em 2026-12-05 com a nova direção: a história só nos clarões. As fichas dos clones em movimento (nado, segura, escala e os dois arremessados), do escolhido preso e dos dois cortes saíram com a torre; estão no histórico do Git (tag `queda-f2c`).

Sobrou um movimento de corpo, o do escolhido: renderizado no Blender a 15 qps e tocado no site como atlas, com fundo transparente (canal A). O vento no sobretudo já vem no render. Os clones aparecem só em três imagens paradas, uma por clarão.

> [!note] Vaivém
> O "flutuando" toca para frente e depois de trás para frente. Duas consequências: o primeiro e o último quadro precisam de velocidade quase zero, senão a volta parece um quique; e todo atraso de movimento secundário vira adiantamento na volta. O atraso fica em no máximo 1 quadro.

## escolhido · flutuando (60 quadros, vaivém)

- **Intenção:** ele cai de costas, sereno, e só o vento o move.
- **Chaves:** 0 `desfalecido-a` (membros no alto) · 20 e 40 intermediárias (descendo) · 59 `desfalecido-b` (membros baixos). A volta é a mesma sequência de trás para frente.
- **Espaçamento:** sai devagar do quadro 0, ganha velocidade no meio e chega devagar ao 59.
- **Secundário:** sobretudo e cabelo atrasam 1 quadro; braços e pernas acompanham sem atraso.
- **Silhueta:** costas para baixo, membros soltos acima da linha do corpo.
- **Fluidez:** é movimento novo e passa na mesa antes de chegar ao Braga ([[receita-da-fluidez]]). Agora ele fica sozinho na tela, então é olhado por muito mais tempo do que no plano anterior.
- **Aprovação:** lê sem rosto? · a volta não quica? · continua passivo, sem nenhum esforço?

## clarão · 0,30, longe (imagem parada)

- **Intenção:** eles aparecem pela primeira vez, e ainda estão longe.
- **O que mostra:** silhuetas pretas grandes vindo de cima, perto da câmera e cortadas pela borda; ele perto do centro, pequeno.
- **Leitura principal:** o vão de branco entre eles e ele, o maior dos três quadros.
- **Inclinação:** 1°, quase reta.
- **Conferir antes de mostrar:** lê como pessoas, e não como cardume? · ele é a única cor?
- **Aprovação (F4):** é isso?

## clarão · 0,71, perto (imagem parada)

- **Intenção:** chegar perto do toque sem entregar o contato.
- **O que mostra:** uma garra aberta a um vão dele (`mao-garra-aberta` e `mao-quase`, em [[Referências]]).
- **Leitura principal:** o vão de luz entre a mão escura e a luz verde.
- **Inclinação:** 44°.
- **Conferir antes de mostrar:** o vão lê? · fica claro que não houve toque? · ele é a única cor?
- **Aprovação (F4):** é isso?

## clarão · 0,80, sobre ele (imagem parada, aprovada na F2c)

- **Intenção:** o alcance parece inevitável.
- **O que mostra:** três garras, a principal na diagonal da queda e fechando nele; atrás, os corpos numa massa preta de contorno duro. As silhuetas cobrem 42% do quadro.
- **Leitura principal:** ele sobre o preto da palma, o único ponto de cor.
- **Inclinação:** 56° na imagem, que é a de 0,82; no site, 54° em 0,80.
- **Arquivo:** `testes/queda/clarao-080.png`. O como está no cabeçalho de `tools/queda_clarao.py` e de `tools/queda_clarao_montar.py`.

## Os três em ordem

A distância entre a mão mais próxima e ele conta a história: grande em 0,30, um vão em 0,71, nenhuma em 0,80. Nenhuma silhueta se repete entre os três quadros. Na F4, os três são vistos lado a lado e no recorte da tela em pé.
