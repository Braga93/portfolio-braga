# As peças do Devorador (docs/queda/Perseguidores.md): nove pedaços de prédio,
# refeitos leves, com a textura do prédio da cidade (public/cidade/bloco.glb, de
# Colin.Greenall, CC BY 4.0). O arquivo só leva forma, normal e uv: a imagem é a
# que a cidade já carrega.
#
# Cada peça: a raiz em (0, 0, 0), crescendo para +Y (no glTF), a fachada de fora
# em +Z e a de dentro em −Z. A unidade é a largura de um vão de fachada (11 m no
# prédio); um andar tem ANDAR. A ponta é a parte arrancada: lajes à mostra,
# vãos de comprimentos diferentes e ferros.
#
# Rodar: D:\blender\blender.exe -b --factory-startup -P tools/devorador_pecas.py
# Com "-- folha CAMINHO.png", desenha também a folha de conferência.
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SAIDA = os.path.join(RAIZ, 'public', 'queda', 'devorador.glb')
PX = 1024
ANDAR = 56.8 / 209  # a altura de um andar, em larguras de vão
# As regiões da textura, em pixels (x0, y0, x1, y1), y para baixo.
COLUNA = (345, 0, 462, 682)  # a parede lateral, com as janelinhas
BEIRAL = (470, 104, 682, 660)
LISO = (500, 12, 660, 92)
QUEBRADO = (60, 720, 320, 1000)
FERRO = (1004, 560, 1016, 612)


def janelas(andares, linha=0, x0=0.0, x1=1.0):
    """As janelas de "andares" andares a partir de "linha" (0 a 11, de cima)."""
    y0 = 2.5 + 56.8 * linha
    return (698 + 209 * x0, y0, 698 + 209 * x1, y0 + 56.8 * andares)


class Peca:
    def __init__(self, nome):
        self.nome, self.pontos, self.faces, self.uvs = nome, [], [], []

    def face(self, cantos, regiao):
        """Um quadrado: os cantos na ordem (baixo-esquerda, baixo-direita, cima-direita, cima-esquerda), vistos de fora."""
        x0, y0, x1, y1 = regiao
        uv = [(x0, y1), (x1, y1), (x1, y0), (x0, y0)]
        n = len(self.pontos)
        self.pontos += [tuple(c) for c in cantos]
        self.faces.append(tuple(range(n, n + len(cantos))))
        self.uvs.append(uv[: len(cantos)])

    def caixa(self, x0, x1, y0, y1, z0, z1, frente=LISO, tras=None, lados=COLUNA, topo=QUEBRADO, base=None, fecha=1.0):
        """Uma caixa; "fecha" afina a ponta (a largura em y1 sobre a de y0). Face com None não é feita."""
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        a, b, c, d = (mx + (x0 - mx) * fecha, mx + (x1 - mx) * fecha, mz + (z0 - mz) * fecha, mz + (z1 - mz) * fecha)
        tras = frente if tras is None else tras
        if frente: self.face([(x0, y0, z1), (x1, y0, z1), (b, y1, d), (a, y1, d)], frente)
        if tras: self.face([(x1, y0, z0), (x0, y0, z0), (a, y1, c), (b, y1, c)], tras)
        if lados:
            self.face([(x1, y0, z1), (x1, y0, z0), (b, y1, c), (b, y1, d)], lados)
            self.face([(x0, y0, z0), (x0, y0, z1), (a, y1, d), (a, y1, c)], lados)
        if topo: self.face([(a, y1, d), (b, y1, d), (b, y1, c), (a, y1, c)], topo)
        if base: self.face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], base)

    def laje(self, x0, x1, y, z0, z1, alto=0.045):
        self.caixa(x0, x1, y - alto / 2, y + alto / 2, z0, z1, LISO, LISO, LISO, LISO, LISO)

    def ferro(self, x, y, z, dx, dy, dz, grosso=0.018):
        """Um ferro da ponta: uma lasca de três faces."""
        p = (x + dx, y + dy, z + dz)
        a, b, c = (x - grosso, y, z + grosso), (x + grosso, y, z + grosso), (x, y, z - grosso)
        for q, r in ((a, b), (b, c), (c, a)): self.face([q, r, p], FERRO)

    def objeto(self):
        malha = bpy.data.meshes.new(self.nome)
        # glTF (x, y, z) = Blender (x, z, −y)
        malha.from_pydata([(x, -z, y) for x, y, z in self.pontos], [], self.faces)
        camada = malha.uv_layers.new(name='UVMap')
        i = 0
        for uv in self.uvs:
            for u, v in uv:
                camada.data[i].uv = (u / PX, 1 - v / PX)
                i += 1
        malha.update()
        o = bpy.data.objects.new(self.nome, malha)
        bpy.context.scene.collection.objects.link(o)
        return o


