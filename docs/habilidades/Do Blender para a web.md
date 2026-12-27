---
tags:
  - habilidade
  - pipeline
  - blender
aliases:
  - Exportar glTF
  - GLB
  - Meshopt
  - gltf-transform
  - LOD
  - Malha simplificada
  - AnimationMixer
---

# Do Blender para a web

## Quando usar

Ao levar um modelo ou uma animação do Blender para uma página 3D, ou ao aliviar um arquivo que já está nela.
Medido com Blender 5.3, three.js 0.187 e gltf-transform (a biblioteca que mexe em arquivos glTF). Os KB são de 1.024 bytes.

## O essencial

- **O caro nasce no Blender; o site só toca.** Gesto, física e sombra assada vão prontos. No site ficam vento, câmera, variação por cópia e reação ao mouse.
- **Dois passos, dois arquivos.** Um script exporta o GLB (o glTF num arquivo só) cru; outro, o gerador, comprime com meshopt. Dá para refazer a compressão sem abrir o Blender, e um arquivo cru de 11.014 KB virou 1.060 KB.
- **Só vai o que o site lê.** Cores, coordenadas de textura, esqueletos e malhas sem uso saem no gerador.
- **O gerador confere e falha alto.** Ele imprime triângulos, trilhas e KB, e para com erro se algo esperado não veio. Com a mesma entrada, o arquivo saiu igual byte a byte.
- **O peso na placa de vídeo vem das cópias.** Um modelo leve repetido milhares de vezes pesou mais que os efeitos sobre a imagem pronta. Conte triângulos por quadro, não por arquivo ([[Desempenho na web 3D]]).

## Receitas

### Exportar

Para rodar o Blender por script, sem janela ou por MCP: [[Ferramentas do computador]].

```python
bpy.ops.export_scene.gltf(
    filepath=saida, export_format='GLB', use_selection=True, export_yup=True,
    export_animations=True, export_animation_mode='SCENE',
    export_force_sampling=True)
```

- `SCENE`, o modo em uso no projeto, grava a cena quadro a quadro, com um clipe por objeto. `export_anim_scene_split_object=False` junta tudo num só.
- Para um clipe por ação, use `ACTIONS`. Com um esqueleto só, some `export_anim_single_armature=True`, e vão todas as ações dele. Foi usado num personagem que depois saiu do site.
- Peça presa inteira a um osso não precisa de esqueleto: vire filha de um nó que copia o movimento do osso.
- Ao gravar quaternions (rotações em quatro números), inverta o sinal quando o produto com o quadro anterior for negativo.
- Atributo próprio com `_` no começo do nome (como `_AO`) sai com `export_attributes=True`. No gerador, use `prune({ keepAttributes: true })`.
- Peças espelhadas podem ser uma malha só, com escala −1 em x. O gerador conferiu ponto a ponto, e o arquivo da cabeça e das mãos caiu de 1.956 para 1.069 KB.
- Gesto de mão como formas (morph targets, a malha guardada em várias poses): 60 formas numa malha de 2,9 mil pontos couberam nesse mesmo arquivo.

### Comprimir

```js
// @gltf-transform/core, /extensions e /functions; o codificador vem de meshoptimizer
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read('cru.glb');
await doc.transform(
  weld(), dedup(), resample({ tolerance: 1e-4 }), prune(),
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
);
await io.write('corpo.glb', doc);
```

- `resample` tira as chaves que uma reta já explica. Um corpo com 59 ossos e 18,5 s de física ficou em 332 KB.
- Para peças rígidas, bastaram 14 bits na posição, 8 na normal e na cor e 12 na textura: de 950 para 248 KB.

### Tocar no site

```js
import { AnimationMixer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const leitor = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const bytes = await (await fetch('/corpo.glb')).arrayBuffer();
const gltf = await leitor.parseAsync(bytes, '/');
const mixer = new AnimationMixer(gltf.scene);
const acoes = gltf.animations.map((clipe) => mixer.clipAction(clipe).play());
// a cada quadro, com t em segundos, de 0 até perto do fim do clipe:
acoes.forEach((acao) => { acao.time = t; });
mixer.update(0);
```

