# A última luz, Q3 (docs/portfolio/queda/A última luz.md): a queda dele por física.
#
# Ele cai de costas, desfalecido. No quadro de quem cai, a gravidade some e o
# ar vem de baixo: o vento empurra os membros soltos para cima e a turbulência
# os sacode. Em vez de um pêndulo por membro (tools/escolhido_queda.py,
# simular_vento), um corpo mole de verdade: cada segmento é um corpo rígido,
# ligado ao de cima por uma junta com limites e uma mola fraca que puxa de
# volta para a pose desfalecido-a da F1 (tools/queda_poses.py). Assim o
# balanço de um antebraço puxa o braço, o peso passa de um segmento a outro, e
# nada fica simétrico nem sincronizado.
#
# O tronco não é físico: anda devagar e pouco, por chaves (Regras: "tronco:
# rotação lenta e pequena"). Pescoço, cabeça, braços e pernas são soltos.
#
# Uso, no Blender aberto (pelo MCP):
#   exec(open(r"D:\new_portifolio\tools\ultima_luz_q3_queda.py", encoding="utf-8").read())
#   tudo()   # ou, passo a passo:
#   novo_arquivo(); ele = carregar_ele(); montar(ele); simular(); medir(); assar(ele)
#   suavizar_contatos(ele); dedos_vivos(ele); penetracao(ele)
#   previa(ele, "cima"); previa(ele, "perto")

import importlib
import json
import math
import os
import sys

import bpy
from bpy_extras import anim_utils
from mathutils import Matrix, Quaternion, Vector

RAIZ = r"D:\new_portifolio"
TOOLS = os.path.join(RAIZ, "tools")
if TOOLS not in sys.path:
    sys.path.insert(0, TOOLS)
ARQUIVO = os.path.join(RAIZ, "material", "blender", "ultima-luz-q3.blend")
PASTA = os.path.join(RAIZ, "material", "queda", "ultima-luz", "q3")
FPS = 30
SEGUNDOS = 24
FIM = 1 + SEGUNDOS * FPS

# Os segmentos soltos: nome, osso FK do Rigify, segmento pai, raio (m), massa (kg),
# período da mola (s): quanto tempo leva para voltar, e os limites da junta em graus
# (x, y, z) em volta da pose de partida. Cotovelo e joelho dobram só em x (y e z
# travados: com ±3-4° eles viviam no batente e tremiam). Os limites são largos de
# propósito: o batente do Bullet é duro, e cada encontro com ele virava um tranco
# (medido em 06/12: todo pico coincidia com ombro, quadril ou pescoço no limite).
# Quem segura o membro é a mola; o limite é só a parede de segurança.
SEGMENTOS = [
    ("pescoco", "neck", "tronco", 0.05, 1.2, 1.6, (30, 12, 22)),
    ("cabeca", "head", "pescoco", 0.10, 5.0, 2.0, (22, 14, 16)),
    ("braco.R", "upper_arm_fk.R", "tronco", 0.05, 2.2, 1.2, (80, 35, 80)),
    ("antebraco.R", "forearm_fk.R", "braco.R", 0.04, 1.4, 0.98, (45, 0, 0)),
    ("mao.R", "hand_fk.R", "antebraco.R", 0.035, 0.45, 0.9, (40, 12, 30)),
    ("braco.L", "upper_arm_fk.L", "tronco", 0.05, 2.2, 1.28, (80, 35, 80)),
    ("antebraco.L", "forearm_fk.L", "braco.L", 0.04, 1.4, 1.05, (45, 0, 0)),
    ("mao.L", "hand_fk.L", "antebraco.L", 0.035, 0.45, 1.0, (40, 12, 30)),
    ("coxa.R", "thigh_fk.R", "tronco", 0.075, 9.0, 2.1, (45, 15, 28)),
    ("canela.R", "shin_fk.R", "coxa.R", 0.05, 3.8, 1.8, (32, 0, 0)),
    ("pe.R", "foot_fk.R", "canela.R", 0.04, 1.0, 1.1, (26, 8, 16)),
    ("coxa.L", "thigh_fk.L", "tronco", 0.075, 9.0, 2.3, (45, 15, 28)),
    ("canela.L", "shin_fk.L", "coxa.L", 0.05, 3.8, 1.9, (32, 0, 0)),
    ("pe.L", "foot_fk.L", "canela.L", 0.04, 1.0, 1.2, (26, 8, 16)),
]
# O ar: vento de baixo para cima (+Z no quadro da F1), com rajadas, e turbulência
# que sobe com ele (o ar passa pelo corpo, não fica parado em volta).
# Medido em 06/12: turbulência 30 deixava as mãos a 0,15 m/s (parado); 400 a 1,6 m/s
# (agitado demais); 150 a 0,9 m/s. O alvo: mãos perto de 1 m/s nas rajadas.
# O vento constante só levanta os braços (com 10 eles iam à vertical); quem dá vida
# é a turbulência. Ombro e cotovelo foram firmados (períodos x0,8 e x0,75) pelo
# mesmo motivo, sem perder velocidade nas mãos.
# Desacordado (Braga, 2026-12-08): com turbulência 220 e as rajadas a 5 as mãos
# iam a 0,7-1,3 m/s em boa parte da queda e ele parecia acordado, se mexendo. Um
# corpo sem tônus balança devagar, levado pelo ar: turbulência mais fraca e de
# padrão maior (varia mais devagar no corpo), rajadas mais suaves e o giro das
# juntas mais amortecido. A medida é serenidade() (SERENO).
AR = {
    "vento": 2.5, "rajada": 3.0, "turbulencia": 90.0, "tamanho": 0.7, "subida": 1.5,
    "amortece_linear": 0.35, "amortece_giro": 0.8, "mola_amortece": 0.7,
}
# Pescoço e cabeça: mola mais dura (o vento constante os deixava no batente) e mais
# amortecidos, para seguirem lentos (Regras: a cabeça não chacoalha).
AMORTECE_GIRO = {"pescoco": 0.85, "cabeca": 0.85}
# A mola do pescoço carrega a cabeça: 5 kg pendurados, ~27x a inércia do próprio
# pescoço em volta da junta. Sem contar a cabeça, a mola era quase nula e o
# pescoço passava 24% do tempo acima de 20° (medido em 06/12). Nos membros os
# períodos foram afinados já com a carga de fato, então ficam como estão.
CARREGA = {"pescoco": ["cabeca"]}
# O ar entra aos poucos no começo (em quadros), sem tranco de partida.
ENTRADA = 45
# A pose de queda parte da desfalecido-a da F1, com os braços baixados. Na F1 o
# antebraço direito sobe 70° acima do plano do corpo: de cima (o ângulo do site)
# ele encurta e não se nota, mas a mola puxa de volta para ele e, com o vento,
# o braço ficava na vertical, lendo como "ele estende a mão" (medido em 06/12).
# Elevação alvo em graus acima do plano do corpo: (braço, antebraço). Desiguais.
BRACOS = {"R": (16.0, 28.0), "L": (4.0, 20.0)}
# As mãos: na F1 o pulso caía 45° (direita) e 35° (esquerda), a "mão mole".
# Grande no site, isso lia como mão torta, um gancho (Braga, 2026-12-06). Agora
# a mão segue a linha do antebraço e sobe um pouco acima dela (graus), o que o
# ar de baixo também faria com uma mão solta. Desiguais.
MAOS = {"R": 8.0, "L": 3.0}
# O tronco: quanto gira, devagar, em graus, em volta de cada eixo do mundo.
TRONCO = {"x": 4.0, "y": 6.0, "z": 5.0}

# O ar segue o giro dele na tela (Braga, 2026-12-08). No site ele entra em pé,
# tomba de costas e, sem parar, gira 270° no sentido horário até ficar em pé de
# novo (scenes/queda-coreografia.js: cabecaNaTela), enquanto a rua, que diz para
# onde ele cai, gira 65° no sentido anti-horário (giroDaRua). O ar vem sempre de
# onde ele cai: dos pés quando está de pé, das costas quando está deitado e, no
# giro, passa pela cabeça, pelo peito e pelos pés até voltar perto das costas.
# Antes o ar vinha sempre de baixo (+Z), das costas, mesmo quando ele estava de
# bruços em relação à rua.
# No quadro da F1 (cabeça em -X, um pouco para cima; peito em +Z; o site o vê
# pelo lado +Y), o ar sopra no plano XZ no ângulo 90° − subida da cabeça + R
# (graus a partir de +X), com R = a cabeça na tela − o giro da rua.
# Os números vêm do site, quadro a quadro, em coreografia.json (gravado por
# node tools/medicao/fluidez.mjs --blender): uma fonte só para o site e a física.
COREOGRAFIA = os.path.join(PASTA, "coreografia.json")
# False: o ar de sempre, de baixo (+Z), como na versão aprovada em 06/12 (v4).
VENTO_GIRA = True
# A entrada (Braga, 2026-12-08): ele entra em pé, como quem cai de costas de um
# prédio, e só deita depois. A primeira versão o prendia reto e duro até 0,2 e
# o soltava de uma vez; o Braga achou a entrada dura. O raciocínio agora: ele
# já está desacordado quando aparece. O que dá o drama é o corpo inteiro
# tombando como uma peça só (o tronco e as coxas, quase retos); o que diz
# "desacordado" é o resto estar solto desde o primeiro quadro, cada parte no
# seu tempo (a regra 2 da receita: as partes não começam juntas):
# - a cabeça cai para trás primeiro, devagar, como num desmaio;
# - os braços sobem aos poucos, levados pelo ar que vem dos pés, sem nunca
#   ficarem parados, e chegam à pose da queda quando ele já está de costas,
#   bem devagar no fim (lombada 3-4), para a mão não sair rápido na soltura;
# - as mãos e os dedos ficam moles o tempo todo (a pose de pé não os estica);
# - as pernas são as últimas: ficam quase retas (os pés um pouco apontados) e
#   só amolecem quando ele está quase deitado.
# Os segmentos soltos ficam presos (cinemáticos): vão da pose da F1 à pose de pé
# até "vai" (fora da tela) e, de lá, cada grupo volta à pose da F1 na sua
# lombada (GRUPOS_DE_PE: início, fim e expoentes, em rolagem), sem parar e sem
# tranco. Todos chegam parados à F1 em "solta", quando caem na física, que sai
# do repouso com as molas folgadas (elas guardam a pose do quadro 1). A mistura
# é osso a osso, no esqueleto, para as juntas não se separarem; o degrau da
# soltura é alisado depois (suavizar_soltura).
# A pose de pé, em graus: quanto as pernas e os braços abrem para o lado, a dobra
# do joelho e do cotovelo e quanto os pés apontam para baixo.
DE_PE = {"vai": 0.14, "solta": 0.3, "perna": 4.0, "joelho": 5.0, "pe": 25.0, "braco": 14.0, "cotovelo": 15.0}
GRUPOS_DE_PE = {
    "cabeca": (("neck", "head"), (0.14, 0.27, 3, 3)),
    "bracos": (tuple(f"{o}.{l}" for l in "RL" for o in ("upper_arm_fk", "forearm_fk", "hand_fk")), (0.14, 0.3, 3, 4)),
    "pernas": (tuple(f"{o}.{l}" for l in "RL" for o in ("thigh_fk", "shin_fk", "foot_fk")), (0.16, 0.3, 3, 3)),
}


def curvas(obj):
    """As curvas da ação do objeto (no Blender 5 elas ficam num channelbag por slot)."""
    ad = obj.animation_data
    if ad is None or ad.action is None:
        return None
    cb = anim_utils.action_get_channelbag_for_slot(ad.action, ad.action_slot)
    return cb.fcurves if cb else None


def _trecho(p, a, b):
    return min(max((p - a) / (b - a), 0.0), 1.0)


def _lombada(t, a, b):
    """Como lombada() de queda-coreografia.js: a soma de uma velocidade que sai do
    repouso e volta a ele, com o pico em (a-1)/(a+b-2). De 0 a 1."""
    n = a + b - 1
    return sum(math.comb(n, j) * t ** j * (1 - t) ** (n - j) for j in range(a, n + 1))


_COREOGRAFIA = None


def coreografia():
    """O site quadro a quadro (COREOGRAFIA): rolagem, cabeça na tela e giro da rua."""
    global _COREOGRAFIA
    if _COREOGRAFIA is None:
        with open(COREOGRAFIA, encoding="utf-8") as arq:
            _COREOGRAFIA = json.load(arq)
        assert len(_COREOGRAFIA["quadros"]) == FIM, "coreografia.json com outro número de quadros"
    return _COREOGRAFIA


def _no_quadro(quadro, chave):
    q = coreografia()["quadros"]
    return q[min(max(int(quadro), 1), FIM) - 1][chave]


def progresso_em(quadro):
    """A rolagem do site em que a gravação mostra este quadro."""
    return _no_quadro(quadro, "rolagem")


def quadro_em(progresso):
    a, b = coreografia()["gravacao"]
    return 1 + round((FIM - 1) * _trecho(progresso, a, b))


def cabeca_na_tela(quadro):
    """Para onde a cabeça dele aponta na tela (graus, 0 à direita, anti-horário)."""
    return _no_quadro(quadro, "cabeca")


def giro_da_rua(quadro):
    """Quanto a rua (para onde ele cai) girou na tela, anti-horário, em graus."""
    return _no_quadro(quadro, "rua")


def rumo_do_ar(quadro):
    """O ângulo do ar no plano XZ do quadro da F1 (graus a partir de +X; 90 é +Z)."""
    if not VENTO_GIRA:
        return 90.0
    return 90.0 - coreografia()["subida_da_cabeca"] + cabeca_na_tela(quadro) - giro_da_rua(quadro)


def ar_em(quadro):
    """Para onde o ar sopra, no quadro da F1 (vetor unitário)."""
    a = math.radians(rumo_do_ar(quadro))
    return Vector((math.cos(a), 0.0, math.sin(a)))


