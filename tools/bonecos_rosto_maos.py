# B7, etapa 3: o rosto por planos e as mãos dos bonecos, sobre os corpos base
# da etapa 2 (material/blender/b7-bonecos-corpo-base.blend).
#
# Rosto: sem olhos nem boca desenhados. Primeiro as pálpebras, os lábios e as
# narinas são alisados; depois a malha da cabeça é reduzida (colapso de
# arestas, que guarda mais faces onde a forma curva mais: nariz, órbitas,
# queixo) e as faces quase no mesmo plano são fundidas, como a cabeça de
# planos de John Asaro. O escolhido tem mais planos e é assimétrico (é gente);
# o clone tem menos, maiores e simétricos (é máquina), num meio-termo (não
# chega a ser um bloco).
#
# Mãos: facetadas do mesmo jeito (decisão do Braga), e posadas pelo
# esqueleto (dedos com três juntas): aberta, garra (os estudos de mão de
# Rodin), punho, apontando e agarrando.
#
#   D:/blender/blender.exe -b material/blender/b7-bonecos-corpo-base.blend -P tools/bonecos_rosto_maos.py -- <pasta>

import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(RAIZ, 'material', 'bonecos', 'etapa3')
os.makedirs(SAIDA, exist_ok=True)

# triangulos: quantos sobram na cabeça (e em cada mão) depois da redução;
# angulo: até quantos graus duas faces vizinhas se fundem num plano só.
ROSTO = {
    'escolhido': {'triangulos': 540, 'maos': 360, 'angulo': 6, 'simetria': False},
    'clone': {'triangulos': 440, 'maos': 300, 'angulo': 8, 'simetria': True},
}
# Textura leve da pele, só no rosto e nas mãos (procedural; para o site ela
# será assada numa imagem na etapa 6). poros: escala do ruído fino (por metro)
# e força do relevo; ondas: variação larga de brilho e de tom. O escolhido tem
# poros mais abertos e irregulares; o clone, mais finos, quase lisos, e um
# brilho uniforme (pele de máquina).
PELE = {
    'escolhido': {'poros': (700, 0.3), 'ondas': (55, 0.14), 'aspereza': (0.45, 0.75)},
    'clone': {'poros': (1400, 0.2), 'ondas': (30, 0.04), 'aspereza': (0.38, 0.46)},
}

# Os grupos de peso que formam a mão (a palma e os dedos), de cada lado.
OSSOS_MAO = ['hand'] + [f'{d}_0{j}' for d in ['thumb', 'index', 'middle', 'ring', 'pinky'] for j in (1, 2, 3)]
ALISAR = {'olhos': (0.034, 100), 'boca': (0.016, 30), 'orelhas': 25}  # raio, passos

# Poses das mãos, em graus: por dedo, a dobra das três juntas; "abre"
# afasta o dedo dos vizinhos; o polegar tem dobra e "opoe" (vai para a palma);
# "pulso" dobra a mão.
DEDOS = ['index', 'middle', 'ring', 'pinky']
POSES = {
    'aberta': {'dobra': {d: (5, 5, 3) for d in DEDOS}, 'abre': 10, 'polegar': (0, 5, 5), 'opoe': 0, 'pulso': 0},
    'garra': {
        'dobra': {'index': (20, 60, 50), 'middle': (25, 65, 50), 'ring': (28, 65, 50), 'pinky': (32, 65, 45)},
        'abre': 6,
        'polegar': (25, 30, 35),
        'opoe': 10,
        'pulso': 35,
    },
    'punho': {'dobra': {d: (75, 90, 60) for d in DEDOS}, 'abre': 0, 'polegar': (40, 40, 30), 'opoe': 25, 'pulso': 0},
    'apontando': {
        'dobra': {'index': (0, 0, 0), 'middle': (75, 90, 60), 'ring': (75, 90, 60), 'pinky': (75, 90, 60)},
        'abre': 0,
        'polegar': (35, 35, 25),
        'opoe': 20,
        'pulso': 0,
    },
    # Agarrando: a mão em C, aberta em volta de algo grosso (um braço, a
    # gola), com o polegar do outro lado; o punho é que fecha.
    'agarrando': {'dobra': {d: (30, 45, 30) for d in DEDOS}, 'abre': 4, 'polegar': (10, 15, 15), 'opoe': 25, 'pulso': 15},
}
EIXO_DOBRA = 'X'  # o eixo local em que os dedos dobram (conferido nas prévias)
SINAL_DOBRA = 1


