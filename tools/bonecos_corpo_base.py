# B7, etapa 2: os corpos base do escolhido e do clone, a partir do MPFB
# (MakeHuman para Blender, modelos CC0), como esboço de proporção e esqueleto.
# O rosto, as mãos, a roupa e a luz do peito são feitos por nós nas etapas
# seguintes.
#
# Roda no Blender em segundo plano:
#   D:/blender/blender.exe -b -P tools/bonecos_corpo_base.py -- <pasta de saída>
# Grava o .blend em material/blender/ e as prévias (giro, folha de proporção
# e silhuetas cruas) na pasta de saída.

import math
import os
import sys

import bpy
from mathutils import Vector

from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.locationservice import LocationService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(RAIZ, 'material', 'bonecos', 'etapa2')
os.makedirs(SAIDA, exist_ok=True)

# Proporções (macros do MPFB, de 0 a 1). O clone fica no ideal ("proportions"
# 1, mais alto, enxuto e sem volume de músculo): é uma máquina "perfeita". O escolhido é um
# homem comum: proporção média, um pouco mais baixo e menos alinhado.
CORPOS = {
    'escolhido': {
        'macros': {'gender': 1.0, 'age': 0.5, 'muscle': 0.5, 'weight': 0.42, 'proportions': 0.45, 'height': 0.55},
        # Assimetria leve no rosto (o corpo ganha a dele na escultura).
        'assimetria': {'asym-cheek-1-l': 0.35, 'asym-jaw-2-r': 0.3, 'asym-brown-1-r': 0.3},
        'cabecas': 7.5,
    },
    'clone': {
        'macros': {'gender': 1.0, 'age': 0.5, 'muscle': 0.5, 'weight': 0.4, 'proportions': 1.0, 'height': 0.6},
        'assimetria': {},
        'cabecas': 8,
    },
}
RIG = 'game_engine'  # leve, bom para levar ao site
AFASTAMENTO = 1.25  # entre os dois na cena


def limpar_cena():
    for objeto in list(bpy.data.objects):
        bpy.data.objects.remove(objeto, do_unlink=True)


def criar_corpo(nome, ficha):
    macros = TargetService.get_default_macro_info_dict()
    macros.update(ficha['macros'])
    corpo = HumanService.create_human(macro_detail_dict=macros)
    corpo.name = nome
    pasta = os.path.join(LocationService.get_mpfb_data('targets'), 'asym')
    for alvo, peso in ficha['assimetria'].items():
        TargetService.load_target(corpo, os.path.join(pasta, alvo + '.target.gz'), weight=peso)
    esqueleto = HumanService.add_builtin_rig(corpo, RIG, import_weights=True)
    esqueleto.name = nome + '-esqueleto'
    return corpo, esqueleto


def caixa(objeto):
    grafo = bpy.context.evaluated_depsgraph_get()
    avaliado = objeto.evaluated_get(grafo)
    pontos = [avaliado.matrix_world @ v.co for v in avaliado.to_mesh().vertices]
    avaliado.to_mesh_clear()
    minimo = Vector((min(p.x for p in pontos), min(p.y for p in pontos), min(p.z for p in pontos)))
    maximo = Vector((max(p.x for p in pontos), max(p.y for p in pontos), max(p.z for p in pontos)))
    return minimo, maximo


def material_barro():
    m = bpy.data.materials.new('barro')
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (0.18, 0.18, 0.18, 1)
    bsdf.inputs['Roughness'].default_value = 0.65
    return m


def material_silhueta():
    m = bpy.data.materials.new('silhueta')
    m.use_nodes = True
    nos = m.node_tree.nodes
    nos.clear()
    saida = nos.new('ShaderNodeOutputMaterial')
    cor = nos.new('ShaderNodeEmission')
    cor.inputs['Color'].default_value = (0, 0, 0, 1)
    m.node_tree.links.new(cor.outputs[0], saida.inputs[0])
    return m


def vestir(corpo, material):
    corpo.data.materials.clear()
    corpo.data.materials.append(material)


def luz(nome, tipo, local, energia, tamanho=1.0, alvo=(0, 0, 1)):
    dados = bpy.data.lights.new(nome, tipo)
    dados.energy = energia
    if tipo == 'AREA':
        dados.size = tamanho
    objeto = bpy.data.objects.new(nome, dados)
    bpy.context.scene.collection.objects.link(objeto)
    objeto.location = local
    direcao = Vector(alvo) - Vector(local)
    objeto.rotation_euler = direcao.to_track_quat('-Z', 'Y').to_euler()
    return objeto


def camera(nome, local, alvo, orto=None, lente=85):
    dados = bpy.data.cameras.new(nome)
    if orto:
        dados.type = 'ORTHO'
        dados.ortho_scale = orto
    else:
        dados.lens = lente
    objeto = bpy.data.objects.new(nome, dados)
    bpy.context.scene.collection.objects.link(objeto)
    objeto.location = local
    objeto.rotation_euler = (Vector(alvo) - Vector(local)).to_track_quat('-Z', 'Y').to_euler()
    return objeto