def novo_arquivo():
    """Uma cena nova, sem nada da Q1, gravada como ultima-luz-q3.blend."""
    cena = bpy.data.scenes.new("q3")
    bpy.context.window.scene = cena
    for s in list(bpy.data.scenes):
        if s != cena:
            bpy.data.scenes.remove(s)
    bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
    cena.render.fps = FPS
    cena.frame_start, cena.frame_end = 1, FIM
    bpy.ops.wm.save_as_mainfile(filepath=ARQUIVO)
    return cena


def carregar_ele():
    """O escolhido de material/blender/escolhido-rig.blend, na pose desfalecido-a da F1."""
    import escolhido_queda as EQ
    import queda_poses as QP
    importlib.reload(EQ)
    importlib.reload(QP)
    ele = EQ.carregar(RAIZ, lugar=(0, 0, 0))
    QP.zerar(ele)
    QP.medir_palma_dele(ele)
    QP.medir_dobras(ele, QP.JUNTAS_DELE, "ele")
    QP.posar_escolhido(ele, "desfalecido-a")
    bpy.context.view_layer.update()
    for lado, (braco, antebraco) in BRACOS.items():
        elevar(ele, f"upper_arm_fk.{lado}", braco)
        elevar(ele, f"forearm_fk.{lado}", antebraco)
    for lado, graus in MAOS.items():
        alinhar_mao(ele, lado, graus)
    return ele


def alinhar_mao(ele, lado, graus):
    """Põe a mão na linha do antebraço, 'graus' acima dela (no plano vertical do
    antebraço), girando em volta do pulso; a torção da mão fica como estava."""
    w = ele.matrix_world
    fa, h = ele.pose.bones[f"forearm_fk.{lado}"], ele.pose.bones[f"hand_fk.{lado}"]
    df = (w @ fa.tail - w @ fa.head).normalized()
    eixo = df.cross(Vector((0, 0, 1))).normalized()
    alvo = Matrix.Rotation(math.radians(graus), 3, eixo) @ df  # d x Z: girar positivo levanta
    pulso = w @ h.head
    dh = (w @ h.tail - pulso).normalized()
    giro = dh.rotation_difference(alvo).to_matrix().to_4x4()
    no_mundo = Matrix.Translation(pulso) @ giro @ Matrix.Translation(-pulso)
    h.matrix = w.inverted() @ no_mundo @ w @ h.matrix
    bpy.context.view_layer.update()


def elevacao(ele, osso):
    """Graus do osso acima do plano do corpo (ele deitado de costas, peito em +Z)."""
    pb = ele.pose.bones[osso]
    d = (ele.matrix_world @ pb.tail - ele.matrix_world @ pb.head).normalized()
    return math.degrees(math.asin(max(-1.0, min(1.0, d.z))))


def elevar(ele, osso, graus):
    """Gira o osso em volta da cabeça dele, no plano vertical que o contém, até a
    elevação pedida. Os filhos vão junto; a torção do osso não muda."""
    pb = ele.pose.bones[osso]
    w = ele.matrix_world
    cabeca = w @ pb.head
    d = (w @ pb.tail - cabeca).normalized()
    eixo = d.cross(Vector((0, 0, 1)))
    if eixo.length < 1e-6:
        return
    eixo.normalize()
    # d x Z: girar positivo em volta dele levanta o osso.
    giro = Matrix.Rotation(math.radians(graus - elevacao(ele, osso)), 4, eixo)
    no_mundo = Matrix.Translation(cabeca) @ giro @ Matrix.Translation(-cabeca)
    pb.matrix = w.inverted() @ no_mundo @ w @ pb.matrix
    bpy.context.view_layer.update()


def _mundo(ele, osso):
    pb = ele.pose.bones[osso]
    return ele.matrix_world @ pb.matrix, (ele.matrix_world @ pb.head), (ele.matrix_world @ pb.tail)


def _capsula(nome, raio, comprimento):
    """Um cilindro ao longo do +Y local, como o osso."""
    import bmesh
    malha = bpy.data.meshes.new(nome)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=raio, radius2=raio, depth=max(comprimento, raio))
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(-90), 3, "X"))
    bm.to_mesh(malha)
    bm.free()
    return bpy.data.objects.new(nome, malha)


def _colecao(nome):
    col = bpy.data.collections.get(nome)
    if col is None:
        col = bpy.data.collections.new(nome)
        bpy.context.scene.collection.children.link(col)
    return col


def _so(obj):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)


def montar(ele):
    """Os corpos rígidos, as juntas e o ar, a partir da pose atual dele."""
    cena = bpy.context.scene
    cena.frame_set(1)
    if cena.rigidbody_world is None:
        bpy.ops.rigidbody.world_add()
    rbw = cena.rigidbody_world
    rbw.collection = _colecao("rd-corpos")
    rbw.constraints = _colecao("rd-juntas")
    rbw.substeps_per_frame = 20
    rbw.solver_iterations = 40
    rbw.point_cache.frame_start, rbw.point_cache.frame_end = 1, FIM
    rbw.effector_weights.gravity = 0.0
    cena.use_gravity = False
    cena.gravity = (0, 0, 0)
    corpos = _colecao("rd-corpos")
    juntas = _colecao("rd-juntas")
    ajuda = _colecao("rd-ajuda")

    # O tronco: cinemático, preso ao peito dele (anda com o rig).
    mat, cabeca, cauda = _mundo(ele, "spine_fk.002")
    tronco = _capsula("rd-tronco", 0.14, (cauda - cabeca).length)
    corpos.objects.link(tronco)
    tronco.matrix_world = mat @ Matrix.Translation((0, (cauda - cabeca).length / 2, 0))
    _so(tronco)
    if tronco.rigid_body is None:
        bpy.ops.rigidbody.object_add()
    tronco.rigid_body.type = "PASSIVE"
    tronco.rigid_body.kinematic = True
    tronco.rigid_body.collision_shape = "BOX"
    tronco.rigid_body.collision_collections = [i == 0 for i in range(20)]
    mw = tronco.matrix_world.copy()
    tronco.parent = ele
    tronco.parent_type = "BONE"
    tronco.parent_bone = "spine_fk.002"
    tronco.matrix_world = mw
    tronco.hide_render = True

    # Peito, barriga e quadril: anteparos que andam com o tronco, só para as mãos.
    for parte in ("peito", "barriga", "quadril"):
        vs, fs = casco(pontos_da_parte(parte))
        malha = bpy.data.meshes.new(f"rd-col-{parte}")
        malha.from_pydata(vs, [], fs)
        col = bpy.data.objects.new(f"rd-col-{parte}", malha)
        corpos.objects.link(col)
        _so(col)
        if col.rigid_body is None:
            bpy.ops.rigidbody.object_add()
        col.rigid_body.type = "PASSIVE"
        col.rigid_body.kinematic = True
        col.rigid_body.collision_shape = "CONVEX_HULL"
        col.rigid_body.use_margin = True
        col.rigid_body.collision_margin = MARGEM
        col.rigid_body.friction = 0.3
        col.rigid_body.collision_collections = [j in CAMADAS[parte] for j in range(20)]
        col.parent = ele
        col.matrix_parent_inverse = ele.matrix_world.inverted()
        col.hide_render = True

    objetos = {"tronco": tronco}
    for i, (nome, osso, pai, raio, massa, periodo, limites) in enumerate(SEGMENTOS):
        mat, cabeca, cauda = _mundo(ele, osso)
        comprimento = (cauda - cabeca).length
        obj = _capsula(f"rd-{nome}", raio, comprimento)
        corpos.objects.link(obj)
        # A origem no meio do osso (o centro de massa), orientada como o osso.
        obj.matrix_world = mat @ Matrix.Translation((0, comprimento / 2, 0))
        _so(obj)
        if obj.rigid_body is None:
            bpy.ops.rigidbody.object_add()
        rb = obj.rigid_body
        rb.type = "ACTIVE"
        rb.mass = massa
        # Caixa e não cápsula: a cápsula do Bullet é sempre ao longo do Z local, e o
        # osso aponta em Y; a caixa segue a malha e dá a inércia de uma barra.
        rb.collision_shape = "BOX"
        if nome in GRUPOS:
            # Quem colide usa o casco da própria malha (mão com os dedos, coxa com o
            # sobretudo), em coordenadas do corpo; a origem segue no meio do osso.
            vs, fs = casco(pontos_da_parte(nome))
            inv = obj.matrix_world.inverted()
            malha = bpy.data.meshes.new(f"rd-{nome}")
            malha.from_pydata([inv @ v for v in vs], [], fs)
            velha = obj.data
            obj.data = malha
            bpy.data.meshes.remove(velha)
            rb.collision_shape = "CONVEX_HULL"
            rb.use_margin = True
            rb.collision_margin = MARGEM
        rb.friction = 0.3
        rb.restitution = 0.0
        rb.linear_damping = AR["amortece_linear"]
        rb.angular_damping = AMORTECE_GIRO.get(nome, AR["amortece_giro"])
        rb.collision_collections = [j in CAMADAS[nome] for j in range(20)]
        obj.hide_render = True
        # O alvo que o osso copia: na cabeça do osso, como o osso, preso à cápsula.
        alvo = bpy.data.objects.new(f"rd-alvo-{nome}", None)
        ajuda.objects.link(alvo)
        alvo.empty_display_size = 0.03
        alvo.parent = obj
        alvo.matrix_parent_inverse = obj.matrix_world.inverted()
        alvo.matrix_world = mat
        objetos[nome] = obj

        # A junta: na cabeça do osso, orientada como ele.
        junta = bpy.data.objects.new(f"rd-junta-{nome}", None)
        juntas.objects.link(junta)
        junta.empty_display_size = 0.05
        junta.matrix_world = mat
        _so(junta)
        if junta.rigid_body_constraint is None:
            bpy.ops.rigidbody.constraint_add()
        c = junta.rigid_body_constraint
        c.type = "GENERIC_SPRING"
        c.spring_type = "SPRING2"
        c.object1 = objetos[pai]
        c.object2 = obj
        c.disable_collisions = True
        for eixo in "xyz":
            setattr(c, f"use_limit_lin_{eixo}", True)
            setattr(c, f"limit_lin_{eixo}_lower", 0.0)
            setattr(c, f"limit_lin_{eixo}_upper", 0.0)
        # A mola de cada eixo: período escolhido, pelo momento de inércia da barra.
        inercia = massa * comprimento**2 / 3
        for outro in CARREGA.get(nome, []):
            _, o_osso, _, _, o_massa, *_ = next(x for x in SEGMENTOS if x[0] == outro)
            _, o_cabeca, o_cauda = _mundo(ele, o_osso)
            d = ((o_cabeca + o_cauda) / 2 - cabeca).length
            inercia += o_massa * (d**2 + (o_cauda - o_cabeca).length ** 2 / 12)
        rigidez = inercia * (2 * math.pi / periodo) ** 2
        for eixo, graus in zip("xyz", limites):
            setattr(c, f"use_limit_ang_{eixo}", True)
            setattr(c, f"limit_ang_{eixo}_lower", -math.radians(graus))
            setattr(c, f"limit_ang_{eixo}_upper", math.radians(graus))
            setattr(c, f"use_spring_ang_{eixo}", True)
            setattr(c, f"spring_stiffness_ang_{eixo}", rigidez)
            setattr(c, f"spring_damping_ang_{eixo}", AR["mola_amortece"])

    if _aba(0, 0) in ele.pose.bones:
        montar_abas(ele, objetos, corpos, juntas, ajuda)

    for nome, tipo in (("rd-vento", "WIND"), ("rd-turbulencia", "TURBULENCE")):
        campo = bpy.data.objects.get(nome)
        if campo is None:
            campo = bpy.data.objects.new(nome, None)
            ajuda.objects.link(campo)
            _so(campo)
            bpy.ops.object.forcefield_toggle()
        campo.field.type = tipo
        campo.location = (0, 0, -1.5)
        campo.rotation_euler = (0, 0, 0)
    ar()
    animar_tronco(ele)
    return objetos


def ar(vento=None, rajada=None, turbulencia=None, tamanho=None, subida=None):
    """O vento de baixo, com rajadas (ruído na força), e a turbulência subindo pelo corpo."""
    vento = AR["vento"] if vento is None else vento
    rajada = AR["rajada"] if rajada is None else rajada
    turbulencia = AR["turbulencia"] if turbulencia is None else turbulencia
    tamanho = AR["tamanho"] if tamanho is None else tamanho
    subida = AR["subida"] if subida is None else subida
    t = bpy.data.objects["rd-turbulencia"]
    t.field.size = tamanho
    t.field.flow = 0.0
    t.field.seed = 7
    if t.animation_data:
        t.animation_data_clear()
    # A turbulência anda com o ar (o padrão passa pelo corpo na direção do ar).
    onde = Vector((0, 0, -1.5))
    for f in range(1, FIM + 1):
        if f > 1:
            onde = onde + ar_em(f - 1) * (subida / FPS)
        if f == 1 or f == FIM or f % 3 == 1:
            t.location = onde
            t.keyframe_insert("location", frame=f)
    t.field.strength = 0.0
    t.keyframe_insert("field.strength", frame=1)
    t.field.strength = turbulencia
    t.keyframe_insert("field.strength", frame=1 + ENTRADA)
    for fc in curvas(t):
        for k in fc.keyframe_points:
            k.interpolation = "LINEAR" if fc.data_path == "location" else "BEZIER"
    w = bpy.data.objects["rd-vento"]
    w.field.flow = 0.0
    if w.animation_data:
        w.animation_data_clear()
    w.field.strength = 0.0
    w.keyframe_insert("field.strength", frame=1)
    w.field.strength = vento
    w.keyframe_insert("field.strength", frame=1 + ENTRADA)
    # O vento sopra no +Z do objeto: girar em volta de Y leva +Z a ar_em().
    w.rotation_mode = "XYZ"
    for f in range(1, FIM + 1):
        if f == 1 or f == FIM or f % 3 == 1:
            w.rotation_euler = (0.0, math.radians(90.0 - rumo_do_ar(f)), 0.0)
            w.keyframe_insert("rotation_euler", index=1, frame=f)
    m = next(fc for fc in curvas(w) if fc.data_path == "field.strength").modifiers.new("NOISE")
    m.scale = 45
    m.strength = rajada
    m.phase = 3.0
    m.use_restricted_range = True
    m.frame_start, m.frame_end = 1, FIM
    m.blend_in = ENTRADA
    for fc in curvas(w):
        if fc.data_path == "rotation_euler":
            for k in fc.keyframe_points:
                k.interpolation = "LINEAR"


