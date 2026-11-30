# Gera public/cidade/bloco.glb a partir do prédio "LOW POLY - ASIAN TOWER BLOCK"
# (Colin.Greenall, CC BY 4.0; material/materiais_novos/predio/), no formato do
# bloco da cidade do original (city-block.glb, lido com a permissão do autor;
# material/medicao/b6-original-dados.md, "Cidade"):
# - uma malha só (prédio e aparelhos de ar; os letreiros ficam de fora, porque
#   saem pela lateral e entrariam no bloco vizinho);
# - deitado: a altura do prédio vai para z (26,8), a fundura para x e a largura
#   para y, de 0 para cima; o meio em x = 0 e z = 0;
# - texturas em webp.
# Rodar: D:\blender\blender.exe -b -P tools/bloco_cidade.py
import bpy, os, mathutils

RAIZ = os.path.join(os.path.dirname(__file__), '..')
ENTRADA = os.path.join(RAIZ, 'material', 'materiais_novos', 'predio', 'low_poly_-_asian_tower_block (1).glb')
SAIDA = os.path.join(RAIZ, 'public', 'cidade', 'bloco.glb')
ALTURA = 26.8015  # o comprimento do bloco do original (z)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ENTRADA)
malhas = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in malhas:
    if 'SIGNS' in o.name:
        bpy.data.objects.remove(o, do_unlink=True)
malhas = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in malhas:
    o.select_set(True)
bpy.context.view_layer.objects.active = malhas[0]
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.join()
bloco = bpy.context.view_layer.objects.active
bloco.name = 'Bloco'
for o in list(bpy.context.scene.objects):
    if o != bloco:
        bpy.data.objects.remove(o, do_unlink=True)

# No Blender, z é o alto e y = −z do glTF. Queremos, no glTF: x ← fundura,
# y ← largura, z ← altura, num giro (sem espelhar), com os lados como no bloco
# do original (conferido pela distribuição dos vértices em x, y e z). No
# Blender: x' = −y, y' = z, z' = −x.
m = mathutils.Matrix(((0, -1, 0, 0), (0, 0, 1, 0), (-1, 0, 0, 0), (0, 0, 0, 1)))
me = bloco.data
me.transform(m)
xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
# Escala: a altura do prédio vira ALTURA; centro em x e em y do Blender (z do
# glTF); o chão do glTF (z do Blender) começa em 0.
k = ALTURA / (max(ys) - min(ys))
me.transform(mathutils.Matrix.Translation((-(max(xs) + min(xs)) / 2, -(max(ys) + min(ys)) / 2, -min(zs))))
me.transform(mathutils.Matrix.Scale(k, 4))
xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
print('BLOCO gl x', round(min(xs), 3), round(max(xs), 3), 'gl y', round(min(zs), 3), round(max(zs), 3), 'gl z', round(-max(ys), 3), round(-min(ys), 3), 'vertices', len(me.vertices))

bpy.ops.export_scene.gltf(
    filepath=SAIDA,
    export_format='GLB',
    export_image_format='WEBP',
    export_yup=True,
    export_apply=True,
    export_tangents=False,
    export_animations=False,
)
print('SALVO', SAIDA, os.path.getsize(SAIDA))
