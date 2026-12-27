---
tags:
  - queda
  - medicao
aliases:
  - Linha de base da queda
criado: 2026-12-02
---

# Linha de base

> [!warning] Anterior
> Desde 2026-12-13 a régua da queda é a [[Linha de base da sessão 4]]. Esta nota é a linha de base de 2026-12-02 (a queda ainda com cápsulas) e fica como história e como método.

> [!info] Estado
> F0b, 2026-12-02. Capturas: 9 de 9 e qps: 8 de 8, com a câmera nova. Esta tabela é a régua das etapas F2 a F5: o Braga aceitou em 2026-12-02, mesmo com os qps abaixo do piso da F0 em 0,80 e 0,95 ([[Decisões]]).

A queda de hoje, ainda com cápsulas, antes dos quadros. É a régua das etapas F2 a F5 do [[Plano da queda]]: os qps não podem cair mais de 5% daqui, e as capturas são o fundo do animatic da F1.

## Qps

Lidos em 2026-12-02, na F0b, pelo medidor `tools/medicao/qps-queda.mjs`: ele abre um Chrome à parte em 1920 × 1080, para 30 s em cada ponto e tira a média das leituras do painel `?debug`. Cada célula é a mediana de 3 rodadas; entre parênteses, a menor e a maior.

| Progresso | WebGPU | `?webgl` |
| --- | --- | --- |
| 0,20 | 211 (211 a 212) | 169 (168 a 169) |
| 0,50 | 181 (180 a 181) | 148 (148 a 148) |
| 0,80 | 178 (178 a 178) | 145 (144 a 145) |
| 0,95 | 182 (181 a 182) | 148 (147 a 148) |

Piso das etapas F2 a F5, 5% abaixo: 200 · 172 · 169 · 173 em WebGPU e 161 · 141 · 138 · 141 em `?webgl`.

Máquina: RTX 3050, i5-10400, monitor de 1920 × 1080 a 240 Hz, Chrome 158.

### Contra a F0

A F0 mediu a câmera antiga, com o avanço, o giro do fim e o portal. O portão da F0b pedia os qps acima do piso dela (194 · 180 · 179 · 189 e 158 · 147 · 145 · 155). Esse item não passou em 0,80 e 0,95, e o Braga aceitou a tabela nova como régua.

| Progresso | WebGPU: F0 → F0b | `?webgl`: F0 → F0b |
| --- | --- | --- |
| 0,20 | 204 → 211 (+3%) | 166 → 169 (+2%) |
| 0,50 | 190 → 181 (−5%) | 155 → 148 (−5%) |
| 0,80 | 188 → 178 (−5%, 1 qps abaixo do piso) | 153 → 145 (−5%, no piso) |
| 0,95 | 199 → 182 (−9%, abaixo do piso) | 163 → 148 (−9%, abaixo do piso) |

Uma rodada de controle com a câmera reta (giro de 0°) deu 211 · 195 · 178 · 177 em WebGPU e 169 · 157 · 146 · 145 em `?webgl`. Então:

- **A queda em 0,80 e 0,95 vem da saída do avanço e do portal**, não do giro. A causa provável, não medida: sem avançar, a câmera vê mais cidade nesses pontos.
- **O giro de 90° custa 7% em 0,50** (6% em `?webgl`) e nada em 0,80 e 0,95.

Para a leitura valer:

- **Sempre pelo medidor.** Ler o painel a olho, em outra janela ou outro tamanho, não se compara com esta tabela.
- **Janela do site na frente e máquina parada.** Com a janela atrás de outra, a leitura travou perto de 92 qps. Com a máquina em uso durante a leitura, saiu de 7% a 15% mais baixa.
- **O painel de navegador do app não serve.** Nele a leitura pulou entre 95 e 180 qps no mesmo ponto, sem causa identificada.
- **Leituras repetidas diferem em até 4%**, perto dos 5% do limite.

## Capturas

Feitas em 2026-12-02, na F0b, em WebGPU: seção de 1100vh, câmera com giro de 90° ao fim, sem o portal. Comando de "Orçamentos e testes" do plano: 1920 × 1080, `parado: true`, `instante: 100`, com a janela do navegador também em 1920 × 1080. Os originais em PNG estão fora do Git, em `material/queda/linha-de-base/`; aqui ficam cópias reduzidas a 960 × 540. As capturas da F0 estão em `linha-de-base/antes-f0b/`, nas duas pastas.

| Progresso | Batida do roteiro | Captura |
| --- | --- | --- |
| 0,05 | Só a cidade | ![[portfolio/queda/linha-de-base/queda-005.webp]] |
| 0,25 | O escolhido entra; o enxame chega | ![[portfolio/queda/linha-de-base/queda-025.webp]] |
| 0,30 | Primeiro relâmpago | ![[portfolio/queda/linha-de-base/queda-030.webp]] |
| 0,50 | Entre a chegada e a pirâmide | ![[portfolio/queda/linha-de-base/queda-050.webp]] |
| 0,65 | Primeiro quase | ![[portfolio/queda/linha-de-base/queda-065.webp]] |
| 0,72 | Corte do quase | ![[portfolio/queda/linha-de-base/queda-072.webp]] |
| 0,82 | O alcance | ![[portfolio/queda/linha-de-base/queda-082.webp]] |
| 0,88 | O alcance, fim | ![[portfolio/queda/linha-de-base/queda-088.webp]] |
| 0,95 | Fim da seção (o portal está fora) | ![[portfolio/queda/linha-de-base/queda-095.webp]] |

## Limites destas capturas

- **Sem relâmpago.** `parado: true` desenha com "reduzir movimento": sem relâmpago e sem balanço das figuras. A captura de 0,30 não mostra o clarão.
- **O fundo não se repete.** Repetir a mesma captura não dá a mesma imagem. Os blocos da cidade derivam por um relógio próprio, que soma o tempo em que a cena ficou aberta e não segue `instante`. As figuras ficam no mesmo lugar; as paredes e o ruído da lente mudam. Medido em 0,30 na F0: 74% dos pixels diferem em mais de 8 níveis. Comparar capturas pelo que mostram, nunca pixel a pixel.
- **A janela muda a captura.** Com a janela em outro tamanho, a lente e o brilho saem deformados. As capturas da F0 saíram assim, com o brilho do escolhido achatado. Antes de capturar, a janela fica em 1920 × 1080.
- **As figuras inclinam com a câmera.** O escolhido, o enxame e a chuva giram 36° em 0,65, 56° em 0,82 e 64° em 0,95. As poses do animatic da F1 acompanham essa inclinação.
