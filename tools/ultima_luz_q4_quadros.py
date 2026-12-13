# Q4 refeita, etapa 3: os quadros-chave das mãos em 3D (Braga, 12/12).
#
# As imagens aprovadas (a Q1 em 0,45, 0,65 e 0,85, e o clarão de 0,80 da F2c)
# são colagens 2D das silhuetas da F2c: o clone de queda_poses.py em 'agarra'
# com três mãos (garra, alcance e gancho, a palma pedida para trás, 180°) e o
# corpo em 'puxa', renderizados de longe, sem perspectiva, do lado da câmera do
# site (queda_clarao.py). Aqui os mesmos clones, com as mesmas poses, ficam em
# 3D no espaço da câmera do site: cada um na profundidade em que a mão dele
# tem os pixels por metro da colagem, girado na tela como lá e virado para o
# raio da câmera que passa por ele (assim a perspectiva mostra o que a vista de
# longe mostrava). O que sai é o quadro aprovado, agora com corpos de verdade,
# que dá para animar e levar ao site.
#
# O espaço: a câmera do Blender na origem, sem giro, olhando para −Z com +Y para
# cima, como a do three.js; a unidade é o metro do clone. Ele (o escolhido)
# não entra: está na captura. Onde ele fica na tela e o giro das figuras vêm de
# queda-coreografia.js (contexto/geometria.json).
#
# Uso, com o Blender aberto (MCP):
#   ns = {}; exec(open(r"D:\new_portifolio\tools\ultima_luz_q4_quadros.py", encoding="utf-8").read(), ns)
#   ns["preparar"](); ns["quadro"]("0850", QUADROS["0850"])
import json
import math
import os
import sys
import importlib

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Quaternion, Vector

RAIZ = r"D:\new_portifolio"
TOOLS = os.path.join(RAIZ, "tools")
PASTA = os.path.join(RAIZ, "material", "queda", "ultima-luz", "q4", "quadros")
ARQUIVO = os.path.join(RAIZ, "material", "blender", "ultima-luz-q4-quadros.blend")
FOV = 60.655
W, H = 1920, 1080
F = (H / 2) / math.tan(math.radians(FOV) / 2)  # px de foco: pxm = F / profundidade

# As mãos da F2c (queda_clarao.py, iguais): a garra que fecha, a mão que ainda
# se estica e o gancho. 'palma' 180°: a palma pedida para trás, o punho tombado.
GARRA = dict(base=18, ponta=70, leque=1.9, cascata=0.25, dedao=(35, 25, 40))
ALCANCE = dict(base=12, ponta=55, leque=1.3, cascata=0.3, dedao=(40, 15, 30))
GANCHO = dict(base=8, ponta=100, leque=1.2, cascata=0.2, dedao=(35, 30, 35))
TIPO = {"garra": "garra", "alcance": "garra", "gancho": "gancho"}

QP = None
_cam_vista = None
_base = None
_unidades = {}
_PCT = [100]  # o tamanho do render (estimar usa 25)


def _palma(graus, sobe=0.15):
    a = math.radians(graus)
    return (math.sin(a), -math.cos(a), sobe)