def peso(v, camada, indice):
    return v[camada].get(indice, 0.0)


def aplicar_formas(corpo):
    bpy.ops.object.mode_set(mode='OBJECT') if bpy.context.object and bpy.context.object.mode != 'OBJECT' else None
    for o in bpy.context.selected_objects:
        o.select_set(False)
    corpo.select_set(True)
    bpy.context.view_layer.objects.active = corpo
    if corpo.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)


def centro_do_grupo(corpo, nome):
    g = corpo.vertex_groups[nome].index
    pontos = [v.co for v in corpo.data.vertices if any(x.group == g and x.weight > 0 for x in v.groups)]
    return sum(pontos, Vector()) / len(pontos)


def esculpir_rosto(corpo, ficha):
    aplicar_formas(corpo)
    olhos = [centro_do_grupo(corpo, 'joint-l-eye'), centro_do_grupo(corpo, 'joint-r-eye')]
    boca = centro_do_grupo(corpo, 'lips')
    # Guardados no objeto: os óculos dos clones (etapa 4) se apoiam neles, e os
    # grupos dos olhos somem quando as peças de ajuda saem.
    corpo['olhos'] = [list(o) for o in olhos]
    grupos = {g.name: g.index for g in corpo.vertex_groups}

    bm = bmesh.new()
    bm.from_mesh(corpo.data)
    camada = bm.verts.layers.deform.active
    # Fora as peças de ajuda do MPFB (cubos de junta, dentes, cílios...).
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if peso(v, camada, grupos['body']) <= 0], context='VERTS')
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()

    # 1) Alisar olhos e boca (sem olhos nem boca desenhados).
    def alisar(centro, raio, passos):
        perto = [v for v in bm.verts if (v.co - centro).length < raio]
        for _ in range(passos):
            bmesh.ops.smooth_vert(bm, verts=perto, factor=0.6, use_axis_x=True, use_axis_y=True, use_axis_z=True)

    # Os olhos e a boca do corpo do MPFB são dobras que entram na cabeça (a
    # malha é fechada, mas a pele vira para dentro). Em volta de cada um, a
    # pele da frente vira um mapa de profundidade numa grade (x, z); um
    # fechamento (máximo e depois mínimo numa janela alta e estreita) enche
    # os vales mais estreitos que a janela (a fenda) sem mexer nos picos.
    # Devolve, para cada vértice, o y da pele fechada (ou o dele, fora da grade).
    def pele_fechada(perto, alto, passo=0.003):
        frente = {}
        for v in perto:
            chave = (round(v.co.x / passo), round(v.co.z / passo))
            frente[chave] = max(frente.get(chave, -1e9), -v.co.y)
        janela = [(i, j) for i in (-1, 0, 1) for j in range(-alto, alto + 1)]

        def passar(mapa, escolha):
            return {c: escolha(mapa[(c[0] + i, c[1] + j)] for i, j in janela if (c[0] + i, c[1] + j) in mapa) for c in mapa}

        fechado = passar(passar(frente, max), min)

        def pele(v):
            c = (round(v.co.x / passo), round(v.co.z / passo))
            return -fechado[c] if c in fechado else v.co.y

        return pele

    def trazer_para_frente(perto, pele):
        for v in perto:
            v.co.y = min(v.co.y, pele(v))

    # Olhos: os vértices atrás da pele fechada vêm para ela.
    for olho in olhos:
        perto = [v for v in bm.verts if (v.co - olho).length < 0.03]
        trazer_para_frente(perto, pele_fechada(perto, 2))

    # Boca: só abaixo do nariz. O "saco" dela (as faces com algum vértice mais de 3 mm
    # atrás da pele fechada) sai, o furo que fica é tapado e o resto vem
    # para a pele.
    def perto_da_boca():
        return [v for v in bm.verts if (v.co - boca).length < 0.035 and v.co.z < boca.z + 0.014]

    perto = perto_da_boca()
    pele = pele_fechada(perto, 3)
    dentro = {v for v in perto if v.co.y > pele(v) + 0.003}
    saco = [f for f in bm.faces if any(v in dentro for v in f.verts)]
    bmesh.ops.delete(bm, geom=saco, context='FACES_ONLY')
    bmesh.ops.delete(bm, geom=[v for v in dentro if not v.link_faces], context='VERTS')
    borda = [e for e in bm.edges if e.is_boundary]
    novas = bmesh.ops.holes_fill(bm, edges=borda, sides=0)['faces']
    for v in bmesh.ops.poke(bm, faces=novas)['verts']:
        v[camada][grupos['head']] = 1.0
        v[camada][grupos['body']] = 1.0
    trazer_para_frente(perto_da_boca(), pele)
    print('BOCA', len(saco), 'faces fora,', len(novas), 'furos tapados')

    for olho in olhos:
        alisar(olho, *ALISAR['olhos'])
    alisar(boca, *ALISAR['boca'])
    # As orelhas viram uma massa só (sem as dobras, que a redução corta em aletas).
    orelhas = [v for v in bm.verts if peso(v, camada, grupos['ears']) > 0]
    for _ in range(ALISAR['orelhas']):
        bmesh.ops.smooth_vert(bm, verts=orelhas, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)

    bm.to_mesh(corpo.data)
    bm.free()

    # 2) A cabeça e as mãos viram planos; o resto do corpo fica liso.
    for p in corpo.data.polygons:
        p.use_smooth = True
    planos = facetar(corpo, ['head'], ficha['triangulos'], ficha)
    for lado in ('l', 'r'):
        facetar(corpo, [f'{o}_{lado}' for o in OSSOS_MAO], ficha['maos'], ficha)
    return planos


