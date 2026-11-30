# B7, etapa 4, passo 2: a roupa do escolhido, facetada como a do clone.
# Camiseta, calça e sapatos por baixo; por cima o sobretudo: tronco e mangas
# largas a partir do corpo, gola alta, frente aberta e a saia até o tornozelo,
# aberta atrás em duas abas. A saia cai por simulação de tecido (parada, sem
# vento) e só depois vira planos.
#
# Usa as ferramentas de tools/bonecos_roupa.py e roda depois dele, sobre o
# arquivo que ele grava (o clone já vestido):
#   D:/blender/blender.exe -b material/blender/b7-bonecos-etapa4.blend -P tools/bonecos_roupa_escolhido.py -- <pasta>

import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bonecos_roupa as R  # noqa: E402

NOME = 'escolhido'
R.NOME = NOME
R.ANGULO = 6  # o escolhido é mais "gente" que o clone: planos um pouco menores
SAIDA = R.SAIDA

FOLGA = {'sobretudo': 0.03, 'saia': 0.035, 'camiseta': 0.007, 'calca': 0.015}
ALISAR = {'sobretudo': 30, 'camiseta': 12, 'calca': 18}
TRIANGULOS = {'sobretudo': 1500, 'saia': 1300, 'camiseta': 500, 'calca': 650, 'sapatos': 300}
MANGA_LARGA = 0.03  # quanto a manga do sobretudo abre a mais até o punho
# A saia: anéis a cada 2 cm, 32 colunas por aba; abre 1,2 mm por anel (o "A");
# a frente fica aberta (8 cm para cada lado no alto, como o tronco, e 11 cm na
# barra) e atrás a fenda começa 10 cm abaixo da virilha.
SAIA = {'passo': 0.02, 'colunas': 32, 'abrir': 0.0012, 'frente': (0.08, 0.11), 'fenda': 1.2}
TECIDO = {'quadros': 40, 'massa': 0.6, 'rigidez': 15, 'dobra': 5}

CORES = {
    'sobretudo': (0.025, 0.025, 0.028),
    'camiseta': (0.09, 0.09, 0.095),
    'calca': (0.04, 0.04, 0.045),
}


def base(d):
    return d.rsplit('_', 1)[0] if d.endswith(('_l', '_r')) else d


def ao_longo(co, a, b):
    """Onde o ponto cai no segmento a-b (0 em a, 1 em b)."""
    return (co - a).dot(b - a) / (b - a).length_squared


def regioes(corpo, dominante, medida):
    sobretudo, camiseta, calca, sapatos = set(), set(), set(), set()
    for v in corpo.data.vertices:
        d, co = dominante[v.index], v.co
        b = base(d)
        lado = d[-1] if d.endswith(('_l', '_r')) else ''
        if b == 'lowerarm':
            # A manga do sobretudo vai até quase o pulso.
            if ao_longo(co, medida['cotovelo_' + lado], medida['pulso_' + lado]) < 0.92:
                sobretudo.add(v.index)
        elif b == 'upperarm':
            sobretudo.add(v.index)
            # A manga curta da camiseta: até 45% do braço.
            if ao_longo(co, medida['ombro_' + lado], medida['cotovelo_' + lado]) < 0.45:
                camiseta.add(v.index)
        elif b in ('spine_02', 'spine_03', 'clavicle'):
            sobretudo.add(v.index)
            camiseta.add(v.index)
        elif b in ('spine_01', 'pelvis'):
            if co.z > medida['cintura'] - 0.02:
                sobretudo.add(v.index)
            if co.z > medida['cintura_calca'] - 0.05:
                camiseta.add(v.index)
        if b in ('pelvis', 'spine_01', 'thigh', 'calf') and medida['bainha'] < co.z < medida['cintura_calca']:
            calca.add(v.index)
        if b in ('foot', 'ball') or (b == 'calf' and co.z < medida['bainha'] + 0.03):
            sapatos.add(v.index)
    return {'sobretudo': sobretudo, 'camiseta': camiseta, 'calca': calca, 'sapatos': sapatos}