def preparar():
    """Carrega o clone das poses (queda_poses.carregar), monta as unidades da
    F2c e a câmera do site, e deixa o render em silhueta com uma cor por clone."""
    global QP, _cam_vista, _base
    if TOOLS not in sys.path:
        sys.path.insert(0, TOOLS)
    # Cena vazia antes de carregar os módulos: eles guardam a cena ao serem lidos.
    bpy.ops.wm.read_homefile(use_empty=True)
    import clone_agente_poses, escolhido_queda, queda_poses
    importlib.reload(clone_agente_poses)
    importlib.reload(escolhido_queda)
    QP = importlib.reload(queda_poses)
    ele, clone = QP.carregar()
    # Ele está na captura: fora daqui.
    for o in list(bpy.data.objects):
        if o.name.startswith("clone-"):
            continue
        bpy.data.objects.remove(o, do_unlink=True)
    _base = clone
    V = QP.V
    vista = dict(palma=_palma(180), ossos={"Palm.R_024": V(0.0, -0.22, 1)})
    for nome, mao in (("garra", GARRA), ("alcance", ALCANCE), ("gancho", GANCHO)):
        chave = f"q4-{nome}"
        QP.CLONE[chave] = QP.variante("agarra", maos={"r": dict(mao, palma=vista["palma"])}, ossos=vista["ossos"])
        _unidades[nome] = chave
    QP.CLONE["q4-corpo"] = QP.variante("puxa")
    _unidades["corpo"] = "q4-corpo"
    # Os que ainda chegam, ao fundo (as poses da F1, sem mexer nas mãos).
    for nome in ("estica", "escala", "segura", "arremessado"):
        _unidades[nome] = nome
    # A vista das silhuetas (queda_poses.enquadrar): de longe, do lado da câmera do site.
    cd = bpy.data.cameras.new("q4-vista")
    cd.type = "ORTHO"
    _cam_vista = bpy.data.objects.new("q4-vista", cd)
    bpy.context.scene.collection.objects.link(_cam_vista)
    # A câmera do site.
    cam = bpy.data.objects.new("q4-camera", bpy.data.cameras.new("q4-camera"))
    bpy.context.scene.collection.objects.link(cam)
    cam.matrix_world = Matrix.Identity(4)
    cam.data.sensor_fit = "VERTICAL"
    cam.data.angle_y = math.radians(FOV)
    cam.data.clip_start, cam.data.clip_end = 0.05, 200
    cena = bpy.context.scene
    cena.camera = cam
    cena.render.engine = "BLENDER_WORKBENCH"
    sh = cena.display.shading
    sh.light, sh.color_type = "FLAT", "OBJECT"
    sh.show_object_outline = sh.show_cavity = sh.show_shadows = False
    cena.render.film_transparent = True
    cena.render.resolution_x, cena.render.resolution_y, cena.render.resolution_percentage = W, H, 100
    cena.render.image_settings.file_format, cena.render.image_settings.color_mode = "PNG", "RGBA"
    cena.view_settings.view_transform = "Standard"
    _base.hide_render = True
    for m in QP.malhas(_base):
        m.hide_render = True
    os.makedirs(PASTA, exist_ok=True)
    return {"unidades": sorted(_unidades)}


def _ponto(rig, nome):
    """Os pontos da F2c: punho, palma, cotovelo, ombro, cabeça, bacia e as pontas dos dedos."""
    tabela = {"punho": ("Palm.R_024", "head"), "palma": ("Palm.R_024", "tail"), "cotovelo": ("LowArm.R_023", "head"),
              "ombro": ("UpArm.R_022", "head"), "cabeca": ("Head_06", "tail"), "bacia": ("Spine_03", "head"),
              "tornozelo": ("Foot.R_042", "head"), "tornozelo_l": ("Foot.L_038", "head")}
    if nome in tabela:
        osso, ponta = tabela[nome]
        return rig.matrix_world @ getattr(rig.pose.bones[osso], ponta)
    dedo = int(nome[-1])
    osso = QP.CP.osso_dedo(rig, dedo, 2, "r") or QP.CP.osso_dedo(rig, dedo, 1, "r")
    return rig.matrix_world @ osso.tail


def _clone(nome, unidade):
    """Uma cópia do clone, posada na unidade, de pé na origem."""
    rig = QP.copiar(_base, nome)
    rig.hide_render = False
    for m in QP.malhas(rig):
        m.hide_render = False
    QP.posar_clone(rig, _unidades[unidade])
    bpy.context.view_layer.update()
    return rig


def _vista(rig):
    """A matriz da câmera das silhuetas para este clone (a posição não importa)."""
    QP.enquadrar(_cam_vista, (0, 0, 0), 1.0)
    cena = bpy.context.scene
    cena.render.resolution_x, cena.render.resolution_y = W, H  # enquadrar mexe no tamanho
    bpy.context.view_layer.update()
    return _cam_vista.matrix_world.copy()


