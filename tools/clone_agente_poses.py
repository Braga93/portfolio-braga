# Clone: poses-chave do ciclo de caça (aba "Coreografia dos clones" do doc B7).
#
# Lê o rig limpo (clone-agente-rig.glb, importado do zero: também testa o GLB)
# e monta cada pose apontando os ossos para direções do mundo, do tronco para
# as pontas. Assim a pose se descreve como no plano ("o braço aponta para o
# alvo", "a perna sobe atrás do corpo") e não depende do eixo de cada osso.
#
# Convenção da pose: o mundo é o da queda vista de lado. O alvo (o escolhido)
# fica ABAIXO do clone (-Z); o ar da queda bate de baixo para cima (+Z).
# O clone mergulha de cabeça: a cabeça aponta para baixo (-Z).
#
#   D:/blender/blender.exe -b --factory-startup -P tools/clone_agente_poses.py -- <rig.glb> <pasta> [pose ...]

import math
import os
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

GLB, SAIDA, SO = None, None, []  # definidos em principal() (ou por quem importa este módulo)
cena = bpy.context.scene


def V(x, y, z):
    return Vector((x, y, z)).normalized()


# ------------------------------------------------------------------ poses
# Cada pose: rotação do corpo inteiro (graus em X, Y, Z aplicados à raiz) e
# direções do mundo para os ossos, depois da rotação do corpo. Ossos não
# citados ficam como no descanso (relativos ao pai). Dedos: 'mao_<l|r>' =
# quanto fecham (0 aberta, 1 punho) e quanto abrem em leque.
# O corpo de pé olha para -Y; deitado de cabeça para baixo (mergulho), o
# peito fica para -Y e a cabeça para -Z.
POSES = {
    # Teste do rig: de pé, braço esquerdo para baixo e à frente, direito
    # dobrado, cabeça virada.
    'teste': {
        'corpo': (0, 0, 0),
        'ossos': {'UpArm.L_08': V(0.3, -0.5, -0.8), 'LowArm.L_09': V(0.1, -1, -0.3),
                  'UpArm.R_022': V(-1, 0, -0.6), 'LowArm.R_023': V(-0.2, -1, 0.6),
                  'UpLeg.R_040': V(-0.1, -0.5, -1), 'LowLeg.R_041': V(-0.05, 0.3, -1)},
        'cabeca': (0, 25, 0),
        'maos': {'l': (0.0, 1.0), 'r': (1.0, 0.0)},
    },
    # ------------------------------------------------ o ciclo de caça
    # Direções no quadro do CORPO: de pé, peito para -Y, esquerda +X, e o alvo
    # "acima da cabeça" (+Z do corpo). 'corpo' vira o boneco de cabeça para
    # baixo no mundo. O ar vem do alvo (da cabeça) para os pés: o que não faz
    # força vai para -Z do corpo (fica para trás no mergulho).
    '1-mergulho': {
        'corpo': (10, 180, 6),
        'giros': {'Spine_03': (0, 4, 0)},
        'ossos': {'Head_06': V(0, 0.45, 1),
                  'UpArm.L_08': V(0.3, 0.2, -1), 'LowArm.L_09': V(0.15, 0.35, -1), 'Palm.L_010': V(0.1, 0.5, -1),
                  'UpArm.R_022': V(-0.25, 0.25, -1), 'LowArm.R_023': V(-0.1, 0.4, -1), 'Palm.R_024': V(-0.1, 0.5, -1),
                  'UpLeg.L_036': V(0.06, 0.12, -1), 'LowLeg.L_037': V(0.04, 0.3, -1), 'Foot.L_038': V(0, 0.25, -1),
                  'UpLeg.R_040': V(-0.05, 0.08, -1), 'LowLeg.R_041': V(-0.03, 0.22, -1), 'Foot.R_042': V(0, 0.2, -1)},
        'maos': {'l': (0.25, 0.15), 'r': (0.3, 0.1)},
        'alvo': (0, -0.2, 3.2),
    },
    '2-mira': {
        'corpo': (14, 180, -4),
        'giros': {'Chest_04': (0, -14, 0)},
        'ossos': {'Head_06': V(-0.1, 0.5, 1),
                  'Arm.R_021': V(-1, 0.1, 0.35),
                  'UpArm.R_022': V(-0.75, 0.45, 0.35), 'LowArm.R_023': V(0.25, -0.35, 1), 'Palm.R_024': V(0.1, -0.4, 1),
                  'UpArm.L_08': V(0.35, 0.25, -1), 'LowArm.L_09': V(0.2, 0.45, -1), 'Palm.L_010': V(0.1, 0.6, -1),
                  'UpLeg.L_036': V(0.08, 0.15, -1), 'LowLeg.L_037': V(0.05, 0.4, -1), 'Foot.L_038': V(0, 0.3, -1),
                  'UpLeg.R_040': V(-0.1, 0.05, -1), 'LowLeg.R_041': V(-0.05, 0.25, -1), 'Foot.R_042': V(0, 0.2, -1)},
        'maos': {'l': (0.3, 0.1), 'r': (0.35, 0.9)},
        'alvo': (-0.15, -0.25, 2.7),
    },
    '3-bote': {
        'corpo': (18, 180, -10),
        'giros': {'Spine_03': (0, -10, 0), 'Chest_04': (0, -18, 0)},
        'ossos': {'Head_06': V(-0.2, 0.35, 1),
                  'Arm.R_021': V(-0.75, 0, 0.7),
                  'UpArm.R_022': V(-0.12, -0.15, 1), 'LowArm.R_023': V(-0.05, -0.18, 1), 'Palm.R_024': V(0, -0.3, 1),
                  'UpArm.L_08': V(0.55, 0.45, -0.75), 'LowArm.L_09': V(0.35, 0.7, -0.6), 'Palm.L_010': V(0.2, 0.8, -0.4),
                  'UpLeg.L_036': V(0.12, -0.25, -1), 'LowLeg.L_037': V(0.06, 0.65, -0.8), 'Foot.L_038': V(0, 0.6, -0.6),
                  'UpLeg.R_040': V(-0.08, 0.15, -1), 'LowLeg.R_041': V(-0.04, 0.3, -1), 'Foot.R_042': V(0, 0.25, -1)},
        'maos': {'l': (0.2, 0.3), 'r': (0.25, 1.0)},
        'alvo': (-0.3, -0.5, 2.55),
    },
    '4-erro': {
        'corpo': (24, 180, -28),
        'giros': {'Spine_03': (0, 12, 0), 'Chest_04': (0, 22, 0)},
        'ossos': {'Head_06': V(-0.35, 0.3, 1),
                  'Arm.R_021': V(-0.8, -0.1, 0.55),
                  'UpArm.R_022': V(0.35, -0.45, 0.85), 'LowArm.R_023': V(0.65, -0.35, 0.65), 'Palm.R_024': V(0.7, -0.2, 0.6),
                  'UpArm.L_08': V(0.85, 0.35, -0.35), 'LowArm.L_09': V(0.7, 0.65, -0.15), 'Palm.L_010': V(0.5, 0.85, 0),
                  'UpLeg.L_036': V(0.2, 0.1, -1), 'LowLeg.L_037': V(0.15, 0.5, -0.9), 'Foot.L_038': V(0.1, 0.5, -0.7),
                  'UpLeg.R_040': V(-0.3, 0.25, -1), 'LowLeg.R_041': V(-0.25, 0.75, -0.65), 'Foot.R_042': V(-0.2, 0.7, -0.4)},
        'maos': {'l': (0.1, 0.8), 'r': (1.0, 0.0)},
        'alvo': (-0.75, -0.35, 2.3),  # ele fugiu para o lado
    },
    '5-reorganizacao': {
        'corpo': (8, 180, -16),
        'giros': {'Chest_04': (0, -8, 0)},
        'ossos': {'Head_06': V(-0.15, 0.5, 1),
                  'UpArm.L_08': V(0.18, 0.15, -1), 'LowArm.L_09': V(0.1, 0.3, -1), 'Palm.L_010': V(0.05, 0.4, -1),
                  'UpArm.R_022': V(-0.2, 0.1, -1), 'LowArm.R_023': V(-0.12, 0.3, -1), 'Palm.R_024': V(-0.05, 0.45, -1),
                  'UpLeg.L_036': V(0.03, 0.08, -1), 'LowLeg.L_037': V(0.02, 0.18, -1), 'Foot.L_038': V(0, 0.15, -1),
                  'UpLeg.R_040': V(-0.03, 0.08, -1), 'LowLeg.R_041': V(-0.02, 0.2, -1), 'Foot.R_042': V(0, 0.15, -1)},
        'maos': {'l': (0.45, 0.0), 'r': (0.5, 0.0)},
        'alvo': (-0.35, -0.2, 3.0),
    },
    '6-nova-tentativa': {
        'corpo': (16, 180, 14),
        'giros': {'Spine_03': (0, 12, 0), 'Chest_04': (0, 20, 0)},
        'ossos': {'Head_06': V(0.2, 0.3, 1),
                  'Arm.L_07': V(0.7, 0, 0.75),
                  'UpArm.L_08': V(0.15, -0.2, 1), 'LowArm.L_09': V(0.08, -0.22, 1), 'Palm.L_010': V(0, -0.35, 1),
                  'Arm.R_021': V(-0.9, 0.1, 0.4),
                  'UpArm.R_022': V(-0.7, 0.4, 0.4), 'LowArm.R_023': V(0.2, -0.3, 1), 'Palm.R_024': V(0.1, -0.4, 1),
                  'UpLeg.L_036': V(0.05, 0.12, -1), 'LowLeg.L_037': V(0.03, 0.25, -1), 'Foot.L_038': V(0, 0.2, -1),
                  'UpLeg.R_040': V(-0.15, -0.2, -1), 'LowLeg.R_041': V(-0.08, 0.6, -0.8), 'Foot.R_042': V(0, 0.55, -0.6)},
        'maos': {'l': (0.2, 1.0), 'r': (0.35, 0.8)},
        'alvo': (0.25, -0.45, 2.45),  # mais perto que no bote
    },
    '7-agarre': {
        'corpo': (20, 180, 6),
        'giros': {'Chest_04': (0, -10, 0)},
        'ossos': {'Head_06': V(-0.05, 0.4, 1),
                  'Arm.R_021': V(-0.7, 0, 0.7), 'Arm.L_07': V(0.75, 0, 0.6),
                  'UpArm.R_022': V(-0.15, -0.3, 1), 'LowArm.R_023': V(0.05, -0.5, 0.85), 'Palm.R_024': V(0.05, -0.55, 0.8),
                  'UpArm.L_08': V(0.15, -0.25, 1), 'LowArm.L_09': V(-0.05, -0.3, 1), 'Palm.L_010': V(-0.05, -0.4, 1),
                  'UpLeg.L_036': V(0.15, 0.35, -1), 'LowLeg.L_037': V(0.1, 0.9, -0.3), 'Foot.L_038': V(0.05, 0.8, 0),
                  'UpLeg.R_040': V(-0.1, 0.25, -1), 'LowLeg.R_041': V(-0.05, 0.8, -0.5), 'Foot.R_042': V(0, 0.7, -0.2)},
        'maos': {'l': (0.3, 0.9), 'r': (0.9, 0.0)},
        'alvo': (0.0, -0.55, 2.2),  # a mão direita fechou nele
    },
    '8-segura': {
        'corpo': (12, 180, -8),
        'giros': {'Chest_04': (0, 12, 0)},
        'ossos': {'Head_06': V(-0.25, 0.4, 1),
                  'Arm.L_07': V(0.75, 0, 0.6),
                  'UpArm.L_08': V(0.3, -0.3, 0.9), 'LowArm.L_09': V(-0.15, -0.35, 0.9), 'Palm.L_010': V(-0.2, -0.3, 0.9),
                  'Arm.R_021': V(-0.8, 0, 0.55),
                  'UpArm.R_022': V(-0.55, -0.3, 0.8), 'LowArm.R_023': V(-0.45, -0.4, 0.8), 'Palm.R_024': V(-0.4, -0.5, 0.7),
                  'UpLeg.L_036': V(0.08, 0.1, -1), 'LowLeg.L_037': V(0.05, 0.3, -1), 'Foot.L_038': V(0, 0.25, -1),
                  'UpLeg.R_040': V(-0.12, 0.2, -1), 'LowLeg.R_041': V(-0.08, 0.45, -0.9), 'Foot.R_042': V(0, 0.4, -0.8)},
        'maos': {'l': (0.95, 0.0), 'r': (0.25, 1.0)},
        'alvo': (-0.8, -0.6, 2.4),  # a esquerda segura o tornozelo do clone da frente; a direita procura ele
    },
    '9-arremessado': {
        'corpo': (70, 120, 40),
        'mundo': True,  # direções no MUNDO: o ar joga tudo para cima (+Z)
        'giros': {'Spine_03': (0, 25, 0), 'Chest_04': (0, 15, 0)},
        'ossos': {'Head_06': V(0.4, 0.3, 0.6),
                  'UpArm.L_08': V(0.6, 0.3, 0.75), 'LowArm.L_09': V(0.3, 0.6, 0.75), 'Palm.L_010': V(0.1, 0.6, 0.8),
                  'UpArm.R_022': V(-0.7, -0.2, 0.7), 'LowArm.R_023': V(-0.3, -0.5, 0.8), 'Palm.R_024': V(-0.1, -0.5, 0.85),
                  'UpLeg.L_036': V(0.5, 0.4, 0.5), 'LowLeg.L_037': V(0.2, 0.6, 0.75), 'Foot.L_038': V(0.1, 0.3, 0.9),
                  'UpLeg.R_040': V(-0.2, -0.6, 0.6), 'LowLeg.R_041': V(-0.4, -0.2, 0.85), 'Foot.R_042': V(-0.3, 0, 0.95)},
        'maos': {'l': (0.1, 1.0), 'r': (0.2, 0.7)},
        'alvo': None,
    },
    # Teste das mãos: braços em T, esquerda em punho, direita meio fechada.
    'teste-maos': {
        'corpo': (0, 0, 0),
        'ossos': {},
        'maos': {'l': (1.0, 0.0), 'r': (0.5, 0.6)},
        'perto': ['Palm.L_010', 'Palm.R_024'],
    },
}

