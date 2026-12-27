# Convenções de rigs, modelos e arquivos

Os nomes abaixo são os reais, lidos dos arquivos. Antes de animar qualquer modelo, confirmar de novo: com `?debug`, o worker imprime no console o diagnóstico de cada glTF carregado (`src/render/animacao/diagnostico.js`: hierarquia, malhas, ossos, clipes, caixa); no Blender, `bpy.data.objects[nome].pose.bones`. Nunca inventar um nome nem presumir que um objeto existe.

## Modelos do site (`public/`)

| arquivo | o que é | origem e licença | como anima |
|---|---|---|---|
| `corredor/original/robot-arm-tile.glb` | o pedaço do corredor com o braço: `Corridor_Static` (parado) e `Robot_Arm`, com esqueleto de 3 ossos (`Upper` → `Fore` → `Wrist`, sob `Robot_Arm_Rig`); as versões `_Medio` e `_Longe` são as mesmas malhas com menos triângulos, para os pares de longe | o site de Dominik Fojcik, com a permissão dele; aliviado por `tools/gerar_corredor_leve.mjs` | `render/corredor/original.js`: o clipe `Arm_Dip_Rig` (5 s) vira uma textura de ossos, uma linha a cada 1/60 s, tocada no vértice; cada malha se desenha em cópias |
| `corredor/braco.glb` (nenhuma cena o carrega desde 2026-12-06) | o nosso braço robótico, de 6 juntas (0 a 5; ombro, cotovelo e punho são a 1, a 2 e a 3), com ferramenta; elos encadeados como nós, cada um com `userData.junta` (índice) e `userData.eixo` (eixo local); a raiz traz `userData.pose` (descanso); nó `fimFerramenta` na ponta | "6 Axis Industrial Robot Arm", Jayson Stauffer, CC BY 4.0; montado por `tools/braco_original.py` e `tools/gerar_braco.mjs` | sem skinning: `render/corredor/braco.js` gira cada elo pelo eixo; hoje só `tools/medicao/captura.js` o usa. As poses vinham de `corredor/ciclo.js` (121 chaves a 1/24 s, lidas do original), que saiu do código |
| `cidade/bloco.glb` | o prédio da cidade da queda, instanciado, em três versões: `Bloco` (de perto), `Medio` e `Longe` | Colin.Greenall, CC BY 4.0; `tools/bloco_cidade.py` e `tools/gerar_lod_bloco.mjs` | estático; a cidade anda por matriz (`render/cidade/cidade.js`) |
| `queda/escolhido.glb` | ele caindo: as 8 malhas `esc-*` sob `RIG_esc-pele`, com 59 ossos (57 `DEF-*`, `neutral_bone` e `spine_fk.002`); os dedos são 21 formas em `esc-pele` (`dedos-moles`, `dedo-L0-curva`, `dedo-L0-abre`…); `scene.userData.escolhido = { fps, segundos, laco }` | o escolhido (a licença está pendente, abaixo); física gravada por `tools/queda_corpo_solto.py`, posta em laço por `tools/gerar_escolhido.mjs` | `scenes/queda.js`: um `AnimationMixer` com os clipes `RIG_esc-pele` (os ossos) e `esc-pele` (os dedos), de 18,5 s a 30 fps, em laço no relógio |
| `queda/escolhido-agarrado.glb` | só o movimento dele ao ser agarrado, sem o corpo: o mesmo rig e os mesmos nomes de clipe, com 5 s | a gravação `solto-agarrado` das mesmas ferramentas | entra por peso (até 45%) por cima do laço, de 0,645 em diante (`AGARRADO`, em `render/queda/roteiro.js`) |
| `queda/devorador.glb` | dez pedaços de prédio, sem ossos nem clipes: `Agulha`, `Andar`, `Bloco`, `Caco`, `Canto`, `Dente`, `Lajes`, `Parede`, `Presa`, `Torre`, cada um com a versão `…Leve`, para longe. A cor do vértice diz o que cada ponto é: r, a sombra do canto; g, concreto, ferro ou vidro; b, o sorteio da janela; a, o andar. `devorador-leve.glb` traz só as leves, e é o que o celular baixa | nosso, com a textura do prédio de Colin.Greenall (CC BY 4.0); `tools/devorador_pecas.py` + `tools/gerar_devorador.mjs` | `render/queda/devorador.js`: cada tipo é um `InstancedMesh`, com as matrizes refeitas por quadro |
| `pilulas/gigante.glb` (só com `?pilulas`) | o gigante no escuro, sem ossos: `Cabeca_osso` leva `Cabeca`, `Cabelo` e `Oculos.00` a `Oculos.06`; `Punho.R` e `Punho.L` (a mesma malha, com a escala −1 em x na esquerda) abrem por 60 formas (`abre.0225` a `abre.0284`); `Capsula.R` e `Capsula.L`, cada uma com o seu `Risco.*`; `Camera` | a cabeça, do Blender Studio (CC0); os punhos, de "Fists (2025)", de 1Matzh (CC BY 4.0); o resto é nosso; `tools/gigante_exportar.py` + `tools/gerar_gigante.mjs` | `scenes/pilulas.js`: o clipe único (`Scene`, 13 s) repartido em cinco `AnimationMixer` (a cabeça, cada mão e cada pílula; `repartirClipe`, em `render/pilulas/escolha.js`), por `setTime`, no relógio da entrada; no clique, a mão recusada volta no clipe, no tempo da escolha; por cima, a vida de `render/pilulas/vida.js`. As `Capsula.*` são o molde da pílula: a forma e o gel são de `render/pilulas/gel.js`, e o `Risco.*` não se desenha |

