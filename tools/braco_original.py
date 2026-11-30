# Monta no Blender o braço robótico do original (B6, fase 2 do plano novo): o
# "6 Axis Industrial Robot Arm" de Jayson Stauffer (Sketchfab, CC BY 4.0;
# crédito em src/pages/creditos.astro), modelado a partir do Han's Robot. O
# arquivo (material/modelos/braco-original/, tirado de
# material/materiais_novos/Braco robo.zip; fora do Git) é uma malha só, sem
# esqueleto: aqui ela é cortada nos elos, cada um preso num vazio com a junta.
#
# Roda sem janela (a cena aberta no Blender não é tocada):
#   blender -b --factory-startup --python tools/braco_original.py -- [pasta das prévias]
# Grava material/blender/braco-original.glb (z para cima, metros; o
# tools/gerar_braco.mjs converte para o site) e braco-original.blend. Com uma
# pasta, também renderiza prévias nela.
#
# O que está no modelo (medido nas peças soltas e na textura):
# - base e torre numa peça só (a torre não gira separada da base);
# - braço, antebraço e punho; três tampas redondas, nos eixos do ombro, do
#   cotovelo e do punho 1, os três paralelos (x do modelo), cada uma na face de
#   fora da peça em que está presa (ombro e cotovelo no braço, punho no
#   antebraço);
# - o punho é um "L": um cilindro no eixo do punho 1 e outro, perpendicular, até
#   o flange com 10 parafusos. Neste segundo cilindro há um anel cinza na
#   textura (a costura do giro); é ali que o punho é cortado. O flange gira no
#   mesmo eixo, então o punho 2 e o punho 3 giram os dois em volta do eixo do
#   cilindro (o modelo não tem um terceiro eixo perpendicular);
# - parafusos soltos (pé, torre, tampas, flange).
#
# Cores (como no original, sem o logotipo nem as faixas da textura): tudo
# "corpo" (branco), parafusos "junta" (cinza). A ferramenta e os cabos são
# nossos, pelos quadros da gravação nova (material/materiais_novos/videos
# bracos.mp4): caixa preta com fendas, etiqueta, parafusos e luz; anel
# prateado no flange; placa escura com ripas; o espigão (cone prateado) embaixo
# da placa; dois conectores no punho, de onde quatro cabos descem até a caixa.

import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

RAIZ = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
FBX = os.path.join(RAIZ, 'material', 'modelos', 'braco-original', 'source', 'hansrobot.fbx')
PASTA = os.path.join(RAIZ, 'material', 'blender')

# A escala: o modelo é montado com o braço (do eixo do ombro ao do cotovelo)
# em BRACO metros, a medida em que a ferramenta abaixo foi desenhada, e no fim
# tudo é reduzido para a caixa da ferramenta ficar com CAIXA metros de largura.
# Provisório, até a câmera casada da fase 3 (as medidas de antes não fecham com
# as proporções deste modelo: o braço de pé, ~2,56 da cena, pede o dobro do pé
# medido, raio ~0,51). O que decide por ora: ao longo do corredor o braço ocupa
# ~1,13× o diâmetro do pé, e no original os braços ficam bem juntos mas sem se
# tocar, um a cada 1,667 da cena: isso pede o pé com raio até ~0,74 da cena. Com
# CAIXA = 0,11 m (~1,1× a placa verde ao lado, 0,42 da cena, nos quadros de 14 s
# e 52 s; ESCALA 4,18 de render/corredor/braco.js), o pé fica com ~0,72 e o
# braço de ponta a ponta com ~1,58 da cena.
BRACO = 0.613
CAIXA = 0.11

# O anel do cilindro do flange, em y, nas unidades do FBX (faixa cinza da
# textura de -0,0049 a -0,0026, achada por raios sobre a malha).
ANEL_FLANGE = -0.00375

