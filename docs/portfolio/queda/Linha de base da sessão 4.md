---
tags:
  - queda
  - medicao
aliases:
  - Linha de base nova
  - O antes da sessão 4
criado: 2026-12-13
---

# Linha de base da sessão 4

> [!info] Estado
> E0 do [[Plano da sessão 4]], 2026-12-13. Qps: 8 de 8, mediana de 3 rodadas. Capturas: 11 pontos, em dois modos. Vídeo do "antes": gravado. É a régua das etapas E1 a E4. A [[Linha de base]] de 2026-12-02 fica como história.

A queda como ela roda no estado da tag `queda-antes-do-zero`: o código do site é o mesmo da tag (depois dela, só saíram de `public/queda` dois arquivos que o site não usa).

## Qps

Lidos em 2026-12-13 pelo medidor (`tools/medicao/qps-queda.mjs`, 30 s por ponto, Chrome à parte em 1920 × 1080). Cada célula é a mediana de 3 rodadas; entre parênteses, a menor e a maior das três.

| Progresso | WebGPU | `?webgl` |
| --- | --- | --- |
| 0,20 | 189 (189 a 189) | 155 (154 a 156) |
| 0,50 | 165 (165 a 165) | 137 (136 a 137) |
| 0,80 | 162 (162 a 162) | 134 (134 a 135) |
| 0,95 | 165 (165 a 165) | 137 (136 a 137) |

**Piso proposto, 10% abaixo (D7 do plano, espera o sim do Braga):** 170 · 149 · 146 · 149 em WebGPU e 140 · 123 · 121 · 123 em `?webgl`.

Máquina: RTX 3050, i5-10400, monitor de 1920 × 1080 a 240 Hz. Nas três rodadas a janela do medidor estava na frente no começo, a máquina estava sem teclado nem mouse havia de 9 a 25 minutos, e a placa de vídeo marcava 0,1% em repouso. Havia uma janela do Chrome do Braga aberta atrás, sem peso na placa.

Para comparar, com cuidado (medidas de outros dias, não refeitas hoje):

- **Contra a leitura de 2026-12-08** (186 · 161 · 159 · 162 e 151 · 134 · 131 · 133): hoje saiu cerca de 2% acima.
- **Contra a [[Linha de base]] de 2026-12-02** (211 · 181 · 178 · 182 e 169 · 148 · 145 · 148): de 9% a 10% abaixo em WebGPU e de 7% a 8% em `?webgl`. É o custo somado do escolhido em 3D, da luz dele e dos raios, mais o que a máquina mudou de um dia para o outro; a versão antiga não foi medida hoje.

**No fim da E4 (2026-12-15),** pelo mesmo medidor e com a máquina parada, mediana de três rodadas: 203 · 161 · 169 · 204 em WebGPU e 163 · 131 · 136 · 168 em `?webgl`. O pior ponto é 0,50, 2% e 4% abaixo desta linha de base ([[Plano da sessão 4]], andamento da E4).

## Capturas

Feitas em 2026-12-13, em WebGPU, em 1920 × 1080, pelo painel de navegador do app: o site anda até cada ponto em passos de 0,01, espera 8 s a câmera assentar e captura com `instante: 100`. Dois modos por ponto:

- **vivo:** como o visitante vê. É o que está nesta nota.
- **parado:** com reduzir movimento (`parado: true`), o modo da linha de base antiga. Nele o escolhido fica no primeiro quadro da gravação: a pose não é a que o visitante vê.

Os originais em PNG e as duas folhas de conferência estão fora do Git, em `material/queda/linha-de-base-sessao-4/`. Aqui ficam as cópias do modo vivo, reduzidas a 960 × 540.

