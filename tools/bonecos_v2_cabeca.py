# B7 v2, Etapa C1: as cabeças dos dois bonecos (rosto, orelhas, pescoço,
# cabelo e óculos), modeladas do zero pelas referências do Braga.
#
# A cabeça é uma superfície em anéis: em cada altura z, um anel com meia
# largura a, alcance para a frente bf e para trás bb (expoentes diferentes na
# frente e atrás: o rosto é mais plano, o queixo mais em V). Os pontos ficam
# mais densos no rosto (passo de ~7 mm) e mais ralos na nuca. Sobre essa base,
# os volumes do rosto entram como relevos suaves ao longo da normal: arco das
# sobrancelhas, órbitas, maçãs, nariz, lábios, queixo. As orelhas saem da
# própria malha (extrusão das faces do lado), sem peça solta.
#
# O cabelo é um volume único penteado para trás: linhas que nascem na linha
# do cabelo e vão por cima do crânio até a nuca, com espessura maior no alto
# e sulcos na direção do penteado (as arestas duras viram os planos das
# mechas).
#
#   D:/blender/blender.exe -b --factory-startup -P tools/bonecos_v2_cabeca.py
# Lê material/blender/b7-bonecos-v2-blockout.blend (não o altera) e salva
# material/blender/b7-bonecos-v2-c1.blend.

import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..'))
sys.path.insert(0, AQUI)
import bonecos_v2_formas as F  # noqa: E402

ENTRADA = os.path.join(RAIZ, 'material', 'blender', 'b7-bonecos-v2-blockout.blend')
SAIDA = os.path.join(RAIZ, 'material', 'blender', 'b7-bonecos-v2-c1.blend')
CENTRO = Vector((0, 0.004, 1.715))  # centro do crânio, de onde saem os raios do cabelo


def S(v, n):
    return math.copysign(abs(v) ** (2 / n), v)


def G(x, z, x0, z0, sx, sz):
    return math.exp(-((x - x0) / sx) ** 2 - ((z - z0) / sz) ** 2)


# ------------------------------------------------------------- as duas cabeças
# (z, a, bf, bb, expoente da frente). bb e o expoente de trás (2) valem para os dois.
BASE = {
    'escolhido': [
        (1.50, 0.050, 0.045, 0.062, 2.0), (1.535, 0.049, 0.044, 0.060, 2.0), (1.565, 0.048, 0.045, 0.058, 2.0),
        (1.59, 0.048, 0.050, 0.058, 2.0), (1.603, 0.049, 0.066, 0.060, 1.7), (1.612, 0.050, 0.077, 0.062, 1.65),
        (1.62, 0.051, 0.085, 0.064, 1.65), (1.628, 0.052, 0.090, 0.066, 1.7), (1.636, 0.053, 0.092, 0.068, 1.8),
        (1.645, 0.055, 0.093, 0.072, 1.9), (1.655, 0.058, 0.094, 0.078, 2.1), (1.67, 0.061, 0.095, 0.086, 2.3),
        (1.695, 0.064, 0.095, 0.095, 2.5), (1.72, 0.067, 0.096, 0.100, 2.6), (1.745, 0.068, 0.097, 0.104, 2.5),
        (1.775, 0.066, 0.095, 0.108, 2.3), (1.805, 0.060, 0.088, 0.104, 2.2), (1.828, 0.047, 0.072, 0.089, 2.1),
        (1.843, 0.033, 0.052, 0.066, 2.0), (1.849, 0.018, 0.028, 0.034, 2.0),
    ],
    # O clone: queixo e mandíbula mais largos e quadrados, testa alta.
    'clone': [
        (1.50, 0.051, 0.046, 0.063, 2.0), (1.535, 0.050, 0.045, 0.061, 2.0), (1.565, 0.049, 0.046, 0.059, 2.0),
        (1.59, 0.050, 0.052, 0.059, 2.0), (1.603, 0.052, 0.068, 0.061, 1.85), (1.612, 0.054, 0.079, 0.063, 1.85),
        (1.62, 0.055, 0.086, 0.065, 1.9), (1.628, 0.056, 0.090, 0.067, 1.95), (1.636, 0.057, 0.092, 0.069, 2.0),
        (1.645, 0.059, 0.093, 0.073, 2.1), (1.655, 0.061, 0.094, 0.079, 2.2), (1.67, 0.063, 0.095, 0.087, 2.3),
        (1.695, 0.065, 0.095, 0.095, 2.5), (1.72, 0.067, 0.096, 0.100, 2.6), (1.745, 0.068, 0.097, 0.104, 2.5),
        (1.775, 0.066, 0.096, 0.108, 2.3), (1.805, 0.061, 0.090, 0.104, 2.2), (1.828, 0.049, 0.074, 0.090, 2.1),
        (1.843, 0.034, 0.053, 0.067, 2.0), (1.849, 0.019, 0.029, 0.035, 2.0),
    ],
}

