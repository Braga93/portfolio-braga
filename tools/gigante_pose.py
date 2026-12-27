# As poses do gigante (docs/portfolio/pilulas/Plano das pílulas.md, PL3): as funções que põem cada pose
# nos ossos. Módulo de tools/gigante_poses.py; roda dentro do Blender.
#
# A mão aberta é a do modelo, como o Braga aprovou em 2026-12-20: nenhum osso gira.
#
# A mão fechada segue três regras de mão de verdade (pesquisa de 2026-12-20, depois de o Braga
# achar a primeira versão grotesca):
# - a cascata: os dedos dobram mais do indicador para o mínimo (e-Hand, "cascade"); o indicador
#   chega a uns 62° no nó, 92° no meio e 50° na ponta (amplitude ativa medida, PMC6558380);
# - a convergência: fechados, os dedos apontam todos para o mesmo ponto, o polo de baixo do
#   escafoide, junto da base do polegar (e-Hand; Yale Handipedia). Dedos que dobram paralelos
#   se cruzam ou se abrem: era o defeito principal;
# - o polegar: cruza por cima da falange do meio do indicador e do médio, apontando para baixo
#   a uns 45°, e gira lá embaixo, junto do pulso (Proko, "Drawing a perfect fist").
# Os ângulos são em graus, no eixo de cada osso: X dobra para a palma, Z abre ou junta.

import math

import bpy
from mathutils import Matrix, Vector

DEDOS = ('indicador', 'medio', 'anelar', 'minimo')
# (nó, junta do meio, junta da ponta) de um punho frouxo: fechado, mas sem aperto.
FECHADA = {'indicador': (58, 92, 46), 'medio': (63, 96, 50), 'anelar': (68, 98, 52), 'minimo': (74, 98, 52)}
CABECA_NA_LENTE = dict(a_frente_da_camera=0.17, inclina=20, tomba=7, vira=-6)


def _eixo(osso, i):
    return (osso.matrix_local.to_3x3() @ Vector([1.0 if k == i else 0.0 for k in range(3)])).normalized()


def convergir(arm, nome, suf):
    """O giro, em volta da normal da palma, que alinha o dedo com a reta que vem do escafoide."""
    b = arm.data.bones[f'{nome}.01.{suf}']
    n = _eixo(b, 2)
    pol, med = arm.data.bones[f'polegar.01.{suf}'], arm.data.bones[f'medio.01.{suf}']
    escafoide = pol.head_local + (med.head_local - pol.head_local).normalized() * 0.012
    d0 = b.tail_local - b.head_local
    d0 = (d0 - n * d0.dot(n)).normalized()
    d1 = b.head_local - escafoide
    d1 = (d1 - n * d1.dot(n)).normalized()
    return math.atan2(d0.cross(d1).dot(n), d0.dot(d1))


def zerar(arm):
    for pb in arm.pose.bones:
        pb.rotation_mode = 'XYZ'
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)


def fechar_dedos(arm, quanto=1.0):
    for suf in ('R', 'L'):
        for nome in DEDOS:
            for i, graus in enumerate(FECHADA[nome]):
                junta = convergir(arm, nome, suf) * quanto if i == 0 else 0.0
                arm.pose.bones[f'{nome}.{i + 1:02d}.{suf}'].rotation_euler = (math.radians(graus * quanto), 0, junta)


