# A pílula da última seção (docs/portfolio/pilulas/Plano das pílulas.md, PL1): uma cápsula
# de duas metades, modelada por nós. Nada de terceiros, nada a creditar.
#
# Rodar (sem interface, não toca em nenhuma sessão aberta do Blender):
#   D:/blender/blender.exe -b --factory-startup --python-exit-code 1 -P tools/pilula.py -- <pasta de saída>
#
# Escreve na pasta de saída (fora do Git, em material/):
#   pilula.blend            o modelo, com os dois materiais
#   pilula-vermelha.png     a prévia, com fundo transparente
#   pilula-azul.png
#
# A forma: 1 de comprimento por 0,34 de largura (perto de uma cápsula de verdade,
# 21,7 x 7,6 mm). A tampa é 4% mais larga que o corpo e deixa um degrau fino, que
# é o detalhe que dá escala na mão do gigante. O glb do site sai na PL4.

import math
import os
import sys

import bmesh
import bpy

SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(os.path.dirname(__file__), '..', 'material', 'pilulas')
os.makedirs(SAIDA, exist_ok=True)

COMPRIMENTO = 1.0
RAIO_CORPO = 0.165
RAIO_TAMPA = 0.172
EMENDA = -0.06  # onde a tampa acaba, ao longo do eixo
GOMOS = 40  # em volta
ANEIS = 10  # em cada ponta redonda
# As cores do site (src/data/cores.js): PILULA_VERMELHA e PILULA_AZUL.
CORES = {'vermelha': (0xC8, 0x10, 0x2E), 'azul': (0x1F, 0x4F, 0xD8)}


def perfil():
    """Os pontos (x, raio) do contorno, de uma ponta à outra do eixo X."""
    pontos = []
    meio = COMPRIMENTO / 2
    for i in range(1, ANEIS + 1):  # a ponta redonda do corpo (sem o polo)
        a = (i / ANEIS) * math.pi / 2
        pontos.append((-meio + RAIO_CORPO * (1 - math.cos(a)), RAIO_CORPO * math.sin(a)))
    pontos.append((EMENDA, RAIO_CORPO))
    pontos.append((EMENDA + 0.003, RAIO_TAMPA))  # o degrau da tampa
    pontos.append((EMENDA + 0.012, RAIO_TAMPA))  # segura o degrau no sombreado liso
    for i in range(ANEIS, 0, -1):  # a ponta redonda da tampa
        a = (i / ANEIS) * math.pi / 2
        pontos.append((meio - RAIO_TAMPA * (1 - math.cos(a)), RAIO_TAMPA * math.sin(a)))
    return pontos


def criar_malha():
    bm = bmesh.new()
    meio = COMPRIMENTO / 2
    aneis = []
    for x, r in perfil():
        aneis.append([bm.verts.new((x, r * math.cos(2 * math.pi * g / GOMOS), r * math.sin(2 * math.pi * g / GOMOS))) for g in range(GOMOS)])
    polo_a = bm.verts.new((-meio, 0, 0))
    polo_b = bm.verts.new((meio, 0, 0))
    for g in range(GOMOS):
        h = (g + 1) % GOMOS
        bm.faces.new((polo_a, aneis[0][h], aneis[0][g]))
        for a, b in zip(aneis, aneis[1:]):
            bm.faces.new((a[g], a[h], b[h], b[g]))
        bm.faces.new((polo_b, aneis[-1][g], aneis[-1][h]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    malha = bpy.data.meshes.new('Pilula')
    bm.to_mesh(malha)
    bm.free()
    for face in malha.polygons:
        face.use_smooth = True
    return malha


def linear(c):
    c /= 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def criar_material(nome, cor):
    material = bpy.data.materials.new('Pilula ' + nome)
    nos = material.node_tree
    bsdf = next(n for n in nos.nodes if n.type == 'BSDF_PRINCIPLED')
    rgba = (*[linear(c) for c in cor], 1)
    bsdf.inputs['Base Color'].default_value = rgba
    bsdf.inputs['Roughness'].default_value = 0.16
    bsdf.inputs['Coat Weight'].default_value = 0.6
    bsdf.inputs['Coat Roughness'].default_value = 0.05
    bsdf.inputs['Subsurface Weight'].default_value = 0.35
    bsdf.inputs['Subsurface Radius'].default_value = (0.08, 0.08, 0.08)
    bsdf.inputs['Emission Color'].default_value = rgba
    bsdf.inputs['Emission Strength'].default_value = 0.55  # a luz por dentro
    return material


def montar_cena():
    cena = bpy.context.scene
    for objeto in list(bpy.data.objects):  # a cena de fábrica, criada agora por este processo
        bpy.data.objects.remove(objeto)
    pilula = bpy.data.objects.new('Pilula', criar_malha())
    cena.collection.objects.link(pilula)
    materiais = {nome: criar_material(nome, cor) for nome, cor in CORES.items()}
    pilula.data.materials.append(materiais['vermelha'])

    # A câmera olha de frente e um pouco de cima, como quem vê a palma aberta.
    camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 1.5
    camera.location = (0, -3.2, 2.2)
    camera.rotation_euler = (math.atan2(3.2, 2.2), 0, 0)
    cena.collection.objects.link(camera)
    cena.camera = camera

    # Uma luz larga e fria, de cima e de trás: só para o reflexo comprido no gel.
    luz = bpy.data.objects.new('Reflexo', bpy.data.lights.new('Reflexo', 'AREA'))
    luz.data.shape = 'RECTANGLE'
    luz.data.size, luz.data.size_y = 3.2, 0.5
    luz.data.energy = 55
    luz.data.color = (0.86, 0.94, 1.0)
    luz.location = (0, 1.1, 2.4)
    luz.rotation_euler = (math.radians(-24), 0, 0)
    cena.collection.objects.link(luz)

    mundo = bpy.data.worlds.new('Vazio')
    mundo.node_tree.nodes['Background'].inputs['Color'].default_value = (0, 0, 0, 1)
    cena.world = mundo

    cena.render.engine = 'CYCLES'
    cena.cycles.samples = 128
    cena.cycles.use_denoising = True
    cena.render.film_transparent = True
    cena.render.resolution_x, cena.render.resolution_y = 900, 520
    cena.render.image_settings.file_format = 'PNG'
    cena.render.image_settings.color_mode = 'RGBA'
    cena.view_settings.view_transform = 'Standard'  # as cores do site, sem o AgX lavando
    return cena, pilula, materiais


cena, pilula, materiais = montar_cena()
relato = {
    'vertices': len(pilula.data.vertices),
    'triangulos': sum(len(f.vertices) - 2 for f in pilula.data.polygons),
    'dimensoes': [round(v, 4) for v in pilula.dimensions],
}
for nome, giro in (('vermelha', -9), ('azul', 11)):
    pilula.data.materials[0] = materiais[nome]
    pilula.rotation_euler = (0, 0, math.radians(giro))
    cena.render.filepath = os.path.join(SAIDA, f'pilula-{nome}.png')
    bpy.ops.render.render(write_still=True)
pilula.rotation_euler = (0, 0, 0)
pilula.data.materials[0] = materiais['vermelha']
pilula.data.materials.append(materiais['azul'])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SAIDA, 'pilula.blend'))
print('@@JSON@@', relato)
