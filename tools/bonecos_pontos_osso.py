# B7, etapa 4, passo 4: os pontos das cadeias de ossos da roupa.
# Só marca ONDE vão as cadeias; os ossos em si (e os pesos) são da etapa 5.
#
# Cadeias, cada uma da raiz (presa ao corpo) até a ponta solta:
# - sobretudo do escolhido: as duas bordas da frente, os dois lados da barra,
#   atrás as duas abas (borda da fenda e meio da aba) e as mangas largas (por
#   baixo do antebraço, do cotovelo ao punho: é o pano que o vento levanta);
# - paletó do clone: as duas abas da frente, abaixo do segundo botão;
# - gravata do clone: do nó até a ponta.
#
# As bordas saem da malha de verdade: as arestas de borda (uma face só) da
# peça, fatia a fatia. Os pontos ficam como Empties no .blend (coleção
# "pontos-de-osso", filhos do esqueleto) e num JSON, no espaço do esqueleto.
#
#   D:/blender/blender.exe -b material/blender/b7-bonecos-etapa4.blend -P tools/bonecos_pontos_osso.py -- <pasta>

import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bonecos_materiais as M  # noqa: E402

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(RAIZ, 'material', 'bonecos', 'etapa4')
os.makedirs(SAIDA, exist_ok=True)

PONTOS_SOBRETUDO = 6  # 5 ossos por cadeia, da cintura (ou da fenda) à barra
PONTOS_ABA_PALETO = 4
PONTOS_GRAVATA = 5
PONTOS_MANGA = 4  # do cotovelo ao punho


def malha_mundo(objeto):
    """A peça no mundo: a árvore para os raios, as arestas de borda (uma face
    só) e a altura mais baixa."""
    bm = bmesh.new()
    bm.from_mesh(objeto.data)
    bm.transform(objeto.matrix_world)
    bm.normal_update()
    arestas = [(e.verts[0].co.copy(), e.verts[1].co.copy()) for e in bm.edges if e.is_boundary]
    baixo = min(v.co.z for v in bm.verts)
    arvore = BVHTree.FromBMesh(bm)
    bm.free()
    return arvore, arestas, baixo


def ponto_osso(esqueleto, corpo, osso):
    return esqueleto.matrix_world @ esqueleto.data.bones[osso].head_local


def ao_longo(z_alto, z_baixo, n):
    return [z_alto + (z_baixo - z_alto) * i / (n - 1) for i in range(n)]


def cortes(arestas, z):
    """Onde as arestas de borda cruzam a altura z. Depois de virar planos a
    borda tem poucos vértices; cruzar as arestas acha a borda em qualquer
    altura."""
    pontos = []
    for a, b in arestas:
        if (a.z - z) * (b.z - z) <= 0 and abs(a.z - b.z) > 1e-6:
            t = (z - a.z) / (b.z - a.z)
            pontos.append(a.lerp(b, t))
    return pontos


def recuar(p, centro, quanto):
    """Leva o ponto um pouco para dentro do pano (o osso fica no meio da
    espessura, não na pele de fora)."""
    d = Vector((p.x - centro.x, p.y - centro.y, 0))
    if d.length < 1e-6:
        return p
    return p - d.normalized() * quanto


def borda_mais_perto(arestas, z, centro, lado, frente, largura=0.3):
    """A borda de uma abertura: o corte, do lado pedido e na frente (ou atrás),
    mais perto do meio."""
    ps = [q for q in cortes(arestas, z)
          if (q.x - centro.x) * lado > 0.002 and ((q.y < centro.y) == frente) and abs(q.x - centro.x) < largura]
    return min(ps, key=lambda q: abs(q.x - centro.x)) if ps else None


def no_raio(arvore, centro, z, angulo):
    """O pano visto do centro, num ângulo (0 = frente, 90 = lado esquerdo,
    180 = costas): o acerto mais de fora."""
    direcao = Vector((math.sin(angulo), -math.cos(angulo), 0))
    origem = Vector((centro.x, centro.y, z)) + direcao * 0.6
    acerto = arvore.ray_cast(origem, -direcao, 0.6)[0]
    return acerto