def apontar(ele, osso, alvo):
    """Gira o osso em volta da cabeça dele até apontar para 'alvo' (no mundo), pelo
    menor giro. Os filhos vão junto."""
    pb = ele.pose.bones[osso]
    w = ele.matrix_world
    cabeca = w @ pb.head
    d = (w @ pb.tail - cabeca).normalized()
    giro = d.rotation_difference(alvo.normalized()).to_matrix().to_4x4()
    no_mundo = Matrix.Translation(cabeca) @ giro @ Matrix.Translation(-cabeca)
    pb.matrix = w.inverted() @ no_mundo @ w @ pb.matrix
    bpy.context.view_layer.update()


def dobrar(ele, osso, alvo):
    """Como apontar(), mas só em volta do X do osso (cotovelo e joelho são
    dobradiças na física): o giro que mais aproxima o osso de 'alvo'."""
    pb = ele.pose.bones[osso]
    w = ele.matrix_world
    eixo = (w.to_3x3() @ pb.matrix.to_3x3() @ Vector((1, 0, 0))).normalized()
    cabeca = w @ pb.head
    d = (w @ pb.tail - cabeca).normalized()
    a = (d - d.dot(eixo) * eixo).normalized()
    b = (alvo - alvo.dot(eixo) * eixo).normalized()
    angulo = a.angle(b) * (1.0 if a.cross(b).dot(eixo) > 0 else -1.0)
    no_mundo = Matrix.Translation(cabeca) @ Matrix.Rotation(angulo, 4, eixo) @ Matrix.Translation(-cabeca)
    pb.matrix = w.inverted() @ no_mundo @ w @ pb.matrix
    bpy.context.view_layer.update()


POSADOS = ("neck", "head") + tuple(f"{b}.{l}" for l in ("R", "L") for b in (
    "upper_arm_fk", "forearm_fk", "hand_fk", "thigh_fk", "shin_fk", "foot_fk"))


def pose_de_pe(ele):
    """A pose de pé (DE_PE): o corpo esticado na linha do tronco, como em pé, mas no
    quadro da F1 (o tombo é o site que faz). Devolve {osso: matrix_basis} dos
    ossos que mudam; a pose dele volta à da F1."""
    guardada = {pb.name: pb.matrix_basis.copy() for pb in ele.pose.bones}
    w = ele.matrix_world
    peito = ele.pose.bones["spine_fk.002"]
    cima = (w @ peito.tail - w @ peito.head).normalized()  # para a cabeça
    frente = Vector((0, 0, 1))
    frente = (frente - frente.dot(cima) * cima).normalized()  # o peito
    lado = cima.cross(frente).normalized()
    centro = w @ peito.head

    def rad(chave):
        return math.radians(DE_PE[chave])

    apontar(ele, "neck", cima)
    apontar(ele, "head", cima)
    for l in ("R", "L"):
        s = 1.0 if (w @ ele.pose.bones[f"upper_arm_fk.{l}"].head - centro).dot(lado) > 0 else -1.0
        abre = s * lado
        apontar(ele, f"upper_arm_fk.{l}", -cima * math.cos(rad("braco")) + abre * math.sin(rad("braco")))
        antebraco = -cima * math.cos(rad("cotovelo")) + frente * math.sin(rad("cotovelo")) + abre * math.sin(rad("braco"))
        dobrar(ele, f"forearm_fk.{l}", antebraco)
        # A mão fica como na F1 em relação ao antebraço: mole.
        apontar(ele, f"thigh_fk.{l}", -cima * math.cos(rad("perna")) + abre * math.sin(rad("perna")))
        dobrar(ele, f"shin_fk.{l}", -cima * math.cos(rad("joelho")) - frente * math.sin(rad("joelho")) + abre * math.sin(rad("perna")))
        apontar(ele, f"foot_fk.{l}", frente * math.cos(rad("pe")) - cima * math.sin(rad("pe")))
    de_pe = {o: ele.pose.bones[o].matrix_basis.copy() for o in POSADOS}
    for pb in ele.pose.bones:
        pb.matrix_basis = guardada[pb.name]
    bpy.context.view_layer.update()
    return de_pe


def pose_misturada(ele, de_pe, peso):
    """Onde cada segmento solto fica com a pose 'peso' do caminho entre a da F1 (0)
    e a de pé (1), misturada osso a osso (as juntas não se separam). 'peso' é um
    número ou {osso: número}. Devolve {nome: matriz do corpo rígido no mundo}; a
    pose volta à da F1."""
    f1 = {o: ele.pose.bones[o].matrix_basis.copy() for o in POSADOS}
    for o in POSADOS:
        k = peso[o] if isinstance(peso, dict) else peso
        a, b = f1[o].decompose(), de_pe[o].decompose()
        q = a[1].slerp(b[1], k)
        ele.pose.bones[o].matrix_basis = Matrix.LocRotScale(a[0].lerp(b[0], k), q, a[2].lerp(b[2], k))
    bpy.context.view_layer.update()
    out = {}
    for nome, osso, *_ in SEGMENTOS:
        mat, cab, cau = _mundo(ele, osso)
        out[nome] = mat @ Matrix.Translation((0, (cau - cab).length / 2, 0))
    for o in POSADOS:
        ele.pose.bones[o].matrix_basis = f1[o]
    bpy.context.view_layer.update()
    return out


def prender_de_pe(ele):
    """Prende os segmentos soltos no caminho de DE_PE: da F1 à pose de pé, nela, e de
    volta à F1, soltando-os parados na F1. Onde a pose de pé passa do limite de
    uma junta (que é contado a partir da F1), o limite abre até ela, com folga:
    ele é só a parede de segurança. Eixo travado (dobradiça) não abre: o
    cotovelo e o joelho de pé só dobram (dobrar). Devolve os quadros, as juntas
    abertas e o que sobrar fora das dobradiças (graus)."""
    de_pe = pose_de_pe(ele)
    q_vai, q_solta = (quadro_em(DE_PE[k]) for k in ("vai", "solta"))
    pais = {n: p for n, _, p, *_ in SEGMENTOS}
    em_pe = pose_misturada(ele, de_pe, 1.0)
    abertas, fora = {}, {}
    for nome, m_pe in em_pe.items():
        m_f1 = bpy.data.objects[f"rd-{nome}"].matrix_world
        if pais[nome] != "tronco":
            pai = bpy.data.objects[f"rd-{pais[nome]}"].matrix_world
            rel_f1, rel_pe = pai.inverted() @ m_f1, em_pe[pais[nome]].inverted() @ m_pe
        else:
            rel_f1, rel_pe = m_f1, m_pe
        delta = (rel_f1.to_quaternion().inverted() @ rel_pe.to_quaternion()).to_euler("XYZ")
        junta = bpy.data.objects[f"rd-junta-{nome}"].rigid_body_constraint
        for eixo, ang in zip("xyz", delta):
            if not getattr(junta, f"use_limit_ang_{eixo}"):
                continue
            limite = getattr(junta, f"limit_ang_{eixo}_upper")
            if limite < 1e-6:
                if abs(ang) > math.radians(3):
                    fora[f"{nome}.{eixo}"] = round(math.degrees(ang), 1)
                continue
            if abs(ang) > 0.9 * limite:
                novo = abs(ang) + math.radians(10)
                setattr(junta, f"limit_ang_{eixo}_lower", -novo)
                setattr(junta, f"limit_ang_{eixo}_upper", novo)
                abertas[f"{nome}.{eixo}"] = (round(math.degrees(limite)), round(math.degrees(novo)))

    def peso_em(f):
        if f <= q_vai:  # de pé, fora da tela
            t = (f - 1) / (q_vai - 1)
            k = t * t * t * (t * (6 * t - 15) + 10)
            return {o: k for o in POSADOS}
        p = progresso_em(f)
        pesos = {}
        for ossos, (de, ate, a, b) in GRUPOS_DE_PE.values():
            k = 1.0 - _lombada(_trecho(p, de, ate), a, b)
            pesos.update({o: k for o in ossos})
        return pesos

    objetos = {nome: bpy.data.objects[f"rd-{nome}"] for nome in em_pe}
    for obj in objetos.values():
        obj.rotation_mode = "QUATERNION"
    antes = {}
    for f in range(1, q_solta + 1):
        mats = pose_misturada(ele, de_pe, peso_em(f))
        for nome, obj in objetos.items():
            obj.matrix_world = mats[nome]
            q = obj.rotation_quaternion.copy()
            if nome in antes:
                q.make_compatible(antes[nome])
                obj.rotation_quaternion = q
            antes[nome] = q
            obj.keyframe_insert("location", frame=f)
            obj.keyframe_insert("rotation_quaternion", frame=f)
    for nome, obj in objetos.items():
        obj.rigid_body.kinematic = True
        obj.keyframe_insert("rigid_body.kinematic", frame=1)
        obj.keyframe_insert("rigid_body.kinematic", frame=q_solta)
        obj.rigid_body.kinematic = False
        obj.keyframe_insert("rigid_body.kinematic", frame=q_solta + 1)
        for fc in curvas(obj):
            for k in fc.keyframe_points:
                k.interpolation = "CONSTANT" if fc.data_path == "rigid_body.kinematic" else "LINEAR"
    bpy.context.scene.frame_set(1)
    return {"quadros": (q_vai, q_solta), "juntas_abertas": abertas, "fora_da_dobradica": fora}


def animar_tronco(ele):
    """O tronco gira devagar e pouco: chaves suaves por eixo, defasadas."""
    ele.rotation_mode = "XYZ"
    base = ele.rotation_euler.copy()
    fcs = curvas(ele)
    if fcs:
        for fc in [f for f in fcs if f.data_path == "rotation_euler"]:
            fcs.remove(fc)
    chaves = {
        0: [(1, 0), (FIM * 0.45, 1), (FIM, -0.4)],
        1: [(1, 0), (FIM * 0.3, -0.7), (FIM * 0.75, 1), (FIM, 0.2)],
        2: [(1, 0), (FIM * 0.55, -1), (FIM, 0.6)],
    }
    amplitude = (TRONCO["x"], TRONCO["y"], TRONCO["z"])
    for eixo, lista in chaves.items():
        for quadro, peso in lista:
            ele.rotation_euler[eixo] = base[eixo] + math.radians(amplitude[eixo]) * peso
            ele.keyframe_insert("rotation_euler", index=eixo, frame=int(quadro))
    ele.rotation_euler = base


def simular():
    """Roda a simulação quadro a quadro (fica no cache)."""
    cena = bpy.context.scene
    cena.rigidbody_world.enabled = True
    cena.rigidbody_world.point_cache.frame_end = FIM
    bpy.ops.ptcache.free_bake_all()
    for f in range(1, FIM + 1):
        cena.frame_set(f)


def medir(passo=1):
    """Por segmento: velocidade máxima e média (m/s), deslocamento máximo (m) e o
    maior tranco (variação de aceleração, m/s³), para achar solavancos."""
    cena = bpy.context.scene
    nomes = [s[0] for s in SEGMENTOS]
    pos = {n: [] for n in nomes}
    for f in range(1, FIM + 1, passo):
        cena.frame_set(f)
        for n in nomes:
            pos[n].append(bpy.data.objects[f"rd-{n}"].matrix_world.translation.copy())
    dt = passo / FPS
    out = {}
    for n in nomes:
        p = pos[n]
        v = [(p[i + 1] - p[i]) / dt for i in range(len(p) - 1)]
        a = [(v[i + 1] - v[i]) / dt for i in range(len(v) - 1)]
        j = [(a[i + 1] - a[i]).length / dt for i in range(len(a) - 1)]
        vel = [x.length for x in v]
        out[n] = {
            "vel_max": round(max(vel), 2), "vel_media": round(sum(vel) / len(vel), 3),
            "desloc_max": round(max((q - p[0]).length for q in p), 2),
            "tranco_max": round(max(j), 1), "tranco_p95": round(sorted(j)[int(len(j) * 0.95)], 1),
        }
    return out


def assar(ele):
    """Os ossos FK copiam os alvos; as chaves entram na ação dele, junto com o tronco,
    e as cópias saem. Depois a física desliga: a ação basta."""
    pares = [(nome, osso) for nome, osso, *_ in SEGMENTOS]
    if _aba(0, 0) in ele.pose.bones:
        pares += [(f"aba.{i}.{k}", _aba(i, k)) for i in range(len(ABAS["angulos"])) for k in range(3)]
    nomes = [osso for _, osso in pares]
    for nome, osso in pares:
        pb = ele.pose.bones[osso]
        for c in [c for c in pb.constraints if c.name.startswith("rd-")]:
            pb.constraints.remove(c)
        c = pb.constraints.new("COPY_TRANSFORMS")
        c.name = "rd-copia"
        c.target = bpy.data.objects[f"rd-alvo-{nome}"]
    _so(ele)
    bpy.ops.object.mode_set(mode="POSE")
    for pb in ele.pose.bones:
        pb.select = pb.name in nomes
    bpy.ops.object.mode_set(mode="OBJECT")
    opcoes = anim_utils.BakeOptions(
        only_selected=True, do_pose=True, do_object=False, do_visual_keying=True,
        do_constraint_clear=False, do_parents_clear=False, do_clean=False,
        do_location=False, do_rotation=True, do_scale=False, do_bbone=False, do_custom_props=False,
    )
    acao = ele.animation_data.action
    anim_utils.bake_action(ele, action=acao, frames=range(1, FIM + 1), bake_options=opcoes)
    for osso in nomes:
        pb = ele.pose.bones[osso]
        for c in [c for c in pb.constraints if c.name.startswith("rd-")]:
            pb.constraints.remove(c)
    acao.name = "ele-queda"
    bpy.context.scene.rigidbody_world.enabled = False
    bpy.ops.wm.save_mainfile()
    return acao