def mangas_largas(objeto, corpo, dominante, medida):
    """Abre as mangas do sobretudo: cada ponto do antebraço se afasta do eixo
    do braço, mais perto do punho."""
    kd = R.KDTree(len(corpo.data.vertices))
    for v in corpo.data.vertices:
        kd.insert(v.co, v.index)
    kd.balance()
    for v in objeto.data.vertices:
        d = dominante[kd.find(v.co)[1]]
        if base(d) not in ('lowerarm', 'upperarm') or not d.endswith(('_l', '_r')):
            continue
        lado = d[-1]
        a, b = medida['cotovelo_' + lado], medida['pulso_' + lado]
        t = ao_longo(v.co, a, b)
        if t <= 0:
            continue
        eixo = a + (b - a) * min(t, 1.0)
        fora = v.co - eixo
        if fora.length < 1e-6:
            continue
        v.co += fora.normalized() * MANGA_LARGA * min(t, 1.0)
    objeto.data.update()


def saia(corpo, esqueleto, dominante, medida, tronco):
    """A saia do sobretudo: anéis da cintura até o tornozelo, cada um por fora
    das pernas e nunca mais estreito que o de cima (o pano cai, não entra).
    Frente aberta; atrás, abaixo da fenda, duas abas separadas. No alto ela
    começa por cima da barra do tronco (`tronco`, o sobretudo já recortado),
    rente a ele, para a emenda não fazer degrau."""
    bvh_tronco = R.bvh_do_objeto(tronco)
    vs = corpo.data.vertices
    pernas = R.Fatias([v.co for v in vs if base(dominante[v.index]) in ('pelvis', 'spine_01', 'thigh', 'calf', 'foot', 'ball')])
    z_topo = medida['cintura'] + 0.04
    z_fim = medida['tornozelo'] + 0.07
    z_fenda = medida['virilha'] - 0.10

    def casco_em(z):
        k = round(z / pernas.passo)
        for dk in (0, -1, 1, -2, 2):
            if k + dk in pernas.cascos:
                return pernas.cascos[k + dk]
        return None

    _, centro = casco_em(z_topo)
    aneis = []
    z = z_topo
    while z > z_fim:
        aneis.append(z)
        z -= SAIA['passo']
    n = SAIA['colunas']
    w0, w1 = SAIA['frente']
    fenda = math.radians(SAIA['fenda'])

    def angulos(z):
        u = (z_topo - z) / (z_topo - z_fim)
        # O meio ângulo da abertura sai da largura dela e do raio na frente.
        casco = casco_em(z)
        frente = (R.ate_o_casco(casco[0], centro, (0.0, -1.0)) or 0.12) + FOLGA['saia'] if casco else 0.15
        g = math.asin(min(0.9, (w0 + (w1 - w0) * u) / frente))
        v = fenda if z < z_fenda else 0.0
        esquerda = [g + (math.pi - v - g) * i / n for i in range(n + 1)]
        direita = [math.pi + v + (math.pi - v - g) * i / n for i in range(n + 1)]
        return esquerda + direita

    pontos, indice = [], {}
    raio_antes = None
    for j, z in enumerate(aneis):
        casco = casco_em(z)
        raios = []
        for i, a in enumerate(angulos(z)):
            direcao = (math.sin(a), -math.cos(a))
            r = 0.0
            if casco:
                borda = R.ate_o_casco(casco[0], centro, direcao)
                r = (borda or 0.0) + FOLGA['saia']
            if raio_antes:
                r = max(r, raio_antes[i] + SAIA['abrir'])
            # Onde o tronco ainda desce, a saia fica rente por fora dele.
            acerto = bvh_tronco.ray_cast(Vector((centro[0], centro[1], z)), Vector((direcao[0], direcao[1], 0)), 1.0)[0]
            if acerto is not None:
                r = max(r, (Vector((acerto.x, acerto.y)) - Vector(centro)).length + 0.003)
            raios.append(r)
            p = Vector((centro[0] + direcao[0] * r, centro[1] + direcao[1] * r, z))
            # Acima da fenda as duas abas são o mesmo pano: o último ponto da
            # aba esquerda e o primeiro da direita viram um só.
            if i == n + 1 and z >= z_fenda:
                indice[(j, i)] = indice[(j, n)]
                continue
            indice[(j, i)] = len(pontos)
            pontos.append(p)
        raio_antes = raios
    faces = []
    for j in range(len(aneis) - 1):
        for aba in (0, n + 1):
            for i in range(aba, aba + n):
                faces.append((indice[(j, i)], indice[(j, i + 1)], indice[(j + 1, i + 1)], indice[(j + 1, i)]))
    objeto = R.novo_objeto('saia', corpo, esqueleto)
    R.juntar_geometria(objeto, pontos, faces, pesos_de=corpo)
    # As faces para fora (o centro da saia fica dentro).
    bm = bmesh.new()
    bm.from_mesh(objeto.data)
    bm.normal_update()
    c = Vector((centro[0], centro[1], 0))
    para_dentro = sum(f.normal.dot(Vector((f.calc_center_median().x, f.calc_center_median().y, 0)) - c) for f in bm.faces)
    if para_dentro < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(objeto.data)
    bm.free()
    # O alto da saia fica preso (é onde ela pende do tronco).
    prender = objeto.vertex_groups.new(name='prender')
    prender.add([v.index for v in objeto.data.vertices if v.co.z > medida['cintura'] - 0.03], 1.0, 'REPLACE')
    print('SAIA', len(aneis), 'aneis', len(objeto.data.vertices), 'pontos')
    return objeto