def facetar(corpo, nomes, triangulos_alvo, ficha):
    """Reduz e funde em planos as faces cujos vértices pesam mais de 0,5 na
    soma dos grupos dados; o resto da malha não está selecionado e não muda."""
    malha = corpo.data
    indices = [corpo.vertex_groups[n].index for n in nomes]
    soma = [sum(g.weight for g in v.groups if g.group in indices) for v in malha.vertices]
    for v in malha.vertices:
        v.select = False
    for e in malha.edges:
        e.select = False
    regiao = [p for p in malha.polygons if all(soma[i] > 0.5 for i in p.vertices)]
    for p in malha.polygons:
        p.select = False
    for p in regiao:
        p.select = True
        for i in p.vertices:
            malha.vertices[i].select = True
    triangulos = sum(len(p.vertices) - 2 for p in regiao)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_mode(type='FACE')
    # Simetria só na cabeça (as mãos são feitas cada uma de um lado).
    simetria = ficha['simetria'] and nomes == ['head']
    bpy.ops.mesh.decimate(ratio=min(1.0, triangulos_alvo / triangulos), use_symmetry=simetria, symmetry_axis='X')
    bpy.ops.mesh.dissolve_limited(angle_limit=math.radians(ficha['angulo']), delimit={'NORMAL'})
    # Faces quase sem área (sobras da boca tapada) saem, e as normais ficam
    # todas para fora.
    bpy.ops.mesh.dissolve_degenerate(threshold=0.0015)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.mesh.faces_shade_flat()
    bpy.ops.object.mode_set(mode='OBJECT')
    malha.update()
    # As faces em planos levam o material de pele (o segundo); o resto, barro.
    for p in malha.polygons:
        if p.select:
            p.material_index = 1
    planos = sum(1 for p in malha.polygons if p.select)
    print('FACETAR', corpo.name, nomes[0], triangulos, '->', planos)
    return planos


def posar_mao(esqueleto, lado, pose):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ossos = esqueleto.pose.bones
    eixo = 'XYZ'.index(EIXO_DOBRA)
    for d_i, dedo in enumerate(DEDOS):
        for j, angulo in enumerate(pose['dobra'][dedo]):
            o = ossos[f'{dedo}_0{j + 1}_{lado}']
            o.rotation_mode = 'XYZ'
            r = [0.0, 0.0, 0.0]
            r[eixo] = SINAL_DOBRA * math.radians(angulo)
            if j == 0:
                r[2] = math.radians(pose['abre'] * (d_i - 1.5) / 1.5) * (1 if lado == 'l' else -1)
            o.rotation_euler = r
    for j, angulo in enumerate(pose['polegar']):
        o = ossos[f'thumb_0{j + 1}_{lado}']
        o.rotation_mode = 'XYZ'
        r = [0.0, 0.0, 0.0]
        r[eixo] = SINAL_DOBRA * math.radians(angulo)
        if j == 0:
            r[2] = math.radians(pose['opoe']) * (1 if lado == 'r' else -1)
        o.rotation_euler = r
    mao = ossos[f'hand_{lado}']
    mao.rotation_mode = 'XYZ'
    mao.rotation_euler = (SINAL_DOBRA * math.radians(pose['pulso']), 0, 0)


