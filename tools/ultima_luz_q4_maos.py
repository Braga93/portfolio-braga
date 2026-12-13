# Q4 refeita, etapa 2: a folha de silhuetas da mão do clone (Braga, 09/12).
#
# A v4 errou a mão porque o vocabulário de gestos (gestos_alcance.py) dobra
# cada osso em volta de eixos tirados do corpo (eixos_do_osso: o lateral, o
# frente-trás), e na mão do clone, esticada para o lado, esses eixos caem ao
# longo do próprio dedo e do próprio pulso. A "dobra" dos dedos virava torção
# (o dedo girava em volta de si e não fechava) e a do pulso girava a mão em
# volta do antebraço, o que a fazia parecer invertida. Todos os dedos ainda
# dobravam igual, e a mão lia como uma pá.
#
# Aqui os eixos saem da própria mão, na pose de repouso:
#   n  a normal da palma (aponta para o lado da palma);
#   d  a direção de cada osso;
#   curvar: em volta de d × n (o dedo fecha para a palma);
#   abrir:  em volta de n (o dedo se afasta do médio);
#   o pulso: dobra em volta de d × n, desvia em volta de n, e o antebraço
#   gira (prona) em volta do próprio eixo.
# Cada pose diz cada falange de cada dedo, o polegar à parte, e o pulso.
#
# Uso, com o Blender aberto (MCP):
#   ns = {}; exec(open(r"D:\new_portifolio\tools\ultima_luz_q4_maos.py", encoding="utf-8").read(), ns)
#   ns["folha"]()            # renderiza as poses nas duas vistas, em material/queda/ultima-luz/q4/maos
import math
import os

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector

FONTE = r"D:\new_portifolio\material\blender\clone-agente-animado.blend"
ARQUIVO = r"D:\new_portifolio\material\blender\ultima-luz-q4-maos.blend"
PASTA = r"D:\new_portifolio\material\queda\ultima-luz\q4\maos"
LADO = "R"
PALMA, ANTE, UMERO, CLAV = "Palm.R_024", "LowArm.R_023", "UpArm.R_022", "Arm.R_021"
# Dedos: 0 polegar, 1 indicador, 2 médio, 3 anelar, 4 mínimo; três falanges.
DEDOS = {
    0: ("f0.1.r_033", "f0.2.r_034", "f0.3.r"),
    1: ("f1.1.r_031", "f1.2.r_032", "f1.3.r"),
    2: ("f2.1.r_025", "f2.2.r_026", "f2.3.r"),
    3: ("f3.1.r_027", "f3.2.r_028", "f3.3.r"),
    4: ("f4.1.r_029", "f4.2.r_030", "f4.3.r"),
}
NOMES_DEDOS = ("polegar", "indicador", "médio", "anelar", "mínimo")

# As poses. Por dedo: (curva da 1ª, da 2ª e da 3ª falange, abertura), em
# graus; abertura + afasta do médio. Polegar: (curva 1ª, 2ª, 3ª, abertura,
# oposição). Pulso: dobra (+ para a palma), desvio (+ para o polegar) e
# prona (o antebraço girando). Nenhum dedo igual ao outro (assimetria).
POSES = {
    "A": dict(nome="tatear", dedos={1: (10, 8, 5, -4), 2: (14, 10, 6, 0), 3: (20, 14, 8, 5), 4: (26, 18, 10, 13)},
              polegar=(5, 8, 5, 35, 5), pulso=(-10, 0, 0)),
    "B": dict(nome="hesitar", dedos={1: (20, 25, 15, -2), 2: (28, 30, 18, 0), 3: (40, 38, 22, 3), 4: (50, 45, 25, 8)},
              polegar=(10, 15, 10, 15, 10), pulso=(15, 0, 0)),
    "C": dict(nome="garra", dedos={1: (15, 55, 45, -9), 2: (12, 60, 50, 0), 3: (15, 58, 48, 8), 4: (20, 55, 45, 18)},
              polegar=(10, 30, 35, 40, 15), pulso=(-20, 0, 0)),
    "D": dict(nome="alcançar", dedos={1: (8, 6, 4, -5), 2: (10, 8, 5, 0), 3: (12, 10, 6, 3), 4: (14, 12, 8, 15)},
              polegar=(5, 5, 5, 25, 0), pulso=(5, 0, 0)),
    "E": dict(nome="concha", dedos={1: (35, 30, 20, -5), 2: (38, 32, 22, 0), 3: (40, 34, 24, 4), 4: (45, 36, 25, 9)},
              polegar=(15, 20, 15, 30, 25), pulso=(10, 0, 0)),
    # F e H, 2ª versão: na 1ª os dedos fechavam juntos e a mão virava um
    # bloco; aqui cada dedo fecha um pouco mais que o vizinho e eles se abrem,
    # deixando frestas (a luz passa entre eles na Q5).
    "F": dict(nome="agarrar", dedos={1: (40, 55, 40, -6), 2: (55, 65, 45, 0), 3: (65, 70, 45, 4), 4: (75, 70, 40, 10)},
              polegar=(20, 35, 30, 25, 35), pulso=(20, 0, 0)),
    "G": dict(nome="cobrir", dedos={1: (12, 10, 8, -10), 2: (10, 8, 6, -2), 3: (12, 10, 8, 6), 4: (15, 12, 8, 16)},
              polegar=(5, 5, 5, 30, 0), pulso=(25, 0, 0)),
    "H": dict(nome="fechar sobre a luz", dedos={1: (35, 35, 20, -12), 2: (50, 45, 28, -2), 3: (55, 48, 30, 6), 4: (60, 45, 25, 16)},
              polegar=(15, 25, 20, 30, 30), pulso=(15, 0, 0)),
}
# As vistas: de que lado da mão a câmera está (do lado da palma ou do dorso) e
# o quanto ela se inclina para o antebraço; o antebraço entra pelo canto de
# baixo à esquerda, como os braços entram no quadro.
# "gira": a câmera rodando em volta dos dedos, para os dedos curvos virarem
# ganchos no contorno (de frente, a curva vem para a câmera e some).
VISTAS = {"palma": dict(lado=1, inclina=30, gira=0), "tres-quartos": dict(lado=1, inclina=25, gira=55),
          "dorso": dict(lado=-1, inclina=30, gira=0)}

