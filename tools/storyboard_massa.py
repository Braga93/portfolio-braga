# Fase 1 do plano da massa: os quadros-alvo (storyboard), montados no Blender
# com corpos PARADOS nos lugares certos, a câmera definida e a cena de luz
# para julgar. Nada de animação: é a imagem que cada marco do scroll precisa
# mostrar, para o Braga aprovar antes de animar.
#
# Marcos (progresso da seção → quadro da gravação de 440):
#   0,40 chegada · 0,55 perseguição · 0,65 bote 1 (a mão de Adão) ·
#   0,77 toque · 0,84 agarre e fechamento.
# Cada quadro é renderizado na câmera candidata A (lateral, como a referência)
# e, no bote, também na B (3/4 por baixo) e na câmera do site de hoje.
#
#   D:/blender/blender.exe -b material/blender/clone-agente-animado.blend -P tools/storyboard_massa.py -- <pasta> [--so 3] [--res 540x960]

import math
import os
import random
import sys

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cena_luz  # noqa: E402
import clone_enxame_comum as comum  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:]
PASTA = os.path.abspath(args[0])
SO = int(args[args.index('--so') + 1]) if '--so' in args else None
RES = [int(x) for x in (args[args.index('--res') + 1] if '--res' in args else '540x960').split('x')]
os.makedirs(PASTA, exist_ok=True)
cena = comum.cena
RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
QUADRO_FIXO = 100  # o quadro da cena em que tudo é avaliado
random.seed(3)

# ------------------------------------------------------------ o elenco
comum.limpar_cena()
N = 100  # o quadro 5 usa 58 + 28 + 5 = 91 corpos
clones = comum.copiar_clones(N)
for r in clones:
    ad = r.animation_data or r.animation_data_create()
    ad.action = None

# o protagonista, do arquivo do rig
rig_blend = os.path.join(RAIZ, 'material', 'blender', 'escolhido-rig.blend')
with bpy.data.libraries.load(rig_blend, link=False) as (src, dst):
    dst.objects = [n for n in src.objects if n == 'RIG_esc-pele' or n.startswith('esc-')]
for o in dst.objects:
    if o is not None:
        cena.collection.objects.link(o)
ELE = bpy.data.objects['RIG_esc-pele']
for b in ('upper_arm_parent.L', 'upper_arm_parent.R', 'thigh_parent.L', 'thigh_parent.R'):
    ELE.pose.bones[b]['IK_FK'] = 1.0


def pose_dele(variante):
    """A queda serena, de costas, mole: deitado no ar com a face para cima,
    cabeça tombada para trás, um braço erguido (o vento o leva para a frente
    do corpo), o outro caído, pernas dobradas. Variante: 'longe', 'perto',
    'tocado', 'preso'."""
    pb = ELE.pose.bones
    for b in pb:
        b.rotation_mode = 'XYZ'
        b.rotation_euler = (0, 0, 0)
    g = math.radians
    # tronco: leve arco para trás; cabeça tombada
    pb['spine_fk.001'].rotation_euler = (g(-6), 0, 0)
    pb['spine_fk.002'].rotation_euler = (g(-8), 0, 0)
    pb['neck'].rotation_euler = (g(-25), 0, g(8))
    pb['head'].rotation_euler = (g(-30), 0, g(10))
    # braço direito erguido para a frente do corpo (para a massa), cotovelo solto
    pb['upper_arm_fk.R'].rotation_euler = (g(70), g(10), g(-20))
    pb['forearm_fk.R'].rotation_euler = (g(35), 0, 0)
    pb['hand_fk.R'].rotation_euler = (g(20), 0, g(10))
    # braço esquerdo caído, meio aberto
    pb['upper_arm_fk.L'].rotation_euler = (g(25), g(-10), g(35))
    pb['forearm_fk.L'].rotation_euler = (g(30), 0, 0)
    pb['hand_fk.L'].rotation_euler = (g(15), 0, 0)
    # pernas dobradas, soltas
    pb['thigh_fk.L'].rotation_euler = (g(35), 0, g(8))
    pb['shin_fk.L'].rotation_euler = (g(45), 0, 0)
    pb['thigh_fk.R'].rotation_euler = (g(20), 0, g(-6))
    pb['shin_fk.R'].rotation_euler = (g(55), 0, 0)
    pb['foot_fk.L'].rotation_euler = (g(20), 0, 0)
    pb['foot_fk.R'].rotation_euler = (g(25), 0, 0)
    if variante == 'preso':
        pb['upper_arm_fk.R'].rotation_euler = (g(85), g(20), g(-30))
        pb['head'].rotation_euler = (g(-38), 0, g(15))


