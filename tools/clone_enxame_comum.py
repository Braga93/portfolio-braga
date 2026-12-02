# O que o ensaio da massa viva (tools/clone_massa_ensaio.py) usa e outros
# ensaios podem usar: as cópias do clone, o alinhamento
# dos hemisférios dos quatérnios, a camada "vida" (frente A, aprovada), o
# escolhido provisório, luzes, câmeras e a saída de stills e vídeo.
#
# Roda dentro do Blender (bpy), importado por um script com -P.

import math
import os
import random

import bpy
from mathutils import Euler, Quaternion, Vector

cena = bpy.context.scene


def suave(a, b, f):
    if f <= a:
        return 0.0
    if f >= b:
        return 1.0
    t = (f - a) / (b - a)
    return t * t * (3 - 2 * t)


def curvas(act):
    try:
        return list(act.fcurves)
    except AttributeError:
        return [fc for c in act.layers for s in c.strips for cb in s.channelbags for fc in cb.fcurves]


def alinhar_hemisferios(nomes, ref='mergulho'):
    """O NLA mistura quatérnios componente a componente: se um trecho guarda
    q e o outro -q (a mesma rotação), a mistura passa perto de zero e o osso
    dá uma volta. Põe cada chave no hemisfério do mergulho (quadro inicial)."""
    def por_osso(act):
        d = {}
        for fc in curvas(act):
            if fc.data_path.endswith('rotation_quaternion'):
                d.setdefault(fc.data_path, [None] * 4)[fc.array_index] = fc
        return d
    base = {k: Vector([c.keyframe_points[0].co[1] for c in v]) for k, v in por_osso(bpy.data.actions[ref]).items()}
    viradas = 0
    for nome in nomes:
        for caminho, cs in por_osso(bpy.data.actions[nome]).items():
            if caminho not in base or None in cs:
                continue
            for k in range(len(cs[0].keyframe_points)):
                q = Vector([c.keyframe_points[k].co[1] for c in cs])
                if q.dot(base[caminho]) < 0:
                    viradas += 1
                    for c in cs:
                        kp = c.keyframe_points[k]
                        kp.co[1] = -kp.co[1]
                        kp.handle_left[1] = -kp.handle_left[1]
                        kp.handle_right[1] = -kp.handle_right[1]
            for c in cs:
                c.update()
    print('HEMISFERIOS chaves viradas:', viradas)


def limpar_cena():
    """Tira o alvo do rig animado, as câmeras e as luzes do arquivo de origem."""
    for nome in ('alvo',):
        if bpy.data.objects.get(nome):
            bpy.data.objects.remove(bpy.data.objects[nome])
    for o in list(bpy.data.objects):
        if o.type in ('CAMERA', 'LIGHT'):
            bpy.data.objects.remove(o)


def copiar_clones(quantidade):
    """Os clones: cópias do rig 'clone-rig' (o esqueleto e as malhas
    compartilham os dados). Devolve a lista, clone-00 primeiro."""
    base = bpy.data.objects['clone-rig']
    base.location = (0, 0, 0)
    base.rotation_euler = (0, 0, 0)
    filhos = [o for o in bpy.data.objects if o.parent == base]
    clones = [base]
    for i in range(1, quantidade):
        r = base.copy()
        r.name = f'clone-{i:02d}'
        r.animation_data_clear()
        cena.collection.objects.link(r)
        for fo in filhos:
            c = fo.copy()
            c.parent = r
            for m in c.modifiers:
                if m.type == 'ARMATURE':
                    m.object = r
            cena.collection.objects.link(c)
        clones.append(r)
    base.name = 'clone-00'
    base.animation_data_clear()
    return clones


def palma_no_quadro(rig, acao, quadro, lado):
    """Onde está a palma (ponta do osso) num quadro de uma ação, no espaço do rig."""
    rig.animation_data.action = bpy.data.actions[acao]
    cena.frame_set(quadro)
    nome = 'Palm.R_024' if lado == 'r' else 'Palm.L_010'
    p = rig.pose.bones[nome].tail.copy()
    rig.animation_data.action = None
    return p