CADEIA = ['Base_02', 'Spine_03', 'Chest_04', 'Neck_05', 'Head_06',
          'Arm.L_07', 'UpArm.L_08', 'LowArm.L_09', 'Palm.L_010',
          'Arm.R_021', 'UpArm.R_022', 'LowArm.R_023', 'Palm.R_024',
          'Pelvis_035', 'UpLeg.L_036', 'LowLeg.L_037', 'Foot.L_038', 'Toe.L_039',
          'UpLeg.R_040', 'LowLeg.R_041', 'Foot.R_042', 'Toe.R_043']


def carregar(glb=None):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=glb or GLB)
    for o in [o for o in bpy.data.objects if o.type == 'MESH' and not any(o.data.materials)]:
        bpy.data.objects.remove(o)
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    for pb in rig.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    return rig


def zerar(rig):
    for pb in rig.pose.bones:
        pb.location = (0, 0, 0)
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.scale = (1, 1, 1)
    rig.rotation_mode = 'XYZ'
    rig.rotation_euler = (0, 0, 0)
    rig.location = (0, 0, 0)
    bpy.context.view_layer.update()


def mundo(rig, pb):
    return rig.matrix_world @ pb.matrix


def apontar(rig, nome, direcao):
    pb = rig.pose.bones[nome]
    bpy.context.view_layer.update()
    M = mundo(rig, pb)
    atual = (M.to_3x3() @ Vector((0, 1, 0))).normalized()
    q = atual.rotation_difference(direcao)
    novo = Matrix.Translation(M.translation) @ q.to_matrix().to_4x4() @ M.to_3x3().normalized().to_4x4()
    pb.matrix = rig.matrix_world.inverted() @ novo
    bpy.context.view_layer.update()


