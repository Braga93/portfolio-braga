# B7, etapa 5: o "motor" das poses, usado pelas poses-chave do escolhido e
# dos clones. Não roda sozinho.
#
# Espaço do esqueleto: o boneco olha para -Y, +X é a ESQUERDA dele, Z para
# cima. Ângulos em graus, eixos do mundo (do esqueleto):
#   X+  = dobra para a frente;  Y+ = inclina para a esquerda;  Z+ = vira para
#   a esquerda.
# Braços e pernas são postos pelos alvos de IK (passo 2): uma direção no
# quadro do peito (ou do quadril), já girado pela coluna, e o alcance (fração
# do comprimento do membro; menos de 1 deixa a junta dobrada).

import math
import os
import sys

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bonecos_rosto_maos as RM  # noqa: E402  (as poses de mão da etapa 3)

MAOS = RM.POSES
DEDOS = RM.DEDOS


def atualizar():
    bpy.context.view_layer.update()


def zerar(esq):
    if esq.animation_data:
        esq.animation_data.action = None
    for pb in esq.pose.bones:
        for c in pb.constraints:
            c.mute = False
        pb.matrix_basis = Matrix()
        pb.rotation_mode = 'QUATERNION'
    atualizar()


def girar(esq, osso, eixo, graus):
    """Gira o osso em volta de um eixo do esqueleto, pela cabeça dele."""
    if not graus:
        return
    pb = esq.pose.bones[osso]
    atualizar()
    cabeca = pb.head.copy()
    R = Matrix.Rotation(math.radians(graus), 4, Vector(eixo).normalized())
    pb.matrix = Matrix.Translation(cabeca) @ R @ Matrix.Translation(-cabeca) @ pb.matrix
    atualizar()


def girar_xyz(esq, osso, x=0, y=0, z=0):
    for eixo, g in (((1, 0, 0), x), ((0, 1, 0), y), ((0, 0, 1), z)):
        girar(esq, osso, eixo, g)


def quadro(esq, osso):
    """A rotação do osso desde o repouso (3x3, no espaço do esqueleto)."""
    atualizar()
    pb = esq.pose.bones[osso]
    return pb.matrix.to_3x3() @ esq.data.bones[osso].matrix_local.to_3x3().inverted()


def por_alvo(esq, alvo, posicao, direcao_mao, torce=0.0):
    """Leva o osso de controle à posição, com a mão (ou o pé) apontando para
    direcao_mao e torcida em volta dela."""
    pb = esq.pose.bones[alvo]
    repouso = esq.data.bones[alvo].matrix_local
    eixo_repouso = repouso.to_3x3() @ Vector((0, 1, 0))
    gira = eixo_repouso.rotation_difference(direcao_mao.normalized())
    if torce:
        gira = Quaternion(direcao_mao.normalized(), math.radians(torce)) @ gira
    m = gira.to_matrix().to_4x4() @ Matrix(repouso.to_3x3()).to_4x4()
    m.translation = posicao
    pb.matrix = m
    atualizar()


def membro(esq, lado, tipo, direcao, alcance, polo, dobra_ponta=(0, 0), torce=0.0):
    """tipo 'braco' ou 'perna'. direcao e polo no quadro do peito (braço) ou
    do quadril (perna), antes da coluna girar. dobra_ponta: (graus para cima,
    graus para o lado) da mão ou do pé em relação ao antebraço ou à canela."""
    if tipo == 'braco':
        cima, baixo, ponta, alvo, polo_osso, ref = 'upperarm', 'lowerarm', 'hand', 'ik_mao', 'polo_cotovelo', 'spine_03'
    else:
        cima, baixo, ponta, alvo, polo_osso, ref = 'thigh', 'calf', 'foot', 'ik_pe', 'polo_joelho', 'pelvis'
    R = quadro(esq, ref)
    ossos = esq.data.bones
    comprimento = ossos[f'{cima}_{lado}'].length + ossos[f'{baixo}_{lado}'].length
    raiz = esq.pose.bones[f'{cima}_{lado}'].head.copy()
    d = (R @ Vector(direcao)).normalized()
    p = raiz + d * comprimento * alcance
    # A mão segue o antebraço; o pé fica em ângulo com a canela, como no repouso.
    if tipo == 'braco':
        aponta = d.copy()
    else:
        repouso_pe = ossos[f'{ponta}_{lado}'].matrix_local.to_3x3() @ Vector((0, 1, 0))
        aponta = R @ repouso_pe
    lado_eixo = (R @ Vector((1, 0, 0)))
    if dobra_ponta[0]:
        aponta = Matrix.Rotation(math.radians(dobra_ponta[0]), 3, lado_eixo) @ aponta
    if dobra_ponta[1]:
        aponta = Matrix.Rotation(math.radians(dobra_ponta[1]), 3, d.cross(lado_eixo).normalized()) @ aponta
    por_alvo(esq, f'{alvo}_{lado}', p, aponta, torce)
    meio = raiz + (p - raiz) * 0.5
    pp = esq.pose.bones[f'{polo_osso}_{lado}']
    m = pp.matrix.copy()
    m.translation = meio + (R @ Vector(polo)).normalized() * 0.4
    pp.matrix = m
    atualizar()


