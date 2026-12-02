# Clone: refaz o rig do modelo "Low Poly Male Character" (alicewithalex,
# Sketchfab, CC BY 4.0) em metros, de pé, sem as escalas de 100 encaixadas
# que vêm do FBX do Sketchfab (por causa delas, exportar pelo Blender deitava
# o boneco).
#
# Mantém: as malhas (vértices na posição em que aparecem), os materiais, os
# grupos de vértices (os pesos) e os nomes dos ossos. Muda: a escala (1,85 m),
# o esqueleto (um novo, com os ossos onde eles aparecem de fato no boneco, e
# as pontas refeitas onde vinham absurdas) e a hierarquia (só o rig e as
# malhas). A pose de descanso continua em T.
#
#   D:/blender/blender.exe -b --factory-startup -P tools/clone_agente_rig.py -- <entrada.glb> <saída.glb> <saída.blend>

import sys

import bpy
from mathutils import Vector

ENTRADA, SAIDA_GLB, SAIDA_BLEND = sys.argv[sys.argv.index('--') + 1:][:3]
ALTURA = 1.85
FORA = ('_rootJoint', 'Root_01', 'FootIK', 'Pole')  # raiz vazia e alvos de IK sem peso


def fora(nome):
    return nome.endswith(tuple(f'_end_{i:03d}' for i in range(100))) or '_end' in nome or nome.startswith(FORA)


def principal():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=ENTRADA)
    for o in [o for o in bpy.data.objects if o.type == 'MESH' and not any(o.data.materials)]:
        bpy.data.objects.remove(o)
    velho = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    malhas = [o for o in bpy.data.objects if o.type == 'MESH']
    dg = bpy.context.evaluated_depsgraph_get()

    # 1. as malhas como aparecem, no mundo
    posicoes = {}
    for o in malhas:
        ev = o.evaluated_get(dg)
        posicoes[o.name] = [ev.matrix_world @ v.co for v in ev.data.vertices]
        assert len(posicoes[o.name]) == len(o.data.vertices)
    tudo = [p for ps in posicoes.values() for p in ps]
    z0, z1 = min(p.z for p in tudo), max(p.z for p in tudo)
    k = ALTURA / (z1 - z0)
    print('ALTURA original', round(z1 - z0, 3), 'unidades; fator', k)

    def m(p):  # mundo velho -> metros, pés em z = 0
        return Vector((p.x * k, p.y * k, (p.z - z0) * k))

    # 2. os ossos como aparecem (pose atual), no mundo
    mw = velho.matrix_world
    cab = {pb.name: m(mw @ pb.head) for pb in velho.pose.bones}
    pon = {pb.name: m(mw @ pb.tail) for pb in velho.pose.bones}
    pais = {b.name: (b.parent.name if b.parent else None) for b in velho.data.bones}
    filhos = {n: [c for c, p in pais.items() if p == n and not fora(c)] for n in pais}
    usados = {g.name for o in malhas for g in o.vertex_groups}
    pesados = set()
    for o in malhas:
        nomes = {g.index: g.name for g in o.vertex_groups}
        for v in o.data.vertices:
            for g in v.groups:
                if g.weight > 1e-4:
                    pesados.add(nomes[g.group])
    perdidos = sorted(n for n in pesados if fora(n))
    print('GRUPOS com peso em ossos que saem:', perdidos)
    assert not perdidos

    def ponta(n):
        ch = filhos[n]
        preferido = {'Base_02': None, 'Chest_04': 'Neck_05', 'Palm.L_010': 'f2.1.l_011', 'Palm.R_024': 'f2.1.r_025'}
        if n in preferido:
            alvo = preferido[n]
            return cab[alvo] if alvo else cab[n] + Vector((0, 0, 0.07))
        if n.startswith('Pelvis'):
            pernas = [c for c in ch if c.startswith('UpLeg')]
            return sum((cab[c] for c in pernas), Vector()) / len(pernas)
        if len(ch) == 1:
            return cab[ch[0]]
        if n.startswith('Head'):
            return cab[n] + Vector((0, 0, 0.21))
        # pontas (dedos da ponta, dedo do pé): segue a direção do pai
        pai = pais[n]
        d = (cab[n] - cab[pai]).normalized() if pai and (cab[n] - cab[pai]).length > 1e-5 else Vector((0, 0, 0.03))
        t = pon[n]
        if (t - cab[n]).length < 0.08:  # a ponta original é crível (o dedo do pé)
            return t
        comp = (cab[n] - cab[pai]).length * 0.85 if pai else 0.03
        return cab[n] + d * comp

    # 3. o rig novo
    dados = bpy.data.armatures.new('clone-rig')
    rig = bpy.data.objects.new('clone-rig', dados)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    ordem = [b.name for b in velho.data.bones if not fora(b.name)]
    for n in ordem:
        b = dados.edit_bones.new(n)
        b.head, b.tail = cab[n], ponta(n)
        eixo = (b.tail - b.head).normalized()
        b.align_roll(Vector((0, 0, 1)) if abs(eixo.z) < 0.7 and abs(eixo.x) < 0.7 else Vector((0, -1, 0)))
        eb[n] = b
    for n in ordem:
        p = pais[n]
        while p and fora(p):
            p = pais[p]
        if p:
            eb[n].parent = eb[p]
            eb[n].use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')

    # 4. malhas novas, com os mesmos grupos, presas ao rig novo
    for o in malhas:
        me = o.data.copy()
        me.name = o.name.replace('Object', 'clone-malha')
        for v, p in zip(me.vertices, posicoes[o.name]):
            v.co = m(p)
        if 'custom_normal' in me.attributes:
            me.attributes.remove(me.attributes['custom_normal'])
        for poly in me.polygons:
            poly.use_smooth = False  # facetado, como no original
        nome = {'clone-cabelo': 'clone-cabelo', 'clone-calca': 'clone-calcao'}.get(me.materials[0].name, 'clone-corpo')
        me.name = nome
        novo = bpy.data.objects.new(nome, me)
        for g in o.vertex_groups:  # mesma ordem: o índice de cada peso continua apontando para o mesmo osso
            novo.vertex_groups.new(name=g.name)
        bpy.context.scene.collection.objects.link(novo)
        novo.parent = rig
        mod = novo.modifiers.new('rig', 'ARMATURE')
        mod.object = rig
        print('MALHA', novo.name, len(me.vertices), 'v', [mt.name for mt in me.materials])

    # 5. tira o resto e salva
    for o in list(bpy.data.objects):
        if o != rig and o.parent != rig:
            bpy.data.objects.remove(o)
    for col in (bpy.data.meshes, bpy.data.armatures):
        for d in list(col):
            if d.users == 0:
                col.remove(d)
    print('OSSOS', len(dados.bones))
    bpy.ops.wm.save_as_mainfile(filepath=SAIDA_BLEND)
    bpy.ops.export_scene.gltf(filepath=SAIDA_GLB, export_format='GLB', export_skins=True,
                              export_animations=False, export_apply=False)
    print('SALVO', SAIDA_BLEND, SAIDA_GLB)


principal()