def cadeias_sobretudo(esqueleto, corpo, sobretudo):
    arvore, arestas, baixo = malha_mundo(sobretudo)
    centro = ponto_osso(esqueleto, corpo, 'pelvis')
    cintura = ponto_osso(esqueleto, corpo, 'spine_01').z
    barra = baixo + 0.012
    # Onde a fenda começa: descendo da cintura, a primeira altura com borda
    # atrás, perto do meio.
    fenda = None
    z = cintura - 0.1
    while z > barra:
        if any(q.y > centro.y and abs(q.x - centro.x) < 0.04 for q in cortes(arestas, z)):
            fenda = z
            break
        z -= 0.005
    print('SOBRETUDO cintura %.3f fenda %s barra %.3f' % (cintura, fenda and round(fenda, 3), barra))
    cadeias = []
    for lado, nome in ((1, 'esq'), (-1, 'dir')):
        frente = [borda_mais_perto(arestas, z, centro, lado, True) for z in ao_longo(cintura - 0.02, barra, PONTOS_SOBRETUDO)]
        cadeias.append({'nome': f'sobretudo-frente-{nome}', 'pai': 'pelvis',
                        'pontos': [recuar(p, centro, 0.004) for p in frente if p]})
        lado_barra = [no_raio(arvore, centro, z, math.radians(90 * lado)) for z in ao_longo(cintura - 0.08, barra, PONTOS_SOBRETUDO)]
        cadeias.append({'nome': f'sobretudo-lado-{nome}', 'pai': 'pelvis',
                        'pontos': [recuar(p, centro, 0.004) for p in lado_barra if p]})
        if fenda:
            borda_fenda = [borda_mais_perto(arestas, z, centro, lado, False) for z in ao_longo(fenda - 0.005, barra, PONTOS_SOBRETUDO)]
            cadeias.append({'nome': f'sobretudo-aba-fenda-{nome}', 'pai': 'pelvis',
                            'pontos': [recuar(p, centro, 0.004) for p in borda_fenda if p]})
            meio_aba = [no_raio(arvore, centro, z, math.radians(180 - 50 * lado)) for z in ao_longo(fenda, barra, PONTOS_SOBRETUDO)]
            cadeias.append({'nome': f'sobretudo-aba-meio-{nome}', 'pai': 'pelvis',
                            'pontos': [recuar(p, centro, 0.004) for p in meio_aba if p]})
    return cadeias


def cadeias_mangas(esqueleto, corpo, sobretudo):
    """As mangas largas: por baixo do antebraço, do cotovelo até perto do
    punho (67% do antebraço; depois de virar planos a manga acaba antes do
    pulso). Cada
    ponto é onde um raio, saindo do eixo do braço para baixo, encontra a
    manga."""
    arvore, _, _ = malha_mundo(sobretudo)
    cadeias = []
    for lado, nome in (('l', 'esq'), ('r', 'dir')):
        cotovelo = ponto_osso(esqueleto, corpo, 'lowerarm_' + lado)
        pulso = ponto_osso(esqueleto, corpo, 'hand_' + lado)
        eixo = (pulso - cotovelo).normalized()
        baixo = Vector((0, 0, -1))
        baixo = (baixo - eixo * baixo.dot(eixo)).normalized()  # para baixo, em ângulo reto com o braço
        pontos = []
        for t in [0.05 + 0.62 * i / (PONTOS_MANGA - 1) for i in range(PONTOS_MANGA)]:
            centro = cotovelo.lerp(pulso, t)
            acerto = arvore.ray_cast(centro, baixo, 0.3)[0]
            if acerto:
                pontos.append(acerto - baixo * 0.004)
        cadeias.append({'nome': f'sobretudo-manga-{nome}', 'pai': 'lowerarm_' + lado, 'pontos': pontos})
    return cadeias


def cadeias_paleto(esqueleto, corpo, paleto):
    """As abas da frente do paletó: do botão de cima (o único fechado) até a
    barra, rente à borda da frente. É o pano que o vento abre. Onde as
    frentes se tocam não há borda; ali vale o pano 2 cm ao lado do meio."""
    arvore, arestas, baixo = malha_mundo(paleto)
    centro = ponto_osso(esqueleto, corpo, 'pelvis')
    cintura = ponto_osso(esqueleto, corpo, 'spine_01').z
    barra = baixo + 0.008
    botao = cintura + 0.015
    cadeias = []
    for lado, nome in ((1, 'esq'), (-1, 'dir')):
        pontos = [borda_mais_perto(arestas, z, centro, lado, True, 0.15) or no_raio(arvore, centro, z, math.radians(8 * lado))
                  for z in ao_longo(botao, barra, PONTOS_ABA_PALETO)]
        cadeias.append({'nome': f'paleto-aba-{nome}', 'pai': 'pelvis',
                        'pontos': [recuar(p, centro, 0.003) for p in pontos if p]})
    return cadeias


def cadeia_gravata(esqueleto, corpo, camisa):
    """A gravata: os pontos do meio dela (as faces de material 1), do nó à
    ponta."""
    m = camisa.data
    pescoco = ponto_osso(esqueleto, corpo, 'neck_01')
    # Só a frente: a gravata fica no peito, à frente do pescoço.
    pts = [q for q in (camisa.matrix_world @ m.vertices[i].co for p in m.polygons if p.material_index == 1 for i in p.vertices)
           if q.y < pescoco.y - 0.03]
    topo, fim = max(p.z for p in pts), min(p.z for p in pts)
    cadeia = []
    for z in ao_longo(topo - 0.01, fim + 0.005, PONTOS_GRAVATA):
        perto = sorted(pts, key=lambda q: abs(q.z - z))[:6]
        c = sum(perto, Vector()) / len(perto)
        cadeia.append(c)
    return [{'nome': 'gravata', 'pai': 'spine_03', 'pontos': cadeia}]


