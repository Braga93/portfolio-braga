# Pílulas, a medida nova (docs/portfolio/pilulas/Roteiro da entrada.md, "Revisão da seção", 2026-12-21): o que se
# assa do gigante antes de ele ir para o site. Quem chama é tools/gigante_exportar.py; nada aqui salva o
# .blend. No site, as luzes não fazem sombra: sem isto os dedos não escurecem entre si e o queixo some
# no pescoço.
#
# - sombras(): a sombra própria, em cada ponto, na cor "_AO" (de 0, tapado, a 1, aberto):
#     na mão, os quatro canais são a mão em quatro aberturas (fechada, 1/3, 2/3 e aberta);
#     na cabeça, o vermelho é a sombra própria e o verde, o quanto uma luz do alto, a 45°, chega ali
#     (a sombra da mandíbula no pescoço); nos óculos, tudo 1.
# - vincos(): as coordenadas de textura da mão direita e, com mapa=1, o relevo fino da mão aberta aprovada (a
#   escaneada, "Mao.R") lido em cada ponto da textura, em material/pilulas/modelo/vincos.npy. Quem faz
#   dele a imagem do site é tools/gigante_vincos.py. Leva cerca de um minuto; só precisa ser refeito se a
#   malha da mão mudar.
import os

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.interpolate import poly_3d_calc

RAIOS = 96                                    # por ponto, sempre os mesmos (sorteio fixo)
ALCANCE_MAO, ALCANCE_CABECA = 0.06, 0.09      # até onde outra parte faz sombra, em metros
LADO_DO_MAPA = 1024
_sorteio = np.random.default_rng(3)
_u, _v = _sorteio.random(RAIOS), _sorteio.random(RAIOS)
_MEIA_ESFERA = np.stack([np.sqrt(_u) * np.cos(2 * np.pi * _v), np.sqrt(_u) * np.sin(2 * np.pi * _v), np.sqrt(1 - _u)], 1)


def _unitario(n):
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def _no_mundo(ob):
    """Os pontos, as normais e as faces da malha pronta (com modificadores e formas), no mundo."""
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = e.to_mesh()
    n = len(me.vertices)
    co, no = np.empty(n * 3), np.empty(n * 3)
    me.vertices.foreach_get('co', co)
    me.vertices.foreach_get('normal', no)
    faces = [tuple(p.vertices) for p in me.polygons]
    e.to_mesh_clear()
    m = np.array(ob.matrix_world)
    return co.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3], _unitario(no.reshape(-1, 3) @ m[:3, :3].T), faces


def _arvore(partes):
    pontos, faces = [], []
    for P, _, F in partes:
        faces += [tuple(i + len(pontos) for i in f) for f in F]
        pontos += [tuple(p) for p in P]
    return BVHTree.FromPolygons(pontos, faces)


def _oclusao(P, N, arvore, alcance):
    """1 menos a parte do céu (pesada pelo cosseno) tapada até "alcance"; de longe, tapa a metade."""
    aberto = np.empty(len(P))
    for k in range(len(P)):
        n = N[k]
        t = np.cross(n, [0.0, 0.0, 1.0] if abs(n[2]) < 0.9 else [1.0, 0.0, 0.0])
        t /= np.linalg.norm(t)
        raios = _MEIA_ESFERA @ np.stack([t, np.cross(n, t), n])
        de = Vector(P[k] + n * 4e-4)
        tapado = 0.0
        for r in raios:
            bateu = arvore.ray_cast(de, Vector(r), alcance)
            if bateu[0] is not None:
                tapado += 1 - 0.5 * bateu[3] / alcance
        aberto[k] = 1 - tapado / RAIOS
    return aberto


def _guardar(ob, cores):
    me = ob.data
    if '_AO' in me.attributes:
        me.attributes.remove(me.attributes['_AO'])
    me.attributes.new('_AO', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', cores.astype(np.float32).ravel())


def sombras(da_cabeca):
    """Grava "_AO" nos punhos e nas peças da cabeça (a lista de objetos), com a cena no último quadro."""
    punho = bpy.data.objects['Punho.R']
    me = punho.data
    formas = me.shape_keys.key_blocks
    me.calc_loop_triangles()
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get('vertices', tri)
    tri = tri.reshape(-1, 3)
    faces = [tuple(int(i) for i in f) for f in tri]
    ultima, canais = len(formas) - 1, []
    for k in (0, round(ultima / 3), round(2 * ultima / 3), ultima):
        P = np.empty(len(me.vertices) * 3)
        formas[k].data.foreach_get('co', P)
        P = P.reshape(-1, 3)
        a, b, c = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]
        N = np.zeros_like(P)
        for i in range(3):
            np.add.at(N, tri[:, i], np.cross(b - a, c - a))
        canais.append(_oclusao(P, _unitario(N), BVHTree.FromPolygons([tuple(p) for p in P], faces), ALCANCE_MAO))
    for lado in 'RL':                         # a esquerda é a direita espelhada: a mesma sombra, ponto a ponto
        _guardar(bpy.data.objects[f'Punho.{lado}'], np.stack(canais, 1))

    bpy.context.scene.frame_set(bpy.context.scene.frame_end)
    bpy.context.view_layer.update()
    prontas = {o.name: _no_mundo(o) for o in da_cabeca}
    arvore = _arvore(prontas.values())
    arm = bpy.data.objects['Gigante']
    giro = np.array(arm.matrix_world @ arm.pose.bones['cabeca'].matrix @ arm.data.bones['cabeca'].matrix_local.inverted())[:3, :3]
    centro = giro @ np.array([0.0, -np.cos(np.radians(45)), np.sin(np.radians(45))])   # da frente e do alto
    t = np.cross(centro, [1.0, 0.0, 0.0])
    t /= np.linalg.norm(t)
    b = np.cross(centro, t)
    cone = []
    for i in range(48):                       # um cone de 22° em volta dele: a sombra sai macia
        r, a = np.tan(np.radians(22)) * np.sqrt((i + 0.5) / 48), i * 2.39996
        d = centro + t * r * np.cos(a) + b * r * np.sin(a)
        cone.append(d / np.linalg.norm(d))
    for o in da_cabeca:
        P, N, _ = prontas[o.name]
        cores = np.ones((len(P), 4))
        if not o.name.startswith('Oculos'):
            cores[:, 0] = _oclusao(P, N, arvore, ALCANCE_CABECA)
            for k in range(len(P)):
                de = Vector(P[k] + N[k] * 5e-4)
                cores[k, 1] = sum(1 for d in cone if N[k] @ d > 0 and arvore.ray_cast(de, Vector(d), 0.4)[0] is None) / len(cone)
        _guardar(o, cores)
    return dict(mao=[round(float(c.mean()), 3) for c in canais])