def polegar_por_cima(arm, suf):
    """Acha os giros do polegar que deixam a ponta dele sobre a falange do meio do dedo médio,
    cruzando o indicador. Busca simples; os modificadores das malhas ficam desligados enquanto dura."""
    desligados = []
    for ob in bpy.data.objects:
        if ob.type == 'MESH':
            for m in ob.modifiers:
                if m.show_viewport:
                    m.show_viewport = False
                    desligados.append(m)
    pb = [arm.pose.bones[f'polegar.{i:02d}.{suf}'] for i in (1, 2, 3)]
    m2, i2 = arm.pose.bones[f'medio.02.{suf}'], arm.pose.bones[f'indicador.02.{suf}']
    bpy.context.view_layer.update()
    palmar = (m2.matrix.to_3x3() @ Vector((0, 0, 1))).normalized()  # para onde a falange dobrada "olha"
    meio_m, meio_i = (m2.head + m2.tail) / 2, (i2.head + i2.tail) / 2
    alvo = meio_m - palmar * 0.0135  # por fora do dedo, encostado: sem fresta entre o polegar e os dedos
    rumo = (meio_m - meio_i).normalized()
    melhor = (1e9, None)

    def custo(v):
        pb[0].rotation_euler = (math.radians(v[0]), math.radians(v[1]), math.radians(v[2]))
        pb[1].rotation_euler = (math.radians(v[3]), 0, 0)
        pb[2].rotation_euler = (math.radians(v[4]), 0, 0)
        bpy.context.view_layer.update()
        ponta = pb[2].tail
        ao_longo = (pb[2].tail - pb[2].head).normalized()
        base = (pb[1].head - meio_i - (-palmar) * 0.016).length  # a falange de baixo passa por cima do indicador
        return (ponta - alvo).length + 0.012 * (1 - ao_longo.dot(rumo)) + 0.25 * base

    for rx in range(0, 61, 12):
        for ry in range(-20, 21, 10):  # pouco giro no próprio eixo: é o que torce a pele da base
            for rz in range(-50, 51, 10):
                for j1 in (10, 25, 40):
                    for j2 in (15, 35, 55):
                        c = custo((rx, ry, rz, j1, j2))
                        if c < melhor[0]:
                            melhor = (c, (rx, ry, rz, j1, j2))
    v = list(melhor[1])
    passo = 6.0
    while passo > 0.7:  # afina em volta do melhor
        mudou = False
        for k in range(5):
            for d in (-passo, passo):
                w = list(v)
                w[k] += d
                c = custo(w)
                if c < melhor[0] - 1e-6:
                    melhor, v, mudou = (c, tuple(w)), w, True
        if not mudou:
            passo /= 2
    custo(v)
    for m in desligados:
        m.show_viewport = True
    bpy.context.view_layer.update()
    return [round(x, 1) for x in v], round(melhor[0] * 1000, 1)


def maos_fechadas(arm):
    fechar_dedos(arm)
    return {suf: polegar_por_cima(arm, suf) for suf in ('R', 'L')}


# O punho, pelas referências do Sketchfab (2026-12-20, a pedido do Braga, que achou os punhos
# de antes grotescos): seis mãos com ossos baixadas e medidas (docs/portfolio/pilulas/Plano das pílulas.md).
# O que elas ensinaram:
# - os dedos dobram menos do que eu vinha pondo, e quase por igual nas três juntas: uns 40° a 57°
#   no nó e uns 58° em cada uma das outras ("Standard Hand Topo For Ray II", de ChamberSu). Antes
#   eram até 88°, 102° e 62°: o dedo entrava na palma;
# - a palma tem um osso por dedo, e eles giram um pouco ao fechar ("Rigged hand", de Elena FF, e
#   "First Person hands rigged", de David Fischer): a palma vira concha;
# - o polegar não cruza até o dedo médio: pousa no lado do indicador.
PUNHO = {'indicador': (40, 60, 58), 'medio': (54, 60, 58), 'anelar': (56, 58, 58), 'minimo': (50, 58, 58)}
PALMA_FECHA = {'indicador': 2, 'medio': 0, 'anelar': 6, 'minimo': 10}  # graus: o lado do mínimo fecha mais
# De costas o punho pede o nó mais dobrado, para a primeira falange descer reta e esconder o resto;
# as outras duas juntas ficam nas medidas das referências, para o dedo não entrar na palma.
PUNHO_DE_COSTAS = {'indicador': (70, 80, 58), 'medio': (76, 82, 58), 'anelar': (78, 82, 58), 'minimo': (76, 80, 58)}
CONCHA = {'indicador': (20, 34, 16), 'medio': (26, 40, 20), 'anelar': (32, 46, 23), 'minimo': (38, 50, 25)}


def dobrar(arm, tabela, quanto_converge=1.0, palma=1.0):
    for suf in ('R', 'L'):
        for nome in DEDOS:
            pb = arm.pose.bones.get(f'palma.{nome}.{suf}')
            if pb:
                pb.rotation_euler = (math.radians(PALMA_FECHA[nome] * palma), 0, 0)
            for i, graus in enumerate(tabela[nome]):
                junta = convergir(arm, nome, suf) * quanto_converge if i == 0 else 0.0
                arm.pose.bones[f'{nome}.{i + 1:02d}.{suf}'].rotation_euler = (math.radians(graus), 0, junta)


