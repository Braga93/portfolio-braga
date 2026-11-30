# B7, etapa 5, passo 2: os controles dos bonecos (só dentro do Blender).
#
# Sem Rigify: ele criaria centenas de ossos de controle que não vão para o
# site. Em cada esqueleto entram só 8 ossos que não deformam:
# - ik_mao_l/r e ik_pe_l/r: o alvo da mão e do pé (IK de dois ossos, o braço e
#   o antebraço, a coxa e a canela); a mão e o pé copiam a rotação do alvo;
# - polo_cotovelo_l/r (atrás do cotovelo) e polo_joelho_l/r (à frente do
#   joelho): para onde a junta dobra.
# O resto (quadril, coluna, cabeça, dedos e as cadeias da roupa) se mexe
# direto nos ossos. Na exportação (etapa 6) só os ossos que deformam vão para
# o site, com o movimento assado neles.
#
# Prévia: o repouso não pode mudar (medido nos vértices) e uma pose feita só
# com os controles, com os alvos marcados em verde.
#
#   D:/blender/blender.exe -b material/blender/b7-bonecos-etapa5.blend -P tools/bonecos_controles.py -- <pasta>

import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..'))
sys.path.insert(0, AQUI)
import bonecos_materiais as M  # noqa: E402

SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(RAIZ, 'material', 'bonecos', 'etapa5')
os.makedirs(SAIDA, exist_ok=True)
ARQUIVO = os.path.join(RAIZ, 'material', 'blender', 'b7-bonecos-etapa5.blend')

POLO = 0.35  # distância do polo à junta (m)
TAMANHO = 0.08  # comprimento dos ossos de controle (só para enxergar)

# (alvo, osso de cima, osso de baixo, ponta, polo, direção do polo)
MEMBROS = [
    ('mao', 'upperarm', 'lowerarm', 'hand', 'cotovelo', Vector((0, 1, 0))),  # cotovelo dobra para trás
    ('pe', 'thigh', 'calf', 'foot', 'joelho', Vector((0, -1, 0))),  # joelho dobra para a frente
]


def angulo_com_sinal(u, v, normal):
    a = u.angle(v)
    return -a if normal.dot(u.cross(v)) < 0 else a


def angulo_do_polo(base, ik, polo):
    """O ângulo de polo que deixa a cadeia como está no repouso (receita
    conhecida do IK do Blender)."""
    normal = (ik.tail - base.head).cross(polo - base.head)
    eixo = normal.cross(base.tail - base.head)
    return angulo_com_sinal(base.x_axis, eixo, base.tail - base.head)


def acertar_polo(esqueleto, pb, ik):
    """A fórmula dá um ponto de partida; o ângulo certo é o que deixa a junta
    no lugar do repouso. Procura em passos de 1° e depois de 0,05°."""
    repouso = esqueleto.data.bones[pb.name].head_local

    def erro(graus):
        ik.pole_angle = math.radians(graus)
        bpy.context.view_layer.update()
        return (pb.head - repouso).length

    melhor = min(range(-180, 180), key=erro)
    fino = min((melhor + i * 0.05 for i in range(-20, 21)), key=erro)
    return math.radians(fino)