def alvo_em(esq, lado, tipo, posicao, aponta, polo, torce=0.0):
    """Como membro(), mas a mão (ou o pé) vai a um ponto exato do esqueleto
    (a mão no rosto, no peito, num tornozelo)."""
    alvo, polo_osso, cima = ('ik_mao', 'polo_cotovelo', 'upperarm') if tipo == 'braco' else ('ik_pe', 'polo_joelho', 'thigh')
    por_alvo(esq, f'{alvo}_{lado}', posicao, aponta, torce)
    raiz = esq.pose.bones[f'{cima}_{lado}'].head
    pp = esq.pose.bones[f'{polo_osso}_{lado}']
    m = pp.matrix.copy()
    m.translation = raiz + (posicao - raiz) * 0.5 + Vector(polo).normalized() * 0.4
    pp.matrix = m
    atualizar()


def mao(esq, lado, nome, ajuste=None):
    """Os dedos numa das poses da etapa 3 (aberta, garra, punho, apontando,
    agarrando). O pulso fica com o alvo, não aqui. ajuste: {dedo: (a, b, c)}
    soma graus a um dedo, para as mãos não ficarem iguais."""
    pose = MAOS[nome]
    ossos = esq.pose.bones
    eixo = 'XYZ'.index(RM.EIXO_DOBRA)
    for d_i, dedo in enumerate(DEDOS):
        extra = (ajuste or {}).get(dedo, (0, 0, 0))
        for j, angulo in enumerate(pose['dobra'][dedo]):
            o = ossos[f'{dedo}_0{j + 1}_{lado}']
            o.rotation_mode = 'XYZ'
            r = [0.0, 0.0, 0.0]
            r[eixo] = RM.SINAL_DOBRA * math.radians(angulo + extra[j])
            if j == 0:
                r[2] = math.radians(pose['abre'] * (d_i - 1.5) / 1.5) * (1 if lado == 'l' else -1)
            o.rotation_euler = r
    extra = (ajuste or {}).get('thumb', (0, 0, 0))
    for j, angulo in enumerate(pose['polegar']):
        o = ossos[f'thumb_0{j + 1}_{lado}']
        o.rotation_mode = 'XYZ'
        r = [0.0, 0.0, 0.0]
        r[eixo] = RM.SINAL_DOBRA * math.radians(angulo + extra[j])
        if j == 0:
            r[2] = math.radians(pose['opoe']) * (1 if lado == 'r' else -1)
        o.rotation_euler = r
    atualizar()


def posar(esq, p):
    """Aplica uma pose descrita num dicionário (ver bonecos_poses_escolhido)."""
    zerar(esq)
    for osso, (x, y, z) in p.get('coluna', {}).items():
        girar_xyz(esq, osso, x, y, z)
    for osso, (x, y, z) in p.get('ombros', {}).items():
        girar_xyz(esq, osso, x, y, z)
    for chave, m in p.get('membros', {}).items():
        tipo, lado = chave.split('_')
        if 'em' in m:
            m['em'](esq, lado, tipo)
        else:
            membro(esq, lado, tipo, m['dir'], m['alcance'], m['polo'], m.get('ponta', (0, 0)), m.get('torce', 0))
    for lado, (nome, ajuste) in p.get('maos', {}).items():
        mao(esq, lado, nome, ajuste)


