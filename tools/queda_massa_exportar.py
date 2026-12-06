# Queda (B7), F2b: grava a massa de clones (material/blender/queda-massa.blend,
# feita por tools/queda_massa.py) num GLB bruto, que tools/gerar_massa.mjs
# comprime para o site (public/queda/massa.glb).
#
# - Os dois clipes saem das faixas do NLA: o exportador junta numa animação só
#   as faixas de mesmo nome de todos os objetos ('laco' e 'historia').
# - Cada corpo vai com UMA malha e UM material. No arquivo do boneco o clone tem
#   três malhas e seis materiais; no site a massa é desenhada inteira com um
#   material só (a sombra da paleta e a luz de trás), então seis desenhos por
#   corpo seriam cinco de sobra. A junção é feita aqui, numa cópia: o arquivo
#   do boneco e o .blend da massa não mudam.
# - Os números que o site precisa (taxa, quadros de cada clipe, os marcos que
#   ligam a história ao progresso) vão num JSON ao lado, que o gerar_massa.mjs
#   põe nos extras da cena.
#
#   D:/blender/blender.exe -b material/blender/queda-massa.blend -P tools/queda_massa_exportar.py -- material/queda/massa/massa-bruta.glb

import json
import os
import sys

import bmesh
import bpy

saida = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
cena = bpy.context.scene
dados = json.loads(cena['massa'])
centro = bpy.data.objects['massa']
rigs = [bpy.data.objects[nome] for nome in dados['grupos'] if nome != 'massa']


def filhos(rig):
    return sorted((o for o in bpy.data.objects if o.parent == rig and o.type == 'MESH'), key=lambda o: o.name)


# ---- uma malha só, com um material só, para todos os corpos
partes = filhos(rigs[0])
grupos = [g.name for g in partes[0].vertex_groups]
for parte in partes[1:]:
    # os pesos vão pelo índice do grupo: as três malhas precisam ter os grupos na mesma ordem
    assert [g.name for g in parte.vertex_groups] == grupos, parte.name
junta = bmesh.new()
for parte in partes:
    junta.from_mesh(parte.data)
malha = bpy.data.meshes.new('massa-corpo')
junta.to_mesh(malha)
junta.free()
material = bpy.data.materials.new('massa')
malha.materials.clear()
malha.materials.append(material)
malha.polygons.foreach_set('material_index', [0] * len(malha.polygons))
malha.update()
print('MALHA', len(malha.vertices), 'vértices,', len(malha.polygons), 'faces, de', [p.name for p in partes])

corpos = []
for rig in rigs:
    for parte in filhos(rig):
        bpy.data.objects.remove(parte)
    corpo = bpy.data.objects.new(f'{rig.name}-malha', malha)
    cena.collection.objects.link(corpo)
    corpo.parent = rig
    for nome in grupos:
        corpo.vertex_groups.new(name=nome)
    corpo.modifiers.new('esqueleto', 'ARMATURE').object = rig
    corpos.append(corpo)

# ---- só a massa vai para o arquivo (o escolhido da cena é referência de pose)
bpy.ops.object.select_all(action='DESELECT')
for o in [centro] + rigs + corpos:
    o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=saida,
    use_selection=True,
    export_format='GLB',
    export_animation_mode='NLA_TRACKS',  # uma animação por nome de faixa, com todos os corpos dentro
    export_force_sampling=True,  # uma chave por quadro, o que o Blender calculou
    export_optimize_animation_size=True,  # canal que não muda fica com 2 chaves (o gerar_massa.mjs os tira)
    export_def_bones=True,
    export_extras=False,
)
clipes = dados['clipes']
resumo = {
    'fps': dados['fps'],
    'laco': clipes['laco']['ate'] - clipes['laco']['de'],
    'historia': clipes['historia']['ate'] - clipes['historia']['de'],
    'marcos': clipes['historia']['marcos'],
}
with open(os.path.splitext(saida)[0] + '.json', 'w', encoding='utf-8') as arq:
    json.dump(resumo, arq)
print('GLB', saida, f'{os.path.getsize(saida) / 1e6:.1f} MB;', len(rigs), 'corpos;', resumo)
