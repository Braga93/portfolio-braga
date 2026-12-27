---
tags:
  - corredor
  - plano
aliases:
  - Corredor do original
criado: 2026-12-06
---

# Porte do corredor

> [!info] Estado
> A E1 e a E2 passaram em 2026-12-06 (os qps ainda sem medir). A passagem para a queda foi refeita pelo código do original no mesmo dia e espera o olho do Braga. Próxima: **E3 · Acabamento**.

## Objetivo

O corredor dos braços igual ao do original nos detalhes mínimos, usando os arquivos do próprio site do Dominik Fojcik, com a permissão do autor e o crédito no site ([[Decisões]], 2026-12-06). As cores seguem o roteiro: os cabos vermelhos, azuis e laranja do original são recoloridos no verde. Ficam como estão: a câmera (campo de visão de 60,655° a 40° com a abertura), a paralaxe do mouse, a entrada pela queda mais alta, a passagem para a cidade e o texto "sobre".

## Os arquivos

Em `public/corredor/original/`, baixados do site dele em 2026-12-06:

| Arquivo | Tamanho | O que tem |
| --- | --- | --- |
| `robot-arm-tile.glb` | 1,85 MB | Um pedaço do corredor (meio corredor, x de −1,70 a 0, z ±0,28) e o braço com esqueleto. Malhas: `Corridor_Static` (o chão, a esteira, os chips, as placas, os postes e os cabos, material `Corridor_Atlas`, 2581 vértices; e o pé branco, `Arm_White_Shell`, 2033 vértices) e `Robot_Arm` (com pele, ossos `Upper`, `Fore` e `Wrist`; 4938 vértices no atlas e 6528 no branco). Clipe `Arm_Dip_Rig`, 5 s. Texturas KTX2 de 1024 px: `Corridor_Atlas_Color`, `Corridor_Atlas_ORM` e `Corridor_Atlas_Emission` (emissivo com força 14). `Arm_White_Shell`: cor (0,74; 0,77; 0,82), rugosidade 0,36, sem metal. As malhas têm uma segunda UV (`TEXCOORD_1`), a dos mapas de luz e de máscara. |
| `robot-corridor-light.webp` | 141 KB | Mapa de luz, 1024 px, RGB, na segunda UV. |
| `robot-corridor-mask.webp` | 214 KB | Máscara, 768 px, RGB, na segunda UV. Os canais ainda serão lidos no código. |
| `robot-corridor-probe.hdr` | 283 KB | Sonda de luz HDR, 512 × 256, equirretangular. O original reduz a 6 direções de luz ambiente. |

## O código do original

No navegador, em `/_astro/scene-BiZHmtcy.js` (lido com a permissão do autor). O corredor vai de uns 69 mil a 90 mil caracteres. Os nomes, como estão no arquivo minificado:

- `Kp`: monta o corredor (o grupo `robot-corridor`), carrega o glb e os mapas e, a cada quadro, avança o relógio do clipe (`uTime`, módulo da duração) e escreve os ossos.
- `$p`: separa as malhas fixas, as com pele, o pedaço e o clipe.
- `op` e `np`: passam o clipe para uma textura de ossos, escrita a cada quadro com o atraso de cada par (`uStagger`).
- `Qp`: desenha as sombras dos braços num atlas, a cada quadro.
- `kp`: o material das malhas fixas. `Gp`: o material dos braços.
- `Zp`: carrega o mapa de luz, a máscara (sem inverter o y) e a sonda, e tira dela as 6 cores de ambiente.
- Uniforms do corredor (`I`): `uStep`, `uTravel`, `uTravelShift`, `uTravelDistance`, `uClipDuration`, `uTime`, `uStagger`, `uArmShadow`.
- No `render-app-BuNcj5sy.js`: `corridorPairs` (32 no nível alto, 20 no médio).

As medidas já lidas estão em `material/medicao/b6-original-dados.md`.

## Coordenadas

Uma unidade do original vale `ORIGINAL` = 1,697 / 0,5015 ≈ 3,384 unidades da nossa cena (`scenes/corredor.js`). O olho do original fica em z = 0,17 do pedaço; o nosso, em `OLHO_Z`. Um ponto do pedaço em (x, y, z) vai para (x·ORIGINAL, y·ORIGINAL, OLHO_Z + (z − 0,17)·ORIGINAL). O par j fica 0,56·j mais para o fundo. O segundo braço do par é o espelho em x.

## Etapas com portões

Uma etapa por vez, no máximo 3 rodadas de correção em cada uma. A comparação é sempre lado a lado com o original, na mesma janela (1024 × 768) e nos mesmos pontos de rolagem: 4992 e 5453 px.

### E1 · Geometria e texturas do original

