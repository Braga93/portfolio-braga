# Reforço de braços e mãos do clone (pedido do Braga, 1/12), sem mudar a
# aparência: ossos de dedos (polegar e quatro dedos, três falanges cada),
# pesos por posição ao longo de cada dedo, e anéis novos nas juntas dos
# dedos, no cotovelo e no pulso (cortes coplanares nas faces que atravessam
# a junta: a silhueta e o sombreado chapado ficam iguais; só a dobra
# melhora). A malha do clone é de triângulos soltos (vértices duplicados por
# face), e o código trata disso. Os clipes existentes não tocam nos ossos
# novos, então continuam valendo.
#
#   D:/blender/blender.exe -b material/blender/clone-agente-animado.blend -P tools/clone_dedos.py -- [--salvar]

import math
import sys
from collections import defaultdict, deque

import bmesh
import bpy
from mathutils import Vector

SALVAR = '--salvar' in sys.argv
r = bpy.data.objects['clone-rig']
corpo = bpy.data.objects['clone-corpo']
me = corpo.data
r.animation_data_clear() if False else None  # os clipes ficam; só não avaliamos nada aqui
bpy.context.scene.frame_set(0)
GRUPOS = {g.index: g.name for g in corpo.vertex_groups}
LADOS = {
    'L': dict(palma='Palm.L_010', ante='LowArm.L_09', umero='UpArm.L_08'),
    'R': dict(palma='Palm.R_024', ante='LowArm.R_023', umero='UpArm.R_022'),
}
NOMES = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']
FALANGES = (0.0, 0.42, 0.72, 1.0)       # onde cada falange começa e acaba, ao longo do dedo
FALANGES_POLEGAR = (0.0, 0.45, 0.75, 1.0)
MW = corpo.matrix_world
AW = r.matrix_world


def dominante(v):
    if not v.groups:
        return None
    g = max(v.groups, key=lambda x: x.weight)
    return GRUPOS.get(g.group)


def espaco_do_osso(nome):
    M = AW @ r.data.bones[nome].matrix_local
    return M, M.inverted()


# ------------------------------------------------------------ achar os dedos
# O rig já tem dois ossos por dedo (f0.1/f0.2 = polegar ... f4.1/f4.2 =
# mínimo), mas mais longos que a malha e com as pontas dos dedos pesadas na
# palma: a mão não dobrava direito. Aqui cada dedo é lido pela malha (os
# vértices mais perto do eixo do osso), os dois ossos são reencaixados do nó
# à ponta e ganham um terceiro.
def osso_por_prefixo(prefixo):
    for b in r.data.bones:
        if b.name.startswith(prefixo):
            return b.name
    raise KeyError(prefixo)


def dedos_do_lado(lado):
    """Os cinco dedos de uma mão, pelos ossos existentes e pela malha. Devolve
    lista de dicts (nome, base, ponta, eixo, comp, verts, ossos) no mundo."""
    l = lado.lower()
    palma = LADOS[lado]['palma']
    M, Minv = espaco_do_osso(palma)
    eixos = []
    for n in range(5):
        b1 = r.data.bones[osso_por_prefixo(f'f{n}.1.{l}')]
        b2 = r.data.bones[osso_por_prefixo(f'f{n}.2.{l}')]
        h = AW @ b1.head_local
        t = AW @ b2.tail_local
        eixos.append(dict(nome=NOMES[n], ossos=[b1.name, b2.name], origem=h, eixo=(t - h).normalized()))
    # cada vértice da região da mão vai para o eixo de dedo mais perto (se estiver perto o bastante)
    for d in eixos:
        d['verts'] = []
    for v in me.vertices:
        p = MW @ v.co
        pl = Minv @ p
        if pl.y < 0.04 or pl.y > 0.3 or abs(pl.x) > 0.06:
            continue
        melhor, dist = None, 1e9
        for d in eixos:
            rel = p - d['origem']
            tt = rel.dot(d['eixo'])
            if tt < -0.06 or tt > 0.2:
                continue
            perp = (rel - d['eixo'] * tt).length
            if perp < dist:
                melhor, dist = d, perp
        if melhor is not None and dist < 0.0135:
            melhor['verts'].append((v.index, (p - melhor['origem']).dot(melhor['eixo'])))
    for d in eixos:
        ts = sorted(t for _, t in d['verts'])
        if len(ts) < 12:
            raise RuntimeError(f"dedo {d['nome']} {lado} com poucos vértices: {len(ts)}")
        # o nó: onde a malha do dedo começa (fora do corpo da palma); a ponta: o fim
        t0, t1 = ts[0], ts[-1]
        d['base'] = d['origem'] + d['eixo'] * t0
        d['ponta'] = d['origem'] + d['eixo'] * t1
        d['comp'] = t1 - t0
        d['idx'] = {i for i, _ in d['verts']}
    print(f'DEDOS {lado}:', [(d['nome'], len(d['verts']), round(d['comp'], 3)) for d in eixos])
    return eixos, M