- Assim o instante vem de você: rolagem ou relógio. Para só tocar em frente, `mixer.update(dt)` basta (conhecimento geral, não testado no projeto).
- Para misturar, toque os dois clipes no mesmo mixer e reparta o peso: `setEffectiveWeight(1 - p)` num e `(p)` no outro. Levar `p` de 0 a 1 troca de clipe.
- O segundo clipe pode vir em outro arquivo, só com o movimento: o mixer acha os ossos pelo nome.

### Versões simplificadas (LOD)

Use `simplifyWithAttributes`, do meshoptimizer, com peso nas normais e nas coordenadas de textura.

| Modelo | Perto | Médio | Longe |
| --- | --- | --- | --- |
| Prédio repetido na cidade | 2.956 | 900 | 319 triângulos |
| Braço repetido no corredor | 12.777 | 3.379 | 1.203 triângulos |

- O prédio tem 27 unidades de altura e troca a 110 e a 260 unidades. Isso só vale naquela cena: com a lente dela aberta (60,655°) e uma tela de 1080, são uns 227 e 96 pixels de altura. Em outra, parta dos pixels e ache a distância com a conta de [[Câmera em 3D]] (não testado em outra cena).
- No braço, as versões usam os mesmos pontos: só muda a lista de triângulos.
- Dê peso ao osso na simplificação, para peças que giram uma contra a outra não se juntarem.
- Quando trocar, a folga na divisa e o ganho medido: [[Desempenho na web 3D]].

### Multidões

- Peças rígidas: uma malha por tipo, em instâncias (cópias desenhadas de uma vez).
- Com esqueleto, num PC só: 20 corpos deram de 128 a 160 quadros por segundo; 140, de 31 a 45. Com 60 animados e 80 cópias rígidas, de 85 a 101.
- Movimento igual para todos: grave os ossos numa textura, uma linha por instante, e leia no vértice.

### Laço sem emenda

Como cortar, fundir e conferir uma gravação para ela rodar em laço: [[Física e corpo solto]].

## Armadilhas

| Sintoma | Causa | Conserto |
| --- | --- | --- |
| Osso ou objeto não encontrado pelo nome | O `GLTFLoader` tira os pontos: `Punho.R` vira `PunhoR` | Usar o nome sem pontos e imprimir a hierarquia ao carregar |
| Uma malha chega como várias | Cada material vira uma parte | Juntar materiais ou tratar todas as partes |
| O corpo vira um borrão gigante | Exportando só ossos de deformação, um osso ficou fora da cena | No gerador, pendurar os nós soltos de volta no rig |
| Manchas escuras nos dedos enquanto abrem | A compressão cortou em 1 a variação das normais (para onde a pele aponta) de cada forma | Não levar essas normais no arquivo: `export_morph_normal=False`, e o gerador as tira. Ao carregar, refazê-las da posição de cada forma |
| O personagem some perto da borda | A caixa da malha é a da pose de descanso | `frustumCulled = false` nas malhas com esqueleto |
| Peça no tamanho ou no lugar errado | A compressão guarda números inteiros e põe a escala no nó, mas o código usa a geometria crua | Aplicar a matriz do nó, ou só arredondar os números e manter 32 bits |
| A animação sai sem o giro, e as medidas passam | O modo de rotação mudou depois; as chaves de quaternion ficaram sem efeito | Ler de volta a linha do tempo num quadro do meio |
| O objeto muda de tamanho no site | A lente do site não é a da câmera do Blender | Exportar a câmera e compensar o efeito de lente |
| O crédito do autor some do arquivo | O Blender não leva os extras do original | Regravar em `asset.extras` no gerador |

## De onde veio (notas do projeto de origem)

[[Do Blender ao site]], [[rigging-conventions]] (nomes e medidas de multidão), [[Desempenho]], [[Roteiro da entrada]] (a exportação da cabeça e das mãos) e [[Refino da queda]].

Ver também: [[Ferramentas do computador]], [[Física e corpo solto]], [[Desempenho na web 3D]] e [[three.js e WebGPU]].