def cair_o_pano(saia_obj, corpo):
    """Simulação de tecido parada: a saia pesa, cai e dobra sobre as pernas."""
    cena = bpy.context.scene
    colisao = corpo.modifiers.new('colisao', 'COLLISION')
    corpo.collision.thickness_outer = 0.008
    corpo.collision.cloth_friction = 5
    pano = saia_obj.modifiers.new('pano', 'CLOTH')
    s = pano.settings
    s.quality = 6
    s.mass = TECIDO['massa']
    s.tension_stiffness = s.compression_stiffness = TECIDO['rigidez']
    s.shear_stiffness = TECIDO['rigidez']
    s.bending_stiffness = TECIDO['dobra']
    s.air_damping = 2.0
    s.vertex_group_mass = 'prender'
    pano.collision_settings.distance_min = 0.006
    pano.collision_settings.use_self_collision = False
    pano.point_cache.frame_start = 1
    pano.point_cache.frame_end = TECIDO['quadros']
    cena.frame_start = 1
    antes = [v.co.copy() for v in saia_obj.data.vertices]
    for f in range(1, TECIDO['quadros'] + 1):
        cena.frame_set(f)
    for o in bpy.context.selected_objects:
        o.select_set(False)
    saia_obj.select_set(True)
    bpy.context.view_layer.objects.active = saia_obj
    bpy.ops.object.modifier_apply(modifier=pano.name)
    movido = [(v.co - a).length for v, a in zip(saia_obj.data.vertices, antes)]
    print('PANO movido: medio %.3f m, maximo %.3f m' % (sum(movido) / len(movido), max(movido)))
    corpo.modifiers.remove(colisao)
    cena.frame_set(1)
    saia_obj.vertex_groups.remove(saia_obj.vertex_groups['prender'])


def gola_alta(objeto, corpo, dominante, medida):
    """A gola alta do sobretudo: um anel em pé em volta do pescoço, afastado
    dele, mais alto atrás e aberto na frente."""
    alto = medida['gola'] + 0.04
    pescoco = [v.co for v in corpo.data.vertices if dominante[v.index] == 'neck_01' and abs(v.co.z - alto) < 0.012]
    cx = sum(p.x for p in pescoco) / len(pescoco)
    cy = sum(p.y for p in pescoco) / len(pescoco)
    rx = max(abs(p.x - cx) for p in pescoco)
    ry = max(abs(p.y - cy) for p in pescoco)
    baixo, cima = [], []
    passos = 16
    for i in range(passos + 1):
        a = math.radians(28) + (math.tau - math.radians(56)) * i / passos
        frente = (1 + math.cos(a)) / 2
        s, c = math.sin(a), -math.cos(a)
        baixo.append(Vector((cx + s * (rx + 0.03), cy + c * (ry + 0.035), medida['gola'] - 0.02 - 0.02 * frente)))
        cima.append(Vector((cx + s * (rx + 0.045), cy + c * (ry + 0.05), medida['gola'] + 0.10 - 0.035 * frente)))
    pontos, faces = R.faixa(baixo, cima)
    R.juntar_geometria(objeto, pontos, faces, espessura=0.006, pesos_de=corpo)


