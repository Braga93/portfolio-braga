# A última luz, Q1 (docs/portfolio/queda/A última luz.md): a cena do Blender para as três
# imagens paradas. Reproduz a conta da cidade do site (src/render/cidade/cidade.js:
# os blocos, o deslize, a torção e o giro) no espaço da câmera do three.js, para
# a luz e a sombra caírem nas mesmas fachadas da captura. A deriva fica de fora:
# as capturas da Q1 saíram com DERIVA = 0 numa cópia local, só para alinhar.
#
# Tudo fica no espaço da câmera do site: a câmera do Blender na origem, sem
# giro, olhando para −Z com +Y para cima, como a PerspectiveCamera do three.js.
#
# A massa é a gravação de tools/clone_massa_ensaio.py (60 clones com esqueleto e
# 80 corpos por dentro), posta como o ensaio a põe no grupo "frente"
# (src/render/scenes/ensaio-queda.js): presa ao escolhido, escala 0,5, e o grupo
# encolhido em ESCALA_FIGURAS e girado com as figuras.
#
# Uso, dentro do Blender aberto em material/blender/ultima-luz-q1.blend:
#   exec(open(r"D:\new_portifolio\tools\ultima_luz_q1_cena.py", encoding="utf-8").read())
#   montar(0.65, quadro=250)
#   renderizar(r"D:\new_portifolio\material\queda\ultima-luz\q1", "065")

import json
import math
import os
import struct

import bpy
import numpy as np
from mathutils import Matrix, Vector

RAIZ = r"D:\new_portifolio"

# cidade.js (unidades do original)
COLUNA = 14.044
ANDAR = 13.435
FUNDO = 26.8015
FILAS = [25.401, -25.401]
GRADE = {"acima": 16, "abaixo": 20, "andares": 24}
VARIA = 0.25
PIVO = 6.7175
RAIO_BLOCO = math.sqrt(COLUNA**2 + ANDAR**2 + FUNDO**2) / 2
OLHO = {"olho": (-48.0, 4.0, 0.0), "frente": (0.45, 1.5, 0.0), "cima": (-1.5, 0.45, 0.0), "escala": 0.1}
APERTO = 0.35
TORCAO = {"quanto": -math.pi, "fundo": 430.0, "de": 0.24, "ate": 1.0}
GIRO = math.pi / 2
AVANCO_DISTANCIA = 10.0
NEVOA = (4.5, 34.0)  # perto e longe, na cena

# queda.js e ensaio-queda.js
FOV = 60.655
LUGAR_ESCOLHIDO = (0.0, -2.5, -16.0)
ESCALA_FIGURAS = 6 / 16
FUNDO_FIGURAS = -LUGAR_ESCOLHIDO[2] * ESCALA_FIGURAS
ESCALA_ENXAME = 0.5


def limitar(v, a=0.0, b=1.0):
    return min(max(v, a), b)


def trecho(v, a, b):
    return limitar((v - a) / (b - a))


def suave_seno(v):
    return -(math.cos(math.pi * v) - 1) / 2


def progresso_torcao(v):
    return suave_seno(trecho(v, TORCAO["de"], TORCAO["ate"]))


def sorteio(s, e):
    t = math.sin(s * 12.9898 + e) * 43758.5453
    return t - math.floor(t)


def giro_camera(v):
    return -math.copysign(1, TORCAO["quanto"]) * GIRO * progresso_torcao(v)


def torcao_em(fundo, v):
    return -limitar(fundo / TORCAO["fundo"]) * TORCAO["quanto"] * progresso_torcao(v)


def giro_figuras(v):
    return giro_camera(v) - torcao_em(FUNDO_FIGURAS / OLHO["escala"], v)


def _vec(t):
    return np.array(t, dtype=np.float64)


ORIGEM = _vec(OLHO["olho"])
EIXO = _vec(OLHO["frente"]) / np.linalg.norm(OLHO["frente"])
_c = _vec(OLHO["cima"])
ATRAVES = _c - EIXO * np.dot(_c, EIXO)
ATRAVES /= np.linalg.norm(ATRAVES)
LADO = np.cross(EIXO, ATRAVES)
RUA = _vec((-1.0, 0.0, 0.0)) / OLHO["escala"]


def colocacao():
    """Matrix4.lookAt(olho, olho + frente, cima) com a posição, invertida, vezes a escala."""
    olho = _vec(OLHO["olho"])
    z = -EIXO.copy()
    x = np.cross(_vec(OLHO["cima"]), z)
    x /= np.linalg.norm(x)
    y = np.cross(z, x)
    olhar = np.eye(4)
    olhar[:3, 0], olhar[:3, 1], olhar[:3, 2], olhar[:3, 3] = x, y, z, olho
    escala = np.diag([OLHO["escala"]] * 3 + [1.0])
    return escala @ np.linalg.inv(olhar)


