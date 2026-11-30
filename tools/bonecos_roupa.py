# B7, etapa 4: a roupa dos bonecos, facetada como o rosto e as mãos.
# Passo 1: o terno do clone (paletó fechado de lapela fina, calça, sapatos,
# camisa com gola e gravata, óculos escuros).
#
# Cada peça nasce da pele do próprio corpo: as faces da região são copiadas
# (com os pesos do esqueleto, para a roupa se mexer junto), alisadas até
# sumirem os músculos e empurradas para fora até ficarem a uma folga fixa da
# pele. Depois os recortes (o V do peito, a abertura da barra) e as peças à
# parte (lapelas, botões, gravata, óculos), e por fim a redução em planos.
# O corpo que fica escondido sob a roupa sai: poupa polígonos e não fura o pano.
#
#   D:/blender/blender.exe -b material/blender/b7-bonecos-etapa3.blend -P tools/bonecos_roupa.py -- <pasta>

import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(RAIZ, 'material', 'bonecos', 'etapa4')
os.makedirs(SAIDA, exist_ok=True)

NOME = 'clone'

# Folga entre a pele e o pano (m) e quantas passadas de alisamento apagam o
# corpo por baixo.
FOLGA = {'paleto': 0.014, 'calca': 0.012, 'sapatos': 0.01, 'camisa': 0.006, 'gola': 0.012}
ALISAR = {'paleto': 30, 'calca': 18, 'sapatos': 10, 'camisa': 10, 'gola': 6}
# Triângulos depois da redução em planos (o clone é "máquina": planos grandes).
TRIANGULOS = {'paleto': 1100, 'calca': 600, 'sapatos': 260, 'camisa': 260}
ANGULO = 7  # graus: faces vizinhas mais retas que isso viram um plano só

# O terno (medidas da pesquisa da etapa 4): lapela fina de 6 cm, dois botões.
LAPELA = 0.06
GRAVATA = (0.035, 0.065)  # largura no nó e na ponta
ESPACO_BOTOES = 0.10

CORES = {
    'terno': (0.035, 0.035, 0.04),
    'camisa': (0.55, 0.55, 0.55),
    'gravata': (0.015, 0.015, 0.018),
    'lente': (0.005, 0.005, 0.006),
    'armacao': (0.02, 0.02, 0.02),
}


# ---------------------------------------------------------------- medidas

def ponto(esqueleto, corpo, osso, ponta=False):
    b = esqueleto.data.bones[osso]
    p = b.tail_local if ponta else b.head_local
    return corpo.matrix_world.inverted() @ (esqueleto.matrix_world @ p)


def medidas(corpo, esqueleto):
    m = corpo.data
    virilha = min(v.co.z for v in m.vertices if abs(v.co.x) < 0.012 and 0.7 < v.co.z < 1.1)
    pescoco = ponto(esqueleto, corpo, 'neck_01')
    cintura = ponto(esqueleto, corpo, 'spine_01').z
    medida = {
        'virilha': virilha,
        'barra_paleto': virilha + 0.03,
        'cintura_calca': cintura - 0.035,
        'botao': cintura + 0.015,
        'gola': pescoco.z - 0.035,
        'bainha': ponto(esqueleto, corpo, 'foot_l').z + 0.03,
        'tornozelo': ponto(esqueleto, corpo, 'foot_l').z,
        'joelho': ponto(esqueleto, corpo, 'calf_l').z,
    }
    medida['botao2'] = medida['botao'] - ESPACO_BOTOES
    for lado in 'lr':
        medida['cotovelo_' + lado] = ponto(esqueleto, corpo, 'lowerarm_' + lado)
        medida['pulso_' + lado] = ponto(esqueleto, corpo, 'hand_' + lado)
    print('MEDIDAS', {k: (round(v, 3) if isinstance(v, float) else tuple(round(x, 3) for x in v)) for k, v in medida.items()})
    return medida


def ossos_dominantes(corpo, esqueleto):
    nomes = {g.index: g.name for g in corpo.vertex_groups if g.name in esqueleto.data.bones}
    dominante = []
    for v in corpo.data.vertices:
        pesos = [(g.weight, nomes[g.group]) for g in v.groups if g.group in nomes]
        dominante.append(max(pesos)[1] if pesos else '')
    return dominante