| Progresso | Captura |
| --- | --- |
| 0,05 | ![[portfolio/queda/linha-de-base/sessao-4/queda-0050.webp]] |
| 0,25 | ![[portfolio/queda/linha-de-base/sessao-4/queda-0250.webp]] |
| 0,30 | ![[portfolio/queda/linha-de-base/sessao-4/queda-0300.webp]] |
| 0,45 | ![[portfolio/queda/linha-de-base/sessao-4/queda-0450.webp]] |
| 0,50 | ![[portfolio/queda/linha-de-base/sessao-4/queda-0500.webp]] |
| 0,65 | ![[portfolio/queda/linha-de-base/sessao-4/queda-0650.webp]] |
| 0,72 | ![[portfolio/queda/linha-de-base/sessao-4/queda-0720.webp]] |
| 0,82 | ![[portfolio/queda/linha-de-base/sessao-4/queda-0820.webp]] |
| 0,85 | ![[portfolio/queda/linha-de-base/sessao-4/queda-0850.webp]] |
| 0,88 | ![[portfolio/queda/linha-de-base/sessao-4/queda-0880.webp]] |
| 0,95 | ![[portfolio/queda/linha-de-base/sessao-4/queda-0950.webp]] |

### O que as capturas mostram

Escrito olhando, antes de qualquer conta:

- **A cidade se lê inteira, de borda a borda, do começo ao fim.** Até 0,30 há uma faixa muito clara no meio do quadro, o fundo da rua ainda de dia; depois, o verde médio cobre tudo por igual.
- **Ele é pequeno:** aparece no alto perto de 0,25, deitado, e tem uns 200 px no resto da seção.
- **De 0,72 em diante ele está em pé no quadro,** até o fim.
- **Um ponto branco disputa com ele:** um estouro branco numa fachada, no alto do quadro, em 0,45, 0,50, 0,72 e 0,88. A causa não foi procurada; fica para a E1.
- **A faixa do filtro de TV** cruza o quadro em todas as capturas.
- **Nenhum clone** em ponto nenhum, como esperado: só o clarão de 0,80 existe, e ele dura uma fração de segundo, fora destas capturas.

## Vídeo do antes

`material/queda/linha-de-base-sessao-4/antes-0-a-1.mp4`: a queda de 0 a 1 em 60 s, a passo constante, em WebGPU, tela cheia de 1920 × 1080, sem áudio (64 s, 189 MB, fora do Git). Ao lado, `tira-antes.png`, com 12 quadros dele. Gravado por `tools/medicao/gravar-queda.mjs`, que serve para o antes e o depois de cada etapa.

Na tira se vê o que as capturas não mostram: os dois blocos de texto ficam na tela do primeiro ao último quadro, e o cabeçalho do site por cima.

## Peso

`public/queda` tem 12,1 MB. O site baixa 419 KB deles (`escolhido.glb`, `claroes.webp`, `escolhido.webp` e `quadros.json`); os outros 11,7 MB são o `enxame.glb`, que só o `?ensaio` baixa (D6 do plano).

## Limites desta linha de base

- **O `?debug` não é o site do visitante.** No `npm run dev`, com `?debug`, as três pranchas da Q1 aparecem por cima do site perto de 0,45, 0,65 e 0,85 (`src/scripts/revisao-q1.js`, ligado por padrão). As capturas não as pegam, porque saem do render; o vídeo as esconde. Quem rola o site com `?debug` vê as pranchas, não o site, nesses três pontos.
- **O fundo não se repete.** Os blocos da cidade derivam por um relógio próprio; comparar capturas pelo que mostram, nunca pixel a pixel ([[Linha de base]]).
- **O passo constante do vídeo não é a mão de ninguém.** Serve para comparar duas versões no mesmo passo. Peso, ritmo e câmera lenta continuam sendo do olho do Braga, rolando.
- **Gravar tira qps.** O vídeo é para olhar, não para medir.
- **O painel do app só serve com a janela à vista.** Com o painel de navegador escondido, a página roda devagar; para capturar, o painel fica à mostra. Para qps, só o medidor.