def gola_camiseta(camiseta, corpo, dominante, medida):
    """A gola redonda da camiseta: uma faixa baixa e justa em volta da base
    do pescoço, que fecha a borda recortada da casca."""
    alto = medida['gola'] + 0.01
    pescoco = [v.co for v in corpo.data.vertices if dominante[v.index] == 'neck_01' and abs(v.co.z - alto) < 0.012]
    cx = sum(p.x for p in pescoco) / len(pescoco)
    cy = sum(p.y for p in pescoco) / len(pescoco)
    rx = max(abs(p.x - cx) for p in pescoco)
    ry = max(abs(p.y - cy) for p in pescoco)
    baixo, cima = [], []
    passos = 20
    for i in range(passos + 1):
        a = math.tau * i / passos
        frente = (1 + math.cos(a)) / 2
        s, c = math.sin(a), -math.cos(a)
        # Mais baixa na frente (a gola desce sobre o peito) e um pouco aberta.
        baixo.append(Vector((cx + s * (rx + 0.022), cy + c * (ry + 0.02), medida['gola'] - 0.035 - 0.03 * frente)))
        cima.append(Vector((cx + s * (rx + 0.008), cy + c * (ry + 0.006), medida['gola'] - 0.012 - 0.03 * frente)))
    pontos, faces = R.faixa(baixo, cima)
    R.juntar_geometria(camiseta, pontos, faces, espessura=0.004, pesos_de=corpo)


def por_fora(objeto, outro, z_max, folga=0.004):
    """Os pontos do objeto abaixo de z_max passam por fora do outro (a
    camiseta solta por cima da calça, não enfiada nela)."""
    bvh = R.bvh_do_objeto(outro)
    for v in objeto.data.vertices:
        if v.co.z > z_max:
            continue
        perto, normal, _, distancia = bvh.find_nearest(v.co, 0.05)
        if perto is None:
            continue
        if (v.co - perto).dot(normal) < 0 or distancia < folga:
            v.co = perto + normal * folga
    objeto.data.update()


def juntar(alvo, outro):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    outro.select_set(True)
    alvo.select_set(True)
    bpy.context.view_layer.objects.active = alvo
    bpy.ops.object.join()