def pecas():
    A = ANDAR
    sorte = random.Random(12)

    def ferros(p, x0, x1, y, z0, z1, quantos, alcance=0.22):
        for _ in range(quantos):
            p.ferro(sorte.uniform(x0, x1), y, sorte.uniform(z0, z1), sorte.uniform(-0.1, 0.1), alcance * sorte.uniform(0.5, 1.2), sorte.uniform(-0.1, 0.1))

    # A torre: três prumadas de alturas diferentes, e lajes saindo da fachada.
    torre = Peca('Torre')
    torre.caixa(-0.5, -0.16, 0, 8 * A, -0.24, 0.2, janelas(8, 0, 0, 0.36))
    torre.caixa(-0.16, 0.2, 0, 10 * A, -0.28, 0.26, janelas(10, 1, 0.34, 0.68), topo=QUEBRADO)
    torre.caixa(0.2, 0.5, 0, 7 * A, -0.2, 0.22, janelas(7, 3, 0.7, 1))
    for k in (2, 4, 6): torre.laje(-0.54, 0.54, k * A, -0.28, 0.3)
    torre.laje(-0.2, 0.24, 10 * A, -0.32, 0.3)
    ferros(torre, -0.45, 0.45, 7.6 * A, -0.15, 0.15, 5)

    # A agulha: um vão só, comprida, com a caixa d'água.
    agulha = Peca('Agulha')
    agulha.caixa(-0.27, 0.27, 0, 11 * A, -0.2, 0.2, janelas(11, 0, 0, 0.5))
    agulha.caixa(-0.2, 0.06, 11 * A, 12 * A, -0.14, 0.14, LISO, lados=LISO)
    for k in (3, 6, 9): agulha.laje(-0.31, 0.31, k * A, -0.24, 0.25)
    ferros(agulha, 0.08, 0.25, 11 * A, -0.15, 0.15, 4, 0.3)

    # As lajes: os andares à mostra, sem fachada, como um pente.
    lajes = Peca('Lajes')
    lajes.caixa(-0.16, 0.16, 0, 7.5 * A, -0.1, 0.1, COLUNA, lados=COLUNA)
    for k in range(7):
        f = 1 - 0.07 * k
        lajes.laje(-0.5 * f + 0.05 * (k % 3), 0.46 * f, (k + 0.6) * A, -0.3 * f, 0.32 * f, 0.07)
    ferros(lajes, -0.3, 0.3, 6.6 * A, -0.2, 0.2, 5, 0.3)

    # O canto: duas fachadas em L, a menor para fora (para dentro ela furava a garganta).
    canto = Peca('Canto')
    canto.caixa(-0.5, 0.5, 0, 6 * A, -0.16, 0.12, janelas(6, 4))
    canto.caixa(0.22, 0.5, 0, 8 * A, 0.12, 0.6, janelas(8, 2, 0, 0.3), lados=janelas(8, 3, 0.4, 1))
    for k in (1, 3, 5): canto.laje(-0.54, 0.54, k * A, -0.18, 0.2)
    ferros(canto, -0.4, 0.1, 6 * A, -0.12, 0.08, 4)

    # O bloco: curto e gordo, com os aparelhos de ar.
    bloco = Peca('Bloco')
    bloco.caixa(-0.5, 0.5, 0, 4 * A, -0.36, 0.34, janelas(4, 6), base=QUEBRADO)
    bloco.caixa(-0.5, 0.1, 4 * A, 5 * A, -0.3, 0.3, janelas(1, 2, 0, 0.6))
    for x, k in ((-0.32, 0.4), (0.3, 1.5), (-0.1, 2.5)): bloco.caixa(x - 0.08, x + 0.08, k * A, (k + 0.5) * A, 0.34, 0.46, LISO, False, LISO, LISO, LISO)
    for k in (1, 2, 3): bloco.laje(-0.54, 0.54, k * A, -0.38, 0.39)

    # A parede: uma fachada fina, rasgada em degraus.
    parede = Peca('Parede')
    for x0, x1, de, ate, linha in ((-0.5, -0.25, 1, 6, 1), (-0.25, 0.0, 0, 8, 0), (0.0, 0.25, 0, 7, 0), (0.25, 0.5, 1, 4, 1)):
        parede.caixa(x0, x1, de * A, ate * A, -0.05, 0.05, janelas(ate - de, linha, x0 + 0.5, x1 + 0.5), lados=LISO, base=LISO)
    for k in (2, 5): parede.laje(-0.27, 0.27, k * A, -0.09, 0.14)
    ferros(parede, -0.4, 0.2, 6 * A, -0.04, 0.04, 4)

    # O dente: uma torre que afina em degraus. É a ponta da boca.
    dente = Peca('Dente')
    dente.caixa(-0.42, 0.42, 0, 5 * A, -0.24, 0.24, janelas(5, 0, 0.08, 0.92), topo=LISO)
    dente.caixa(-0.29, 0.31, 5 * A, 8 * A, -0.18, 0.17, janelas(3, 5, 0.2, 0.8), topo=LISO)
    dente.caixa(-0.16, 0.2, 8 * A, 10.5 * A, -0.12, 0.1, janelas(2, 8, 0.3, 0.7), topo=QUEBRADO, fecha=0.6)
    for k in (2, 4): dente.laje(-0.46, 0.46, k * A, -0.28, 0.29)
    ferros(dente, -0.06, 0.1, 10.5 * A, -0.05, 0.05, 4, 0.34)

    # O andar: o pedaço da garganta. Uma fachada inteira com a laje de cada andar
    # para fora: anel depois de anel, as lajes desenham o fundo da boca.
    andar = Peca('Andar')
    andar.caixa(-0.5, 0.5, 0, 6 * A, -0.06, 0.04, janelas(6, 5), tras=False, lados=LISO, topo=LISO)
    for k in range(1, 7): andar.caixa(-0.5, 0.5, k * A - 0.03, k * A + 0.03, 0.04, 0.17, LISO, False, LISO, LISO, LISO)

    # O caco: entulho.
    caco = Peca('Caco')
    caco.caixa(-0.5, 0.42, 0, 0.7, -0.3, 0.26, janelas(2, 7, 0, 0.5), lados=QUEBRADO, base=QUEBRADO, fecha=0.62)
    return [torre, agulha, lajes, canto, bloco, parede, dente, andar, caco]


