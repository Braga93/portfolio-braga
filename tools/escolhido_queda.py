# O protagonista na queda, reutilizável (fase 3): carregar o rig Rigify da
# cópia limpa, a pose mole de costas, a física do vento nos membros (pêndulos
# amortecidos com rajadas lentas, com aquecimento) e a luz verde fraca do
# peito. Veio de tools/conceito_adao.py (fase 2); os números são os mesmos.
# Importado por scripts rodando no Blender.

import math
import os
import random

import bpy
from mathutils import Vector

FPS = 30
g = math.radians

# Deitado no ar ao longo de +y (cabeça para +y), face para cima (+z). O ar da
# queda vem de baixo (-z) e empurra para cima o que está solto: os braços para
# a frente do corpo, a cabeça para trás, as pernas a tremular.
POSE_BASE = {
    'spine_fk.001': (-6, 0, 0), 'spine_fk.002': (-8, 0, 0),
    'neck': (-25, 0, 8), 'head': (-30, 0, 10),
    'upper_arm_fk.R': (70, 10, -20), 'forearm_fk.R': (35, 0, 0), 'hand_fk.R': (20, 0, 10),
    'upper_arm_fk.L': (25, -10, 35), 'forearm_fk.L': (30, 0, 0), 'hand_fk.L': (15, 0, 0),
    'thigh_fk.L': (35, 0, 8), 'shin_fk.L': (45, 0, 0), 'thigh_fk.R': (20, 0, -6), 'shin_fk.R': (55, 0, 0),
    'foot_fk.L': (20, 0, 0), 'foot_fk.R': (25, 0, 0),
}
# A física de cada membro solto: (período em s, amortecimento, quanto o vento
# empurra em graus, amplitude das rajadas em graus); o eixo é o X do controle.
VENTO = {
    'upper_arm_fk.R': (2.0, 0.35, 10, 5), 'forearm_fk.R': (1.2, 0.3, 12, 7), 'hand_fk.R': (0.7, 0.3, 8, 9),
    'upper_arm_fk.L': (2.2, 0.35, 8, 4), 'forearm_fk.L': (1.3, 0.3, 14, 7), 'hand_fk.L': (0.75, 0.3, 8, 9),
    'neck': (1.6, 0.4, 4, 3), 'head': (1.4, 0.35, 6, 4),
    'thigh_fk.L': (2.6, 0.4, 5, 3), 'shin_fk.L': (1.5, 0.35, 8, 5), 'foot_fk.L': (0.8, 0.3, 6, 7),
    'thigh_fk.R': (2.8, 0.4, 5, 3), 'shin_fk.R': (1.6, 0.35, 8, 5), 'foot_fk.R': (0.85, 0.3, 6, 7),
}


def carregar(raiz, lugar=(0, -0.9, 0)):
    """Traz RIG_esc-pele e as malhas esc-* de material/blender/escolhido-rig.blend,
    deita o corpo e liga o FK. Devolve o rig."""
    cena = bpy.context.scene
    caminho = os.path.join(raiz, 'material', 'blender', 'escolhido-rig.blend')
    with bpy.data.libraries.load(caminho, link=False) as (src, dst):
        dst.objects = [n for n in src.objects if n == 'RIG_esc-pele' or n.startswith('esc-')]
    for o in dst.objects:
        if o is not None:
            cena.collection.objects.link(o)
    ele = bpy.data.objects['RIG_esc-pele']
    for b in ('upper_arm_parent.L', 'upper_arm_parent.R', 'thigh_parent.L', 'thigh_parent.R'):
        ele.pose.bones[b]['IK_FK'] = 1.0
    ele.rotation_mode = 'XYZ'
    ele.rotation_euler = (g(-90), 0, 0)
    ele.location = lugar
    return ele


