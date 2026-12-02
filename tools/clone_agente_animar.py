# Clone: animação individual (passo 3 da aba "Coreografia dos clones").
#
# Monta os trechos (actions) a partir das poses-chave de clone_agente_poses.py:
#   mergulho          laço: o mergulho reto, com o ar mexendo os membros soltos
#   caca-direita      mira, bote, erro e reorganização com o braço direito
#   caca-esquerda     o mesmo com o esquerdo
#   agarre-direita    mira, bote e agarre (termina segurando)
#   agarre-esquerda   o mesmo com o esquerdo
#   segura            laço: uma mão segura o da frente, a outra procura
#   arremessado       erro, arremesso sem controle e volta ao mergulho
#   demo              a caçada inteira de um clone: 4 tentativas, cada uma mais
#                     rápida e mais perto, até agarrar (só para a prévia)
#
# A rotação do corpo (o mergulho de cabeça, o giro do arremesso) fica no osso
# raiz (Base_02), em volta da pelve: o objeto do clone não gira, e o site
# posiciona cada clone pela pelve. Nada de física: tudo é pose-chave.
#
#   D:/blender/blender.exe -b --factory-startup -P tools/clone_agente_animar.py -- <rig.glb> <saída.glb> <saída.blend> <pasta da prévia> [--sem-video]

import copy
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import clone_agente_poses as P  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:]
GLB, SAIDA_GLB, SAIDA_BLEND, PREVIA = args[:4]
SEM_VIDEO = '--sem-video' in args
FPS = 30
cena = bpy.context.scene


# ------------------------------------------------------------ espelho
def _base(nome):
    return nome.split('_')[0]


def espelhar(pose, rig):
    """A mesma pose com os lados trocados (esquerda <-> direita)."""
    por_base = {_base(b.name): b.name for b in rig.pose.bones}

    def troca(nome):
        b = _base(nome)
        if '.L' in b:
            return por_base[b.replace('.L', '.R')]
        if '.R' in b:
            return por_base[b.replace('.R', '.L')]
        return nome

    p = copy.deepcopy(pose)
    p['ossos'] = {troca(n): Vector((-v.x, v.y, v.z)) for n, v in pose['ossos'].items()}
    p['giros'] = {troca(n): (g[0], -g[1], -g[2]) for n, g in pose.get('giros', {}).items()}
    cx, cy, cz = pose['corpo']
    p['corpo'] = (cx, cy, -cz)
    p['maos'] = {('r' if k == 'l' else 'l'): v for k, v in pose.get('maos', {}).items()}
    if pose.get('alvo') is not None:
        ax, ay, az = pose['alvo']
        p['alvo'] = (-ax, ay, az)
    return p


def variante(pose, ossos=None, maos=None, corpo=None, giros=None):
    p = copy.deepcopy(pose)
    for n, v in (ossos or {}).items():
        p['ossos'][n] = v
    for k, v in (maos or {}).items():
        p['maos'][k] = v
    if corpo:
        p['corpo'] = corpo
    for n, g in (giros or {}).items():
        p.setdefault('giros', {})[n] = g
    return p


# ------------------------------------------------------------ captura
def capturar(rig, pose):
    """Posa e devolve {osso: (loc, quat)} com a rotação do corpo levada para o
    osso raiz, em volta da pelve; e o alvo e as palmas no mundo."""
    # Com uma action ativa, cada atualização da cena devolve aos ossos os
    # valores das curvas e estraga a captura: tira a action antes.
    if rig.animation_data:
        rig.animation_data.action = None
    P.posar(rig, pose)
    R = rig.matrix_world.to_3x3().normalized().to_4x4()
    base = rig.pose.bones['Base_02']
    pelve = base.bone.head_local.copy()
    giro = Matrix.Translation(pelve) @ R @ Matrix.Translation(-pelve)
    m_base = base.matrix.copy()
    rig.rotation_euler = (0, 0, 0)
    bpy.context.view_layer.update()
    base.matrix = giro @ m_base
    bpy.context.view_layer.update()
    reg = {pb.name: (pb.location.copy(), pb.rotation_quaternion.copy()) for pb in rig.pose.bones}
    alvo = giro @ Vector(pose['alvo']) if pose.get('alvo') is not None else None
    palmas = {s: (rig.matrix_world @ rig.pose.bones[n].tail) for s, n in (('l', 'Palm.L_010'), ('r', 'Palm.R_024'))}
    return reg, alvo, palmas