# ------------------------------------------------------------ a vida no corpo
# Por cima da pose (mergulho, clipes), cada clone ganha uma camada "vida" no
# NLA (COMBINE), função do quadro: o corpo balança como pêndulo no ar que
# sobe, a coluna arqueia, as pernas soltas tremulam, a cabeça procura; de vez
# em quando um espasmo de esforço. Cada clone sorteia fase, amplitude e
# ritmo. (Frente A, aprovada em 30/11 na aba "Coreografia dos clones".)
X_LAT, Y_FRENTE = Vector((1, 0, 0)), Vector((0, 1, 0))
# por osso: (eixo, amplitude em graus, período em quadros)
VIDA = {
    'Base_02': [('dobra', 7, 72), ('dobra', 3, 37), ('lado', 5, 95)],       # o pêndulo
    'Spine_03': [('dobra', 2.5, 50)],                                        # a coluna arqueia
    'Chest_04': [('dobra', 2, 44), ('torce', 2, 80)],
    'Pelvis_035': [('dobra', 3, 60)],
    'UpLeg.L_036': [('dobra', 6, 31), ('dobra', 4, 57), ('lado', 2, 70)],  # pernas soltas no ar que sobe
    'UpLeg.R_040': [('dobra', 6, 34), ('dobra', 4, 52), ('lado', 2, 66)],
    'LowLeg.L_037': [('dobra', 8, 21)],
    'LowLeg.R_041': [('dobra', 8, 24)],
    'Foot.L_038': [('dobra', 10, 13)],
    'Foot.R_042': [('dobra', 10, 15)],
    'Head_06': [('dobra', 4, 50), ('lado', 5, 67), ('torce', 4, 41)],      # a cabeça procura (e olha, abaixo)
}
ESFORCO = {'LowLeg.L_037': 9, 'LowLeg.R_041': 9, 'Base_02': 5, 'UpLeg.L_036': -5, 'UpLeg.R_040': -5}
OLHAR_MAX, OLHAR_PESO = math.radians(40), 0.75  # a cabeça vira até 40° para o escolhido


def eixos_do_osso(r, n):
    """Eixos locais do osso: 'dobra' (em volta do eixo lateral do corpo),
    'lado' (em volta do eixo frente-trás) e 'torce' (o próprio osso)."""
    rest = r.data.bones[n].matrix_local.to_3x3()
    cols = [rest.col[i].normalized() for i in range(3)]
    ib = max(range(3), key=lambda i: abs(cols[i].dot(X_LAT)))
    resto = [i for i in range(3) if i != ib]
    il = max(resto, key=lambda i: abs(cols[i].dot(Y_FRENTE)))
    it = [i for i in resto if i != il][0]

    def e(i, ref):
        v = Vector((0, 0, 0))
        v[i] = 1.0 if cols[i].dot(ref) >= 0 else -1.0
        return v
    return {'dobra': e(ib, X_LAT), 'lado': e(il, Y_FRENTE), 'torce': e(it, Vector((0, 0, 1)))}


def escrever_curvas(cb, n, quadros, valores):
    """Grava quatérnios por quadro nas 4 curvas do osso (cria ou substitui)."""
    caminho = f'pose.bones["{n}"].rotation_quaternion'
    for k in range(4):
        fc = cb.fcurves.find(caminho, index=k)
        if fc is None:
            fc = cb.fcurves.new(caminho, index=k)
        pts = fc.keyframe_points
        if len(pts) != len(quadros):
            while len(pts):
                pts.remove(pts[0])
            pts.add(len(quadros))
        for kp, f, q in zip(pts, quadros, valores):
            kp.co = (f, q[k])
            kp.interpolation = 'LINEAR'
        fc.update()


def camada_vida(r, i, a, b, escala_geral=1.0):
    """Cria a faixa "vida" do clone i, de a a b. Devolve (channelbag, faixa)."""
    fases = {k: [random.uniform(0, 2 * math.pi) for _ in v] for k, v in VIDA.items()}
    escala = random.uniform(0.75, 1.3) * escala_geral
    ritmo = random.uniform(0.85, 1.2)
    espasmos = [a + random.uniform(10, 60)]
    while espasmos[-1] < b:
        espasmos.append(espasmos[-1] + random.uniform(45, 110))
    acao = bpy.data.actions.new(f'vida-{i:02d}')
    slot = acao.slots.new(id_type='OBJECT', name=r.name)
    camada = acao.layers.new('vida')
    trecho = camada.strips.new(type='KEYFRAME')
    cb = trecho.channelbag(slot, ensure=True)
    quadros = list(range(a, b + 1))
    for n, termos in VIDA.items():
        ex = eixos_do_osso(r, n)
        r.pose.bones[n].rotation_mode = 'QUATERNION'
        valores = []
        for f in quadros:
            q = Quaternion()
            esforco = sum(math.exp(-((f - fe) / 6.0) ** 2) for fe in espasmos)
            for (eixo, amp, per), fase in zip(termos, fases[n]):
                q = q @ Quaternion(ex[eixo], math.radians(amp * escala) * math.sin(2 * math.pi * f * ritmo / per + fase))
            if n in ESFORCO:
                q = q @ Quaternion(ex['dobra'], math.radians(ESFORCO[n]) * esforco)
            valores.append(q)
        escrever_curvas(cb, n, quadros, valores)
    ad = r.animation_data
    faixa = ad.nla_tracks.new()
    faixa.name = 'vida'
    st = faixa.strips.new('vida', a, acao)
    st.action_slot = slot
    st.blend_type = 'COMBINE'
    st.extrapolation = 'NOTHING'
    return cb, faixa