O `queda/enxame.glb` (a massa de clones, só com `?ensaio`) saiu do site em 2026-12-13, com `scenes/ensaio-queda.js`. Os dois estão na tag `queda-e0` e em `material/queda/guardados-2026-12-13/`. Dentro dele: `clone-00`… com esqueleto (a casca), vazios `miolo-NN` com o giro e a posição de cada corpo de dentro, malhas paradas `miolo-corpo-*` e `scene.userData.enxame = { fps, quadros, fugas }`. O clone é o "Low Poly Male Character", de alicewithalex (CC BY 4.0).

O retrato do hero não é um modelo: são quadros WebP e dados JSON (`public/retrato/`).

## O clone (os bonecos da massa)

Os clones saíram do site em 2026-12-15: quem persegue o escolhido agora é o Devorador. O que havia deles na queda está na tag `queda-pronta`; as convenções abaixo valem para os arquivos do Blender.

Arquivo-fonte: `material/blender/clone-agente-animado.blend`, objeto `clone-rig` (armature) com a malha `clone-corpo` (triângulos soltos, 6.783 vértices depois do reforço das mãos). 52 ossos:

- Tronco: `Base_02`, `Pelvis_035`, `Spine_03`, `Chest_04`, `Neck_05`, `Head_06`.
- Braço direito: `Arm.R_021` (clavícula), `UpArm.R_022`, `LowArm.R_023`, `Palm.R_024`. Esquerdo: `Arm.L_07`, `UpArm.L_08`, `LowArm.L_09`, `Palm.L_010`.
- Pernas: `Foot.L_038`, `Foot.R_042` e os ossos de coxa e canela do arquivo (ver no Blender).
- Dedos: `f{n}.{1,2,3}.{l|r}` com n de 0 (polegar) a 4; as falanges 1 e 2 trazem o sufixo numérico original (`f0.1.r_033`), a 3 foi adicionada em 1/12/2026 (`f0.3.r`) por `tools/clone_dedos.py`, que também pôs os anéis do cotovelo e do punho; a mistura de pesos nessas juntas é de `tools/clone_juntas.py`.
- Eixos por osso para o gesto: `comum.eixos_do_osso(rig, nome)` devolve `dobra` (em volta do eixo lateral do corpo), `lado` (frente-trás) e `torce` (o próprio osso), com sinal consistente entre os dois lados: a mesma `dobra` positiva leva os dois braços para a frente (o espelho é só trocar o lado).
- Ações gravadas no arquivo: `mergulho` (a pose base da queda), `segura`, `caca-direita`, `caca-esquerda`, `agarre-direita`, `agarre-esquerda`, `arremessado`, `demo` (as antigas, com estalos conhecidos; a frente D).
- Regras: não mudar a aparência (cores, silhueta, materiais). Densidade de malha, ossos e pesos podem mudar com prévia e aprovação.
- **No site os nomes mudam** (lido pelo diagnóstico em 1/12/2026): o glTF guarda os pontos, mas o `GLTFLoader` do three.js os tira ao carregar (`Arm.L_07` vira `ArmL_07`, `Palm.R_024` vira `PalmR_024`; no gigante, `Punho.R` vira `PunhoR`). A malha `clone-corpo`, de quatro materiais, sai dividida (`clone-corpo_1` a `_4`; `clone-cabelo` e `clone-calcao` são malhas à parte), e o `enxame.glb` guardado tem o rig de **42 ossos**, anterior ao reforço das mãos (os 52 com `f{n}.3` só existem no .blend). Os 140 clipes dele chamam-se `clone-NN` e `miolo-NN`, com 14,67 s (440 quadros a 30 fps). Código do site que precise de um osso pelo nome usa o nome sem pontos, nunca o do Blender (`pelaPeca`, em `scenes/pilulas.js`, faz a troca).

