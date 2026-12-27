---
tags:
  - site
  - creditos
criado: 2026-12-21
---

# Créditos

A lista completa do que o site usa de terceiros. Em 2026-12-21 o Braga mandou tirar do site a seção de créditos com o texto: "todos os créditos serão postos exclusivamente quando pedido, pois há uma organização específica que pretendo por todos eles". Esta nota guarda o que estava na página, para ele organizar.

**Em 2026-12-27 a lista chegou a entrar no `README.md` e saiu no mesmo dia:** o Braga vai editar os créditos e pô-los lá à mão. Não repor no README.

**Nada daqui volta ao site sem o pedido dele. Mas tudo o que for CC BY, e o crédito ao Dominik Fojcik, tem de estar no site antes de ele ser publicado:** é a condição da permissão do Dominik (o crédito no fim do site) e das licenças dos modelos.

## O que estava na página

| Quem ou o quê | Uso no site | Licença | Links |
| --- | --- | --- | --- |
| Dominik Fojcik | O site é baseado no portfólio dele: o código, a direção e os números das cenas foram estudados e copiados com a permissão do autor | Com a permissão do autor | [site](https://www.fojcikdominik.com/) |
| Astro | O site | MIT | |
| three.js | A cena 3D | MIT | |
| Basis Universal (transcodificador) | Texturas KTX2, vem com o three.js | Apache-2.0 | |
| meshoptimizer (decodificador) | Geometria comprimida, vem com o three.js | MIT | |
| Lenis | O scroll suave | MIT | |
| Doto (fonte), de The Doto Project Authors | Os textos. Alterada: as maiúsculas acentuadas redesenhadas com o corpo inteiro, num arquivo à parte, com a mesma licença (`src/fontes/doto-acentos-LICENSE.txt`) | SIL Open Font License 1.1 | [projeto](https://github.com/oliverlalan/Doto) |
| Silkscreen (fonte) | Os títulos | SIL Open Font License 1.1 | |
| "6 Axis Industrial Robot Arm", de Jayson Stauffer (modelo 3D) | Os braços robóticos do corredor. Alterado: sem texturas (cores lisas), separado em peças com juntas, reduzido, e com a ferramenta, os conectores e os cabos modelados por nós | CC BY 4.0 | [modelo](https://sketchfab.com/3d-models/3ecc74c22c584b2b8295f17dedcdb89f) · [licença](https://creativecommons.org/licenses/by/4.0/) |
| "LOW POLY - ASIAN TOWER BLOCK", de Colin.Greenall (modelo 3D) | Os prédios da cidade da queda. Alterado: sem os letreiros, deitado e repetido em grade, com as cores da cena | CC BY 4.0 | [modelo](https://sketchfab.com/3d-models/low-poly-asian-tower-block-694adf5094fa41f99a245ed822293f47) · [licença](https://creativecommons.org/licenses/by/4.0/) |
| "Low Poly Male Character", de alicewithalex (modelo 3D) | Os clones da queda. Alterado: esqueleto refeito em metros, as partes do corpo juntas numa malha de um material só, e animado | CC BY 4.0 | [modelo](https://sketchfab.com/3d-models/low-poly-male-character-free-download-634469944b1f4778940da77b72deb439) · [licença](https://creativecommons.org/licenses/by/4.0/) |
| "Fists (2025) \| First Person Animations", de 1Matzh (modelo 3D) | As mãos fechadas do gigante das pílulas. Alterado: ajustada à mão do gigante, na pose fechada e com o pulso girado, e animada | CC BY 4.0 | [modelo](https://sketchfab.com/3d-models/fists-2025-first-person-animations-c7e8f959c4094be991b02213d4e66c20) · [licença](https://creativecommons.org/licenses/by/4.0/) |

## Dentro das telas dos projetos (em teste desde 2026-12-24)

As telas da Fenda do Burguer, no carrossel, mostram as fotos de comida da loja. Elas vêm do Unsplash, cuja licença não exige crédito; citar é opcional. Os endereços estão em `src/data/seedData.js` do repositório do projeto, sem o nome dos fotógrafos.

## O que acertar quando a lista voltar

- **Falta a OffBit** (títulos e nome): "free for personal use" no dafont, sem uso comercial; a licença comercial é da Power Type Foundry. Escolha do Braga, ciente ([[Decisões]], 2026-12-06).
- **Sobra a Silkscreen:** o site não a usa mais.
- **O braço do corredor:** desde 2026-12-06 o corredor usa os arquivos do original, com a permissão do Dominik. O texto do modelo de Jayson Stauffer descreve o braço antigo. Decidir se ele continua citado: a origem do braço do original é esse modelo ou não? Perguntar antes de tirar.
- **Os clones** saíram da queda em 2026-12-15. Conferir se algo deles ainda vai para o site antes de tirar a linha.
- **As mãos e a cabeça do gigante** vêm dos Human Base Meshes do Blender Studio (CC0, não exige crédito). Citar é opcional.
- **Captura de movimento do CMU:** só entra se alguma medida dela virar número no site. O texto que a base pede: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."

## Onde os créditos ficavam

- A página `/creditos` (`src/pages/creditos.astro`) e o item "[06] Créditos" do menu (`src/components/Menu.astro`): tirados em 2026-12-21.
- A linha do Dominik no pé da última seção: desligada desde 2026-12-13 (`CREDITO_NO_FIM`, em `src/data/secoes.js`).