_rig = None
_eixos = {}
_cameras = {}


def _w(b, cabeca=True):
    return _rig.matrix_world @ (b.head_local if cabeca else b.tail_local)


def preparar():
    """Abre o clone (sem salvar por cima dele), zera a pose, deixa só o braço
    direito e monta a câmera e o render em silhueta."""
    global _rig
    bpy.ops.wm.open_mainfile(filepath=FONTE)
    _rig = bpy.data.objects["clone-rig"]
    _rig.animation_data_clear()
    for pb in _rig.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
    for nome in ("clone-cabelo", "clone-calcao", "alvo"):
        o = bpy.data.objects.get(nome)
        if o:
            bpy.data.objects.remove(o, do_unlink=True)
    _so_o_braco(bpy.data.objects["clone-corpo"])
    bpy.context.view_layer.update()
    _calcular_eixos()
    cena = bpy.context.scene
    cena.render.engine = "BLENDER_WORKBENCH"
    sh = cena.display.shading
    sh.light = "FLAT"
    sh.color_type = "SINGLE"
    sh.single_color = (0, 0, 0)
    sh.show_object_outline = False
    sh.show_cavity = False
    sh.show_shadows = False
    cena.render.film_transparent = True
    cena.render.resolution_x = cena.render.resolution_y = 800
    cena.render.image_settings.file_format = "PNG"
    cena.render.image_settings.color_mode = "RGBA"
    cam = bpy.data.objects.get("camera-maos")
    if not cam:
        cam = bpy.data.objects.new("camera-maos", bpy.data.cameras.new("camera-maos"))
        cena.collection.objects.link(cam)
    cam.data.lens = 50
    cam.data.clip_start = 0.01
    cena.camera = cam
    os.makedirs(PASTA, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=ARQUIVO)
    return {"eixos": sorted(_eixos)}


def _so_o_braco(corpo):
    """Só o braço direito, da clavícula aos dedos (o resto do corpo atrapalha
    a vista de perto). Não é a cena: é a folha da mão."""
    corpo.data = corpo.data.copy()
    nomes = {g.index: g.name for g in corpo.vertex_groups}
    manter = {CLAV, UMERO, ANTE, PALMA} | {n for f in DEDOS.values() for n in f}
    bm = bmesh.new()
    bm.from_mesh(corpo.data)
    dv = bm.verts.layers.deform.active
    fora = []
    for v in bm.verts:
        pesos = v[dv] if dv else {}
        if not pesos:
            fora.append(v)
            continue
        g = max(pesos.items(), key=lambda kv: kv[1])[0]
        if nomes.get(g) not in manter:
            fora.append(v)
    bmesh.ops.delete(bm, geom=fora, context="VERTS")
    bm.to_mesh(corpo.data)
    bm.free()


def _calcular_eixos():
    """Os eixos da mão, na pose de repouso, no espaço local de cada osso."""
    B = _rig.data.bones
    pulso = _w(B[PALMA])
    n = (_w(B[DEDOS[1][0]]) - pulso).cross(_w(B[DEDOS[4][0]]) - pulso).normalized()
    _eixos["normal"] = n

    def local(nome, v):
        return (B[nome].matrix_local.to_3x3().inverted() @ (_rig.matrix_world.to_3x3().inverted() @ v)).normalized()

    for nome in [PALMA, ANTE] + [x for f in DEDOS.values() for x in f]:
        b = B[nome]
        d = (_w(b, False) - _w(b)).normalized()
        _eixos[nome] = {"curvar": local(nome, d.cross(n)), "abrir": local(nome, n), "torcer": local(nome, d)}


