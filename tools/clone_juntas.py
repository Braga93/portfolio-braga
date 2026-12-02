# Pesos suaves nas juntas do braço do clone (cotovelo e pulso): em vez do
# corte seco entre úmero e antebraço (que dobra o cotovelo num gomo chato), a
# mistura dos dois pesos se espalha por LARGURA metros em volta da junta, com
# curva suave. Não muda a malha nem a aparência; só como ela dobra. Roda
# depois de tools/clone_dedos.py (que pôs os anéis).
#
#   D:/blender/blender.exe -b material/blender/clone-agente-animado.blend -P tools/clone_juntas.py -- [--salvar]

import sys

import bpy

SALVAR = '--salvar' in sys.argv
r = bpy.data.objects['clone-rig']
corpo = bpy.data.objects['clone-corpo']
me = corpo.data
MW, AW = corpo.matrix_world, r.matrix_world
GRUPOS = {g.index: g.name for g in corpo.vertex_groups}
LARGURA = 0.10   # a mistura ocupa 10 cm (5 para cada lado da junta)
RAIO = 0.10      # até esta distância do eixo do braço
JUNTAS = {
    'L': (('UpArm.L_08', 'LowArm.L_09'), ('LowArm.L_09', 'Palm.L_010')),
    'R': (('UpArm.R_022', 'LowArm.R_023'), ('LowArm.R_023', 'Palm.R_024')),
}


def suave(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def pesar_junta(acima, abaixo, largura, raio):
    """Entre o osso de cima (acima) e o de baixo (abaixo), na junta (cauda do
    de cima), redistribui o peso que os dois têm juntos por uma curva suave
    da posição ao longo do eixo; os outros pesos do vértice ficam."""
    ba, bb = r.data.bones[acima], r.data.bones[abaixo]
    junta = AW @ ba.tail_local
    eixo_a = (AW @ ba.tail_local - AW @ ba.head_local).normalized()
    eixo_b = (AW @ bb.tail_local - AW @ bb.head_local).normalized()
    eixo = (eixo_a + eixo_b).normalized()
    ga, gb = corpo.vertex_groups[acima], corpo.vertex_groups[abaixo]
    n = 0
    for v in me.vertices:
        p = MW @ v.co
        rel = p - junta
        t = rel.dot(eixo)
        if abs(t) > largura / 2:
            continue
        if (rel - eixo * t).length > raio:
            continue
        pesos = {GRUPOS[g.group]: g.weight for g in v.groups}
        total = pesos.get(acima, 0.0) + pesos.get(abaixo, 0.0)
        if total < 0.2:
            continue  # não é do braço (manga de outro osso, mão...)
        s = suave((t + largura / 2) / largura)
        ga.add([v.index], total * (1 - s), 'REPLACE')
        gb.add([v.index], total * s, 'REPLACE')
        n += 1
    return n


for lado, juntas in JUNTAS.items():
    cot = pesar_junta(*juntas[0], LARGURA, RAIO)
    pul = pesar_junta(*juntas[1], 0.06, 0.07)
    print(f'JUNTAS {lado}: cotovelo {cot} vértices, pulso {pul} vértices')
bpy.ops.object.select_all(action='DESELECT')
corpo.select_set(True)
bpy.context.view_layer.objects.active = corpo
bpy.ops.object.vertex_group_normalize_all(lock_active=False)
if SALVAR:
    bpy.ops.wm.save_mainfile()
    print('SALVO', bpy.data.filepath)