def principal():
    corpo = bpy.data.objects[NOME]
    esqueleto = bpy.data.objects[NOME + '-esqueleto']
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.hide_render = o.name.startswith('clone')

    medida = R.medidas(corpo, esqueleto)
    medida['cintura'] = R.ponto(esqueleto, corpo, 'spine_01').z
    for lado in 'lr':
        medida['ombro_' + lado] = R.ponto(esqueleto, corpo, 'upperarm_' + lado)
    dominante = R.ossos_dominantes(corpo, esqueleto)
    regiao = regioes(corpo, dominante, medida)
    vs = corpo.data.vertices

    # Caimento do tronco (como no clone): o pano passa por fora das fatias e,
    # do peito para baixo, a frente cai reta.
    tronco_ossos = ('spine_01', 'spine_02', 'spine_03', 'pelvis', 'thigh')
    frente_tronco = [v.co for v in vs if base(dominante[v.index]) in ('spine_02', 'spine_03')
                     and medida['gola'] - 0.3 < v.co.z < medida['gola'] - 0.06 and abs(v.co.x) < 0.12]
    peito_z = round(min(frente_tronco, key=lambda c: c.y).z, 2)
    zh = medida['cintura'] - 0.02
    pontos_tronco = [v.co for v in vs if base(dominante[v.index]) in tronco_ossos and v.co.z > medida['virilha'] - 0.05]
    caido = R.Fatias(pontos_tronco, cair=(peito_z, zh - 0.03, lambda z: (0.7, 0.95)), so_frente=True)
    justo = R.Fatias(pontos_tronco)

    def forma_sobretudo(d, co):
        return caido if base(d) in tronco_ossos and co.z < medida['gola'] - 0.04 else None

    def forma_camiseta(d, co):
        return justo if base(d) in tronco_ossos and co.z < medida['gola'] - 0.04 else None

    joelho = medida['joelho']
    pernas = {lado: R.Fatias([v.co for v in vs if dominante[v.index] in ('thigh_' + lado, 'calf_' + lado) and v.co.z < medida['virilha'] + 0.02],
                             cair=(joelho, 0.0, lambda z: (0.97, 0.97)))
              for lado in 'lr'}
    quadril = R.Fatias([v.co for v in vs if base(dominante[v.index]) in ('pelvis', 'spine_01', 'thigh') and v.co.z > medida['virilha'] - 0.01])

    def forma_calca(d, co):
        if co.z > medida['virilha'] + 0.01:
            return quadril
        if d.endswith(('_l', '_r')) and base(d) in ('thigh', 'calf'):
            return pernas[d[-1]]
        return None

    calca = R.casca(corpo, 'calca', regiao['calca'], FOLGA['calca'], ALISAR['calca'], forma=forma_calca, dominante=dominante)
    camiseta = R.casca(corpo, 'camiseta', regiao['camiseta'], FOLGA['camiseta'], ALISAR['camiseta'], forma=forma_camiseta, dominante=dominante)
    por_fora(camiseta, calca, medida['cintura_calca'] + 0.02)
    sapatos_obj = R.sapatos(corpo, esqueleto, regiao['sapatos'])
    sobretudo = R.casca(corpo, 'sobretudo', regiao['sobretudo'], FOLGA['sobretudo'], ALISAR['sobretudo'], forma=forma_sobretudo, dominante=dominante)
    mangas_largas(sobretudo, corpo, dominante, medida)

    # A frente aberta do sobretudo: 6 cm para cada lado no pescoço, 8 cm na
    # cintura (a saia continua a abertura).
    zg, zc = medida['gola'] + 0.05, medida['cintura'] - 0.05

    def aberto(x, z):
        return zc < z < zg and abs(x) < 0.06 + 0.02 * (zg - z) / (zg - zc)

    R.recortar(sobretudo, [(0.06, zg, 0.08, zc), (-0.06, zg, -0.08, zc)], aberto)

    saia_obj = saia(corpo, esqueleto, dominante, medida, sobretudo)
    cair_o_pano(saia_obj, corpo)

    R.facetar(camiseta, TRIANGULOS['camiseta'])
    R.facetar(calca, TRIANGULOS['calca'])
    R.facetar(sapatos_obj, TRIANGULOS['sapatos'])
    R.facetar(sobretudo, TRIANGULOS['sobretudo'])
    R.facetar(saia_obj, TRIANGULOS['saia'])
    gola_alta(sobretudo, corpo, dominante, medida)
    gola_camiseta(camiseta, corpo, dominante, medida)
    juntar(sobretudo, saia_obj)

    # A pele perto da gola fica: sem ela, a base do pescoço abre um buraco.
    cobertos = regiao['sobretudo'] | regiao['camiseta'] | regiao['calca'] | regiao['sapatos']
    cobertos = {i for i in cobertos if vs[i].co.z < medida['gola'] - 0.06 or abs(vs[i].co.x) > 0.12}
    R.esconder_pele(corpo, cobertos)

    # Materiais de prévia (os de verdade, molhado e seco, são o passo 3).
    R.vestir(sobretudo, R.material('sobretudo', CORES['sobretudo'], 0.45))
    R.vestir(camiseta, R.material('camiseta', CORES['camiseta'], 0.8))
    R.vestir(calca, R.material('calca-escolhido', CORES['calca'], 0.7))
    R.vestir(sapatos_obj, R.material('sapato', (0.02, 0.02, 0.02), 0.35))
    for objeto in (sobretudo, camiseta, calca, sapatos_obj):
        for p in objeto.data.polygons:
            p.use_smooth = False

    pecas = [corpo, sobretudo, camiseta, calca, sapatos_obj]
    total = 0
    linhas = []
    for objeto in pecas:
        tri = sum(len(p.vertices) - 2 for p in objeto.data.polygons)
        total += tri
        linhas.append(f'{objeto.name}: {tri} triangulos')
    linhas.append(f'total: {total} triangulos')
    print('\n'.join(linhas))

    bpy.context.view_layer.update()
    centro = esqueleto.matrix_world @ Vector((0, 0, 0.92))
    R.luzes(centro, 2.4)
    for vista, d in (('frente', (0, -1, 0.08)), ('tres-quartos', (-0.75, -0.75, 0.12)),
                     ('lado', (-1, 0, 0.08)), ('costas', (0.3, 1, 0.12))):
        R.camera(centro, d, 6.0, lente=50)
        R.renderizar(os.path.join(SAIDA, f'escolhido-{vista}.png'), 700, 1000)
    peito = esqueleto.matrix_world @ Vector((0, -0.05, 1.4))
    R.luzes(peito, 1.0)
    R.camera(peito, (-0.55, -1, 0.15), 1.1)
    R.renderizar(os.path.join(SAIDA, 'escolhido-peito.png'), 900, 900)
    fenda = esqueleto.matrix_world @ Vector((0, 0.1, 0.6))
    R.luzes(fenda, 1.4)
    R.camera(fenda, (0.5, 1, 0.1), 1.8)
    R.renderizar(os.path.join(SAIDA, 'escolhido-abas.png'), 900, 900)

    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(R.RAIZ, 'material', 'blender', 'b7-bonecos-etapa4.blend'))
    with open(os.path.join(SAIDA, 'resumo-escolhido.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(linhas) + '\n')


principal()
