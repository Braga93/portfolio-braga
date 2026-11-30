# B7, etapa 4, passo 3: os materiais da roupa.
# O sobretudo do escolhido vem molhado da chuva: mais escuro, com película de
# água (brilho) onde a água pousa (ombros, faces viradas para cima) e em
# escorridos verticais. O terno do clone é lã seca: fosca, com um brilho de
# fibra rasante e só um brilho fraco de chuva nos ombros. Lentes de vidro
# preto polido, que só refletem a luz que existe na cena.
#
# Tudo é Principled BSDF com máscaras procedurais (normal do mundo e ruído),
# para assar em imagem na etapa 6 e levar ao three.js como MeshPhysical.
#
# Roda depois de bonecos_roupa.py e bonecos_roupa_escolhido.py:
#   D:/blender/blender.exe -b material/blender/b7-bonecos-etapa4.blend -P tools/bonecos_materiais.py -- <pasta>

import os
import sys

import bpy
from mathutils import Vector

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(RAIZ, 'material', 'bonecos', 'etapa4')
os.makedirs(SAIDA, exist_ok=True)

# Cada tecido: cor seca, cor molhada, aspereza seca e molhada, brilho de
# fibra (sheen) e a molhadura: base (em tudo), em cima (faces para o céu) e
# escorridos (ruído esticado na vertical).
TECIDOS = {
    'sobretudo': {'seco': (0.035, 0.034, 0.036), 'molhado': (0.012, 0.012, 0.014),
                  'aspereza': (0.62, 0.14), 'fibra': 0.25,
                  'molhadura': {'base': 0.45, 'em_cima': 0.55, 'escorridos': 0.35}},
    'terno': {'seco': (0.03, 0.03, 0.034), 'molhado': (0.02, 0.02, 0.024),
              'aspereza': (0.7, 0.3), 'fibra': 0.4,
              'molhadura': {'base': 0.0, 'em_cima': 0.35, 'escorridos': 0.0}},
    'camiseta': {'seco': (0.08, 0.08, 0.085), 'molhado': (0.05, 0.05, 0.055),
                 'aspereza': (0.85, 0.5), 'fibra': 0.3,
                 'molhadura': {'base': 0.0, 'em_cima': 0.0, 'escorridos': 0.0}},
    'calca-escolhido': {'seco': (0.04, 0.04, 0.045), 'molhado': (0.02, 0.02, 0.024),
                        'aspereza': (0.75, 0.3), 'fibra': 0.2,
                        'molhadura': {'base': 0.2, 'em_cima': 0.0, 'escorridos': 0.3}},
    'camisa': {'seco': (0.6, 0.6, 0.6), 'molhado': (0.5, 0.5, 0.52),
               'aspereza': (0.78, 0.5), 'fibra': 0.15,
               'molhadura': {'base': 0.0, 'em_cima': 0.0, 'escorridos': 0.0}},
}
# Peças lisas: cor, aspereza, película (coat) e o IOR.
LISOS = {
    'gravata': {'cor': (0.012, 0.012, 0.014), 'aspereza': 0.32, 'pelicula': 0.0, 'ior': 1.5},
    'sapato': {'cor': (0.012, 0.011, 0.011), 'aspereza': 0.28, 'pelicula': 0.6, 'ior': 1.5},
    'lente': {'cor': (0.003, 0.003, 0.004), 'aspereza': 0.04, 'pelicula': 1.0, 'ior': 1.52},
}


def no(arvore, tipo, local, **valores):
    n = arvore.nodes.new(tipo)
    n.location = local
    for chave, valor in valores.items():
        # Propriedade do nó (operation) ou valor de uma entrada (Detail).
        if hasattr(n, chave):
            setattr(n, chave, valor)
        else:
            n.inputs[chave].default_value = valor
    return n


