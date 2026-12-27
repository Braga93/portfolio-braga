# A última luz, Q4 (docs/portfolio/queda/A última luz.md): a ponta da massa, em contraluz.
#
# A Q1 trocou a sombra nas fachadas por contraluz: os braços e as mãos dos
# clones entram pelas bordas da tela, pretos contra a luz dele. Aqui eles são
# gravados no Blender, no espaço da câmera do site, com os gestos de alcance já
# calibrados (tools/gestos_alcance.py), e o site os toca pela rolagem, como a
# gravação dele (Q3).
#
# O espaço: o da câmera do site, na escala dele (1 m daqui é 1 m do corpo dele,
# que no site está 3× maior: 1,5 unidade da cena da frente por metro). A câmera
# fica na origem olhando para +Y, com +Z para cima (o glTF leva isso a -Z e +Y,
# o grupo da frente do site). Ele está a 16/1,5 m, na altura que a descida dá
# (coreografia.json, trilha). As mãos ficam bem mais perto da câmera que ele
# (perspectiva forçada): é assim que uma mão cobre a luz dele na tela.
#
# Uso, no Blender aberto:
#   exec(open(r"D:\new_portifolio\tools\ultima_luz_q4_ponta.py", encoding="utf-8").read())
#   tudo()

import importlib
import json
import math
import os
import sys

import bpy
from mathutils import Vector

RAIZ = r"D:\new_portifolio"
sys.path.insert(0, os.path.join(RAIZ, "tools"))
import clone_enxame_comum as comum  # noqa: E402
import gestos_alcance as gestos  # noqa: E402

importlib.reload(comum)
importlib.reload(gestos)

ORIGEM = os.path.join(RAIZ, "material", "blender", "clone-agente-animado.blend")
ARQUIVO = os.path.join(RAIZ, "material", "blender", "ultima-luz-q4.blend")
PASTA = os.path.join(RAIZ, "material", "queda", "ultima-luz", "q4")
COREOGRAFIA = os.path.join(RAIZ, "material", "queda", "ultima-luz", "q3", "coreografia.json")

# O site (scenes/queda.js e trilho.js): o campo de visão vertical, o lugar dele
# na cena da frente e quantas unidades da frente valem 1 m na escala dele.
SITE = {"fov": 60.655, "lugar": (0.0, -2.5, -16.0), "por_metro": 1.5, "aspecto": 16 / 9}
# A gravação da ponta, em rolagem, e quantos quadros por unidade de rolagem
# (0,01 de rolagem = 9 quadros = 0,3 s a 30 qps).
FPS = 30
TRECHO = (0.40, 0.90)
QPR = 900
FIM = 1 + round((TRECHO[1] - TRECHO[0]) * QPR)