def _no_raio(px, py, prof):
    return Vector(((px - W / 2) / F * prof, -(py - H / 2) / F * prof, -prof))


def _rot_z(graus):
    return Matrix.Rotation(math.radians(graus), 4, "Z")


def pousar(rig, ancora, destino_px, pxm, giro_tela_graus, espelho=False, eixo=None, rumo=None, inclina=0.0):
    """Põe o clone para que o ponto 'ancora' caia em 'destino_px' (pixels de
    1920 × 1080) com a escala 'pxm' e o giro da colagem. Dois jeitos de girar,
    como nas colagens: 'giro_tela_graus' (horário, a convenção da Q1) ou o
    'eixo' (dois pontos) apontando para 'rumo' (graus na tela, 0 à direita,
    90 para baixo, a convenção da F2c)."""
    C = _vista(rig)
    Ci = C.inverted()
    rel = Ci @ rig.matrix_world
    a = Ci @ _ponto(rig, ancora)
    Mx = Matrix.Scale(-1, 4, Vector((1, 0, 0))) if espelho else Matrix.Identity(4)
    if eixo is not None:
        p0, p1 = (Mx @ (Ci @ _ponto(rig, n)) for n in eixo)
        v = p1 - p0
        rolar = -rumo - math.degrees(math.atan2(v.y, v.x))  # anti-horário, na câmera (+Y para cima)
    else:
        rolar = -giro_tela_graus
    prof = F / pxm
    dest = _no_raio(destino_px[0], destino_px[1], prof)
    alinhar = Vector((0, 0, -1)).rotation_difference(dest.normalized()).to_matrix().to_4x4()
    base = Matrix.Translation(dest) @ alinhar
    M = base @ _rot_z(rolar) @ Mx @ Matrix.Translation(-a) @ rel
    if inclina:
        # O corpo tomba em volta do ponto de apoio: o eixo do giro fica na tela, de
        # través ao corpo. inclina > 0 leva a bacia para o fundo; < 0, para a câmera.
        ang = math.radians(-(rumo if rumo is not None else 0) + 90)
        u = Vector((math.cos(ang), math.sin(ang), 0))
        melhor = None
        for sinal in (1, -1):
            R = Matrix.Rotation(math.radians(abs(inclina)) * sinal, 4, u)
            Mt = base @ R @ _rot_z(rolar) @ Mx @ Matrix.Translation(-a) @ rel
            rig.matrix_world = Mt
            bpy.context.view_layer.update()
            z = -(_ponto(rig, "bacia")).z * (1 if inclina > 0 else -1)
            if melhor is None or z > melhor[0]:
                melhor = (z, Mt)
        M = melhor[1]
    rig.matrix_world = M
    bpy.context.view_layer.update()
    return prof


def _na_tela(p):
    cena = bpy.context.scene
    x, y, z = world_to_camera_view(cena, cena.camera, p)
    return [round(x * W, 1), round((1 - y) * H, 1)], z


CORES = [(230, 30, 30), (30, 200, 40), (40, 70, 230), (230, 200, 30), (200, 40, 220), (30, 210, 220), (240, 130, 20),
         (130, 60, 20), (120, 120, 255), (255, 120, 170)]


