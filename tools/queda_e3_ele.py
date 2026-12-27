# A queda dele para a E3 (docs/portfolio/queda/Plano da sessão 4.md, bloco E3.1, a
# passagem): a gravação de tools/ultima_luz_q3_queda.py (a v7) refeita para a
# queda de hoje, sem mexer na v7.
#
# O que muda em relação à v7:
# - O ar vem sempre das costas. Na v7 o ar seguia o giro de 270° dele na tela
#   (VENTO_GIRA); o giro saiu na E2 (ele fica preso à cidade, de costas para
#   onde cai), e o ar da gravação ficou girando sozinho.
# - Não há pose de pé. Com a câmera que acompanha a passagem ele já entra
#   caindo de costas (o site adiantava a gravação da v7 para esconder a pose de
#   pé; hoje só o tombo dele na tela se adianta: TOMBO_ADIANTADO, em
#   src/render/queda/roteiro.js). A gravação começa na pose da queda, com o ar
#   entrando aos poucos, acima da tela.
# - A pose em arco (a variante "arco", a B): escolhida pelo Braga em 2026-12-14,
#   na imagem parada e rolando. Foi a gravação do site até 2026-12-23
#   (material/queda/e3-1-passagem/escolhido-bruto-arco.glb). A de agora parte
#   dela, com a coluna solta: tools/queda_corpo_solto.py.
#
# Tudo o mais (os segmentos, as molas, as abas, os dedos, a lapela) é o da v7.
# Grava em arquivos próprios: material/blender/ultima-luz-e3.blend e
# material/queda/e3-1-passagem/. Nada da v7 é sobrescrito.
#
# Uso, sem interface (não abre janela):
#   D:/blender/blender.exe -b --python tools/queda_e3_ele.py -- gravar [variante]
#   D:/blender/blender.exe -b material/blender/ultima-luz-e3.blend --python tools/queda_e3_ele.py -- quadros 200,397
#   D:/blender/blender.exe -b material/blender/ultima-luz-e3-arco.blend --python tools/queda_e3_ele.py -- sombras 192,196,200

import json
import math
import os
import sys
import time

import bpy
from mathutils import Vector

RAIZ = r"D:\new_portifolio"
BASE = os.path.join(RAIZ, "tools", "ultima_luz_q3_queda.py")
PASTA = os.path.join(RAIZ, "material", "queda", "e3-1-passagem")