def _malhas():
    return [o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("esc-")]


def _caixa():
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in _malhas():
        oe = o.evaluated_get(dg)
        pts += [oe.matrix_world @ Vector(c) for c in oe.bound_box]
    mn = Vector([min(p[i] for p in pts) for i in range(3)])
    mx = Vector([max(p[i] for p in pts) for i in range(3)])
    return mn, mx


def _camera(nome, local, olhar_para, angulo=40.0, cima=None):
    cam = bpy.data.objects.get(nome)
    if cam is None:
        cam = bpy.data.objects.new(nome, bpy.data.cameras.new(nome))
        bpy.context.scene.collection.objects.link(cam)
    cam.data.angle = math.radians(angulo)
    cam.location = local
    frente = (olhar_para - local).normalized()
    if cima is None:
        cam.rotation_euler = frente.to_track_quat("-Z", "Y").to_euler()
    else:
        z = -frente
        y = (cima - cima.dot(z) * z).normalized()
        x = y.cross(z)
        cam.rotation_euler = Matrix((x, y, z)).transposed().to_euler()
    return cam


def cameras(ele):
    """'cima': de onde o site o vê, por cima, olhando o peito, com a cabeça para a
    direita do quadro. 'perto': três quartos sobre o peito, braços e mãos."""
    bpy.context.scene.frame_set(1)
    # A caixa pelos ossos das pontas: o bound_box da malha com armadura não acompanha
    # a pose e deixava o corpo no terço de cima do quadro.
    pontas = []
    for osso in ("head", "torso", "hand_fk.L", "hand_fk.R", "foot_fk.L", "foot_fk.R"):
        pb = ele.pose.bones[osso]
        pontas += [ele.matrix_world @ pb.head, ele.matrix_world @ pb.tail]
    mn = Vector([min(p[i] for p in pontas) for i in range(3)])
    mx = Vector([max(p[i] for p in pontas) for i in range(3)])
    centro = (mn + mx) / 2
    cabeca = ele.matrix_world @ ele.pose.bones["head"].head
    quadril = ele.matrix_world @ ele.pose.bones["torso"].head
    eixo = (cabeca - quadril)
    eixo.z = 0
    eixo.normalize()
    lado = Vector((0, 0, 1)).cross(eixo)
    comprimento = max((mx - mn).x, (mx - mn).y)
    dist = (comprimento * 0.5 * 1.5) / math.tan(math.radians(20))
    _camera("q3-cima", centro + Vector((0, 0, dist)), centro, 40.0, cima=lado)
    peito = ele.matrix_world @ ele.pose.bones["spine_fk.002"].head
    alvo = peito.lerp(cabeca, 0.2)
    _camera("q3-perto", alvo + eixo * 0.55 + lado * 0.9 + Vector((0, 0, 1.15)), alvo, 50.0)
    # 'esquerda': fixa sobre o quadril e a mão esquerda (a que encostava na coxa),
    # para ver o contato e os dedos.
    mao = ele.matrix_world @ ele.pose.bones["hand_fk.L"].tail
    coxa = ele.matrix_world @ ele.pose.bones["thigh_fk.L"].head
    meio = (mao + coxa) / 2
    fora = (mao - quadril)
    fora.z = 0
    fora.normalize()
    _camera("q3-esquerda", meio + fora * 0.45 - eixo * 0.15 + Vector((0, 0, 0.85)), meio, 45.0)
    camera_da_tela(centro, dist, comprimento)


def _seta(nome, tamanho):
    """Uma seta ao longo do +Z local (haste e ponta), vermelha na prévia."""
    import bmesh
    obj = bpy.data.objects.get(nome)
    if obj is not None:
        return obj
    malha = bpy.data.meshes.new(nome)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=tamanho * 0.04, radius2=tamanho * 0.04,
                          depth=tamanho * 0.7, matrix=Matrix.Translation((0, 0, tamanho * 0.35)))
    bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=tamanho * 0.12, radius2=0.0,
                          depth=tamanho * 0.3, matrix=Matrix.Translation((0, 0, tamanho * 0.85)))
    bm.to_mesh(malha)
    bm.free()
    mat = bpy.data.materials.new(nome)
    mat.diffuse_color = (0.9, 0.15, 0.1, 1.0)
    malha.materials.append(mat)
    obj = bpy.data.objects.new(nome, malha)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def camera_da_tela(centro, dist, comprimento):
    """'tela': de lado, pelo +Y (de onde o site o vê), girando no plano da tela como
    lá (o tombo e o giro: cabeca_na_tela), com uma seta no canto para onde ele cai
    (a rua: contra o ar). Mostra se o ar bate do lado certo do corpo."""
    cam = _camera("q3-tela", centro + Vector((0, dist, 0)), centro, 40.0, cima=Vector((0, 0, 1)))
    seta = _seta("q3-seta", comprimento * 0.22)
    for obj in (cam, seta):
        if obj.animation_data:
            obj.animation_data_clear()
        obj.rotation_mode = "QUATERNION"
    z = (cam.location - centro).normalized()
    antes_cam = antes_seta = None
    for f in range(1, FIM + 1):
        phi = math.radians(cabeca_na_tela(f) - coreografia()["subida_da_cabeca"])
        cima = Matrix.Rotation(-phi, 3, Vector((0, 1, 0))) @ Vector((0, 0, 1))
        y = (cima - cima.dot(z) * z).normalized()
        x = y.cross(z)
        q = Matrix((x, y, z)).transposed().to_quaternion()
        if antes_cam is not None:
            q.make_compatible(antes_cam)
        cam.rotation_quaternion = antes_cam = q
        cam.keyframe_insert("rotation_quaternion", frame=f)
        # A seta: no canto de baixo à esquerda do quadro, apontando para onde ele cai.
        seta.location = centro + (-x - y) * comprimento * 0.36 + z * 0.2
        qs = Vector((0, 0, 1)).rotation_difference(-ar_em(f))
        if antes_seta is not None:
            qs.make_compatible(antes_seta)
        seta.rotation_quaternion = antes_seta = qs
        seta.keyframe_insert("location", frame=f)
        seta.keyframe_insert("rotation_quaternion", frame=f)
    return cam


def previa(ele, qual="cima", lado=720):
    """Um mp4 de prévia, em Workbench (rápido), quadro a quadro dos 24 s."""
    cena = bpy.context.scene
    if bpy.data.objects.get(f"q3-{qual}") is None:
        cameras(ele)
    cena.camera = bpy.data.objects[f"q3-{qual}"]
    if bpy.data.objects.get("q3-seta"):
        bpy.data.objects["q3-seta"].hide_render = qual != "tela"
    r = cena.render
    r.engine = "BLENDER_WORKBENCH"
    r.resolution_x = r.resolution_y = lado
    r.resolution_percentage = 100
    sh = cena.display.shading
    sh.light = "STUDIO"
    sh.color_type = "MATERIAL"
    sh.show_shadows = True
    sh.show_cavity = True
    sh.background_type = "VIEWPORT"
    sh.background_color = (0.035, 0.04, 0.05)
    cena.world = cena.world or bpy.data.worlds.new("q3")
    im = r.image_settings
    if hasattr(im, "media_type"):
        im.media_type = "VIDEO"
    im.file_format = "FFMPEG"
    r.ffmpeg.format = "MPEG4"
    r.ffmpeg.codec = "H264"
    r.ffmpeg.constant_rate_factor = "HIGH"
    r.ffmpeg.ffmpeg_preset = "GOOD"
    os.makedirs(PASTA, exist_ok=True)
    r.filepath = os.path.join(PASTA, f"previa-{qual}-")
    cena.frame_start, cena.frame_end = 1, FIM
    bpy.ops.render.render(animation=True)
    return r.frame_path(frame=1)


# ---------------------------------------------------------------------------
# Colisão: as mãos e os antebraços não entram no corpo.
#
# Cada parte do corpo vira um casco convexo tirado da própria malha (pele,
# roupa, calça, cabelo): os vértices cujo osso de maior peso é o da parte.
# O tronco fica em três cascos (peito, barriga, quadril) para o casco não
# encher o vão entre as partes. Coxas, canelas, mãos, antebraços e cabeça
# usam o casco como forma de colisão do próprio corpo rígido.
GRUPOS = {
    "peito": ("DEF-spine.002", "DEF-spine.003", "DEF-breast.L", "DEF-breast.R"),
    "barriga": ("DEF-spine.001",),
    "quadril": ("DEF-spine", "DEF-pelvis.L", "DEF-pelvis.R"),
    "cabeca": ("DEF-spine.005", "DEF-spine.006"),
    "coxa.R": ("DEF-thigh.R", "DEF-thigh.R.001"),
    "coxa.L": ("DEF-thigh.L", "DEF-thigh.L.001"),
    "canela.R": ("DEF-shin.R", "DEF-shin.R.001"),
    "canela.L": ("DEF-shin.L", "DEF-shin.L.001"),
    "mao.R": ("DEF-hand.R",),
    "mao.L": ("DEF-hand.L",),
    "antebraco.R": ("DEF-forearm.R", "DEF-forearm.R.001"),
    "antebraco.L": ("DEF-forearm.L", "DEF-forearm.L.001"),
}
# O osso que leva cada casco (para medir, sem física).
DONO = {
    "peito": "spine_fk.002", "barriga": "spine_fk.001", "quadril": "torso", "cabeca": "head",
    "coxa.R": "thigh_fk.R", "coxa.L": "thigh_fk.L", "canela.R": "shin_fk.R", "canela.L": "shin_fk.L",
    "mao.R": "hand_fk.R", "mao.L": "hand_fk.L", "antebraco.R": "forearm_fk.R", "antebraco.L": "forearm_fk.L",
}
MALHAS_CORPO = ("esc-pele", "esc-camisa", "esc-calca", "esc-cabelo")
# As pernas colidem pela calça: com o sobretudo, o casco da coxa ia até a
# superfície da saia e as abas nasciam dentro dele. O sobretudo tem as abas.
MALHAS_PARTE = {p: ("esc-calca",) for p in ("coxa.R", "coxa.L", "canela.R", "canela.L")}
# Quem colide com quem: camadas de colisão do Bullet (dois corpos colidem se
# dividem uma camada). Mãos e antebraços ficam em todas; o resto, cada grupo na
# sua, para coxa não brigar com quadril. As abas do sobretudo alternam entre 8 e
# 9 (vizinhas nunca na mesma), e pernas e mãos estão nas duas.
CAMADAS = {
    "peito": (1,), "barriga": (1,), "quadril": (1,), "coxa.R": (2, 8, 9), "canela.R": (3, 8, 9),
    "cabeca": (4,), "coxa.L": (6, 8, 9), "canela.L": (7, 8, 9),
    "mao.R": (1, 2, 3, 4, 5, 6, 7, 8, 9), "mao.L": (1, 2, 3, 4, 5, 6, 7, 8, 9),
    "antebraco.R": (1, 2, 3, 4, 5, 6, 7, 8, 9), "antebraco.L": (1, 2, 3, 4, 5, 6, 7, 8, 9),
    "braco.R": (10,), "braco.L": (11,), "pescoco": (12,), "pe.R": (13,), "pe.L": (14,),
}
MARGEM = 0.004  # m; o padrão do Bullet para cascos é 4 cm, uma bolha visível


def pontos_da_parte(parte):
    """Os vértices da parte, no mundo, como estão agora (pose e chaves de forma)."""
    dg = bpy.context.evaluated_depsgraph_get()
    grupos = set(GRUPOS[parte])
    pts = []
    for nome in MALHAS_PARTE.get(parte, MALHAS_CORPO):
        o = bpy.data.objects.get(nome)
        if o is None:
            continue
        nomes = {g.index: g.name for g in o.vertex_groups}
        oe = o.evaluated_get(dg)
        me = oe.to_mesh()
        for v in o.data.vertices:
            if v.groups and nomes.get(max(v.groups, key=lambda g: g.weight).group) in grupos:
                pts.append(oe.matrix_world @ me.vertices[v.index].co)
        oe.to_mesh_clear()
    return pts


def casco(pts):
    """Casco convexo: (vértices, faces)."""
    import bmesh
    bm = bmesh.new()
    for p in pts:
        bm.verts.new(p)
    r = bmesh.ops.convex_hull(bm, input=bm.verts)
    sobra = {g for g in r["geom_interior"] + r["geom_unused"] if isinstance(g, bmesh.types.BMVert)}
    bmesh.ops.delete(bm, geom=list(sobra), context="VERTS")
    bm.verts.index_update()
    vs = [v.co.copy() for v in bm.verts]
    fs = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return vs, fs


def _planos(vs, fs):
    """Os planos das faces do casco (normal para fora, distância), em numpy."""
    import numpy as np
    c = sum(vs, Vector()) / len(vs)
    pl = []
    for f in fs:
        a, b, d = vs[f[0]], vs[f[1]], vs[f[2]]
        n = (b - a).cross(d - a)
        if n.length < 1e-9:
            continue
        n.normalize()
        if n.dot(a - c) < 0:
            n = -n
        pl.append((n.x, n.y, n.z, -n.dot(a)))
    return np.array(pl)