# A ferramenta do original (B6; lida no modelo dele, com a permissão do autor,
# Dominik Fojcik; material/medicao/b6-original-dados.md): rígida no punho, em
# unidades do original (o braço dele, do ombro ao cotovelo, mede 0,5015). "a" é
# a distância ao longo do eixo do flange, a partir do pivô do punho 1; "p", para
# o lado, no plano do movimento (+ para a parede com a ferramenta pendurada);
# "c", ao longo do corredor (+ para a câmera), a partir do eixo do flange.
# Adaptador branco até a caixa; caixa preta; placa com ripas, 0,20 × 0,30 (o
# lado comprido ao longo do corredor); colar e espigão no meio da placa, com a
# ponta a 0,42 bem embaixo do pivô.
ORIGINAL_BRACO = 0.5015
FERRAMENTA = {
    'adaptador': 0.20,  # até onde vai (a)
    'caixa': {'a': (0.20, 0.31), 'p': (-0.03, 0.09), 'c': (-0.045, 0.08)},
    'quina': 0.006,
    'placa': {'a': (0.32, 0.34), 'p': (-0.10, 0.10), 'c': (-0.15, 0.15)},
    'ripas': 11,
    'colar': (0.02, 0.34, 0.355),  # raio, de, até (a)
    'espigao': (0.016, 0.355, 0.42),  # raio da base, de, até a ponta (a)
}
# A redução final (CAIXA) foi escolhida com a caixa antiga, de 1,06 vezes o
# diâmetro do punho; continua assim para o braço não mudar de tamanho.
CAIXA_EM_D = 1.06
# Conectores no punho 1 (no cilindro deitado): posição ao longo do eixo (m, a
# partir do eixo do flange; + é para o lado do antebraço e das tampas, -x do
# punho vai de -0,137 a +0,150), ângulo em volta do eixo (0 = para +z, o lado
# da esteira no descanso; + sobe), e os cabos de cada um. No meio do punho,
# em cima da ferramenta (o Braga, vendo o original: "no punho, porém mais
# centralizado"; antes ficavam na ponta de fora, em -0,105 e -0,082).
CONECTORES = [
    {'x': -0.008, 'angulo': 40, 'cabos': [0, 1]},
    {'x': 0.016, 'angulo': 4, 'cabos': [2, 3]},
]
CONECTOR = {'raio': 0.012, 'comprimento': 0.026, 'anel': 0.014}
CABO = 0.0055  # raio
# Onde cada cabo entra na caixa: face ("z" = a do lado da esteira, "x" = a da
# frente, a das tampas), posição na face (u ao longo de z ou x, v ao longo da
# altura, em frações) e o quanto o laço abre para fora (m).
ENTRADAS = [
    {'face': 'z', 'u': 0.38, 'v': 0.72, 'laco': 0.07},
    {'face': 'z', 'u': 0.22, 'v': 0.80, 'laco': 0.05},
    {'face': 'z', 'u': 0.06, 'v': 0.68, 'laco': 0.035},
    {'face': 'x', 'u': 0.08, 'v': 0.45, 'laco': 0.03},
]

MATERIAIS = {
    'corpo': (0.85, 0.87, 0.88, 1),
    'junta': (0.35, 0.37, 0.38, 1),
    'preto': (0.03, 0.03, 0.03, 1),
    'placa': (0.08, 0.09, 0.09, 1),
    'ripa': (0.22, 0.24, 0.25, 1),
    'pino': (0.72, 0.74, 0.76, 1),
    'etiqueta': (0.9, 0.9, 0.88, 1),
    'laranja': (0.85, 0.42, 0.08, 1),
    # Os cabos: verde, branco, âmbar e âmbar (cores do feixe do chão; vermelho
    # e azul são das pílulas).
    'cabo0': (0.18, 0.56, 0.31, 1),
    'cabo1': (0.85, 0.87, 0.86, 1),
    'cabo2': (0.54, 0.35, 0.11, 1),
    'cabo3': (0.54, 0.35, 0.11, 1),
}


# --- peças do FBX ------------------------------------------------------------------

