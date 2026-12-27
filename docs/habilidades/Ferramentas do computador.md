---
tags:
  - habilidade
  - ferramentas
aliases:
  - Blender sem janela
  - Blender MCP
  - Gravação de tela
  - Captura no navegador
  - Imagem gerada por IA
  - Licenças
  - Windows
---

# Ferramentas do computador

## Quando usar

Ao automatizar o Blender, capturar ou filmar um site, gerar imagens com IA ou usar material de terceiros.
Tudo foi usado no Windows 11, com Blender 5.3, Chrome e Node; o que depende de versão pode mudar.

## O essencial

- **Prefira o que não abre janela.** Blender e Chrome sem janela trabalham enquanto alguém usa o computador. O que grava a tela ou mede quadros por segundo só roda com a máquina parada.
- **Script que refaz o arquivo.** Um modelo refeito por comando saiu idêntico, byte a byte, e isso prova que nada se perdeu no caminho.
- **Nunca grave por cima do original.** Abra e salve com outro nome.
- **Leia a licença antes de baixar para usar.** "Grátis" não quer dizer "pode publicar".

## Receitas

### Blender sem janela

```
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P script.py -- argumentos
```

- `--factory-startup` ignora as preferências da máquina. `--disable-autoexec` impede scripts embutidos no arquivo.
- `--python-exit-code 1` faz um erro do Python virar falha do comando. Os argumentos do script vêm depois do `--`.
- Sem janela, não conte com `bpy.context.window`: pode não existir (num teste no 5.3, existia).
- Procure o enquadramento a um quarto do tamanho; o render inteiro fica para os finalistas.

O começo de um script que monta a cena do zero. Depois vêm a cena, a câmera e `bpy.ops.render.render(write_still=True)`:

```python
import bpy, sys
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.render.image_settings.media_type = 'IMAGE'  # no Blender 5, antes do formato
cena.render.image_settings.file_format = 'PNG'
cena.render.filepath = 'C:/projeto/saida/teste.png'  # caminho absoluto
```

- Sem `media_type`, um arquivo em modo de vídeo recusa "PNG". Com caminho relativo, a imagem foi parar na raiz do disco.
- `read_factory_settings` apaga a cena aberta: não use quando o script recebe um `.blend`.

### Blender aberto, pelo MCP

O MCP (protocolo que liga um assistente de IA a um programa) deixa o assistente operar o Blender que está na tela.

- Vai uma chamada por vez, e a janela trava enquanto roda. Trabalho longo fica melhor sem janela.
- Cada chamada começa do zero: importe `bpy` de novo. O que precisa durar vai em `bpy.app.driver_namespace`.
- O resultado tem de ser um dicionário.

### Capturar e filmar um site sem tomar a tela

O Chrome sem janela, comandado pela porta de depuração (a entrada que as ferramentas do navegador usam), serviu para fotos e filmes:

```
chrome --headless=new --remote-debugging-port=PORTA --user-data-dir=PASTA_TEMPORARIA --enable-unsafe-webgpu about:blank
```

- Um script em Node se liga a ela por WebSocket (conexão que fica aberta), sem biblioteca. `Page.captureScreenshot` tira a foto; `Page.startScreencast` manda os quadros com a hora de cada um, e com eles se monta o filme.
- `Input.dispatchMouseEvent` e `Input.dispatchTouchEvent` fazem roda, clique, arrasto e dedo.
- `Emulation` simula tamanho de tela, celular e "reduzir movimento". É simulação: não vale como teste em aparelho.

Para um filme sem quadro perdido, faça o site desenhar com relógio fixo e salve um quadro por vez. Centenas mandados juntos a um servidor local estouraram o tempo e se perderam.

### Gravar a tela de verdade

Só quando é preciso ver o tempo real, com a placa de vídeo.