def criar_controles(esqueleto):
    bpy.context.view_layer.objects.active = esqueleto
    for o in bpy.context.selected_objects:
        o.select_set(False)
    esqueleto.hide_set(False)
    esqueleto.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    ossos = esqueleto.data.edit_bones
    raiz = ossos['Root']
    polos = {}
    for alvo, cima, baixo, ponta, polo, direcao in MEMBROS:
        for lado in ('l', 'r'):
            for nome in (f'ik_{alvo}_{lado}', f'polo_{polo}_{lado}'):
                if nome in ossos:
                    ossos.remove(ossos[nome])
            b_cima, b_baixo, b_ponta = ossos[f'{cima}_{lado}'], ossos[f'{baixo}_{lado}'], ossos[f'{ponta}_{lado}']
            # O alvo fica na junta da ponta, com a mesma orientação dela.
            ik = ossos.new(f'ik_{alvo}_{lado}')
            ik.head = b_ponta.head
            ik.tail = b_ponta.head + (b_ponta.tail - b_ponta.head).normalized() * TAMANHO
            ik.roll = b_ponta.roll
            ik.parent = raiz
            ik.use_deform = False
            # O polo fica atrás do cotovelo (ou à frente do joelho).
            junta = b_baixo.head
            p = ossos.new(f'polo_{polo}_{lado}')
            p.head = junta + direcao * POLO
            p.tail = p.head + Vector((0, 0, TAMANHO))
            p.parent = raiz
            p.use_deform = False
            polos[(alvo, lado)] = angulo_do_polo(b_cima, b_baixo, p.head)
    bpy.ops.object.mode_set(mode='OBJECT')

    for alvo, cima, baixo, ponta, polo, _ in MEMBROS:
        for lado in ('l', 'r'):
            pb = esqueleto.pose.bones[f'{baixo}_{lado}']
            for c in list(pb.constraints):
                pb.constraints.remove(c)
            ik = pb.constraints.new('IK')
            ik.target = esqueleto
            ik.subtarget = f'ik_{alvo}_{lado}'
            ik.pole_target = esqueleto
            ik.pole_subtarget = f'polo_{polo}_{lado}'
            ik.pole_angle = polos[(alvo, lado)]
            ik.chain_count = 2
            pp = esqueleto.pose.bones[f'{ponta}_{lado}']
            for c in list(pp.constraints):
                pp.constraints.remove(c)
            rot = pp.constraints.new('COPY_ROTATION')
            rot.target = esqueleto
            rot.subtarget = f'ik_{alvo}_{lado}'
            ik.pole_angle = acertar_polo(esqueleto, pb, ik)
    # Coleções de ossos: controles à vista, o resto separado.
    dados = esqueleto.data
    for nome in ('controles', 'corpo', 'roupa'):
        if nome not in dados.collections:
            dados.collections.new(nome)
    for b in dados.bones:
        if b.name.startswith(('ik_', 'polo_')):
            dados.collections['controles'].assign(b)
        elif b.name.startswith(('sobretudo_', 'paleto_', 'gravata')):
            dados.collections['roupa'].assign(b)
        else:
            dados.collections['corpo'].assign(b)


def vertices_mundo(objeto):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = objeto.evaluated_get(dg)
    m = ev.to_mesh()
    vs = [ev.matrix_world @ v.co for v in m.vertices]
    ev.to_mesh_clear()
    return vs


def mover(esqueleto, osso, desloca=Vector(), gira=None):
    """Move um controle no espaço do esqueleto (desloca em metros; gira =
    (eixo, graus) em volta da cabeça do osso)."""
    pb = esqueleto.pose.bones[osso]
    bpy.context.view_layer.update()
    m = pb.matrix.copy()
    if gira:
        eixo, graus = gira
        cabeca = m.translation.copy()
        m = Matrix.Translation(cabeca) @ Matrix.Rotation(math.radians(graus), 4, Vector(eixo)) @ Matrix.Translation(-cabeca) @ m
    m.translation += desloca
    pb.matrix = m
    bpy.context.view_layer.update()


def pose_de_teste(esqueleto):
    """Só com os controles: a mão esquerda estica para cima e para a frente
    (o clone que agarra), a direita abre para o lado, o joelho esquerdo sobe e
    o pé direito recua."""
    mover(esqueleto, 'ik_mao_l', Vector((0.05, -0.35, 0.55)), ((1, 0, 0), -60))
    mover(esqueleto, 'ik_mao_r', Vector((-0.25, 0.05, 0.25)))
    mover(esqueleto, 'ik_pe_l', Vector((0.03, -0.25, 0.35)), ((1, 0, 0), 30))
    mover(esqueleto, 'ik_pe_r', Vector((0, 0.18, 0.08)), ((1, 0, 0), -25))
    mover(esqueleto, 'polo_cotovelo_r', Vector((-0.2, 0, -0.2)))