def vento(esq, graus=(28, 7), manga=(22, 6), gravata=(30, 10)):
    """Abre as cadeias da roupa para fora (o ar da queda levanta o pano). Só
    para as prévias; no site quem faz isso são as molas."""
    atualizar()
    centro = esq.pose.bones['pelvis'].head.copy()
    raizes = [pb for pb in esq.pose.bones
              if pb.name.startswith(('sobretudo_', 'paleto_', 'gravata')) and '_01' in pb.name]
    for raiz in raizes:
        if 'manga' in raiz.name:
            primeiro, cada = manga
        elif raiz.name.startswith('gravata'):
            primeiro, cada = gravata
        else:
            primeiro, cada = graus
        pb, i = raiz, 0
        while pb:
            atualizar()
            direcao = (pb.tail - pb.head).normalized()
            if pb.name.startswith('gravata'):
                fora = quadro(esq, 'spine_03') @ Vector((0, -1, 0))
            elif 'manga' in pb.name:
                braco = raiz.parent
                eixo = (braco.tail - braco.head).normalized()
                fora = pb.head - braco.head
                fora -= eixo * fora.dot(eixo)
            else:
                fora = Vector((pb.head.x - centro.x, pb.head.y - centro.y, 0))
            eixo = direcao.cross(fora.normalized()) if fora.length > 1e-5 else Vector()
            if eixo.length > 1e-4:
                girar(esq, pb.name, eixo, primeiro if i == 0 else cada)
            filhos = [c for c in pb.children if c.name.startswith(pb.name.rsplit('_0', 1)[0])]
            pb = filhos[0] if filhos else None
            i += 1


def gravar_pose(esq):
    """A pose como rotação local de cada osso que deforma. pb.matrix já tem o
    resultado da IK; convertido para o espaço local, é a rotação que o osso
    teria sem os controles. Serve de chave para a animação."""
    atualizar()
    return {pb.name: [round(x, 5) for x in esq.convert_space(
        pose_bone=pb, matrix=pb.matrix, from_space='POSE', to_space='LOCAL').to_quaternion()]
        for pb in esq.pose.bones if esq.data.bones[pb.name].use_deform}


def renderizar_poses(figura, poses, saida, altura_m, vento_kw=None, atitude=None):
    """Cada pose de três quartos e de lado, com fundo transparente (para a
    silhueta), e o JSON com as rotações e a escala da tela. atitude: graus
    (x, y, z) para uma terceira vista com o boneco girado como fica no ar (o
    clone mergulha de cabeça), em volta do meio do corpo."""
    import json
    import bonecos_materiais as M
    esq = bpy.data.objects[f'{figura}-esqueleto']
    cena = bpy.context.scene
    cena.render.film_transparent = True
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.hide_render = not (o.parent == esq and not o.name.endswith(('_LOD1', '_LOD2')))
    centro = esq.matrix_world @ Vector((0, 0, 1.0))
    M.luzes_de_chuva(centro, 2.6)
    bpy.context.view_layer.objects.active = esq
    for o in bpy.context.selected_objects:
        o.select_set(False)
    esq.select_set(True)
    bpy.ops.object.mode_set(mode='POSE')
    dados = {}
    distancia, lente, altura = 5.2, 50, 760
    for nome, pose in poses.items():
        posar(esq, pose)
        vento(esq, **(vento_kw or {}))
        dados[nome] = gravar_pose(esq)
        for vista, direcao in (('34', (-0.55, -1, 0.15)), ('lado', (1, -0.2, 0.1))):
            M.camera(centro, direcao, distancia, lente=lente)
            M.renderizar(os.path.join(saida, f'pose-{figura}-{nome}-{vista}.png'), 560, altura)
        if atitude:
            original = esq.matrix_world.copy()
            R = Euler([math.radians(g) for g in atitude]).to_matrix().to_4x4()
            esq.matrix_world = Matrix.Translation(centro) @ R @ Matrix.Translation(-centro) @ original
            atualizar()
            M.camera(centro, (-0.55, -1, 0.15), distancia, lente=lente)
            M.renderizar(os.path.join(saida, f'pose-{figura}-{nome}-ar.png'), 560, altura)
            esq.matrix_world = original
            atualizar()
    zerar(esq)
    bpy.ops.object.mode_set(mode='OBJECT')
    # Pixels por metro na distância do boneco (para a silhueta de 80 px).
    px_m = lente / 1000 / distancia * altura / (cena.camera.data.sensor_width / 1000)
    with open(os.path.join(saida, f'poses-{figura}.json'), 'w', encoding='utf-8') as f:
        json.dump({'px_por_metro': px_m, 'altura_m': altura_m, 'poses': dados}, f, indent=1)
    print('POSES', figura, ', '.join(poses), 'px/m %.1f' % px_m)