# As mãos: um clone por mão. "angulo": de onde ela vem, na tela, em graus a
# partir de "acima dele" (+ para a direita); "fundo": a que distância da câmera
# ela está (m; mais perto, maior na tela). O corpo fica todo fora do quadro,
# deitado ao longo da borda, como quem se debruça de um parapeito: a barriga
# para dentro do quadro e o ombro além da borda o bastante para a investida do
# gesto (0,55 m) não trazer o peito para dentro; só o braço entra.
#
# "passos": os gestos da mão, em ordem: (quando, variante, final, alvo[, fundo]).
# "quando" é a rolagem do contato; "fundo", se vier, troca o do clone nesse
# gesto. Com o ombro parado além da borda, a palma entra no quadro no máximo o
# comprimento do braço (ALCANCE); mais que isso, o ombro entra junto e aparece
# o corte do clone. Longe da câmera a borda fica longe dele (a 1,5 m, uns
# 0,9 m na vertical e 1,6 m na horizontal). "perto": o fundo em que o alvo
# fica a ALCANCE da borda, então a mão chega nele só com o braço e fica do
# tamanho que isso pede (mãos grandes, cobrindo a luz). O alvo da palma:
#   ("borda", m)  entra m metros no quadro, a partir da borda, rumo a ele;
#   ("vao", m)    para a m metros dele, na tela (no fundo da mão): a garra a um vão;
#   ("nele", m)   chega a m metros dele, do lado de onde vem: os dedos passam
#                 por cima dele. Com o final "fecha", a mão fica fechada até o
#                 fim da gravação (a luz apaga em 0,90, na Q5).
# Os tempos (regra 4 da imagem): uma mão em 0,45; quatro braços perto de 0,65;
# a garra com os dedos abertos a um vão dele perto de 0,71; o agarrar em 0,80;
# as mãos fechando em volta da luz de 0,84 a 0,87. Um gesto "falha" leva uns 100
# quadros (0,11 de rolagem): a mesma mão não cabe em 0,65 e em 0,71, então a
# garra é a primeira mão, que voltou.
CLONES = [
    {"nome": "primeira", "angulo": -18, "fundo": 1.6, "lado": "R", "semente": 1,
     "passos": [(0.45, "alcance", "falha", ("borda", 0.6)),
                (0.70, "alcance", "falha", ("vao", 0.10), "perto"),
                (0.85, "alcance", "fecha", ("nele", 0.04), "perto")]},
    {"nome": "esquerda", "angulo": -50, "fundo": 1.9, "lado": "L", "semente": 2,
     "passos": [(0.62, "alcance", "falha", ("borda", 0.5)),
                (0.80, "alcance", "fecha", ("nele", 0.05), "perto")]},
    {"nome": "direita-alta", "angulo": 35, "fundo": 1.5, "lado": "R", "semente": 3,
     "passos": [(0.64, "cansado", "falha", ("borda", 0.45)),
                (0.865, "alcance", "fecha", ("vao", 0.18), "perto")]},
    {"nome": "baixo", "angulo": 165, "fundo": 1.75, "lado": "L", "semente": 4,
     "passos": [(0.655, "alcance", "falha", ("borda", 0.55)),
                (0.84, "alcance", "fecha", ("nele", 0.06), "perto")]},
    {"nome": "esquerda-baixa", "angulo": -140, "fundo": 1.35, "lado": "R", "semente": 5,
     "passos": [(0.67, "alcance", "falha", ("borda", 0.4)),
                (0.87, "alcance", "fecha", ("vao", 0.22), "perto")]},
]
FORA = 0.75  # m além da borda, onde fica o ombro do braço que alcança, parado
ALCANCE = 0.55  # m: o quanto a palma entra no quadro só com o braço
FOLGA = 6    # quadros, no mínimo, entre o fim de um gesto e o começo do próximo
# A vida: entre um gesto e outro (e na mão fechada, até a luz apagar) a mão
# não fica parada de todo. O corpo balança devagar, a soma de três senos por
# eixo do plano da tela (períodos de 1,7 a 4,3 s, fases pela semente), em
# delta_location: fica por cima das chaves dos gestos sem mexer nelas.
VIDA = {"amplitude": 0.012, "periodos": (1.7, 2.9, 4.3)}
RECUA = 30   # quadros: com menos folga que isso, a mão não recua entre dois gestos
RECUO = 24   # quadros que a mão leva para recuar para fora do quadro


def quadro_de(p):
    return 1 + round((p - TRECHO[0]) * QPR)


def progresso_de(q):
    return TRECHO[0] + (q - 1) / QPR


_TRILHA = None


def altura(p):
    """Quanto acima do lugar dele ele ainda está (unidades da frente)."""
    global _TRILHA
    if _TRILHA is None:
        with open(COREOGRAFIA, encoding="utf-8") as arq:
            _TRILHA = json.load(arq)["trilha"]
    i = min(max(p, 0.0), 1.0) * (len(_TRILHA) - 1)
    a, b = _TRILHA[int(math.floor(i))], _TRILHA[min(int(math.floor(i)) + 1, len(_TRILHA) - 1)]
    t = i - math.floor(i)
    return a[3] + (b[3] - a[3]) * t


def onde_ele(p):
    """O centro dele, aqui (m na escala dele; a câmera na origem olhando +Y)."""
    k = SITE["por_metro"]
    return Vector((SITE["lugar"][0] / k, -SITE["lugar"][2] / k, (SITE["lugar"][1] + altura(p)) / k))