def girar_local(rig, nome, graus_xyz):
    pb = rig.pose.bones[nome]
    q = Quaternion((1, 0, 0), math.radians(graus_xyz[0]))
    q = Quaternion((0, 1, 0), math.radians(graus_xyz[1])) @ q
    q = Quaternion((0, 0, 1), math.radians(graus_xyz[2])) @ q
    pb.rotation_quaternion = q @ pb.rotation_quaternion
    bpy.context.view_layer.update()


NORMAL_PALMA = {}  # normal da palma (para onde os dedos fecham), no espaço do osso Palm, medida no descanso


def osso_dedo(rig, dedo, falange, s):
    nomes = [b.name for b in rig.pose.bones if b.name.startswith(f'f{dedo}.{falange}.{s}_')]
    return rig.pose.bones[nomes[0]] if nomes else None


def medir_palmas(rig):
    """No descanso (em T, palmas para baixo): a normal da palma é o produto do
    eixo indicador-mínimo com a direção do dedo médio, com o sinal virado
    para baixo. Guardada no espaço do osso Palm, acompanha a mão em qualquer pose."""
    zerar(rig)
    for s, palma in (('l', 'Palm.L_010'), ('r', 'Palm.R_024')):
        ind = mundo(rig, osso_dedo(rig, 1, 1, s)).translation
        mini = mundo(rig, osso_dedo(rig, 4, 1, s)).translation
        medio = mundo(rig, osso_dedo(rig, 2, 1, s))
        d = (medio.to_3x3() @ Vector((0, 1, 0))).normalized()
        n = (ind - mini).cross(d).normalized()
        if n.z > 0:
            n = -n
        NORMAL_PALMA[s] = mundo(rig, rig.pose.bones[palma]).to_3x3().inverted() @ n


