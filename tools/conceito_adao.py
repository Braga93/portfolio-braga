# Fase 2 do plano da massa: a ANIMAÇÃO-CONCEITO. Um clone herói faz o alcance
# da Criação de Adão com peso, animado por chaves (antecipa, dispara, quase
# toca, sobra, recua; ombro antes do cotovelo antes da mão; tronco e cabeça
# em cascata), em três variantes; e o protagonista cai sereno, de costas,
# mole, com a física do vento nos braços, na cabeça e nas pernas (pêndulos
# amortecidos empurrados pelo ar que sobe, com rajadas lentas), sem giro.
# É o vocabulário de gestos de tudo o que vem depois. Pipeline em etapas:
# a física e o gesto são calculados em Python e gravados como chaves; a
# cena de luz e a câmera A vêm de tools/cena_luz.py; --rapido rende menor.
#
#   D:/blender/blender.exe -b material/blender/clone-agente-animado.blend -P tools/conceito_adao.py -- <pasta> [--variante alcance|desesperado|cansado|todas] [--rapido] [--sem-video]

import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cena_luz  # noqa: E402
import clone_enxame_comum as comum  # noqa: E402
from clone_enxame_comum import suave  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:]
PASTA = os.path.abspath(args[0])
VARIANTE = args[args.index('--variante') + 1] if '--variante' in args else 'todas'
RAPIDO = '--rapido' in args
SEM_VIDEO = '--sem-video' in args
os.makedirs(PASTA, exist_ok=True)
cena = comum.cena
RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
FIM = 150
FPS = 30
random.seed(5)

# ------------------------------------------------------------ elenco
comum.limpar_cena()
HEROI = bpy.data.objects['clone-rig']
HEROI.name = 'heroi'
rig_blend = os.path.join(RAIZ, 'material', 'blender', 'escolhido-rig.blend')
with bpy.data.libraries.load(rig_blend, link=False) as (src, dst):
    dst.objects = [n for n in src.objects if n == 'RIG_esc-pele' or n.startswith('esc-')]
for o in dst.objects:
    if o is not None:
        cena.collection.objects.link(o)
ELE = bpy.data.objects['RIG_esc-pele']
for b in ('upper_arm_parent.L', 'upper_arm_parent.R', 'thigh_parent.L', 'thigh_parent.R'):
    ELE.pose.bones[b]['IK_FK'] = 1.0
g = math.radians

# ------------------------------------------------------------ ele: a queda serena com o vento
# Deitado no ar ao longo de +y (cabeça para +y), face para cima (+z). O ar
# da queda vem de baixo (-z) e empurra para cima o que está solto: os
# braços para a frente do corpo, a cabeça para trás, as pernas a tremular.
ELE.rotation_mode = 'XYZ'
ELE.rotation_euler = (g(-90), 0, 0)
ELE.location = (0, -0.9, 0)
POSE_BASE = {
    'spine_fk.001': (-6, 0, 0), 'spine_fk.002': (-8, 0, 0),
    'neck': (-25, 0, 8), 'head': (-30, 0, 10),
    'upper_arm_fk.R': (70, 10, -20), 'forearm_fk.R': (35, 0, 0), 'hand_fk.R': (20, 0, 10),
    'upper_arm_fk.L': (25, -10, 35), 'forearm_fk.L': (30, 0, 0), 'hand_fk.L': (15, 0, 0),
    'thigh_fk.L': (35, 0, 8), 'shin_fk.L': (45, 0, 0), 'thigh_fk.R': (20, 0, -6), 'shin_fk.R': (55, 0, 0),
    'foot_fk.L': (20, 0, 0), 'foot_fk.R': (25, 0, 0),
}
# a física de cada membro solto: (período em s, amortecimento, quanto o vento
# empurra em graus, amplitude das rajadas em graus); o eixo é o X do controle
VENTO = {
    'upper_arm_fk.R': (2.0, 0.35, 10, 5), 'forearm_fk.R': (1.2, 0.3, 12, 7), 'hand_fk.R': (0.7, 0.3, 8, 9),
    'upper_arm_fk.L': (2.2, 0.35, 8, 4), 'forearm_fk.L': (1.3, 0.3, 14, 7), 'hand_fk.L': (0.75, 0.3, 8, 9),
    'neck': (1.6, 0.4, 4, 3), 'head': (1.4, 0.35, 6, 4),
    'thigh_fk.L': (2.6, 0.4, 5, 3), 'shin_fk.L': (1.5, 0.35, 8, 5), 'foot_fk.L': (0.8, 0.3, 6, 7),
    'thigh_fk.R': (2.8, 0.4, 5, 3), 'shin_fk.R': (1.6, 0.35, 8, 5), 'foot_fk.R': (0.85, 0.3, 6, 7),
}