def na_tela(ponto, fundo):
    """O ponto da reta da câmera até 'ponto' que fica a 'fundo' metros dela."""
    return ponto * (fundo / ponto.y)


def borda(ponto, u, fundo):
    """Quanto andar de 'ponto' (a 'fundo' m da câmera) na direção 'u' do plano da
    tela até sair do quadro."""
    meia_v = fundo * math.tan(math.radians(SITE["fov"]) / 2)
    meia_h = meia_v * SITE["aspecto"]
    dist = []
    for eixo, meia in ((0, meia_h), (2, meia_v)):
        if abs(u[eixo]) > 1e-6:
            alvo = meia if u[eixo] > 0 else -meia
            dist.append((alvo - ponto[eixo]) / u[eixo])
    return min(d for d in dist if d > 0)


def preparar():
    global comum, gestos
    bpy.ops.wm.open_mainfile(filepath=ORIGEM)
    # Os dois módulos guardam a cena ao serem importados: com o arquivo novo,
    # importam de novo.
    comum = importlib.reload(comum)
    gestos = importlib.reload(gestos)
    _suavizar_gestos()
    comum.limpar_cena()
    cena = bpy.context.scene
    cena.render.fps = FPS
    cena.frame_start, cena.frame_end = 1, FIM
    cam_d = bpy.data.cameras.new("site")
    cam = bpy.data.objects.new("site", cam_d)
    cena.collection.objects.link(cam)
    cam.location = (0, 0, 0)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    cam_d.sensor_fit = "VERTICAL"
    cam_d.angle = math.radians(SITE["fov"])
    cam_d.clip_start, cam_d.clip_end = 0.05, 200
    cena.camera = cam
    r = cena.render
    r.resolution_x, r.resolution_y = 1280, 720
    return cena


def pose_base(rig, acao="mergulho", quadro=0):
    """A pose de partida (sem chaves): a de 'acao' em 'quadro'."""
    rig.animation_data_create()
    rig.animation_data.action = bpy.data.actions[acao]
    bpy.context.scene.frame_set(quadro)
    poses = {pb.name: pb.matrix_basis.copy() for pb in rig.pose.bones}
    rig.animation_data.action = None
    for pb in rig.pose.bones:
        pb.matrix_basis = poses[pb.name]
    bpy.context.view_layer.update()


def so_o_braco(rig, lado):
    """Na ponta só o braço que alcança aparece: o resto do clone ficaria fora do
    quadro, mas com o giro da rua e a investida do gesto entrava pelos cantos
    (pernas e o outro braço em primeiro plano). O corpo do clone vira uma malha
    só com os vértices cujo osso de maior peso é da clavícula à ponta dos dedos
    desse lado; o cabelo e o calção saem."""
    import bmesh
    sufixo = ".R" if lado == "R" else ".L"
    dedos = ".r" if lado == "R" else ".l"
    for filho in [o for o in bpy.data.objects if o.parent == rig]:
        if filho.type != "MESH":
            continue
        if filho.name.split(".")[0] in ("clone-cabelo", "clone-calcao") or "cabelo" in filho.name or "calcao" in filho.name:
            bpy.data.objects.remove(filho)
            continue
        malha = filho.data.copy()
        filho.data = malha
        nomes = {g.index: g.name for g in filho.vertex_groups}
        do_braco = {i for i, n in nomes.items() if (n.startswith(("Arm", "UpArm", "LowArm", "Palm")) and sufixo in n) or (n.startswith("f") and dedos in n)}
        bm = bmesh.new()
        bm.from_mesh(malha)
        camada = bm.verts.layers.deform.verify()
        fora = []
        for v in bm.verts:
            pesos = v[camada]
            if not pesos or max(pesos.items(), key=lambda kv: kv[1])[0] not in do_braco:
                fora.append(v)
        bmesh.ops.delete(bm, geom=fora, context="VERTS")
        bm.to_mesh(malha)
        bm.free()