# ------------------------------------------------------------ como orientar um corpo
def base_do_corpo(r):
    cena.frame_set(QUADRO_FIXO)
    pb = r.pose.bones
    cabeca = (pb['Head_06'].head - pb['Base_02'].head).normalized()
    peito = pb['Chest_04'].matrix.to_3x3() @ comum.frente_local(r, 'Chest_04')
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


def por_pose(r, acao, quadro):
    """Deixa o clone na pose do quadro 'quadro' da ação, avaliada no QUADRO_FIXO."""
    ad = r.animation_data
    for t in list(ad.nla_tracks):
        ad.nla_tracks.remove(t)
    t = ad.nla_tracks.new()
    st = t.strips.new(acao, QUADRO_FIXO - quadro, bpy.data.actions[acao])
    st.extrapolation = 'HOLD'


CABECA_OBJ, PEITO_OBJ = None, None


def colocar(r, lugar, para, barriga, acao, quadro, giro=0.0):
    por_pose(r, acao, quadro)
    R = rotacao_para(CABECA_OBJ, PEITO_OBJ, para.normalized(), barriga)
    if giro:
        R = R @ Matrix.Rotation(giro, 3, CABECA_OBJ)
    r.location = lugar
    r.rotation_mode = 'QUATERNION'
    r.rotation_quaternion = R.to_quaternion()
    r.hide_render = False
    for c in r.children:
        c.hide_render = False


def esconder(r):
    r.hide_render = True
    for c in r.children:
        c.hide_render = True


# ------------------------------------------------------------ a massa de cada quadro
# poses disponíveis: ('mergulho', q) corpo esticado; ('caca-direita'|'caca-esquerda', 20) braço estendido;
# ('agarre-direita'|'agarre-esquerda', 24) as duas mãos à frente; ('arremessado', q) contorcido
POSES_ALCANCE = [('caca-direita', 20), ('caca-esquerda', 20), ('caca-direita', 14), ('caca-esquerda', 26),
                 ('agarre-direita', 24), ('agarre-esquerda', 24), ('agarre-direita', 16), ('agarre-esquerda', 30)]
POSES_CORPO = [('mergulho', 0), ('mergulho', 20), ('mergulho', 40), ('caca-direita', 8), ('caca-esquerda', 8), ('agarre-direita', 10)]


def montar_massa(centro, raio, alcance_para, quantos, quantos_dentro, semente, espalha=1.0):
    """Um amontoado arredondado em 'centro' (raio = (rx, ry, rz)): 'quantos'
    corpos na casca, 'quantos_dentro' por dentro; os voltados para ele
    estendem braços. Devolve os corpos usados."""
    rnd = random.Random(semente)
    usados = []
    k = 0
    for i in range(quantos + quantos_dentro):
        r = clones[k]
        k += 1
        # ponto na esfera unitária, mais denso embaixo (o lado dele)
        u = rnd.uniform(-1, 1)
        u = -abs(u) ** 0.7 if rnd.random() < 0.65 else u
        ang = rnd.uniform(0, 2 * math.pi)
        s = math.sqrt(max(0.0, 1 - u * u))
        d = Vector((s * math.cos(ang), s * math.sin(ang), u))
        prof = 1.0 if i < quantos else rnd.uniform(0.35, 0.8)
        lugar = Vector(centro) + Vector((d.x * raio[0], d.y * raio[1], d.z * raio[2])) * prof * espalha
        # para onde aponta: todos para ele (cabeça para baixo); os de cima e de
        # trás deitam ao longo da superfície, descendo por cima dos outros
        # (não apontam para fora: nada de ouriço)
        para_ele = (alcance_para - lugar).normalized()
        normal = d.normalized()
        baixo = Vector((0, 0, -1))
        tangente = (baixo - normal * baixo.dot(normal))
        tangente = tangente.normalized() if tangente.length > 1e-3 else para_ele
        mistura = 0.85 if d.z < -0.2 else 0.35
        para = (para_ele * mistura + tangente * (1 - mistura)).normalized()
        para = (para + Vector((rnd.gauss(0, 0.18), rnd.gauss(0, 0.18), rnd.gauss(0, 0.12)))).normalized()
        barriga = (Vector(centro) - lugar).normalized()  # barriga para o miolo
        barriga = (barriga + Vector((rnd.gauss(0, 0.4), rnd.gauss(0, 0.4), rnd.gauss(0, 0.4)))).normalized()
        voltado = d.z < -0.1 and i < quantos
        acao, q = rnd.choice(POSES_ALCANCE if (voltado and rnd.random() < 0.85) or rnd.random() < 0.3 else POSES_CORPO)
        colocar(r, lugar, para, barriga, acao, q, giro=rnd.uniform(-0.5, 0.5))
        usados.append(r)
    return usados, k