# As variantes da gravação: o que cada uma troca nos números da v7.
VARIANTES = {
    # O ar das costas e mais nada: a v7 com o ar de hoje.
    "costas": {},
    # O arco da queda: um corpo sem tônus que cai de costas vai com o tronco na
    # frente (é o mais pesado) e os membros para trás, levados pelo ar: o
    # quadril é o ponto mais baixo, as pernas sobem quase retas (o ar de baixo
    # estica o joelho, não o dobra) e os braços abrem para os lados e sobem.
    # De baixo ele vira um X, e não uma tábua. A pose da F1 tinha as canelas
    # caídas para o lado de onde vem o ar. "pose": para onde cada osso aponta
    # no quadro da F1 (cabeça em -X, peito em +Z, o lado direito dele em -Y),
    # os pais antes dos filhos. As mãos seguem a linha do antebraço (MAOS).
    "arco": {
        "pose": [
            # (Primeira tentativa, 2026-12-14: os braços 30° acima do corpo e as
            # coxas a 31° e 22°. Com o ar, o antebraço direito ia quase à vertical:
            # de perfil, "ele estende a mão", o erro da F1. Os braços baixaram.)
            ("upper_arm_fk.R", (0.45, -0.80, 0.28)), ("forearm_fk.R", (0.30, -0.85, 0.38)),
            ("upper_arm_fk.L", (0.60, 0.72, 0.12)), ("forearm_fk.L", (0.45, 0.78, 0.30)),
            ("thigh_fk.R", (1.0, -0.22, 0.50)), ("shin_fk.R", (1.0, -0.12, 0.30)),
            ("thigh_fk.L", (1.0, 0.28, 0.30)), ("shin_fk.L", (1.0, 0.18, 0.10)),
        ],
    },
    # Agarrado (E3.2, em estudo): as mãos o seguram pelo tronco e a queda dele
    # para. O ar que levava os membros para trás some, e o peso os puxa para
    # onde ele caía (as costas, -Z no quadro da F1): a cabeça, os braços e as
    # pernas pendem. A pose de partida é a do arco; o que muda é a física: sem
    # vento, quase sem turbulência, e um peso de "gravidade" (m/s²; menos que
    # 9,8 para os membros penderem sem bater no batente das juntas).
    "pendurado": {
        "pose": [
            # (Primeira tentativa, 2026-12-14: os braços 30° acima do corpo e as
            # coxas a 31° e 22°. Com o ar, o antebraço direito ia quase à vertical:
            # de perfil, "ele estende a mão", o erro da F1. Os braços baixaram.)
            ("upper_arm_fk.R", (0.45, -0.80, 0.28)), ("forearm_fk.R", (0.30, -0.85, 0.38)),
            ("upper_arm_fk.L", (0.60, 0.72, 0.12)), ("forearm_fk.L", (0.45, 0.78, 0.30)),
            ("thigh_fk.R", (1.0, -0.22, 0.50)), ("shin_fk.R", (1.0, -0.12, 0.30)),
            ("thigh_fk.L", (1.0, 0.28, 0.30)), ("shin_fk.L", (1.0, 0.18, 0.10)),
        ],
        "AR": {"vento": 0.0, "rajada": 0.0, "turbulencia": 12.0},
        "gravidade": 3.0,
    },
    # O agarrar (E3.2): a passagem do arco para pendurado. Ele cai em arco, no
    # ar de sempre, até "quadro"; dali o ar sai e o peso entra aos poucos, em
    # "rampa" quadros (o agarrar não é um degrau: a mão o alcança, fecha e
    # segura), e os membros caem para onde ele caía, passam do ponto e
    # assentam. "resto": a turbulência que sobra (o ar parado em volta deles).
    "agarrado": {
        "pose": [
            # (Primeira tentativa, 2026-12-14: os braços 30° acima do corpo e as
            # coxas a 31° e 22°. Com o ar, o antebraço direito ia quase à vertical:
            # de perfil, "ele estende a mão", o erro da F1. Os braços baixaram.)
            ("upper_arm_fk.R", (0.45, -0.80, 0.28)), ("forearm_fk.R", (0.30, -0.85, 0.38)),
            ("upper_arm_fk.L", (0.60, 0.72, 0.12)), ("forearm_fk.L", (0.45, 0.78, 0.30)),
            ("thigh_fk.R", (1.0, -0.22, 0.50)), ("shin_fk.R", (1.0, -0.12, 0.30)),
            ("thigh_fk.L", (1.0, 0.28, 0.30)), ("shin_fk.L", (1.0, 0.18, 0.10)),
        ],
        # (Rodadas de 2026-12-14, medidas nas pontas: com peso 3,0 e rampa 15 as
        # mãos iam a 1,35 m/s e os pés a 2,0; com 2,0 e 18, mãos a 0,94, com o
        # pico no meio da queda (53%). Os pés seguiam com o pico a 72%: as
        # pernas batiam no batente do quadril e paravam de uma vez. O limite
        # das pernas abre só aqui, para quem as freia ser a mola.)
        "agarra": {"quadro": 91, "rampa": 18, "gravidade": 2.0, "resto": 10.0},
        "limites": {"coxa.R": (80, 15, 28), "coxa.L": (80, 15, 28), "canela.R": (50, 0, 0), "canela.L": (50, 0, 0)},
    },
    # O agarrar, com o peso para os pés (E3.2, a segunda leitura): na tela, do
    # agarrar em diante, ele está em pé. Pendurado pelas mãos deles, os membros
    # pendem ao longo do corpo, para os pés (+X no quadro da F1), como quem é
    # erguido pelo tronco. As juntas ficam nos limites de sempre: o braço desce
    # para o lado do corpo e a coxa só estica, nada dobra para trás.
    "agarrado-pes": {
        "pose": [
            # (Primeira tentativa, 2026-12-14: os braços 30° acima do corpo e as
            # coxas a 31° e 22°. Com o ar, o antebraço direito ia quase à vertical:
            # de perfil, "ele estende a mão", o erro da F1. Os braços baixaram.)
            ("upper_arm_fk.R", (0.45, -0.80, 0.28)), ("forearm_fk.R", (0.30, -0.85, 0.38)),
            ("upper_arm_fk.L", (0.60, 0.72, 0.12)), ("forearm_fk.L", (0.45, 0.78, 0.30)),
            ("thigh_fk.R", (1.0, -0.22, 0.50)), ("shin_fk.R", (1.0, -0.12, 0.30)),
            ("thigh_fk.L", (1.0, 0.28, 0.30)), ("shin_fk.L", (1.0, 0.18, 0.10)),
        ],
        "agarra": {"quadro": 91, "rampa": 18, "gravidade": 2.0, "resto": 10.0, "para": (1.0, 0.0, 0.0)},
    },
}

