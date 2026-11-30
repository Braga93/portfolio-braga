# B7, etapa 5, passo 5: o movimento do escolhido (10 s).
#
# Três camadas, como na pesquisa (Perlin 1995; follow-through e drag):
# 1. as poses-chave do passo 3, trocadas em tempos irregulares (nunca o mesmo
#    intervalo): a luta por equilíbrio (debatendo A e B) e, no fim, o giro
#    chato, com tudo aberto pela força;
# 2. ruído em cada osso, em duas frequências que não se repetem juntas (0,3 e
#    1,1 Hz, mais uma por osso): é o que tira o loop; as mãos abrem e fecham
#    pelo ruído dos dedos;
# 3. atraso por parte do corpo: o tronco chega primeiro, depois braços, mãos e
#    dedos (as partes mais leves e mais longe do centro atrasam mais). O pano
#    ainda tem só um vento genérico com um tremor leve; o movimento de verdade
#    dele são as molas do passo 7.
#
# Por cima, o corpo inteiro gira sem controle em volta do abdômen (o eixo
# passeia), devagar no começo e acelerando até uma volta por segundo no giro
# chato (Baumgartner). No site, esse giro é do código da cena; aqui ele está
# num Empty ("escolhido-atitude") para o vídeo, separado da ação dos ossos.
#
# Saída: a ação "escolhido-queda" (30 fps, 300 quadros, assada quadro a
# quadro), o vídeo queda-escolhido-10s.mp4 e quadros soltos de segundo em
# segundo para a folha.
#
#   D:/blender/blender.exe -b material/blender/b7-bonecos-etapa5.blend -P tools/bonecos_anima_escolhido.py -- <pasta>

import json
import math
import os
import sys

import bpy
from bpy_extras import anim_utils
from mathutils import Quaternion, Vector, noise

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..'))
sys.path.insert(0, AQUI)
import bonecos_materiais as M  # noqa: E402
import bonecos_pose as P  # noqa: E402

SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(RAIZ, 'material', 'bonecos', 'etapa5')
os.makedirs(SAIDA, exist_ok=True)
# A animação fica num arquivo à parte: o .blend da etapa 5 continua em
# repouso, com os controles ligados, para as poses e os próximos passos.
ARQUIVO = os.path.join(RAIZ, 'material', 'blender', 'b7-bonecos-etapa5-anima.blend')

FPS = 30
SEGUNDOS = 10
# As trocas de pose (segundos). Intervalos todos diferentes.
ROTEIRO = [(0.0, 'debatendo-a'), (1.35, 'debatendo-b'), (2.9, 'debatendo-a'), (3.8, 'debatendo-b'),
           (5.4, 'debatendo-a'), (6.7, 'giro-chato'), (10.0, 'giro-chato')]
TRANSICAO = 0.55  # quanto da troca é mistura (o resto fica perto da pose)

# Atraso (s) e ruído (graus) por parte. As partes mais longe do centro
# atrasam mais e mexem mais.
PARTES = [
    # (começo do nome, atraso, ruído lento, ruído rápido)
    ('pelvis', 0.0, 4, 1.5),
    ('spine', 0.02, 4, 1.5),
    ('neck', 0.08, 7, 3),
    ('head', 0.14, 9, 3),
    ('clavicle', 0.08, 5, 2),
    ('upperarm', 0.12, 16, 5),
    ('lowerarm', 0.2, 14, 6),
    ('hand', 0.28, 12, 8),
    ('thumb', 0.32, 10, 6),
    ('index', 0.34, 10, 6), ('middle', 0.34, 10, 6), ('ring', 0.34, 10, 6), ('pinky', 0.34, 10, 6),
    ('thigh', 0.1, 9, 3),
    ('calf', 0.18, 11, 4),
    ('foot', 0.25, 9, 4), ('ball', 0.28, 6, 3),
    ('sobretudo', 0.3, 4, 5), ('Root', 0.0, 0, 0),
]
# No giro chato a força segura os membros abertos: menos ruído lento.
GIRO_SEGURA = 0.45
DEDOS = ('thumb', 'index', 'middle', 'ring', 'pinky')

# O giro do corpo (voltas por segundo): devagar e passeando; acelera no fim.
GIRO_LENTO = 0.12
GIRO_CHATO = 1.0
INICIO_CHATO = 6.3