def mao(rig, lado, fecha, leque):
    """fecha: 0 aberta, 1 punho. leque: dedos abertos em leque (garra aberta)."""
    s = 'l' if lado == 'l' else 'r'
    palma = rig.pose.bones['Palm.L_010' if s == 'l' else 'Palm.R_024']
    n = (mundo(rig, palma).to_3x3() @ NORMAL_PALMA[s]).normalized()
    for dedo in range(5):
        for falange in (1, 2):
            pb = osso_dedo(rig, dedo, falange, s)
            if pb is None:
                continue
            M = mundo(rig, pb)
            d = (M.to_3x3() @ Vector((0, 1, 0))).normalized()
            if falange == 1 and dedo > 0:  # leque: gira em volta da normal da palma
                d = Quaternion(n, math.radians(leque * (dedo - 2.5) * 10)) @ d
            ang = math.radians(fecha * (55 if falange == 1 else 80) * (0.55 if dedo == 0 else 1.0))
            np_ = (n - d * n.dot(d)).normalized()
            apontar(rig, pb.name, (d * math.cos(ang) + np_ * math.sin(ang)).normalized())


def posar(rig, pose):
    zerar(rig)
    rig.rotation_euler = tuple(math.radians(a) for a in pose['corpo'])
    bpy.context.view_layer.update()
    corpo = Matrix.Identity(3) if pose.get('mundo') else rig.matrix_world.to_3x3().normalized()
    for nome in CADEIA:
        if nome in pose.get('giros', {}):
            girar_local(rig, nome, pose['giros'][nome])
        if nome in pose['ossos']:
            apontar(rig, nome, (corpo @ pose['ossos'][nome]).normalized())
    if 'cabeca' in pose:
        girar_local(rig, 'Head_06', pose['cabeca'])
    for lado, (fecha, leque) in pose.get('maos', {}).items():
        mao(rig, lado, fecha, leque)
    # o alvo (onde estaria o escolhido), no quadro do corpo
    alvo = bpy.data.objects.get('alvo')
    if pose.get('alvo') is None:
        if alvo:
            alvo.hide_render = True
        return
    if not alvo:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.11)
        alvo = bpy.context.active_object
        alvo.name = 'alvo'
        mt = bpy.data.materials.new('alvo-verde')
        mt.use_nodes = True
        b = mt.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (0, 0, 0, 1)
        b.inputs['Emission Color'].default_value = (0.2, 1.0, 0.35, 1)
        b.inputs['Emission Strength'].default_value = 3.0
        alvo.data.materials.append(mt)
    alvo.hide_render = False
    alvo.location = rig.matrix_world @ Vector(pose['alvo'])