Q = {"__name__": "ultima_luz_q3_queda"}
exec(compile(open(BASE, encoding="utf-8").read(), BASE, "exec"), Q)


def _nome(variante):
    return "" if variante == "costas" else f"-{variante}"


def preparar(variante):
    """Aponta a v7 para os arquivos da E3 e aplica a variante."""
    os.makedirs(PASTA, exist_ok=True)
    Q["ARQUIVO"] = os.path.join(RAIZ, "material", "blender", f"ultima-luz-e3{_nome(variante)}.blend")
    Q["PASTA"] = PASTA
    Q["VENTO_GIRA"] = False
    Q["DE_PE"] = None
    for chave, valor in VARIANTES[variante].items():
        if chave in ("pose", "gravidade", "agarra"):
            continue
        if chave == "limites":
            # Os limites das juntas de alguns segmentos (graus, x, y, z).
            Q["SEGMENTOS"] = [s[:-1] + (valor[s[0]],) if s[0] in valor else s for s in Q["SEGMENTOS"]]
            continue
        if isinstance(valor, dict) and isinstance(Q.get(chave), dict):
            Q[chave] = {**Q[chave], **valor}
        else:
            Q[chave] = valor

    def novo_arquivo():
        # Sem interface não há janela: uma cena vazia de fábrica no lugar.
        bpy.ops.wm.read_factory_settings(use_empty=True)
        cena = bpy.context.scene
        cena.name = "e3"
        cena.render.fps = Q["FPS"]
        cena.frame_start, cena.frame_end = 1, Q["FIM"]
        bpy.ops.wm.save_as_mainfile(filepath=Q["ARQUIVO"])
        return cena

    Q["novo_arquivo"] = novo_arquivo

    pose = VARIANTES[variante].get("pose")
    if pose:
        da_v7 = Q["carregar_ele"]

        def carregar_ele():
            # A pose da F1 e, por cima, a da variante: é dela que as molas partem.
            ele = da_v7()
            for osso, alvo in pose:
                Q["apontar"](ele, osso, Vector(alvo))
            for lado, graus in Q["MAOS"].items():
                Q["alinhar_mao"](ele, lado, graus)
            return ele

        Q["carregar_ele"] = carregar_ele