def regioes(corpo, dominante, medida):
    """Para cada peça, o conjunto dos vértices do corpo que ela cobre."""
    paleto, calca, sapatos = set(), set(), set()
    for v in corpo.data.vertices:
        d, co = dominante[v.index], v.co
        base = d.rsplit('_', 1)[0] if d.endswith(('_l', '_r')) else d
        lado = d[-1] if d.endswith(('_l', '_r')) else ''
        # Manga: até 2 cm antes do pulso, medido ao longo do antebraço.
        if base == 'lowerarm':
            cotovelo, pulso = medida['cotovelo_' + lado], medida['pulso_' + lado]
            t = (co - cotovelo).dot(pulso - cotovelo) / (pulso - cotovelo).length_squared
            if t < 0.86:
                paleto.add(v.index)
        elif base in ('spine_01', 'spine_02', 'spine_03', 'clavicle', 'upperarm'):
            paleto.add(v.index)
        elif base in ('pelvis', 'thigh') and co.z > medida['barra_paleto']:
            paleto.add(v.index)
        if base in ('pelvis', 'spine_01', 'thigh', 'calf') and medida['bainha'] < co.z < medida['cintura_calca']:
            calca.add(v.index)
        if base in ('foot', 'ball') or (base == 'calf' and co.z < medida['bainha'] + 0.03):
            sapatos.add(v.index)
    return {'paleto': paleto, 'calca': calca, 'sapatos': sapatos}


# ---------------------------------------------------------------- cascas

def copiar_corpo(corpo, nome):
    novo = corpo.copy()
    novo.data = corpo.data.copy()
    novo.name = nome
    novo.data.name = nome
    for colecao in corpo.users_collection:
        colecao.objects.link(novo)
    for mod in list(novo.modifiers):
        if mod.type != 'ARMATURE':
            novo.modifiers.remove(mod)
    for chave in list(novo.keys()):
        del novo[chave]
    return novo


def arvore(bm):
    bm.normal_update()
    return BVHTree.FromBMesh(bm)