def gravar_trecho(rig, nome, chaves, laco=False):
    """chaves: [(quadro, registro)]. Cria a action, com os quatérnios no mesmo
    hemisfério de um quadro para o outro (sem giro de 360 no meio)."""
    rig.animation_data_create()
    act = bpy.data.actions.new(nome)
    act.use_fake_user = True
    rig.animation_data.action = act
    anterior = {}
    for quadro, reg in chaves:
        for pb in rig.pose.bones:
            loc, q = reg[pb.name]
            q = q.copy()
            if pb.name in anterior and anterior[pb.name].dot(q) < 0:
                q.negate()
            anterior[pb.name] = q
            pb.location = loc
            pb.rotation_quaternion = q
            pb.keyframe_insert('location', frame=quadro, group=pb.name)
            pb.keyframe_insert('rotation_quaternion', frame=quadro, group=pb.name)
    if laco:
        for fc in P_curvas(act):
            fc.modifiers.new('CYCLES')
    act.frame_range = (chaves[0][0], chaves[-1][0])
    act.use_frame_range = True
    print('TRECHO', nome, 'quadros', chaves[0][0], '-', chaves[-1][0], f'({(chaves[-1][0] - chaves[0][0]) / FPS:.2f} s)')
    return act


def P_curvas(act):
    """As F-curves de uma action (Blender 5: dentro das camadas/canais)."""
    try:
        return list(act.fcurves)
    except AttributeError:
        out = []
        for camada in act.layers:
            for faixa in camada.strips:
                for cb in faixa.channelbags:
                    out += list(cb.fcurves)
        return out