def quadro(nome, elementos, ele, giro, p=None):
    """Monta e renderiza um quadro. elementos: listas no formato da Q1
    (s, ponto, dist, ang, pxm, giro) ou da F2c (unidade, ponto, em, rumo, px_m,
    eixo, espelho). ele: [x, y] dele na tela; giro: o das figuras (graus).
    O nome começa pelo ponto da rolagem ('0850', '0850-sino'); p, se vier, manda."""
    for o in list(bpy.data.objects):
        if o.name.startswith("q4-el-"):
            for filho in list(o.children):
                bpy.data.objects.remove(filho, do_unlink=True)
            bpy.data.objects.remove(o, do_unlink=True)
    meta = []
    for i, e in enumerate(elementos):
        unidade = e.get("s") or e["unidade"]
        rig = _clone(f"q4-el-{nome}-{i}", unidade)
        if "dist" in e:
            a = math.radians(giro + e["ang"])
            destino = (ele[0] - math.sin(a) * e["dist"], ele[1] - math.cos(a) * e["dist"])
            angulo = math.degrees(math.pi - a) + e["giro"]
            prof = pousar(rig, e["ponto"], destino, e["pxm"], angulo, e.get("espelho", False))
        else:
            prof = pousar(rig, e["ponto"], e["em"], e["px_m"], None, e.get("espelho", False),
                          eixo=e.get("eixo", ("punho", "palma")), rumo=e["rumo"], inclina=e.get("inclina", 0.0))
        cor = CORES[i % len(CORES)]
        for m in QP.malhas(rig):
            m.color = (cor[0] / 255, cor[1] / 255, cor[2] / 255, 1)
        palma, zp = _na_tela(_ponto(rig, "palma"))
        cabeca, _ = _na_tela(_ponto(rig, "cabeca"))
        papel = e.get("papel") or ("corpo" if unidade == "corpo" else "mao")
        meta.append({"nome": f"{unidade}-{i}", "unidade": unidade, "cor": list(cor),
                     "papel": papel, "tipo": e.get("tipo") or TIPO.get(unidade, "garra"),
                     "palma": palma, "pxm": round(F / max(zp, 1e-3), 1), "cabeca": cabeca, "profundidade": round(prof, 3)})
    cena = bpy.context.scene
    cena.render.resolution_x, cena.render.resolution_y = W, H
    cena.render.resolution_percentage = _PCT[0]
    render = os.path.join(PASTA, f"q4-{nome}-cores.png")
    cena.render.filepath = render
    bpy.ops.render.render(write_still=True)
    dados = {"p": p if p is not None else int(nome[:4]) / 1000, "ele": ele, "giro": giro, "render": render, "elementos": meta}
    with open(os.path.join(PASTA, f"q4-{nome}.json"), "w", encoding="utf-8") as arq:
        json.dump(dados, arq, ensure_ascii=False, indent=1)
    return dados


def sino(ele, giro, specs, desvio=0.0):
    """Os elementos de um quadro em 'sino': todos chegam de um lado só, o 'de onde'
    (a direção 'acima' das figuras, girada com elas, mais 'desvio' graus), e
    apontam para ele. Cada spec: (unidade, ponto, dist px, theta, rumo_extra,
    px_m[, espelho]): o ponto fica a 'dist' dele, 'theta' graus para o lado
    do eixo do sino; a mão aponta para ele, mais 'rumo_extra' graus."""
    origem = -90 - giro + desvio  # graus na tela (0 à direita, 90 para baixo)
    els = []
    for sp in specs:
        unidade, ponto, dist, theta, extra, pxm = sp[:6]
        esp = sp[6] if len(sp) > 6 else False
        a = math.radians(origem + theta)
        em = (ele[0] + math.cos(a) * dist, ele[1] + math.sin(a) * dist)
        # A mão aponta para ele: o eixo vai do lugar dela para o centro.
        rumo = origem + theta + 180 + extra
        e = dict(unidade=unidade, ponto=ponto, em=em, rumo=rumo, px_m=pxm, espelho=esp)
        if len(sp) > 7:
            e["papel"] = sp[7]
        if unidade == "corpo" or e.get("papel") == "corpo":
            e["eixo"] = ("bacia", "cabeca")
        els.append(e)
    return els