def agarrar(quadro, rampa, gravidade, resto, para=(0.0, 0.0, -1.0)):
    """De "quadro" a "quadro + rampa": o vento e as rajadas vão a zero, a
    turbulência cai a "resto" e o peso sobe de zero a "gravidade" (m/s²), na
    direção "para" (no quadro da F1: -Z é o lado para onde ele caía, as
    costas; +X, os pés). Chaves em curva, sem degrau."""
    cena = bpy.context.scene
    fim = quadro + rampa
    cena.use_gravity = True
    cena.rigidbody_world.effector_weights.gravity = 1.0
    for f, g in ((1, 0.0), (quadro, 0.0), (fim, gravidade)):
        cena.gravity = tuple(c * g for c in para)
        cena.keyframe_insert("gravity", frame=f)
    vento = bpy.data.objects["rd-vento"]
    vento.field.strength = Q["AR"]["vento"]
    vento.keyframe_insert("field.strength", frame=quadro)
    vento.field.strength = 0.0
    vento.keyframe_insert("field.strength", frame=fim)
    curva = next(fc for fc in Q["curvas"](vento) if fc.data_path == "field.strength")
    for m in curva.modifiers:
        # As rajadas (o ruído na força) acabam junto com o vento.
        m.frame_end = fim
        m.blend_out = rampa
    turbulencia = bpy.data.objects["rd-turbulencia"]
    turbulencia.field.strength = Q["AR"]["turbulencia"]
    turbulencia.keyframe_insert("field.strength", frame=quadro)
    turbulencia.field.strength = resto
    turbulencia.keyframe_insert("field.strength", frame=fim)


def pontas(desde, ate):
    """A velocidade (m/s) das pontas (mãos, pés e cabeça) de "desde" a "ate", no
    quadro do peito, e a posição de cada uma no eixo do peso (m): para ver como
    os membros caem, passam do ponto e assentam."""
    cena = bpy.context.scene
    ele = bpy.data.objects["RIG_esc-pele"]
    cena.rigidbody_world.enabled = False
    w = ele.matrix_world
    peito = ele.pose.bones["spine_fk.002"]
    serie = {n: [] for n in Q["PONTAS"]}
    for f in range(desde, ate + 1):
        cena.frame_set(f)
        volta = (w @ peito.matrix).inverted()
        for n, (osso, _) in Q["PONTAS"].items():
            serie[n].append(volta @ (w @ ele.pose.bones[osso].tail))
    fps = Q["FPS"]
    out = {"desde": desde, "ate": ate, "fps": fps}
    for n, ps in serie.items():
        vel = [((ps[i + 1] - ps[i]) * fps).length for i in range(len(ps) - 1)]
        out[n] = {"velocidade": [round(v, 3) for v in vel], "posicao": [[round(c, 4) for c in q] for q in ps]}
    return out


def gravar(variante="costas"):
    """A queda inteira, como tudo() da v7, sem a pose de pé e sem os vídeos."""
    preparar(variante)
    marcas = {}

    def passo(nome, f, *a, **k):
        t = time.time()
        r = f(*a, **k)
        marcas[nome] = round(time.time() - t, 1)
        print(f"[e3] {nome}: {marcas[nome]} s", flush=True)
        return r

    passo("arquivo", Q["novo_arquivo"])
    ele = passo("carregar", Q["carregar_ele"])
    passo("abas", Q["preparar_abas"], ele)
    passo("detalhes", Q["preparar_detalhes"], ele)
    passo("montar", Q["montar"], ele)
    peso = VARIANTES[variante].get("gravidade")
    if peso:
        # montar() zera a gravidade (quem cai não a sente); agarrado, ela volta.
        cena = bpy.context.scene
        cena.use_gravity = True
        cena.gravity = (0.0, 0.0, -peso)
        cena.rigidbody_world.effector_weights.gravity = 1.0
    agarra = VARIANTES[variante].get("agarra")
    if agarra:
        agarrar(**agarra)
    nascem_dentro = Q["sobreposicoes"]()
    passo("simular", Q["simular"])
    na_tela = 1 + 2 * Q["ENTRADA"]  # o ar já entrou
    fisica = passo("medir", Q["medir"])
    passo("assar", Q["assar"], ele)
    janelas = passo("contatos", Q["suavizar_contatos"], ele)
    dedos = passo("dedos", Q["dedos_vivos"], ele)
    detalhes = passo("lapela e punho", Q["detalhes_vivos"], ele)
    relatorio = {
        "variante": variante,
        "segundos": marcas,
        "nascem_dentro_mm": nascem_dentro,
        "maos_m_s": {n: [fisica[n]["vel_max"], fisica[n]["vel_media"]] for n in ("mao.R", "mao.L")},
        "impactos_suavizados": janelas,
        "tranco_rel": {o: round(v[0], 1) for o, v in Q["trancos_dos_bracos"](ele, na_tela).items()},
        "abas": Q["medir_abas_ossos"](ele),
        "penetracao_mm": Q["penetracao"](ele),
        "serenidade": Q["serenidade"](ele, na_tela),
        "dedos_graus": dedos["graus (rms, min, max)"],
        "lapela_punho_graus": detalhes,
    }
    bpy.ops.wm.save_mainfile()
    bruto = os.path.join(PASTA, f"escolhido-bruto{_nome(variante)}.glb")
    relatorio["glb"] = passo("exportar", Q["exportar_glb"], bruto)
    bpy.ops.wm.save_mainfile()
    with open(os.path.join(PASTA, f"relatorio{_nome(variante)}.json"), "w", encoding="utf-8") as arq:
        json.dump(relatorio, arq, ensure_ascii=False, indent=1, default=str)
    return relatorio