def marcadores(esqueleto, colecao):
    m = bpy.data.materials.get('marcador')
    if not m:
        m = bpy.data.materials.new('marcador')
        m.use_nodes = True
        a = m.node_tree
        a.nodes.clear()
        luz = a.nodes.new('ShaderNodeEmission')
        luz.inputs['Color'].default_value = (0.1, 1.0, 0.35, 1)  # o verde do site
        luz.inputs['Strength'].default_value = 3.0
        a.links.new(luz.outputs[0], a.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    bm = bmesh.new()
    for pb in esqueleto.pose.bones:
        if pb.name.startswith(('ik_', 'polo_')):
            p = esqueleto.matrix_world @ pb.head
            raio = 0.03 if pb.name.startswith('ik_') else 0.018
            bmesh.ops.create_icosphere(bm, subdivisions=1, radius=raio, matrix=Matrix.Translation(p))
    malha = bpy.data.meshes.new('marcas-controles')
    bm.to_mesh(malha)
    bm.free()
    o = bpy.data.objects.new('marcas-controles', malha)
    colecao.objects.link(o)
    if m:
        o.data.materials.append(m)
    return o


def principal():
    figuras = {'escolhido': bpy.data.objects['escolhido-esqueleto'], 'clone': bpy.data.objects['clone-esqueleto']}
    resumo = []
    for figura, esq in figuras.items():
        malhas = [o for o in bpy.data.objects if o.type == 'MESH' and o.parent == esq and not o.name.endswith(('_LOD1', '_LOD2'))]
        for pb in esq.pose.bones:  # de uma rodada anterior
            for c in list(pb.constraints):
                pb.constraints.remove(c)
            pb.matrix_basis = Matrix()
        bpy.context.view_layer.update()
        antes ={o.name: vertices_mundo(o) for o in malhas}
        criar_controles(esq)
        bpy.context.view_layer.update()
        desvio = max(max((a - b).length for a, b in zip(antes[o.name], vertices_mundo(o))) for o in malhas)
        deformam = sum(1 for b in esq.data.bones if b.use_deform)
        resumo.append(f'{figura}: {len(esq.data.bones)} ossos ({deformam} deformam, {len(esq.data.bones) - deformam} controles); '
                      f'maior desvio no repouso = {desvio * 1000:.3f} mm')
    print('\n'.join(resumo))
    with open(os.path.join(SAIDA, 'resumo-controles.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(resumo) + '\n')
    bpy.ops.wm.save_as_mainfile(filepath=ARQUIVO)

    # Prévia (não é salva): a pose de teste com os alvos marcados.
    temporaria = bpy.data.collections.new('marcadores')
    bpy.context.scene.collection.children.link(temporaria)
    lods = [o for o in bpy.data.objects if o.name.endswith(('_LOD1', '_LOD2'))]
    for figura, esq in figuras.items():
        bpy.context.view_layer.objects.active = esq
        bpy.ops.object.mode_set(mode='POSE')
        pose_de_teste(esq)
        bpy.ops.object.mode_set(mode='OBJECT')
        marca = marcadores(esq, temporaria)
        for o in bpy.data.objects:
            if o.type == 'MESH':
                o.hide_render = not (o == marca or (o.parent == esq and o not in lods))
        centro = esq.matrix_world @ Vector((0, 0, 1.0))
        M.luzes_de_chuva(centro, 2.6)
        for nome, direcao in (('frente', (-0.35, -1, 0.15)), ('lado', (1, -0.25, 0.1))):
            M.camera(centro, direcao, 4.4, lente=50)
            M.renderizar(os.path.join(SAIDA, f'controles-{figura}-{nome}.png'), 500, 760)


principal()