def simular_vento(fim):
    """Para cada membro, um pêndulo amortecido com equilíbrio deslocado pelo
    vento e rajadas lentas (ruído filtrado). Devolve {osso: [ângulo por quadro]}."""
    dt = 1.0 / FPS
    saida = {}
    for osso, (periodo, zeta, empurra, rajada) in VENTO.items():
        w0 = 2 * math.pi / periodo
        ang, vel, gust = float(empurra), 0.0, 0.0  # começa no equilíbrio do vento: sem o "levantar" inicial
        serie = []
        tau = random.uniform(0.6, 1.2)  # as rajadas mudam devagar
        for f in range(-3 * FPS, fim + 1):  # 3 s de aquecimento antes do quadro 0
            # rajada: processo lento com média zero
            gust += (-gust / tau + random.gauss(0, rajada) / math.sqrt(tau)) * dt
            alvo = empurra + gust
            acel = -w0 * w0 * (ang - alvo) - 2 * zeta * w0 * vel
            vel += acel * dt
            ang += vel * dt
            if f >= 0:
                serie.append(ang)
        saida[osso] = serie
    return saida


def animar_ele(fim):
    pb = ELE.pose.bones
    for b in pb:
        b.rotation_mode = 'XYZ'
    vento = simular_vento(fim)
    # a deriva lenta do corpo inteiro: ±3°, períodos de 7 e 11 s
    for f in range(fim + 1):
        for osso, (x, y, z) in POSE_BASE.items():
            dx = vento.get(osso, [0] * (fim + 1))[f]
            pb[osso].rotation_euler = (g(x + dx), g(y), g(z))
            pb[osso].keyframe_insert('rotation_euler', frame=f)
        ELE.rotation_euler = (g(-90 + 3 * math.sin(2 * math.pi * f / (7 * FPS))), g(2.5 * math.sin(2 * math.pi * f / (11 * FPS) + 1)), 0)
        ELE.keyframe_insert('rotation_euler', frame=f)
    print('ELE animado: vento em', len(vento), 'membros')


# ------------------------------------------------------------ o herói: o gesto de Adão
# Ossos do clone: Chest_04, Spine_03, Neck_05, Head_06; Arm.R_021 (clavícula),
# UpArm.R_022, LowArm.R_023, Palm.R_024; dedos f0..f4 .1/.2/.3 .r/.l
def dedos(lado):
    return [b.name for b in HEROI.data.bones if b.name.startswith('f') and b.name[1].isdigit() and f'.{lado}' in b.name]


def ease_in(t):
    return t * t * t


def ease_out(t):
    return 1 - (1 - t) ** 3


def ease_inout(t):
    return t * t * (3 - 2 * t)


def ease_overshoot(t, s=1.4):
    t = t - 1
    return t * t * ((s + 1) * t + s) + 1


def ease_sino(t, pico=0.4):
    """Posição cuja velocidade é um sino assimétrico (meia senoide esticada):
    pico da velocidade em 'pico' do tempo, desaceleração mais longa que a
    aceleração, média/pico = 2/π = 0,64. É a forma medida nas capturas do
    CMU (pico a 40%, média/pico 0,63; aba, "Medição nas capturas do CMU")."""
    t = min(1.0, max(0.0, t))
    if t <= pico:
        return pico * (1 - math.cos(math.pi * t / (2 * pico)))
    u = 0.5 + (t - pico) / (2 * (1 - pico))
    return pico - (1 - pico) * math.cos(math.pi * u)