def folha(objetos, caminho):
    cena = bpy.context.scene
    material = bpy.data.materials.new('peca')
    material.use_nodes = True
    nos, liga = material.node_tree.nodes, material.node_tree.links
    princ = next(n for n in nos if n.type == 'BSDF_PRINCIPLED')
    imagem = nos.new('ShaderNodeTexImage')
    imagem.image = bpy.data.images.load(os.path.join(RAIZ, 'material', 'queda', 'devorador', 'tex-Image_0.png'))
    liga.new(imagem.outputs['Color'], princ.inputs['Base Color'])
    princ.inputs['Roughness'].default_value = 0.7
    for i, o in enumerate(objetos):
        o.data.materials.append(material)
        for k, giro in enumerate((25, 205)):
            copia = bpy.data.objects.new(f'{o.name}{k}', o.data)
            copia.matrix_world = Matrix.Translation((i * 1.75, 0, -k * 4.2)) @ Matrix.Rotation(math.radians(giro), 4, 'Z')
            cena.collection.objects.link(copia)
        o.hide_render = True
    camera = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cena.collection.objects.link(camera)
    cena.camera = camera
    camera.data.type, camera.data.ortho_scale = 'ORTHO', 14.4
    camera.location = (6.1, -20, 1.6)
    camera.rotation_euler = (math.radians(86), 0, 0)
    for giro, energia in (((50, 0, 35), 3.5), ((70, 0, -60), 1.2)):
        sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN'))
        sol.data.energy = energia
        sol.rotation_euler = [math.radians(g) for g in giro]
        cena.collection.objects.link(sol)
    cena.world = bpy.data.worlds.new('w')
    cena.world.color = (0.03, 0.03, 0.03)
    cena.render.resolution_x, cena.render.resolution_y = 1920, 1160
    cena.render.filepath = caminho
    bpy.ops.render.render(write_still=True)


bpy.ops.wm.read_factory_settings(use_empty=True)
objetos = [p.objeto() for p in pecas()]
for o in objetos:
    o.data.calc_loop_triangles()
    topo = max(v.co.z for v in o.data.vertices)
    print('PECA', o.name, 'triangulos', len(o.data.loop_triangles), 'vertices', len(o.data.vertices), 'altura', round(topo, 2))
bpy.ops.export_scene.gltf(filepath=SAIDA, export_format='GLB', export_yup=True, export_materials='NONE', export_animations=False, export_tangents=False)
print('SALVO', SAIDA, os.path.getsize(SAIDA))
argumentos = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if argumentos[:1] == ['folha']: folha(objetos, argumentos[1])