def penetracao(ele, partes_maos=("mao.R", "mao.L", "antebraco.R", "antebraco.L"),
               partes_corpo=("peito", "barriga", "quadril", "cabeca", "coxa.R", "coxa.L", "canela.R", "canela.L")):
    """Quanto cada mão/antebraço entra em cada parte do corpo, pela animação dos
    ossos (sem física): por par, o maior afundamento (mm) e a % de quadros com
    mais de 5 mm. Os pontos da mão são os vértices da malha (dedos incluídos)."""
    import numpy as np
    cena = bpy.context.scene
    cena.frame_set(1)
    w = ele.matrix_world
    local = {}
    for parte in partes_maos + partes_corpo:
        m1 = (w @ ele.pose.bones[DONO[parte]].matrix).inverted()
        pts = [m1 @ p for p in pontos_da_parte(parte)]
        local[parte] = pts
    planos = {c: _planos(*casco(local[c])) for c in partes_corpo}
    pontos = {m: np.array([(p.x, p.y, p.z, 1.0) for p in local[m]]) for m in partes_maos}
    fundo = {(m, c): [] for m in partes_maos for c in partes_corpo}
    for f in range(1, FIM + 1):
        cena.frame_set(f)
        mats = {p: np.array(w @ ele.pose.bones[DONO[p]].matrix) for p in partes_maos + partes_corpo}
        for m in partes_maos:
            mundo = pontos[m] @ mats[m].T
            for c in partes_corpo:
                no_corpo = mundo @ np.linalg.inv(mats[c]).T
                dist = no_corpo @ planos[c].T  # (N pontos, F faces): >0 fora daquela face
                dentro = -dist.max(axis=1)     # >0: dentro, quanto
                fundo[(m, c)].append(max(0.0, float(dentro.max())))
    out = {}
    for (m, c), v in fundo.items():
        mx = max(v)
        if mx > 0.002:
            out[f"{m}>{c}"] = [round(mx * 1000), round(100 * sum(1 for x in v if x > 0.005) / len(v), 1)]
    return out



# O contato do Bullet é duro: a mão para seco no corpo e o tranco vai até o ombro.
# Uma mão mole batendo num sobretudo amortece. Depois de assar, cada impacto
# (tranco acima de LIMITE x o percentil 95) ganha uma janela onde as curvas do
# braço são alisadas (gaussiana), com entrada e saída em cosseno; fora delas a
# animação fica intacta. A penetração é medida de novo depois.
# Desacordado (2026-12-08): os encostos (a mão na aba, a perna na aba) são de um
# corpo mole, então o alisado é mais largo que o de 06/12 (raio 7, sigma 2,2,
# que ainda deixava a mão parar de uma vez ao encostar na aba, em 0,84).
CONTATO = {"limite": 3.0, "raio": 10, "sigma": 3.5}
def _cadeias():
    """Braços, pernas e abas: cada cadeia é alisada junta nos impactos."""
    c = {lado: (f"upper_arm_fk.{lado}", f"forearm_fk.{lado}", f"hand_fk.{lado}") for lado in "RL"}
    c.update({f"perna.{lado}": (f"thigh_fk.{lado}", f"shin_fk.{lado}", f"foot_fk.{lado}") for lado in "RL"})
    c.update({f"aba.{i}": tuple(_aba(i, k) for k in range(3)) for i in range(len(ABAS["angulos"]))})
    return c


def _serie_pontas(ele, ossos):
    cena = bpy.context.scene
    w = ele.matrix_world
    out = {o: [] for o in ossos}
    for f in range(1, FIM + 1):
        cena.frame_set(f)
        for o in ossos:
            out[o].append(w @ ele.pose.bones[o].tail)
    return out


def _tranco(serie):
    v = [(serie[i + 1] - serie[i]) * FPS for i in range(len(serie) - 1)]
    a = [(v[i + 1] - v[i]) * FPS for i in range(len(v) - 1)]
    return [(a[i + 1] - a[i]).length * FPS for i in range(len(a) - 1)]  # índice i ~ quadro i + 2


def trancos_dos_bracos(ele, desde=1):
    """Por osso do braço: tranco máximo / percentil 95, e os quadros dos picos, a
    partir do quadro 'desde' (o que ele faz fora da tela não conta)."""
    ossos = [o for c in _cadeias().values() for o in c if o in ele.pose.bones]
    serie = _serie_pontas(ele, ossos)
    out = {}
    for o in ossos:
        j = _tranco(serie[o])[desde - 1:]
        p95 = sorted(j)[int(len(j) * 0.95)]
        out[o] = (max(j) / max(p95, 1e-9), [i + 1 + desde for i, x in enumerate(j) if x > CONTATO["limite"] * p95])
    return out


# Serenidade (Braga, 2026-12-08): ele cai desacordado, e o movimento tem de
# parecer de um corpo sem tônus, levado pelo ar, nunca de alguém acordado que se
# mexe. Medido nas pontas (mãos, pés, cabeça), no quadro do peito (o giro lento
# do tronco não conta), a partir de quando ele aparece na tela, e reprovado:
# - rápido: velocidade acima do teto da ponta (m/s; a v4 aprovada ia a 0,9 nas
#   mãos, e o Braga achou a parte deitada acordada demais);
# - agitado: mais de "agitacao" da energia do movimento acima de "corte" Hz (um
#   corpo largado balança devagar; tremor e sacudida são de gente acordada);
# - vai e volta: mais de "voltas" mudanças de sentido por segundo, com a ponta
#   andando (quem se debate muda de sentido toda hora; o ar empurra devagar).
SERENO = {
    "teto": {"mao": 0.6, "pe": 0.45, "cabeca": 0.3},
    "corte": 0.8, "agitacao": 0.3, "voltas": 1.0, "andando": 0.05,
}
PONTAS = {
    "mao.R": ("hand_fk.R", "mao"), "mao.L": ("hand_fk.L", "mao"),
    "pe.R": ("foot_fk.R", "pe"), "pe.L": ("foot_fk.L", "pe"), "cabeca": ("head", "cabeca"),
}


def serenidade(ele, desde=None):
    """Mede SERENO nas pontas. Devolve, por ponta, o pico de velocidade, a fração
    agitada, as mudanças de sentido por segundo e os trechos (em rolagem do site)
    que reprovam."""
    import numpy as np
    desde = desde or quadro_em(0.17)
    cena = bpy.context.scene
    w = ele.matrix_world
    peito = ele.pose.bones["spine_fk.002"]
    serie = {n: [] for n in PONTAS}
    for f in range(desde, FIM + 1):
        cena.frame_set(f)
        volta = (w @ peito.matrix).inverted()
        for n, (osso, _) in PONTAS.items():
            serie[n].append(list(volta @ (w @ ele.pose.bones[osso].tail)))
    out = {}
    for n, (osso, tipo) in PONTAS.items():
        x = np.array(serie[n])
        v = np.diff(x, axis=0) * FPS
        s = np.linalg.norm(v, axis=1)
        # Agitação: energia da velocidade acima do corte, sobre o total.
        e = np.abs(np.fft.rfft(v - v.mean(axis=0), axis=0)) ** 2
        hz = np.fft.rfftfreq(len(v), 1 / FPS)
        agitada = float(e[hz > SERENO["corte"]].sum() / max(e.sum(), 1e-12))
        # Mudanças de sentido: a velocidade vira mais de 90° de um quadro para o
        # outro, com a ponta andando.
        u = v / np.maximum(s[:, None], 1e-9)
        vira = (np.einsum("ij,ij->i", u[1:], u[:-1]) < 0) & (s[1:] > SERENO["andando"]) & (s[:-1] > SERENO["andando"])
        voltas = float(vira.sum() / (len(v) / FPS))
        trechos = []
        for i in range(0, len(v), FPS):
            janela = slice(i, i + FPS)
            rapido = float(s[janela].max()) > SERENO["teto"][tipo]
            vai_volta = float(vira[i:i + FPS].sum()) > SERENO["voltas"] * 1.5
            if rapido or vai_volta:
                f = desde + i
                trechos.append([round(progresso_em(f), 3), round(float(s[janela].max()), 2), int(vira[i:i + FPS].sum())])
        out[n] = {"pico": round(float(s.max()), 2), "media": round(float(s.mean()), 3), "agitada": round(agitada, 2),
                  "voltas_s": round(voltas, 2), "trechos": trechos}
    return out


def suavizar_contatos(ele):
    import numpy as np
    picos = trancos_dos_bracos(ele)
    fcs = curvas(ele)
    janelas = {}
    for lado, cadeia in _cadeias().items():
        if any(o not in picos for o in cadeia):
            continue
        quadros = sorted({q for o in cadeia for q in picos[o][1]})
        js = []
        for q in quadros:
            a, b = max(1, q - CONTATO["raio"]), min(FIM, q + CONTATO["raio"])
            if js and a <= js[-1][1]:
                js[-1][1] = max(js[-1][1], b)
            else:
                js.append([a, b])
        janelas[lado] = js
        if not js:
            continue
        peso = np.zeros(FIM + 1)
        for a, b in js:
            n = b - a
            for f in range(a, b + 1):
                peso[f] = max(peso[f], 0.5 - 0.5 * math.cos(2 * math.pi * (f - a) / n))
        r = int(3 * CONTATO["sigma"])
        nucleo = np.exp(-0.5 * (np.arange(-r, r + 1) / CONTATO["sigma"]) ** 2)
        nucleo /= nucleo.sum()
        for fc in fcs:
            if not any(fc.data_path.startswith(f'pose.bones["{o}"].rotation') for o in cadeia):
                continue
            kp = fc.keyframe_points
            v = np.array([kp[i].co[1] for i in range(len(kp))])
            liso = np.convolve(np.pad(v, r, mode="edge"), nucleo, mode="valid")
            for i in range(len(kp)):
                f = int(round(kp[i].co[0]))
                if peso[f] > 0:
                    kp[i].co[1] = (1 - peso[f]) * v[i] + peso[f] * liso[i]
                    kp[i].handle_left_type = kp[i].handle_right_type = "AUTO_CLAMPED"
            fc.update()
    return janelas



SOLTURA = {"antes": 95, "cheio": (75, 24), "depois": 50, "sigma": 8.0}


def suavizar_soltura(ele):
    """Na hora em que a pose de pé se solta (DE_PE["solta"]), o ar e a turbulência
    pegam o corpo parado de uma vez: a aceleração dá um degrau (tranco de 20 a 30
    vezes o normal nos braços e na perna esquerda), e o amortecimento alto na
    saída não o tira. Aqui o degrau vira rampa: as rotações dos ossos soltos são
    alisadas numa janela em volta da soltura (SOLTURA, em quadros: inteiro de
    "cheio" antes a "cheio" depois, subindo e descendo em cosseno nas pontas),
    como nos impactos (suavizar_contatos), mas mais largo, porque o degrau é do
    corpo todo. A janela começa antes, quando as pernas amolecem contra as abas."""
    import numpy as np
    q = quadro_em(DE_PE["solta"])
    a, b = max(1, q - SOLTURA["antes"]), min(FIM, q + SOLTURA["depois"])
    c, d = q - SOLTURA["cheio"][0], q + SOLTURA["cheio"][1]  # alisado inteiro de c a d
    peso = np.zeros(FIM + 1)
    for f in range(a, b + 1):
        if f < c:
            peso[f] = 0.5 - 0.5 * math.cos(math.pi * (f - a) / (c - a))
        elif f <= d:
            peso[f] = 1.0
        else:
            peso[f] = 0.5 + 0.5 * math.cos(math.pi * (f - d) / (b - d))
    r = int(3 * SOLTURA["sigma"])
    nucleo = np.exp(-0.5 * (np.arange(-r, r + 1) / SOLTURA["sigma"]) ** 2)
    nucleo /= nucleo.sum()
    # Os ossos soltos e as abas do sobretudo: as pernas, amolecendo, empurram as
    # abas, e na soltura elas também levam o degrau.
    abas = tuple(_aba(i, k) for i in range(len(ABAS["angulos"])) for k in range(3))
    for fc in curvas(ele):
        if not any(fc.data_path.startswith(f'pose.bones["{o}"].rotation') for o in POSADOS + abas):
            continue
        kp = fc.keyframe_points
        v = np.array([kp[i].co[1] for i in range(len(kp))])
        liso = np.convolve(np.pad(v, r, mode="edge"), nucleo, mode="valid")
        for i in range(len(kp)):
            f = int(round(kp[i].co[0]))
            if 0 <= f <= FIM and peso[f] > 0:
                kp[i].co[1] = (1 - peso[f]) * v[i] + peso[f] * liso[i]
                kp[i].handle_left_type = kp[i].handle_right_type = "AUTO_CLAMPED"
        fc.update()
    return [a, b]


# ---------------------------------------------------------------------------
# Física mínima nos dedos.
#
# O boneco não tem ossos nos dedos: a F1 os curva com a chave de forma
# 'dedos-moles' (queda_poses.dedos_do_escolhido), um arco para o lado da palma.
# Aqui cada dedo ganha duas chaves a mais, 'curva' e 'abre', que somam ou tiram
# DEDO_GRAUS do arco dele, pela mesma fórmula. Na malha as faces são soltas
# (vértices repetidos em cada face), então os dedos se separam por faixas de y,
# com o peso caindo em cosseno na fronteira: vértices no mesmo lugar recebem o
# mesmo peso e a malha não rasga.
#
# Cada dedo é uma mola amortecida (frequência própria, ζ) com três empurrões:
# o ar contra a palma (o ar vem de baixo; a mão se movendo muda o vento que a
# palma sente: ar na palma abre os dedos, ar no dorso fecha), a inércia (a
# mão acelera para o lado da palma, os dedos ficam para trás e abrem) e uma
# agitação própria de cada dedo (a turbulência). Como o sistema é linear, cada
# parte é calibrada pela amplitude (RMS, em graus) e depois somada.
NOS, PONTA, ALTURA, MEIO = 0.698, 0.085, 1.366, 0.012  # como em queda_poses.dedos_do_escolhido
FRONTEIRAS = (-0.0068, 0.0145, 0.0345)  # y entre indicador|médio|anelar|mínimo (medido nas pontas)
TRANSICAO = 0.004  # m, a largura da passagem de um dedo ao outro
DEDO_GRAUS = {"curva": 35.0, "abre": 30.0, "dedao": 15.0}
# indicador, médio, anelar, mínimo, polegar: frequência (Hz) e ganho no ar.
# Desacordado (2026-12-08): dedos de 2 a 3,4 Hz e com agitação própria tremiam
# como os de alguém acordado; agora respondem mais devagar (70% da frequência),
# mais amortecidos e quase só ao ar e à inércia da mão.
DEDOS = [(1.8, 0.9), (1.7, 1.0), (2.0, 1.1), (2.4, 1.25), (1.35, 0.7)]
DEDO_ZETA = 0.45
DEDO_RMS = {"ar": 5.0, "inercia": 3.0, "agitacao": 0.8}
DEDO_TETO = 28.0  # graus: o arco nunca passa disto (tanh)
AR_DE_BAIXO = 1.5  # m/s: o ar que a palma sente com a mão parada