def vincos(pasta, mapa=False):
    """Abre a malha da mão numa textura (as mesmas coordenadas nas duas) e, com mapa, lê nela o relevo."""
    cena = bpy.context.scene
    cena.frame_set(cena.frame_end)
    bpy.context.view_layer.update()
    V, _, F = _no_mundo(bpy.data.objects['Punho.R'])
    me = bpy.data.meshes.new('abrir')
    me.from_pydata(V.tolist(), [], F)
    ob = bpy.data.objects.new('abrir', me)
    cena.collection.objects.link(ob)
    for o in bpy.context.selected_objects:
        o.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.006)
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(me.loops) * 2)
    me.uv_layers.active.data.foreach_get('uv', uv)
    d = bpy.data.objects['Punho.R'].data      # só na direita: no site a esquerda é a mesma malha, espelhada
    while d.uv_layers:
        d.uv_layers.remove(d.uv_layers[0])
    d.uv_layers.new(name='UVMap').data.foreach_set('uv', uv.astype(np.float32))
    if mapa:
        np.save(os.path.join(pasta, 'vincos.npy'), _relevo(me, V, uv.reshape(-1, 2)))
    bpy.data.objects.remove(ob)


def _relevo(me, V, uv):
    """Quanto a pele da mão aprovada fica acima dela mesma alisada, em mm (três larguras), e a distância
    até ela, em cada ponto da textura; NaN onde não há mão."""
    P, N, faces = _no_mundo(bpy.data.objects['Mao.R'])
    arestas = np.array(list({(min(a, b), max(a, b)) for f in faces for a, b in zip(f, f[1:] + f[:1])}))
    grau = np.bincount(arestas.ravel(), minlength=len(P)).astype(float)[:, None]

    def alisa(x, vezes):
        for _ in range(vezes):
            s = np.zeros_like(x)
            np.add.at(s, arestas[:, 0], x[arestas[:, 1]])
            np.add.at(s, arestas[:, 1], x[arestas[:, 0]])
            x = 0.5 * x + 0.5 * s / grau
        return x

    alturas = np.stack([((P - alisa(P, k)) * N).sum(1) * 1000 for k in (30, 90, 240)], 1)
    arvore = BVHTree.FromPolygons([tuple(p) for p in P], faces)
    L = LADO_DO_MAPA
    img = np.full((L, L, 4), np.nan, np.float32)
    for p in me.polygons:
        ids, vs = list(p.loop_indices), list(p.vertices)
        for j in range(1, len(ids) - 1):
            a, b, c = uv[[ids[0], ids[j], ids[j + 1]]] * L
            v = V[[vs[0], vs[j], vs[j + 1]]]
            area = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(area) < 1e-9:
                continue
            de, ate = np.floor(np.minimum(np.minimum(a, b), c)).astype(int), np.ceil(np.maximum(np.maximum(a, b), c)).astype(int)
            for y in range(max(de[1], 0), min(ate[1] + 1, L)):
                for x in range(max(de[0], 0), min(ate[0] + 1, L)):
                    w0 = ((b[1] - c[1]) * (x + 0.5 - c[0]) + (c[0] - b[0]) * (y + 0.5 - c[1])) / area
                    w1 = ((c[1] - a[1]) * (x + 0.5 - c[0]) + (a[0] - c[0]) * (y + 0.5 - c[1])) / area
                    w2 = 1 - w0 - w1
                    if min(w0, w1, w2) < -0.02:
                        continue
                    onde, _, i, longe = arvore.find_nearest(Vector(w0 * v[0] + w1 * v[1] + w2 * v[2]), 0.012)
                    if onde is None:
                        img[y, x] = (0, 0, 0, 9)
                        continue
                    f = faces[i]
                    img[y, x] = [*(np.array(poly_3d_calc([Vector(P[k]) for k in f], onde)) @ alturas[list(f)]), longe * 1000]
    return img