def simular_vento(fim, semente=5):
    """Para cada membro, um pêndulo amortecido com equilíbrio deslocado pelo
    vento e rajadas lentas (ruído filtrado), com 3 s de aquecimento para começar
    no equilíbrio. Devolve {osso: [ângulo por quadro]}."""
    rnd = random.Random(semente)
    dt = 1.0 / FPS
    saida = {}
    for osso, (periodo, zeta, empurra, rajada) in VENTO.items():
        w0 = 2 * math.pi / periodo
        ang, vel, gust = float(empurra), 0.0, 0.0
        serie = []
        tau = rnd.uniform(0.6, 1.2)
        for f in range(-3 * FPS, fim + 1):
            gust += (-gust / tau + rnd.gauss(0, rajada) / math.sqrt(tau)) * dt
            alvo = empurra + gust
            acel = -w0 * w0 * (ang - alvo) - 2 * zeta * w0 * vel
            vel += acel * dt
            ang += vel * dt
            if f >= 0:
                serie.append(ang)
        saida[osso] = serie
    return saida


def animar(ele, fim, semente=5):
    """Grava a pose mole com o vento em todos os quadros e a deriva lenta do
    corpo inteiro (±3°, períodos de 7 e 11 s)."""
    pb = ele.pose.bones
    for b in pb:
        b.rotation_mode = 'XYZ'
    vento = simular_vento(fim, semente)
    for f in range(fim + 1):
        for osso, (x, y, z) in POSE_BASE.items():
            dx = vento.get(osso, [0] * (fim + 1))[f]
            pb[osso].rotation_euler = (g(x + dx), g(y), g(z))
            pb[osso].keyframe_insert('rotation_euler', frame=f)
        ele.rotation_euler = (g(-90 + 3 * math.sin(2 * math.pi * f / (7 * FPS))), g(2.5 * math.sin(2 * math.pi * f / (11 * FPS) + 1)), 0)
        ele.keyframe_insert('rotation_euler', frame=f)
    print('ELE animado: vento em', len(vento), 'membros, até o quadro', fim)


def luz_do_peito(ele, energia=14.0):
    """A luz verde fraca presa ao peito e a esfera que a mostra."""
    cena = bpy.context.scene
    ld = bpy.data.lights.new('luz-peito', 'POINT')
    ld.color, ld.energy, ld.shadow_soft_size = (0.35, 1.0, 0.45), energia, 0.25
    luz = bpy.data.objects.new('luz-peito', ld)
    cena.collection.objects.link(luz)
    luz.parent = ele
    luz.parent_type = 'BONE'
    luz.parent_bone = 'chest'
    luz.location = (0, 0.12, 0.1)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=0.055)
    brilho = bpy.context.active_object
    brilho.name = 'brilho-peito'
    mb = bpy.data.materials.new('brilho-verde')
    mb.use_nodes = True
    nb = mb.node_tree.nodes['Principled BSDF']
    nb.inputs['Base Color'].default_value = (0.1, 0.6, 0.2, 1)
    nb.inputs['Emission Color'].default_value = (0.3, 1.0, 0.4, 1)
    nb.inputs['Emission Strength'].default_value = 2.2
    brilho.data.materials.append(mb)
    brilho.parent = ele
    brilho.parent_type = 'BONE'
    brilho.parent_bone = 'chest'
    brilho.location = (0, 0.12, 0.09)
    return luz, brilho


# Pontos do corpo dele, no mundo, num quadro: alvos para as mãos dos clones.
PONTOS = {
    'mao_R': ('hand_fk.R', 'tail'), 'mao_L': ('hand_fk.L', 'tail'),
    'ombro_R': ('upper_arm_fk.R', 'head'), 'ombro_L': ('upper_arm_fk.L', 'head'),
    'peito': ('chest', 'head'), 'barriga': ('spine_fk.002', 'head'),
    'joelho_R': ('shin_fk.R', 'head'), 'joelho_L': ('shin_fk.L', 'head'),
    'pe_R': ('foot_fk.R', 'head'), 'pe_L': ('foot_fk.L', 'head'),
    'cabeca': ('head', 'tail'),
}


def ponto(ele, nome, quadro):
    bpy.context.scene.frame_set(quadro)
    bpy.context.view_layer.update()
    osso, ponta = PONTOS[nome]
    return ele.matrix_world @ getattr(ele.pose.bones[osso], ponta)