def gesto_q4(rig, variante, lado, final, semente, extra, ate=None):
    """O gesto de gestos_alcance.py, mais o final "fecha": o "segura" sem
    soltar. Agarra, treme e vai apertando devagar até o quadro 'ate' (relativo
    ao início do gesto): não para seco nem fica travado enquanto a luz apaga."""
    if final != "fecha":
        return _suave_no_fim(gestos.gesto(rig, variante, lado, final, semente, alcance_extra=extra))
    g = gestos.gesto(rig, variante, lado, "segura", semente, alcance_extra=extra)
    et = gestos.VARIANTES[variante]["escala_tempo"]
    segura = int(round(52 * et))
    ate = max(ate or segura + 30, segura + 12)
    pose_segura = [p for q, p, _ in g["chaves"] if q == segura][0]
    # Mais 3° em cada dedo e meio grau a mais no peito e no braço: o aperto.
    aperto = {n: (d + (3.0 if n in g["especiais"] else 0.5), l, t) for n, (d, l, t) in pose_segura.items()}
    g["chaves"] = [c for c in g["chaves"] if c[0] <= segura] + [(ate, aperto, gestos.ease_inout)]
    canal = [c for c in next(iter(g["especiais"].values())) if c[0] <= segura] + [(ate, 34.0)]
    for n in g["especiais"]:
        g["especiais"][n] = canal
    investida = [c for c in g["investida"] if c[0] <= segura]
    g["investida"] = investida + [(ate, investida[-1][1])]
    g["tremor"] = (g["tremor"][0], ate)
    g["fim"] = ate + max(g["atraso"].values())
    g["final"] = "fecha"
    # O avanço até ele (o "extra", 1 a 2 m nestas mãos) acaba macio: no
    # "alcance" ele para em sino, com a desaceleração inteira até o fim, e a mão
    # batia parada nele (a aceleração caía a zero em 2 quadros). Aqui ele chega
    # em 12 quadros a mais, sem aceleração no fim (_perfil_q4).
    a, b = g["perfil_extra"]
    g["perfil_extra"] = (a, b + int(round(12 * et)))
    g["contato"] = g["perfil_extra"][1]
    return _suave_no_fim(g)


def _suave(t):
    """smootherstep: sai e chega sem velocidade e sem aceleração."""
    t = min(max(t, 0.0), 1.0)
    return t * t * t * (t * (t * 6 - 15) + 10)


def _suave_no_fim(g):
    """Os trechos do gesto que assentam ou recuam (ease_inout, o smoothstep)
    chegam ao repouso ainda freando: a mão parava em quina, e no fim do "falha",
    com a mão no meio do quadro, lia como parada seca. Com o smootherstep a
    pose é a mesma e o freio acaba macio. O disparo (o sino) fica como está.
    "suave" também liga o avanço até o alvo macio (_perfil_q4) e o recuo do
    corpo macio (_avanco_q4)."""
    g["chaves"] = [(q, p, _suave if e is gestos.ease_inout else e) for q, p, e in g["chaves"]]
    g["suave"] = True
    return g


def _perfil_q4(g, f):
    """O perfil do avanço extra (gestos_alcance.perfil_extra). Com "suave":
    o pico perto de 40% e as duas pontas sem velocidade nem aceleração (o
    smootherstep no tempo deformado t^0,75)."""
    if not g.get("suave"):
        return _PERFIL_ORIGINAL(g, f)
    a, b = g["perfil_extra"]
    t = min(max((f - a) / max(1, b - a), 0.0), 1.0)
    return _suave(t ** 0.75)


def _avanco_q4(g, f):
    """gestos_alcance.avanco, com "suave": o corpo recua em smootherstep."""
    if not g.get("suave"):
        return _AVANCO_ORIGINAL(g, f)
    inv = g["investida"]
    for (fa, a), (fb, b) in zip(inv, inv[1:]):
        if fa <= f <= fb:
            t = (f - fa) / max(1, fb - fa)
            return a + (b - a) * (gestos.ease_sino_40(t) if b > a else _suave(t))
    return inv[-1][1] if f > inv[-1][0] else 0.0


_PERFIL_ORIGINAL = None
_AVANCO_ORIGINAL = None