- **Entregável:**
    - O corredor feito do pedaço do original: as malhas fixas instanciadas em 32 pares (o espelho do outro lado) e os braços do glb tocando o `Arm_Dip_Rig`, 0,125 s de atraso por par.
    - Os materiais com as texturas do atlas (cor, ORM e emissivo com força 14), o branco do braço e o mapa de luz na segunda UV.
    - Os cabos recoloridos no shader: o que tem matiz vermelho, azul ou laranja vai para o verde do roteiro.
    - Saem as peças feitas à mão (o pedaço procedural, `corredor/braco.js` na cena, as torres, o abismo e os colossos), se o original não as tiver. Ficam a câmera, a paralaxe, a entrada e a passagem.
    - O carregamento entra em `render/recursos.js` (o leitor de KTX2 já existe) e a sonda, pelo leitor de HDR do three.js. Nenhuma dependência nova.
- **Teste:** as capturas lado a lado nos dois pontos; os qps no corredor; o tamanho do download.
- **Passa se:** o Braga diz que a forma e as peças são as do original. Qps no máximo 5% abaixo da [[Linha de base]].
- **Se não passa:** acertar o lugar e a escala pelo mapeamento acima, até 3 rodadas.

#### Rodada 1 (2026-12-06)

- **Feito:** `render/corredor/original.js` monta o corredor do pedaço: 32 pares, o espelho com a geometria já refletida e o braço rígido por osso (cada vértice tem um osso só), com o `Arm_Dip_Rig` assado a 60 qps e tocado como lá, na linha floor(fase · 300), 0,125 s por par. O atlas e o branco com o mapa de luz na segunda UV; vermelho, azul e laranja vão para o matiz do `VERDE_CODIGO`, também no emissivo. `scenes/corredor.js` perdeu as peças feitas à mão; ficam a câmera, a paralaxe, a entrada, a passagem, o teto com as faixas e a névoa. `render/carga.js` ganhou o leitor de HDR, e o decodificador de Basis passa a vir com os glTF.
- **Conferido no glb:** o ponto mais baixo da ferramenta bate com a tabela de `material/medicao/b6-original-dados.md` (0 s, 1 s, 2,5 s e 3,7 s).
- **Capturas lado a lado:** `material/corredor/e1/lado-a-lado-4992.png` e `-5453.png` (original, E1 e o corredor de antes). O original saiu do painel do app; o nosso, de um Chrome sem GPU em `?webgl`. Falta o olho do Braga.
- **Qps:** NÃO TESTADO. Não há linha de base do corredor: medir antes e depois com `node tools/medicao/qps-queda.mjs 30 corredor`.
- **Download:** de 2,64 MB para 5,58 MB (+2,94 MB). O corredor passa de 134 KB (`braco.glb`) para 2,49 MB, e entra o decodificador de Basis (585 KB). A máscara e a sonda (497 KB) só servem na E2.
- **Build:** PASSOU. Desenha em WebGPU (no painel do app, sem erro no console) e em `?webgl`.
- **Diferenças que ficam para a E2:** os LEDs da borda da esteira acesos o tempo todo (lá, o `vLedGlow`); o chão, o metal e as tampas dos postes escuros; a luz provisória (ambiente, luz de cima e o mapa de luz vezes π).
- **Ficaram no repositório, fora da cena:** `corredor/braco.js` e `public/corredor/braco.glb`, que `tools/medicao/captura.js` e `tools/gerar_braco.mjs` ainda usam. `corredor/ciclo.js` e `corredor/texturas.js` foram para `_to_delete/corredor-e1/`.
- **PASSOU (2026-12-06):** o Braga aprovou a forma e as peças ("ok, pode continuar"). O item dos qps continua NÃO TESTADO.

### E2 · O sombreamento do original

- **Entregável:** a luz como lá: as 6 cores de ambiente da sonda, a máscara, as sombras dos braços no atlas, o LED da placa que acende no toque (`vLedGlow`), as paredes de reflexo em x ±1,8 e as faixas de luz do teto. Portado do código dele, peça por peça.
- **Passa se:** "é igual?" lado a lado, nos dois pontos e rolando.
- **Se não passa:** corrigir só a peça apontada, até 3 rodadas.

#### Rodada 1 (2026-12-06)

