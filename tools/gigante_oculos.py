# Os óculos do gigante da última seção (docs/portfolio/pilulas/Plano das pílulas.md): armação de
# verdade, ajustada ao rosto pela própria malha da cabeça. Módulo de tools/gigante.py; roda
# dentro do Blender. Tudo aqui é nosso: nenhum modelo de terceiros.
#
# O Braga escolheu o estilo "fino" (retangular fino de metal) em 2026-12-20; os outros três
# ficam porque foram os comparados na folha de estilos.
#
# As medidas seguem as de um óculos real: A é a largura da lente, B a altura, "ponte" a
# distância entre as lentes. A armação fica um pouco mais estreita que o rosto, a barra de
# cima acompanha a sobrancelha, e as hastes vão até em cima da orelha.
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

ESTILOS = {
    'acetato': dict(nome='Retangular de acetato', A=0.052, B=0.040, ponte=0.019, aro='chato', forma='trapezio'),
    'aviador': dict(nome='Aviador de metal', A=0.056, B=0.045, ponte=0.016, aro='fio', forma='gota', ponte_dupla=True),
    'redondo': dict(nome='Redondo de metal', A=0.047, B=0.047, ponte=0.020, aro='fio', forma='redondo'),
    'fino': dict(nome='Retangular fino de metal', A=0.055, B=0.033, ponte=0.018, aro='fio', forma='retangulo'),
}
ENVOLVE, INCLINA = 6.0, 8.0  # graus: a armação abraça o rosto e pende para as bochechas
LARGURA_ARO, FUNDO_ARO = 0.0042, 0.0040  # do acetato
FIO = 0.00075  # o raio do fio de metal


def _material(nome, cor, aspereza, metal=0.0, brilho=0.0):
    m = bpy.data.materials.get(nome)
    if m:
        return m
    m = bpy.data.materials.new(nome)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Roughness'].default_value = aspereza
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = brilho
    return m


def contorno(e, n=72):
    """A lente vista de frente: (x, z) em metros, x > 0 para o lado da têmpora."""
    a, b = e['A'] / 2, e['B'] / 2
    pts = []
    for i in range(n):
        th = 2 * math.pi * i / n
        c, s = math.cos(th), math.sin(th)
        if e['forma'] == 'redondo':
            x, z = a * c, b * s
        else:
            p = {'trapezio': 4.2, 'retangulo': 5.0, 'gota': 2.5}[e['forma']]
            x = a * math.copysign(abs(c) ** (2 / p), c)
            z = b * math.copysign(abs(s) ** (2 / p), s)
            if e['forma'] == 'trapezio':  # mais largo em cima, com o canto de fora um pouco mais alto
                x *= 1 + 0.07 * z / b
                z += 0.07 * b * x / a
            if e['forma'] == 'gota':  # embaixo cai para fora; em cima é mais reto
                if z < 0:
                    x = x * (1 - 0.07 * (-z / b)) + 0.10 * a * (-z / b)
                else:
                    z *= 0.88
        pts.append((x, z))
    return pts


def _para_fora(pts, quanto, mais_em_cima=0.0):
    area = sum(x0 * z1 - x1 * z0 for (x0, z0), (x1, z1) in zip(pts, pts[1:] + pts[:1]))
    sg = 1 if area > 0 else -1
    fora = []
    for i in range(len(pts)):
        (xa, za), (xb, zb) = pts[i - 1], pts[(i + 1) % len(pts)]
        dx, dz = xb - xa, zb - za
        comp = math.hypot(dx, dz)
        nx, nz = sg * dz / comp, -sg * dx / comp
        w = quanto * (1 + mais_em_cima * max(0.0, nz))
        fora.append((pts[i][0] + nx * w, pts[i][1] + nz * w))
    return fora