# ------------------------------------------------------------ principal
def principal():
    rig = P.carregar(GLB)
    P.medir_palmas(rig)
    po = P.POSES
    E = lambda nome: espelhar(po[nome], rig)  # noqa: E731

    # poses de base, dos dois lados
    mergulho = po['1-mergulho']
    mergulho_vento = variante(mergulho, ossos={
        'UpArm.L_08': P.V(0.38, 0.3, -1), 'LowArm.L_09': P.V(0.22, 0.5, -1),
        'UpArm.R_022': P.V(-0.3, 0.32, -1), 'LowArm.R_023': P.V(-0.15, 0.48, -1),
        'LowLeg.L_037': P.V(0.05, 0.38, -1), 'LowLeg.R_041': P.V(-0.04, 0.3, -1)},
        maos={'l': (0.15, 0.35), 'r': (0.2, 0.3)}, corpo=(13, 180, 3))
    mira_d, bote_d, erro_d = po['2-mira'], po['3-bote'], po['4-erro']
    reorg_d = po['5-reorganizacao']
    mira_e, erro_e, reorg_e = E('2-mira'), E('4-erro'), E('5-reorganizacao')
    bote_e = po['6-nova-tentativa']  # o bote com o braço esquerdo
    agarre_d = po['7-agarre']
    agarre_e = E('7-agarre')
    segura = po['8-segura']
    segura_b = variante(segura, ossos={'UpArm.R_022': P.V(-0.45, -0.4, 0.85), 'LowArm.R_023': P.V(-0.3, -0.55, 0.8),
                                       'Palm.R_024': P.V(-0.25, -0.6, 0.75)},
                        maos={'r': (0.6, 0.6)}, corpo=(15, 180, -12))
    arremesso = po['9-arremessado']
    arremesso_b = variante(arremesso, corpo=(130, 160, 75))

    C = {}

    def cap(nome, pose):
        if nome not in C:
            C[nome] = capturar(rig, pose)
        return C[nome]

    reg = lambda nome, pose: cap(nome, pose)[0]  # noqa: E731

    # ---- trechos para o site
    gravar_trecho(rig, 'mergulho', [(0, reg('mergulho', mergulho)), (30, reg('mergulho_vento', mergulho_vento)),
                                    (60, reg('mergulho', mergulho))], laco=True)
    gravar_trecho(rig, 'caca-direita', [(0, reg('mergulho', mergulho)), (12, reg('mira_d', mira_d)),
                                        (20, reg('bote_d', bote_d)), (27, reg('erro_d', erro_d)),
                                        (42, reg('reorg_d', reorg_d)), (50, reg('mergulho', mergulho))])
    gravar_trecho(rig, 'caca-esquerda', [(0, reg('mergulho', mergulho)), (12, reg('mira_e', mira_e)),
                                         (20, reg('bote_e', bote_e)), (27, reg('erro_e', erro_e)),
                                         (42, reg('reorg_e', reorg_e)), (50, reg('mergulho', mergulho))])
    gravar_trecho(rig, 'agarre-direita', [(0, reg('mergulho', mergulho)), (10, reg('mira_d', mira_d)),
                                          (16, reg('bote_d', bote_d)), (24, reg('agarre_d', agarre_d)),
                                          (36, reg('agarre_d', agarre_d))])
    gravar_trecho(rig, 'agarre-esquerda', [(0, reg('mergulho', mergulho)), (10, reg('mira_e', mira_e)),
                                           (16, reg('bote_e', bote_e)), (24, reg('agarre_e', agarre_e)),
                                           (36, reg('agarre_e', agarre_e))])
    gravar_trecho(rig, 'segura', [(0, reg('segura', segura)), (20, reg('segura_b', segura_b)),
                                  (40, reg('segura', segura))], laco=True)
    gravar_trecho(rig, 'arremessado', [(0, reg('erro_d', erro_d)), (10, reg('arremesso', arremesso)),
                                       (28, reg('arremesso_b', arremesso_b)), (46, reg('reorg_d', reorg_d)),
                                       (58, reg('mergulho', mergulho))])

    # ---- a demonstração: 4 tentativas, cada uma mais rápida e mais perto
    demo = []
    alvo_chaves = []
    t = 0

    def chave(quadro, nome, pose, alvo=None):
        r, a, palmas = cap(nome, pose)
        demo.append((quadro, r))
        if alvo is not None:
            alvo_chaves.append((quadro, alvo(a, palmas)))

    no_lugar = lambda a, pal: a  # noqa: E731

    def perto(lado, dist, para):
        """O alvo a 'dist' da palma que deu o bote, do lado para onde ele foge."""
        def f(a, pal):
            fuga = (C[para][1] - pal[lado])
            fuga.z = 0
            return pal[lado] + (fuga.normalized() * dist if fuga.length > 1e-6 else Vector())
        return f

    # tentativa 1 (direita, lenta): erra por um palmo
    chave(0, 'mergulho', mergulho, no_lugar)
    chave(22, 'mira_d', mira_d, no_lugar)
    chave(34, 'bote_d', bote_d, perto('r', 0.24, 'erro_d'))
    chave(42, 'erro_d', erro_d, no_lugar)
    chave(60, 'reorg_d', reorg_d, no_lugar)
    # tentativa 2 (esquerda, mais rápida): raspa nos dedos
    chave(70, 'mira_e', mira_e, no_lugar)
    chave(78, 'bote_e', bote_e, perto('l', 0.11, 'erro_e'))
    chave(85, 'erro_e', erro_e, no_lugar)
    chave(100, 'reorg_e', reorg_e, no_lugar)
    # tentativa 3 (direita): toca e escorrega
    chave(108, 'mira_d', mira_d, no_lugar)
    chave(114, 'bote_d', bote_d, perto('r', 0.0, 'erro_d'))
    chave(120, 'agarre_d', agarre_d, perto('r', 0.02, 'erro_d'))
    chave(127, 'erro_d', erro_d, no_lugar)
    chave(140, 'reorg_d', reorg_d, no_lugar)
    # tentativa 4 (esquerda, a mais rápida): agarra e não solta
    chave(146, 'mira_e', mira_e, no_lugar)
    chave(151, 'bote_e', bote_e, perto('l', 0.0, 'erro_e'))
    chave(158, 'agarre_e', agarre_e, perto('l', 0.0, 'erro_e'))
    agarre_e_b = variante(agarre_e, corpo=(24, 180, -10))
    chave(180, 'agarre_e_b', agarre_e_b, perto('l', 0.0, 'erro_e'))
    chave(205, 'agarre_e', agarre_e, perto('l', 0.0, 'erro_e'))
    gravar_trecho(rig, 'demo', demo)

    # o alvo animado (só na prévia; não vai para o GLB)
    alvo_ob = bpy.data.objects.get('alvo')
    alvo_ob.hide_render = False
    rig.animation_data.action = bpy.data.actions['demo']
    for quadro, pos in alvo_chaves:
        alvo_ob.location = pos
        alvo_ob.keyframe_insert('location', frame=quadro)

    # ---- exporta o clone com os trechos (sem o alvo)
    rig.animation_data.action = bpy.data.actions['mergulho']
    for o in bpy.data.objects:
        o.select_set(o == rig or o.parent == rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=SAIDA_GLB, export_format='GLB', use_selection=True, export_skins=True,
                              export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True,
                              export_frame_range=False, export_anim_single_armature=True)
    print('GLB', SAIDA_GLB)
    bpy.ops.wm.save_as_mainfile(filepath=SAIDA_BLEND)
    print('BLEND', SAIDA_BLEND)

    # ---- prévia: vídeo da demonstração e quadros soltos
    os.makedirs(PREVIA, exist_ok=True)
    rig.animation_data.action = bpy.data.actions['demo']
    cena.frame_start, cena.frame_end = 0, 205
    cena.render.fps = FPS
    P.luzes_camera()
    cam = P.camera('cam-demo', (-1, -1.15, 0.25), Vector((0.1, 0.0, 0.75)), 3.3)
    cena.camera = cam
    cena.render.resolution_x = cena.render.resolution_y = 720
    for q in (0, 22, 34, 42, 78, 85, 114, 120, 127, 151, 158, 205):
        cena.frame_set(q)
        cena.render.filepath = os.path.join(PREVIA, f'demo-{q:03d}.png')
        bpy.ops.render.render(write_still=True)
        print('PNG', q)
    if SEM_VIDEO:
        return
    ims = cena.render.image_settings
    try:
        ims.media_type = 'VIDEO'
    except (AttributeError, TypeError):
        pass
    ims.file_format = 'FFMPEG'
    cena.render.ffmpeg.format = 'MPEG4'
    cena.render.ffmpeg.codec = 'H264'
    cena.render.ffmpeg.constant_rate_factor = 'HIGH'
    cena.render.filepath = os.path.join(PREVIA, 'demo-')
    bpy.ops.render.render(animation=True)
    print('VIDEO pronto')


principal()