def caixa(objeto):
    pontos = [v.co for v in objeto.data.vertices]
    a = Vector([min(p[i] for p in pontos) for i in range(3)])
    b = Vector([max(p[i] for p in pontos) for i in range(3)])
    return a, b


def centro(objeto):
    a, b = caixa(objeto)
    return (a + b) / 2


def importar():
    bpy.ops.import_scene.fbx(filepath=FBX)
    malha = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
    for o in bpy.context.scene.objects:
        o.select_set(o == malha)
    bpy.context.view_layer.objects.active = malha
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in [o for o in bpy.context.scene.objects if o.type == 'EMPTY']:
        bpy.data.objects.remove(o)
    malha.data.materials.clear()
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.separate(type='LOOSE')
    bpy.ops.object.mode_set(mode='OBJECT')
    pecas = sorted([o for o in bpy.context.scene.objects if o.type == 'MESH'], key=lambda o: -len(o.data.vertices))
    contagem = [len(o.data.vertices) for o in pecas[:7]]
    assert contagem == [811, 730, 640, 320, 317, 317, 317], f'o FBX mudou: {contagem}'
    return pecas


def separar(pecas):
    """As peças por elo, as tampas (juntas) e o centro do pé."""
    antebraco, base, punho, braco = pecas[:4]
    tampas = sorted(pecas[4:7], key=lambda o: centro(o).z)
    ombro, cotovelo, pulso = tampas[0], tampas[1], tampas[2]
    grandes = {'base': base, 'braco': braco, 'antebraco': antebraco, 'punho': punho}
    grupos = {nome: [o] for nome, o in grandes.items()}
    caixas = {nome: caixa(o) for nome, o in grandes.items()}
    # Tampas e parafusos vão com a peça grande cuja caixa (com folga) contém o
    # centro deles; havendo mais de uma, a de centro mais perto.
    folga = Vector((0.0015, 0.0015, 0.0015))
    parafusos = []
    for o in [ombro, cotovelo, pulso] + pecas[7:]:
        c = centro(o)
        dentro = [n for n, (a, b) in caixas.items() if all(a[i] - folga[i] <= c[i] <= b[i] + folga[i] for i in range(3))]
        candidatos = dentro or list(caixas)
        nome = min(candidatos, key=lambda n: (c - (caixas[n][0] + caixas[n][1]) / 2).length)
        grupos[nome].append(o)
        if o not in (ombro, cotovelo, pulso):
            parafusos.append(o)
    # O pé: os seis parafusos mais baixos.
    pe = sorted(parafusos, key=lambda o: centro(o).z)[:6]
    meio = sum((centro(o) for o in pe), Vector()) / len(pe)
    chao = caixas['base'][0].z
    return grupos, parafusos, {'ombro': centro(ombro), 'cotovelo': centro(cotovelo), 'pulso': centro(pulso)}, Vector((meio.x, meio.y, chao))


def transformar(objetos, matriz):
    for o in objetos:
        o.data.transform(matriz)
        o.data.update()


def cortar_punho(punho, y):
    """Corta a peça do punho no plano y (o anel); devolve a parte de fora."""
    bm = bmesh.new()
    bm.from_mesh(punho.data)
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-7, plane_co=(0, y, 0), plane_no=(0, 1, 0))
    fora = bmesh.new()
    mapa = {}
    for f in [f for f in bm.faces if f.calc_center_median().y > y]:
        vs = []
        for v in f.verts:
            if v not in mapa:
                mapa[v] = fora.verts.new(v.co)
            vs.append(mapa[v])
        fora.faces.new(vs)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y > y], context='FACES')
    bm.to_mesh(punho.data)
    bm.free()
    dados = bpy.data.meshes.new('punho_fora')
    fora.to_mesh(dados)
    fora.free()
    objeto = bpy.data.objects.new('punho_fora', dados)
    bpy.context.scene.collection.objects.link(objeto)
    return objeto


# --- peças nossas ------------------------------------------------------------------

def nova_malha(nome, bm, material):
    dados = bpy.data.meshes.new(nome)
    bm.to_mesh(dados)
    bm.free()
    dados.materials.append(material)
    objeto = bpy.data.objects.new(nome, dados)
    bpy.context.scene.collection.objects.link(objeto)
    return objeto