# ------------------------------------------------------------ ossos
def criar_ossos(lado, dedos, M_palma):
    """Reencaixa f.1 e f.2 do nó à ponta (42% e 30% do dedo; polegar 45% e
    30%) e cria f.3 para a última falange."""
    l = lado.lower()
    bpy.ops.object.select_all(action='DESELECT')
    r.select_set(True)
    bpy.context.view_layer.objects.active = r
    bpy.ops.object.mode_set(mode='EDIT')
    eb = r.data.edit_bones
    Ainv = AW.inverted()
    novos = []
    for n, d in enumerate(dedos):
        fr = FALANGES_POLEGAR if d['nome'] == 'Thumb' else FALANGES
        b1, b2 = eb[d['ossos'][0]], eb[d['ossos'][1]]
        nome3 = f'f{n}.3.{l}'
        if nome3 in eb:
            eb.remove(eb[nome3])
        b3 = eb.new(nome3)
        for b, k in ((b1, 0), (b2, 1), (b3, 2)):
            rolo = b1.roll
            b.head = Ainv @ (d['base'] + d['eixo'] * d['comp'] * fr[k])
            b.tail = Ainv @ (d['base'] + d['eixo'] * d['comp'] * fr[k + 1])
            b.roll = rolo
            b.use_deform = True
        b2.parent, b2.use_connect = b1, True
        b3.parent, b3.use_connect = b2, True
        d['ossos'] = [b1.name, b2.name, b3.name]
        novos.append(nome3)
    bpy.ops.object.mode_set(mode='OBJECT')
    for nome in novos:
        if nome not in corpo.vertex_groups:
            corpo.vertex_groups.new(name=nome)
    return novos


# ------------------------------------------------------------ anéis
def cortar_plano(bm, ponto, normal, raio_eixo, eixo_a, eixo_b):
    """Corta (1 vértice novo) toda aresta que atravessa o plano (ponto, normal)
    e está a menos de raio_eixo do segmento eixo_a-eixo_b (no mundo)."""
    def dist_eixo(p):
        ab = eixo_b - eixo_a
        t = max(0.0, min(1.0, (p - eixo_a).dot(ab) / ab.length_squared))
        return (p - (eixo_a + ab * t)).length
    arestas = []
    for e in bm.edges:
        p1, p2 = MW @ e.verts[0].co, MW @ e.verts[1].co
        d1, d2 = (p1 - ponto).dot(normal), (p2 - ponto).dot(normal)
        if (d1 < 0) == (d2 < 0):
            continue
        if dist_eixo((p1 + p2) / 2) > raio_eixo:
            continue
        arestas.append(e)
    if arestas:
        bmesh.ops.subdivide_edges(bm, edges=arestas, cuts=1, use_grid_fill=False)
    return len(arestas)