def ease_sino_40(t):
    return ease_sino(t, 0.4)


def interp_1d(chaves, f):
    """Valor escalar no quadro f por chaves [(quadro, valor)], ease_inout entre elas."""
    if f <= chaves[0][0]:
        return chaves[0][1]
    for (fa, a), (fb, b) in zip(chaves, chaves[1:]):
        if f <= fb:
            return a + (b - a) * ease_inout((f - fa) / max(1, fb - fa))
    return chaves[-1][1]


# um gesto: lista de (quadro, {osso: (dobra, lado, torce) em graus}, ease até aqui)
# e deslocamentos por osso (atraso em quadros: a cascata ombro → cotovelo → mão)
def gesto_alcance(escala_tempo=1.0, dois_bracos=False, forca=1.0, cansado=False):
    T = lambda q: int(round(q * escala_tempo))  # noqa: E731
    bracos = ['R', 'L'] if dois_bracos else ['R']
    chaves = []
    def braco(lado, dobra_up, dobra_low, palma, dedo):
        d = {}
        d[f'Arm.{lado}_021' if lado == 'R' else 'Arm.L_07'] = (dobra_up * 0.25, 0, 0)
        d[f'UpArm.{lado}_022' if lado == 'R' else 'UpArm.L_08'] = (dobra_up, 0, 0)
        d[f'LowArm.{lado}_023' if lado == 'R' else 'LowArm.L_09'] = (dobra_low, 0, 0)
        d[f'Palm.{lado}_024' if lado == 'R' else 'Palm.L_010'] = (palma, 0, 0)
        for n in dedos(lado.lower()):
            d[n] = (dedo, 0, 0)
        return d
    def corpo(peito, cabeca, pescoco=None):
        return {'Chest_04': (peito, 0, 0), 'Spine_03': (peito * 0.5, 0, 0), 'Head_06': (cabeca, 0, 0), 'Neck_05': (pescoco if pescoco is not None else cabeca * 0.5, 0, 0)}
    def pose(peito, cabeca, up, low, palma, dedo):
        p = corpo(peito, cabeca)
        for l in bracos:
            p.update(braco(l, up * forca, low, palma, dedo))
        return p
    # Tempos recalibrados pelas capturas do CMU (aba, "Medição nas capturas do
    # CMU"): um alcance real dura 0,7 s com o pico a 40% e desaceleração longa;
    # o desespero encurta para 0,6 s. Antes era um soco de 7 quadros a 8,6 m/s.
    # 0: base. 10: antecipa (recolhe o braço, arqueia para trás, cabeça sobe para olhar).
    # 10→28: dispara em 18 quadros, sino assimétrico (peito para a frente, braço inteiro),
    # e o fim do sino já é a sobra (passa do ponto, velocidade zero lá, sem reacelerar).
    # 35: assenta. 35→52: segura tremendo. 61: recua (15 cm em 300 ms). 74: solta.
    chaves.append((0, pose(0, 0, 0, 0, 0, 0), ease_inout))
    chaves.append((T(10), pose(-12, -14, -28 * forca, 48, -10, -6), ease_inout))
    chaves.append((T(28), pose(26, 22, 64, -8, 18, -26), ease_sino_40))
    chaves.append((T(35), pose(24, 20, 60, -2, 15, -20), ease_inout))
    if cansado:
        chaves.append((T(52), pose(16, 10, 48, 6, 8, 6), ease_inout))     # o braço cede
        chaves.append((T(61), pose(4, -4, 22, 24, 4, 10), ease_inout))
        chaves.append((T(74), pose(0, -6, 6, 10, 0, 4), ease_inout))
    else:
        chaves.append((T(52), pose(23, 18, 58, 0, 12, 28), ease_inout))   # segura
        chaves.append((T(61), pose(6, 4, 24, 20, 4, 10), ease_inout))
        chaves.append((T(74), pose(0, 0, 4, 6, 0, 2), ease_inout))
    # a cascata medida: tronco se arma antes; úmero no pico da mão; antebraço
    # 110–175 ms depois (3 a 5 quadros); punho 240–310 ms depois (7 a 9)
    atraso = {'Chest_04': -5, 'Spine_03': -6, 'Head_06': -4, 'Neck_05': -4,
              'Arm.R_021': -2, 'Arm.L_07': -2, 'UpArm.R_022': 0, 'UpArm.L_08': 0,
              'LowArm.R_023': 4, 'LowArm.L_09': 4, 'Palm.R_024': 8, 'Palm.L_010': 8}
    # os dedos têm o próprio tempo (Cesqui 2016): abrem durante o transporte
    # até ~70% do trajeto, começam a fechar 3 quadros (100 ms) antes do
    # contato previsto e fecham mais rápido exatamente no contato; aqui o
    # contato previsto é o fim do disparo (T(28)): fecham sobre o nada.
    forca_dedo = 0.6 if cansado else 1.0
    canal_dedos = [(0, 0.0), (T(10), -6.0), (T(23), -26.0), (T(25), -22.0), (T(28), 6.0 * forca_dedo),
                   (T(31), 30.0 * forca_dedo), (T(52), 28.0 * forca_dedo), (T(61), 12.0), (T(74), 2.0)]
    especiais = {}
    for lado in bracos:
        for n in dedos(lado.lower()):
            atraso[n] = 0
            especiais[n] = canal_dedos
    # o corpo inteiro investe: (quadro, avanço em metros rumo a ele). Nas
    # capturas o tronco avança 0,5 m em 0,6 a 1,0 s: aqui 0,55 m em 25 quadros.
    investida = [(0, 0.0), (T(10), -0.10), (T(35), 0.55 * forca), (T(52), 0.52 * forca), (T(61), 0.25), (T(74), 0.0)]
    tremor = (T(35), T(52))
    return chaves, atraso, investida, tremor, especiais