def suave(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def parte(nome):
    for comeco, atraso, lento, rapido in PARTES:
        if nome.startswith(comeco):
            return atraso, lento, rapido
    return 0.1, 4, 2


def pose_no_tempo(poses, t):
    """A pose do roteiro no tempo t: perto de cada chave fica parada; a troca
    é uma mistura suave."""
    for (t0, a), (t1, b) in zip(ROTEIRO, ROTEIRO[1:]):
        if t <= t1:
            dur = t1 - t0
            x = (t - t0) / dur
            m = suave((x - (1 - TRANSICAO)) / TRANSICAO)
            return a, b, m
    return ROTEIRO[-1][1], ROTEIRO[-1][1], 0.0


def ruido(semente, t, freq):
    return noise.noise(Vector((t * freq, semente * 7.31, semente * 3.17)))


def rotacao_ruido(nome, i, t, lento, rapido, segura):
    """Pequena rotação local: duas camadas de ruído em três eixos, com
    frequências próprias de cada osso (não repetem juntas)."""
    f_lento = 0.3 + 0.07 * (i % 5)
    f_rapido = 1.1 + 0.13 * (i % 7)
    eixos = []
    for k in range(3):
        g = lento * segura * ruido(i * 3 + k, t, f_lento) + rapido * ruido(i * 3 + k + 101, t, f_rapido)
        eixos.append(math.radians(g))
    if nome.startswith(DEDOS):
        # Os dedos abrem e fecham juntos (na dobra), com um pouco de cada um.
        mao = 0.6 * ruido(900 + (0 if nome.endswith('_l') else 1), t, 0.7) + 0.4 * ruido(i, t, 1.6)
        eixo = 'XYZ'.index(P.RM.EIXO_DOBRA)
        eixos = [0.0, 0.0, 0.0]
        eixos[eixo] = math.radians(18 * mao)
    return Quaternion((1, 0, 0), eixos[0]) @ Quaternion((0, 1, 0), eixos[1]) @ Quaternion((0, 0, 1), eixos[2])


def quaternion(lista):
    return Quaternion(lista)


def misturar(qa, qb, m):
    if qa.dot(qb) < 0:
        qb = -qb
    return qa.slerp(qb, m)


def calcular(esq, poses):
    """Rotação de cada osso em cada quadro."""
    nomes = [n for n in poses['debatendo-a']]
    quadros = FPS * SEGUNDOS
    saida = {n: [] for n in nomes}
    for f in range(quadros):
        t = f / FPS
        for i, n in enumerate(nomes):
            atraso, lento, rapido = parte(n)
            tb = max(t - atraso, 0.0)
            a, b, m = pose_no_tempo(poses, tb)
            q = misturar(quaternion(poses[a][n]), quaternion(poses[b][n]), m)
            segura = 1.0 - (1.0 - GIRO_SEGURA) * suave((t - INICIO_CHATO) / 1.0)
            q = q @ rotacao_ruido(n, i, tb, lento, rapido, segura)
            saida[n].append(q)
    return saida


def gravar_acao(esq, valores):
    """Assa os valores numa ação, quadro a quadro."""
    nome = 'escolhido-queda'
    velha = bpy.data.actions.get(nome)
    if velha:
        bpy.data.actions.remove(velha)
    acao = bpy.data.actions.new(nome)
    esq.animation_data_create()
    esq.animation_data.action = acao
    # Os controles de IK e a cópia de rotação ficam mudos: a ação já tem o
    # resultado deles (as poses foram gravadas com a IK aplicada).
    for pb in esq.pose.bones:
        for c in pb.constraints:
            c.mute = True
    for n in valores:
        pb = esq.pose.bones[n]
        pb.rotation_mode = 'QUATERNION'
        pb.location = (0, 0, 0)
        pb.keyframe_insert('rotation_quaternion', frame=1)
    bag = anim_utils.action_get_channelbag_for_slot(acao, esq.animation_data.action_slot)
    curvas = {(fc.data_path, fc.array_index): fc for fc in bag.fcurves}
    for n, qs in valores.items():
        caminho = f'pose.bones["{n}"].rotation_quaternion'
        # Mantém o hemisfério da quaternion de quadro a quadro (sem saltos).
        for k in range(1, len(qs)):
            if qs[k].dot(qs[k - 1]) < 0:
                qs[k] = -qs[k]
        for comp in range(4):
            fc = curvas[(caminho, comp)]
            fc.keyframe_points.clear()
            fc.keyframe_points.add(len(qs))
            co = []
            for f, q in enumerate(qs):
                co += [f + 1, q[comp]]
            fc.keyframe_points.foreach_set('co', co)
            for kp in fc.keyframe_points:
                kp.interpolation = 'LINEAR'
            fc.update()
    return acao


def giro_do_corpo(esq):
    """O Empty no abdômen, pai do esqueleto: o corpo gira sem controle em
    volta dele (eixo que passeia), acelerando até o giro chato."""
    nome = 'escolhido-atitude'
    vazio = bpy.data.objects.get(nome)
    if vazio is None:
        vazio = bpy.data.objects.new(nome, None)
        bpy.context.scene.collection.objects.link(vazio)
    if esq.parent != vazio:
        abdomen = esq.matrix_world @ (esq.data.bones['spine_01'].head_local + Vector((0, 0, 0.05)))
        vazio.matrix_world = esq.matrix_world.copy()
        vazio.location = abdomen
        P.atualizar()
        mundo = esq.matrix_world.copy()
        esq.parent = vazio
        esq.matrix_parent_inverse = vazio.matrix_world.inverted()
        esq.matrix_world = mundo
    vazio.rotation_mode = 'QUATERNION'
    vazio.animation_data_clear()
    # Atitude de base: o corpo quase deitado, de barriga para baixo.
    base = Quaternion((1, 0, 0), math.radians(-70))
    angulo = 0.0
    for f in range(FPS * SEGUNDOS):
        t = f / FPS
        voltas = GIRO_LENTO + (GIRO_CHATO - GIRO_LENTO) * suave((t - INICIO_CHATO) / (SEGUNDOS - INICIO_CHATO)) ** 1.6
        angulo += voltas * 2 * math.pi / FPS
        passeia = Quaternion((1, 0, 0), math.radians(14 * ruido(501, t, 0.25))) @ \
            Quaternion((0, 0, 1), math.radians(18 * ruido(502, t, 0.2)))
        # O giro chato é em volta do eixo que atravessa a barriga (Y do corpo).
        q = passeia @ base @ Quaternion((0, 1, 0), angulo)
        vazio.rotation_quaternion = q
        vazio.keyframe_insert('rotation_quaternion', frame=f + 1)
    return vazio


def preparar_render(esq, vazio):
    cena = bpy.context.scene
    cena.render.fps = FPS
    cena.frame_start, cena.frame_end = 1, FPS * SEGUNDOS
    cena.render.film_transparent = False
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.hide_render = not (o.parent == esq and not o.name.endswith(('_LOD1', '_LOD2')))
    centro = vazio.matrix_world.translation.copy()
    M.luzes_de_chuva(centro, 2.6)
    M.camera(centro, (-0.45, -1, 0.35), 5.4, lente=50)
    return cena


def principal():
    poses = json.load(open(os.path.join(SAIDA, 'poses-escolhido.json'), encoding='utf-8'))['poses']
    esq = bpy.data.objects['escolhido-esqueleto']
    P.zerar(esq)
    valores = calcular(esq, poses)
    gravar_acao(esq, valores)
    vazio = giro_do_corpo(esq)
    cena = preparar_render(esq, vazio)
    bpy.ops.wm.save_as_mainfile(filepath=ARQUIVO)

    # Quadros soltos, de segundo em segundo, para a folha.
    cena.render.image_settings.media_type = 'IMAGE'
    cena.render.image_settings.file_format = 'PNG'
    cena.render.resolution_x, cena.render.resolution_y = 600, 600
    for s in range(SEGUNDOS):
        cena.frame_set(1 + s * FPS)
        cena.render.filepath = os.path.join(SAIDA, f'queda-escolhido-{s:02d}s.png')
        bpy.ops.render.render(write_still=True)

    # O vídeo.
    cena.render.image_settings.media_type = 'VIDEO'
    cena.render.image_settings.file_format = 'FFMPEG'
    cena.render.ffmpeg.format = 'MPEG4'
    cena.render.ffmpeg.codec = 'H264'
    cena.render.ffmpeg.constant_rate_factor = 'HIGH'
    cena.render.resolution_x, cena.render.resolution_y = 720, 720
    cena.render.filepath = os.path.join(SAIDA, 'queda-escolhido-10s.mp4')
    bpy.ops.render.render(animation=True)
    print('VIDEO', cena.render.filepath)


principal()