def _abertura(y):
    return math.radians(40 + 40 * min(1, max(0, (y + 0.015) / 0.065)))


def _arco(co, abertura):
    x, y, z = co
    lado = 1 if x > 0 else -1
    u = abs(x) - NOS
    raio = PONTA / abertura
    a = u / raio
    dz = z - ALTURA
    return Vector((lado * (NOS + (raio + dz) * math.sin(a)),
                   MEIO + (y - MEIO) * (1 - 0.12 * min(1, u / PONTA)),
                   ALTURA - raio + (raio + dz) * math.cos(a)))


def _polegar(co, graus):
    x, y, z = co
    lado = 1 if x > 0 else -1
    t = min(1, (abs(x) - 0.64) / 0.05)
    px, py = abs(x) - 0.64, y + 0.002
    c, sn = math.cos(math.radians(graus)), math.sin(math.radians(graus))
    return Vector((lado * (0.64 + px * c - py * sn), -0.002 + px * sn + py * c + 0.006 * t, z + 0.004 * t))


def _peso_dedo(y, k):
    """Partição suave em y: os quatro pesos somam 1 em qualquer y."""
    def degrau(y, f):  # 0 antes da fronteira, 1 depois, cosseno no meio
        t = min(1, max(0, (y - f) / TRANSICAO + 0.5))
        return 0.5 - 0.5 * math.cos(math.pi * t)
    antes = degrau(y, FRONTEIRAS[k - 1]) if k > 0 else 1.0
    depois = degrau(y, FRONTEIRAS[k]) if k < 3 else 0.0
    return antes - depois


def chaves_dos_dedos():
    """As chaves 'dedo-<lado><k>-curva/abre' (k 0..3 do indicador ao mínimo) e
    'dedo-<lado>4-curva/abre' (o polegar), relativas ao arco da 'dedos-moles'."""
    pele = bpy.data.objects["esc-pele"]
    blocos = pele.data.shape_keys.key_blocks
    for kb in [kb for kb in blocos if kb.name.startswith("dedo-")]:
        pele.shape_key_remove(kb)
    for lado, sinal in (("L", 1), ("R", -1)):
        for k in range(5):
            for modo in ("curva", "abre"):
                kb = pele.shape_key_add(name=f"dedo-{lado}{k}-{modo}", from_mix=False)
                kb.slider_min, kb.slider_max = 0.0, 1.0
                for v in pele.data.vertices:
                    x, y, z = v.co
                    if x * sinal <= 0:
                        continue
                    if k < 4 and abs(x) - NOS > 0 and z > 1.345:
                        w = _peso_dedo(y, k)
                        if w <= 0:
                            continue
                        ab = _abertura(y)
                        d = math.radians(DEDO_GRAUS[modo]) * (1 if modo == "curva" else -1)
                        novo = max(math.radians(5), ab + d)
                        kb.data[v.index].co = v.co + w * (_arco(v.co, novo) - _arco(v.co, ab))
                    elif k == 4 and z < 1.348 and 0.64 < abs(x) < 0.70 and y < 0:
                        d = DEDO_GRAUS["dedao"] * (1 if modo == "curva" else -1)
                        kb.data[v.index].co = v.co + (_polegar(v.co, 18 + d) - _polegar(v.co, 18))
                kb.value = 0.0
    return [kb.name for kb in blocos if kb.name.startswith("dedo-")]


def _resposta(entrada, hz, zeta, sub=10):
    """Mola amortecida levada por 'entrada' (deflexão estática por quadro)."""
    w = 2 * math.pi * hz
    dt = 1.0 / FPS / sub
    th, om, out = 0.0, 0.0, []
    for i in range(len(entrada)):
        a0, a1 = entrada[i], entrada[min(i + 1, len(entrada) - 1)]
        for j in range(sub):
            x = a0 + (a1 - a0) * j / sub
            om += (w * w * (x - th) - 2 * zeta * w * om) * dt
            th += om * dt
        out.append(th)
    return out


def _rms(v):
    m = sum(v) / len(v)
    return math.sqrt(sum((x - m) ** 2 for x in v) / len(v)) or 1.0


def _centrar(v):
    m = sum(v) / len(v)
    return [x - m for x in v]


def dedos_vivos(ele, semente=11):
    """Anima as chaves dos dedos pela mão assada: a ação 'ele-dedos'."""
    import random
    cena = bpy.context.scene
    pele = bpy.data.objects["esc-pele"]
    nomes = chaves_dos_dedos()
    w = ele.matrix_world
    malha_para_rig = (w.inverted() @ pele.matrix_world)
    rnd = random.Random(semente)
    angulos = {}
    for lado, sinal in (("L", 1), ("R", -1)):
        pb = ele.pose.bones[f"DEF-hand.{lado}"]
        nos_malha = Vector((sinal * (NOS + 0.045), 0.015, ALTURA))
        ponta, normal = [], []
        for f in range(1, FIM + 1):
            cena.frame_set(f)
            m = w @ pb.matrix @ pb.bone.matrix_local.inverted() @ malha_para_rig
            ponta.append(m @ nos_malha)
            normal.append((m.to_3x3() @ Vector((0, 0, -1))).normalized())
        vel = [(ponta[min(i + 1, FIM - 1)] - ponta[max(i - 1, 0)]) * (FPS / 2) for i in range(FIM)]
        ace = [(vel[min(i + 1, FIM - 1)] - vel[max(i - 1, 0)]) * (FPS / 2) for i in range(FIM)]
        ar = []
        for i in range(FIM):
            vento = ar_em(i + 1) * AR_DE_BAIXO - vel[i]
            q = vento.dot(normal[i])
            ar.append(q * abs(q))          # ar no dorso (+) fecha; na palma (-) abre
        inercia = [-a.dot(n) for a, n in zip(ace, normal)]  # a mão vai para a palma: os dedos ficam, abrem
        ar, inercia = _centrar(ar), _centrar(inercia)
        escala = 1.0 if lado == "L" else 1.08
        for k, (hz, ganho) in enumerate(DEDOS):
            hz *= escala
            r_ar = _resposta(ar, hz, DEDO_ZETA)
            r_in = _resposta(inercia, hz, DEDO_ZETA)
            fases = [rnd.uniform(0, 2 * math.pi) for _ in range(3)]
            freqs = [rnd.uniform(0.6, 1.0), rnd.uniform(1.3, 1.9), rnd.uniform(2.2, 3.0)]
            ag = [sum(math.sin(2 * math.pi * fr * f / FPS + fa) / (j + 1) for j, (fr, fa) in enumerate(zip(freqs, fases))) for f in range(FIM)]
            r_ag = _resposta(ag, hz, DEDO_ZETA)
            th = [ganho * DEDO_RMS["ar"] * a / _rms(r_ar) + DEDO_RMS["inercia"] * b / _rms(r_in) + DEDO_RMS["agitacao"] * c / _rms(r_ag)
                  for a, b, c in zip(_centrar(r_ar), _centrar(r_in), _centrar(r_ag))]
            th = [DEDO_TETO * math.tanh(x / DEDO_TETO) for x in th]
            angulos[f"{lado}{k}"] = th
    # as chaves: 'curva' para ângulo positivo, 'abre' para negativo
    chave = pele.data.shape_keys
    if chave.animation_data is None:
        chave.animation_data_create()
    acao = bpy.data.actions.get("ele-dedos") or bpy.data.actions.new("ele-dedos")
    chave.animation_data.action = acao
    for nome_k, th in angulos.items():
        lado, k = nome_k[0], int(nome_k[1])
        teto = (DEDO_GRAUS["dedao"], DEDO_GRAUS["dedao"]) if k == 4 else (DEDO_GRAUS["curva"], DEDO_GRAUS["abre"])
        for modo, valores in (("curva", [max(0.0, x) / teto[0] for x in th]), ("abre", [max(0.0, -x) / teto[1] for x in th])):
            caminho = f'key_blocks["dedo-{lado}{k}-{modo}"].value'
            fc = acao.fcurve_ensure_for_datablock(chave, caminho)
            fc.keyframe_points.clear()
            fc.keyframe_points.add(FIM)
            co = []
            for f, v in enumerate(valores, start=1):
                co += [f, min(1.0, v)]
            fc.keyframe_points.foreach_set("co", co)
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"
            fc.update()
    resumo = {n: [round(_rms(t), 1), round(min(t), 1), round(max(t), 1)] for n, t in angulos.items()}
    return {"chaves": len(nomes), "graus (rms, min, max)": resumo}


def tudo(videos=True):
    """A queda inteira, do arquivo novo à prévia, com as conferências."""
    novo_arquivo()
    ele = carregar_ele()
    preparar_abas(ele)
    preparar_detalhes(ele)
    montar(ele)
    de_pe = prender_de_pe(ele) if DE_PE else None
    nascem_dentro = sobreposicoes()
    simular()
    soltam_dentro = sobreposicoes(quadro_em(DE_PE["solta"]) + 1) if DE_PE else None
    na_tela = quadro_em(0.17)  # antes disso ele está acima da tela
    fisica = medir()
    assar(ele)
    janelas = suavizar_contatos(ele)
    if DE_PE:
        janelas["soltura"] = suavizar_soltura(ele)
    dedos = dedos_vivos(ele)
    detalhes = detalhes_vivos(ele)
    relatorio = {
        "lapela_punho_graus": detalhes,
        "nascem_dentro_mm": nascem_dentro,
        "de_pe": de_pe,
        "soltam_dentro_mm": soltam_dentro,
        "maos_m_s": {n: [fisica[n]["vel_max"], fisica[n]["vel_media"]] for n in ("mao.R", "mao.L")},
        "impactos_suavizados": janelas,
        "tranco_rel": {o: round(v[0], 1) for o, v in trancos_dos_bracos(ele, na_tela).items()},
        "abas": medir_abas_ossos(ele),
        "penetracao_mm": penetracao(ele),
        "serenidade": serenidade(ele),
        "dedos_graus": dedos["graus (rms, min, max)"],
    }
    bpy.ops.wm.save_mainfile()
    if videos:
        cameras(ele)
        relatorio["videos"] = [previa(ele, "tela"), previa(ele, "cima"), previa(ele, "perto")]
        bpy.ops.wm.save_mainfile()
    return relatorio



# ---------------------------------------------------------------------------
# As abas do sobretudo.
#
# Abaixo da cintura o sobretudo é uma saia em cone (z 0,90 a 0,27 no descanso),
# aberta na frente (a fenda, em -90°) e fechada atrás. No boneco ela vinha
# presa às coxas e canelas, e por isso andava como uma tábua junto das pernas.
# Aqui ela ganha seis cadeias de três ossos (DEF-aba.<i>.<k>), presas ao
# quadril, nenhuma cruzando a fenda. A pose inicial das cadeias copia a saia
# como ela está na pose da F1, então o primeiro quadro não muda. Na física cada
# osso é um painel leve com mola (a mola conta o peso da cadeia abaixo dela),
# os painéis vizinhos são amarrados por molas (a saia não se abre em tiras) e
# colidem com as pernas e as mãos.
ABAS = {
    "angulos": (-120, -60, 0, 60, 120, 180),  # graus no plano do descanso; a fenda fica em -90
    "aneis": (0.90, 0.69, 0.48, 0.27),        # z do descanso: quadril, meios, barra
    "topo": (0.905, 0.84),                    # acima de 0,905 a malha não muda; até 0,84 passa aos ossos novos
    "centro": (0.005, -0.005),
    "massa": 0.15, "espessura": 0.012,
    "periodo": (1.5, 1.1, 0.85),
    # Largos: uma aba no batente vira parede presa ao quadril, e a perna que a
    # empurra para seco (coxa com tranco de 8x). Quem segura a aba é a mola.
    "limites": ((85, 20, 30), (75, 20, 35), (75, 20, 35)),
    "laco": 40.0, "laco_amortece": 0.5,
    "amortece_linear": 0.5, "amortece_giro": 0.6,
}
FENDA = (-120, -60)  # as duas cadeias que ladeiam a fenda: nada as amarra nem mistura


def _aba(i, k):
    return f"DEF-aba.{i}.{k}"


def _ang(co):
    return math.degrees(math.atan2(co.y - ABAS["centro"][1], co.x - ABAS["centro"][0]))


def _difang(a, b):
    return (a - b + 180) % 360 - 180