- Com `ffmpeg`: `ddagrab` captura e `h264_nvenc` comprime, os dois na placa de vídeo. Sem codificador na placa, `gdigrab` e `libx264`, no processador.
- Antes, confira se ninguém mexe no teclado ou no mouse há 60 s (`GetLastInputInfo`, da `user32.dll`).
- Durante, confira a cada 5 s se a janela certa está na frente. Se outra entrar, apague o arquivo: ele pode ter a tela de alguém.
- Comece a mover a página só depois do primeiro quadro gravado.
- Gravar tira quadros por segundo do site. O filme é para olhar, não para medir.

### No Windows

- **Chrome à parte, coberto por outra janela:** `--disable-backgrounding-occluded-windows`, `--disable-renderer-backgrounding` e `--disable-features=CalculateNativeWinOcclusion`. Para medir quadros, a janela fica na frente: com outra por cima, a leitura travou perto de 92 por segundo.
- **Apagar o perfil temporário do Chrome:** esperar o processo sair e tentar até 5 vezes, com 0,5 s entre elas.
- **PowerShell chamado pelo Node:** `-NoProfile -NonInteractive -EncodedCommand`, com o texto em UTF-16LE e base64. Evita lidar com aspas.
- **Texto com acento:** `Get-Content -Encoding UTF8` no PowerShell e `encoding='utf-8'` no Python.

### Imagens geradas por IA

O que funcionou no pedido, para 16 fotos de projetos:

- Uma parte comum a todas (proporção, lente, luz, um assunto central, espaço vazio dos lados) e uma parte por projeto (materiais e cores do mundo dele).
- "Sem texto, sem letras, sem logotipos, sem pessoas". Letras saem erradas.
- Pedir que a imagem ainda se leia cortada numa faixa vertical do meio.

Depois ainda foi preciso consertar, por script: objeto encostado na borda, parede clara que sumia na página branca. Guarde o original.

Limites vistos:

- Para personagens, serve como referência de pose ou composição. Os rostos se afastaram dos personagens do projeto e lembravam os de filmes: essas imagens não se publicam.
- Uma mão espalmada no ombro de outra figura não saiu em três tentativas. Confira uma a uma.

### Licenças

- Anote, ao baixar: autor, endereço, licença e o que você mudou.
- **CC0** não exige crédito. **CC BY** exige: autor, licença, link e aviso de alteração, à vista no produto publicado.
- **Fonte "grátis para uso pessoal"** não cobre uso comercial.
- Biblioteca de movimento pode deixar usar o resultado e proibir distribuir os arquivos brutos.
- Permissão de um autor vale só para o que é dele ([[Do pedido ao aprovado]]).
- Editor com licença AGPL (pede o código aberto de quem o publica junto) ficou só no desenvolvimento. Depois do build, busque o nome dele na pasta final para provar que não foi junto.

### Antes de instalar algo

Licença, scripts que rodam na instalação, chamadas de rede, peso no produto e data da última versão. Se o produto depender pouco da ferramenta, perdê-la não o quebra.

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| A malha de um glTF chega esticada no Blender | Opção padrão do importador | `guess_original_bind_pose=False` |
| O filme não tem o giro que a medida mostrava | A medida lia a pose recém-posta, e não a linha do tempo | Ler de volta um quadro do meio depois de criar as chaves |
| A página parece travada ou lenta | Aba de fundo quase não desenha (2 quadros em 2 s, no painel testado) | Manter a aba à frente |
| Brilho esticado só na captura | Captura em forma diferente da janela | Conferir na janela real antes de "consertar" o site |
| No PowerShell, "erro" casa com "ERRO" | `-match` ignora maiúsculas | `-cmatch` |
| Apagar uma cópia ameaça os arquivos de verdade | Uma pasta dela é um atalho (junção) para a original | Desfazer o atalho antes de apagar |

## De onde veio (notas do projeto de origem)

[[Do Blender ao site]] · [[ferramentas]] · [[Medição e testes]] · [[Créditos]] · [[Conteúdo do site]] · [[Referências]] · [[Plano das pílulas]] · [[Roteiro da entrada]]

Ver também: [[Do Blender para a web]] · [[Medir e testar]] · [[Desempenho na web 3D]]