def _aro_chato(nome, pts, mat):
    fora = _para_fora(pts, LARGURA_ARO, 0.40)  # a barra de cima é mais grossa
    n = len(pts)
    bm = bmesh.new()
    fi = [bm.verts.new((x, 0, z)) for x, z in pts]
    fo = [bm.verts.new((x, 0, z)) for x, z in fora]
    bi = [bm.verts.new((x, FUNDO_ARO, z)) for x, z in pts]
    bo = [bm.verts.new((x, FUNDO_ARO, z)) for x, z in fora]
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((fi[i], fi[j], fo[j], fo[i]))
        bm.faces.new((bi[j], bi[i], bo[i], bo[j]))
        bm.faces.new((fo[i], fo[j], bo[j], bo[i]))
        bm.faces.new((fi[j], fi[i], bi[i], bi[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(nome, me)
    ch = o.modifiers.new('chanfro', 'BEVEL')
    ch.width, ch.segments = 0.0008, 2
    return o


def _fio(nome, pontos, mat, raio=FIO, fechado=False, raios=None):
    c = bpy.data.curves.new(nome, 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = raio
    c.bevel_resolution = 3
    sp = c.splines.new('POLY')
    sp.points.add(len(pontos) - 1)
    for i, (p, v) in enumerate(zip(sp.points, pontos)):
        p.co = (*v, 1)
        p.radius = raios[i] if raios else 1.0
    sp.use_cyclic_u = fechado
    c.materials.append(mat)
    return bpy.data.objects.new(nome, c)


def _lente(nome, pts, mat, frente=0.0012, tras=0.0026):
    bm = bmesh.new()
    f = [bm.verts.new((x, frente, z)) for x, z in pts]
    t = [bm.verts.new((x, tras, z)) for x, z in pts]
    bm.faces.new(f)
    bm.faces.new(list(reversed(t)))
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((f[i], t[i], t[j], f[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    return bpy.data.objects.new(nome, me)


def medir(cabeca, olho_e, olho_d):
    """O que o rosto dá à armação: sobrancelha, osso do nariz, têmpora e orelha."""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = cabeca.evaluated_get(dg)
    mw, im = cabeca.matrix_world, cabeca.matrix_world.inverted()

    def raio(de, para):
        d = (para - de).normalized()
        ok, onde, _, _ = ev.ray_cast(im @ de, (im.to_3x3() @ d).normalized())
        return (mw @ onde) if ok else None

    meio = (olho_e + olho_d) / 2
    lado = 1 if olho_e.x > meio.x else -1
    m = {'meio': meio, 'lado_e': lado}
    m['nasio'] = raio(meio + Vector((0, -0.5, 0.0)), meio + Vector((0, 0.5, 0.0)))
    m['sobrancelha'] = raio(olho_e + Vector((0, -0.5, 0.024)), olho_e + Vector((0, 0.5, 0.024)))
    m['bochecha'] = raio(olho_e + Vector((0, -0.5, -0.028)), olho_e + Vector((0, 0.5, -0.028)))
    m['tempora'] = raio(meio + Vector((lado * 0.4, 0.040, 0.006)), meio + Vector((0, 0.040, 0.006)))
    m['orelha'] = raio(meio + Vector((lado * 0.4, 0.100, 0.014)), meio + Vector((0, 0.100, 0.014)))
    return m


def criar(cena, cabeca, olho_e, olho_d, estilo='acetato'):
    e = ESTILOS[estilo]
    m = medir(cabeca, olho_e, olho_d)
    meio = m['meio']
    preto = _material('armacao-acetato', (0.012, 0.012, 0.013), 0.22, brilho=0.8)
    metal = _material('armacao-metal', (0.62, 0.63, 0.63), 0.26, metal=1.0)
    vidro = _material('lente-escura', (0.010, 0.012, 0.012), 0.08, brilho=1.0)
    mat_aro = preto if e['aro'] == 'chato' else metal
    # o plano da frente: logo adiante da sobrancelha, sem encostar na bochecha
    y_frente = min(m['sobrancelha'].y - 0.0045, m['bochecha'].y - 0.006, m['nasio'].y - 0.0025)
    meia_tempora = abs(m['tempora'].x - meio.x) if m['tempora'] else 0.072
    orelha = m['orelha'] or (meio + Vector((m['lado_e'] * meia_tempora, 0.10, 0.014)))
    meia_orelha = abs(orelha.x - meio.x)
    partes, pontas, narizes = [], {}, {}
    base = contorno(e)
    for lado in (1, -1):
        pts = [(lado * x, z) for x, z in base]
        centro = Vector((meio.x + lado * (e['A'] / 2 + e['ponte'] / 2), y_frente, meio.z - 0.0025))
        M = Matrix.Translation(centro) @ Matrix.Rotation(math.radians(ENVOLVE * lado), 4, 'Z') @ Matrix.Rotation(math.radians(INCLINA), 4, 'X')
        if e['aro'] == 'chato':
            aro = _aro_chato(f'aro-{lado}', pts, mat_aro)
            borda = LARGURA_ARO
        else:
            aro = _fio(f'aro-{lado}', [(x, 0, z) for x, z in pts], mat_aro, fechado=True)
            borda = 0.0
        lente = _lente(f'lente-{lado}', [(x * 0.992, z * 0.992) for x, z in pts], vidro)
        for o in (aro, lente):
            o.matrix_world = M
            cena.collection.objects.link(o)
            partes.append(o)
        a, b = e['A'] / 2, e['B'] / 2
        pontas[lado] = M @ Vector((lado * (a * 0.93 + borda), FUNDO_ARO * 0.5, b * 0.62))  # onde a haste sai
        narizes[lado] = (M @ Vector((-lado * (a * 0.80), FUNDO_ARO * 0.5, b * 0.58)), M @ Vector((-lado * (a * 0.86), FUNDO_ARO * 0.5, b * 0.05)))
    # a ponte
    grosso = 0.0021 if e['aro'] == 'chato' else FIO
    (c1, b1), (c2, b2) = narizes[1], narizes[-1]
    arco = lambda p, q, sobe, vai: [p, (p + q) / 2 + Vector((0, -vai, sobe)), q]
    if e['aro'] == 'chato':
        partes.append(_fio('ponte', arco(c1 - Vector((0, 0, 0.004)), c2 - Vector((0, 0, 0.004)), 0.0015, 0.001), mat_aro, raio=grosso))
    else:
        partes.append(_fio('ponte', arco(b1 + Vector((0, 0, 0.006)), b2 + Vector((0, 0, 0.006)), 0.004, 0.0015), mat_aro))
        if e.get('ponte_dupla'):
            partes.append(_fio('ponte-de-cima', arco(c1 + Vector((0, 0, 0.003)), c2 + Vector((0, 0, 0.003)), 0.0005, 0.0008), mat_aro))
    # as hastes: do canto da armação até em cima da orelha, e a ponta que desce atrás dela
    for lado in (1, -1):
        p0 = pontas[lado]
        p1 = Vector((meio.x + lado * (meia_tempora + 0.0025), meio.y + 0.030, p0.z - 0.001))
        p2 = Vector((meio.x + lado * (meia_orelha + 0.002), orelha.y, orelha.z + 0.004))
        p3 = p2 + Vector((-lado * 0.004, 0.026, -0.022))
        if e['aro'] == 'chato':
            partes.append(_fio(f'haste-{lado}', [p0, p1, p2, p3], mat_aro, raio=0.0024, raios=[1.0, 0.9, 0.7, 0.55]))
        else:
            partes.append(_fio(f'haste-{lado}', [p0, p1, p2, p3], mat_aro, raio=FIO, raios=[1.0, 1.0, 1.0, 1.6]))
    for o in partes:
        if o.name not in cena.collection.objects:
            cena.collection.objects.link(o)
    relato = {'estilo': estilo, 'largura_total_mm': round((abs(pontas[1].x - pontas[-1].x)) * 1000), 'rosto_nas_temporas_mm': round(meia_tempora * 2000),
              'entre_olhos_mm': round(abs(olho_e.x - olho_d.x) * 1000), 'y_frente': round(y_frente, 4), 'sobrancelha_y': round(m['sobrancelha'].y, 4), 'nasio_y': round(m['nasio'].y, 4)}
    return partes, relato


def remover(partes):
    for o in partes:
        dado = o.data
        bpy.data.objects.remove(o)
        if dado and dado.users == 0:
            (bpy.data.meshes if isinstance(dado, bpy.types.Mesh) else bpy.data.curves).remove(dado)