def _suavizar_gestos():
    """gestos.aplicar lê perfil_extra e avanco do módulo: troca os dois, nesta
    sessão, pelos que entendem "suave" (o vocabulário calibrado no arquivo não
    muda; sem "suave", os de lá respondem)."""
    global _PERFIL_ORIGINAL, _AVANCO_ORIGINAL
    if getattr(gestos.perfil_extra, "__name__", "") != "_perfil_q4":
        _PERFIL_ORIGINAL = gestos.perfil_extra
        gestos.perfil_extra = _perfil_q4
    if getattr(gestos.avanco, "__name__", "") != "_avanco_q4":
        _AVANCO_ORIGINAL = gestos.avanco
        gestos.avanco = _avanco_q4


def vida(rig, semente):
    import random
    rnd = random.Random(1000 + semente)
    fases = [[rnd.uniform(0, 2 * math.pi) for _ in VIDA["periodos"]] for _ in range(3)]
    pesos = (1.0, 0.6, 0.4)
    soma = sum(pesos)
    for f in range(1, FIM + 1, 2):
        t = (f - 1) / FPS
        d = []
        for eixo in range(3):
            v = sum(w * math.sin(2 * math.pi * t / per + fases[eixo][k]) for k, (w, per) in enumerate(zip(pesos, VIDA["periodos"])))
            d.append(VIDA["amplitude"] * v / soma * (0.3 if eixo == 1 else 1.0))  # quase nada em profundidade
        rig.delta_location = d
        rig.keyframe_insert("delta_location", frame=f)


def alvo_do_passo(ele, u, alvo, fundo):
    tipo, m = alvo
    if tipo == "borda":
        return ele + u * (borda(ele, u, fundo) - m)
    return ele + u * m  # "vao" e "nele": a m metros dele, do lado de onde a mão vem


def montar_clone(rig, c):
    """Põe o clone fora do quadro, de onde a mão vem, e grava os gestos dele em
    ordem. Entre um gesto e outro, com folga, o avanço que levou a mão até o
    alvo volta devagar (a mão recua) e, já fora do quadro, o corpo vai para o
    fundo do próximo gesto: os dois lugares ficam além da mesma borda, então o
    caminho entre eles também fica (a borda é um plano que passa pela câmera)."""
    lado = c["lado"]
    u = Vector((math.sin(math.radians(c["angulo"])), 0.0, math.cos(math.radians(c["angulo"]))))
    pose_base(rig)
    rig.location = (0, 0, 0)
    ao_longo = Vector((u.z, 0.0, -u.x))  # a borda, no plano da tela
    gestos.orientar(rig, cabeca_para=ao_longo if lado == "R" else -ao_longo, barriga_para=u)
    bpy.context.view_layer.update()
    # O ombro do braço que alcança, em relação ao objeto, na pose de partida.
    ombro_rel = rig.matrix_world @ rig.pose.bones[gestos.OSSOS[lado]["up"]].head - Vector(rig.location)

    def lugar_de(quando, fundo):
        """O ombro parado além da borda (FORA), no fundo do gesto, onde a borda
        está na hora dele."""
        ele = na_tela(onde_ele(quando), fundo)
        return ele + u * (borda(ele, u, fundo) + FORA) - ombro_rel

    rel = []
    livre = 1
    lugar = None
    fundo_antes = c["fundo"]
    avancado = Vector((0.0, 0.0, 0.0))
    for passo in c["passos"]:
        quando, variante, final, alvo_def = passo[:4]
        fundo = passo[4] if len(passo) > 4 else c["fundo"]
        if fundo == "perto":
            # D(f) = f·k − m: a distância da borda ao alvo cresce com o fundo.
            ele1 = na_tela(onde_ele(quando), 1.0)
            k = borda(ele1, u, 1.0)
            fundo = round(min(c["fundo"], (ALCANCE + alvo_def[1]) / k), 3)
        ele = na_tela(onde_ele(quando), fundo)
        alvo = alvo_do_passo(ele, u, alvo_def, fundo)
        g0 = gesto_q4(rig, variante, lado, final, c["semente"], Vector((0.0, 0.0, 0.0)))
        inicio = quadro_de(quando) - g0["contato"]
        antes = min(0, min(g0["atraso"].values()))
        if inicio + antes < livre:
            raise ValueError(f"{c['nome']}: o gesto de {quando} começa no quadro {inicio + antes}, antes do fim do anterior ({livre})")
        ate = FIM - inicio if final == "fecha" else None
        if lugar is None:
            lugar = lugar_de(quando, fundo)
            rig.location = lugar
        elif inicio + antes - (livre - FOLGA) < RECUA:
            # Pouca folga: a mão não recua; o corpo começa de onde o avanço o
            # deixou (a garra perto dele fecha logo depois), no mesmo fundo.
            lugar = lugar + avancado
        else:
            # Recua no lugar antigo e, fora do quadro, vai ao lugar novo.
            fim_anterior = livre - FOLGA
            novo = lugar_de(quando, fundo)
            mudar_de_lugar(rig, fim_anterior + RECUO, inicio + antes, lugar, novo, ombro_rel, u, fundo_antes, fundo)
            lugar = novo

        def fabrica(extra, variante=variante, final=final, ate=ate):
            return gesto_q4(rig, variante, lado, final, c["semente"], extra, ate)

        g, q, erro = gestos.aplicar_avancando(rig, fabrica, inicio, lugar, -u, alvo, lado)
        fundo_antes = fundo
        avancado = Vector(g["extra_vetor"]) if g.get("extra_vetor") is not None else Vector((0.0, 0.0, 0.0))
        livre = inicio + g["fim"] + FOLGA
        rel.append({"mao": c["nome"], "quando": quando, "final": final, "fundo": fundo, "inicio": inicio, "contato": q,
                    "avanco_m": round(avancado.length, 2), "erro_cm": round(erro.length * 100, 1),
                    "na_tela_em": round(progresso_de(q), 3)})
    return rel