def cilindro(bm, raio, de, ate, lados=24):
    """Cilindro fechado entre os pontos de e ate."""
    de, ate = Vector(de), Vector(ate)
    eixo = ate - de
    giro = eixo.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
    matriz = Matrix.Translation((de + ate) / 2) @ giro
    bmesh.ops.create_cone(bm, cap_ends=True, segments=lados, radius1=raio, radius2=raio, depth=eixo.length, matrix=matriz)


def cone(bm, raio, base, ponta, lados=20):
    base, ponta = Vector(base), Vector(ponta)
    eixo = ponta - base
    giro = eixo.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
    matriz = Matrix.Translation((base + ponta) / 2) @ giro
    bmesh.ops.create_cone(bm, cap_ends=True, segments=lados, radius1=raio, radius2=0, depth=eixo.length, matrix=matriz)


def bloco(bm, de, ate, quina=0.0):
    de, ate = Vector(de), Vector(ate)
    tamanho = ate - de
    novo = bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((de + ate) / 2) @ Matrix.Diagonal((*tamanho, 1)))
    if quina > 0:
        arestas = list({e for v in novo['verts'] for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=arestas, offset=quina, segments=2, affect='EDGES', profile=0.5)


def ferramenta(D, mats, u, piv):
    """A ferramenta no referencial do punho 3 (origem no centro da face do
    flange, +y para fora, +z para o lado da esteira, +x para a frente). u: metros
    por unidade do original; piv: o pivô do punho 1 nesse referencial. Devolve
    os objetos, a ponta do espigão e onde cada cabo entra na caixa (ponto e
    normal da face)."""
    F = FERRAMENTA
    Y = lambda a: piv.y + a * u  # noqa: E731
    Zp = lambda p: piv.z - p * u  # noqa: E731
    X = lambda c: c * u  # noqa: E731
    pecas = {nome: bmesh.new() for nome in ('corpo', 'pino', 'preto', 'placa', 'ripa', 'etiqueta', 'laranja')}
    # No nosso modelo a face do flange já fica a ~0,205 do pivô (como o fim do
    # punho branco do original): o adaptador só entra se sobrar espaço.
    if Y(F['adaptador']) > 0.002:
        cilindro(pecas['corpo'], D / 2 * 0.98, (0, 0, piv.z), (0, Y(F['adaptador']), piv.z), 32)
    cx = F['caixa']
    bx0, bx1 = X(cx['c'][0]), X(cx['c'][1])
    y0, y1 = Y(cx['a'][0]), Y(cx['a'][1])
    bz0, bz1 = sorted((Zp(cx['p'][0]), Zp(cx['p'][1])))
    altura, largura = y1 - y0, bz1 - bz0
    zc = (bz0 + bz1) / 2
    bloco(pecas['preto'], (bx0, y0, bz0), (bx1, y1, bz1), F['quina'])
    # Na face da frente (+x): fendas, etiqueta (listras e a marca laranja),
    # quatro parafusos e a luz. u corre em z (+ é o lado da esteira), v desce.
    frente = bx1 + 0.0015

    def na_frente(u_, v):
        return Vector((frente, y0 + v * altura, zc + u_ * largura))

    for k in range(5):
        uu = 0.05 - k * 0.022
        bloco(pecas['placa'], na_frente(uu - 0.004, 0.6) - Vector((0.002, 0, 0)), na_frente(uu + 0.004, 0.78) + Vector((0.0005, 0, 0)))
    bloco(pecas['etiqueta'], na_frente(-0.36, 0.28) - Vector((0.002, 0, 0)), na_frente(-0.22, 0.56))
    for k in range(6):
        uu = -0.345 + k * 0.022
        bloco(pecas['preto'], na_frente(uu - 0.003, 0.31), na_frente(uu + 0.003, 0.47) + Vector((0.0006, 0, 0)))
    bloco(pecas['laranja'], na_frente(-0.27, 0.49), na_frente(-0.235, 0.54) + Vector((0.0006, 0, 0)))
    for uu, v in ((0.42, 0.08), (-0.42, 0.08), (0.42, 0.92), (-0.42, 0.92)):
        pp = na_frente(uu, v)
        cilindro(pecas['pino'], 0.0045, pp - Vector((0.002, 0, 0)), pp + Vector((0.0015, 0, 0)), 10)
    pp = na_frente(-0.27, 0.83)
    cilindro(pecas['etiqueta'], 0.004, pp - Vector((0.002, 0, 0)), pp + Vector((0.0015, 0, 0)), 10)
    # A placa com ripas, embaixo da caixa, e o espigão no meio dela.
    pl = F['placa']
    px0, px1 = X(pl['c'][0]), X(pl['c'][1])
    pz0, pz1 = sorted((Zp(pl['p'][0]), Zp(pl['p'][1])))
    py0, py1 = Y(pl['a'][0]), Y(pl['a'][1])
    bloco(pecas['placa'], (px0, py0, pz0), (px1, py1, pz1), 0.002)
    n = F['ripas']
    for k in range(n):
        x = px0 + (k + 0.5) * (px1 - px0) / n
        bloco(pecas['ripa'], (x - 0.0045, py0 - 0.001, pz0 + 0.004), (x + 0.0045, py0 + 0.004, pz1 - 0.004))
    zp = Zp(0)
    raio_colar, a0, a1 = F['colar']
    cilindro(pecas['pino'], raio_colar * u, (0, Y(a0) - 0.001, zp), (0, Y(a1), zp), 24)
    raio, a0, a1 = F['espigao']
    cone(pecas['pino'], raio * u, (0, Y(a0) - 0.001, zp), (0, Y(a1), zp), 24)
    ponta = Vector((0, Y(a1), zp))
    # As entradas dos cabos, com uma luva branca curta.
    entradas = []
    for e in ENTRADAS:
        if e['face'] == 'z':
            ponto = Vector((bx1 - e['u'] * (bx1 - bx0), y0 + e['v'] * altura, bz1))
            normal = Vector((0, 0, 1))
        else:
            ponto = Vector((bx1, y0 + e['v'] * altura, zc + e['u'] * largura))
            normal = Vector((1, 0, 0))
        cilindro(pecas['etiqueta'], CABO * 1.9, ponto - normal * 0.002, ponto + normal * 0.016, 12)
        entradas.append((ponto + normal * 0.016, normal, e['laco']))
    objetos = [nova_malha(f'ferramenta.{nome}', bm, mats[nome]) for nome, bm in pecas.items()]
    return objetos, ponta, entradas


def catmull(pontos, passos=10):
    pts = [pontos[0]] + list(pontos) + [pontos[-1]]
    saida = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        for k in range(passos):
            t = k / passos
            t2, t3 = t * t, t * t * t
            saida.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    saida.append(pontos[-1])
    return saida


def tubo(bm, pontos, raio, lados=8):
    """Tubo ao longo dos pontos (quadros que viajam com a curva) com as pontas fechadas."""
    tangentes = []
    for i in range(len(pontos)):
        a = pontos[max(i - 1, 0)]
        b = pontos[min(i + 1, len(pontos) - 1)]
        tangentes.append((b - a).normalized())
    normal = tangentes[0].orthogonal().normalized()
    voltas = []
    for p, t in zip(pontos, tangentes):
        normal = (normal - t * normal.dot(t)).normalized()
        bi = t.cross(normal)
        voltas.append([bm.verts.new(p + (normal * math.cos(2 * math.pi * k / lados) + bi * math.sin(2 * math.pi * k / lados)) * raio) for k in range(lados)])
    for a, b in zip(voltas, voltas[1:]):
        for k in range(lados):
            j = (k + 1) % lados
            bm.faces.new((a[k], a[j], b[j], b[k]))
    bm.faces.new(list(reversed(voltas[0])))
    bm.faces.new(voltas[-1])


def conectores_e_cabos(eixo_punho, raio_punho, flange, mats):
    """Conectores no cilindro do punho 1 e os cabos até a caixa, no referencial
    do mundo com o braço na pose do FBX. Com a ferramenta para baixo (o
    descanso), o +y do punho é o "para baixo": é para lá que os cabos pendem."""
    pretos = bmesh.new()
    pinos = bmesh.new()
    cabos = {k: bmesh.new() for k in range(4)}
    for c in CONECTORES:
        a = math.radians(c['angulo'])
        radial = Vector((0, -math.sin(a), math.cos(a)))
        base = Vector((flange['origem'].x + c['x'], eixo_punho.y, eixo_punho.z)) + radial * (raio_punho - 0.004)
        meio = base + radial * CONECTOR['comprimento']
        cilindro(pretos, CONECTOR['raio'], base, meio, 16)
        fim = meio + radial * 0.008
        cilindro(pinos, CONECTOR['anel'], meio, fim, 16)
        for j, k in enumerate(c['cabos']):
            lado = Vector((1, 0, 0)) * ((j - 0.5) * CABO * 2.4)
            saida = fim + lado
            entrada, normal, laco = flange['entradas'][k]
            entrada = flange['origem'] + entrada
            # Sai reto do conector, cai (para +y), abre um laço para fora (o
            # lado da face) e entra reto na luva.
            fora = normal * laco
            pontos = [
                saida - radial * 0.004,
                saida + radial * 0.025,
                saida + radial * 0.05 + Vector((0, 0.05, 0)),
                (saida + entrada) / 2 + fora * 1.4 + radial * 0.03 + Vector((0, 0.02, 0)),
                entrada + normal * (0.03 + laco * 0.4) + Vector((0, -0.01, 0)),
                entrada + normal * 0.012,
                entrada - normal * 0.004,
            ]
            tubo(cabos[k], catmull(pontos, 8), CABO)
    objetos = [nova_malha('conectores.preto', pretos, mats['preto']), nova_malha('conectores.pino', pinos, mats['pino'])]
    objetos += [nova_malha(f'cabo{k}', bm, mats[f'cabo{k}']) for k, bm in cabos.items()]
    return objetos


# --- cena --------------------------------------------------------------------------

def material(nome):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = MATERIAIS[nome]
        bsdf.inputs['Roughness'].default_value = 0.35 if nome == 'pino' else 0.55
        bsdf.inputs['Metallic'].default_value = 0.8 if nome == 'pino' else 0.0
    m.diffuse_color = MATERIAIS[nome]
    return m


def vazio(nome, origem, pai, eixo, junta):
    v = bpy.data.objects.new(nome, None)
    v.empty_display_size = 0.05
    bpy.context.scene.collection.objects.link(v)
    if pai:
        v.parent = pai
        v.matrix_parent_inverse = Matrix.Identity(4)
        v.location = origem - Vector(pai['origem_mundo'])
    else:
        v.location = origem
    v.rotation_mode = 'QUATERNION'
    v['origem_mundo'] = list(origem)
    if eixo:
        v['eixo'] = list(eixo)
        v['junta'] = junta
    v['repouso'] = [1.0, 0.0, 0.0, 0.0]
    return v


def prender(objetos, elo):
    origem = Vector(elo['origem_mundo'])
    for o in objetos:
        o.parent = elo
        o.matrix_parent_inverse = Matrix.Identity(4)
        o.location = -origem


def construir():
    if not bpy.app.background:
        raise RuntimeError('rode sem janela: blender -b --factory-startup --python tools/braco_original.py')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cena = bpy.context.scene
    cena.name = 'braco_original'
    cena.unit_settings.system = 'METRIC'
    mats = {nome: material(nome) for nome in MATERIAIS}

    pecas = importar()
    grupos, parafusos, juntas, pe = separar(pecas)
    escala = BRACO / (juntas['cotovelo'].yz - juntas['ombro'].yz).length
    matriz = Matrix.Scale(escala, 4) @ Matrix.Translation(-pe)
    todos = [o for g in grupos.values() for o in g]
    # O flange (centro dos 10 parafusos dele) antes de mexer em nada.
    punho = grupos['punho'][0]
    topo_flange = caixa(punho)[1].y
    do_flange = [o for o in grupos['punho'] if o in parafusos and centro(o).y > ANEL_FLANGE]
    meio_flange = sum((centro(o) for o in do_flange), Vector()) / len(do_flange)
    transformar(todos, matriz)
    J = {nome: matriz @ c for nome, c in juntas.items()}
    flange_x, flange_z = (matriz @ meio_flange).x, (matriz @ meio_flange).z
    face_y = (matriz @ Vector((0, topo_flange, 0))).y
    anel_y = (matriz @ Vector((0, ANEL_FLANGE, 0))).y
    # Raio do punho: o do cilindro do flange, junto à face.
    raio_punho = max(math.hypot(v.co.x - flange_x, v.co.z - flange_z) for v in punho.data.vertices if v.co.y > face_y - 0.01)

    fora = cortar_punho(punho, anel_y)
    for o in pecas:
        o.data.materials.clear()
        o.data.materials.append(mats['junta'] if o in parafusos else mats['corpo'])
    fora.data.materials.append(mats['corpo'])

    # A cadeia: referenciais alinhados ao mundo, na origem de cada junta; na
    # pose zero, a do FBX. Os índices das juntas como no UR10e (0 a base gira,
    # 1 ombro, 2 cotovelo, 3 punho 1, 4 punho 2, 5 punho 3).
    X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
    origem_punho2 = Vector((flange_x, anel_y, flange_z))
    origem_punho3 = Vector((flange_x, face_y, flange_z))
    base = vazio('base', Vector(), None, None, None)
    ombro = vazio('shoulder_link', Vector(), base, Z, 0)
    braco = vazio('upper_arm_link', J['ombro'], ombro, X, 1)
    antebraco = vazio('forearm_link', J['cotovelo'], braco, X, 2)
    punho1 = vazio('wrist_1_link', J['pulso'], antebraco, X, 3)
    punho2 = vazio('wrist_2_link', origem_punho2, punho1, Y, 4)
    punho3 = vazio('wrist_3_link', origem_punho3, punho2, Y, 5)

    prender(grupos['base'], base)
    prender(grupos['braco'], braco)
    prender(grupos['antebraco'], antebraco)
    prender([o for o in grupos['punho'] if o not in do_flange], punho1)
    prender([fora], punho2)
    prender(do_flange, punho3)

    # O pivô do punho 1 no referencial do flange, e metros por unidade do
    # original (o braço, do ombro ao cotovelo, mede BRACO aqui).
    piv = J['pulso'] - origem_punho3
    objetos, ponta, entradas = ferramenta(2 * raio_punho, mats, BRACO / ORIGINAL_BRACO, piv)
    for o in objetos:
        o.parent = punho3
        o.matrix_parent_inverse = Matrix.Identity(4)
    punho3['ponta'] = list(ponta)
    flange = {'origem': origem_punho3, 'entradas': entradas}
    prender(conectores_e_cabos(J['pulso'], raio_punho, flange, mats), punho1)

    # Reduz tudo para a caixa ficar com CAIXA de largura.
    k = CAIXA / (CAIXA_EM_D * 2 * raio_punho)
    raio_pe = max(math.hypot(v.co.x, v.co.y) for v in grupos['base'][0].data.vertices if v.co.z < 0.02) * k
    for o in cena.objects:
        if o.type == 'MESH':
            o.data.transform(Matrix.Scale(k, 4))
        o.location = o.location * k
        if 'origem_mundo' in o:
            o['origem_mundo'] = list(Vector(o['origem_mundo']) * k)
    punho3['ponta'] = list(Vector(punho3['ponta']) * k)
    J = {nome: v * k for nome, v in J.items()}

    bpy.context.view_layer.update()
    triangulos = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in cena.objects if o.type == 'MESH')
    return {
        'escala': escala * k,
        'reducao': k,
        'raio_pe': raio_pe,
        'braco': (J['cotovelo'].yz - J['ombro'].yz).length,
        'juntas': {n: list(v) for n, v in J.items()},
        'raio_punho': raio_punho * k,
        'ponta': list(punho3['ponta']),
        'pivo_no_flange': list(piv * k),
        'triangulos': triangulos,
    }