def _raio(camisa, a, z):
    """O raio da saia no ângulo a e na altura z: reta raio(z) ajustada ao contorno de
    fora dos vértices daquele lado (os anéis não são nivelados e as costas têm poucos
    vértices; a borda da fenda, mais para dentro, sai na segunda passada)."""
    cx, cy = ABAS["centro"]
    for janela in (20, 35, 60):
        pts = [(v.co.z, math.hypot(v.co.x - cx, v.co.y - cy), math.exp(-(_difang(_ang(v.co), a) / 12) ** 2))
               for v in camisa.data.vertices if v.co.z < 0.93 and abs(_difang(_ang(v.co), a)) < janela]
        if len({round(q[0], 2) for q in pts}) >= 3:
            break
    for _ in range(3):
        sw = sum(w for _, _, w in pts)
        mz = sum(w * z_ for z_, _, w in pts) / sw
        mr = sum(w * r for _, r, w in pts) / sw
        szz = sum(w * (z_ - mz) ** 2 for z_, _, w in pts) or 1e-9
        beta = sum(w * (z_ - mz) * (r - mr) for z_, r, w in pts) / szz
        dentro = [q for q in pts if q[1] < mr + beta * (q[0] - mz) - 0.015]
        if not dentro or len(pts) - len(dentro) < 3:
            break
        pts = [q for q in pts if q not in dentro]
    return mr + beta * (z - mz)


def _pontos_descanso(camisa):
    """O ponto de cada cadeia em cada anel, na superfície de fora da saia (espaço da malha)."""
    cx, cy = ABAS["centro"]
    pts = {}
    for i, a in enumerate(ABAS["angulos"]):
        for k, z in enumerate(ABAS["aneis"]):
            r = _raio(camisa, a, z)
            pts[i, k] = Vector((cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a)), z))
    return pts


def _alvos_na_pose(camisa, pts):
    """Onde cada ponto está agora, com a saia ainda presa às pernas (mundo)."""
    dg = bpy.context.evaluated_depsgraph_get()
    ce = camisa.evaluated_get(dg)
    me = ce.to_mesh()
    rest = [(v.index, v.co.copy()) for v in camisa.data.vertices]
    alvos = {}
    for chave, p in pts.items():
        perto = sorted(rest, key=lambda t: (t[1] - p).length)[:3]
        media_def = sum((ce.matrix_world @ me.vertices[j].co for j, _ in perto), Vector()) / 3
        media_rest = sum((c for _, c in perto), Vector()) / 3
        alvos[chave] = media_def + camisa.matrix_world.to_3x3() @ (p - media_rest)
    ce.to_mesh_clear()
    return alvos


def _pesos_angulo(co):
    """Peso de cada cadeia para um vértice, pelo ângulo em volta da saia."""
    a = _ang(co)
    angs = ABAS["angulos"]
    if FENDA[0] < a < FENDA[1]:  # na frente: cada lado da fenda é de uma cadeia só
        return {angs.index(FENDA[1] if co.x - ABAS["centro"][0] >= 0 else FENDA[0]): 1.0}
    ordem = sorted(range(len(angs)), key=lambda i: angs[i])
    for n in range(len(ordem)):
        i0, i1 = ordem[n], ordem[(n + 1) % len(ordem)]
        a0, a1 = angs[i0], angs[i1]
        if (a0, a1) == FENDA:
            continue
        vao = (a1 - a0) % 360
        u = ((a - a0) % 360) / vao
        if 0 <= u <= 1:
            w0 = 0.5 + 0.5 * math.cos(math.pi * u)
            return {i0: w0, i1: 1 - w0}
    return {0: 1.0}


def _pesos_altura(z):
    an = ABAS["aneis"]
    s = (an[0] - z) / (an[0] - an[-1]) * 3
    w = [max(0.0, 1 - abs(s - (k + 0.5))) for k in range(3)]
    if s <= 0.5:
        w = [1.0, 0.0, 0.0]
    elif s >= 2.5:
        w = [0.0, 0.0, 1.0]
    t = sum(w)
    return [x / t for x in w]


def preparar_abas(ele):
    """Os ossos das abas, a pose que copia a saia de agora, e os pesos novos."""
    cena = bpy.context.scene
    cena.frame_set(1)
    camisa = bpy.data.objects["esc-camisa"]
    pts = _pontos_descanso(camisa)
    alvos = _alvos_na_pose(camisa, pts)
    M = ele.matrix_world.inverted() @ camisa.matrix_world
    _so(ele)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = ele.data.edit_bones
    for nome in [b.name for b in eb if b.name.startswith("DEF-aba.")]:
        eb.remove(eb[nome])
    for i, a in enumerate(ABAS["angulos"]):
        pai = eb["DEF-spine"]
        radial = (M.to_3x3() @ Vector((math.cos(math.radians(a)), math.sin(math.radians(a)), 0))).normalized()
        for k in range(3):
            b = eb.new(_aba(i, k))
            b.head = M @ pts[i, k]
            b.tail = M @ pts[i, k + 1]
            b.align_roll(radial)  # Z do osso para fora: girar em X abre e fecha a aba
            b.parent = pai
            b.use_connect = k > 0
            b.use_deform = True
            pai = b
    bpy.ops.object.mode_set(mode="POSE")
    # A pose: cada osso aponta para onde a saia está agora.
    w = ele.matrix_world
    for i in range(len(ABAS["angulos"])):
        for k in range(3):
            pb = ele.pose.bones[_aba(i, k)]
            cabeca, cauda = w @ pb.head, w @ pb.tail
            giro = (cauda - cabeca).rotation_difference(alvos[i, k + 1] - cabeca).to_matrix().to_4x4()
            no_mundo = Matrix.Translation(cabeca) @ giro @ Matrix.Translation(-cabeca)
            pb.matrix = w.inverted() @ no_mundo @ w @ pb.matrix
            bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")
    # Os pesos: abaixo do topo, a saia passa das pernas para as cadeias.
    grupos = {(i, k): camisa.vertex_groups.get(_aba(i, k)) or camisa.vertex_groups.new(name=_aba(i, k))
              for i in range(len(ABAS["angulos"])) for k in range(3)}
    alto, baixo = ABAS["topo"]
    for v in camisa.data.vertices:
        z = v.co.z
        if z >= alto:
            continue
        t = min(1.0, (alto - z) / (alto - baixo))
        t = 0.5 - 0.5 * math.cos(math.pi * t)
        for g in v.groups:
            if not camisa.vertex_groups[g.group].name.startswith("DEF-aba."):
                g.weight *= (1 - t)
        wa, wh = _pesos_angulo(v.co), _pesos_altura(z)
        for i, pa in wa.items():
            for k, ph in enumerate(wh):
                if pa * ph > 1e-4:
                    grupos[i, k].add([v.index], t * pa * ph, "REPLACE")
    bpy.context.view_layer.update()
    return {"ossos": 3 * len(ABAS["angulos"])}



def _painel(nome, largura, comprimento, espessura):
    """Uma placa: largura em X, comprimento em Y (o osso), espessura em Z (para fora)."""
    import bmesh
    malha = bpy.data.meshes.new(nome)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(largura, comprimento, espessura), verts=bm.verts)
    bm.to_mesh(malha)
    bm.free()
    return bpy.data.objects.new(nome, malha)


def _encosta_nas_pernas(obj, matriz):
    """A placa, posta em 'matriz', entra em alguma perna (cascos da calça)?"""
    import numpy as np
    vs = [matriz @ v.co for v in obj.data.vertices]
    fs = [list(p.vertices) for p in obj.data.polygons]
    pa = np.array([(v.x, v.y, v.z, 1.0) for v in vs])
    pl_a = _planos(vs, fs)
    for nome in ("coxa.R", "coxa.L", "canela.R", "canela.L"):
        perna = bpy.data.objects.get(f"rd-{nome}")
        if perna is None:
            continue
        ws = [perna.matrix_world @ v.co for v in perna.data.vertices]
        pb = np.array([(v.x, v.y, v.z, 1.0) for v in ws])
        pl_b = _planos(ws, [list(p.vertices) for p in perna.data.polygons])
        if (-(pa @ pl_b.T).max(axis=1)).max() > -0.001 or (-(pb @ pl_a.T).max(axis=1)).max() > -0.001:
            return True
    return False


def montar_abas(ele, objetos, corpos, juntas, ajuda):
    """Um painel por osso de aba, preso ao quadril (a primeira) ou ao de cima, com
    mola que conta o peso da cadeia abaixo; amarras entre abas vizinhas."""
    n = len(ABAS["angulos"])
    quadril = bpy.data.objects["rd-col-quadril"]
    m = ABAS["massa"]
    comp = {}
    for i in range(n):
        for k in range(3):
            pb = ele.pose.bones[_aba(i, k)]
            comp[i, k] = (pb.tail - pb.head).length * ele.matrix_world.to_scale()[0]
    for i, a in enumerate(ABAS["angulos"]):
        for k in range(3):
            nome = f"aba.{i}.{k}"
            mat, cabeca, cauda = _mundo(ele, _aba(i, k))
            L = comp[i, k]
            meio = (cabeca + cauda) / 2
            raio_local = (meio - (ele.matrix_world @ ele.pose.bones["torso"].head)).length
            largura = max(0.08, 2 * math.pi * min(raio_local, 0.3) / n * 0.9)
            obj = _painel(f"rd-{nome}", largura, L, ABAS["espessura"])
            corpos.objects.link(obj)
            # A placa fica do lado de fora do pano (Z do osso aponta para fora), e se
            # afasta o quanto precisar para não nascer dentro das pernas: na pose da F1
            # as pernas dobradas já encostam na saia em alguns pontos (até 5,8 mm).
            folga = ABAS["espessura"] / 2 + 0.003
            while folga < 0.04 and _encosta_nas_pernas(obj, mat @ Matrix.Translation((0, L / 2, folga))):
                folga += 0.002
            obj.matrix_world = mat @ Matrix.Translation((0, L / 2, folga))
            _so(obj)
            if obj.rigid_body is None:
                bpy.ops.rigidbody.object_add()
            rb = obj.rigid_body
            rb.type = "ACTIVE"
            rb.mass = m
            rb.collision_shape = "BOX"
            rb.use_margin = True
            rb.collision_margin = MARGEM
            rb.friction = 0.2
            rb.restitution = 0.0
            rb.linear_damping = ABAS["amortece_linear"]
            rb.angular_damping = ABAS["amortece_giro"]
            rb.collision_collections = [j == (8 if i % 2 == 0 else 9) for j in range(20)]
            obj.hide_render = True
            alvo = bpy.data.objects.new(f"rd-alvo-{nome}", None)
            ajuda.objects.link(alvo)
            alvo.empty_display_size = 0.02
            alvo.parent = obj
            alvo.matrix_parent_inverse = obj.matrix_world.inverted()
            alvo.matrix_world = mat
            objetos[nome] = obj
            # a junta, na cabeça do osso
            junta = bpy.data.objects.new(f"rd-junta-{nome}", None)
            juntas.objects.link(junta)
            junta.empty_display_size = 0.03
            junta.matrix_world = mat
            _so(junta)
            if junta.rigid_body_constraint is None:
                bpy.ops.rigidbody.constraint_add()
            c = junta.rigid_body_constraint
            c.type = "GENERIC_SPRING"
            c.spring_type = "SPRING2"
            c.object1 = quadril if k == 0 else objetos[f"aba.{i}.{k - 1}"]
            c.object2 = obj
            c.disable_collisions = True
            for eixo in "xyz":
                setattr(c, f"use_limit_lin_{eixo}", True)
                setattr(c, f"limit_lin_{eixo}_lower", 0.0)
                setattr(c, f"limit_lin_{eixo}_upper", 0.0)
            # inércia da cadeia abaixo desta junta, em volta dela
            inercia, d = 0.0, 0.0
            for j in range(k, 3):
                inercia += m * (comp[i, j] ** 2 / 12 + (d + comp[i, j] / 2) ** 2)
                d += comp[i, j]
            rigidez = inercia * (2 * math.pi / ABAS["periodo"][k]) ** 2
            for eixo, graus in zip("xyz", ABAS["limites"][k]):
                setattr(c, f"use_limit_ang_{eixo}", True)
                setattr(c, f"limit_ang_{eixo}_lower", -math.radians(graus))
                setattr(c, f"limit_ang_{eixo}_upper", math.radians(graus))
                setattr(c, f"use_spring_ang_{eixo}", True)
                setattr(c, f"spring_stiffness_ang_{eixo}", rigidez)
                setattr(c, f"spring_damping_ang_{eixo}", AR["mola_amortece"])
    # amarras: abas vizinhas (menos através da fenda), no mesmo nível
    ordem = sorted(range(n), key=lambda i: ABAS["angulos"][i])
    for x in range(n):
        i, j = ordem[x], ordem[(x + 1) % n]
        if (ABAS["angulos"][i], ABAS["angulos"][j]) == FENDA:
            continue
        for k in range(3):
            a_, b_ = objetos[f"aba.{i}.{k}"], objetos[f"aba.{j}.{k}"]
            laco = bpy.data.objects.new(f"rd-laco-{i}-{j}-{k}", None)
            juntas.objects.link(laco)
            laco.empty_display_size = 0.02
            laco.location = (a_.matrix_world.translation + b_.matrix_world.translation) / 2
            _so(laco)
            if laco.rigid_body_constraint is None:
                bpy.ops.rigidbody.constraint_add()
            c = laco.rigid_body_constraint
            c.type = "GENERIC_SPRING"
            c.spring_type = "SPRING2"
            c.object1, c.object2 = a_, b_
            c.disable_collisions = True
            for eixo in "xyz":
                setattr(c, f"use_spring_{eixo}", True)
                setattr(c, f"spring_stiffness_{eixo}", ABAS["laco"])
                setattr(c, f"spring_damping_{eixo}", ABAS["laco_amortece"])


