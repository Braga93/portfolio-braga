# A câmera do site e a cena de luz para julgar (fase 0 do plano da massa,
# aba "Coreografia dos clones"). Roda dentro do Blender, importado por um
# script com -P.

import math

import bpy
from mathutils import Vector

cena = bpy.context.scene


# ------------------------------------------------------------ a câmera do site, no Blender
# A cena da queda (src/render/scenes/ensaio-queda.js) olha de uma câmera com
# FOV vertical FOV_CIDADE (60,655°) e põe o escolhido em LUGAR_ESCOLHIDO
# (0, -2,5, -16) dentro do grupo "frente", onde o enxame tem escala 0,5: ou
# seja, 1 unidade do site = 2 m do Blender, e a câmera fica 32 m "atrás" e 5 m
# acima dele. Eixos: o site tem y para cima e a câmera olha para -z; aqui z é
# para cima e a frente da cena é +y.
def camera_do_site(nome, lugar_dele, fov_graus=60.655, aspecto=9 / 16, lugar_escolhido=(0, -2.5, -16),
                   metros_por_unidade=2.0, lente_mm=None, resolucao=900):
    """Cria a câmera que vê 'lugar_dele' (em metros do Blender) como a câmera
    do site vê o escolhido. Devolve o objeto da câmera."""
    sx, sy, sz = lugar_escolhido
    desloc = Vector((-sx, sz, -sy)) * metros_por_unidade  # do escolhido para a câmera, já nos eixos daqui
    cd = bpy.data.cameras.new(nome)
    cd.sensor_fit = 'VERTICAL'
    cd.sensor_height = 24.0
    cd.lens = lente_mm if lente_mm else 12.0 / math.tan(math.radians(fov_graus) / 2)
    cam = bpy.data.objects.new(nome, cd)
    cena.collection.objects.link(cam)
    cam.location = Vector(lugar_dele) + desloc
    cam.rotation_euler = (Vector(lugar_dele) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cena.render.resolution_x = int(resolucao * aspecto) if aspecto < 1 else resolucao
    cena.render.resolution_y = resolucao if aspecto < 1 else int(resolucao / aspecto)
    return cam


# ------------------------------------------------------------ a cena de luz para julgar
# Não é a luz final do site (etapa 8): é a luz que deixa julgar drama nas
# prévias, no lugar do cinza chapado: céu escuro de tempestade, luz de
# recorte vinda de cima e de trás, um preenchimento fraco e frio, a luz verde
# fraca no peito dele, e chuva procedural (geometry nodes, sem cache).
def iluminar_cinema(peito=None, verde_forca=18.0, chuva=True, caixa_chuva=(16, 16, 20), centro_chuva=(0, 0, 4)):
    mundo = bpy.data.worlds.new('mundo-tempestade')
    mundo.use_nodes = True
    fundo = mundo.node_tree.nodes['Background']
    fundo.inputs['Color'].default_value = (0.012, 0.016, 0.022, 1)
    fundo.inputs['Strength'].default_value = 1.0
    cena.world = mundo
    for nome, energia, cor, rot in (('recorte', 3.0, (0.75, 0.85, 1.0), (-55, 0, 160)),
                                   ('chave', 1.1, (0.8, 0.86, 0.95), (50, 0, -40)),
                                   ('preenche', 0.35, (0.5, 0.6, 0.75), (70, 0, 60))):
        d = bpy.data.lights.new(nome, 'SUN')
        d.energy, d.angle, d.color = energia, 0.35, cor
        o = bpy.data.objects.new(nome, d)
        cena.collection.objects.link(o)
        o.rotation_euler = tuple(math.radians(a) for a in rot)
    verde = None
    if peito is not None:
        ld = bpy.data.lights.new('luz-peito', 'POINT')
        ld.color, ld.energy, ld.shadow_soft_size = (0.35, 1.0, 0.45), verde_forca, 0.25
        verde = bpy.data.objects.new('luz-peito', ld)
        cena.collection.objects.link(verde)
        verde.parent = peito
    for nome in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            cena.render.engine = nome
            break
        except TypeError:
            continue
    if chuva:
        chuva_procedural(caixa_chuva, centro_chuva)
    return verde


def chuva_procedural(caixa, centro, gotas=2600, velocidade=14.0, comprimento=0.7, grossura=0.011):
    """Chuva por geometry nodes: pontos numa caixa, cada um descendo com o
    tempo da cena e voltando ao topo (módulo), instanciando um traço fino.
    Sem cache: qualquer quadro avulso rende certo."""
    lx, ly, lz = caixa
    # o traço de uma gota: duas lâminas cruzadas
    malha = bpy.data.meshes.new('gota')
    r = grossura
    malha.from_pydata([(-r, 0, 0), (r, 0, 0), (r, 0, comprimento), (-r, 0, comprimento),
                       (0, -r, 0), (0, r, 0), (0, r, comprimento), (0, -r, comprimento)], [],
                      [(0, 1, 2, 3), (4, 5, 6, 7)])
    gota = bpy.data.objects.new('gota', malha)
    cena.collection.objects.link(gota)
    gota.hide_render = True
    gota.hide_viewport = True
    mat = bpy.data.materials.new('gota-mat')
    mat.use_nodes = True
    b = mat.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.8, 0.9, 1.0, 1)
    b.inputs['Emission Color'].default_value = (0.75, 0.85, 1.0, 1)
    b.inputs['Emission Strength'].default_value = 1.4
    b.inputs['Alpha'].default_value = 0.5
    try:
        mat.blend_method = 'BLEND'
    except (AttributeError, TypeError):
        pass
    malha.materials.append(mat)
    # a caixa que emite (um objeto vazio de malha com o modificador de nós)
    caixa_malha = bpy.data.meshes.new('chuva')
    caixa_malha.from_pydata([(0, 0, 0)], [], [])
    chuva = bpy.data.objects.new('chuva', caixa_malha)
    chuva.location = centro
    cena.collection.objects.link(chuva)
    mod = chuva.modifiers.new('chuva', 'NODES')
    arvore = bpy.data.node_groups.new('chuva', 'GeometryNodeTree')
    arvore.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    arvore.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    n = arvore.nodes
    sai = n.new('NodeGroupOutput')
    cubo = n.new('GeometryNodeMeshCube')
    cubo.inputs['Size'].default_value = (lx, ly, lz)
    m2v = n.new('GeometryNodeMeshToVolume')
    m2v.inputs['Density'].default_value = 1.0
    try:
        m2v.resolution_mode = 'VOXEL_SIZE'
        m2v.inputs['Voxel Size'].default_value = 0.5
    except (AttributeError, TypeError, KeyError):
        pass
    pontos = n.new('GeometryNodeDistributePointsInVolume')
    try:
        pontos.mode = 'DENSITY_RANDOM'  # versões antigas; nas novas o padrão já é aleatório
    except AttributeError:
        pass
    pontos.inputs['Density'].default_value = gotas / (lx * ly * lz)
    tempo = n.new('GeometryNodeInputSceneTime')
    pos = n.new('GeometryNodeInputPosition')
    sep = n.new('ShaderNodeSeparateXYZ')
    mult = n.new('ShaderNodeMath')
    mult.operation = 'MULTIPLY'
    mult.inputs[1].default_value = velocidade
    # z novo = ((z + lz/2) - t*v) mod lz - lz/2: desce e reaparece em cima
    sobe = n.new('ShaderNodeMath')
    sobe.operation = 'ADD'
    sobe.inputs[1].default_value = lz / 2
    sub = n.new('ShaderNodeMath')
    sub.operation = 'SUBTRACT'
    modn = n.new('ShaderNodeMath')
    # o Módulo comum devolve negativo para entrada negativa (todas as gotas
    # iriam parar abaixo da caixa): o módulo "de chão" mantém em [0, lz)
    try:
        modn.operation = 'FLOORED_MODULO'
    except TypeError:
        modn.operation = 'MODULO'
    modn.inputs[1].default_value = lz
    desce = n.new('ShaderNodeMath')
    desce.operation = 'SUBTRACT'
    desce.inputs[1].default_value = lz / 2
    comb = n.new('ShaderNodeCombineXYZ')
    setp = n.new('GeometryNodeSetPosition')
    inst = n.new('GeometryNodeInstanceOnPoints')
    objinfo = n.new('GeometryNodeObjectInfo')
    objinfo.inputs['Object'].default_value = gota
    L = arvore.links
    L.new(cubo.outputs['Mesh'], m2v.inputs['Mesh'])
    L.new(m2v.outputs['Volume'], pontos.inputs['Volume'])
    L.new(pos.outputs['Position'], sep.inputs['Vector'])
    L.new(tempo.outputs['Seconds'], mult.inputs[0])
    L.new(sep.outputs['Z'], sobe.inputs[0])
    L.new(sobe.outputs['Value'], sub.inputs[0])
    L.new(mult.outputs['Value'], sub.inputs[1])
    L.new(sub.outputs['Value'], modn.inputs[0])
    L.new(modn.outputs['Value'], desce.inputs[0])
    L.new(sep.outputs['X'], comb.inputs['X'])
    L.new(sep.outputs['Y'], comb.inputs['Y'])
    L.new(desce.outputs['Value'], comb.inputs['Z'])
    L.new(pontos.outputs['Points'], setp.inputs['Geometry'])
    L.new(comb.outputs['Vector'], setp.inputs['Position'])
    L.new(setp.outputs['Geometry'], inst.inputs['Points'])
    L.new(objinfo.outputs['Geometry'], inst.inputs['Instance'])
    L.new(inst.outputs['Instances'], sai.inputs['Geometry'])
    mod.node_group = arvore
    return chuva