def tecido(nome, t):
    """Lã ou algodão, com a máscara de molhado."""
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    a = m.node_tree
    a.nodes.clear()
    saida = no(a, 'ShaderNodeOutputMaterial', (900, 0))
    bsdf = no(a, 'ShaderNodeBsdfPrincipled', (600, 0))
    a.links.new(bsdf.outputs[0], saida.inputs[0])
    # O brilho de fibra é fraco e escuro: em pano preto, um sheen branco
    # acinzenta o tecido inteiro.
    bsdf.inputs['Sheen Weight'].default_value = t['fibra']
    bsdf.inputs['Sheen Roughness'].default_value = 0.4
    bsdf.inputs['Sheen Tint'].default_value = (0.25, 0.25, 0.27, 1)
    bsdf.inputs['Coat Roughness'].default_value = 0.05

    geo = no(a, 'ShaderNodeNewGeometry', (-1200, 0))
    # Em cima: a face virada para o céu recebe a chuva (z da normal no mundo).
    sep = no(a, 'ShaderNodeSeparateXYZ', (-1000, 100))
    a.links.new(geo.outputs['Normal'], sep.inputs[0])
    em_cima = no(a, 'ShaderNodeMapRange', (-800, 100))
    em_cima.inputs['From Min'].default_value = 0.25
    em_cima.inputs['From Max'].default_value = 0.85
    a.links.new(sep.outputs['Z'], em_cima.inputs['Value'])
    # Escorridos: ruído esticado na vertical (fino em x e y, longo em z).
    coord = no(a, 'ShaderNodeTexCoord', (-1200, -250))
    esticar = no(a, 'ShaderNodeMapping', (-1000, -250))
    esticar.inputs['Scale'].default_value = (60, 60, 4)
    a.links.new(coord.outputs['Object'], esticar.inputs['Vector'])
    ruido = no(a, 'ShaderNodeTexNoise', (-800, -250), Detail=3.0, Roughness=0.6)
    ruido.inputs['Scale'].default_value = 1.0
    a.links.new(esticar.outputs['Vector'], ruido.inputs['Vector'])
    escorre = no(a, 'ShaderNodeMapRange', (-600, -250))
    escorre.inputs['From Min'].default_value = 0.52
    escorre.inputs['From Max'].default_value = 0.68
    a.links.new(ruido.outputs['Fac'], escorre.inputs['Value'])

    # Molhado = base + em cima * peso + escorridos * peso (limitado a 1).
    w = t['molhadura']
    p1 = no(a, 'ShaderNodeMath', (-400, 100), operation='MULTIPLY')
    p1.inputs[1].default_value = w['em_cima']
    a.links.new(em_cima.outputs['Result'], p1.inputs[0])
    # Os escorridos só nas faces em pé: vistos de cima, o ruído esticado vira
    # manchas soltas, e ali quem molha é a máscara de "em cima".
    em_pe = no(a, 'ShaderNodeMath', (-600, -50), operation='SUBTRACT')
    em_pe.use_clamp = True
    em_pe.inputs[0].default_value = 1.0
    a.links.new(em_cima.outputs['Result'], em_pe.inputs[1])
    so_em_pe = no(a, 'ShaderNodeMath', (-500, -250), operation='MULTIPLY')
    a.links.new(escorre.outputs['Result'], so_em_pe.inputs[0])
    a.links.new(em_pe.outputs[0], so_em_pe.inputs[1])
    p2 = no(a, 'ShaderNodeMath', (-400, -250), operation='MULTIPLY')
    p2.inputs[1].default_value = w['escorridos']
    a.links.new(so_em_pe.outputs[0], p2.inputs[0])
    soma = no(a, 'ShaderNodeMath', (-200, 0), operation='ADD')
    a.links.new(p1.outputs[0], soma.inputs[0])
    a.links.new(p2.outputs[0], soma.inputs[1])
    molhado = no(a, 'ShaderNodeMath', (0, 0), operation='ADD')
    molhado.use_clamp = True
    molhado.inputs[1].default_value = w['base']
    a.links.new(soma.outputs[0], molhado.inputs[0])

    cor = no(a, 'ShaderNodeMix', (300, 200))
    cor.data_type = 'RGBA'
    cor.inputs['A'].default_value = (*t['seco'], 1)
    cor.inputs['B'].default_value = (*t['molhado'], 1)
    a.links.new(molhado.outputs[0], cor.inputs['Factor'])
    a.links.new(cor.outputs['Result'], bsdf.inputs['Base Color'])
    aspereza = no(a, 'ShaderNodeMapRange', (300, -50))
    aspereza.inputs['To Min'].default_value = t['aspereza'][0]
    aspereza.inputs['To Max'].default_value = t['aspereza'][1]
    a.links.new(molhado.outputs[0], aspereza.inputs['Value'])
    a.links.new(aspereza.outputs['Result'], bsdf.inputs['Roughness'])
    # A película de água: só onde está bem molhado.
    pelicula = no(a, 'ShaderNodeMapRange', (300, -250))
    pelicula.inputs['From Min'].default_value = 0.5
    pelicula.inputs['From Max'].default_value = 1.0
    pelicula.inputs['To Max'].default_value = 0.8
    a.links.new(molhado.outputs[0], pelicula.inputs['Value'])
    a.links.new(pelicula.outputs['Result'], bsdf.inputs['Coat Weight'])
    return m