def material_barro():
    m = bpy.data.materials.get('barro') or bpy.data.materials.new('barro')
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (0.18, 0.18, 0.18, 1)
    bsdf.inputs['Roughness'].default_value = 0.6
    return m


def material_pele(nome, pele):
    """Barro com poros (relevo de um ruído fino) e ondas largas que mudam um
    pouco o tom e o brilho: a pele de perto, sem mudar a leitura dos planos."""
    m = bpy.data.materials.new('pele-' + nome)
    m.use_nodes = True
    nos = m.node_tree.nodes
    ligar = m.node_tree.links.new
    bsdf = nos.get('Principled BSDF')
    coordenada = nos.new('ShaderNodeTexCoord')

    poros = nos.new('ShaderNodeTexNoise')
    poros.inputs['Scale'].default_value = pele['poros'][0]
    poros.inputs['Detail'].default_value = 4
    poros.inputs['Roughness'].default_value = 0.6
    ligar(coordenada.outputs['Object'], poros.inputs['Vector'])
    relevo = nos.new('ShaderNodeBump')
    relevo.inputs['Strength'].default_value = pele['poros'][1]
    relevo.inputs['Distance'].default_value = 0.002
    ligar(poros.outputs['Fac'], relevo.inputs['Height'])
    ligar(relevo.outputs['Normal'], bsdf.inputs['Normal'])

    ondas = nos.new('ShaderNodeTexNoise')
    ondas.inputs['Scale'].default_value = pele['ondas'][0]
    ondas.inputs['Detail'].default_value = 2
    ligar(coordenada.outputs['Object'], ondas.inputs['Vector'])
    tom = nos.new('ShaderNodeValToRGB')
    variacao = pele['ondas'][1]
    tom.color_ramp.elements[0].color = (0.18 * (1 - variacao), 0.18 * (1 - variacao), 0.18 * (1 - variacao), 1)
    tom.color_ramp.elements[1].color = (0.18 * (1 + variacao), 0.18 * (1 + variacao), 0.18 * (1 + variacao), 1)
    ligar(ondas.outputs['Fac'], tom.inputs['Fac'])
    ligar(tom.outputs['Color'], bsdf.inputs['Base Color'])
    brilho = nos.new('ShaderNodeMapRange')
    brilho.inputs['To Min'].default_value = pele['aspereza'][0]
    brilho.inputs['To Max'].default_value = pele['aspereza'][1]
    ligar(ondas.outputs['Fac'], brilho.inputs['Value'])
    ligar(brilho.outputs['Result'], bsdf.inputs['Roughness'])
    return m


def luz(nome, tipo, local, energia, tamanho, alvo):
    dados = bpy.data.lights.new(nome, tipo)
    dados.energy = energia
    dados.size = tamanho
    objeto = bpy.data.objects.new(nome, dados)
    bpy.context.scene.collection.objects.link(objeto)
    objeto.location = local
    objeto.rotation_euler = (Vector(alvo) - Vector(local)).to_track_quat('-Z', 'Y').to_euler()
    return objeto


def camera_em(alvo, direcao, distancia, lente=85):
    cam = bpy.data.objects.get('cam-perto')
    if cam is None:
        cam = bpy.data.objects.new('cam-perto', bpy.data.cameras.new('cam-perto'))
        bpy.context.scene.collection.objects.link(cam)
    cam.data.lens = lente
    cam.location = Vector(alvo) + Vector(direcao).normalized() * distancia
    cam.rotation_euler = (Vector(alvo) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    return cam


def luzes_em(alvo):
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o, do_unlink=True)
    a = Vector(alvo)
    # Luz principal alta, de três quartos, como nas cabeças de estudo: deixa
    # cada plano num tom.
    luz('principal', 'AREA', a + Vector((-0.6, -0.8, 0.7)), 60, 0.4, a)
    luz('recorte', 'AREA', a + Vector((0.7, 0.6, 0.3)), 40, 0.3, a)
    luz('preenche', 'AREA', a + Vector((0.8, -0.6, -0.1)), 6, 0.8, a)


