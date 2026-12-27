# O gigante da última seção (docs/portfolio/pilulas/Plano das pílulas.md, PL3): a cabeça, o cabelo, os
# óculos, as duas mãos e as duas pílulas, num arquivo só e com esqueleto.
#
# De onde vem cada coisa:
# - a cabeça e as mãos: o pacote Human Base Meshes v1.4.1 do Blender Studio (CC0), baixado com o
#   sim do Braga em 2026-12-20 para material/pilulas/base-blender-studio/ (fora do Git). O pacote
#   só é lido: daqui sai um arquivo novo;
# - o cabelo, os óculos (tools/gigante_oculos.py), as pílulas (tools/pilula.py) e o esqueleto: nossos.
#
# As medidas são as da imagem que o Braga aprovou em 2026-12-20 (o plano, "As medidas da cena
# aprovada"). O zero é o ponto entre os olhos; -Y é para quem olha; metros, no tamanho de gente.
#
# Rodar (sem interface; não toca em nenhuma sessão aberta do Blender):
#   D:/blender/blender.exe -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/gigante.py -- [saída]
# Escreve em material/pilulas/modelo/ (fora do Git): gigante.blend, gigante.json (as juntas
# achadas e os pesos) e esqueleto-mao.png (a conferência das juntas).
#
# As mãos do pacote não têm ossos. As juntas são achadas na própria malha: cada dedo é o pedaço
# que se separa dos vizinhos quando se corta a mão ao longo do comprimento; o eixo do dedo é o
# eixo desse pedaço, e as juntas ficam nas proporções de uma mão de verdade.

import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SAIDA = args[0] if args else os.path.join(RAIZ, 'material', 'pilulas', 'modelo')
PACOTE = os.path.join(RAIZ, 'material', 'pilulas', 'base-blender-studio', 'human-base-meshes-bundle-v1.4.1', 'human_base_meshes_bundle.blend')
PILULA = os.path.join(SAIDA, 'pilula.blend')
sys.path.insert(0, AQUI)
sys.path.insert(0, os.path.join(RAIZ, 'material', 'skills-blender', 'blender-character-rigging', 'scripts'))
import bind_mesh  # noqa: E402
import gigante_oculos as oculos  # noqa: E402

os.makedirs(SAIDA, exist_ok=True)

# --- as medidas aprovadas ---------------------------------------------------------------
CAMERA_EM, MIRA_EM, LENTE = (0, -0.92, -0.20), (0, -0.30, -0.198), 26
PALMA_EM = (-0.112, -0.50, -0.262)  # a palma direita dele (o lado direito é o de x menor)
DEDOS_PARA, PALMA_PARA = (-0.05, -0.92, -0.30), (0.15, -0.75, 0.65)
CORTE_DA_MAO = 0.238  # da ponta do dedo médio até uns 3 cm depois do pulso
ESTILO_DOS_OCULOS = 'fino'
TAMANHO_DA_PILULA, PILULA_SOLTA = 0.031, 0.030
PESCOCO = (0, 0.085, -0.075)  # onde a cabeça gira
NIVEL_DA_MAO = 3  # de detalhe da malha escaneada (as linhas da palma aparecem no 3)
# Proporções de uma mão de verdade, do nó do dedo (a junta com a palma) até a ponta.
VISIVEL, JUNTA_1, JUNTA_2 = 0.76, 0.47, 0.745  # o que sobra fora da palma; onde ficam as duas juntas
POLEGAR = dict(comprimento=1.05, junta_1=0.44, junta_2=0.74)  # em relação ao dedo médio
DEDOS = ('indicador', 'medio', 'anelar', 'minimo')


def degrau(a, b, v):
    t = min(max((v - a) / (b - a), 0.0), 1.0)
    return t * t * (3 - 2 * t)


def pontos(ob):
    co = np.empty(len(ob.data.vertices) * 3, np.float64)
    ob.data.vertices.foreach_get('co', co)
    mw = np.array(ob.matrix_world)
    return co.reshape(-1, 3) @ mw[:3, :3].T + mw[:3, 3]