# Relevos do rosto: (força, x0, z0, sx, sz). x0 > 0 vale para os dois lados.
RELEVO = {
    'escolhido': {
        'sobrancelha': (0.005, 0.030, 1.747, 0.028, 0.007), 'glabela': (0.002, 0.0, 1.742, 0.012, 0.008),
        'orbita': (-0.009, 0.033, 1.723, 0.017, 0.010), 'maca': (0.0075, 0.052, 1.703, 0.015, 0.011),
        'bochecha': (-0.005, 0.047, 1.670, 0.014, 0.012), 'labio_cima': (0.0035, 0.0, 1.653, 0.021, 0.004),
        'boca': (-0.0028, 0.0, 1.6475, 0.019, 0.0024), 'labio_baixo': (0.003, 0.0, 1.642, 0.017, 0.004),
        'canto': (-0.002, 0.021, 1.648, 0.005, 0.004), 'queixo': (0.007, 0.0, 1.626, 0.017, 0.008),
        'tempora': (-0.004, 0.062, 1.752, 0.010, 0.018),
    },
    'clone': {
        'sobrancelha': (0.007, 0.030, 1.748, 0.030, 0.007), 'glabela': (0.003, 0.0, 1.742, 0.012, 0.008),
        'orbita': (-0.009, 0.033, 1.723, 0.017, 0.010), 'maca': (0.006, 0.052, 1.703, 0.016, 0.012),
        'bochecha': (-0.003, 0.047, 1.670, 0.014, 0.012), 'labio_cima': (0.0025, 0.0, 1.653, 0.021, 0.0035),
        'boca': (-0.0025, 0.0, 1.6475, 0.020, 0.0022), 'labio_baixo': (0.0022, 0.0, 1.642, 0.018, 0.0035),
        'canto': (-0.002, 0.022, 1.648, 0.005, 0.004), 'queixo': (0.008, 0.0, 1.626, 0.024, 0.009),
        'tempora': (-0.003, 0.062, 1.752, 0.010, 0.018),
    },
}
# Nariz: perfil da ponte à base (z, quanto sai, meia largura).
NARIZ = {
    'escolhido': [(1.658, 0.0, 0.012), (1.662, 0.005, 0.014), (1.668, 0.017, 0.016), (1.676, 0.024, 0.015),
                  (1.684, 0.021, 0.013), (1.70, 0.015, 0.011), (1.72, 0.009, 0.009), (1.738, 0.002, 0.009),
                  (1.745, 0.0, 0.009)],
    'clone': [(1.658, 0.0, 0.012), (1.662, 0.005, 0.015), (1.668, 0.016, 0.017), (1.676, 0.022, 0.016),
              (1.684, 0.019, 0.014), (1.70, 0.014, 0.012), (1.72, 0.009, 0.010), (1.738, 0.003, 0.010),
              (1.745, 0.0, 0.010)],
}

ZS = [1.50, 1.535, 1.565, 1.59, 1.603, 1.612, 1.62, 1.628, 1.636, 1.642, 1.6475, 1.653, 1.659, 1.664, 1.669,
      1.676, 1.684, 1.692, 1.701, 1.71, 1.718, 1.726, 1.734, 1.742, 1.749, 1.758, 1.770, 1.784, 1.799, 1.813,
      1.825, 1.835, 1.842, 1.847]
