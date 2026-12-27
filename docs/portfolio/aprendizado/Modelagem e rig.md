---
tags:
  - aprendizado
  - modelagem
  - rig
aliases:
  - Rig
  - Modelagem
criado: 2026-12-13
---

# Modelagem e rig

O que vale para modelos e esqueletos neste projeto. Nomes reais de ossos, objetos e arquivos estão em [[rigging-conventions]]; aqui ficam as regras que a produção ensinou.

## Complexidade só onde a tela mostra

- Os bonecos de 29/11, com 97 e 63 ossos, cadeias de pano, IK e LOD, eram complexidade demais para uma figura de 80 px na tela ([[Tentativas]]).
- O rig fica simples, e o detalhe entra só onde a tela pede: dedos quando a mão aparece de perto, seis abas no sobretudo dele porque a roupa lê, um osso na lapela e um em cada punho.
- Mais ossos, mais clones ou outro modelo não consertam leitura. Foi o loop de antes de 1/12.

## Aparência e malha

- A aparência dos clones não muda: cores, silhueta e materiais. Densidade de malha, ossos e pesos não são aparência e podem mudar, com prévia e aprovação.
- Para a dobra melhorar sem mudar a silhueta, entram anéis coplanares nas juntas (cortes nas faces que atravessam a junta): o sombreado chapado e o contorno ficam iguais, só a dobra melhora (`tools/clone_juntas.py`, `tools/clone_dedos.py`).
- A malha do clone é de triângulos soltos, com vértices duplicados por face; o código que mexe nela trata disso.
- Pesos por posição ao longo de cada dedo bastaram para três falanges.
- O original do escolhido (`D:/eduar/Downloads/agent/Untitled.blend`) nunca se modifica; tudo parte de cópias.

## Eixos

- Cada osso tem os próprios eixos, e eles nem sempre apontam para onde o gesto pensa. Eixos tirados do corpo funcionaram no braço e falharam na mão esticada ([[Mãos]]).
- Antes de animar um osso novo, girar sozinho cada eixo e olhar o que acontece na tela.
- Ao gravar por cima de uma pose base, compor as rotações na mesma ordem sempre; ao medir diferença de ângulo, lembrar que perto de 360° é quase zero ([[rigging-conventions]]).
- Em rig Rigify, conferir se o controle está em FK antes de posar por FK.

## Dois arquivos do mesmo clone

O reforço das mãos ficou em `clone-agente-animado.blend` (52 ossos), e as ferramentas de pose da queda carregam `clone-agente-rig.blend` (42 ossos). Os dois arquivos se separaram em 1/12 sem ninguém notar até 2026-12-12. Quando um rig ganha um reforço, as ferramentas que o carregam passam a usar o arquivo reforçado, ou o reforço vai para os dois.

## Na exportação

- O glTF guarda os pontos dos nomes; quem os tira é o `GLTFLoader` do three.js, ao carregar (`Palm.R_024` vira `PalmR_024`). O exportador divide a malha única por material. O código do site usa o nome que o `GLTFLoader` entrega, nunca o do Blender.
- O exportador pode deixar fora da cena um osso do rig; `tools/gerar_escolhido.mjs` põe de volta.
- Malha com esqueleto precisa de `frustumCulled = false`: a caixa dela é a da pose de descanso, não a da animação.
- Um material só para todas as malhas de um personagem aceso por dentro: menos troca de estado e a mesma luz em tudo.
- O GLB passa por gltf-transform (weld, dedup, resample, prune, meshopt). O escolhido inteiro, com 24 s de física, ficou em 391 KB.

## No Blender

- Render sempre com caminho absoluto de saída: o relativo cai em `C:\`.
- Cópias de rig dividem a malha; limpar os dados de animação das cópias.
- Ações em camadas, NLA e o jeito do Blender 5 de gravar chaves estão em [[rigging-conventions]].