def _pixels(caminho):
    import numpy as np
    img = bpy.data.images.load(caminho, check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    return px.reshape(h, w, 4)[::-1]


_ALVOS = {}


def estimar(nome, elementos, ele, giro, alvo=None):
    """O teste de beleza aproximado, a 1/4 do tamanho e só com numpy, para
    procurar arranjos no Blender: B3 (agrupado), B4 (planos), B5 (luz tomada) e
    B8 (igual ao aprovado). O teste de verdade (ultima_luz_q4_beleza.py) roda
    depois, no quadro inteiro."""
    import numpy as np
    _PCT[0] = 25
    try:
        d = quadro(nome, elementos, ele, giro)
    finally:
        _PCT[0] = 100
    im = _pixels(d["render"])
    h, w = im.shape[:2]
    a = im[..., 3] > 0.02
    cores = np.array([e["cor"] for e in d["elementos"]], np.float32) / 255
    dono = ((im[..., None, :3] - cores[None, None]) ** 2).sum(-1).argmin(-1)
    S = np.array(ele, np.float32) / 4
    ang = []
    for i in range(len(cores)):
        m = a & (dono == i) & (im[..., 3] > 0.5)
        if m.sum() >= 500:  # 8000 px no quadro inteiro: só conta quem se vê
            cy, cx = np.argwhere(m).mean(0)
            ang.append(math.atan2(cy - S[1], cx - S[0]))
    r = {"nome": nome}
    if len(ang) >= 3:
        r["B3"] = round(float(abs(np.mean(np.exp(1j * np.array(ang))))), 3)
        srt = np.sort(np.mod(ang, 2 * math.pi))
        r["vao"] = round(math.degrees(float(np.diff(np.concatenate([srt, [srt[0] + 2 * math.pi]])).max())), 1)
    esc = [e["pxm"] for e in d["elementos"] if e["papel"] == "mao"]
    if len(esc) >= 3:
        r["B4"] = round(max(esc) / min(esc), 2)
    yy, xx = np.mgrid[0:h, 0:w]
    disco = np.hypot(xx - S[0], yy - S[1]) <= 15
    r["B5"] = round(float((im[..., 3] > 0.5)[disco].mean()), 3)
    if alvo:
        if alvo not in _ALVOS:
            t = _pixels(alvo)[..., 0] > 0.5
            _ALVOS[alvo] = t.reshape(270, 4, 480, 4).any(axis=(1, 3))
        t = _ALVOS[alvo]
        r["B8"] = round(float((a & t).sum() / max((a | t).sum(), 1)), 3)
    return r


def corrente(ele, giro, elos, desvio=0.0):
    """E5, a corrente do quase (corte-quase): o da frente desce de cabeça para ele
    com a garra; cada um dos de trás segura o tornozelo do da frente com o punho
    de cima ('segura'), também de cabeça para baixo, e a fila recua para o fundo.
    elos: [(unidade, px_m, desvio_do_rumo)], o primeiro é o da frente, com a
    palma a elos[0][3] px dele. Devolve os elementos para quadro()."""
    origem = -90 - giro + desvio
    unidade, pxm, extra, dist, inclina = elos[0]
    a = math.radians(origem)
    em = (ele[0] + math.cos(a) * dist, ele[1] + math.sin(a) * dist)
    els = [dict(unidade=unidade, ponto="palma", em=em, rumo=origem + 180 + extra, px_m=pxm, inclina=inclina)]
    for unidade, inclina, extra in elos[1:]:
        anterior = els[-1]
        rig = _clone("q4-tmp", anterior["unidade"])
        pousar(rig, anterior["ponto"], anterior["em"], anterior["px_m"], None, anterior.get("espelho", False),
               eixo=anterior.get("eixo", ("punho", "palma")), rumo=anterior["rumo"], inclina=anterior.get("inclina", 0.0))
        p = _ponto(rig, "tornozelo")
        tornozelo, _ = _na_tela(p)
        prof = -p.z
        for filho in list(rig.children):
            bpy.data.objects.remove(filho, do_unlink=True)
        bpy.data.objects.remove(rig, do_unlink=True)
        # Ele vai de cabeça para o da frente: o punho no tornozelo dele, na mesma
        # profundidade (a escala sai da conta, não do olho).
        els.append(dict(unidade=unidade, ponto="palma", em=tuple(tornozelo), rumo=origem + 180 + extra,
                        px_m=F / max(prof, 0.05), eixo=("bacia", "cabeca"), papel="corpo", inclina=inclina))
    return els


def salvar():
    bpy.ops.wm.save_as_mainfile(filepath=ARQUIVO)