# Ângulos a partir da frente: densos no rosto, ralos atrás.
MEIA = [0.1 * i for i in range(13)] + [1.4, 1.55, 1.7, 1.85, 2.05, 2.35, 2.7]
ANGULOS = [0.0] + [-p for p in MEIA[1:]] + [-math.pi] + [p for p in reversed(MEIA[1:])]

# Na referência o topo do cabelo fica em ~1,84 m e a testa sobe até ~1,81 m:
# o crânio acima das sobrancelhas (1,745) é mais baixo que o da tabela.
TOPO_K = 0.80


def cz(z):
    return z if z <= 1.745 else 1.745 + (z - 1.745) * TOPO_K


BASE = {fig: [(cz(lin[0]),) + tuple(lin[1:]) for lin in linhas] for fig, linhas in BASE.items()}
ZS = [cz(z) for z in ZS]
TOPO_Z = cz(1.8515)


def ponto_base(fig, z, phi):
    a, bf, bb, nf = F.interp(BASE[fig], z)
    c, s = math.cos(phi), math.sin(phi)
    if c >= 0:
        x, y = a * S(s, nf), -bf * S(c, nf)
    else:
        x, y = a * S(s, 2.0), bb * S(-c, 2.0)
    # normal horizontal aproximada (gradiente da elipse)
    nx, ny = x / max(a, 1e-4) ** 2, y / max((bf if y < 0 else bb), 1e-4) ** 2
    nrm = Vector((nx, ny, 0))
    nrm = nrm.normalized() if nrm.length > 1e-9 else Vector((0, -1, 0))
    return Vector((x, y, z)), nrm


def relevo(fig, p):
    x, z = p.x, p.z
    if p.y > 0.01:  # só no rosto (metade da frente)
        return 0.0
    d = 0.0
    for forca, x0, z0, sx, sz in RELEVO[fig].values():
        d += forca * G(abs(x), z, x0, z0, sx, sz)
    sai, larg = F.interp(NARIZ[fig], z)
    d += sai * math.exp(-(x / larg) ** 2)
    d += 0.004 * G(abs(x), z, 0.015, 1.669, 0.006, 0.006)  # asas do nariz
    frente = min(1.0, max(0.0, -p.y / 0.04))
    return d * frente


def cabeca(fig, col, mat):
    aneis = []
    for z in ZS:
        r = []
        for phi in ANGULOS:
            p, nrm = ponto_base(fig, z, phi)
            r.append(p + nrm * relevo(fig, p))
        aneis.append(r)
    v, f = F.loft(aneis, True, True, False)
    # topo: um vértice no alto do crânio
    topo = len(v)
    v.append(Vector((0, 0.004, TOPO_Z)))
    m = len(ANGULOS)
    k = (len(aneis) - 1) * m
    for j in range(m):
        f.append((k + j, k + (j + 1) % m, topo))
    ob = F.malha(f'v2-{fig}-cabeca', v, f, col, mat)
    arvore = bvh_de(ob)  # o crânio sem as orelhas: o cabelo passa por cima delas
    orelhas(ob)
    suavizar(ob, 42)
    return ob, arvore