def gesto_da_variante(variante):
    if variante == 'alcance':
        return gesto_alcance()
    if variante == 'desesperado':
        return gesto_alcance(escala_tempo=0.8, dois_bracos=True, forca=1.2)
    return gesto_alcance(escala_tempo=1.4, cansado=True, forca=0.85)


def interpolar(chaves, osso, f, atraso, especiais=None):
    """O valor (dobra, lado, torce) do osso no quadro f, pelas chaves, com o
    atraso do osso e a curva de ease de cada trecho. Ossos em 'especiais'
    seguem um canal próprio só de dobra."""
    f = f - atraso.get(osso, 0)
    if especiais and osso in especiais:
        return (interp_1d(especiais[osso], f), 0.0, 0.0)
    if f <= chaves[0][0]:
        return chaves[0][1].get(osso, (0, 0, 0))
    for (fa, pa, _), (fb, pb_, ease) in zip(chaves, chaves[1:]):
        if f <= fb:
            t = (f - fa) / max(1, fb - fa)
            a, b = pa.get(osso, (0, 0, 0)), pb_.get(osso, (0, 0, 0))
            e = ease(t)
            return tuple(a[i] + (b[i] - a[i]) * e for i in range(3))
    return chaves[-1][1].get(osso, (0, 0, 0))


def animar_heroi(variante, lugar, para, barriga, fim, alvo_mao=None, lado_mao='R'):
    """Grava o gesto no herói, por cima da pose do mergulho, mais a investida
    do corpo. Com alvo_mao, coloca o herói para a palma chegar exatamente lá
    no quadro da sobra (duas passadas: anima, mede, desloca, anima de novo)."""
    lugar = _animar_heroi(variante, lugar, para, barriga, fim)
    if alvo_mao is not None:
        osso = 'Palm.R_024' if lado_mao == 'R' else 'Palm.L_010'

        def palma_em(q):
            cena.frame_set(q)
            bpy.context.view_layer.update()
            return HEROI.matrix_world @ HEROI.pose.bones[osso].tail
        # o quadro da extensão máxima de verdade (com a cascata, a mão chega
        # depois do fim do disparo): o mais perto do alvo entre 0 e 90
        q_sobra = min(range(0, 91), key=lambda q: (palma_em(q) - alvo_mao).length)
        erro = alvo_mao - palma_em(q_sobra)
        print('HEROI', variante, 'palma mais perto no quadro', q_sobra, 'errou por', round(erro.length, 2), 'm; corrigindo')
        lugar = _animar_heroi(variante, lugar + erro, para, barriga, fim)
        q2 = min(range(0, 91), key=lambda q: (palma_em(q) - alvo_mao).length)
        print('HEROI', variante, 'palma agora a', round((alvo_mao - palma_em(q2)).length * 100, 1), 'cm do alvo, no quadro', q2)
    return lugar


