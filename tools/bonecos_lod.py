# B7, etapa 4, passo 5: os níveis de detalhe (LOD) do clone, para as camadas
# de trás da pirâmide da queda.
#   LOD1 = 50% dos triângulos (camadas 3 a 5), LOD2 = 25% (camadas 6 e 7).
#
# Segue o método da skill blender-game-optimization (make_lods.py: Decimate
# COLLAPSE em cópia, com limpeza antes), com duas diferenças nossas:
# - o LOD continua preso ao esqueleto (a skill aplica e apaga os modificadores,
#   e o boneco perderia o esqueleto);
# - depois do Decimate, volta a junção de planos (dissolve limitado) e o
#   sombreado chapado, para o LOD manter o estilo facetado.
# Peças pequenas demais (os óculos) não são reduzidas.
#
# Roda depois de bonecos_pontos_osso.py:
#   D:/blender/blender.exe -b material/blender/b7-bonecos-etapa4.blend -P tools/bonecos_lod.py -- <pasta>

import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bonecos_materiais as M  # noqa: E402

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(RAIZ, 'material', 'bonecos', 'etapa4')

PECAS = ['clone', 'clone-paleto', 'clone-calca', 'clone-sapatos', 'clone-camisa', 'clone-oculos']
NIVEIS = {1: 0.5, 2: 0.25}
MINIMO = 150  # peças com menos triângulos que isso ficam como estão
ANGULO = 7


def triangulos(objeto):
    return sum(len(p.vertices) - 2 for p in objeto.data.polygons)


def copiar(fonte, nome, colecao):
    novo = fonte.copy()
    novo.data = fonte.data.copy()
    novo.name = novo.data.name = nome
    colecao.objects.link(novo)
    return novo


def reduzir(objeto, razao):
    """Decimate em edição (o modificador de esqueleto fica), depois os planos
    voltam a se juntar e o sombreado fica chapado."""
    for o in bpy.context.selected_objects:
        o.select_set(False)
    objeto.hide_set(False)
    objeto.select_set(True)
    bpy.context.view_layer.objects.active = objeto
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_mode(type='FACE')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=0.0001)
    bpy.ops.mesh.decimate(ratio=razao, use_symmetry=True, symmetry_axis='X')
    bpy.ops.mesh.dissolve_limited(angle_limit=math.radians(ANGULO), delimit={'NORMAL', 'MATERIAL'})
    bpy.ops.mesh.dissolve_degenerate(threshold=0.001)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.mesh.faces_shade_flat()
    bpy.ops.object.mode_set(mode='OBJECT')


def principal():
    resumo = []
    for nivel, razao in NIVEIS.items():
        nome_col = f'clone-LOD{nivel}'
        velha = bpy.data.collections.get(nome_col)
        if velha:
            for o in list(velha.objects):
                bpy.data.objects.remove(o, do_unlink=True)
            bpy.data.collections.remove(velha)
        colecao = bpy.data.collections.new(nome_col)
        bpy.context.scene.collection.children.link(colecao)
        total = 0
        for nome in PECAS:
            fonte = bpy.data.objects[nome]
            lod = copiar(fonte, f'{nome}_LOD{nivel}', colecao)
            if triangulos(fonte) >= MINIMO:
                reduzir(lod, razao)
            t = triangulos(lod)
            total += t
            resumo.append(f'LOD{nivel} {nome}: {triangulos(fonte)} -> {t}')
        resumo.append(f'LOD{nivel} total: {total}')
    resumo.insert(0, f'LOD0 total: {sum(triangulos(bpy.data.objects[n]) for n in PECAS)}')
    print('\n'.join(resumo))

    # Prévias: cada nível sozinho, de perto (para ver o que se perde) e de
    # longe (o tamanho que terá na tela).
    cena = bpy.context.scene
    grupos = {0: [bpy.data.objects[n] for n in PECAS]}
    for nivel in NIVEIS:
        grupos[nivel] = list(bpy.data.collections[f'clone-LOD{nivel}'].objects)
    todos = [o for g in grupos.values() for o in g]
    esqueleto = bpy.data.objects['clone-esqueleto']
    centro = esqueleto.matrix_world @ Vector((0, 0, 0.95))
    for o in bpy.data.objects:
        if o.type == 'MESH' and o not in todos:
            o.hide_render = True
    for nivel, objetos in grupos.items():
        for o in todos:
            o.hide_render = o not in objetos
        M.luzes_de_chuva(centro, 2.6)
        M.camera(centro, (-0.6, -1, 0.1), 3.4, lente=50)
        M.renderizar(os.path.join(SAIDA, f'lod{nivel}-clone.png'), 700, 1000)
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.hide_render = o.name.endswith(('_LOD1', '_LOD2'))
    for nivel in NIVEIS:
        for o in grupos[nivel]:
            o.hide_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, 'material', 'blender', 'b7-bonecos-etapa4.blend'))
    with open(os.path.join(SAIDA, 'resumo-lod.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(resumo) + '\n')


principal()