def polegar_no_indicador(arm, suf):
    """Acha os giros do polegar que pousam a ponta dele no lado do indicador dobrado, com o
    menor giro que der. Os modificadores das malhas ficam desligados enquanto a busca dura."""
    desligados = []
    for ob in bpy.data.objects:
        if ob.type == 'MESH':
            for m in ob.modifiers:
                if m.show_viewport:
                    m.show_viewport = False
                    desligados.append(m)
    pb = [arm.pose.bones[f'polegar.{i:02d}.{suf}'] for i in (1, 2, 3)]
    m2, i2 = arm.pose.bones[f'medio.02.{suf}'], arm.pose.bones[f'indicador.02.{suf}']
    bpy.context.view_layer.update()
    meio_m, meio_i = (m2.head + m2.tail) / 2, (i2.head + i2.tail) / 2
    para_fora = (meio_i - meio_m).normalized()  # do médio para o indicador: o lado do polegar
    palmar = (i2.matrix.to_3x3() @ Vector((0, 0, 1))).normalized()
    alvo = meio_i + para_fora * 0.015 - palmar * 0.004
    melhor = (1e9, None)

    def custo(v):
        pb[0].rotation_euler = (math.radians(v[0]), math.radians(v[1]), math.radians(v[2]))
        pb[1].rotation_euler = (math.radians(v[3]), 0, 0)
        pb[2].rotation_euler = (math.radians(v[4]), 0, 0)
        bpy.context.view_layer.update()
        return (pb[2].tail - alvo).length + 0.00012 * (abs(v[0]) + 2 * abs(v[1]) + abs(v[2]) + abs(v[3]) + abs(v[4]))

    for rx in range(0, 49, 12):
        for ry in range(-20, 21, 10):
            for rz in range(-50, 51, 10):
                for j1 in (5, 20, 35):
                    for j2 in (10, 25, 40):
                        c = custo((rx, ry, rz, j1, j2))
                        if c < melhor[0]:
                            melhor = (c, (rx, ry, rz, j1, j2))
    v = list(melhor[1])
    passo = 6.0
    while passo > 0.7:
        mudou = False
        for k in range(5):
            for d in (-passo, passo):
                w = list(v)
                w[k] += d
                c = custo(w)
                if c < melhor[0] - 1e-6:
                    melhor, v, mudou = (c, tuple(w)), w, True
        if not mudou:
            passo /= 2
    custo(v)
    for m in desligados:
        m.show_viewport = True
    bpy.context.view_layer.update()
    return [round(x, 1) for x in v], round(melhor[0] * 1000, 1)


def punho(arm, tabela=PUNHO):
    """O punho de palma para cima, pelas referências."""
    dobrar(arm, tabela)
    return {suf: polegar_no_indicador(arm, suf) for suf in ('R', 'L')}


def maos_de_costas(arm):
    """O punho de costas: fechado e virado, com os nós dos dedos para cima. É o gesto de
    "escolha uma mão": o que se vê é o dorso liso e a fileira dos nós; os dedos ficam por baixo."""
    achado = punho(arm, PUNHO_DE_COSTAS)
    for suf in ('R', 'L'):
        arm.pose.bones[f'mao.{suf}'].rotation_euler = (0, math.pi, 0)
    return achado


def maos_em_concha(arm):
    """A mão solta, meio fechada, de palma para cima: os dedos só curvam, sem encostar na palma."""
    dobrar(arm, CONCHA, quanto_converge=0.6, palma=0.5)
    for suf in ('R', 'L'):
        for i, graus in enumerate((14, 16, 14)):
            arm.pose.bones[f'polegar.{i + 1:02d}.{suf}'].rotation_euler = (math.radians(graus), 0, 0)


def cabeca_na_lente(arm, cam, c=CABECA_NA_LENTE):
    """A cabeça baixa: a lente do olho direito dele vai para a frente da câmera, e a cabeça inclina."""
    osso = arm.data.bones['cabeca']
    pivo = osso.head_local.copy()
    lente = bpy.data.objects['Oculos.03']
    meio_da_lente = sum((v.co for v in lente.data.vertices), Vector()) / len(lente.data.vertices)
    frente = (cam.matrix_world.to_3x3() @ Vector((0, 0, -1))).normalized()
    alvo = cam.matrix_world.translation + frente * c['a_frente_da_camera']
    R = Matrix.Rotation(math.radians(c['vira']), 4, 'Z') @ Matrix.Rotation(math.radians(c['tomba']), 4, 'Y') @ Matrix.Rotation(math.radians(c['inclina']), 4, 'X')
    gira = Matrix.Translation(pivo) @ R @ Matrix.Translation(-pivo)
    arm.pose.bones['cabeca'].matrix = Matrix.Translation(alvo - gira @ meio_da_lente) @ gira @ osso.matrix_local
    return alvo, frente
