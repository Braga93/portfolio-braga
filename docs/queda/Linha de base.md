---
tags:
  - queda
  - medicao
aliases:
  - Linha de base da queda
criado: 2026-12-02
---

# Linha de base

> [!info] Estado
> F0, 2026-12-02. Capturas: 9 de 9. Qps: 0 de 8, falta o Braga ler no painel `?debug`.

A queda de hoje, ainda com cápsulas, antes dos quadros. É a régua das etapas F2 a F5 do [[Plano da queda]]: os qps não podem cair mais de 5% daqui, e as capturas são o fundo do animatic da F1.

## Qps

Painel `?debug`, 10 s parado em cada ponto, com uma aba só do site na frente.

| Progresso | WebGPU | `?webgl` |
| --- | --- | --- |
| 0,20 |  |  |
| 0,50 |  |  |
| 0,80 |  |  |
| 0,95 |  |  |

Condições da leitura (preencher, para repetir igual nas próximas etapas): navegador, tamanho da janela e taxa do monitor.

## Capturas

Feitas em 2026-12-02, em WebGPU, com o comando de "Orçamentos e testes" do plano: 1920 × 1080, `parado: true`, `instante: 100`. Os originais em PNG estão fora do Git, em `material/queda/linha-de-base/`; aqui ficam cópias reduzidas a 960 × 540.

| Progresso | Batida do roteiro | Captura |
| --- | --- | --- |
| 0,05 | Só a cidade | ![[queda/linha-de-base/queda-005.webp]] |
| 0,25 | O escolhido entra; o enxame chega | ![[queda/linha-de-base/queda-025.webp]] |
| 0,30 | Primeiro relâmpago | ![[queda/linha-de-base/queda-030.webp]] |
| 0,50 | Entre a chegada e a pirâmide | ![[queda/linha-de-base/queda-050.webp]] |
| 0,65 | Primeiro quase | ![[queda/linha-de-base/queda-065.webp]] |
| 0,72 | Corte do quase | ![[queda/linha-de-base/queda-072.webp]] |
| 0,82 | O alcance | ![[queda/linha-de-base/queda-082.webp]] |
| 0,88 | O alcance, fim | ![[queda/linha-de-base/queda-088.webp]] |
| 0,95 | O portal | ![[queda/linha-de-base/queda-095.webp]] |

## Limites destas capturas

- **Sem relâmpago.** `parado: true` desenha com "reduzir movimento": sem relâmpago e sem balanço das figuras. A captura de 0,30 não mostra o clarão.
- **O fundo não se repete.** Repetir a mesma captura não dá a mesma imagem. Os blocos da cidade derivam por um relógio próprio, que soma o tempo em que a cena ficou aberta e não segue `instante`. As figuras ficam no mesmo lugar; as paredes e o ruído da lente mudam. Medido em 0,30: 74% dos pixels diferem em mais de 8 níveis. Comparar capturas pelo que mostram, nunca pixel a pixel.
- **O portal aparece antes de 0,90.** Em 0,82 e 0,88 ele já está aberto no meio do quadro, atrás do escolhido.