def sobreposicoes(quadro=1):
    """No quadro dado (o 1, de partida): pares de corpos que dividem camada, não estão
    ligados por junta e estão um dentro do outro (vértices de um dentro do casco do
    outro). No quadro em que a pose de pé se solta, é o que a física vai empurrar."""
    import numpy as np
    cena = bpy.context.scene
    cena.frame_set(quadro)
    corpos = [o for o in cena.rigidbody_world.collection.objects]
    ligados = set()
    for j in cena.rigidbody_world.constraints.objects:
        c = j.rigid_body_constraint
        if c and c.disable_collisions and c.object1 and c.object2:
            ligados.add(frozenset((c.object1.name, c.object2.name)))
    dados = {}
    for o in corpos:
        vs = [o.matrix_world @ v.co for v in o.data.vertices]
        fs = [[i for i in p.vertices] for p in o.data.polygons]
        dados[o.name] = (np.array([(v.x, v.y, v.z, 1.0) for v in vs]), _planos(vs, fs))
    out = []
    for x in range(len(corpos)):
        for y in range(x + 1, len(corpos)):
            a, b = corpos[x], corpos[y]
            ca, cb = a.rigid_body.collision_collections, b.rigid_body.collision_collections
            if not any(p and q for p, q in zip(ca, cb)) or frozenset((a.name, b.name)) in ligados:
                continue
            if a.rigid_body.type == "PASSIVE" and b.rigid_body.type == "PASSIVE":
                continue
            fundo = 0.0
            for (pa, _), (_, pl) in ((dados[a.name], dados[b.name]), (dados[b.name], dados[a.name])):
                dist = pa @ pl.T
                fundo = max(fundo, float((-dist.max(axis=1)).max()))
            if fundo > 0:
                out.append((a.name, b.name, round(fundo * 1000, 1)))
    return out


def medir_abas():
    """Pontas das abas: velocidade máxima e média (m/s), quanto a barra se afasta da
    pose de partida (m), e o pior tranco relativo."""
    cena = bpy.context.scene
    n = len(ABAS["angulos"])
    pos = {i: [] for i in range(n)}
    for f in range(1, FIM + 1):
        cena.frame_set(f)
        for i in range(n):
            o = bpy.data.objects[f"rd-aba.{i}.2"]
            pos[i].append(o.matrix_world @ Vector((0, o.dimensions.y / 2, 0)))
    out = {}
    for i in range(n):
        p = pos[i]
        vel = [(p[j + 1] - p[j]) * FPS for j in range(len(p) - 1)]
        j3 = _tranco(p)
        p95 = sorted(j3)[int(len(j3) * 0.95)]
        out[ABAS["angulos"][i]] = [round(max(v.length for v in vel), 2), round(sum(v.length for v in vel) / len(vel), 2),
                                   round(max((q - p[0]).length for q in p), 2), round(max(j3) / p95, 1)]
    return out


def medir_abas_ossos(ele):
    """Depois de assar: velocidade máxima e média da barra de cada aba (m/s)."""
    serie = _serie_pontas(ele, [_aba(i, 2) for i in range(len(ABAS["angulos"]))])
    out = {}
    for i, a in enumerate(ABAS["angulos"]):
        p = serie[_aba(i, 2)]
        v = [(p[j + 1] - p[j]).length * FPS for j in range(len(p) - 1)]
        out[a] = [round(max(v), 2), round(sum(v) / len(v), 2)]
    return out



# ---------------------------------------------------------------------------
# Detalhes: a lapela (as duas metades da pala do peito, soltas na borda de
# baixo, z 1,27, 1-2 cm à frente do peito) e o punho (o anel solto na ponta da
# manga). Cada peça ganha um osso filho do peito ou do antebraço; o peso novo
# sobe de 0 na articulação a 1 na borda, e só onde o pano já seguia o peito ou o
# antebraço (o canto da axila e o lado da mão ficam como estão). O movimento é
# o mesmo dos dedos: mola amortecida, empurrada pelo ar, pela inércia e por um
# tremor próprio, com amplitude pequena.
DETALHES = {
    # osso: pai, cabeça e cauda no descanso (malha, lado L; R espelha x), eixo Z para fora
    "lapela": {"pai": "DEF-spine.003", "cabeca": (0.085, -0.074, 1.43), "cauda": (0.055, -0.108, 1.272),
               "fora": (0, -1, 0), "donos": ("DEF-spine.003", "DEF-spine.002", "DEF-breast"),
               "hz": 1.6, "zeta": 0.3, "rms": 2.2, "media": 2.0, "faixa": (-2.0, 8.0)},
    "manga": {"pai": "DEF-forearm.{s}.001", "cabeca": (0.56, 0.02, 1.365), "cauda": (0.665, 0.02, 1.355),
              "fora": (0, 0, 1), "donos": ("DEF-forearm",),
              "hz": 2.2, "zeta": 0.3, "rms": 2.5, "media": 0.0, "faixa": (-7.0, 7.0)},
}


def _ilha_perto(bm, ponto, acima=True):
    """Os vértices da peça solta (ilha de faces) que toca o ponto. A pala e o painel
    da frente se encontram na mesma borda: fica a peça que está acima dela."""
    def ilha(v0):
        vist, pilha = set(), [v0]
        while pilha:
            v = pilha.pop()
            if v.index in vist:
                continue
            vist.add(v.index)
            for f in v.link_faces:
                pilha += [w for w in f.verts if w.index not in vist]
        return vist
    perto = [v for v in bm.verts if (v.co - ponto).length < 0.006] or [min(bm.verts, key=lambda v: (v.co - ponto).length)]
    ilhas = {frozenset(ilha(v)) for v in perto}
    media = lambda i: sum(bm.verts[k].co.z for k in i) / len(i)
    return set(max(ilhas, key=media) if acima else min(ilhas, key=media))


def preparar_detalhes(ele):
    import bmesh
    camisa = bpy.data.objects["esc-camisa"]
    M = ele.matrix_world.inverted() @ camisa.matrix_world
    bm = bmesh.new()
    bm.from_mesh(camisa.data)
    bm.verts.ensure_lookup_table()
    _so(ele)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = ele.data.edit_bones
    for nome in [b.name for b in eb if b.name.startswith(("DEF-lapela.", "DEF-manga."))]:
        eb.remove(eb[nome])
    for peca, d in DETALHES.items():
        for lado, sx in (("L", 1), ("R", -1)):
            b = eb.new(f"DEF-{peca}.{lado}")
            c, t = Vector(d["cabeca"]), Vector(d["cauda"])
            c.x *= sx
            t.x *= sx
            b.head, b.tail = M @ c, M @ t
            b.align_roll(M.to_3x3() @ Vector(d["fora"]))
            b.parent = eb[d["pai"].format(s=lado)]
            b.use_deform = True
    bpy.ops.object.mode_set(mode="OBJECT")
    nomes = {g.index: g.name for g in camisa.vertex_groups}
    contagem = {}
    for peca, d in DETALHES.items():
        for lado, sx in (("L", 1), ("R", -1)):
            grupo = camisa.vertex_groups.get(f"DEF-{peca}.{lado}") or camisa.vertex_groups.new(name=f"DEF-{peca}.{lado}")
            c, t = Vector(d["cabeca"]), Vector(d["cauda"])
            c.x *= sx
            t.x *= sx
            if peca == "lapela":
                alvo = set(_ilha_perto(bm, Vector((sx * 0.03, -0.107, 1.272))))
            else:
                alvo = {v.index for v in camisa.data.vertices if v.co.x * sx > 0.55}
            eixo = t - c
            n = 0
            for i in alvo:
                v = camisa.data.vertices[i]
                u = max(0.0, min(1.0, (v.co - c).dot(eixo) / eixo.length_squared))
                rampa = 0.5 - 0.5 * math.cos(math.pi * u)
                total = sum(g.weight for g in v.groups if not nomes[g.group].startswith("DEF-aba"))
                dono = sum(g.weight for g in v.groups if nomes[g.group].startswith(tuple(x.format(s=lado) for x in d["donos"])))
                w = rampa * (dono / total if total else 0.0)
                if w <= 1e-3:
                    continue
                for g in v.groups:
                    if nomes[g.group].startswith(tuple(x.format(s=lado) for x in d["donos"])):
                        g.weight *= (1 - rampa)
                grupo.add([i], w, "REPLACE")
                n += 1
            contagem[f"{peca}.{lado}"] = n
    bm.free()
    bpy.context.view_layer.update()
    return contagem


def detalhes_vivos(ele, semente=23):
    """As chaves dos ossos da lapela e do punho, pela animação assada."""
    import random
    cena = bpy.context.scene
    w = ele.matrix_world
    rnd = random.Random(semente)
    acao = ele.animation_data.action
    curvas_ = {}
    resumo = {}
    nomes = [f"DEF-{p}.{l}" for p in DETALHES for l in "LR"]
    series = {n: [] for n in nomes}
    for f in range(1, FIM + 1):
        cena.frame_set(f)
        for n in nomes:
            pb = ele.pose.bones[n]
            series[n].append((w @ pb.matrix).copy())
    for n in nomes:
        peca, lado = n[4:].split(".")
        d = DETALHES[peca]
        mats = series[n]
        ponta = [m @ Vector((0, (ele.pose.bones[n].tail - ele.pose.bones[n].head).length, 0)) for m in mats]
        vel = [(ponta[min(i + 1, FIM - 1)] - ponta[max(i - 1, 0)]) * (FPS / 2) for i in range(FIM)]
        ace = [(vel[min(i + 1, FIM - 1)] - vel[max(i - 1, 0)]) * (FPS / 2) for i in range(FIM)]
        angulos = []
        for eixo_local in ((1, 0, 0), (0, 0, 1)):  # X: abre/fecha (ponta para Z); Z: de lado (ponta para -X)
            if eixo_local == (1, 0, 0):
                direcao = [(m.to_3x3() @ Vector((0, 0, 1))).normalized() for m in mats]
                sinal = 1.0
            else:
                direcao = [(m.to_3x3() @ Vector((1, 0, 0))).normalized() for m in mats]
                sinal = -1.0
            ar = []
            for i in range(FIM):
                q = (ar_em(i + 1) * AR_DE_BAIXO - vel[i]).dot(direcao[i])
                ar.append(q * abs(q))
            inercia = [-a.dot(dd) for a, dd in zip(ace, direcao)]
            fases = [rnd.uniform(0, 2 * math.pi) for _ in range(3)]
            freqs = [rnd.uniform(0.3, 0.6), rnd.uniform(0.8, 1.3), rnd.uniform(1.6, 2.4)]
            ag = [sum(math.sin(2 * math.pi * fr * f / FPS + fa) / (j + 1) for j, (fr, fa) in enumerate(zip(freqs, fases))) for f in range(FIM)]
            partes = []
            for entrada, peso in ((ar, 0.5), (inercia, 0.35), (ag, 0.5)):
                r = _centrar(_resposta(_centrar(entrada), d["hz"], d["zeta"]))
                partes.append([peso * x / _rms(r) for x in r])
            th = [sum(x) for x in zip(*partes)]
            k = d["rms"] / _rms(th)
            lo, hi = d["faixa"]
            media = d["media"] if eixo_local == (1, 0, 0) else 0.0
            if eixo_local == (0, 0, 1):
                k *= 0.6
                lo, hi = -4.0, 4.0
            th = [media + k * x for x in th]
            meio, meia = (hi + lo) / 2, (hi - lo) / 2
            th = [meio + meia * math.tanh((x - meio) / meia) for x in th]
            angulos.append([sinal * x if eixo_local == (0, 0, 1) else x for x in th])
        # entrar suave no começo, como o ar
        for i in range(min(ENTRADA, FIM)):
            t = 0.5 - 0.5 * math.cos(math.pi * i / ENTRADA)
            angulos[0][i] *= t
            angulos[1][i] *= t
        pb = ele.pose.bones[n]
        pb.rotation_mode = "QUATERNION"
        caminho = f'pose.bones["{n}"].rotation_quaternion'
        quats = [(Quaternion((1, 0, 0), math.radians(ax)) @ Quaternion((0, 0, 1), math.radians(az))) for ax, az in zip(*angulos)]
        for idx in range(4):
            fc = acao.fcurve_ensure_for_datablock(ele, caminho, index=idx, group_name=n)
            fc.keyframe_points.clear()
            fc.keyframe_points.add(FIM)
            co = []
            for f, q in enumerate(quats, start=1):
                co += [f, q[idx]]
            fc.keyframe_points.foreach_set("co", co)
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"
            fc.update()
        resumo[n] = {"abre": [round(min(angulos[0]), 1), round(max(angulos[0]), 1)], "lado": [round(min(angulos[1]), 1), round(max(angulos[1]), 1)]}
    return resumo


BRUTO = os.path.join(PASTA, "escolhido-bruto.glb")


def exportar_glb(caminho=BRUTO):
    """O GLB para o site (tools/gerar_escolhido.mjs comprime): o rig só com os ossos
    de deformação (as abas, a lapela e o punho são DEF), as malhas dele e a
    animação da cena inteira (1 a FIM), amostrada quadro a quadro: os ossos, o giro
    do tronco e as chaves dos dedos. Nada da física (rd-*) vai junto."""
    cena = bpy.context.scene
    cena.rigidbody_world.enabled = False
    cena.frame_start, cena.frame_end = 1, FIM
    cena.frame_set(1)
    ele = bpy.data.objects["RIG_esc-pele"]
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ele.select_set(True)
    for o in _malhas():
        o.select_set(True)
    bpy.context.view_layer.objects.active = ele
    opcoes = dict(
        filepath=caminho, use_selection=True, export_format="GLB",
        export_animation_mode="SCENE", export_force_sampling=True, export_frame_range=True,
        export_optimize_animation_size=True, export_def_bones=True, export_extras=False,
        export_morph=True, export_morph_animation=True, export_skins=True, export_yup=True,
        export_cameras=False, export_lights=False,
    )
    validas = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    if "export_anim_slide_to_zero" in validas:
        opcoes["export_anim_slide_to_zero"] = True
    ignoradas = [k for k in opcoes if k not in validas]
    for k in ignoradas:
        opcoes.pop(k)
    bpy.ops.export_scene.gltf(**opcoes)
    return {"arquivo": caminho, "kb": round(os.path.getsize(caminho) / 1024), "ignoradas": ignoradas,
            "selecionados": [o.name for o in bpy.context.selected_objects]}
