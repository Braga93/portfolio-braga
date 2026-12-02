# Convenções de rigs, modelos e arquivos

Os nomes abaixo são os reais, lidos dos arquivos. Antes de animar qualquer modelo, confirmar de novo: com `?debug`, o worker imprime no console o diagnóstico de cada glTF carregado (`src/render/animacao/diagnostico.js`: hierarquia, malhas, ossos, clipes, caixa); no Blender, `bpy.data.objects[nome].pose.bones`. Nunca inventar um nome nem presumir que um objeto existe.

## Modelos do site (`public/`)

| arquivo | o que é | origem e licença | como anima |
|---|---|---|---|
| `corredor/braco.glb` | braço robótico de 3 juntas (ombro, cotovelo, punho) com ferramenta; elos encadeados como nós, cada um com `userData.junta` (índice) e `userData.eixo` (eixo local); a raiz traz `userData.pose` (descanso); nó `fimFerramenta` na ponta | "6 Axis Industrial Robot Arm", Jayson Stauffer, CC BY 4.0; montado por `tools/braco_original.py` e `tools/gerar_braco.mjs` | sem skinning: `render/corredor/braco.js` gira cada elo pelo eixo; as poses vêm de `corredor/ciclo.js` (121 chaves a 1/24 s, lidas do original) |
| `cidade/bloco.glb` | o prédio da cidade da queda, instanciado | Colin.Greenall, CC BY 4.0; `tools/bloco_cidade.py` | estático; a cidade anda por matriz (`render/cidade/cidade.js`) |
| `queda/enxame.glb` (só `?ensaio`) | a massa: `clone-00`… com esqueleto (a casca), vazios `miolo-NN` com o giro e a posição de cada corpo de dentro, malhas paradas `miolo-corpo-*`; `scene.userData.enxame = { fps, quadros, fugas }` | "Low Poly Male Character", alicewithalex, CC BY 4.0; gravado por `tools/clone_massa_ensaio.py`, exportado por `tools/clone_enxame_exportar.py` + `tools/gerar_enxame.mjs` (weld, dedup, resample, prune, meshopt) | `scenes/ensaio-queda.js`: um `AnimationMixer` com todos os clipes, `setTime(quadro / fps)` pelo scroll; o miolo vira `InstancedMesh` por material com as matrizes dos vazios |

O retrato do hero não é um modelo: são quadros WebP e dados JSON (`public/retrato/`).

## O clone (os bonecos da massa)

Arquivo-fonte: `material/blender/clone-agente-animado.blend`, objeto `clone-rig` (armature) com a malha `clone-corpo` (triângulos soltos, 6.783 vértices depois do reforço das mãos). 52 ossos:

- Tronco: `Base_02`, `Pelvis_035`, `Spine_03`, `Chest_04`, `Neck_05`, `Head_06`.
- Braço direito: `Arm.R_021` (clavícula), `UpArm.R_022`, `LowArm.R_023`, `Palm.R_024`. Esquerdo: `Arm.L_07`, `UpArm.L_08`, `LowArm.L_09`, `Palm.L_010`.
- Pernas: `Foot.L_038`, `Foot.R_042` e os ossos de coxa e canela do arquivo (ver no Blender).
- Dedos: `f{n}.{1,2,3}.{l|r}` com n de 0 (polegar) a 4; as falanges 1 e 2 trazem o sufixo numérico original (`f0.1.r_025`), a 3 foi adicionada em 1/12/2026 (`f0.3.r`) por `tools/clone_dedos.py`; anéis de cotovelo e punho por `tools/clone_juntas.py`.
- Eixos por osso para o gesto: `comum.eixos_do_osso(rig, nome)` devolve `dobra` (em volta do eixo lateral do corpo), `lado` (frente-trás) e `torce` (o próprio osso), com sinal consistente entre os dois lados: a mesma `dobra` positiva leva os dois braços para a frente (o espelho é só trocar o lado).
- Ações gravadas no arquivo: `mergulho` (a pose base da queda), `segura`, `caca-direita`, `caca-esquerda`, `agarre-direita`, `agarre-esquerda`, `arremessado`, `demo` (as antigas, com estalos conhecidos; a frente D).
- Regras: não mudar a aparência (cores, silhueta, materiais). Densidade de malha, ossos e pesos podem mudar com prévia e aprovação.
- **No glTF os nomes mudam** (lido pelo diagnóstico em 1/12/2026): o exportador tira os pontos (`Arm.L_07` vira `ArmL_07`, `Palm.R_024` vira `PalmR_024`, `UpLegL_036`…), a malha única do Blender sai dividida por material (`clone-corpo_1` a `_4`, `clone-cabelo`, `clone-calcao`) e o `enxame.glb` de hoje ainda tem o rig de **42 ossos**, anterior ao reforço das mãos (os 52 com `f{n}.3` só existem no .blend até a próxima exportação). Os 140 clipes chamam-se `clone-NN` e `miolo-NN`, com 14,67 s (440 quadros a 30 fps). Código do site que precise de um osso pelo nome usa o nome do glTF, nunca o do Blender.