def mundo(cor):
    w = bpy.context.scene.world or bpy.data.worlds.new('mundo')
    bpy.context.scene.world = w
    w.use_nodes = True
    fundo = w.node_tree.nodes.get('Background')
    fundo.inputs['Color'].default_value = (*cor, 1)
    fundo.inputs['Strength'].default_value = 1.0


def renderizar(caminho, largura, altura):
    cena = bpy.context.scene
    cena.render.resolution_x = largura
    cena.render.resolution_y = altura
    cena.render.resolution_percentage = 100
    cena.render.filepath = caminho
    bpy.ops.render.render(write_still=True)


def principal():
    limpar_cena()
    cena = bpy.context.scene
    for motor in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            cena.render.engine = motor
            break
        except TypeError:
            continue
    cena.view_settings.view_transform = 'AgX'

    pares = {}
    medidas = {}
    for i, (nome, ficha) in enumerate(CORPOS.items()):
        corpo, esqueleto = criar_corpo(nome, ficha)
        esqueleto.location.x = (i - 0.5) * AFASTAMENTO
        pares[nome] = (corpo, esqueleto)
    bpy.context.view_layer.update()
    for nome, (corpo, _) in pares.items():
        minimo, maximo = caixa(corpo)
        medidas[nome] = {'altura': maximo.z - minimo.z, 'base': minimo.z, 'x': (minimo.x + maximo.x) / 2}
        print('MEDIDA', nome, round(medidas[nome]['altura'], 4))

    barro = material_barro()
    silhueta = material_silhueta()
    altura = max(m['altura'] for m in medidas.values())
    centro = Vector((0, 0, altura / 2))

    # 1) Giro: os dois lado a lado, em 8 ângulos, em barro, com luz de
    #    estúdio (principal, recorte e preenchimento).
    for corpo, _ in pares.values():
        vestir(corpo, barro)
    mundo((0.02, 0.02, 0.022))
    luz('principal', 'AREA', (-2.2, -3.0, 2.6), 900, 2.0, centro)
    luz('recorte', 'AREA', (2.4, 2.6, 2.2), 700, 1.5, centro)
    luz('preenche', 'AREA', (3.0, -2.5, 1.0), 120, 3.0, centro)
    cam = camera('cam-giro', (0, -6.2, altura * 0.55), (0, 0, altura * 0.5), lente=60)
    cena.camera = cam
    for passo in range(8):
        angulo = math.radians(passo * 45)
        for _, esqueleto in pares.values():
            esqueleto.rotation_euler = (0, 0, angulo)
        renderizar(os.path.join(SAIDA, f'giro-{passo * 45:03d}.png'), 900, 1000)

    # 2) Proporção: de frente, em ortográfica, para a folha com as linhas de
    #    cabeça (desenhadas depois, fora do Blender).
    for _, esqueleto in pares.values():
        esqueleto.rotation_euler = (0, 0, 0)
    orto = camera('cam-orto', (0, -8, altura / 2), (0, 0, altura / 2), orto=altura * 1.08)
    cena.camera = orto
    renderizar(os.path.join(SAIDA, 'proporcao.png'), 1080, 1080)

    # 3) Silhuetas: pretas no branco, de frente, de lado e a três quartos.
    for corpo, _ in pares.values():
        vestir(corpo, silhueta)
    for luzinha in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        luzinha.hide_render = True
    mundo((1, 1, 1))
    cena.view_settings.view_transform = 'Standard'
    for nome_vista, angulo in (('frente', 0), ('tres-quartos', 45), ('lado', 90)):
        for _, esqueleto in pares.values():
            esqueleto.rotation_euler = (0, 0, math.radians(angulo))
        renderizar(os.path.join(SAIDA, f'silhueta-{nome_vista}.png'), 1080, 1080)

    # Volta ao barro e de frente, e grava o arquivo de trabalho.
    for _, esqueleto in pares.values():
        esqueleto.rotation_euler = (0, 0, 0)
    for corpo, _ in pares.values():
        vestir(corpo, barro)
    for luzinha in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        luzinha.hide_render = False
    mundo((0.02, 0.02, 0.022))
    cena.view_settings.view_transform = 'AgX'
    cena.camera = cam
    blend = os.path.join(RAIZ, 'material', 'blender', 'b7-bonecos-corpo-base.blend')
    bpy.ops.wm.save_as_mainfile(filepath=blend)

    with open(os.path.join(SAIDA, 'medidas.txt'), 'w', encoding='utf-8') as f:
        f.write(f'altura_quadro {altura * 1.08}\n')
        for nome, m in medidas.items():
            f.write(f"{nome} altura {m['altura']:.4f} base {m['base']:.4f} x {m['x']:.4f} cabecas {CORPOS[nome]['cabecas']}\n")


principal()
