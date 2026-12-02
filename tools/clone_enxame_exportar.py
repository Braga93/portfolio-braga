# Grava o ensaio da massa viva (material/blender/clone-massa-ensaio.blend,
# feito por tools/clone_massa_ensaio.py) num GLB para o site:
# - a CASCA: os clones com esqueleto ("clone-NN"), uma animação por clone,
#   com tudo o que o Blender calculou quadro a quadro (as faixas do NLA
#   misturadas, a posição e o giro de cada um);
# - o MIOLO: os corpos de dentro ("miolo-NN") viram vazios animados (só a
#   posição e o giro), e UMA malha parada na pose do mergulho, com a pele já
#   aplicada ("miolo-corpo-*"): no site, instâncias dessa malha seguem os
#   vazios (140 esqueletos não cabem no site; 60 cabem).
# A posição vai em relação ao escolhido provisório: no site, o enxame segue o
# escolhido de lá. Depois, tools/gerar_enxame.mjs comprime o arquivo.
#
#   D:/blender/blender.exe -b material/blender/clone-massa-ensaio.blend -P tools/clone_enxame_exportar.py -- <saída.glb>

import sys

import bpy

saida = sys.argv[sys.argv.index('--') + 1]
cena = bpy.context.scene
esc = bpy.data.objects['escolhido-provisorio']
casca = sorted([o for o in bpy.data.objects if o.type == 'ARMATURE' and o.name.startswith('clone-')], key=lambda o: o.name)
miolo = sorted([o for o in bpy.data.objects if o.type == 'ARMATURE' and o.name.startswith('miolo-')], key=lambda o: o.name)

# As fugas do escolhido antes de cada tentativa (as mesmas de
# clone_massa_ensaio.py): ficam fora da posição relativa e vão para os extras
# da cena, para o escolhido do site fugir do mesmo jeito.
T1, T2, T3 = 230, 280, 325
FUGAS = [(T1 + 10, T1 + 20, 0.45), (T2 + 10, T2 + 18, -0.5), (T3 + 10, T3 + 18, 0.2)]


def suave(a, b, f):
    t = min(max((f - a) / (b - a), 0.0), 1.0)
    return t * t * (3 - 2 * t)


def fuga(f):
    return sum(d * suave(a, b, f) for a, b, d in FUGAS)


quadros = list(range(cena.frame_start, cena.frame_end + 1))

# ---- o miolo: uma malha parada na pose (a pele aplicada no quadro 0, no espaço do rig)
cena.frame_set(cena.frame_start)
dg = bpy.context.evaluated_depsgraph_get()
corpo_miolo = []
for filho in miolo[0].children:
    if filho.type != 'MESH':
        continue
    malha = bpy.data.meshes.new_from_object(filho.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    malha.name = 'miolo-corpo-' + filho.data.name
    o = bpy.data.objects.new('miolo-corpo-' + filho.data.name.split('.')[0], malha)
    cena.collection.objects.link(o)
    corpo_miolo.append(o)
print('MIOLO malha parada:', [o.name for o in corpo_miolo], 'vértices', sum(len(o.data.vertices) for o in corpo_miolo))

# ---- posição de cada corpo em relação ao escolhido (sem a fuga), quadro a quadro
rel = {r.name: [] for r in casca + miolo}
rot = {r.name: [] for r in miolo}
for f in quadros:
    cena.frame_set(f)
    e = esc.matrix_world.translation.copy()
    e.x -= fuga(f)
    for r in casca + miolo:
        rel[r.name].append(r.matrix_world.translation - e)
    for r in miolo:
        rot[r.name].append(r.matrix_world.to_quaternion())
for r in casca:
    for k, f in enumerate(quadros):
        r.location = rel[r.name][k]
        r.keyframe_insert('location', frame=f)

# ---- o miolo vira vazios animados; os rigs e as malhas dele saem primeiro,
# para os vazios ficarem com os nomes limpos ("miolo-NN", que o site procura)
nomes_miolo = [r.name for r in miolo]
for r in miolo:
    for c in list(r.children):
        bpy.data.objects.remove(c)
    bpy.data.objects.remove(r)
vazios = []
for nome in nomes_miolo:
    v = bpy.data.objects.new(nome, None)
    assert v.name == nome, v.name
    cena.collection.objects.link(v)
    v.rotation_mode = 'QUATERNION'
    for k, f in enumerate(quadros):
        v.location = rel[nome][k]
        v.rotation_quaternion = rot[nome][k]
        v.keyframe_insert('location', frame=f)
        v.keyframe_insert('rotation_quaternion', frame=f)
    vazios.append(v)

# fora: o escolhido provisório, a luz dele, as câmeras, os sóis e os apoios da câmera
for o in list(bpy.data.objects):
    if o.type in ('CAMERA', 'LIGHT') or o.name.startswith('escolhido') or o.name in ('seg', 'foco'):
        bpy.data.objects.remove(o)

bpy.ops.object.select_all(action='DESELECT')
for r in casca:
    r.select_set(True)
    for c in r.children:
        c.select_set(True)
for o in vazios + corpo_miolo:
    o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=saida,
    use_selection=True,
    export_format='GLB',
    export_animation_mode='SCENE',
    export_force_sampling=True,
    export_frame_range=True,
    export_optimize_animation_size=True,
    export_def_bones=True,
    export_extras=False,
)
print('GLB', saida, len(casca), 'clones com esqueleto,', len(vazios), 'vazios do miolo,', cena.frame_start, '-', cena.frame_end)
# para tools/gerar_enxame.mjs pôr nos extras da cena (em metros do Blender, x)
print('FUGAS', FUGAS, 'FPS', cena.render.fps)
