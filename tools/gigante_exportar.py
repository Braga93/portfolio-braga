# Pílulas, E5 · A luz e o ar, passo 1 (docs/portfolio/pilulas/Roteiro da entrada.md): o gigante da entrada, como
# ficou aprovado na E4, num glTF para o site. Lê material/pilulas/modelo/gigante-entrada.blend (o que
# tools/gigante_entrada.py grava; este script não salva nada nele) e grava o glTF cru, sem compressão.
# A compressão é de tools/gerar_gigante.mjs, que escreve public/pilulas/gigante.glb.
#
# Rodar:
#   D:/blender/blender.exe -b material/pilulas/modelo/gigante-entrada.blend --python-exit-code 1
#       -P tools/gigante_exportar.py -- [saída.glb] [mapa=1]
# Sem saída: material/pilulas/modelo/gigante-cru.glb. Leva cerca de meio minuto, quase todo nas sombras.
#
# O que vai, e como:
# - A cabeça (Cabeca, Cabelo e as peças dos óculos) está presa inteira ao osso "cabeca" (peso 1 em todos
#   os pontos). No site não precisa de esqueleto: as malhas vão paradas, filhas de um nó só,
#   "Cabeca_osso", que leva o giro e o lugar do osso quadro a quadro.
# - Os punhos (Punho.R e Punho.L): a malha fechada, que se abre por chaves de forma (uma por quadro do
#   gesto), viram alvos de forma do glTF. As normais de cada alvo não vão no arquivo (lá elas passavam
#   de 1 e eram cortadas, e os dedos ganhavam manchas escuras): o site as refaz ao carregar. O lugar e o giro de cada punho vão quadro a quadro.
# - As pílulas (Capsula.R e Capsula.L) com a linha clara (Risco.R e Risco.L, filhas delas), quadro a quadro.
# - A câmera da cena (Camera), parada.
# - As sombras assadas de cada ponto ("_AO") e, na mão, as coordenadas de textura do mapa dos vincos
#   (tools/gigante_assar.py, desde 2026-12-21). mapa=1 mede de novo o mapa (depois, tools/gigante_vincos.py).
# Fica de fora o que a entrada não usa: o esqueleto, as mãos abertas (Mao.*) e as pílulas presas a elas
# (Pilula.*). Tudo numa animação só, "entrada", com o tempo zero no quadro 1 (a 24 quadros por
# segundo, o tempo do glTF é o da entrada: 0 a brasa, 2 a cabeça, 5,5 as mãos, 9,5 a oferta, 12 a espera).
import json
import os
import sys

import bpy
from mathutils import Matrix

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
sys.dont_write_bytecode = True
import gigante_assar as assar  # noqa: E402

RAIZ = os.path.dirname(AQUI)
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
MAPA = 'mapa=1' in args
args = [a for a in args if '=' not in a]
SAIDA = os.path.abspath(args[0]) if args else os.path.join(RAIZ, 'material', 'pilulas', 'modelo', 'gigante-cru.glb')

cena = bpy.context.scene
arm = bpy.data.objects['Gigante']
osso = arm.pose.bones['cabeca']
DA_CABECA = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(('Cabeca', 'Cabelo', 'Oculos'))]
for o in DA_CABECA:                            # o que torna a troca do esqueleto pelo nó exata
    assert o.matrix_world == Matrix.Identity(4) and o.parent is None, o.name
    grupo = o.vertex_groups['cabeca'].index
    assert all(any(g.group == grupo and g.weight > 0.9999 for g in v.groups) for v in o.data.vertices), o.name
assert arm.matrix_world == Matrix.Identity(4)

sombras = assar.sombras(DA_CABECA)
assar.vincos(os.path.join(RAIZ, 'material', 'pilulas', 'modelo'), MAPA)

# O nó da cabeça: no repouso, na origem; a cada quadro, o quanto o osso se moveu desde o repouso.
no = bpy.data.objects.new('Cabeca_osso', None)
cena.collection.objects.link(no)
no.rotation_mode = 'QUATERNION'
repouso = arm.data.bones['cabeca'].matrix_local.inverted()
anterior = None
for q in range(cena.frame_start, cena.frame_end + 1):
    cena.frame_set(q)
    lugar, giro, _ = (arm.matrix_world @ osso.matrix @ repouso).decompose()
    if anterior is not None and giro.dot(anterior) < 0:
        giro.negate()                            # o mesmo hemisfério do quadro anterior
    anterior = giro.copy()
    no.location, no.rotation_quaternion = lugar, giro
    no.keyframe_insert('location', frame=q)
    no.keyframe_insert('rotation_quaternion', frame=q)
for o in DA_CABECA:
    for m in [m for m in o.modifiers if m.type == 'ARMATURE']:
        o.modifiers.remove(m)
    o.parent = no                                # o nó está na origem, sem giro, no repouso: nada se move

# Materiais: os punhos são a pele; a linha clara ganha um material só dela.
pele = bpy.data.materials['pele']
for lado in ('R', 'L'):
    bpy.data.objects[f'Punho.{lado}'].data.materials.append(pele)
    risco = bpy.data.objects.get(f'Risco.{lado}')
    if risco and not risco.data.materials:
        risco.data.materials.append(bpy.data.materials.get('risco') or bpy.data.materials.new('risco'))

VAI = [no, *DA_CABECA, bpy.data.objects['Camera']] + [bpy.data.objects[f'{n}.{lado}'] for n in ('Punho', 'Capsula', 'Risco') for lado in ('R', 'L')]
for o in bpy.data.objects:
    o.select_set(o in VAI)
os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
resultado = bpy.ops.export_scene.gltf(
    filepath=SAIDA, export_format='GLB', use_selection=True, export_cameras=True, export_yup=True,
    export_materials='EXPORT', export_image_format='NONE', export_texcoords=True, export_attributes=True, export_normals=True,
    export_animations=True, export_animation_mode='SCENE', export_anim_scene_split_object=False,
    export_nla_strips_merged_animation_name='entrada', export_frame_range=True, export_frame_step=1,
    export_force_sampling=True, export_anim_slide_to_zero=True, export_optimize_animation_size=True,
    export_morph=True, export_morph_normal=False, export_morph_animation=True, export_skins=False, export_extras=False)
assert resultado == {'FINISHED'}, resultado
print('@@JSON@@' + json.dumps(dict(saida=SAIDA, sombras=sombras, bytes=os.path.getsize(SAIDA), objetos=[o.name for o in VAI],
                                   quadros=[cena.frame_start, cena.frame_end], qps=cena.render.fps)))