def rot_z(a):
    m = np.eye(4)
    m[0, 0], m[0, 1], m[1, 0], m[1, 1] = math.cos(a), -math.sin(a), math.sin(a), math.cos(a)
    return m


def matriz_do_bloco(s):
    colunas = GRADE["acima"] + GRADE["abaixo"]
    fila = s % len(FILAS)
    coluna = (s // len(FILAS)) % colunas - GRADE["acima"]
    andar = s // (len(FILAS) * colunas)
    tamanho = 1 + (sorteio(s, 78.233) - 0.5) * VARIA
    giro = math.floor(sorteio(s, 0) * 3)
    m = Matrix.Translation(((coluna + 0.5) * COLUNA, andar * ANDAR, FILAS[fila]))
    m = m @ Matrix.Rotation(math.pi if fila >= len(FILAS) / 2 else 0.0, 4, "Y")
    m = m @ Matrix.Translation((0, PIVO, 0)) @ Matrix.Rotation((giro - 1) * (math.pi / 2), 4, "Z")
    m = m @ Matrix.Scale(tamanho, 4) @ Matrix.Translation((0, -PIVO, 0))
    return np.array(m), tamanho


def torcer(p, progresso):
    """A torção de cidade.js (o posicao do shader), em lote: p é N × 3."""
    e = p - ORIGEM
    o = e @ EIXO
    r = np.clip(o / TORCAO["fundo"], 0, 1) * progresso
    i = 1 - r * APERTO
    c = r * TORCAO["quanto"]
    mx, my = e @ ATRAVES, (e @ LADO) * i
    cs, sn = np.cos(c), np.sin(c)
    nx, ny = cs * mx - sn * my, sn * mx + cs * my
    return ORIGEM + np.outer(o, EIXO) + np.outer(nx, ATRAVES) + np.outer(ny, LADO)


def ler_bloco():
    """Posições e índices crus de public/cidade/bloco.glb (no espaço do glTF, como o three.js os lê)."""
    caminho = os.path.join(RAIZ, "public", "cidade", "bloco.glb")
    dados = open(caminho, "rb").read()
    tam_json = struct.unpack("<I", dados[12:16])[0]
    gl = json.loads(dados[20 : 20 + tam_json])
    binario = dados[20 + tam_json + 8 :]
    prim = gl["meshes"][0]["primitives"][0]

    def acessor(i, comp):
        a = gl["accessors"][i]
        vista = gl["bufferViews"][a["bufferView"]]
        inicio = vista.get("byteOffset", 0) + a.get("byteOffset", 0)
        tipos = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}
        arr = np.frombuffer(binario, dtype=tipos[a["componentType"]], count=a["count"] * comp, offset=inicio)
        return arr.reshape(-1, comp) if comp > 1 else arr

    pos = acessor(prim["attributes"]["POSITION"], 3).astype(np.float64)
    ind = acessor(prim["indices"], 1).astype(np.int64)
    return pos, ind


_BLOCO = None


