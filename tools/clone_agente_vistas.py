# Clone (modelo "Low Poly Male Character", alicewithalex, CC BY 4.0):
# importa um GLB e renderiza frente, três quartos, lado e costas, mais uma
# vista por material (cada material sozinho em destaque), para ver o que cada
# um cobre.
#   D:/blender/blender.exe -b --factory-startup -P tools/clone_agente_vistas.py -- <arquivo.glb> <pasta de saída> [prefixo] [--materiais]

import os
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
GLB, SAIDA = args[0], args[1]
PREFIXO = args[2] if len(args) > 2 and not args[2].startswith('--') else 'clone'
POR_MATERIAL = '--materiais' in args
os.makedirs(SAIDA, exist_ok=True)
cena = bpy.context.scene

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=GLB)
# o importador cria uma Icosphere como forma dos ossos: não é parte do boneco
for o in [o for o in bpy.data.objects if o.type == 'MESH' and not any(o.data.materials)]:
    bpy.data.objects.remove(o)
malhas = [o for o in bpy.data.objects if o.type == 'MESH']
bpy.context.view_layer.update()
pts = [o.matrix_world @ Vector(c) for o in malhas for c in o.bound_box]
lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
centro = (lo + hi) / 2
altura = hi.z - lo.z
print('LIMITES', tuple(round(v, 4) for v in lo), tuple(round(v, 4) for v in hi), 'altura', round(altura, 4))
for o in malhas:
    print('MALHA', o.name, len(o.data.vertices), 'v', sum(len(p.vertices) - 2 for p in o.data.polygons), 'tri',
          [m.name for m in o.data.materials if m])

for nome in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
    try:
        cena.render.engine = nome
        break
    except TypeError:
        continue
cena.render.film_transparent = False
mundo = bpy.data.worlds.new('mundo')
mundo.use_nodes = True
mundo.node_tree.nodes['Background'].inputs['Color'].default_value = (0.16, 0.16, 0.18, 1)
cena.world = mundo
alvo = centro.copy()
# sóis: a força não depende da escala do modelo (o GLB não vem em metros)
for nome, energia, pos, tam in (('chave', 3.2, (-2.2, -3.0, 2.6), 2.0), ('preenche', 1.0, (2.8, -2.4, 1.4), 3.0),
                                ('recorte', 2.6, (1.2, 3.0, 2.6), 1.5)):
    d = bpy.data.lights.new(nome, 'SUN')
    d.energy, d.angle = energia, 0.2
    o = bpy.data.objects.new(nome, d)
    cena.collection.objects.link(o)
    o.location = centro + Vector(pos) * altura / 1.8
    o.rotation_euler = (alvo - o.location).to_track_quat('-Z', 'Y').to_euler()


def camera(nome, direcao):
    d = bpy.data.cameras.new(nome)
    d.type, d.ortho_scale = 'ORTHO', max(altura * 1.12, (hi.x - lo.x) * 1.05 * 900 / 600)
    d.clip_end = altura * 10
    o = bpy.data.objects.new(nome, d)
    cena.collection.objects.link(o)
    o.location = centro + Vector(direcao).normalized() * altura * 3
    o.rotation_euler = (centro - o.location).to_track_quat('-Z', 'Y').to_euler()
    return o


def render(cam, arquivo, w=600, h=900):
    cena.camera = cam
    cena.render.resolution_x, cena.render.resolution_y = w, h
    cena.render.filepath = os.path.join(SAIDA, arquivo)
    bpy.ops.render.render(write_still=True)
    print('PNG', arquivo)


vistas = {'frente': (0, -1, 0), 'tres-quartos': (-1, -1.2, 0.15), 'lado': (1, 0, 0), 'costas': (0, 1, 0)}
cams = {n: camera(n, d) for n, d in vistas.items()}
for n, c in cams.items():
    render(c, f'{PREFIXO}-{n}.png')
# rosto de perto
d = bpy.data.cameras.new('rosto')
d.type, d.ortho_scale = 'ORTHO', altura * 0.22
d.clip_end = altura * 10
rosto = bpy.data.objects.new('rosto', d)
cena.collection.objects.link(rosto)
cabeca_z = hi.z - altura * 0.08
rosto.location = Vector((centro.x, centro.y, cabeca_z)) + Vector((-0.5, -1, 0)).normalized() * altura * 3
rosto.rotation_euler = (Vector((centro.x, centro.y, cabeca_z)) - rosto.location).to_track_quat('-Z', 'Y').to_euler()
render(rosto, f'{PREFIXO}-rosto.png', 600, 600)


def perto(nome, alvo, escala, direcao):
    d = bpy.data.cameras.new(nome)
    d.type, d.ortho_scale, d.clip_end = 'ORTHO', escala, altura * 10
    o = bpy.data.objects.new(nome, d)
    cena.collection.objects.link(o)
    o.location = alvo + Vector(direcao).normalized() * altura * 3
    o.rotation_euler = (alvo - o.location).to_track_quat('-Z', 'Y').to_euler()
    return o


# pés e mão direita (lado -X) de perto: as bordas do sapato e do punho
render(perto('pes', Vector((centro.x, centro.y, lo.z + altura * 0.07)), altura * 0.3, (-0.6, -1, 0.35)),
       f'{PREFIXO}-pes.png', 600, 600)
render(perto('mao', Vector((lo.x + altura * 0.12, centro.y, hi.z - altura * 0.205)), altura * 0.28, (-0.2, -1, 0.3)),
       f'{PREFIXO}-mao.png', 600, 600)

if POR_MATERIAL:
    destaque = bpy.data.materials.new('destaque')
    destaque.use_nodes = True
    b = destaque.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (1.0, 0.25, 0.05, 1)
    apagado = bpy.data.materials.new('apagado')
    apagado.use_nodes = True
    apagado.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.5, 0.5, 0.5, 1)
    originais = {o.name: [s.material for s in o.material_slots] for o in malhas}
    for mat in sorted({m.name for ms in originais.values() for m in ms if m}):
        for o in malhas:
            for i, s in enumerate(o.material_slots):
                s.link = 'OBJECT'
                s.material = destaque if originais[o.name][i] and originais[o.name][i].name == mat else apagado
        render(cams['frente'], f'{PREFIXO}-mat-{mat}-frente.png', 400, 600)
        render(cams['costas'], f'{PREFIXO}-mat-{mat}-costas.png', 400, 600)