def liso(nome, t):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*t['cor'], 1)
    bsdf.inputs['Roughness'].default_value = t['aspereza']
    bsdf.inputs['Coat Weight'].default_value = t['pelicula']
    bsdf.inputs['Coat Roughness'].default_value = 0.03
    bsdf.inputs['IOR'].default_value = t['ior']
    return m


def luz(nome, local, energia, tamanho, alvo, cor=(1, 1, 1)):
    dados = bpy.data.lights.new(nome, 'AREA')
    dados.energy = energia
    dados.size = tamanho
    dados.color = cor
    objeto = bpy.data.objects.new(nome, dados)
    bpy.context.scene.collection.objects.link(objeto)
    objeto.location = local
    objeto.rotation_euler = (Vector(alvo) - Vector(local)).to_track_quat('-Z', 'Y').to_euler()


def luzes_de_chuva(alvo, escala):
    """Noite de chuva: luz fria e alta (o céu da cidade), recorte por trás
    para a água brilhar nos ombros, e pouco preenchimento."""
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o, do_unlink=True)
    a = Vector(alvo)
    luz('ceu', a + Vector((-0.3, -0.4, 1.2)) * escala, 70 * escala ** 2, 0.8 * escala, a, (0.85, 0.92, 1.0))
    luz('recorte', a + Vector((0.8, 0.7, 0.5)) * escala, 60 * escala ** 2, 0.25 * escala, a, (0.9, 0.95, 1.0))
    luz('principal', a + Vector((-0.7, -0.8, 0.3)) * escala, 25 * escala ** 2, 0.5 * escala, a)
    luz('preenche', a + Vector((0.8, -0.6, -0.1)) * escala, 4 * escala ** 2, 1.0 * escala, a)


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
    for nome, t in TECIDOS.items():
        tecido(nome, t)
    for nome, t in LISOS.items():
        liso(nome, t)
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.hide_render = False

    cena = bpy.context.scene
    cena.eevee.use_raytracing = True  # reflexo de tela: a água e a lente refletem o que há na cena
    # Exposição de noite: o preto do pano tem que ler como preto.
    cena.view_settings.exposure = -1.8

    clone = bpy.data.objects['clone-esqueleto'].matrix_world.translation
    escolhido = bpy.data.objects['escolhido-esqueleto'].matrix_world.translation
    meio = (clone + escolhido) / 2 + Vector((0, 0, 0.95))
    luzes_de_chuva(meio, 2.6)
    for vista, d in (('frente', (0, -1, 0.08)), ('tres-quartos', (-0.75, -0.75, 0.12)), ('costas', (0.3, 1, 0.15))):
        camera(meio, d, 5.2, lente=50)
        renderizar(os.path.join(SAIDA, f'materiais-{vista}.png'), 1200, 1000)

    perto = [
        ('ombro-escolhido', escolhido + Vector((0.12, -0.05, 1.42)), (-0.5, -1, 0.5), 0.9),
        ('saia-escolhido', escolhido + Vector((0, -0.05, 0.7)), (-0.6, -1, 0.15), 1.4),
        ('ombro-clone', clone + Vector((0.1, -0.05, 1.45)), (-0.5, -1, 0.5), 0.9),
        ('oculos-clone', clone + Vector((0, -0.05, 1.72)), (-0.6, -1, 0.1), 0.6),
    ]
    for nome, alvo, d, dist in perto:
        luzes_de_chuva(alvo, 1.0)
        camera(alvo, d, dist)
        renderizar(os.path.join(SAIDA, f'materiais-{nome}.png'), 900, 900)

    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, 'material', 'blender', 'b7-bonecos-etapa4.blend'))


# Só quando rodado direto: tools/bonecos_pontos_osso.py usa a luz de chuva daqui.
if __name__ == '__main__':
    principal()