def casca(corpo, nome, vertices, folga, passos, filtro=None, forma=None, dominante=None):
    """Copia as faces do corpo cobertas pela peça (todas as pontas dentro de
    `vertices`), alisa e empurra para fora até ficar a `folga` da pele. Com
    `forma(osso)` -> Fatias, cada vértice também passa por fora do contorno
    das fatias da sua parte do corpo (o caimento)."""
    pele = bmesh.new()
    pele.from_mesh(corpo.data)
    bvh = arvore(pele)
    kd = KDTree(len(corpo.data.vertices))
    for v in corpo.data.vertices:
        kd.insert(v.co, v.index)
    kd.balance()

    objeto = copiar_corpo(corpo, f'{NOME}-{nome}')
    bm = bmesh.new()
    bm.from_mesh(objeto.data)
    bm.faces.ensure_lookup_table()
    fora = [f for f in bm.faces if not all(v.index in vertices for v in f.verts) or (filtro and not filtro(f))]
    bmesh.ops.delete(bm, geom=fora, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')

    def empurrar():
        for v in bm.verts:
            perto, normal, _, distancia = bvh.find_nearest(v.co)
            if perto is None:
                continue
            dentro = (v.co - perto).dot(normal) < 0
            if dentro or distancia < folga:
                v.co = perto + normal * folga
            if forma:
                fatias = forma(dominante[kd.find(v.co)[1]], v.co)
                if fatias:
                    v.co = fatias.empurrar(v.co, folga)

    empurrar()
    for _ in range(5):
        for _ in range(max(1, passos // 5)):
            bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        empurrar()
    bm.to_mesh(objeto.data)
    bm.free()
    pele.free()
    objeto.data.update()
    return objeto



# ---------------------------------------------------------------- caimento

def casco_2d(pontos):
    """Contorno convexo de pontos (x, y), no sentido anti-horário."""
    pontos = sorted(set(pontos))
    if len(pontos) < 3:
        return pontos

    def giro(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    baixo, cima = [], []
    for p in pontos:
        while len(baixo) >= 2 and giro(baixo[-2], baixo[-1], p) <= 0:
            baixo.pop()
        baixo.append(p)
    for p in reversed(pontos):
        while len(cima) >= 2 and giro(cima[-2], cima[-1], p) <= 0:
            cima.pop()
        cima.append(p)
    return baixo[:-1] + cima[:-1]


def ate_o_casco(casco, centro, direcao):
    """Distância do centro até o contorno, na direção dada."""
    melhor = None
    cx, cy = centro
    dx, dy = direcao
    for i in range(len(casco)):
        ax, ay = casco[i]
        bx, by = casco[(i + 1) % len(casco)]
        ex, ey = bx - ax, by - ay
        det = dx * (-ey) - dy * (-ex)
        if abs(det) < 1e-12:
            continue
        t = ((ax - cx) * (-ey) - (ay - cy) * (-ex)) / det
        u = (dx * (ay - cy) - dy * (ax - cx)) / det
        if t > 0 and -1e-6 <= u <= 1 + 1e-6:
            melhor = t if melhor is None else min(melhor, t)
    return melhor


class Fatias:
    """O contorno do corpo em fatias horizontais: a roupa passa por fora dele,
    como um pano esticado, sem entrar nos vãos dos músculos. `cair` junta a
    cada fatia o contorno de uma fatia mais alta (o peito, o joelho),
    encolhido: o pano cai reto dali para baixo."""

    def __init__(self, pontos, passo=0.01, cair=None, so_frente=False):
        self.passo = passo
        por_fatia = {}
        for p in pontos:
            por_fatia.setdefault(round(p.z / passo), []).append((p.x, p.y))
        self.fatias = {}
        for k in por_fatia:
            juntos = []
            for j in (k - 1, k, k + 1):
                juntos += por_fatia.get(j, [])
            self.fatias[k] = juntos
        if cair:
            z_alto, z_baixo, escala = cair
            alto = self.fatias.get(round(z_alto / passo))
            if alto:
                ca = (sum(p[0] for p in alto) / len(alto), sum(p[1] for p in alto) / len(alto))
                for k, pts in self.fatias.items():
                    z = k * passo
                    if z_baixo <= z < z_alto:
                        c = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
                        sx, sy = escala(z)
                        # Só a metade da frente cai (o pano pende do peito);
                        # atrás o paletó segue as costas.
                        pts += [(c[0] + (x - ca[0]) * sx, c[1] + (y - ca[1]) * sy) for x, y in alto
                                if not so_frente or y < ca[1]]
        self.cascos = {}
        for k, pts in self.fatias.items():
            casco = casco_2d(pts)
            if len(casco) >= 3:
                cx = sum(p[0] for p in casco) / len(casco)
                cy = sum(p[1] for p in casco) / len(casco)
                self.cascos[k] = (casco, (cx, cy))

    def empurrar(self, co, folga):
        k = round(co.z / self.passo)
        if k not in self.cascos:
            return co
        casco, (cx, cy) = self.cascos[k]
        dx, dy = co.x - cx, co.y - cy
        r = math.hypot(dx, dy)
        if r < 1e-6:
            return co
        borda = ate_o_casco(casco, (cx, cy), (dx / r, dy / r))
        if borda is None or r >= borda + folga:
            return co
        alvo = borda + folga
        return Vector((cx + dx / r * alvo, cy + dy / r * alvo, co.z))


# ---------------------------------------------------------------- recortes

def recortar(objeto, linhas, dentro, frente=-0.15):
    """Corta a frente da peça pelas linhas (x1, z1, x2, z2) e apaga as faces
    cujo centro cai na região `dentro(x, z)`."""
    bm = bmesh.new()
    bm.from_mesh(objeto.data)
    for x1, z1, x2, z2 in linhas:
        direcao = Vector((x2 - x1, 0, z2 - z1))
        normal = direcao.cross(Vector((0, 1, 0))).normalized()
        zmin, zmax = min(z1, z2) - 0.01, max(z1, z2) + 0.01
        bm.normal_update()
        faces = [f for f in bm.faces if f.normal.y < frente and zmin < f.calc_center_median().z < zmax]
        geometria = list({e for f in faces for e in f.edges}) + faces + list({v for f in faces for v in f.verts})
        bmesh.ops.bisect_plane(bm, geom=geometria, plane_co=Vector((x1, 0, z1)), plane_no=normal)
    bm.normal_update()
    apagar = []
    for f in bm.faces:
        c = f.calc_center_median()
        if f.normal.y < frente and dentro(c.x, c.z):
            apagar.append(f)
    bmesh.ops.delete(bm, geom=apagar, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(objeto.data)
    bm.free()
    objeto.data.update()


# ---------------------------------------------------------------- peças à parte

def raio_frente(bvh, x, z, y0=-1.0):
    """O primeiro ponto da superfície visto de frente em (x, z)."""
    acerto, normal, _, _ = bvh.ray_cast(Vector((x, y0, z)), Vector((0, 1, 0)))
    return acerto, normal


def bvh_do_objeto(objeto):
    bm = bmesh.new()
    bm.from_mesh(objeto.data)
    bvh = arvore(bm)
    bm.free()
    return bvh


def juntar_geometria(objeto, pontos, faces, espessura=0.0, pesos_de=None):
    """Acrescenta ao objeto uma peça (pontos e faces), com espessura opcional;
    cada vértice novo copia os pesos do vértice mais próximo de `pesos_de`
    (ou do próprio objeto)."""
    fonte = pesos_de or objeto
    kd = KDTree(len(fonte.data.vertices))
    for v in fonte.data.vertices:
        kd.insert(v.co, v.index)
    kd.balance()
    pesos_fonte = [{g.group: g.weight for g in v.groups} for v in fonte.data.vertices]
    nomes_fonte = {g.index: g.name for g in fonte.vertex_groups}

    bm = bmesh.new()
    bm.from_mesh(objeto.data)
    camada = bm.verts.layers.deform.verify()
    grupos = {g.name: g.index for g in objeto.vertex_groups}
    novos = [bm.verts.new(p) for p in pontos]
    novas = [bm.faces.new([novos[i] for i in face]) for face in faces]
    # Todas as faces da peça com a frente para o mesmo lado: se uma vira ao
    # contrário, a espessura estoura num espinho.
    bmesh.ops.recalc_face_normals(bm, faces=novas)
    if espessura:
        bm.normal_update()
        resultado = bmesh.ops.solidify(bm, geom=novas, thickness=espessura)
        extras = {v for f in resultado['geom'] if isinstance(f, bmesh.types.BMFace) for v in f.verts}
        novos = list(set(novos) | extras)
    for v in novos:
        _, indice, _ = kd.find(v.co)
        for grupo, peso in pesos_fonte[indice].items():
            nome = nomes_fonte[grupo]
            if nome not in grupos:
                grupos[nome] = objeto.vertex_groups.new(name=nome).index
            v[camada][grupos[nome]] = peso
    bm.to_mesh(objeto.data)
    bm.free()
    objeto.data.update()


def faixa(bordas_a, bordas_b):
    """Pontos e quads de uma faixa entre duas polilinhas de mesmo tamanho."""
    pontos = list(bordas_a) + list(bordas_b)
    n = len(bordas_a)
    faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
    return pontos, faces


def lapelas(paleto, medida):
    """Duas lapelas finas sobre a frente do paletó, do botão até a gola, com o
    entalhe perto do topo."""
    bvh = bvh_do_objeto(paleto)
    zb, zt = medida['botao'], medida['gola']
    largura_v = medida['largura_v']
    amostras = 14
    for lado in (1, -1):
        dentro, fora = [], []
        for k in range(amostras + 1):
            u = k / amostras
            z = zb + (zt - zb) * u
            # Largura da lapela: cresce do botão até 6 cm; o entalhe estreita
            # perto do topo e a gola volta a alargar.
            if u < 0.82:
                largura = LAPELA * (u / 0.82) ** 0.8
            elif u < 0.88:
                largura = LAPELA * 0.45
            else:
                largura = LAPELA * 0.75
            xi = lado * (largura_v * u + 0.004)
            xo = lado * (largura_v * u + 0.004 + max(largura, 0.004))
            for x, lista in ((xi, dentro), (xo, fora)):
                acerto, normal = raio_frente(bvh, x, z)
                if acerto is None:
                    acerto, normal = raio_frente(bvh, x * 1.2, z)
                lista.append(acerto + Vector((0, -0.006, 0)) if acerto else Vector((x, -0.12, z)))
        pontos, faces = faixa(dentro, fora)
        if lado < 0:
            faces = [tuple(reversed(f)) for f in faces]
        juntar_geometria(paleto, pontos, faces, espessura=0.004)


def botoes(paleto, medida):
    bvh = bvh_do_objeto(paleto)
    for z in (medida['botao'] - 0.012, medida['botao2']):
        acerto, _ = raio_frente(bvh, 0.012, z)
        if acerto is None:
            continue
        centro = acerto + Vector((0, -0.004, 0))
        raio = 0.009
        pontos = [centro + Vector((math.cos(a) * raio, 0, math.sin(a) * raio)) for a in [i * math.tau / 8 for i in range(8)]]
        juntar_geometria(paleto, pontos, [tuple(range(7, -1, -1))], espessura=0.004)


def gravata(camisa, medida):
    bvh = bvh_do_objeto(camisa)
    topo = medida['gola'] - 0.005
    fim = medida['botao2'] - 0.01
    amostras = 10
    esquerda, meio, direita = [], [], []
    for k in range(amostras + 1):
        u = k / amostras
        z = topo + (fim - topo) * u
        if u < 0.08:  # o nó
            largura = GRAVATA[0]
        else:
            largura = GRAVATA[0] * 0.7 + (GRAVATA[1] - GRAVATA[0] * 0.7) * (u - 0.08) / 0.92
        for x, lista, alto in ((-largura / 2, esquerda, 0.0), (0.0, meio, 0.004), (largura / 2, direita, 0.0)):
            acerto, _ = raio_frente(bvh, x, z)
            y = (acerto.y if acerto else -0.12) - 0.004 - alto
            lista.append(Vector((x, y, z)))
    # A ponta da gravata.
    ponta = Vector((0.0, meio[-1].y, fim - 0.035))
    pontos = esquerda + meio + direita + [ponta]
    n = amostras + 1
    faces = []
    for i in range(n - 1):
        faces.append((i, i + 1, n + i + 1, n + i))
        faces.append((n + i, n + i + 1, 2 * n + i + 1, 2 * n + i))
    faces.append((n - 1, 2 * n - 1, 3 * n))
    faces.append((2 * n - 1, 3 * n - 1, 3 * n))
    faces = [tuple(reversed(f)) for f in faces]
    juntar_geometria(camisa, pontos, faces, espessura=0.003)


def novo_objeto(nome, corpo, esqueleto):
    """Objeto vazio no lugar do corpo, preso ao mesmo esqueleto."""
    objeto = bpy.data.objects.new(f'{NOME}-{nome}', bpy.data.meshes.new(f'{NOME}-{nome}'))
    for colecao in corpo.users_collection:
        colecao.objects.link(objeto)
    objeto.parent = corpo.parent
    objeto.matrix_parent_inverse = corpo.matrix_parent_inverse.copy()
    objeto.matrix_world = corpo.matrix_world.copy()
    mod = objeto.modifiers.new('esqueleto', 'ARMATURE')
    mod.object = esqueleto
    return objeto


def sapatos(corpo, esqueleto, vertices):
    """Cada sapato é o contorno convexo do pé (sem dedos), afastado 1 cm, com
    a sola reta."""
    objeto = novo_objeto('sapatos', corpo, esqueleto)
    for lado in (1, -1):
        pontos = [corpo.data.vertices[i].co.copy() for i in vertices if corpo.data.vertices[i].co.x * lado > 0]
        bm = bmesh.new()
        vs = [bm.verts.new(p) for p in pontos]
        resultado = bmesh.ops.convex_hull(bm, input=vs)
        interior = [v for v in resultado['geom_interior'] if isinstance(v, bmesh.types.BMVert)]
        bmesh.ops.delete(bm, geom=interior, context='VERTS')
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        bm.normal_update()
        chao = min(v.co.z for v in bm.verts)
        for v in bm.verts:
            v.co += v.normal * FOLGA['sapatos']
        for v in bm.verts:
            if v.co.z < chao + 0.012:
                v.co.z = chao - 0.012
        bm.verts.index_update()
        pts = [v.co.copy() for v in bm.verts]
        faces = [tuple(v.index for v in f.verts) for f in bm.faces]
        bm.free()
        juntar_geometria(objeto, pts, faces, pesos_de=corpo)
    return objeto


def gola_da_camisa(camisa, corpo, dominante, medida):
    """A gola: um anel em volta do pescoço, mais baixo na frente e aberto ali
    (onde entra o nó da gravata), com as duas pontas descendo sobre o peito."""
    alto = medida['gola'] + 0.04
    pescoco = [v.co for v in corpo.data.vertices if dominante[v.index] == 'neck_01' and abs(v.co.z - alto) < 0.012]
    cx = sum(p.x for p in pescoco) / len(pescoco)
    cy = sum(p.y for p in pescoco) / len(pescoco)
    rx = max(abs(p.x - cx) for p in pescoco) + FOLGA['gola']
    ry = max(abs(p.y - cy) for p in pescoco) + FOLGA['gola']
    baixo, cima = [], []
    passos = 14
    for i in range(passos + 1):
        # De um lado da abertura da frente, por trás, até o outro lado.
        a = math.radians(22) + (math.tau - math.radians(44)) * i / passos
        frente = (1 + math.cos(a)) / 2
        x, y = cx + math.sin(a) * rx, cy - math.cos(a) * ry
        baixo.append(Vector((cx + (x - cx) * 1.06, cy + (y - cy) * 1.06, medida['gola'] - 0.006 - 0.012 * frente)))
        cima.append(Vector((x, y, medida['gola'] + 0.045 - 0.022 * frente)))
    pontos, faces = faixa(baixo, cima)
    # As pontas da gola, descendo sobre o peito dos dois lados do nó.
    for base_b, base_c, lado in ((0, passos + 1, 1), (passos, 2 * passos + 1, -1)):
        b = pontos[base_b]
        pontos.append(Vector((b.x + lado * 0.03, b.y - 0.004, b.z - 0.04)))
        faces.append((base_b, base_c, len(pontos) - 1))
    juntar_geometria(camisa, pontos, faces, espessura=0.003, pesos_de=corpo)


def oculos(corpo, esqueleto, medida):
    """Óculos escuros: duas lentes chatas (planos, como o rosto), ponte e
    hastes até as orelhas. Pesam todos na cabeça."""
    olhos = [Vector(o) for o in corpo['olhos']]
    bvh = bvh_do_objeto(corpo)
    # A frente do rosto na altura dos olhos: o ponto mais à frente da testa e
    # das maçãs em volta de cada olho.
    frente = min(
        (raio_frente(bvh, o.x + dx, o.z + dz)[0] or Vector((0, 0, 0))).y
        for o in olhos for dx in (-0.02, 0, 0.02) for dz in (-0.015, 0, 0.015)
    )
    objeto = novo_objeto('oculos', corpo, esqueleto)
    cabeca = objeto.vertex_groups.new(name='head')

    bm = bmesh.new()
    largura, altura = 0.058, 0.042
    lentes = []
    for o in olhos:
        lado = 1 if o.x > 0 else -1
        centro = Vector((o.x + lado * 0.006, frente - 0.008, o.z - 0.004))
        # Lente de seis lados: topo reto e largo, o canto de baixo de fora
        # cortado; o lado de fora recua um pouco (acompanha o rosto).
        forma = [(-0.5, 0.5), (0.5, 0.5), (0.55, 0.0), (0.3, -0.5), (-0.36, -0.5), (-0.5, -0.14)]
        contorno = []
        for u, w in forma:
            contorno.append(centro + Vector((u * largura * lado, max(0.0, u) * largura * 0.22, w * altura)))
        verts = [bm.verts.new(p) for p in contorno]
        face = bm.faces.new(verts if lado > 0 else list(reversed(verts)))
        lentes.append((face, contorno, lado, centro))
    # Ponte entre as lentes e as hastes até as orelhas.
    def barra(a, b, grossura=0.004, altura_barra=0.006):
        eixo = (b - a).normalized()
        lado = eixo.cross(Vector((0, 0, 1))).normalized() * grossura / 2
        cima = Vector((0, 0, altura_barra / 2))
        cantos = [a - lado - cima, a + lado - cima, a + lado + cima, a - lado + cima,
                  b - lado - cima, b + lado - cima, b + lado + cima, b - lado + cima]
        vs = [bm.verts.new(p) for p in cantos]
        for f in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
            bm.faces.new([vs[i] for i in f])

    (_, c1, _, _), (_, c2, _, _) = lentes
    barra(c1[0] + Vector((0, 0, -0.004)), c2[0] + Vector((0, 0, -0.004)), 0.004, 0.005)
    for _, contorno, lado, centro in lentes:
        canto = contorno[1]
        orelha = Vector((canto.x + lado * 0.008, centro.y + 0.11, canto.z - 0.006))
        barra(canto + Vector((0, 0, -0.005)), orelha)
    # A armação: as lentes ganham espessura.
    bmesh.ops.solidify(bm, geom=[f for f, _, _, _ in lentes], thickness=0.003)
    camada = bm.verts.layers.deform.verify()
    for v in bm.verts:
        v[camada][cabeca.index] = 1.0
    bm.to_mesh(objeto.data)
    bm.free()
    for p in objeto.data.polygons:
        p.use_smooth = False
    return objeto


# ---------------------------------------------------------------- planos

def facetar(objeto, triangulos_alvo):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    objeto.select_set(True)
    bpy.context.view_layer.objects.active = objeto
    triangulos = sum(len(p.vertices) - 2 for p in objeto.data.polygons)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_mode(type='FACE')
    bpy.ops.mesh.select_all(action='SELECT')
    if triangulos > triangulos_alvo:
        bpy.ops.mesh.decimate(ratio=triangulos_alvo / triangulos, use_symmetry=True, symmetry_axis='X')
    bpy.ops.mesh.dissolve_limited(angle_limit=math.radians(ANGULO), delimit={'NORMAL'})
    bpy.ops.mesh.dissolve_degenerate(threshold=0.001)
    bpy.ops.mesh.faces_shade_flat()
    bpy.ops.object.mode_set(mode='OBJECT')
    print('FACETAR', objeto.name, triangulos, '->', len(objeto.data.polygons))


def esconder_pele(corpo, cobertos):
    """Apaga do corpo as faces que ficam todas sob a roupa."""
    bm = bmesh.new()
    bm.from_mesh(corpo.data)
    apagar = [f for f in bm.faces if all(v.index in cobertos for v in f.verts)]
    bmesh.ops.delete(bm, geom=apagar, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(corpo.data)
    bm.free()
    corpo.data.update()


# ---------------------------------------------------------------- materiais e render

def material(nome, cor, aspereza=0.6):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*cor, 1)
    bsdf.inputs['Roughness'].default_value = aspereza
    return m


def vestir(objeto, *materiais):
    objeto.data.materials.clear()
    for m in materiais:
        objeto.data.materials.append(m)


def luz(nome, local, energia, tamanho, alvo):
    dados = bpy.data.lights.new(nome, 'AREA')
    dados.energy = energia
    dados.size = tamanho
    objeto = bpy.data.objects.new(nome, dados)
    bpy.context.scene.collection.objects.link(objeto)
    objeto.location = local
    objeto.rotation_euler = (Vector(alvo) - Vector(local)).to_track_quat('-Z', 'Y').to_euler()


def luzes(alvo, escala):
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o, do_unlink=True)
    a = Vector(alvo)
    luz('principal', a + Vector((-0.6, -0.8, 0.7)) * escala, 60 * escala ** 2, 0.4 * escala, a)
    luz('recorte', a + Vector((0.7, 0.6, 0.3)) * escala, 40 * escala ** 2, 0.3 * escala, a)
    luz('preenche', a + Vector((0.8, -0.6, -0.1)) * escala, 8 * escala ** 2, 0.8 * escala, a)


def camera(alvo, direcao, distancia, lente=85):
    cam = bpy.data.objects.get('cam-roupa')
    if cam is None:
        cam = bpy.data.objects.new('cam-roupa', bpy.data.cameras.new('cam-roupa'))
        bpy.context.scene.collection.objects.link(cam)
    cam.data.lens = lente
    cam.location = Vector(alvo) + Vector(direcao).normalized() * distancia
    cam.rotation_euler = (Vector(alvo) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam


def renderizar(caminho, largura, altura):
    cena = bpy.context.scene
    cena.render.resolution_x = largura
    cena.render.resolution_y = altura
    cena.render.filepath = caminho
    bpy.ops.render.render(write_still=True)


# ---------------------------------------------------------------- principal

def principal():
    corpo = bpy.data.objects[NOME]
    esqueleto = bpy.data.objects[NOME + '-esqueleto']
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith('escolhido'):
            o.hide_render = True

    medida = medidas(corpo, esqueleto)
    dominante = ossos_dominantes(corpo, esqueleto)
    regiao = regioes(corpo, dominante, medida)

    # O V do peito: do botão até a gola, com 9 cm de cada lado no alto.
    medida['largura_v'] = 0.09
    zb, zt, lv = medida['botao'], medida['gola'] + 0.03, medida['largura_v']

    def no_v(x, z):
        return zb < z < zt and abs(x) < lv * (z - zb) / (medida['gola'] - zb)

    # A abertura da barra: abaixo do segundo botão, abre até 7 cm na barra.
    zb2, zh = medida['botao2'], medida['barra_paleto']

    def na_barra(x, z):
        return z < zb2 and abs(x) < 0.07 * (zb2 - z) / (zb2 - zh)

    # Caimento. Tronco: o pano passa por fora do contorno de cada fatia e, do
    # peito para baixo, cai quase reto (o contorno do peito, um pouco
    # encolhido, entra em cada fatia até a barra). Pernas: do joelho para
    # baixo a calça cai reta.
    vs = corpo.data.vertices

    def base(d):
        return d.rsplit('_', 1)[0] if d.endswith(('_l', '_r')) else d

    tronco_ossos = ('spine_01', 'spine_02', 'spine_03', 'pelvis', 'thigh')
    # O peito é a fatia mais à frente do tronco (o ponto mais alto do pano na
    # frente): dali para baixo o pano cai. O contorno do peito entra estreito
    # (70% da largura), para valer na frente e nas costas, e não nos lados,
    # onde o paletó encontra as mangas.
    frente_tronco = [v.co for v in vs if base(dominante[v.index]) in ('spine_02', 'spine_03')
                     and medida['gola'] - 0.3 < v.co.z < medida['gola'] - 0.06 and abs(v.co.x) < 0.12]
    peito_z = round(min(frente_tronco, key=lambda c: c.y).z, 2)
    print('PEITO', peito_z)
    tronco = Fatias([v.co for v in vs if base(dominante[v.index]) in tronco_ossos and v.co.z > medida['virilha'] - 0.05],
                    cair=(peito_z, zh - 0.03, lambda z: (0.7, 0.95 - 0.15 * (peito_z - z) / (peito_z - zh))),
                    so_frente=True)

    def forma_paleto(d, co):
        return tronco if base(d) in tronco_ossos and co.z < medida['gola'] - 0.04 else None

    joelho = medida['joelho']
    pernas = {lado: Fatias([v.co for v in vs if dominante[v.index] in ('thigh_' + lado, 'calf_' + lado) and v.co.z < medida['virilha'] + 0.02],
                           cair=(joelho, 0.0, lambda z: (0.97, 0.97)))
              for lado in 'lr'}
    quadril = Fatias([v.co for v in vs if base(dominante[v.index]) in ('pelvis', 'spine_01', 'thigh') and v.co.z > medida['virilha'] - 0.01])

    def forma_calca(d, co):
        if co.z > medida['virilha'] + 0.01:
            return quadril
        if d.endswith(('_l', '_r')) and base(d) in ('thigh', 'calf'):
            return pernas[d[-1]]
        return None

    paleto = casca(corpo, 'paleto', regiao['paleto'], FOLGA['paleto'], ALISAR['paleto'], forma=forma_paleto, dominante=dominante)
    calca = casca(corpo, 'calca', regiao['calca'], FOLGA['calca'], ALISAR['calca'], forma=forma_calca, dominante=dominante)
    sapatos_obj = sapatos(corpo, esqueleto, regiao['sapatos'])
    # Camisa: o peito dentro do V (com margem); a gola é feita à parte.
    peito = {v.index for v in vs
             if v.co.y < 0.02 and zb - 0.04 < v.co.z < medida['gola'] + 0.01
             and abs(v.co.x) < lv * max(0.0, (v.co.z - zb)) / (medida['gola'] - zb) + 0.04}
    camisa = casca(corpo, 'camisa', peito, FOLGA['camisa'], ALISAR['camisa'])

    # Recortes do paletó.
    recortar(paleto,
             [(lv, medida['gola'], 0, zb), (-lv, medida['gola'], 0, zb), (0, zb2, 0.07, zh), (0, zb2, -0.07, zh)],
             lambda x, z: no_v(x, z) or na_barra(x, z))

    # Em planos (antes das peças à parte, que já nascem retas).
    facetar(paleto, TRIANGULOS['paleto'])
    facetar(calca, TRIANGULOS['calca'])
    facetar(sapatos_obj, TRIANGULOS['sapatos'])
    facetar(camisa, TRIANGULOS['camisa'])

    lapelas(paleto, medida)
    botoes(paleto, medida)
    gola_da_camisa(camisa, corpo, dominante, medida)
    n_camisa = len(camisa.data.polygons)
    gravata(camisa, medida)
    oculos_obj = oculos(corpo, esqueleto, medida)

    # O corpo escondido sob o terno sai (fica a cabeça, o pescoço e as mãos).
    esconder_pele(corpo, regiao['paleto'] | regiao['calca'] | regiao['sapatos'])

    # Materiais de prévia (os de verdade são o passo 3).
    terno = material('terno', CORES['terno'], 0.55)
    vestir(paleto, terno)
    vestir(calca, terno)
    vestir(sapatos_obj, material('sapato', (0.02, 0.02, 0.02), 0.35))
    vestir(camisa, material('camisa', CORES['camisa'], 0.7), material('gravata', CORES['gravata'], 0.45))
    for i, p in enumerate(camisa.data.polygons):
        p.material_index = 1 if i >= n_camisa else 0
    vestir(oculos_obj, material('lente', CORES['lente'], 0.08))
    for objeto in (paleto, calca, sapatos_obj, camisa):
        for p in objeto.data.polygons:
            p.use_smooth = False

    # Contagem.
    pecas = [corpo, paleto, calca, sapatos_obj, camisa, oculos_obj]
    total = 0
    linhas = []
    for objeto in pecas:
        tri = sum(len(p.vertices) - 2 for p in objeto.data.polygons)
        total += tri
        linhas.append(f'{objeto.name}: {tri} triangulos')
    linhas.append(f'total: {total} triangulos')
    print('\n'.join(linhas))

    # Prévias.
    bpy.context.view_layer.update()
    centro = esqueleto.matrix_world @ Vector((0, 0, 0.95))
    luzes(centro, 2.4)
    for vista, d in (('frente', (0, -1, 0.08)), ('tres-quartos', (-0.75, -0.75, 0.12)),
                     ('lado', (-1, 0, 0.08)), ('costas', (0.3, 1, 0.12))):
        camera(centro, d, 6.0, lente=50)
        renderizar(os.path.join(SAIDA, f'clone-{vista}.png'), 700, 1000)
    peito_alvo = esqueleto.matrix_world @ Vector((0, -0.05, 1.42))
    luzes(peito_alvo, 1.0)
    camera(peito_alvo, (-0.55, -1, 0.15), 1.0)
    renderizar(os.path.join(SAIDA, 'clone-peito.png'), 900, 900)
    rosto = esqueleto.matrix_world @ Vector((0, -0.05, 1.72))
    luzes(rosto, 0.8)
    camera(rosto, (-0.6, -1, 0.1), 0.75)
    renderizar(os.path.join(SAIDA, 'clone-oculos.png'), 900, 900)

    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, 'material', 'blender', 'b7-bonecos-etapa4.blend'))
    with open(os.path.join(SAIDA, 'resumo.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(linhas) + '\n')


# Só quando rodado direto: tools/bonecos_roupa_escolhido.py importa as ferramentas.
if __name__ == '__main__':
    principal()