# As vistas da folha de poses. No quadro da F1 a cabeça fica em -X, o peito em
# +Z, e o site o vê pelo lado +Y. "perfil": como na passagem (0,32). "de baixo":
# como na entrada, a câmera 50° abaixo dele (ARCO, no roteiro), vendo as costas.
VISTAS = {
    "perfil": 0.0,
    "de-baixo": 50.0,
    "de-cima": -40.0,
}


def quadros(lista, lado=900, prefixo="pose", variante="costas"):
    """Imagens paradas dele (Workbench, sem luz de cena) nos quadros pedidos, de
    cada vista. Para olhar a pose, não o tom: o tom é o do site."""
    cena = bpy.context.scene
    ele = bpy.data.objects["RIG_esc-pele"]
    cena.rigidbody_world.enabled = False
    for o in bpy.data.objects:
        if o.name.startswith("rd-") or o.name.startswith("q3-"):
            o.hide_render = True
    r = cena.render
    r.engine = "BLENDER_WORKBENCH"
    r.resolution_x, r.resolution_y = int(lado * 16 / 9), lado
    r.resolution_percentage = 100
    # (A v7 ficou gravada em modo de vídeo: no Blender 5 o tipo de mídia vem antes.)
    if hasattr(r.image_settings, "media_type"):
        r.image_settings.media_type = "IMAGE"
    r.image_settings.file_format = "PNG"
    sh = cena.display.shading
    sh.light = "STUDIO"
    sh.color_type = "MATERIAL"
    sh.show_shadows = False
    sh.show_cavity = True
    sh.background_type = "VIEWPORT"
    sh.background_color = (0.02, 0.03, 0.025)
    cena.world = cena.world or bpy.data.worlds.new("e3")
    saidas = []
    for f in lista:
        cena.frame_set(f)
        w = ele.matrix_world
        pontas = []
        for osso in ("head", "torso", "hand_fk.L", "hand_fk.R", "foot_fk.L", "foot_fk.R"):
            pb = ele.pose.bones[osso]
            pontas += [w @ pb.head, w @ pb.tail]
        mn = Vector([min(p[i] for p in pontas) for i in range(3)])
        mx = Vector([max(p[i] for p in pontas) for i in range(3)])
        centro = (mn + mx) / 2
        comprimento = (mx - mn).length
        dist = (comprimento * 0.5 * 1.25) / math.tan(math.radians(14))
        for vista, graus in VISTAS.items():
            a = math.radians(graus)
            de = centro + Vector((0.0, math.cos(a), -math.sin(a))) * dist
            cima = Vector((0.0, math.sin(a), math.cos(a)))
            cena.camera = Q["_camera"](f"e3-{vista}", de, centro, 28.0, cima=cima)
            r.filepath = os.path.join(PASTA, f"{prefixo}-{f:04d}-{vista}.png")
            bpy.ops.render.render(write_still=True)
            saidas.append(r.filepath)
    return saidas