def posar(angulos):
    for o in bpy.context.scene.objects:
        if 'junta' not in o:
            continue
        from mathutils import Quaternion

        o.rotation_quaternion = Quaternion(Vector(o['eixo']), angulos[o['junta']] if o['junta'] < len(angulos) else 0)
    bpy.context.view_layer.update()


def exportar():
    os.makedirs(PASTA, exist_ok=True)
    posar([0] * 6)
    arquivo = os.path.join(PASTA, 'braco-original.glb')
    bpy.ops.export_scene.gltf(
        filepath=arquivo,
        export_format='GLB',
        use_active_scene=True,
        export_extras=True,
        export_yup=False,
        export_apply=True,
        export_texcoords=False,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        use_selection=False,
        use_visible=False,
    )
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(PASTA, 'braco-original.blend'), check_existing=False)
    return arquivo


# Uma pose de descanso aproximada, só para as prévias (a do site sai da
# captura): o braço sobe, o antebraço desce para a frente e a ferramenta
# aponta para baixo.
PREVIA = [0, -0.35, 1.05, None, 0, 0]


def previas(pasta):
    a = list(PREVIA)
    a[3] = -math.pi / 2 - a[1] - a[2]
    posar(a)
    cena = bpy.context.scene
    mundo = bpy.data.worlds.new('m')
    cena.world = mundo
    mundo.use_nodes = True
    mundo.node_tree.nodes['Background'].inputs[0].default_value = (0.02, 0.02, 0.025, 1)
    for i, (d, e) in enumerate([((0.5, 0.8, 1.6), 3.0), ((-1, -0.6, 0.4), 1.2), ((0.3, -1, -0.2), 0.6)]):
        luz = bpy.data.lights.new(f'l{i}', 'SUN')
        luz.energy = e
        ob = bpy.data.objects.new(f'l{i}', luz)
        cena.collection.objects.link(ob)
        ob.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler()
    dados = bpy.data.cameras.new('c')
    cam = bpy.data.objects.new('c', dados)
    cena.collection.objects.link(cam)
    cena.camera = cam
    dados.lens_unit = 'FOV'
    dados.clip_start = 0.01
    cena.render.engine = 'BLENDER_EEVEE'
    pt = next(o for o in cena.objects if o.name == 'wrist_3_link')
    ponta = pt.matrix_world @ Vector(pt['ponta'])
    vistas = {
        'inteiro': ((2.2, 1.6, 1.3), (0, 0.3, 0.75), 40, (900, 1000)),
        'lado': ((3.0, 0.3, 0.8), (0, 0.3, 0.75), 35, (900, 1000)),
        'ferramenta': ((0.75, 0.55, ponta.z + 0.45), (ponta.x - 0.1, ponta.y - 0.05, ponta.z + 0.28), 40, (900, 900)),
        'ferramenta_frente': ((0.9, ponta.y + 0.1, ponta.z + 0.2), (ponta.x - 0.1, ponta.y, ponta.z + 0.25), 35, (900, 900)),
    }
    for nome, (local, alvo, fov, (w, h)) in vistas.items():
        cam.location = Vector(local)
        cam.rotation_euler = (Vector(alvo) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        dados.angle = math.radians(fov)
        cena.render.resolution_x, cena.render.resolution_y = w, h
        cena.render.filepath = os.path.join(pasta, f'braco_{nome}.png')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    info = construir()
    info['arquivo'] = exportar()
    print('BRACO ' + json.dumps(info))
    if argv:
        os.makedirs(argv[0], exist_ok=True)
        previas(argv[0])