def _animar_heroi(variante, lugar, para, barriga, fim):
    ad = HEROI.animation_data or HEROI.animation_data_create()
    ad.action = None
    for t in list(ad.nla_tracks):
        ad.nla_tracks.remove(t)
    t0 = ad.nla_tracks.new()
    st = t0.strips.new('mergulho', 0, bpy.data.actions['mergulho'])
    st.extrapolation = 'HOLD'
    cena.frame_set(0)
    bpy.context.view_layer.update()
    # a pose base (do mergulho) de cada osso que o gesto mexe
    chaves, atraso, investida, tremor, especiais = gesto_da_variante(variante)
    ossos = set()
    for _, p, _ in chaves:
        ossos.update(p.keys())
    base = {n: HEROI.pose.bones[n].rotation_quaternion.copy() for n in ossos}
    eixos = {n: comum.eixos_do_osso(HEROI, n) for n in ossos}
    # a orientação do corpo: cabeça para ele, barriga para o miolo da massa
    cab, pei = base_do_corpo()
    R = rotacao_para(cab, pei, para.normalized(), barriga)
    HEROI.rotation_mode = 'QUATERNION'
    HEROI.rotation_quaternion = R.to_quaternion()
    direcao = para.normalized()
    rnd = random.Random(11)
    for f in range(fim + 1):
        for n in ossos:
            d, l, tz = interpolar(chaves, n, f, atraso, especiais)
            if tremor[0] <= f <= tremor[1] and n in ('UpArm.R_022', 'LowArm.R_023', 'Palm.R_024', 'UpArm.L_08', 'LowArm.L_09', 'Palm.L_010'):
                d += rnd.gauss(0, 0.9)
            q = base[n] @ Quaternion(eixos[n]['dobra'], g(d)) @ Quaternion(eixos[n]['lado'], g(l)) @ Quaternion(eixos[n]['torce'], g(tz))
            HEROI.pose.bones[n].rotation_mode = 'QUATERNION'
            HEROI.pose.bones[n].rotation_quaternion = q
            HEROI.pose.bones[n].keyframe_insert('rotation_quaternion', frame=f)
        # a investida do corpo
        av = 0.0
        for (fa, a), (fb, b) in zip(investida, investida[1:]):
            if fa <= f <= fb:
                t = (f - fa) / max(1, fb - fa)
                e = ease_sino_40(t) if b > a else ease_inout(t)  # avanço em sino, nunca em salto
                av = a + (b - a) * e
                break
        else:
            av = investida[-1][1] if f > investida[-1][0] else 0.0
        HEROI.location = lugar + direcao * av
        HEROI.keyframe_insert('location', frame=f)
    print('HEROI', variante, 'gesto gravado:', len(ossos), 'ossos, investida máxima', round(max(a for _, a in investida), 2), 'm')
    return lugar


def base_do_corpo():
    cena.frame_set(0)
    pb = HEROI.pose.bones
    cabeca = (pb['Head_06'].head - pb['Base_02'].head).normalized()
    peito = pb['Chest_04'].matrix.to_3x3() @ comum.frente_local(HEROI, 'Chest_04')
    peito = (peito - cabeca * peito.dot(cabeca)).normalized()
    return cabeca, peito


def rotacao_para(cabeca_obj, peito_obj, t, n):
    def base(a, b):
        c = a.cross(b).normalized()
        m = Matrix.Identity(3)
        m.col[0], m.col[1], m.col[2] = a, b, c
        return m
    n = (n - t * n.dot(t)).normalized()
    return base(t, n) @ base(cabeca_obj, peito_obj).inverted()