## O escolhido (o protagonista)

- Original intocável: `D:/eduar/Downloads/agent/Untitled.blend`. Cópia limpa: `material/blender/escolhido-base.blend`; com rig: `material/blender/escolhido-rig.blend`.
- Malhas: `esc-cabelo`, `esc-camisa` (o sobretudo), `esc-pele`, `esc-olhos`, `esc-calca`, `esc-sapatos`, `esc-oculos`, `esc-labios`. 1,728 m, pose T, rosto para −Y.
- Rig: Rigify `RIG_esc-pele` (222 ossos, 35 de deformação), metarig `META_esc-pele`. Controles FK usados: `spine_fk.001/.002/.003`, `neck`, `head`, `upper_arm_fk.L/R`, `forearm_fk.L/R`, `hand_fk.L/R`, `thigh_fk.L/R`, `shin_fk.L/R`, `foot_fk.L/R`, `torso`. Para FK valer: `pose.bones['upper_arm_parent.L']['IK_FK'] = 1.0` (e os outros três `*_parent`).
- No site (`public/queda/escolhido.glb`) vão só os ossos de deformação, mais `neutral_bone` e `spine_fk.002` (que leva o peito, os ombros e os braços). A física somou os da roupa, por `tools/ultima_luz_q3_queda.py`: `DEF-aba.0.0` a `DEF-aba.5.2` (seis abas do sobretudo, de três ossos), `DEF-lapela.L/R` e `DEF-manga.L/R` (o punho da manga).
- No Blender, a luz do peito prende-se ao osso `chest` (`parent_type = 'BONE'`).
- Pendência: a licença e o link do modelo do Sketchfab ("Neo_Import") ainda estão por confirmar com o Braga antes de qualquer publicação.

## O gigante (as pílulas, só com `?pilulas`)

- Arquivos, em `material/pilulas/modelo/`: `gigante.blend` (o modelo, de `tools/gigante.py`) e `gigante-entrada.blend` (a entrada animada, de `tools/gigante_entrada.py`). Metros, no tamanho de gente; o zero é o ponto entre os olhos, e −Y é para quem olha.
- Rig: armature `Gigante`, 44 ossos: `raiz`, `cabeca` e, de cada lado (`.R` e `.L`), `mao`, `palma.{dedo}`, `{dedo}.01` a `.03`, `polegar.01` a `.03` e `pilula`; os dedos são `indicador`, `medio`, `anelar` e `minimo`.
- O esqueleto não vai para o site: `tools/gigante_exportar.py` troca o osso `cabeca` pelo nó `Cabeca_osso` e deixa de fora as mãos abertas (`Mao.*`) e as pílulas presas a elas (`Pilula.*`). Os punhos (`Punho.*`) abrem por formas.
- No glTF, a malha do punho é filha do nó animado, por causa da compressão: quem anda e gira é o nó `Punho.R`, e as formas estão na malha.

## Eixos, escalas e a câmera

- Blender: Z para cima, a frente da cena é +Y; unidades em metros.
- Site: Y para cima; a câmera olha para −Z. Na queda (`scenes/queda.js`), o grupo `frente` tem escala 6/16 (`ESCALA_FIGURAS`), e 1 unidade dentro dele = 2 m no Blender (`METROS_POR_UNIDADE`). O lugar do escolhido é `LUGAR_ESCOLHIDO` (0, −2,5, −16), com a câmera 32 m atrás e 5 m acima; a rolagem muda a altura dele (`alturaDele`, em `scenes/queda-coreografia.js`). `tools/cena_luz.py` (`camera_do_site`) reproduz no Blender essa câmera parada e de lente aberta (FOV vertical 60,655°, 9:16); a do site também gira e fecha a lente (`ARCO` e `LENTE`, em `render/queda/roteiro.js`).
- Nas pílulas, 1 unidade = 1 m, e a câmera é a da cena do Blender, que vem no GLB (`Camera`, FOV vertical 42,55° em 16:9); o site abre a lente dela para compensar a de TV (`pos/lente.js`).
- O glTF sai do Blender com Y para cima já convertido pelo exportador; os nomes dos objetos e dos ossos são preservados (os vazios do miolo são criados depois de apagar os rigs, para não ganharem `.001`).
- Quaternions: ao gravar por cima de uma pose base, `base @ Q(dobra) @ Q(lado) @ Q(torce)`; ao medir diferença de rotação, usar `min(a, 360 − a)` (um ângulo perto de 360° é quase zero).