def malha_avaliada(ob, nome, M):
    """A malha do objeto como ele está (com os modificadores), levada por M."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
    me.name = nome
    me.transform(M)
    if M.determinant() < 0:
        me.flip_normals()
    me.update()
    return me


def material(nome, cor, aspereza, **mais):
    m = bpy.data.materials.new(nome)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Roughness'].default_value = aspereza
    for entrada, valor in mais.items():
        b.inputs[entrada.replace('_', ' ')].default_value = valor
    return m


def objeto(nome, malha, mat=None, alisar=True):
    ob = bpy.data.objects.new(nome, malha)
    colecao.objects.link(ob)
    if mat:
        malha.materials.clear()
        malha.materials.append(mat)
    if alisar:
        for f in malha.polygons:
            f.use_smooth = True
    return ob


# --- a cena limpa e o que vem do pacote ----------------------------------------------------
cena = bpy.context.scene
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob)
colecao = bpy.data.collections.new('Gigante')
cena.collection.children.link(colecao)
NOMES = ('GEO-head_animation_realistic', 'GEO-head_animation_realistic.sclera.L', 'GEO-head_animation_realistic.sclera.R', 'GEO-body_male_realistic')
with bpy.data.libraries.load(PACOTE, link=False) as (de, para):
    para.objects = [n for n in de.objects if n in NOMES]
origem = {ob.name: ob for ob in para.objects}
for ob in origem.values():
    cena.collection.objects.link(ob)
    for m in ob.modifiers:
        if m.type == 'MULTIRES':
            m.levels = m.total_levels
bpy.context.view_layer.update()
cabeca_src, corpo = origem[NOMES[0]], origem[NOMES[3]]
olhos = sorted((origem[NOMES[1]], origem[NOMES[2]]), key=lambda o: o.matrix_world.translation.x)
E = (olhos[0].matrix_world.translation + olhos[1].matrix_world.translation) / 2
para_o_zero = Matrix.Translation(-E)
pele = material('pele', (0.55, 0.55, 0.55), 0.55)

# --- a cabeça, com os olhos por dentro ------------------------------------------------------
bm = bmesh.new()
for ob in (cabeca_src, *olhos):
    parte = malha_avaliada(ob, 'tmp', para_o_zero @ ob.matrix_world)
    bm.from_mesh(parte)
    bpy.data.meshes.remove(parte)
malha_cabeca = bpy.data.meshes.new('Cabeca')
bm.to_mesh(malha_cabeca)
bm.free()
cabeca = objeto('Cabeca', malha_cabeca, pele)
olho_d, olho_e = olhos[0].matrix_world.translation - E, olhos[1].matrix_world.translation - E
bpy.context.view_layer.update()

# --- o cabelo: uma casca sobre o couro cabeludo, mais fina na linha do cabelo, encaroçada ----
pc = pontos(cabeca)
yA, zA = pc[:, 1].min() + 0.030, 0.062  # a linha do cabelo na testa
yB, zB = pc[:, 1].max() - 0.020, -0.050  # e na nuca
acima = lambda v: v[2] - (zA + (zB - zA) * (v[1] - yA) / (yB - yA))
no_couro = lambda v: acima(v) > 0 and not (abs(v[0]) > 0.060 and v[2] < 0.035 and v[1] < 0.105)
bm = bmesh.new()
bm.from_mesh(malha_cabeca)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if not all(no_couro(v.co) for v in f.verts)], context='FACES')
casca = bpy.data.meshes.new('casca')
bm.to_mesh(casca)
bm.free()
cabelo_tmp = objeto('cabelo-tmp', casca)
gr = cabelo_tmp.vertex_groups.new(name='grossura')
for v in casca.vertices:
    gr.add([v.index], min(max(acima(v.co) / 0.045, 0.0), 1.0) ** 0.7, 'REPLACE')
s = cabelo_tmp.modifiers.new('grosso', 'SOLIDIFY')
s.thickness, s.offset, s.vertex_group, s.thickness_vertex_group = 0.036, 1.0, 'grossura', 0.12
sub = cabelo_tmp.modifiers.new('fino', 'SUBSURF')
sub.levels = sub.render_levels = 1
tex = bpy.data.textures.new('cachos', 'VORONOI')
tex.noise_scale = 0.022
dsp = cabelo_tmp.modifiers.new('cachos', 'DISPLACE')
dsp.texture, dsp.strength, dsp.mid_level, dsp.vertex_group = tex, 0.020, 0.35, 'grossura'
bpy.context.view_layer.update()
cabelo = objeto('Cabelo', malha_avaliada(cabelo_tmp, 'Cabelo', Matrix.Identity(4)), material('cabelo', (0.045, 0.045, 0.045), 0.55))
bpy.data.objects.remove(cabelo_tmp)

# --- os óculos -------------------------------------------------------------------------------
partes, medidas_oculos = oculos.criar(cena, cabeca, olho_e, olho_d, ESTILO_DOS_OCULOS)
bpy.context.view_layer.update()
oculos_obs = []
for i, parte in enumerate(partes):
    me = malha_avaliada(parte, f'Oculos.{i:02d}', parte.matrix_world)
    oculos_obs.append(objeto(f'Oculos.{i:02d}', me, alisar=False))  # a lente é chata: alisada, ela espalha o reflexo em barras
oculos.remover(partes)

# --- a mão direita dele: o pedaço do corpo, do pulso para a ponta, levado ao lugar aprovado ---
p = pontos(corpo)
cxm = (p[:, 0].min() + p[:, 0].max()) / 2
do_lado = (p[:, 0] < cxm - 0.20) & (p[:, 2] > 0.55)
cb = p[do_lado].mean(0)
eixo = np.linalg.eigh(np.cov((p[do_lado] - cb).T))[1][:, 2]
eixo = eixo * (-1 if eixo[2] > 0 else 1)
tb = (p - cb) @ eixo
ponta = tb[do_lado].max()
g = corpo.vertex_groups.new(name='parte')
g.add([int(i) for i in np.where(do_lado & (tb > ponta - CORTE_DA_MAO))[0]], 1.0, 'REPLACE')
mk = corpo.modifiers.new('so-a-parte', 'MASK')
mk.vertex_group = 'parte'
ph = p[do_lado & (tb > ponta - 0.205)]
c0 = ph.mean(0)
vec = np.linalg.eigh(np.cov((ph - c0).T))[1]
ao_s = vec[:, 2]
tt = (ph - c0) @ ao_s
larg = lambda sel: np.ptp((ph[sel] - c0) @ vec[:, 1])
if larg(tt > np.percentile(tt, 80)) < larg(tt < np.percentile(tt, 20)):  # os dedos são a ponta mais larga
    ao_s, tt = -ao_s, -tt
ao_s = Vector(ao_s)
n_s = Vector(vec[:, 0])
n_s = (n_s - ao_s * n_s.dot(ao_s)).normalized()  # o lado da palma (conferido na prova de 2026-12-20)
at_s = n_s.cross(ao_s)
zona = (tt > tt.min() + 0.30 * np.ptp(tt)) & (tt < tt.min() + 0.52 * np.ptp(tt))
origem_s = Vector(ph[zona].mean(0))
F = Vector(DEDOS_PARA).normalized()
N = Vector(PALMA_PARA)
N = (N - F * N.dot(F)).normalized()
A = N.cross(F)
Rm = (Matrix((F, A, N)).transposed() @ Matrix((ao_s, at_s, n_s)).transposed().inverted()).to_4x4()
PALMA = Vector(PALMA_EM)
M_mao = Matrix.Translation(PALMA) @ Rm @ Matrix.Translation(-origem_s) @ corpo.matrix_world


def nivel(n):
    for m in corpo.modifiers:
        if m.type == 'MULTIRES':
            m.levels = min(n, m.total_levels)
    bpy.context.view_layer.update()


# --- as juntas, achadas numa malha leve da mesma mão -------------------------------------------
nivel(1)
leve = malha_avaliada(corpo, 'leve', M_mao)
n_v = len(leve.vertices)
co = np.empty(n_v * 3)
leve.vertices.foreach_get('co', co)
co = co.reshape(-1, 3)
ar = np.empty(len(leve.edges) * 2, np.int64)
leve.edges.foreach_get('vertices', ar)
ar = ar.reshape(-1, 2)
bpy.data.meshes.remove(leve)
Fn, An, Nn, Pn = np.array(F), np.array(A), np.array(N), np.array(PALMA)
rel = co - Pn
u, v = rel @ Fn, rel @ An
u0, Lh = u.min(), np.ptp(u)


def componentes(dentro):
    pai = np.arange(n_v)

    def achar(a):
        while pai[a] != a:
            pai[a] = pai[pai[a]]
            a = pai[a]
        return a

    for a, b in ar[dentro[ar[:, 0]] & dentro[ar[:, 1]]]:
        ra, rb = achar(a), achar(b)
        if ra != rb:
            pai[ra] = rb
    return np.array([achar(i) if dentro[i] else -1 for i in range(n_v)])


antes_dos_dedos = u < u0 + 0.70 * Lh
lado_polegar = float(np.sign(v[antes_dos_dedos][np.abs(v[antes_dos_dedos]).argmax()]))
sementes = None
for corte in np.arange(0.80, 0.58, -0.01):  # onde os quatro dedos já são pedaços separados
    rot = componentes(u > u0 + corte * Lh)
    grupos = [np.where(rot == r)[0] for r in np.unique(rot[rot >= 0])]
    grupos = [gp for gp in grupos if len(gp) > 12]
    if len(grupos) == 4:
        grupos.sort(key=lambda gp: -v[gp].mean() * lado_polegar)  # do lado do polegar para fora: indicador ... mínimo
        sementes = [int(gp[u[gp].argmax()]) for gp in grupos]
        corte_das_sementes = corte
        break
assert sementes, 'não achei os quatro dedos'
juncao = [None, None, None]
for corte in np.arange(corte_das_sementes, 0.40, -0.004):  # descendo, onde cada par de vizinhos se junta
    rot = componentes(u > u0 + corte * Lh)
    for k in range(3):
        if juncao[k] is None and rot[sementes[k]] == rot[sementes[k + 1]]:
            juncao[k] = corte + 0.004
juncao = [j if j is not None else 0.45 for j in juncao]
teia = [juncao[0], max(juncao[0], juncao[1]), max(juncao[1], juncao[2]), juncao[2]]


def eixo_do_pedaco(ids, para):
    c = co[ids].mean(0)
    e = np.linalg.eigh(np.cov((co[ids] - c).T))[1][:, 2]
    e = e * (1 if e @ para > 0 else -1)
    pr = (co[ids] - c) @ e
    return c, e, pr


juntas = {}
for k, nome in enumerate(DEDOS):
    rot = componentes(u > u0 + teia[k] * Lh)
    ids = np.where(rot == rot[sementes[k]])[0]
    c, e, pr = eixo_do_pedaco(ids, Fn)
    tip = c + e * pr.max()
    total = np.ptp(pr) / VISIVEL
    no = tip - e * total
    juntas[nome] = [no, no + e * total * JUNTA_1, no + e * total * JUNTA_2, tip]
medio = float(np.linalg.norm(juntas['medio'][3] - juntas['medio'][0]))
pulso = co[u < u0 + 0.045].mean(0)
# O polegar: a ponta é o ponto mais para o lado. O eixo é o do pedaço de fora (da ponta até uns
# 3 cm para dentro), que é reto; as duas juntas de fora ficam nele. A junta de dentro, com o
# pulso, não fica na mesma reta: vai pelo lugar dela na mão, junto do pulso, do lado do polegar.
lat = v * lado_polegar
tip_i = int(lat.argmax())
rot = componentes(lat > lat[tip_i] - 0.030)
ids = np.where(rot == rot[tip_i])[0]
c, e, pr = eixo_do_pedaco(ids, An * lado_polegar)
tip = c + e * pr.max()
total = medio * POLEGAR['comprimento']
base = pulso + An * lado_polegar * 0.024 + Fn * 0.052  # o corte fica uns 3 cm abaixo do pulso
juntas['polegar'] = [base, tip - e * total * (1 - POLEGAR['junta_1']), tip - e * total * (1 - POLEGAR['junta_2']), tip]

# --- a malha de verdade das duas mãos --------------------------------------------------------
nivel(NIVEL_DA_MAO)
mao_r = objeto('Mao.R', malha_avaliada(corpo, 'Mao.R', M_mao), pele)
ESPELHO = Matrix.Scale(-1, 4, Vector((1, 0, 0)))
malha_l = mao_r.data.copy()
malha_l.name = 'Mao.L'
malha_l.transform(ESPELHO)
malha_l.flip_normals()
mao_l = objeto('Mao.L', malha_l, pele)
for ob in origem.values():
    bpy.data.objects.remove(ob)

# --- a câmera aprovada, e as pílulas no meio das palmas ------------------------------------------
cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
colecao.objects.link(cam)
cena.camera = cam
cam.data.lens, cam.data.sensor_width = LENTE, 36
LX, LY = 1920, 1080
cena.render.resolution_x, cena.render.resolution_y, cena.render.resolution_percentage = LX, LY, 100
frente = (Vector(MIRA_EM) - Vector(CAMERA_EM)).normalized()
direita = frente.cross(Vector((0, 0, 1))).normalized()
cam.matrix_world = Matrix.Translation(Vector(CAMERA_EM)) @ Matrix((direita, direita.cross(frente), -frente)).transposed().to_4x4()
bpy.context.view_layer.update()
FPX = LENTE / 36 * LX


def meio_da_palma(ob, perto_de):
    """O centro do maior círculo que cabe na silhueta da mão vista pela câmera, levado até a pele."""
    pw = pontos(ob)
    inv = np.array(cam.matrix_world.inverted())
    pcam = pw @ inv[:3, :3].T + inv[:3, 3]
    NX, NY = 320, 180
    esc = NX / LX
    uu = (pcam[:, 0] / -pcam[:, 2]) * FPX * esc + NX / 2
    vv = (-pcam[:, 1] / -pcam[:, 2]) * FPX * esc + NY / 2
    ok = (uu >= 3) & (uu < NX - 3) & (vv >= 3) & (vv < NY - 3) & (pcam[:, 2] < 0)
    m = np.zeros((NY, NX), bool)
    m[vv[ok].astype(int), uu[ok].astype(int)] = True
    qc = np.array(cam.matrix_world.inverted() @ perto_de)
    raio_px = 0.105 * FPX / max((cam.matrix_world.translation - perto_de).length, 0.1) * esc
    gy, gx = np.mgrid[0:NY, 0:NX]
    m &= np.hypot(gx - ((qc[0] / -qc[2]) * FPX * esc + NX / 2), gy - ((-qc[1] / -qc[2]) * FPX * esc + NY / 2)) < raio_px

    def viz(x, junta):
        r = x.copy()
        for d in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            r = junta(r, np.roll(x, d, (0, 1)))
        return r

    m = viz(viz(m, np.logical_or), np.logical_or)
    conta = np.zeros((NY, NX), int)
    while m.any():
        conta += m
        m = viz(m, np.logical_and)
    iy, ix = np.unravel_index(conta.argmax(), conta.shape)
    d_cam = Vector(((ix + 0.5 - NX / 2) / esc / FPX, -(iy + 0.5 - NY / 2) / esc / FPX, -1))
    de = cam.matrix_world.translation
    para = (cam.matrix_world.to_3x3() @ d_cam).normalized()
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    achou, onde, _, _ = ev.ray_cast(de, para)  # a mão está no zero do mundo: o raio já vale como está
    return onde if achou else perto_de


with bpy.data.libraries.load(PILULA, link=False) as (de, para):
    para.objects = [n for n in de.objects if n == 'Pilula']
pil_r = para.objects[0]
pil_l = pil_r.copy()
pil_l.data = pil_r.data.copy()
palma_r = meio_da_palma(mao_r, PALMA)
onde_pilula = palma_r + (cam.matrix_world.translation - palma_r).normalized() * PILULA_SOLTA
ex = (A * math.cos(math.radians(8)) + F * math.sin(math.radians(8))).normalized()
M_pil = Matrix.Translation(onde_pilula) @ Matrix((ex, N.cross(ex).normalized(), N)).transposed().to_4x4() @ Matrix.Scale(TAMANHO_DA_PILULA, 4)
pilulas = {}
for ob, nome, lado, cor in ((pil_r, 'Pilula.R', 1, 'vermelha'), (pil_l, 'Pilula.L', -1, 'azul')):
    ob.data.transform((ESPELHO if lado < 0 else Matrix.Identity(4)) @ M_pil)
    if lado < 0:
        ob.data.flip_normals()
    ob.matrix_world = Matrix.Identity(4)
    ob.name = ob.data.name = nome
    ob.data.materials.clear()
    ob.data.materials.append(bpy.data.materials['Pilula ' + cor])
    colecao.objects.link(ob)
    pilulas[nome] = ob

# --- o esqueleto -----------------------------------------------------------------------------
arm = bpy.data.objects.new('Gigante', bpy.data.armatures.new('Gigante'))
colecao.objects.link(arm)
bpy.context.view_layer.objects.active = arm
arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
eb = arm.data.edit_bones


def osso(nome, de, ate, pai=None, rolo=None, deforma=True):
    b = eb.new(nome)
    b.head, b.tail = Vector(de), Vector(ate)
    if pai:
        b.parent = eb[pai]
    if rolo is not None:
        b.align_roll(Vector(rolo))
    b.use_deform = deforma
    return b


osso('raiz', (0, 0.085, -0.45), (0, 0.085, -0.30), deforma=False)
osso('cabeca', PESCOCO, (PESCOCO[0], PESCOCO[1], 0.10), 'raiz', rolo=(0, -1, 0))
vx = lambda q, lado: (q[0] * lado, q[1], q[2])  # lado 1 = a direita dele; -1 = a esquerda, espelhada
for lado, suf in ((1, 'R'), (-1, 'L')):
    normal = vx(N, lado)
    # A mão vai do pulso até a fileira de ossinhos do carpo; dali sai um osso da palma para cada
    # dedo, até o nó. É o que deixa a palma fechar em concha: sem eles o punho fica chato
    # (visto nos modelos de referência do Sketchfab, 2026-12-20).
    carpo = lambda nome: Vector(pulso) + (Vector(juntas[nome][0]) - Vector(pulso)) * 0.22
    osso(f'mao.{suf}', vx(pulso, lado), vx(carpo('medio'), lado), 'raiz', rolo=normal)
    for nome in DEDOS:
        j = juntas[nome]
        osso(f'palma.{nome}.{suf}', vx(carpo(nome), lado), vx(j[0], lado), f'mao.{suf}', rolo=normal)
        for i in range(3):
            osso(f'{nome}.{i + 1:02d}.{suf}', vx(j[i], lado), vx(j[i + 1], lado), f'palma.{nome}.{suf}' if i == 0 else f'{nome}.{i:02d}.{suf}', rolo=normal)
    j = juntas['polegar']
    meio_palma = Vector(vx(palma_r + N * 0.03, lado))
    for i in range(3):  # o polegar dobra para o meio da palma
        para_a_palma = meio_palma - (Vector(vx(j[i], lado)) + Vector(vx(j[i + 1], lado))) / 2
        osso(f'polegar.{i + 1:02d}.{suf}', vx(j[i], lado), vx(j[i + 1], lado), f'mao.{suf}' if i == 0 else f'polegar.{i:02d}.{suf}', rolo=para_a_palma)
    cp = Vector(vx(onde_pilula, lado))
    osso(f'pilula.{suf}', cp, cp + Vector(vx(N, lado)) * 0.03, f'mao.{suf}', rolo=vx(F, lado))
bpy.ops.object.mode_set(mode='OBJECT')
bpy.context.view_layer.update()


def so_deformam(nomes):
    for b in arm.data.bones:
        b.use_deform = b.name in nomes


def preso_a(ob, nome_do_osso):
    ob.vertex_groups.new(name=nome_do_osso).add(range(len(ob.data.vertices)), 1.0, 'REPLACE')
    md = ob.modifiers.new('esqueleto', 'ARMATURE')
    md.object = arm


def alisar_pesos(ob, vezes=14, limite=4):
    """Espalha os pesos pela malha (cada ponto puxa para a média dos vizinhos): sem isso a pele
    rasga nas juntas quando a mão fecha. Depois fica com 4 ossos por ponto, somando 1."""
    me = ob.data
    n, g = len(me.vertices), len(ob.vertex_groups)
    W = np.zeros((n, g), np.float32)
    for vt in me.vertices:
        for e in vt.groups:
            W[vt.index, e.group] = e.weight
    ar_m = np.empty(len(me.edges) * 2, np.int64)
    me.edges.foreach_get('vertices', ar_m)
    ar_m = ar_m.reshape(-1, 2)
    grau = np.maximum(np.bincount(ar_m.ravel(), minlength=n), 1).astype(np.float32)[:, None]
    for _ in range(vezes):
        S = np.zeros_like(W)
        np.add.at(S, ar_m[:, 0], W[ar_m[:, 1]])
        np.add.at(S, ar_m[:, 1], W[ar_m[:, 0]])
        W = 0.5 * W + 0.5 * S / grau
    np.put_along_axis(W, np.argsort(-W, axis=1)[:, limite:], 0, axis=1)
    W[W < 0.01] = 0
    W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
    for gi, grp in enumerate(ob.vertex_groups):
        grp.remove(range(n))
        for i in np.nonzero(W[:, gi])[0]:
            grp.add([int(i)], float(W[i, gi]), 'REPLACE')


def pele_que_dobra(ob):
    """Guarda o volume nas juntas e desamassa a pele depois do esqueleto."""
    for m in ob.modifiers:
        if m.type == 'ARMATURE':
            m.use_deform_preserve_volume = True
    cs = ob.modifiers.new('desamassa', 'CORRECTIVE_SMOOTH')
    cs.factor, cs.iterations, cs.smooth_type, cs.rest_source = 0.55, 12, 'LENGTH_WEIGHTED', 'ORCO'


ossos_r = [b.name for b in arm.data.bones if b.name.endswith('.R') and not b.name.startswith('pilula')]
so_deformam(ossos_r)
relato_pesos = bind_mesh.run(armature='Gigante', meshes=['Mao.R'])
alisar_pesos(mao_r)
# a esquerda leva os mesmos pesos, com os nomes trocados (a malha é a mesma, espelhada)
grupos_r = {g.index: g.name for g in mao_r.vertex_groups}
grupos_l = {i: mao_l.vertex_groups.new(name=n[:-2] + '.L') for i, n in grupos_r.items()}
for vr in mao_r.data.vertices:
    for gp in vr.groups:
        if gp.weight > 0:
            grupos_l[gp.group].add([vr.index], gp.weight, 'REPLACE')
md = mao_l.modifiers.new('esqueleto', 'ARMATURE')
md.object = arm
pele_que_dobra(mao_r)
pele_que_dobra(mao_l)
for ob in (cabeca, cabelo, *oculos_obs):
    preso_a(ob, 'cabeca')
preso_a(pilulas['Pilula.R'], 'pilula.R')
preso_a(pilulas['Pilula.L'], 'pilula.L')
so_deformam([b.name for b in arm.data.bones if b.name != 'raiz'])
for ob in colecao.objects:  # tudo fica no zero, sem pai: quem move é o esqueleto
    if ob.type == 'MESH':
        ob.parent = None
        ob.matrix_world = Matrix.Identity(4)

# --- a conferência das juntas: a mão direita meio transparente, com os ossos por dentro --------
mundo = bpy.data.worlds.new('vazio')
mundo.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.06, 0.06, 1)
cena.world = mundo
cena.render.engine = 'BLENDER_EEVEE'
vidro = material('conferencia', (0.6, 0.6, 0.6), 0.6, Alpha=0.30)
vidro.surface_render_method = 'BLENDED'
varetas = []
cores = {'mao': (1, 1, 1), 'palma': (0.6, 0.6, 0.6), 'indicador': (1, 0.3, 0.2), 'medio': (1, 0.8, 0.1), 'anelar': (0.2, 1, 0.3), 'minimo': (0.2, 0.6, 1), 'polegar': (1, 0.3, 1)}
for b in arm.data.bones:
    if not b.name.endswith('.R') or b.name.startswith('pilula'):
        continue
    cu = bpy.data.curves.new('vareta', 'CURVE')
    cu.dimensions, cu.bevel_depth = '3D', 0.0016
    sp = cu.splines.new('POLY')
    sp.points.add(1)
    sp.points[0].co, sp.points[1].co = (*b.head_local, 1), (*b.tail_local, 1)
    cor = cores[b.name.split('.')[0]]
    mt = bpy.data.materials.new('vareta')
    bs = next(n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Emission Color'].default_value = (*cor, 1)
    bs.inputs['Emission Strength'].default_value = 3
    cu.materials.append(mt)
    o = bpy.data.objects.new('vareta', cu)
    colecao.objects.link(o)
    varetas.append(o)
    bola = bpy.data.objects.new('junta', bpy.data.meshes.new('junta'))
    bmj = bmesh.new()
    bmesh.ops.create_uvsphere(bmj, u_segments=10, v_segments=6, radius=0.0032)
    bmj.to_mesh(bola.data)
    bmj.free()
    bola.data.materials.append(mt)
    bola.location = b.head_local
    colecao.objects.link(bola)
    varetas.append(bola)
mao_r.data.materials[0] = vidro
for ob in colecao.objects:
    ob.hide_render = ob not in (mao_r, *varetas)
luz = bpy.data.objects.new('luz', bpy.data.lights.new('luz', 'SUN'))
luz.data.energy = 3
colecao.objects.link(luz)
cam2 = bpy.data.objects.new('cam-conferencia', bpy.data.cameras.new('cam-conferencia'))
colecao.objects.link(cam2)
cam2.data.type, cam2.data.ortho_scale = 'ORTHO', 0.27
alvo = PALMA + F * 0.035
dz = N.normalized()
dr = F.cross(dz).normalized()
cam2.matrix_world = Matrix.Translation(alvo + dz * 0.6) @ Matrix((dr, dz.cross(dr), dz)).transposed().to_4x4()
luz.rotation_euler = cam2.matrix_world.to_euler()
cena.camera = cam2
cena.render.resolution_x = cena.render.resolution_y = 1200
cena.render.filepath = os.path.join(SAIDA, 'esqueleto-mao.png')
bpy.ops.render.render(write_still=True)
for o in varetas + [luz, cam2]:
    bpy.data.objects.remove(o)
mao_r.data.materials[0] = pele
for ob in colecao.objects:
    ob.hide_render = False
cena.camera = cam
cena.render.resolution_x, cena.render.resolution_y = LX, LY

# --- guardar -----------------------------------------------------------------------------------
bpy.data.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SAIDA, 'gigante.blend'))
relato = {
    'malhas': {ob.name: {'vertices': len(ob.data.vertices), 'triangulos': sum(len(f.vertices) - 2 for f in ob.data.polygons)} for ob in colecao.objects if ob.type == 'MESH'},
    'ossos': len(arm.data.bones),
    'pesos': relato_pesos,
    'lado_do_polegar': lado_polegar,
    'corte_dos_dedos': round(float(corte_das_sementes), 3),
    'teias': [round(float(t), 3) for t in teia],
    'dedo_medio_m': round(medio, 4),
    'juntas': {k: [[round(float(x), 4) for x in q] for q in j] for k, j in juntas.items()},
    'pulso': [round(float(x), 4) for x in pulso],
    'pilula': [round(x, 4) for x in onde_pilula],
    'oculos': medidas_oculos,
}
json.dump(relato, open(os.path.join(SAIDA, 'gigante.json'), 'w'), indent=1)
print('@@JSON@@', json.dumps({k: relato[k] for k in ('malhas', 'ossos', 'pesos', 'lado_do_polegar', 'corte_dos_dedos', 'teias', 'dedo_medio_m')}))