def posar(chave):
    """Põe a pose 'chave' de POSES (a partir do repouso)."""
    p = POSES[chave]
    pb = _rig.pose.bones
    for b in pb:
        b.rotation_quaternion = (1, 0, 0, 0)

    def girar(nome, eixo, graus):
        b = pb[nome]
        b.rotation_quaternion = b.rotation_quaternion @ Quaternion(_eixos[nome][eixo], math.radians(graus))

    for i, (c1, c2, c3, ab) in p["dedos"].items():
        f = DEDOS[i]
        girar(f[0], "abrir", ab)
        for nome, c in zip(f, (c1, c2, c3)):
            girar(nome, "curvar", c)
    c1, c2, c3, ab, op = p["polegar"]
    f = DEDOS[0]
    girar(f[0], "torcer", op)
    girar(f[0], "abrir", ab)
    for nome, c in zip(f, (c1, c2, c3)):
        girar(nome, "curvar", c)
    dobra, desvio, prona = p["pulso"]
    girar(PALMA, "curvar", dobra)
    girar(PALMA, "abrir", desvio)
    girar(ANTE, "torcer", prona)
    bpy.context.view_layer.update()


def camera_para(vista):
    """A câmera olha a mão do lado da palma (+n) ou do dorso (−n), inclinada
    para o antebraço; os dedos apontam para cima e à direita no quadro. Ela é
    montada uma vez, na mão em repouso, e fica igual em todas as poses: a mão
    que fecha fica menor e a que vem para a câmera, maior, como na cena."""
    cam = bpy.context.scene.camera
    if vista in _cameras:
        cam.matrix_world = _cameras[vista]
        return
    guardado = {b.name: b.rotation_quaternion.copy() for b in _rig.pose.bones}
    for b in _rig.pose.bones:
        b.rotation_quaternion = (1, 0, 0, 0)
    bpy.context.view_layer.update()
    v = VISTAS[vista]
    B = _rig.data.bones
    pb = _rig.pose.bones
    pulso = _rig.matrix_world @ pb[PALMA].head
    ponta = _rig.matrix_world @ pb[DEDOS[2][2]].tail
    centro = pulso.lerp(ponta, 0.45)
    d = (ponta - pulso).normalized()
    n = Quaternion(d, math.radians(v["gira"])) @ (_eixos["normal"] * v["lado"])
    a = math.radians(v["inclina"])
    olho = centro + (n * math.cos(a) - d * math.sin(a)) * 0.55
    frente = (centro - olho).normalized()
    # "para cima" no quadro: os dedos, girados 45° para a direita.
    cima = (d - frente * d.dot(frente)).normalized()
    direita = frente.cross(cima).normalized()
    cima = (cima * math.cos(math.radians(45)) + direita * math.sin(math.radians(45))).normalized()
    direita = frente.cross(cima).normalized()
    m = Matrix((direita, cima, -frente)).transposed().to_4x4()
    m.translation = olho
    _cameras[vista] = m
    cam.matrix_world = m
    for b in _rig.pose.bones:
        b.rotation_quaternion = guardado[b.name]
    bpy.context.view_layer.update()


def posar_v4():
    """A mão da v4, para comparar: o pulso e os dedos dobrados em volta dos
    eixos do corpo (eixos_do_osso), todos os dedos iguais, como no disparo do
    "alcance" (palma 18°, dedos −26°)."""
    import sys
    sys.path.insert(0, r"D:\new_portifolio\tools")
    import clone_enxame_comum as comum
    pb = _rig.pose.bones
    for b in pb:
        b.rotation_quaternion = (1, 0, 0, 0)
    for nome, graus in [(PALMA, 18)] + [(n, -26) for f in DEDOS.values() for n in f]:
        e = comum.eixos_do_osso(_rig, nome)
        pb[nome].rotation_quaternion = Quaternion(e["dobra"], math.radians(graus))
    bpy.context.view_layer.update()


def renderizar(nome):
    cena = bpy.context.scene
    cena.render.filepath = os.path.join(PASTA, nome + ".png")
    bpy.ops.render.render(write_still=True)
    return cena.render.filepath


def folha(chaves=None, vistas=("palma", "tres-quartos", "dorso")):
    if _rig is None:
        preparar()
    saidas = []
    for k in chaves or sorted(POSES):
        if k == "V4":
            posar_v4()
        else:
            posar(k)
        for v in vistas:
            camera_para(v)
            saidas.append(renderizar(f"mao-{k}-{v}"))
    bpy.ops.wm.save_as_mainfile(filepath=ARQUIVO)
    return saidas