def heroi(k, lugar, alvo_mao, acao, quadro, barriga, giro=0.0):
    """Um herói: colocado para a mão estendida ficar perto de 'alvo_mao'
    (duas passadas: pousa, mede onde a mão ficou, corrige)."""
    r = clones[k]
    para = (alvo_mao - lugar).normalized()
    colocar(r, lugar, para, barriga, acao, quadro, giro)
    cena.frame_set(QUADRO_FIXO)
    bpy.context.view_layer.update()
    lado = 'Palm.R_024' if 'direita' in acao else 'Palm.L_010'
    mao = r.matrix_world @ r.pose.bones[lado].tail
    r.location = r.location + (alvo_mao - mao)
    return r


# ------------------------------------------------------------ câmera e luz
def camera(nome, de, para, fov=60.655):
    cd = bpy.data.cameras.new(nome)
    cd.sensor_fit = 'VERTICAL'
    cd.sensor_height = 24.0
    cd.lens = 12.0 / math.tan(math.radians(fov) / 2)
    cam = bpy.data.objects.new(nome, cd)
    cena.collection.objects.link(cam)
    cam.location = de
    cam.rotation_euler = (Vector(para) - Vector(de)).to_track_quat('-Z', 'Y').to_euler()
    return cam


# ------------------------------------------------------------ os quadros
# Ele está na origem, deitado ao longo de +y (cabeça para +y), face para cima
# (+z). A massa vem de cima (+z). A câmera A olha de +x para -x (lateral), na
# altura dele; a B, de 3/4 por baixo.
MARCOS = {
    1: dict(nome='0,40 chegada', centro=(0.3, 1.2, 5.6), raio=(2.1, 1.7, 1.3), casca=48, dentro=22, espalha=1.1,
            herois=[], ele='longe'),
    2: dict(nome='0,55 perseguição', centro=(0.2, 0.9, 4.3), raio=(2.1, 1.7, 1.2), casca=50, dentro=24, espalha=1.0,
            herois=[dict(lugar=(0.1, 0.6, 2.9), mao=(0.15, 0.55, 1.75), acao='caca-direita', q=20, barriga=(0, 1, 0.3))], ele='longe'),
    3: dict(nome='0,65 bote 1, a mão de Adão', centro=(0.1, 0.8, 3.6), raio=(2.1, 1.7, 1.2), casca=52, dentro=26, espalha=0.9,
            herois=[dict(lugar=(0.1, 0.5, 2.5), mao=None, adao=(0.0, 0.05, 0.22), acao='caca-direita', q=20, barriga=(0, 1, 0.2)),
                    dict(lugar=(-0.7, 1.1, 2.7), mao=(-0.45, 0.8, 1.6), acao='agarre-esquerda', q=24, barriga=(1, 0, 0.3)),
                    dict(lugar=(0.9, 0.2, 2.9), mao=(0.6, 0.1, 1.9), acao='caca-esquerda', q=18, barriga=(-1, 0, 0.3))], ele='perto'),
    4: dict(nome='0,77 toque', centro=(0.0, 0.7, 3.0), raio=(2.1, 1.7, 1.2), casca=54, dentro=26, espalha=0.9,
            herois=[dict(lugar=(0.1, 0.5, 2.0), mao=None, adao=(0.0, 0.0, 0.02), acao='caca-direita', q=20, barriga=(0, 1, 0.2)),
                    dict(lugar=(-0.6, 1.0, 2.1), mao=(-0.3, 0.7, 1.1), acao='agarre-esquerda', q=24, barriga=(1, 0, 0.3)),
                    dict(lugar=(0.8, 0.1, 2.2), mao=(0.4, 0.0, 1.0), acao='caca-esquerda', q=20, barriga=(-1, 0, 0.3)),
                    dict(lugar=(0.0, -0.4, 2.3), mao=(0.0, -0.5, 0.9), acao='agarre-direita', q=24, barriga=(0, -1, 0.3))], ele='tocado'),
    5: dict(nome='0,84 agarre e fechamento', centro=(0.0, 0.5, 1.8), raio=(2.1, 1.8, 1.2), casca=58, dentro=28, espalha=0.85,
            herois=[dict(lugar=(0.1, 0.5, 1.5), mao=(0.1, 0.4, 0.5), acao='agarre-direita', q=30, barriga=(0, 1, 0.2)),
                    dict(lugar=(-0.7, 0.9, 1.4), mao=(-0.3, 0.6, 0.4), acao='agarre-esquerda', q=30, barriga=(1, 0, 0.3)),
                    dict(lugar=(0.8, 0.0, 1.5), mao=(0.35, 0.0, 0.5), acao='caca-esquerda', q=22, barriga=(-1, 0, 0.3)),
                    dict(lugar=(0.0, -0.6, 1.6), mao=(0.0, -0.6, 0.6), acao='agarre-direita', q=28, barriga=(0, -1, 0.3)),
                    dict(lugar=(0.0, 1.5, 1.4), mao=(0.0, 1.3, 0.6), acao='caca-direita', q=22, barriga=(0, -1, 0.3))], ele='preso'),
}