def orelhas(ob):
    """Extrui as faces do lado da cabeça na altura das orelhas: o aro sai mais
    (mais ainda atrás e em cima, como a hélice), o meio sai menos (a concha)
    e o lóbulo fica menor e mais junto da cabeça."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    for lado in (1, -1):
        sel = [fc for fc in bm.faces
               if lado * fc.calc_center_median().x > 0.05
               and 1.684 <= fc.calc_center_median().z <= 1.742
               and -0.006 <= fc.calc_center_median().y <= 0.028]
        if not sel:
            continue
        res = bmesh.ops.extrude_face_region(bm, geom=sel)
        novos = [e for e in res['geom'] if isinstance(e, bmesh.types.BMVert)]
        y0, y1 = min(v.co.y for v in novos), max(v.co.y for v in novos)
        z0, z1 = min(v.co.z for v in novos), max(v.co.z for v in novos)
        yc, zc = (y0 + y1) / 2, (z0 + z1) / 2
        for vv in novos:
            a = (vv.co.y - y0) / max(y1 - y0, 1e-6)  # 0 na frente da orelha, 1 atrás
            b = (vv.co.z - z0) / max(z1 - z0, 1e-6)  # 0 embaixo, 1 em cima
            aro = a < 0.02 or a > 0.98 or b < 0.02 or b > 0.98
            # o contorno vira oval (os cantos do retângulo entram)
            p, q = 2 * a - 1, 2 * b - 1
            vv.co.y = yc + p * math.sqrt(max(0.0, 1 - q * q / 2)) * (y1 - y0) / 2
            vv.co.z = zc + q * math.sqrt(max(0.0, 1 - p * p / 2)) * (z1 - z0) / 2
            if aro:
                sai = 0.003 + 0.008 * a + 0.002 * b
                vv.co.y += 0.003 * a * b
            else:
                sai = 0.0015 + 0.002 * a
            if b < 0.2:
                sai *= 0.7
                vv.co.y -= 0.002
            vv.co.x += lado * sai
        bmesh.ops.delete(bm, geom=sel, context='FACES')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()


def suavizar(ob, graus):
    """Sombreado suave, com arestas duras acima do ângulo (os planos que ficam)."""
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.data.set_sharp_from_angle(angle=math.radians(graus))


# ------------------------------------------------------------------- cabelo
def bvh_de(ob):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.transform(ob.matrix_world)
    arvore = BVHTree.FromBMesh(bm)
    bm.free()
    return arvore


def no_cranio(arvore, direcao, folga):
    """Ponto na superfície da cabeça na direção dada (a partir do CENTRO), afastado 'folga'."""
    d = direcao.normalized()
    hit = arvore.ray_cast(CENTRO + d * 0.3, -d, 0.3)
    if hit[0] is None:
        return CENTRO + d * 0.1, d
    return hit[0] + hit[1] * folga, hit[1]


def direcao(phi, z):
    """Direção a partir do centro do crânio para o ângulo phi (0 = frente) e altura z."""
    return Vector((math.sin(phi) * 0.07, -math.cos(phi) * 0.1, z - CENTRO.z))


def tri(x):
    """Onda triangular entre 0 e 1 (os sulcos do penteado)."""
    f = x - math.floor(x)
    return 1 - abs(2 * f - 1)


def cabelo_volume(nome, col, mat, arvore, linha, ang_max, nuca_z, volume, base, sulcos, lado_risca=None,
                  U=49, T=18, onda=6.0):
    """O cabelo como um volume penteado para trás.

    As linhas do penteado nascem na linha do cabelo (u de -1 a 1 percorre a
    linha de uma nuca à outra, passando pela testa) e vão, por cima do
    crânio, até o centro da nuca. A espessura cresce logo depois da linha (o
    cabelo sobe da testa), é maior no alto e some na nuca. Os sulcos seguem as
    linhas: com as arestas duras, viram os planos das mechas.
    """
    tab = sorted(linha)
    nuca = Vector((0, 0.09, nuca_z - CENTRO.z))
    cima_l, baixo_l = [], []
    for i in range(U):
        u = -1 + 2 * i / (U - 1)
        phi = u * ang_max
        z0 = F.interp(tab, abs(math.degrees(phi)))[0]
        H = direcao(phi, z0).normalized()
        E = (nuca + Vector((0.012 * u, 0, 0))).normalized()
        M = (H + E) * 0.5 + Vector((0, 0, 1.3 * (1 - abs(u)) ** 1.5 + 0.15))
        cima, baixo = [], []
        for j in range(T - 1):
            t = j / (T - 1)
            d = H * (1 - t) ** 2 + M * 2 * t * (1 - t) + E * t ** 2
            sobe = min(1.0, t / 0.12) ** 0.6
            corpo = math.sin(math.pi * min(1.0, t * 0.85 + 0.1)) ** 0.7
            folga = base + volume * (1 - abs(u)) ** 1.1 * corpo * sobe + 0.002 * sobe
            folga += sulcos * tri(u * onda + 0.15 * t) * sobe * (1 - t * 0.6)
            if lado_risca is not None:  # a risca: um sulco mais fundo
                folga -= 0.003 * math.exp(-((u - lado_risca) / 0.05) ** 2) * sobe * (1 - t)
            p, _ = no_cranio(arvore, d, folga)
            q, _ = no_cranio(arvore, d, 0.0012)
            cima.append(p)
            baixo.append(q)
        cima_l.append(cima)
        baixo_l.append(baixo)
    # monta: grade de cima, grade de baixo, polo na nuca, paredes nas bordas
    verts, faces = [], []
    idx_c = [[0] * (T - 1) for _ in range(U)]
    idx_b = [[0] * (T - 1) for _ in range(U)]
    for i in range(U):
        for j in range(T - 1):
            idx_c[i][j] = len(verts)
            verts.append(cima_l[i][j])
            idx_b[i][j] = len(verts)
            verts.append(baixo_l[i][j])
    pc, _ = no_cranio(arvore, nuca, base * 0.6)
    pb, _ = no_cranio(arvore, nuca, 0.0012)
    polo_c, polo_b = len(verts), len(verts) + 1
    verts += [pc, pb]
    for i in range(U - 1):
        for j in range(T - 2):
            faces.append((idx_c[i][j], idx_c[i + 1][j], idx_c[i + 1][j + 1], idx_c[i][j + 1]))
            faces.append((idx_b[i][j], idx_b[i][j + 1], idx_b[i + 1][j + 1], idx_b[i + 1][j]))
        faces.append((idx_c[i][T - 2], idx_c[i + 1][T - 2], polo_c))
        faces.append((idx_b[i][T - 2], polo_b, idx_b[i + 1][T - 2]))
        # parede da linha do cabelo (t = 0)
        faces.append((idx_b[i][0], idx_b[i + 1][0], idx_c[i + 1][0], idx_c[i][0]))
    for i in (0, U - 1):  # paredes das pontas (junto da nuca)
        for j in range(T - 2):
            faces.append((idx_c[i][j], idx_c[i][j + 1], idx_b[i][j + 1], idx_b[i][j]))
        faces.append((idx_c[i][T - 2], polo_c, polo_b, idx_b[i][T - 2]))
    return F.malha(nome, verts, faces, col, mat)


def cabelo_escolhido(col, mat, cabeca_ob):
    """Preto, penteado para trás, com volume no alto e bico discreto na testa.
    A linha passa por cima das orelhas."""
    arvore = bvh_de(cabeca_ob)
    linha = [(0, 1.774), (8, 1.781), (20, 1.786), (35, 1.779), (55, 1.757), (75, 1.748), (90, 1.753),
             (105, 1.752), (118, 1.735), (135, 1.70), (155, 1.672), (170, 1.66)]
    ob = cabelo_volume('v2-escolhido-cabelo', col, mat, arvore, linha, math.radians(168), 1.655,
                       volume=0.014, base=0.004, sulcos=0.0028)
    suavizar(ob, 28)
    return ob


def cabelo_clone(col, mat, cabeca_ob):
    """Castanho-claro, curto e baixo, penteado para trás com a risca do lado
    esquerdo dele (+X)."""
    arvore = bvh_de(cabeca_ob)
    linha = [(0, 1.815), (15, 1.812), (30, 1.797), (45, 1.79), (65, 1.772), (80, 1.755), (95, 1.757),
             (110, 1.751), (125, 1.72), (145, 1.69), (160, 1.676), (172, 1.666)]
    ob = cabelo_volume('v2-clone-cabelo', col, mat, arvore, linha, math.radians(170), 1.662,
                       volume=0.006, base=0.0035, sulcos=0.0015, lado_risca=0.3)
    suavizar(ob, 30)
    return ob


# ------------------------------------------------------------------- óculos
def oculos(fig, col, mats):
    if fig == 'escolhido':
        mw, mh, n, queda = 0.0245, 0.0105, 2.4, 0.16
    else:
        mw, mh, n, queda = 0.026, 0.0108, 4.0, 0.10
    partes = []
    for lado in (1, -1):
        cx = lado * 0.0325
        gira = math.radians(9) * lado  # as lentes acompanham a curva do rosto

        def contorno(y, s=1.0, k=20):
            pts = []
            for i in range(k):
                t = 2 * math.pi * i / k
                c, sn = math.cos(t), math.sin(t)
                x = mw * s * S(c, n)
                z = mh * s * S(sn, n)
                z -= queda * max(0.0, x * lado)  # o canto de fora cai um pouco
                xx = x * math.cos(gira)
                yy = y + x * math.sin(gira) * 0.6
                pts.append(Vector((cx + xx, yy, 1.723 + z)))
            return pts
        # lente (com espessura) e aro em volta
        partes.append(('lente', F.loft([contorno(-0.1055), contorno(-0.1075)], True, True, True)))
        aro = [contorno(-0.1052, 1.06), contorno(-0.108, 1.06), contorno(-0.108, 1.13), contorno(-0.1052, 1.13)]
        partes.append(('aro', F.loft(aro + [aro[0]], True, False, False)))
        # dobradiça e haste até a orelha
        h0 = Vector((lado * (0.0325 + mw * 1.1), -0.1045, 1.7255))
        partes.append(('aro', F.tubo([h0, h0 + Vector((lado * 0.004, 0.012, 0)), Vector((lado * 0.0705, -0.05, 1.7275)),
                                      Vector((lado * 0.0725, 0.0, 1.724)), Vector((lado * 0.070, 0.012, 1.712))],
                                     [(0.0022, 0.0028), (0.0018, 0.0026), (0.0015, 0.0024), (0.0015, 0.0022), (0.0014, 0.0018)],
                                     pontos=6, frente=Vector((0, 0, 1)))))
    partes.append(('aro', F.tubo([Vector((-0.0095, -0.1068, 1.7285)), Vector((0, -0.1075, 1.7305)),
                                  Vector((0.0095, -0.1068, 1.7285))], [(0.0016, 0.0018)] * 3, pontos=6)))
    lentes = F.juntar(*[p for nome, p in partes if nome == 'lente'])
    aros = F.juntar(*[p for nome, p in partes if nome == 'aro'])
    ob = F.malha(f'v2-{fig}-oculos', *lentes, col, mats['lente'])
    aro_ob = F.malha(f'v2-{fig}-oculos-aro', *aros, col, mats['aro'])
    return [ob, aro_ob]


def principal():
    bpy.ops.wm.open_mainfile(filepath=ENTRADA)
    mats = {
        'pele': bpy.data.materials['v2-pele'],
        'lente': bpy.data.materials['v2-lente'],
        'aro': F.material('v2-aro', (0.01, 0.01, 0.011), 0.3, metal=0.6),
        'cabelo-escolhido': bpy.data.materials['v2-cabelo-escolhido'],
        'cabelo-clone': bpy.data.materials['v2-cabelo-clone'],
    }
    for fig in ('escolhido', 'clone'):
        col = bpy.data.collections[f'v2-{fig}']
        raiz = bpy.data.objects[f'v2-{fig}-raiz']
        for nome in ('cabeca', 'pescoco', 'cabelo', 'oculos'):
            ob = bpy.data.objects.get(f'v2-{fig}-{nome}')
            if ob:
                bpy.data.objects.remove(ob)
        novos = [cabeca(fig, col, mats['pele'])]
        if fig == 'escolhido':
            novos.append(cabelo_escolhido(col, mats['cabelo-escolhido'], novos[0]))
        else:
            novos.append(cabelo_clone(col, mats['cabelo-clone'], novos[0]))
        novos += oculos(fig, col, mats)
        for o in novos:
            o.parent = raiz
            print('OBJ', o.name, len(o.data.vertices), 'v', sum(len(p.vertices) - 2 for p in o.data.polygons), 'tri')
    bpy.ops.wm.save_as_mainfile(filepath=SAIDA)


if __name__ == '__main__':
    principal()