def construir_cidade(v, margem=1.35):
    """A malha da cidade no progresso v, no espaço da câmera, só com os blocos à vista."""
    global _BLOCO
    if _BLOCO is None:
        _BLOCO = ler_bloco()
    pos, ind = _BLOCO
    prog = progresso_torcao(v)
    desliza = RUA * (v * AVANCO_DISTANCIA)
    grupo = rot_z(giro_camera(v)) @ colocacao()
    tan_v = math.tan(math.radians(FOV) / 2)
    tan_h = tan_v * 1920 / 1080
    total = (GRADE["acima"] + GRADE["abaixo"]) * len(FILAS) * GRADE["andares"]
    homog = np.hstack([pos, np.ones((len(pos), 1))])
    vertices, faces, n = [], [], 0
    for s in range(total):
        m, tamanho = matriz_do_bloco(s)
        centro = (m @ np.array([0, PIVO, 0, 1.0]))[:3] + desliza
        c = torcer(centro[None, :], prog)[0]
        cc = (grupo @ np.append(c, 1.0))[:3]
        raio = RAIO_BLOCO * tamanho * OLHO["escala"] * 1.6
        z = -cc[2]
        if z < -raio:
            continue
        zz = max(z, 0.05)
        if abs(cc[0]) - raio > tan_h * margem * zz or abs(cc[1]) - raio > tan_v * margem * zz:
            continue
        p = (homog @ m.T)[:, :3] + desliza
        p = torcer(p, prog)
        p = (np.hstack([p, np.ones((len(p), 1))]) @ grupo.T)[:, :3]
        vertices.append(p)
        faces.append(ind.reshape(-1, 3) + n)
        n += len(p)
    vertices = np.vstack(vertices).astype(np.float32)
    faces = np.vstack(faces).astype(np.int32)

    malha = bpy.data.meshes.get("cidade") or bpy.data.meshes.new("cidade")
    malha.clear_geometry()
    malha.vertices.add(len(vertices))
    malha.vertices.foreach_set("co", vertices.ravel())
    malha.loops.add(faces.size)
    malha.loops.foreach_set("vertex_index", faces.ravel())
    malha.polygons.add(len(faces))
    malha.polygons.foreach_set("loop_start", np.arange(0, faces.size, 3, dtype=np.int32))
    malha.update()
    obj = bpy.data.objects.get("cidade") or bpy.data.objects.new("cidade", malha)
    if obj.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(obj)
    obj.matrix_world = Matrix.Identity(4)
    if not malha.materials:
        malha.materials.append(material_parede())
    return {"blocos": n // len(pos), "vertices": len(vertices)}


def material_parede():
    mat = bpy.data.materials.get("q1-parede") or bpy.data.materials.new("q1-parede")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.8, 0.8, 0.8, 1)
    bsdf.inputs["Roughness"].default_value = 0.9
    return mat


def material_preto():
    mat = bpy.data.materials.get("q1-preto") or bpy.data.materials.new("q1-preto")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
    bsdf.inputs["Roughness"].default_value = 1.0
    return mat


def lugar_dele(v):
    l = np.array([*(np.array(LUGAR_ESCOLHIDO) * ESCALA_FIGURAS), 1.0])
    return (rot_z(giro_figuras(v)) @ l)[:3]


def matriz_da_massa(v, escala_extra=1.0, deslocar=(0.0, 0.0, 0.0)):
    """frente (giro e ESCALA_FIGURAS) · lugar dele · escala do enxame · Blender → glTF."""
    frente = rot_z(giro_figuras(v)) @ np.diag([ESCALA_FIGURAS] * 3 + [1.0])
    lugar = np.eye(4)
    lugar[:3, 3] = np.array(LUGAR_ESCOLHIDO) + np.array(deslocar)
    enxame = np.diag([ESCALA_ENXAME * escala_extra] * 3 + [1.0])
    gltf = np.array(Matrix.Rotation(-math.pi / 2, 4, "X"))
    return Matrix((frente @ lugar @ enxame @ gltf).tolist())


def preparar_massa():
    """Põe os objetos de topo da massa sob a raiz (uma vez) e desliga as luzes e câmeras dela."""
    cena = bpy.context.scene
    raiz = bpy.data.objects.get("massa-raiz")
    if raiz is None:
        raiz = bpy.data.objects.new("massa-raiz", None)
        cena.collection.objects.link(raiz)
        for o in list(cena.objects):
            if o is raiz or o.name == "cidade" or o.parent is not None:
                continue
            if o.name.startswith("q1-"):
                continue
            o.parent = raiz
            o.matrix_parent_inverse = Matrix.Identity(4)
    for o in cena.objects:
        if o.type in {"LIGHT", "CAMERA"} and not o.name.startswith("q1-"):
            o.hide_render = True
    prov = bpy.data.objects.get("escolhido-provisorio")
    if prov:
        prov.hide_render = True
    return raiz


def objetos_da_massa():
    raiz = bpy.data.objects["massa-raiz"]
    return [o for o in raiz.children_recursive if o.type == "MESH" and not o.hide_render]