def gravar_empties(esqueleto, figura, cadeias, colecao):
    inv = esqueleto.matrix_world.inverted()
    saida = []
    for c in cadeias:
        pontos_locais = []
        for i, p in enumerate(c['pontos']):
            e = bpy.data.objects.new(f"{figura}-{c['nome']}-{i}", None)
            e.empty_display_type = 'SPHERE'
            e.empty_display_size = 0.012
            colecao.objects.link(e)
            e.parent = esqueleto
            e.location = inv @ p
            pontos_locais.append([round(x, 4) for x in (inv @ p)])
        saida.append({'figura': figura, 'nome': c['nome'], 'osso_pai': c['pai'], 'pontos': pontos_locais})
    return saida


def marcador(nome, cadeias, colecao, material):
    """Para a prévia: uma bolinha em cada ponto e um bastão entre eles."""
    bm = bmesh.new()
    for c in cadeias:
        ps = c['pontos']
        for p in ps:
            bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.011, matrix=Matrix.Translation(p))
        for a, b in zip(ps, ps[1:]):
            eixo = b - a
            meio = (a + b) / 2
            rot = eixo.to_track_quat('Z', 'Y').to_matrix().to_4x4()
            mat = Matrix.Translation(meio) @ rot
            bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.004, radius2=0.004, depth=eixo.length, matrix=mat)
    malha = bpy.data.meshes.new(nome)
    bm.to_mesh(malha)
    bm.free()
    objeto = bpy.data.objects.new(nome, malha)
    colecao.objects.link(objeto)
    objeto.data.materials.append(material)
    objeto.show_in_front = True
    return objeto


def material_marcador():
    m = bpy.data.materials.get('marcador') or bpy.data.materials.new('marcador')
    m.use_nodes = True
    a = m.node_tree
    a.nodes.clear()
    saida = a.nodes.new('ShaderNodeOutputMaterial')
    luz = a.nodes.new('ShaderNodeEmission')
    luz.inputs['Color'].default_value = (0.1, 1.0, 0.35, 1)  # o verde do site
    luz.inputs['Strength'].default_value = 3.0
    a.links.new(luz.outputs[0], saida.inputs[0])
    return m


def camera(alvo, direcao, distancia, lente=85):
    cam = bpy.data.objects.get('cam-roupa')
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


def principal():
    velha = bpy.data.collections.get('pontos-de-osso')
    if velha:
        for o in list(velha.objects):
            bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(velha)
    colecao = bpy.data.collections.new('pontos-de-osso')
    bpy.context.scene.collection.children.link(colecao)

    esc = bpy.data.objects['escolhido']
    esc_esq = bpy.data.objects['escolhido-esqueleto']
    clo = bpy.data.objects['clone']
    clo_esq = bpy.data.objects['clone-esqueleto']

    sobretudo = cadeias_sobretudo(esc_esq, esc, bpy.data.objects['escolhido-sobretudo'])
    sobretudo += cadeias_mangas(esc_esq, esc, bpy.data.objects['escolhido-sobretudo'])
    paleto = cadeias_paleto(clo_esq, clo, bpy.data.objects['clone-paleto'])
    gravata = cadeia_gravata(clo_esq, clo, bpy.data.objects['clone-camisa'])
    for c in sobretudo + paleto + gravata:
        print('CADEIA', c['nome'], len(c['pontos']), 'pontos')

    dados = gravar_empties(esc_esq, 'escolhido', sobretudo, colecao)
    dados += gravar_empties(clo_esq, 'clone', paleto + gravata, colecao)
    with open(os.path.join(SAIDA, 'pontos-de-osso.json'), 'w', encoding='utf-8') as f:
        json.dump({'espaco': 'esqueleto (game_engine do MPFB)', 'cadeias': dados}, f, ensure_ascii=False, indent=1)

    # Prévia com marcadores verdes (não ficam no .blend).
    temporaria = bpy.data.collections.new('marcadores')
    bpy.context.scene.collection.children.link(temporaria)
    verde = material_marcador()
    marcador('marcas-escolhido', sobretudo, temporaria, verde)
    marcador('marcas-clone', paleto + gravata, temporaria, verde)

    e = esc_esq.matrix_world.translation
    c = clo_esq.matrix_world.translation
    vistas = [
        ('escolhido-frente', e + Vector((0, 0, 0.75)), (0, -1, 0.15), 3.2),
        ('escolhido-costas', e + Vector((0, 0, 0.75)), (0.45, 1, 0.2), 3.2),
        ('escolhido-manga', e + Vector((0.45, -0.05, 1.2)), (0.25, -0.5, -1), 1.2),
        ('clone-frente', c + Vector((0, -0.05, 1.15)), (-0.3, -1, 0.1), 2.0),
    ]
    for nome, alvo, d, dist in vistas:
        figura = nome.split('-')[0]
        for o in bpy.data.objects:
            if o.type == 'MESH':
                o.hide_render = not (o.name.startswith(figura) or o.name.startswith('marcas-' + figura))
        M.luzes_de_chuva(alvo, dist * 0.7)
        camera(alvo, d, dist, lente=50)
        renderizar(os.path.join(SAIDA, f'ossos-{nome}.png'), 900, 1100)

    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.hide_render = False
    for o in list(temporaria.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(temporaria)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, 'material', 'blender', 'b7-bonecos-etapa4.blend'))


principal()
