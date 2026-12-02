# B7 v2: vistas de avaliação dos bonecos (Etapa B em diante).
#
# Para cada figura: frente alinhada com a referência (câmera ortográfica no
# mesmo enquadramento da imagem do Braga, para medir a silhueta pixel a
# pixel), frente, lado, costas e três quartos em perspectiva, e as mesmas
# com o aramado (wireframe) por cima. Por fim, os dois lado a lado.
# Fundo transparente; a folha (bonecos_v2_folha.py) põe o fundo.
#
#   D:/blender/blender.exe -b <arquivo.blend> -P tools/bonecos_v2_vistas.py -- <pasta de saída>

import math
import os
import sys

import bpy
from mathutils import Vector

SAIDA = sys.argv[sys.argv.index('--') + 1]
os.makedirs(SAIDA, exist_ok=True)
cena = bpy.context.scene
FIGURAS = [c.name.replace('v2-', '') for c in bpy.data.collections if c.name.startswith('v2-')]

# Enquadramento das referências: 707 x 795 px; o boneco vai de y = 41 (topo)
# a y = 758 (sola), centrado em x = 395.
REF_W, REF_H, REF_TOPO, REF_BASE, REF_CX = 707, 795, 41, 758, 395
ALTURA = 1.85


def motor():
    for nome in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            cena.render.engine = nome
            return
        except TypeError:
            continue


def luzes():
    mundo = bpy.data.worlds.new('v2-mundo')
    mundo.use_nodes = True
    mundo.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.04, 0.03, 1)
    mundo.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
    cena.world = mundo

    def luz(nome, tipo, energia, pos, alvo, tam=1.0, cor=(1, 1, 1)):
        d = bpy.data.lights.new(nome, tipo)
        d.energy = energia
        d.color = cor
        if tipo == 'AREA':
            d.size = tam
        o = bpy.data.objects.new(nome, d)
        cena.collection.objects.link(o)
        o.location = pos
        o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        return o

    luz('chave', 'AREA', 260, (-2.2, -3.0, 3.2), (0, 0, 1.1), 2.0, (1.0, 0.95, 0.9))
    luz('preenche', 'AREA', 60, (2.8, -2.4, 1.6), (0, 0, 1.0), 3.0, (0.85, 0.9, 1.0))
    luz('recorte', 'AREA', 320, (1.2, 3.0, 2.8), (0, 0, 1.2), 1.5)


def camera(nome, pos, alvo, lente=70, orto=None):
    d = bpy.data.cameras.new(nome)
    if orto:
        d.type = 'ORTHO'
        d.ortho_scale = orto
    else:
        d.lens = lente
    o = bpy.data.objects.new(nome, d)
    cena.collection.objects.link(o)
    o.location = pos
    o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    return o


def mostrar(figuras, deslocar=None):
    for c in bpy.data.collections:
        if c.name.startswith('v2-'):
            fig = c.name.replace('v2-', '')
            c.hide_render = fig not in figuras
            raiz = bpy.data.objects.get(f'v2-{fig}-raiz')
            if raiz:
                raiz.location.x = (deslocar or {}).get(fig, 0.0)


def aramado(ligar):
    mat = bpy.data.materials.get('v2-aramado')
    if not mat:
        mat = bpy.data.materials.new('v2-aramado')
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
        for m in list(c.modifiers):
            c.modifiers.remove(m)
        w = c.modifiers.new('aramado', 'WIREFRAME')
        w.thickness = 0.0016
        w.use_replace = True
        w.use_even_offset = False
        c.data = o.data.copy()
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
    motor()
    cena.render.film_transparent = True
    cena.render.resolution_percentage = 100
    try:
        cena.eevee.taa_render_samples = 32
    except AttributeError:
        pass
    luzes()
    esc = ALTURA / (REF_BASE - REF_TOPO)
    orto = REF_H * esc
    cx = (REF_W / 2 - REF_CX) * esc
    cz = (REF_BASE - REF_H / 2) * esc
    cam_ref = camera('cam-ref', (cx, -10, cz), (cx, 0, cz), orto=orto)
    vistas = {
        'frente': ((0, -6.2, 1.0), (0, 0, 0.93)),
        'lado': ((6.2, 0, 1.0), (0, 0, 0.93)),
        'costas': ((0, 6.2, 1.0), (0, 0, 0.93)),
        'tres-quartos': ((-4.0, -4.7, 1.25), (0, 0, 0.93)),
        'rosto': ((-0.55, -1.25, 1.78), (0, 0, 1.72)),
    }
    cams = {n: camera(f'cam-{n}', p, a, 30 if n != 'rosto' else 70) for n, (p, a) in vistas.items()}
    cams['frente'].data.lens = cams['lado'].data.lens = cams['costas'].data.lens = cams['tres-quartos'].data.lens = 100
    for fig in FIGURAS:
        mostrar([fig])
        aramado(False)
        render(cam_ref, f'{fig}-ref.png', REF_W, REF_H)
        for n, c in cams.items():
            render(c, f'{fig}-{n}.png', 560 if n != 'rosto' else 700, 800 if n != 'rosto' else 700)
        aramado(True)
        for n in ('frente', 'lado', 'tres-quartos', 'rosto'):
            render(cams[n], f'{fig}-{n}-aramado.png', 560 if n != 'rosto' else 700, 800 if n != 'rosto' else 700)
        aramado(False)
    if len(FIGURAS) > 1:
        mostrar(FIGURAS, {'escolhido': -0.42, 'clone': 0.42})
        dupla = camera('cam-dupla', (0, -7.4, 1.0), (0, 0, 0.93), 95)
        render(dupla, 'dupla-frente.png', 900, 800)
        dupla34 = camera('cam-dupla34', (-4.6, -5.8, 1.3), (0, 0, 0.93), 95)
        render(dupla34, 'dupla-tres-quartos.png', 900, 800)
        mostrar(FIGURAS)


principal()