## Camadas de animação no Blender (Blender 4.4+ / 5.x)

- Ações em camadas: `acao.slots.new(id_type='OBJECT', name=...)`, `acao.layers.new(...)`, `layer.strips.new(type='KEYFRAME')`, `strip.channelbag(slot, ensure=True)`, `cb.fcurves.new/find(path, index=k)`. Para somar por cima de outra faixa, NLA com `blend_type='COMBINE'` (multiplica quaternions) e `extrapolation='NOTHING'`.
- `keyframe_insert` em pose bones escreve na ação ativa do objeto, que substitui o NLA naqueles canais; a pose base lida antes de gravar é a avaliada do NLA no quadro de início (é assim que `gestos_alcance.aplicar` funciona).
- As faixas do NLA nascem com o comprimento inteiro da ação e só depois encolhem por escala: conferir espaço pelo comprimento inteiro.
- Render sempre com caminho absoluto de saída (relativo cai em `C:\`).
- Scripts com aspas simples soltas quebram o heredoc do Bash: escrever arquivos com a ferramenta de escrita.

## Convenção para ossos e canais novos

- Manter os nomes do modelo; ossos novos seguem o padrão existente (`f{n}.3.{l|r}` seguiu `f{n}.{1,2}`).
- Um gesto nomeia só ossos que existem (`gestos_alcance.OSSOS`); dedos por `dedos(rig, lado)`.
- Canais próprios (dedos, tremor) ficam fora das chaves principais (`especiais`), com o tempo medido.
- Toda cópia de rig (`comum.copiar_clones`) compartilha a malha; `animation_data_clear()` nas cópias.

## Exportar e tocar no site

1. O escolhido da queda: `tools/queda_corpo_solto.py` (a física de `tools/queda_e3_ele.py`, com a coluna solta, gravada no Blender) → `tools/gerar_escolhido.mjs` (o laço sem emenda e o gltf-transform: weld, dedup, resample, prune, meshopt; `scene.extras.escolhido` com fps, segundos e laco). O clipe do agarrado sai do mesmo gerador, com `--trecho=90,240 --so-movimento`.
2. O gigante das pílulas: `tools/gigante_entrada.py` → `tools/gigante_exportar.py` (o glTF cru: a cabeça num nó só, os punhos por formas, as sombras assadas no atributo `_AO`) → `tools/gerar_gigante.mjs` (a mão esquerda vira a direita espelhada; as mesmas etapas do gltf-transform). As normais das formas não vão no arquivo: `refazerNormais`, em `scenes/pilulas.js`, as refaz.
3. No site, `scenes/queda.js` e `scenes/pilulas.js` trocam os materiais por materiais de nós e levam cada `AnimationMixer` ao instante dele a cada quadro; `frustumCulled = false` nas malhas com esqueleto (as posições saem do mixer, a esfera da geometria não vale).
4. A massa de clones, até 2026-12-13: `tools/clone_massa_ensaio.py` (Blender) → `tools/clone_enxame_exportar.py` (casca com esqueleto, miolo como vazios + malhas paradas, posições relativas ao escolhido) → `tools/gerar_enxame.mjs` (gltf-transform: weld, dedup, resample, prune, meshopt; `scene.extras.enxame` com fps, quadros, fugas e o crédito).
5. No site ela tocava em `scenes/ensaio-queda.js`: materiais trocados por `MeshStandardNodeMaterial` com `lightsNode = lights([luz])`; `irPara(quadro)` punha o mixer no tempo e atualizava as matrizes das instâncias (o miolo).
6. Medido com ela no navegador do app (uma aba só, na frente): 20 clones com esqueleto 128 a 160 fps; 80: 82 a 96; 140: 31 a 45; 60 com esqueleto + 80 instâncias: 85 a 101. Uma multidão de 150 a 200, se voltar, precisa de outra técnica: o exemplo oficial `webgpu_skinning_instancing_individual` do three.js (matrizes de osso por instância num storage buffer e skinning em compute; `computeSkinning` existe no 0.187) ou VAT. Medir antes de escolher.
7. O `enxame.glb` tinha 11,7 MB: um modelo desse tamanho se reduz antes de entrar no site.