- **O que o código mostrou** (lido no navegador, do caractere 69 mil ao 91 mil, e as constantes no `render-app`), corrigindo este plano: a sonda vira luz de ambiente em harmônicos esféricos de 9 coeficientes, sem os pontos acima de 6 (não 6 cores); as "paredes de reflexo" não são malha, é o reflexo da sonda projetado numa caixa de x ±1,8 e y de 0 a 2,4; as faixas do teto não têm malha, são luzes de área (0,35 × 11, força 260) calculadas no shader; as sombras dos braços são cápsulas (sete por braço, presas aos ossos) e, no chão, um atlas assado uma vez (4080 × 4200, dois canais); o mapa de luz vem codificado (t²/(1 − t²)); a máscara dá a sombra (r), o reflexo (g e b) e a oclusão do pé branco (b). As malhas entram cruas, sem as transformações dos nós: o pedaço do par 0 fica em volta do olho, dois pares mais perto do que a E1 punha (corrigido; a câmera e o mapeamento não mudam). Na imagem final, lá: a correção de cor e a curva AgX, névoa preta e nenhum bloom.
- **Feito:** `render/corredor/original.js` reescrito como o original, peça por peça (o nome minificado de cada uma está no comentário): as 64 cópias por `copyIndex`, com o espelho no shader e o recorte por cópia; os ossos numa textura; as cápsulas e as esferas escritas a cada quadro; o atlas das sombras assado na carga (`aquecer`, chamado por `gerenciador.compilar`); as faixas, a sonda, a luz de cima, o LED (`vLedGlow`) e o mapa de luz, como lá. Saíram a luz provisória, o teto e as faixas feitos à mão. A sonda passou a meio float, como lá.
- **Nosso no lugar do deles:** o relógio da cena; a câmera que desce em vez do corredor que sobe; com reduzir movimento, braços parados e LED apagado; os cabos no verde; e a cor presa em 1 (`semHalo`), porque o nosso bloom vazava os LEDs e os reflexos das faixas em manchas que o original não tem (a mesma saída dos chips antigos).
- **Capturas lado a lado:** `material/corredor/e2/lado-a-lado-4992.png` e `-5453.png` (original, E2 e E1). Falta o olho do Braga, e o "rolando".
- **Conferido:** as sombras das ferramentas nas placas aparecem (captura com e sem a sombra dos braços); as placas ficam no mesmo lugar da tela que no original, com 3% de diferença na largura.
- **Build:** PASSOU. Desenha em WebGPU no painel do app, sem erro no console, e em `?webgl`.
- **Qps:** NÃO TESTADO. O shader pesa mais que o da E1.
- **Diferenças que ficam:** a cor final é a do roteiro (névoa e correção da paleta gelo, mais azuladas), não a do original (névoa preta e AgX); os trilhos saíram um pouco mais claros.

#### Rodada 2 (2026-12-06)

- **Pedido do Braga:** "está ótimo; um pouco mais escuro fica ótimo".
- **Feito:** a luz do corredor, fora o que acende, a 0,75 da do original (`EXPOSICAO` em `scenes/corredor.js`). O brilho médio das capturas ficou a 1 ou 2 níveis do original (41 e 40 contra 39 e 39). Capturas: `material/corredor/e2/rodada2-lado-a-lado-4992.png` e `-5453.png`.
- **PASSOU (2026-12-06),** com esse ajuste. O item dos qps continua NÃO TESTADO.

### A passagem para a queda (pedido do Braga, 2026-12-06)

- **O que o original faz** (lido no código: `Ms` e `Ff` no scene, `TL` e as `wipes` no render-app): a linha da cidade sobe a passo constante com a rolagem, da tela 1,18125 à 2,1 da cena; cada cena fica no lugar dela, com a própria câmera, e a linha só escolhe qual aparece em cada ponto; a câmera do corredor só continua a mesma descida, até a altura do chão no fim da cortina; a viagem da cidade começa no começo da cortina, então ela já anda enquanto a linha sobe. Nos quadros dele, um prédio sobe uns 50 px enquanto a linha sobe 160.
- **O nosso era outro** (feito pelos vídeos): a cidade subia colada à linha, como uma página; a linha acelerava e freava; a câmera do corredor descia por um caminho próprio, rente à esteira.
- **Feito:** `transicoes/chao.js` (a cidade revelada no lugar, a linha linear); `scenes/corredor.js` (a descida continua pela mesma conta até o fim da cortina; saíram `PASSAGEM` e `cameraNaLinha`); `scenes/queda.js` (na cortina, a viagem da cidade vem de antes do 0, no passo da seção: 0,92 tela a 1/10 por tela); `cidade/cidade.js` (no primeiro quadro, a câmera já está onde a rolagem pede).
- **Conferido** no painel do app, em WebGPU, contra o original na mesma janela: a linha a 33%, 54%, 75% e 97% em 5900, 6050, 6200 e 6350 px (lá, 28%, 55%, 80% e no topo). Capturas: `material/corredor/passagem/lado-a-lado.png` (original, novo e antes). Build: PASSOU.
- **Diferenças que ficam:** a cidade é a da queda, verde e de noite, como no roteiro (lá é azul, de dia); ela anda um pouco mais devagar que lá, porque a seção da queda tem 10 telas (lá, 8,2).

### E3 · Acabamento

- **Entregável:** 20 pares no celular, como o nível médio do original; o crédito do Dominik passa a citar o modelo e os mapas do corredor; o `README.md` atualizado.
- **Passa se:** o site roda no celular, e o build passa.
