# B7 v2: vistas de perto das cabeças (Etapa C1): frente, lado, três quartos,
# costas e de baixo, sombreadas e com o aramado; e a frente no mesmo
# enquadramento da referência do Braga, para comparar o rosto.
#   D:/blender/blender.exe -b <arquivo.blend> -P tools/bonecos_v2_vistas_cabeca.py -- <pasta de saída>

import os
import sys

import bpy
from mathutils import Vector

SAIDA = sys.argv[sys.argv.index('--') + 1]
os.makedirs(SAIDA, exist_ok=True)
cena = bpy.context.scene
REF_W, REF_H, REF_TOPO, REF_BASE, REF_CX = 707, 795, 41, 758, 395
ALTURA = 1.85


def preparar():
    for nome in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            cena.render.engine = nome
            break
        except TypeError:
            continue
    cena.render.film_transparent = True
    mundo = bpy.data.worlds.new('v2-mundo-cabeca')
    mundo.use_nodes = True
    mundo.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.04, 0.03, 1)
    cena.world = mundo
    for nome, energia, pos, tam, cor in (('chave', 60, (-0.9, -1.2, 2.4), 0.8, (1, 0.95, 0.9)),
                                         ('preenche', 14, (1.1, -1.0, 1.8), 1.2, (0.85, 0.9, 1)),
                                         ('recorte', 50, (0.5, 1.2, 2.2), 0.6, (1, 1, 1))):
        d = bpy.data.lights.new(nome, 'AREA')
        d.energy, d.size, d.color = energia, tam, cor
        o = bpy.data.objects.new(nome, d)
        cena.collection.objects.link(o)
        o.location = pos
        o.rotation_euler = (Vector((0, 0, 1.72)) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()


def camera(nome, pos, alvo, orto=None, lente=85):
    d = bpy.data.cameras.new(nome)
    if orto:
        d.type, d.ortho_scale = 'ORTHO', orto
    else:
        d.lens = lente
    o = bpy.data.objects.new(nome, d)
    cena.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    return o


def mostrar(fig):
    for c in bpy.data.collections:
        if c.name.startswith('v2-'):
            c.hide_render = c.name != f'v2-{fig}'


def aramado(ligar):
    mat = bpy.data.materials.get('v2-aramado') or bpy.data.materials.new('v2-aramado')
    mat.use_nodes = True
    b = mat.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    b.inputs['Emission Color'].default_value = (0.35, 1.0, 0.45, 1)
    b.inputs['Emission Strength'].default_value = 1.5
    for o in list(bpy.data.objects):
        if o.name.endswith('.aramado'):
            bpy.data.objects.remove(o)
    if not ligar:
        return
    for o in list(bpy.data.objects):
        if o.type != 'MESH' or not o.name.startswith('v2-'):
            continue
        c = o.copy()
        c.name = o.name + '.aramado'
        c.data = o.data.copy()
        for m in list(c.modifiers):
            c.modifiers.remove(m)
        w = c.modifiers.new('aramado', 'WIREFRAME')
        w.thickness, w.use_replace, w.use_even_offset = 0.0004, True, False
        c.data.materials.clear()
        c.data.materials.append(mat)
        for col in o.users_collection:
            col.objects.link(c)
        c.parent = o.parent
        c.matrix_parent_inverse = o.matrix_parent_inverse.copy()


def render(cam, arquivo, w, h):
    cena.camera = cam
    cena.render.resolution_x, cena.render.resolution_y = w, h
    cena.render.filepath = os.path.join(SAIDA, arquivo)
    bpy.ops.render.render(write_still=True)
    print('PNG', arquivo)


def principal():
    preparar()
    alvo = (0, 0, 1.715)
    vistas = {
        'frente': (0, -1.6, 1.73), 'lado': (1.6, 0.0, 1.73), 'tres-quartos': (-1.05, -1.2, 1.76),
        'costas': (0.0, 1.6, 1.76), 'baixo': (-0.5, -1.3, 1.45),
    }
    cams = {n: camera(f'cc-{n}', p, alvo, lente=100) for n, p in vistas.items()}
    esc = ALTURA / (REF_BASE - REF_TOPO)
    cx = (REF_W / 2 - REF_CX) * esc
    cz = (REF_BASE - REF_H / 2) * esc
    cam_ref = camera('cc-ref', (cx, -10, cz), (cx, 0, cz), orto=REF_H * esc)
    for fig in [c.name.replace('v2-', '') for c in bpy.data.collections if c.name.startswith('v2-')]:
        mostrar(fig)
        aramado(False)
        render(cam_ref, f'{fig}-ref.png', REF_W * 4, REF_H * 4)
        for n, c in cams.items():
            render(c, f'{fig}-cabeca-{n}.png', 640, 640)
        aramado(True)
        for n in ('frente', 'lado', 'tres-quartos'):
            render(cams[n], f'{fig}-cabeca-{n}-aramado.png', 640, 640)
        aramado(False)


principal()