def sombras(lista, lado=900, prefixo="sombra"):
    """A silhueta dele (branco chapado no preto) nos quadros pedidos, com a
    câmera parada no primeiro deles: para sobrepor os quadros e ver o quanto
    o corpo anda de um para o outro."""
    cena = bpy.context.scene
    ele = bpy.data.objects["RIG_esc-pele"]
    cena.rigidbody_world.enabled = False
    for o in bpy.data.objects:
        if o.name.startswith("rd-") or o.name.startswith("q3-"):
            o.hide_render = True
    r = cena.render
    r.engine = "BLENDER_WORKBENCH"
    r.resolution_x, r.resolution_y = int(lado * 16 / 9), lado
    r.resolution_percentage = 100
    if hasattr(r.image_settings, "media_type"):
        r.image_settings.media_type = "IMAGE"
    r.image_settings.file_format = "PNG"
    sh = cena.display.shading
    sh.light = "FLAT"
    sh.color_type = "SINGLE"
    sh.single_color = (1.0, 1.0, 1.0)
    sh.show_shadows = False
    sh.show_cavity = False
    sh.background_type = "VIEWPORT"
    sh.background_color = (0.0, 0.0, 0.0)
    cena.world = cena.world or bpy.data.worlds.new("e3")
    cena.frame_set(lista[0])
    w = ele.matrix_world
    pontas = []
    for osso in ("head", "torso", "hand_fk.L", "hand_fk.R", "foot_fk.L", "foot_fk.R"):
        pb = ele.pose.bones[osso]
        pontas += [w @ pb.head, w @ pb.tail]
    mn = Vector([min(q[i] for q in pontas) for i in range(3)])
    mx = Vector([max(q[i] for q in pontas) for i in range(3)])
    centro = (mn + mx) / 2
    dist = ((mx - mn).length * 0.5 * 1.25) / math.tan(math.radians(14))
    cameras = {}
    for vista in ("perfil", "de-baixo"):
        a = math.radians(VISTAS[vista])
        de = centro + Vector((0.0, math.cos(a), -math.sin(a))) * dist
        cima = Vector((0.0, math.sin(a), math.cos(a)))
        cameras[vista] = Q["_camera"](f"e3-sombra-{vista}", de, centro, 28.0, cima=cima)
    saidas = []
    for f in lista:
        cena.frame_set(f)
        for vista, cam in cameras.items():
            cena.camera = cam
            r.filepath = os.path.join(PASTA, f"{prefixo}-{f:04d}-{vista}.png")
            bpy.ops.render.render(write_still=True)
            saidas.append(r.filepath)
    return saidas


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if args and args[0] == "gravar":
        print("[e3] relatorio", json.dumps(gravar(args[1] if len(args) > 1 else "costas"), ensure_ascii=False, default=str), flush=True)
    elif args and args[0] == "quadros":
        lista = [int(x) for x in args[1].split(",")]
        prefixo = args[2] if len(args) > 2 else "pose"
        print("[e3] quadros", json.dumps(quadros(lista, prefixo=prefixo)), flush=True)
    elif args and args[0] == "pontas":
        r = pontas(int(args[1]), int(args[2]))
        with open(os.path.join(PASTA, "pontas.json"), "w", encoding="utf-8") as arq:
            json.dump(r, arq)
        print("[e3] pontas", {n: max(v["velocidade"]) for n, v in r.items() if isinstance(v, dict)}, flush=True)
    elif args and args[0] == "sombras":
        lista = [int(x) for x in args[1].split(",")]
        print("[e3] sombras", json.dumps(sombras(lista)), flush=True)