def luzes_camera():
    mundo_ = bpy.data.worlds.new('mundo')
    mundo_.use_nodes = True
    mundo_.node_tree.nodes['Background'].inputs['Color'].default_value = (0.16, 0.16, 0.18, 1)
    cena.world = mundo_
    for nome, energia, rot in (('chave', 3.2, (50, 0, -35)), ('preenche', 1.0, (70, 0, 60)), ('recorte', 2.6, (-60, 0, 160))):
        d = bpy.data.lights.new(nome, 'SUN')
        d.energy, d.angle = energia, 0.2
        o = bpy.data.objects.new(nome, d)
        cena.collection.objects.link(o)
        o.rotation_euler = tuple(math.radians(a) for a in rot)
    for nome in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            cena.render.engine = nome
            break
        except TypeError:
            continue


def camera(nome, direcao, centro, escala):
    d = bpy.data.cameras.new(nome)
    d.type, d.ortho_scale = 'ORTHO', escala
    o = bpy.data.objects.new(nome, d)
    cena.collection.objects.link(o)
    o.location = centro + Vector(direcao).normalized() * 8
    o.rotation_euler = (centro - o.location).to_track_quat('-Z', 'Y').to_euler()
    return o


def limites():
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in bpy.data.objects:
        if o.type == 'MESH' and not o.hide_render:
            ev = o.evaluated_get(dg)
            pts += [ev.matrix_world @ v.co for v in ev.data.vertices]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


