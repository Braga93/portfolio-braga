# Bonecos da queda (B7): versão de teste

Os dois bonecos da cena da queda, o **escolhido** (1,79 m, de sobretudo) e o **clone** (1,86 m, de terno e óculos escuros), como estão no fim do passo 5 da etapa 5. **Não é a versão final**: as molas do pano (passo 7), o ciclo dos clones (passo 6) e a exportação definitiva (etapa 6) ainda não foram feitos.

Foram modelados no Blender 5.3 pelos scripts em `tools/bonecos_*.py`. A proporção e o esqueleto partem do MPFB (MakeHuman, recursos CC0). Rosto, mãos, roupa, materiais, ossos do pano, controles e animação são nossos.

## blender/

Um arquivo por etapa, cada um gerado a partir do anterior:

| Arquivo | O que tem |
|---|---|
| `b7-bonecos-corpo-base.blend` | Etapa 2: os corpos base com o esqueleto (53 ossos). |
| `b7-bonecos-etapa3.blend` | Etapa 3: rosto e mãos em planos, com textura leve de pele. |
| `b7-bonecos-etapa4.blend` | Etapa 4: roupa, materiais, pontos das cadeias de ossos e LOD do clone (LOD1 e LOD2). |
| `b7-bonecos-etapa5.blend` | Etapa 5, passos 1 e 2: as cadeias de ossos do pano (escolhido 105 ossos, clone 71), os pesos e os controles IK. Em repouso. |
| `b7-bonecos-etapa5-anima.blend` | Etapa 5, passo 5: a queda do escolhido em 10 s (ação "escolhido-queda", 300 quadros a 30 qps). O giro do corpo está no Empty "escolhido-atitude". |

## glb/

Exportação de teste feita por `tools/bonecos_exportar_teste.py`. Os arquivos levam só os ossos que deformam, sem os controles IK.

| Arquivo | Triângulos | Ossos | O que é |
|---|---|---|---|
| `escolhido-repouso.glb` | 6.326 | 97 | O escolhido parado. |
| `escolhido-queda-10s.glb` | 6.326 | 97 | A queda de 10 s, numa animação só ("Scene"). |
| `clone-repouso.glb` | 4.410 | 63 | O clone parado (detalhe cheio). |
| `clone-LOD1.glb` | 2.193 | 63 | O clone de média distância. |
| `clone-LOD2.glb` | 1.145 | 63 | O clone de longe. |

Limitações do teste:

- **Materiais:** no Blender eles são procedurais (poros, ondas de tom, brilho). O GLB leva só a cor base de cada material. As texturas assadas entram na etapa 6.
- **Pano:** o sobretudo, o paletó e a gravata ainda não têm as molas do passo 7. Na queda, as abas do sobretudo são placas rígidas abertas por um vento provisório.
- **Ao importar no Blender:** o importador de glTF cria uma `Icosphere` para desenhar os ossos. Ela não faz parte do boneco.

Para olhar os GLB, use qualquer visualizador de glTF, ou importe no Blender (Arquivo → Importar → glTF 2.0).
