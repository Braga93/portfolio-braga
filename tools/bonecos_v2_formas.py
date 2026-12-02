# B7 v2: ferramentas de forma para modelar os bonecos do zero, com topologia
# organizada (anéis de quads), sem partir de malhas prontas.
#
# - anel(): um anel superelíptico (largura, profundidade na frente e atrás,
#   expoente: 2 = elipse, maior = mais quadrado), com abertura opcional na
#   frente (a fenda do sobretudo, o V do paletó);
# - loft(): costura anéis com o mesmo número de pontos em faixas de quads;
# - tubo(): anéis ao longo de um caminho (braço, perna, gravata);
# - malha(): cria o objeto no Blender a partir de vértices e faces.
#
# Convenção (igual à da v1): o boneco olha para -Y, +X é a ESQUERDA dele, Z
# para cima, pés em z = 0.

import math

import bmesh
import bpy
from mathutils import Vector


def anel(z, a, bf, bb=None, n=2.0, cx=0.0, cy=0.0, pontos=16, abre=None):
    """Pontos de um anel em volta de (cx, cy, z).

    a: meia largura (X); bf: meia profundidade na frente (-Y); bb: atrás (+Y).
    abre: meio ângulo (radianos) da abertura na frente. None = anel fechado;
    um número (mesmo 0) = anel aberto, com pontos + 1 pontos (as duas pontas
    coincidem quando abre = 0 e são soldadas depois).
    O primeiro ponto fica na frente (lado direito da abertura) e a volta segue
    para a direita do boneco (-X), costas, esquerda, e volta à frente.
    """
    bb = bf if bb is None else bb
    pts = []
    fechado = abre is None
    total = pontos if fechado else pontos + 1
    for i in range(total):
        if fechado:
            t = -math.pi / 2 - 2 * math.pi * i / pontos
        else:
            t = -math.pi / 2 - abre - (2 * math.pi - 2 * abre) * i / pontos
        c, s = math.cos(t), math.sin(t)
        x = a * math.copysign(abs(c) ** (2 / n), c)
        prof = bf if s < 0 else bb
        y = prof * math.copysign(abs(s) ** (2 / n), s)
        pts.append(Vector((cx + x, cy + y, z)))
    return pts


def loft(aneis, fechado=True, tampa_baixo=False, tampa_cima=False):
    """Vértices e faces de uma faixa de anéis (todos com o mesmo tamanho)."""
    verts, faces = [], []
    m = len(aneis[0])
    for r in aneis:
        assert len(r) == m, 'anéis de tamanhos diferentes'
        verts.extend(r)
    largura = m if fechado else m - 1
    for i in range(len(aneis) - 1):
        for j in range(largura):
            a = i * m + j
            b = i * m + (j + 1) % m
            faces.append((a, a + m, b + m, b))  # normal para fora
    if tampa_baixo:
        faces.append(tuple(range(m)))
    if tampa_cima:
        k = (len(aneis) - 1) * m
        faces.append(tuple(reversed(range(k, k + m))))
    return verts, faces


def quadro_do_caminho(tangente, frente=Vector((0, -1, 0))):
    """Eixos (lado, frente) perpendiculares à tangente, estáveis."""
    t = tangente.normalized()
    f = (frente - t * frente.dot(t))
    if f.length < 1e-6:
        f = Vector((0, 0, 1)) - t * t.z
    f.normalize()
    lado = f.cross(t).normalized()
    return lado, f


def tubo(caminho, raios, pontos=12, n=2.0, frente=Vector((0, -1, 0)), tampa_inicio=False, tampa_fim=False):
    """Anéis ao longo de um caminho. raios: (meia largura, meia profundidade)
    por ponto do caminho; a profundidade fica na direção "frente"."""
    aneis = []
    for i, p in enumerate(caminho):
        if i == 0:
            t = caminho[1] - caminho[0]
        elif i == len(caminho) - 1:
            t = caminho[-1] - caminho[-2]
        else:
            t = caminho[i + 1] - caminho[i - 1]
        lado, f = quadro_do_caminho(t, frente)
        a, b = raios[i]
        r = []
        for k in range(pontos):
            ang = -math.pi / 2 - 2 * math.pi * k / pontos
            c, s = math.cos(ang), math.sin(ang)
            x = a * math.copysign(abs(c) ** (2 / n), c)
            y = b * math.copysign(abs(s) ** (2 / n), s)
            r.append(p + lado * x - f * y)
        aneis.append(r)
    return loft(aneis, True, tampa_inicio, tampa_fim)


def juntar(*partes):
    """Junta várias listas (verts, faces) numa só."""
    verts, faces = [], []
    for v, f in partes:
        base = len(verts)
        verts.extend(v)
        faces.extend(tuple(i + base for i in face) for face in f)
    return verts, faces


def espelhar(verts, faces):
    """Cópia espelhada em X (lado esquerdo a partir do direito), com as faces viradas."""
    v2 = [Vector((-v.x, v.y, v.z)) for v in verts]
    f2 = [tuple(reversed(f)) for f in faces]
    return juntar((verts, faces), (v2, f2))


def malha(nome, verts, faces, colecao, material=None, liso=False, soldar=0.0):
    me = bpy.data.meshes.new(nome)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.validate()
    bm = bmesh.new()
    bm.from_mesh(me)
    if soldar > 0:
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=soldar)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = liso
    ob = bpy.data.objects.new(nome, me)
    colecao.objects.link(ob)
    if material:
        ob.data.materials.append(material)
    return ob


def material(nome, cor, aspereza=0.6, metal=0.0, emissao=None):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (*cor, 1)
    bsdf.inputs['Roughness'].default_value = aspereza
    bsdf.inputs['Metallic'].default_value = metal
    if emissao:
        bsdf.inputs['Emission Color'].default_value = (*emissao[0], 1)
        bsdf.inputs['Emission Strength'].default_value = emissao[1]
    m.diffuse_color = (*cor, 1)
    return m


def interp(tabela, z):
    """Interpolação linear numa tabela [(z, valor...), ...] ordenada por z."""
    tabela = sorted(tabela, key=lambda r: r[0])
    if z <= tabela[0][0]:
        return tabela[0][1:]
    for (z0, *v0), (z1, *v1) in zip(tabela, tabela[1:]):
        if z0 <= z <= z1:
            k = (z - z0) / (z1 - z0)
            return tuple(a + (b - a) * k for a, b in zip(v0, v1))
    return tabela[-1][1:]
