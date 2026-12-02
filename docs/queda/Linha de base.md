---
tags:
  - queda
  - medicao
aliases:
  - Linha de base da queda
criado: 2026-12-02
---

# Linha de base

> [!warning] Será refeita na F0b
> A câmera e a altura da seção mudam na F0b do [[Plano da queda]]. Estes números e capturas valem até lá; as capturas de 0,65 em diante ainda mostram a câmera girando e o portal aberto.

> [!info] Estado
> F0, 2026-12-02. Capturas: 9 de 9. Qps: 8 de 8. O portão da F0 passou.

A queda de hoje, ainda com cápsulas, antes dos quadros. É a régua das etapas F2 a F5 do [[Plano da queda]]: os qps não podem cair mais de 5% daqui, e as capturas são o fundo do animatic da F1.

## Qps

Lidos em 2026-12-02 pelo medidor `tools/medicao/qps-queda.mjs`: ele abre um Chrome à parte em 1920 × 1080, para em cada ponto e tira a média das leituras do painel `?debug`. Cada célula é a mediana de 4 leituras; entre parênteses, a menor e a maior.

| Progresso | WebGPU | `?webgl` |
| --- | --- | --- |
| 0,20 | 204 (201 a 209) | 166 (165 a 171) |
| 0,50 | 190 (188 a 191) | 155 (154 a 160) |
| 0,80 | 188 (187 a 190) | 153 (152 a 158) |
| 0,95 | 199 (198 a 203) | 163 (162 a 167) |

Piso das etapas F2 a F5, 5% abaixo: 194 · 180 · 179 · 189 em WebGPU e 158 · 147 · 145 · 155 em `?webgl`.

Máquina: RTX 3050, i5-10400, monitor de 1920 × 1080 a 240 Hz, Chrome 158. Em WebGPU a placa ficou perto de 97% de uso; em `?webgl`, perto de 82%.

Para a leitura valer:

- **Sempre pelo medidor.** Ler o painel a olho, em outra janela ou outro tamanho, não se compara com esta tabela.
- **Janela do site na frente e máquina parada.** Com a janela atrás de outra, a leitura travou perto de 92 qps. Com a máquina em uso durante a leitura, saiu de 7% a 15% mais baixa.
- **O painel de navegador do app não serve.** Nele a leitura pulou entre 95 e 180 qps no mesmo ponto, sem causa identificada.
- **Leituras repetidas diferem em até 4%**, perto dos 5% do limite.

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