def mudar_de_lugar(rig, de, ate, velho, novo, ombro_rel, u, f_velho, f_novo):
    """Leva o corpo de um fundo a outro sem passar pelo quadro. Ir em linha
    reta entre dois lugares fora do quadro pode cortar um canto (ele desceu, e
    a borda mais perto mudou). Então: (1) afasta-se ao longo de u, para bem
    além da borda, no fundo velho; (2) o ombro anda pelo raio da câmera até o
    fundo novo (na tela, ele não sai do lugar, e longe assim nem a mão, mais
    perto e maior, alcança o quadro); (3) desliza, lá fora, até a altura do
    lugar novo; (4) volta para o lugar novo, que já é a partida do próximo
    gesto. Chaves lineares, para a curva não escapar para dentro."""
    longe_velho = u * (1.4 * f_velho + 0.6)
    longe_novo = u * (1.4 * f_novo + 0.6)
    s_longe = (velho + ombro_rel + longe_velho) * (f_novo / max(f_velho, 1e-6))
    pontos = [velho, velho + longe_velho, s_longe - ombro_rel, novo + longe_novo]
    n = len(pontos)
    for i, pto in enumerate(pontos):
        q = round(de + (ate - de) * i / n)
        rig.location = pto
        rig.keyframe_insert("location", frame=q)
    if rig.animation_data and rig.animation_data.action:
        for fc in _curvas_de(rig.animation_data.action, "location"):
            for k in fc.keyframe_points:
                if de <= k.co.x < ate:
                    k.interpolation = "LINEAR"


def _curvas_de(acao, caminho):
    """As curvas de 'caminho' na ação (também nas ações em camadas, 4.4+)."""
    curvas = list(getattr(acao, "fcurves", []) or [])
    for camada in getattr(acao, "layers", []):
        for faixa in camada.strips:
            for canal in getattr(faixa, "channelbags", []):
                curvas.extend(canal.fcurves)
    return [fc for fc in curvas if fc.data_path == caminho]


def silhueta():
    """Prévia: preto chapado sobre fundo transparente, para pôr sobre a captura do site."""
    cena = bpy.context.scene
    cena.render.engine = "BLENDER_WORKBENCH"
    sh = cena.display.shading
    sh.light = "FLAT"
    sh.color_type = "SINGLE"
    sh.single_color = (0.0, 0.0, 0.0)
    cena.render.film_transparent = True