def renderizar(caminho, largura=900, altura=900):
    cena = bpy.context.scene
    cena.render.resolution_x = largura
    cena.render.resolution_y = altura
    cena.render.filepath = caminho
    bpy.ops.render.render(write_still=True)


def posicao_osso(esqueleto, nome, ponta=False):
    o = esqueleto.pose.bones[nome]
    return esqueleto.matrix_world @ (o.tail if ponta else o.head)


def principal():
    barro = material_barro()
    resumo = []
    for nome, ficha in ROSTO.items():
        corpo = bpy.data.objects[nome]
        # Os materiais vêm antes: limpar a lista depois zeraria o índice que
        # marca as faces de pele.
        corpo.data.materials.clear()
        corpo.data.materials.append(barro)
        corpo.data.materials.append(material_pele(nome, PELE[nome]))
        n = esculpir_rosto(corpo, ficha)
        resumo.append(f'{nome}: {n} planos')
    bpy.context.view_layer.update()

    # Rostos: de frente, três quartos e lado, um de cada vez (o outro some,
    # para não aparecer atrás).
    for nome in ROSTO:
        for outro in ROSTO:
            bpy.data.objects[outro].hide_render = outro != nome
        esqueleto = bpy.data.objects[nome + '-esqueleto']
        cabeca = (posicao_osso(esqueleto, 'head') + posicao_osso(esqueleto, 'head', ponta=True)) / 2
        cabeca.z -= 0.05  # o meio do osso da cabeça fica alto; o queixo entra no quadro
        luzes_em(cabeca)
        for vista, d, distancia in (
            ('frente', (0, -1, 0.05), 0.9),
            ('tres-quartos', (-0.75, -0.75, 0.1), 0.9),
            ('lado', (-1, 0, 0.05), 0.9),
            ('perto', (-0.6, -0.8, 0.1), 0.42),  # para ver a textura
        ):
            camera_em(cabeca, d, distancia)
            renderizar(os.path.join(SAIDA, f'rosto-{nome}-{vista}.png'))

    # Mãos: as cinco poses, na mão direita de cada um, com o braço erguido de
    # lado (sem o corpo atrás): de cima, de frente (o lado do polegar) e de baixo.
    for nome in ROSTO:
        for outro in ROSTO:
            bpy.data.objects[outro].hide_render = outro != nome
        esqueleto = bpy.data.objects[nome + '-esqueleto']
        braco = esqueleto.pose.bones['upperarm_r']
        braco.rotation_mode = 'XYZ'
        braco.rotation_euler = (0, 0, math.radians(-60))
        for nome_pose, pose in POSES.items():
            posar_mao(esqueleto, 'r', pose)
            bpy.context.view_layer.update()
            mao = (posicao_osso(esqueleto, 'hand_r') + posicao_osso(esqueleto, 'middle_02_r')) / 2
            luzes_em(mao)
            for vista, d in (('cima', (0.15, -0.5, 1)), ('frente', (0.15, -1, 0.1)), ('baixo', (0.15, -0.6, -0.8))):
                camera_em(mao, d, 0.6)
                renderizar(os.path.join(SAIDA, f'mao-{nome}-{nome_pose}-{vista}.png'), 600, 600)
            if nome_pose == 'garra':  # de perto, para ver a textura
                camera_em(mao, (0.3, -0.7, 0.5), 0.32)
                renderizar(os.path.join(SAIDA, f'mao-{nome}-perto.png'), 900, 900)
        posar_mao(esqueleto, 'r', POSES['aberta'])
        braco.rotation_euler = (0, 0, 0)
    for nome in ROSTO:
        bpy.data.objects[nome].hide_render = False

    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, 'material', 'blender', 'b7-bonecos-etapa3.blend'))
    with open(os.path.join(SAIDA, 'resumo.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(resumo) + '\n')


if __name__ == '__main__':
    principal()