# ------------------------------------------------------------ cena e render
def principal():
    cena.frame_start, cena.frame_end = 0, FIM
    cena.render.fps = FPS
    animar_ele(FIM)
    cena.frame_set(0)
    bpy.context.view_layer.update()
    mao_dele = ELE.matrix_world @ ELE.pose.bones['hand_fk.R'].tail
    peito = ELE.matrix_world @ ELE.pose.bones['chest'].head
    # luz e chuva
    cena_luz.iluminar_cinema(peito=None, chuva=False)
    if not RAPIDO:
        cena_luz.chuva_procedural((30, 30, 34), (0, 0, 3), gotas=6000, comprimento=0.6, grossura=0.0075)
    bpy.data.worlds['mundo-tempestade'].node_tree.nodes['Background'].inputs['Color'].default_value = (0.11, 0.13, 0.16, 1)
    bpy.data.objects['recorte'].data.energy = 5.0
    bpy.data.objects['chave'].data.energy = 2.0
    ld = bpy.data.lights.new('luz-peito', 'POINT')
    ld.color, ld.energy, ld.shadow_soft_size = (0.35, 1.0, 0.45), 14.0, 0.25
    luz_peito = bpy.data.objects.new('luz-peito', ld)
    cena.collection.objects.link(luz_peito)
    luz_peito.parent = ELE
    luz_peito.parent_type = 'BONE'
    luz_peito.parent_bone = 'chest'
    luz_peito.location = (0, 0.12, 0.1)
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
    brilho.parent = ELE
    brilho.parent_type = 'BONE'
    brilho.parent_bone = 'chest'
    brilho.location = (0, 0.12, 0.09)
    # câmeras: A (a do storyboard) e um close no vão das mãos
    def camera(nome, de, para, fov=60.655, lente=None):
        cd = bpy.data.cameras.new(nome)
        cd.sensor_fit = 'VERTICAL'
        cd.sensor_height = 24.0
        cd.lens = lente or 12.0 / math.tan(math.radians(fov) / 2)
        cam = bpy.data.objects.new(nome, cd)
        cena.collection.objects.link(cam)
        cam.location = de
        cam.rotation_euler = (Vector(para) - Vector(de)).to_track_quat('-Z', 'Y').to_euler()
        return cam
    cam_a = camera('cam-A-lateral', (6.3, 0.2, 2.2), (0.0, 0.3, 2.05))
    # o close olha o vão: a mão erguida dele e um palmo acima, de lado
    vao = mao_dele + Vector((0, 0.03, 0.14))
    cam_close = camera('cam-close', vao + Vector((2.3, 0.5, 0.35)), vao, lente=45)
    res = (360, 640) if RAPIDO else (540, 960)
    cena.render.resolution_x, cena.render.resolution_y = res
    variantes = ['alcance', 'desesperado', 'cansado'] if VARIANTE == 'todas' else [VARIANTE]
    # o herói parte de cima, mergulhando com a cabeça para a mão erguida dele;
    # a mão de Adão: no quadro da sobra, a palma a 22 cm da mão dele
    alvo = mao_dele + Vector((0.0, 0.05, 0.22))
    lugar = Vector((0.1, 0.5, 2.6))
    para = alvo - lugar
    for v in variantes:
        animar_heroi(v, lugar, para, Vector((0, 1, 0.2)), FIM, alvo_mao=alvo)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, 'material', 'blender', f'conceito-{v}.blend'))
        for q in (0, 10, 17, 23, 28, 35, 40, 52, 61):
            cena.frame_set(q)
            cena.camera = cam_a
            comum.still(PASTA, f'{v}-A-{q:03d}.png')
        if not SEM_VIDEO:
            cena.camera = cam_a
            comum.video(PASTA, f'{v}-A-', 0, FIM)
            cena.camera = cam_close
            comum.video(PASTA, f'{v}-close-', 0, 85)
    print('CONCEITO pronto', PASTA)


principal()