def principal():
    global CABECA_OBJ, PEITO_OBJ
    cena.frame_set(QUADRO_FIXO)
    por_pose(clones[0], 'mergulho', 0)
    CABECA_OBJ, PEITO_OBJ = base_do_corpo(clones[0])
    # ele: deitado no ar, cabeça para +y, face para +z
    ELE.rotation_mode = 'XYZ'
    ELE.rotation_euler = (math.radians(-90), 0, 0)
    ELE.location = (0, -0.9, 0)  # o quadril perto da origem; a cabeça fica em y≈+0.7
    # luz: céu de tempestade mais claro (as roupas pretas lêem em silhueta,
    # como na referência), chuva cobrindo o quadro, e o verde fraco no peito
    cena_luz.iluminar_cinema(peito=None, chuva=True, caixa_chuva=(30, 30, 34), centro_chuva=(0, 0, 3))
    bpy.data.worlds['mundo-tempestade'].node_tree.nodes['Background'].inputs['Color'].default_value = (0.11, 0.13, 0.16, 1)
    bpy.data.objects['recorte'].data.energy = 5.0
    bpy.data.objects['chave'].data.energy = 2.0
    for no in bpy.data.node_groups['chuva'].nodes:
        if no.bl_idname == 'GeometryNodeDistributePointsInVolume':
            no.inputs['Density'].default_value = 6000 / (30 * 30 * 34)
    ld = bpy.data.lights.new('luz-peito', 'POINT')
    ld.color, ld.energy, ld.shadow_soft_size = (0.35, 1.0, 0.45), 14.0, 0.25
    luz_peito = bpy.data.objects.new('luz-peito', ld)
    cena.collection.objects.link(luz_peito)
    # o brilho em si: uma pequena esfera emissiva no peito (a luz fraca)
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
    # câmeras: A lateral (como a referência), B 3/4 por baixo, S a do site de hoje
    cam_a = camera('cam-A-lateral', (6.3, 0.2, 2.2), (0.0, 0.3, 2.05))
    cam_b = camera('cam-B-tres-quartos', (5.4, -4.6, 0.6), (0.0, 0.3, 2.1))
    cam_s = cena_luz.camera_do_site('cam-S-site', Vector((0, 0, 0)))
    cena.render.resolution_x, cena.render.resolution_y = RES
    for num, m in MARCOS.items():
        if SO and num != SO:
            continue
        pose_dele(m['ele'])
        cena.frame_set(QUADRO_FIXO)
        bpy.context.view_layer.update()
        peito = ELE.matrix_world @ ELE.pose.bones['chest'].head
        luz_peito.location = peito + Vector((0, 0, 0.12))
        brilho.location = peito + Vector((0, 0, 0.09))
        # a mão erguida dele: o alvo da mão de Adão (medida, não chutada)
        mao_dele = ELE.matrix_world @ ELE.pose.bones['hand_fk.R'].tail
        print('MAO DELE', num, tuple(round(x, 2) for x in mao_dele), 'peito', tuple(round(x, 2) for x in peito))
        usados, k = montar_massa(m['centro'], m['raio'], mao_dele, m['casca'], m['dentro'], semente=num, espalha=m['espalha'])
        for j, h in enumerate(m['herois']):
            alvo = mao_dele + Vector(h['adao']) if h.get('adao') else Vector(h['mao'])  # Adão: a um palmo da mão dele
            r = heroi(k, Vector(h['lugar']), alvo, h['acao'], h['q'], Vector(h['barriga']).normalized())
            usados.append(r)
            k += 1
        for r in clones[k:]:
            esconder(r)
        cena.frame_set(QUADRO_FIXO)
        cena.camera = cam_a
        comum.still(PASTA, f'quadro-{num}-A.png')
        if num == 3:
            cena.camera = cam_b
            comum.still(PASTA, f'quadro-{num}-B.png')
            cena.camera = cam_s
            comum.still(PASTA, f'quadro-{num}-site.png')
        print('QUADRO', num, m['nome'], 'corpos', len(usados))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, 'material', 'blender', 'storyboard-massa.blend'))
    print('STORYBOARD pronto', PASTA)


principal()