def frente_local(r, osso):
    """O eixo local do osso que aponta para onde o corpo olha (o rig olha -Y)."""
    rest = r.data.bones[osso].matrix_local.to_3x3()
    return (rest.inverted() @ Vector((0, -1, 0))).normalized()


def olhar_para(clones, vida_cb, alvo, fim):
    """A cabeça olha o alvo (função do quadro): por cima do passeio da vida,
    vira o rosto para ele (até OLHAR_MAX) com peso OLHAR_PESO. Roda depois
    de os objetos terem as chaves de posição e giro."""
    quadros = list(range(0, fim + 1))
    for i, r in enumerate(clones):
        frente = frente_local(r, 'Head_06')
        cb = vida_cb[i]
        caminho = 'pose.bones["Head_06"].rotation_quaternion'
        curvas_cab = [cb.fcurves.find(caminho, index=k) for k in range(4)]
        passeio = {f: Quaternion([c.evaluate(f) for c in curvas_cab]) for f in quadros}
        valores = []
        for f in quadros:
            cena.frame_set(f)
            pb = r.pose.bones['Head_06']
            M4 = r.matrix_world @ pb.matrix
            M = M4.to_3x3()
            olha = M @ frente
            quer = alvo(f) - M4.translation
            if quer.length < 1e-6:
                quer = olha
            giro = olha.rotation_difference(quer.normalized())
            ang = min(giro.angle, OLHAR_MAX) * OLHAR_PESO
            eixo_local = (M.inverted() @ giro.axis).normalized() if giro.axis.length > 1e-6 else Vector((1, 0, 0))
            valores.append(passeio[f] @ Quaternion(eixo_local, ang))
        escrever_curvas(cb, 'Head_06', quadros, valores)
    print('CABECA olhando o escolhido:', len(clones), 'clones')


# ------------------------------------------------------------ cena
def criar_escolhido(posicao, fim):
    """O escolhido provisório: uma forma verde do tamanho de uma pessoa, com
    uma luz verde, no lugar posicao(f) a cada 2 quadros."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1)
    esc = bpy.context.active_object
    esc.name = 'escolhido-provisorio'
    esc.scale = (0.2, 0.17, 0.9)
    mt = bpy.data.materials.new('escolhido-verde')
    mt.use_nodes = True
    b = mt.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    b.inputs['Emission Color'].default_value = (0.25, 1.0, 0.4, 1)
    b.inputs['Emission Strength'].default_value = 2.5
    esc.data.materials.append(mt)
    luz = bpy.data.lights.new('luz-escolhido', 'POINT')
    luz.color, luz.energy, luz.shadow_soft_size = (0.35, 1.0, 0.45), 900, 0.4
    luz_ob = bpy.data.objects.new('luz-escolhido', luz)
    cena.collection.objects.link(luz_ob)
    luz_ob.parent = esc
    for f in range(0, fim + 1, 2):
        esc.location = posicao(f)
        esc.rotation_euler = Euler((math.radians(10 * math.sin(f / 40)), math.radians(12), f * 0.01))
        esc.keyframe_insert('location', frame=f)
        esc.keyframe_insert('rotation_euler', frame=f)
    return esc


def iluminar():
    mundo = bpy.data.worlds.new('mundo-enxame')
    mundo.use_nodes = True
    mundo.node_tree.nodes['Background'].inputs['Color'].default_value = (0.09, 0.09, 0.1, 1)
    cena.world = mundo
    for nome, energia, rot in (('chave', 2.2, (50, 0, -35)), ('recorte', 2.0, (-60, 0, 160))):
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


def camera(nome, lente):
    cd = bpy.data.cameras.new(nome)
    cd.lens = lente
    cam = bpy.data.objects.new(nome, cd)
    cena.collection.objects.link(cam)
    return cam


def apontar(cam, de, para):
    cam.location = de
    cam.rotation_euler = (para - cam.location).to_track_quat('-Z', 'Y').to_euler()


def still(pasta, nome):
    ims = cena.render.image_settings
    try:
        ims.media_type = 'IMAGE'
    except (AttributeError, TypeError):
        pass
    ims.file_format = 'PNG'
    cena.render.filepath = os.path.join(pasta, nome)
    bpy.ops.render.render(write_still=True)
    print('PNG', nome)


def video(pasta, prefixo, a, b):
    ims = cena.render.image_settings
    try:
        ims.media_type = 'VIDEO'
    except (AttributeError, TypeError):
        pass
    ims.file_format = 'FFMPEG'
    cena.render.ffmpeg.format = 'MPEG4'
    cena.render.ffmpeg.codec = 'H264'
    cena.render.ffmpeg.constant_rate_factor = 'HIGH'
    cena.frame_start, cena.frame_end = a, b
    cena.render.filepath = os.path.join(pasta, prefixo)
    bpy.ops.render.render(animation=True)
    print('VIDEO', prefixo, a, b)
