---
tags:
  - aprendizado
  - pipeline
  - blender
aliases:
  - Pipeline
  - Blender para o site
criado: 2026-12-13
---

# Do Blender ao site

O caminho de um corpo, de uma pose ou de uma imagem até a cena, e as manias das ferramentas no meio. As ferramentas avaliadas estão em [[ferramentas]].

## A divisão de trabalho

- O caro nasce no Blender e chega pronto: o corpo dele (física gravada), as poses dos clones, as máscaras dos clarões. O site decide luz, sombra e tempo pela rolagem.
- O que é procedural fica no site: vento, pêndulos secundários, variação por instância, câmera, reação ao mouse.
- Corpo em movimento vai como clipe tocado pela rolagem; atlas só para imagem parada ou pequena ([[receita-da-fluidez]]).

## Os formatos

- Corpo animado: GLB com esqueleto, comprimido (meshopt), tocado por `AnimationMixer.setTime`. O escolhido: `public/queda/escolhido.glb`, por `tools/gerar_escolhido.mjs`.
- Silhuetas de um clarão: uma máscara por canal de uma imagem (`claroes.webp`), com um JSON que diz onde ele fica na máscara, quantos pixels ela tem por metro e o giro (`quadros.json`).
- A coreografia: `coreografia.json`, gravado pela checagem de fluidez a partir de `queda-coreografia.js`, para o Blender usar as mesmas curvas do site.
- Curvas de tempo desenhadas pelo Braga: exportadas do Theatre.js e lidas no site por um avaliador próprio, conferido contra o original em 200 pontos por curva. O Theatre.js nunca vai para o site publicado.

## O Blender pelo MCP

- O MCP oficial opera o Blender aberto, uma chamada por vez, e trava a janela enquanto roda.
- Cada chamada começa sem os imports da anterior: importar `bpy` de novo em toda chamada. O que precisa durar entre chamadas vai para `bpy.app.driver_namespace`.
- O resultado precisa ser um dicionário.
- Abrir uma cena vazia antes de carregar os módulos de pose, porque eles guardam a cena ao serem lidos.
- Recarregar um script com `exec` zera as variáveis globais dele: guardar as que custam (o clone carregado, as unidades) e devolvê-las depois.
- Se o Blender fecha, o MCP para de responder. O executável fica em `D:/blender/blender.exe` (fora do PATH).
- Procurar arranjos no Blender sai mais rápido com render a um quarto do tamanho e conta só com numpy, deixando o teste inteiro para os finalistas.

## O Blender sem interface

- `D:/blender/blender.exe -b --python script.py -- argumentos` roda sem abrir janela: serve com o Braga usando o PC. A gravação inteira dele (física, chaves, dedos, medidas e GLB) leva meio minuto assim.
- Sem interface, não contar com `bpy.context.window` (num teste no 5.3, em 2026-12-24, ele existia): a cena nova vem de `read_factory_settings(use_empty=True)`.
- Um script feito para o MCP se reaproveita por `exec` num dicionário próprio: as funções dele passam a ler as constantes desse dicionário, e dá para trocar caminhos e números sem tocar no arquivo original (`tools/queda_e3_ele.py` sobre `tools/ultima_luz_q3_queda.py`).
- No Blender 5, o tipo de mídia (`image_settings.media_type`) vem antes do formato: um arquivo gravado em modo de vídeo recusa "PNG" até trocar para imagem.

## A ponte com o PC do Braga

- Sem terminal no PC, arquivo vai e volta por cópia: o assistente traz um arquivo para trabalhar e devolve com a data de modificação que leu. Se o arquivo mudou no PC nesse meio tempo, a gravação é recusada, e é assim que nada se sobrescreve sem querer.
- Capturas do site no ambiente do assistente saem em renderização por software (uns 8 s cada, sem placa de vídeo): servem para imagem, não para tempo real nem qps.
- Qps de verdade só no PC do Braga, pelo medidor (`tools/medicao/qps-queda.mjs`), com uma aba só ([[Medição e testes]]).

## Capturas e comparações

- Capturas com o relógio fixo (`instante`) saem iguais em toda rodada. Para o pico de um clarão, o painel `?debug` prende o clarão.
- Toda comparação é lado a lado, na mesma janela e nos mesmos pontos de rolagem.
- Antes de confiar numa máscara refeita, sobrepor o contorno dela na imagem aprovada e conferir que bate.

## Licenças e créditos

- Ativo de terceiro só com licença e crédito na página de créditos. Mixamo pode virar coreografia nossa no site, mas o clipe cru não se distribui.
- Plano grátis de ferramenta (Cascadeur, ElevenLabs) pode não servir para o site publicado: conferir antes.
- Instalar skill, biblioteca ou plugin exige revisão de código e de licença e um sim do Braga.