def montar(v, quadro, escala_extra=1.0, deslocar=(0.0, 0.0, 0.0), energia=60.0, raio_luz=0.05):
    cena = bpy.context.scene
    cena.frame_set(quadro)
    info = construir_cidade(v)
    raiz = preparar_massa()
    raiz.matrix_world = matriz_da_massa(v, escala_extra, deslocar)

    cam = bpy.data.objects.get("q1-camera")
    if cam is None:
        cam = bpy.data.objects.new("q1-camera", bpy.data.cameras.new("q1-camera"))
        cena.collection.objects.link(cam)
    cam.matrix_world = Matrix.Identity(4)
    cam.data.sensor_fit = "VERTICAL"
    cam.data.angle_y = math.radians(FOV)
    cam.data.clip_start, cam.data.clip_end = 0.1, 400
    cena.camera = cam

    luz = bpy.data.objects.get("q1-luz")
    if luz is None:
        luz = bpy.data.objects.new("q1-luz", bpy.data.lights.new("q1-luz", "POINT"))
        cena.collection.objects.link(luz)
    luz.location = Vector(lugar_dele(v))
    luz.data.energy = energia
    luz.data.shadow_soft_size = raio_luz
    luz.data.color = (1, 1, 1)
    luz.hide_render = False

    r = cena.render
    r.engine = "CYCLES"
    r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, 100
    cena.cycles.device = "GPU"
    cena.cycles.samples = 96
    cena.cycles.use_denoising = True
    cena.view_settings.view_transform = "Standard"
    cena.view_settings.look = "None"
    cena.view_settings.exposure = 0
    if cena.world is None:
        cena.world = bpy.data.worlds.new("q1-mundo")
    cena.world.use_nodes = True
    fundo = cena.world.node_tree.nodes.get("Background")
    fundo.inputs["Color"].default_value = (0, 0, 0, 1)
    fundo.inputs["Strength"].default_value = 0
    info.update({"luz": [round(x, 3) for x in luz.location], "giro_figuras_graus": round(math.degrees(giro_figuras(v)), 1)})
    return info


def _visibilidade_massa(camera, sombra):
    for o in objetos_da_massa():
        o.visible_camera = camera
        o.visible_shadow = sombra
        o.visible_diffuse = False
        o.visible_glossy = False
        o.visible_transmission = False
        o.visible_volume_scatter = sombra


def _volume(ligado, densidade=0.06):
    cubo = bpy.data.objects.get("q1-nevoa")
    if cubo is None:
        malha = bpy.data.meshes.new("q1-nevoa")
        import bmesh
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bm.to_mesh(malha)
        bm.free()
        cubo = bpy.data.objects.new("q1-nevoa", malha)
        bpy.context.scene.collection.objects.link(cubo)
        mat = bpy.data.materials.new("q1-nevoa")
        mat.use_nodes = True
        nos = mat.node_tree.nodes
        nos.remove(nos.get("Principled BSDF"))
        vol = nos.new("ShaderNodeVolumePrincipled")
        mat.node_tree.links.new(vol.outputs[0], nos.get("Material Output").inputs["Volume"])
        malha.materials.append(mat)
    cubo.location = (0, 0, -8)
    cubo.scale = (14, 14, 16)
    cubo.data.materials[0].node_tree.nodes["Principled Volume"].inputs["Density"].default_value = densidade
    cubo.hide_render = not ligado
    return cubo


def _salvar(caminho):
    bpy.ops.render.render(write_still=False)
    img = bpy.data.images["Render Result"]
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    cena = bpy.context.scene
    ajustes = cena.render.image_settings
    ajustes.file_format = "OPEN_EXR"
    ajustes.color_depth = "16"
    ajustes.exr_codec = "ZIP"
    img.save_render(caminho, scene=cena)


def renderizar(pasta, nome, passes=("luz", "nevoa", "massa")):
    """Três passes em EXR: a luz dele nas fachadas (com a sombra da massa), a névoa acesa
    (com o vazio da massa) e a máscara da massa vista pela câmera."""
    cena = bpy.context.scene
    cidade = bpy.data.objects["cidade"]
    saidas = {}
    if "luz" in passes:
        cidade.data.materials[0] = material_parede()
        cidade.hide_render = False
        _volume(False)
        _visibilidade_massa(camera=False, sombra=True)
        cena.render.film_transparent = False
        saidas["luz"] = os.path.join(pasta, f"q1-{nome}-luz.exr")
        _salvar(saidas["luz"])
    if "nevoa" in passes:
        cidade.data.materials[0] = material_preto()
        _volume(True)
        _visibilidade_massa(camera=False, sombra=True)
        saidas["nevoa"] = os.path.join(pasta, f"q1-{nome}-nevoa.exr")
        _salvar(saidas["nevoa"])
        _volume(False)
        cidade.data.materials[0] = material_parede()
    if "massa" in passes:
        cidade.hide_render = True
        _visibilidade_massa(camera=True, sombra=False)
        luz = bpy.data.objects["q1-luz"]
        luz.hide_render = True
        cena.render.film_transparent = True
        saidas["massa"] = os.path.join(pasta, f"q1-{nome}-massa.exr")
        _salvar(saidas["massa"])
        cena.render.film_transparent = False
        luz.hide_render = False
        cidade.hide_render = False
    return saidas