## O escolhido (o protagonista)

- Original intocável: `D:/eduar/Downloads/agent/Untitled.blend`. Cópia limpa: `material/blender/escolhido-base.blend`; com rig: `material/blender/escolhido-rig.blend`.
- Malhas: `esc-cabelo`, `esc-camisa` (o sobretudo), `esc-pele`, `esc-olhos`, `esc-calca`, `esc-sapatos`, `esc-oculos`, `esc-labios`. 1,728 m, pose T, rosto para −Y.
- Rig: Rigify `RIG_esc-pele` (222 ossos, 35 de deformação), metarig `META_esc-pele`. Controles FK usados: `spine_fk.001/.002/.003`, `neck`, `head`, `upper_arm_fk.L/R`, `forearm_fk.L/R`, `hand_fk.L/R`, `thigh_fk.L/R`, `shin_fk.L/R`, `foot_fk.L/R`, `torso`. Para FK valer: `pose.bones['upper_arm_parent.L']['IK_FK'] = 1.0` (e os outros três `*_parent`).
- A luz do peito prende-se ao osso `chest` (`parent_type = 'BONE'`).
- Pendência: a licença e o link do modelo do Sketchfab ("Neo_Import") ainda estão por confirmar com o Braga antes de qualquer publicação.

## Eixos, escalas e a câmera

- Blender: Z para cima, a frente da cena é +Y; unidades em metros.
- Site: Y para cima; a câmera olha para −Z. Na queda, o grupo `frente` tem escala 0,5 (`ESCALA_ENXAME`): 1 unidade do site dentro dele = 2 m no Blender; o escolhido fica em `LUGAR_ESCOLHIDO` (0, −2,5, −16) e a câmera 32 m atrás e 5 m acima dele. `tools/cena_luz.py` (`camera_do_site`) reproduz essa câmera no Blender (FOV vertical 60,655°, 9:16).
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

1. Gravar (Blender) → `tools/clone_enxame_exportar.py` (casca com esqueleto, miolo como vazios + malhas paradas, posições relativas ao escolhido) → `tools/gerar_enxame.mjs` (gltf-transform: weld, dedup, resample, prune, meshopt; `scene.extras.enxame` com fps, quadros, fugas e o crédito).
2. No site, `scenes/ensaio-queda.js`: materiais trocados por `MeshStandardNodeMaterial` com `lightsNode = lights([luz])`; `frustumCulled = false` nas malhas com esqueleto (as posições saem do mixer, a esfera da geometria não vale); `irPara(quadro)` põe o mixer no tempo e atualiza as matrizes das instâncias.
3. Medido no navegador do app (uma aba só, na frente): 20 clones com esqueleto 128 a 160 fps; 80: 82 a 96; 140: 31 a 45; 60 com esqueleto + 80 instâncias: 85 a 101. A multidão de 150 a 200 precisa de outra técnica: o exemplo oficial `webgpu_skinning_instancing_individual` do three.js (matrizes de osso por instância num storage buffer e skinning em compute; `computeSkinning` existe no 0.187) ou VAT. Medir antes de escolher (fase 3.4).
4. O GLB atual tem 11,7 MB: reduzir antes de sair do `?ensaio`.