def render(cam, arquivo, w=700, h=700):
    cena.camera = cam
    cena.render.resolution_x, cena.render.resolution_y = w, h
    cena.render.filepath = os.path.join(SAIDA, arquivo)
    bpy.ops.render.render(write_still=True)
    print('PNG', arquivo)


def principal():
    global GLB, SAIDA, SO
    args = sys.argv[sys.argv.index('--') + 1:]
    GLB, SAIDA, SO = args[0], args[1], args[2:]
    os.makedirs(SAIDA, exist_ok=True)
    rig = carregar()
    medir_palmas(rig)
    zerar(rig)
    lo, hi = limites()
    print('DESCANSO limites', tuple(round(v, 3) for v in lo), tuple(round(v, 3) for v in hi))
    luzes_camera()
    for nome, pose in POSES.items():
        if SO and nome not in SO:
            continue
        posar(rig, pose)
        lo, hi = limites()
        c = (lo + hi) / 2
        esc = max(hi - lo) * 1.15
        for vista, d in (('frente', (0, -1, 0)), ('lado', (1, 0, 0)), ('tres-quartos', (-1, -1.1, 0.35))):
            render(camera(f'{nome}-{vista}', d, c, esc), f'pose-{nome}-{vista}.png')
        for osso in pose.get('perto', []):
            p = mundo(rig, rig.pose.bones[osso]).translation
            lado = 1 if p.x > 0 else -1
            for vista, d in (('frente', (0.2 * lado, -1, 0.3)), ('cima', (0.3 * lado, -0.3, 1))):
                render(camera(f'{nome}-{osso}-{vista}', d, p + Vector((0.06 * lado, 0, 0)), 0.32),
                       f'pose-{nome}-{osso}-{vista}.png', 500, 500)


if __name__ == '__main__':
    principal()