def quadros(nomes_e_progressos):
    silhueta()
    cena = bpy.context.scene
    os.makedirs(PASTA, exist_ok=True)
    saidas = []
    for p in nomes_e_progressos:
        cena.frame_set(quadro_de(p))
        cena.render.filepath = os.path.join(PASTA, f"ponta-{round(p * 1000):04d}.png")
        bpy.ops.render.render(write_still=True)
        saidas.append(cena.render.filepath)
    return saidas


def sequencia(de=1, ate=None, largura=640):
    """Todos os quadros de 'de' a 'ate', pequenos, para ver o movimento (a
    prévia junta com as capturas do site fora do Blender)."""
    silhueta()
    cena = bpy.context.scene
    r = cena.render
    antes = (r.resolution_x, r.resolution_y, cena.frame_start, cena.frame_end, r.filepath)
    r.resolution_x, r.resolution_y = largura, round(largura * 9 / 16)
    cena.frame_start, cena.frame_end = de, ate or FIM
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA"
    r.filepath = os.path.join(PASTA, "seq", "q4-")
    bpy.ops.render.render(animation=True)
    r.resolution_x, r.resolution_y, cena.frame_start, cena.frame_end, r.filepath = antes
    return os.path.join(PASTA, "seq")


def empacotar():
    """A sequência num .zip só (o caminho do PC para fora é de poucos arquivos)."""
    import zipfile
    pasta = os.path.join(PASTA, "seq")
    destino = os.path.join(PASTA, "seq.zip")
    with zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED) as z:
        for nome in sorted(os.listdir(pasta)):
            if nome.endswith(".png"):
                z.write(os.path.join(pasta, nome), nome)
    return destino


# A fluidez das mãos, na tela (o que o visitante vê): a palma projetada pela
# câmera do site, em alturas de tela por segundo, só enquanto está no quadro.
# A regra de fluidez.mjs (de 40% do pico a 4% em 0,02 de rolagem, 18 quadros
# aqui) é a da coreografia, lenta; um alcance de verdade para em uns 10
# quadros. Para as mãos, o que se vê como parada seca é a batida: a mão que
# chega ao repouso ainda freando forte. Acusa:
# - batida: ao parar (abaixo de 10% do pico dos 30 quadros anteriores), a
#   última queda de velocidade passa de 8% desse pico e é quase a maior da
#   freada (mais de 60% dela): a mão chega freando forte, sem afinar. Não
#   conta a volta (a mão inverte e segue) nem o que já vinha devagar;
# - tranco: a mudança da aceleração bem acima do normal do próprio gesto;
# - travada: a mão na tela, parada de todo por mais de 12 quadros, entre dois
#   movimentos (a pausa curta entre ações é boa; longa, vira trava).
FLUIDEZ = {"visivel": 0.3, "parada": 0.1, "batida": 0.08, "afina": 0.6, "tranco": 4.0, "trava": 12}