def aneis(lado, dedos):
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    cortes = {}
    # dedos: nas duas juntas de cada dedo
    for d in dedos:
        fr = FALANGES_POLEGAR if d['nome'] == 'Thumb' else FALANGES
        n = 0
        for f in fr[1:3]:
            n += cortar_plano(bm, d['base'] + d['eixo'] * d['comp'] * f, d['eixo'], 0.014, d['base'], d['ponta'])
        cortes[d['nome']] = n
    # cotovelo: dois anéis, 2 cm antes e depois da junta; pulso: um anel 1,5 cm antes
    umero = r.data.bones[LADOS[lado]['umero']]
    ante = r.data.bones[LADOS[lado]['ante']]
    u0, u1 = AW @ umero.head_local, AW @ umero.tail_local
    a0, a1 = AW @ ante.head_local, AW @ ante.tail_local
    eixo_u = (u1 - u0).normalized()
    eixo_a = (a1 - a0).normalized()
    n = 0
    n += cortar_plano(bm, u1 - eixo_u * 0.022, eixo_u, 0.09, u0, u1)
    n += cortar_plano(bm, a0 + eixo_a * 0.022, eixo_a, 0.09, a0, a1)
    cortes['cotovelo'] = n
    cortes['pulso'] = cortar_plano(bm, a1 - eixo_a * 0.015, eixo_a, 0.06, a0, a1)
    bm.to_mesh(me)
    bm.free()
    me.update()
    print(f'ANEIS {lado}: arestas cortadas', cortes, '| vértices agora', len(me.vertices))


# ------------------------------------------------------------ pesos dos dedos
def pesar(lado, dedos):
    palma_g = corpo.vertex_groups[LADOS[lado]['palma']]
    todos_dedos = [g for g in corpo.vertex_groups if g.name.startswith('f') and g.name[1].isdigit()]
    for d in dedos:
        fr = FALANGES_POLEGAR if d['nome'] == 'Thumb' else FALANGES
        grupos = [corpo.vertex_groups[n] for n in d['ossos']]
        larg = 0.10  # a largura da mistura entre falanges (fração do dedo)
        # os vértices do dedo: os já atribuídos mais os novos dos cortes (pela mesma régua)
        for v in me.vertices:
            p = MW @ v.co
            rel = p - d['base']
            t = rel.dot(d['eixo']) / d['comp']
            perp = (rel - d['eixo'] * rel.dot(d['eixo'])).length
            if v.index not in d['idx'] and not (-0.02 < t < 1.08 and perp < 0.0135):
                continue
            if v.index not in d['idx']:
                # novo vértice de corte: só se não for de outro dedo
                outro = any(v.index in d2['idx'] for d2 in dedos if d2 is not d)
                if outro:
                    continue
            pesos = [0.0, 0.0, 0.0]
            for k in range(3):
                a, b = fr[k], fr[k + 1]
                pesos[k] = min(1.0, max(0.0, (t - (a - larg)) / larg)) * min(1.0, max(0.0, ((b + larg) - t) / larg))
            soma = sum(pesos)
            if soma <= 1e-6:
                continue
            pesos = [w / soma for w in pesos]
            resto_palma = max(0.0, 1.0 - min(1.0, (t + 0.06) / 0.14))  # a base do dedo ainda sente a palma
            for g in todos_dedos:
                g.remove([v.index])
            for g, w in zip(grupos, pesos):
                g.add([v.index], w * (1 - resto_palma), 'REPLACE')
            palma_g.add([v.index], resto_palma, 'REPLACE')
    print(f'PESOS {lado}: dedos pesados')


def principal():
    antes = len(me.vertices)
    for lado in ('L', 'R'):
        dedos, M = dedos_do_lado(lado)
        criar_ossos(lado, dedos, M)
        aneis(lado, dedos)
        pesar(lado, dedos)
    # normaliza os pesos de todos os vértices (até 4 influências já era a regra do modelo)
    bpy.ops.object.select_all(action='DESELECT')
    corpo.select_set(True)
    bpy.context.view_layer.objects.active = corpo
    bpy.ops.object.vertex_group_limit_total(limit=4)
    bpy.ops.object.vertex_group_normalize_all(lock_active=False)
    print('CLONE ossos agora', len(r.data.bones), '| vértices', antes, '->', len(me.vertices))
    if SALVAR:
        bpy.ops.wm.save_mainfile()
        print('SALVO', bpy.data.filepath)


principal()
