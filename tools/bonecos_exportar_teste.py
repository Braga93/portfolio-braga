# B7: exportação de TESTE dos bonecos para GLB (pasta bonecos/glb).
# Não é a exportação final da etapa 6: os materiais ainda são procedurais e o
# GLB só leva a cor base de cada um (sem os poros, as ondas de tom e o brilho).
#
#   D:/blender/blender.exe -b material/blender/b7-bonecos-etapa5.blend -P tools/bonecos_exportar_teste.py -- repouso <pasta>
#   D:/blender/blender.exe -b material/blender/b7-bonecos-etapa5-anima.blend -P tools/bonecos_exportar_teste.py -- queda <pasta>

import os
import sys

import bpy

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
MODO = ARGS[0] if ARGS else 'repouso'
PASTA = ARGS[1] if len(ARGS) > 1 else os.path.join(os.path.dirname(bpy.data.filepath), '..', '..', 'bonecos', 'glb')
os.makedirs(PASTA, exist_ok=True)


def selecionar(nomes):
    bpy.ops.object.mode_set(mode='OBJECT') if bpy.context.object and bpy.context.object.mode != 'OBJECT' else None
    for o in bpy.data.objects:
        o.select_set(False)
    for n in nomes:
        o = bpy.data.objects[n]
        o.hide_set(False)
        o.hide_viewport = False
        o.select_set(True)
    bpy.context.view_layer.objects.active = bpy.data.objects[nomes[0]]


def exportar(arquivo, nomes, animado):
    selecionar(nomes)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(PASTA, arquivo),
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_all_influences=False,
        export_def_bones=True,
        export_animations=animado,
        export_animation_mode='SCENE' if animado else 'ACTIONS',
        export_anim_scene_split_object=False,
        export_force_sampling=True,
        export_optimize_animation_size=False,
        export_materials='EXPORT',
        export_extras=False,
        export_cameras=False,
        export_lights=False,
    )
    print('GLB', arquivo, os.path.getsize(os.path.join(PASTA, arquivo)))


def malhas(esqueleto, sufixo=''):
    return [o.name for o in bpy.data.objects
            if o.type == 'MESH' and o.parent and o.parent.name == esqueleto
            and (o.name.endswith(sufixo) if sufixo else '_LOD' not in o.name)]


if MODO == 'repouso':
    # Pose de descanso (sem ação); os controles IK não vão (só ossos que deformam).
    for e in ('escolhido-esqueleto', 'clone-esqueleto'):
        bpy.data.objects[e].animation_data_clear()
        for pb in bpy.data.objects[e].pose.bones:
            pb.matrix_basis.identity()
    exportar('escolhido-repouso.glb', ['escolhido-esqueleto'] + malhas('escolhido-esqueleto'), False)
    exportar('clone-repouso.glb', ['clone-esqueleto'] + malhas('clone-esqueleto'), False)
    exportar('clone-LOD1.glb', ['clone-esqueleto'] + malhas('clone-esqueleto', '_LOD1'), False)
    exportar('clone-LOD2.glb', ['clone-esqueleto'] + malhas('clone-esqueleto', '_LOD2'), False)
else:
    # A queda de 10 s: ossos assados + o giro do Empty "escolhido-atitude",
    # juntos numa animação só (modo SCENE), 300 quadros a 30 qps.
    exportar('escolhido-queda-10s.glb', ['escolhido-atitude', 'escolhido-esqueleto'] + malhas('escolhido-esqueleto'), True)