def fluidez():
    from bpy_extras.object_utils import world_to_camera_view
    cena = bpy.context.scene
    cam = cena.camera
    rigs = sorted([o for o in bpy.data.objects if o.type == "ARMATURE" and o.name.startswith("clone-")], key=lambda o: o.name)
    asp = SITE["aspecto"]
    rel = []
    pos = {r.name: [] for r in rigs}
    for f in range(1, FIM + 1):
        cena.frame_set(f)
        for r, c in zip(rigs, CLONES):
            ponto = r.matrix_world @ r.pose.bones[gestos.OSSOS[c["lado"]]["palma"]].tail
            x, y, z = world_to_camera_view(cena, cam, ponto)
            pos[r.name].append((x * asp, y, 0.0 <= x <= 1.0 and 0.0 <= y <= 1.0 and z > 0))
    for r, c in zip(rigs, CLONES):
        p = pos[r.name]
        v = [0.0] + [math.dist(p[i][:2], p[i - 1][:2]) * FPS for i in range(1, len(p))]
        a = [0.0] + [(v[i] - v[i - 1]) * FPS for i in range(1, len(v))]
        j = [0.0] + [abs(a[i] - a[i - 1]) * FPS for i in range(1, len(a))]
        vis = [p[i][2] for i in range(len(p))]
        jv = sorted(j[i] for i in range(len(j)) if vis[i]) or [0.0]
        mediana = jv[len(jv) // 2] or 1e-6
        batidas, paradas = [], []
        for i in range(4, len(v)):
            pico = max(v[max(0, i - 30):i])
            if not vis[i] or pico < FLUIDEZ["visivel"]:
                continue
            if v[i] < FLUIDEZ["parada"] * pico <= v[i - 1]:
                quedas = [v[k - 1] - v[k] for k in range(max(1, i - 10), i + 1)]
                queda = quedas[-1] / pico
                afina = quedas[-1] / max(max(quedas), 1e-9)
                # A volta (a mão inverte e segue) e o que já vinha devagar não são batida.
                antes = (p[i][0] - p[i - 2][0], p[i][1] - p[i - 2][1])
                depois = (p[min(i + 2, len(p) - 1)][0] - p[i][0], p[min(i + 2, len(p) - 1)][1] - p[i][1])
                volta = antes[0] * depois[0] + antes[1] * depois[1] < 0 and v[min(i + 2, len(v) - 1)] >= FLUIDEZ["parada"] * pico
                devagar = v[i - 3] < FLUIDEZ["visivel"] / 2
                tipo = "volta" if volta else "já devagar" if devagar else "para"
                paradas.append(f"{i + 1} ({progresso_de(i + 1):.3f}, {tipo}): última queda {queda:.0%} do pico, {afina:.0%} da maior")
                if queda > FLUIDEZ["batida"] and afina > FLUIDEZ["afina"] and not volta and not devagar:
                    batidas.append(i + 1)
        trancos = [i + 1 for i in range(len(j)) if vis[i] and v[i] > 0.05 and j[i] > FLUIDEZ["tranco"] * max(mediana, jv[int(len(jv) * 0.9)])]
        # Travada: na tela, parada de todo (abaixo de 0,01 altura/s) por mais de
        # FLUIDEZ["trava"] quadros, entre dois movimentos.
        travadas, i = [], 0
        while i < len(v):
            if not (vis[i] and v[i] < 0.01):
                i += 1
                continue
            k = i
            while k < len(v) and vis[k] and v[k] < 0.01:
                k += 1
            if k - i > FLUIDEZ["trava"] and i > 0 and k < len(v) and max(v[max(0, i - 15):i]) > FLUIDEZ["visivel"] / 2 and max(v[k:k + 15]) > FLUIDEZ["visivel"] / 2:
                travadas.append(f"{i + 1}-{k} ({progresso_de(i + 1):.3f}-{progresso_de(k):.3f})")
            i = k
        rel.append({"mao": c["nome"], "quadros_na_tela": sum(vis), "pico_alt_por_s": round(max(v[i] for i in range(len(v)) if vis[i]) if any(vis) else 0, 2),
                    "paradas": paradas, "batidas": _faixas(batidas), "trancos": _faixas(trancos), "travadas": travadas})
    return rel


def _faixas(quadros):
    """[3, 4, 5, 9] -> ["3-5 (0,402-0,404)", "9 (0,409)"]"""
    saida, ini = [], None
    for i, q in enumerate(quadros):
        if ini is None:
            ini = q
        if i == len(quadros) - 1 or quadros[i + 1] != q + 1:
            pa, pb = progresso_de(ini), progresso_de(q)
            saida.append(f"{ini}-{q} ({pa:.3f}-{pb:.3f})" if q != ini else f"{q} ({pa:.3f})")
            ini = None
    return saida


def tudo(progressos=(0.45, 0.62, 0.65, 0.68, 0.71, 0.75, 0.80, 0.84, 0.87, 0.89)):
    preparar()
    clones = comum.copiar_clones(len(CLONES))
    rel = []
    for r, c in zip(clones, CLONES):
        so_o_braco(r, c["lado"])
        rel.extend(montar_clone(r, c))
        vida(r, c["semente"])
    bpy.ops.wm.save_as_mainfile(filepath=ARQUIVO)
    rel.append({"fluidez": fluidez()})
    rel.append({"quadros": quadros(progressos)})
    return rel
