# Fase 3, subpasso 2: os HERÓIS na linha de tempo de 440 quadros (a do site).
# Ele cai sereno com o vento (tools/escolhido_queda.py); cinco clones chegam
# formados de cima (um grupo que desce 7 m num sino, sobra e assenta, com
# deriva lenta) e, cada um na sua hora e na sua orientação, fazem uma entrada
# do vocabulário (tools/gestos_alcance.py) mirando um ponto do corpo dele: a
# mão de Adão a 22 cm no 0,78 da seção; os outros falham, recolhem e tentam
# de novo; no fim, os dois mais perto fecham a mão nele de verdade.
#
#   D:/blender/blender.exe -b material/blender/clone-agente-animado.blend -P tools/herois_massa.py -- <pasta> [--rapido] [--sem-video]

import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cena_luz  # noqa: E402
import clone_enxame_comum as comum  # noqa: E402
import escolhido_queda as eq  # noqa: E402
import gestos_alcance as ga  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:]
PASTA = os.path.abspath(args[0])
RAPIDO = '--rapido' in args
SEM_VIDEO = '--sem-video' in args
os.makedirs(PASTA, exist_ok=True)
cena = comum.cena
RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
FIM = 440
FPS = 30
# Marcos da decupagem (quadro = progresso da seção: 0,40 → 130, 0,65 → 250,
# 0,77 → 345, 0,80 → 375, 0,88 → 420, 0,90 → 440).
CHEGADA = 200          # o grupo termina de chegar
ADAO = 358             # contato previsto da mão de Adão (0,78)
FECHA = 390            # os dois mais perto fecham a mão nele (chegam até ~432)

# Os heróis: entrada do vocabulário, quando começa, o ponto dele que mira (com
# deslocamento em metros, no mundo: quanto a mão para antes), onde começa
# (local ao grupo), para onde olha a cabeça (vetor, ou None = para o alvo) e
# para onde vira a barriga.
HEROIS = [
    # Espalhados ao longo do corpo dele (y) e em altura (z), não na profundidade
    # da câmera A (x): assim cada um lê na lateral. A investida desce ~0,55 m.
    dict(nome='adao', variante='alcance', lado='R', final='segura', inicio=ADAO - 28,
         alvo=('mao_R', (0.0, 0.05, 0.22)), lugar=(0.1, 0.9, 3.0), cabeca=None, barriga=(0, 1, 0.2)),
    dict(nome='esquerdo-falha', variante='alcance', lado='L', final='falha', inicio=230,
         alvo=('ombro_L', (-0.40, 0.0, 0.60)), lugar=(-1.2, -1.1, 1.9), cabeca=(0, 1, -0.2), barriga=(0.6, 0, -1)),
    dict(nome='desesperado', variante='desesperado', lado='R', final='falha', inicio=280,
         alvo=('peito', (0.0, 0.0, 0.65)), lugar=(-0.4, 0.3, 2.5), cabeca=(1, 0, 0), barriga=(0, 0, -1)),
    dict(nome='cansado', variante='cansado', lado='R', final='segura', inicio=351,
         alvo=('joelho_R', (0.35, -0.1, 0.55)), lugar=(0.5, -3.0, 1.3), cabeca=(0, 1, 0.1), barriga=(0, 0, 1)),
    dict(nome='direito-falha', variante='alcance', lado='R', final='falha', inicio=300,
         alvo=('ombro_R', (0.45, 0.0, 0.60)), lugar=(1.0, 1.8, 2.2), cabeca=(-1, -0.4, -0.1), barriga=(0, 0, -1)),
]
# No fim, quem fecha a mão nele (nome do herói, ponto dele, deslocamento curto).
FECHAM = [('esquerdo-falha', 'ombro_L', (-0.04, 0.0, 0.06)), ('direito-falha', 'ombro_R', (0.04, 0.0, 0.06))]


# ------------------------------------------------------------ ruído lento (o mesmo de src/render/animacao/ruido.js)
def _hash(n):
    x = (int(n) ^ 0x9E3779B9) & 0xFFFFFFFF
    x = ((x ^ (x >> 16)) * 0x85EBCA6B) & 0xFFFFFFFF
    x = ((x ^ (x >> 13)) * 0xC2B2AE35) & 0xFFFFFFFF
    x ^= x >> 16
    return x / 4294967296


def ruido1d(x, semente=0):
    i = math.floor(x)
    f = x - i
    a = _hash(i * 1000003 + semente * 7919) * 2 - 1
    b = _hash((i + 1) * 1000003 + semente * 7919) * 2 - 1
    return a + (b - a) * (f * f * (3 - 2 * f))


# ------------------------------------------------------------ elenco
comum.limpar_cena()
clones = comum.copiar_clones(len(HEROIS))
cena.frame_start, cena.frame_end = 0, FIM
cena.render.fps = FPS
ELE = eq.carregar(RAIZ)
eq.animar(ELE, FIM)
luz_peito, brilho = eq.luz_do_peito(ELE)

# O grupo dos heróis: um vazio só de translação que chega de cima.
grupo = bpy.data.objects.new('herois', None)
cena.collection.objects.link(grupo)
for r in clones:
    r.parent = grupo


def chegada(f):
    """Altura acima do lugar final: 7 m no quadro 0, chega em CHEGADA num
    sino (pico de velocidade a 35%), passa 15 cm e assenta em 40 quadros."""
    if f <= CHEGADA:
        return 7.0 * (1 - ga.ease_sino(f / CHEGADA, 0.35))
    if f <= CHEGADA + 14:
        return -0.15 * ga.ease_inout((f - CHEGADA) / 14)
    if f <= CHEGADA + 40:
        return -0.15 * (1 - ga.ease_inout((f - CHEGADA - 14) / 26))
    return 0.0


for f in range(FIM + 1):
    grupo.location = (0.06 * ruido1d(f / 120, 1), 0.06 * ruido1d(f / 150, 2), chegada(f) + 0.04 * ruido1d(f / 100, 3))
    grupo.keyframe_insert('location', frame=f)


def lugar_do_grupo(q):
    cena.frame_set(q)
    bpy.context.view_layer.update()
    return grupo.matrix_world.translation.copy()


# ------------------------------------------------------------ os gestos
linha_do_tempo = []
colocados = {}
for i, (h, r) in enumerate(zip(HEROIS, clones)):
    r.name = f"heroi-{h['nome']}"
    ad = r.animation_data or r.animation_data_create()
    ad.action = None
    for t in list(ad.nla_tracks):
        ad.nla_tracks.remove(t)
    st = ad.nla_tracks.new().strips.new('mergulho', 0, bpy.data.actions['mergulho'])
    st.extrapolation = 'HOLD'
    g = ga.gesto(r, variante=h['variante'], lado=h['lado'], final=h['final'], semente=i)
    q_contato = h['inicio'] + g['contato']
    alvo = eq.ponto(ELE, h['alvo'][0], q_contato) + Vector(h['alvo'][1])
    lugar = Vector(h['lugar'])
    de = lugar_do_grupo(q_contato) + lugar
    cabeca = Vector(h['cabeca']) if h['cabeca'] is not None else (alvo - de)
    ga.orientar(r, cabeca, h['barriga'], quadro=h['inicio'])
    direcao = (alvo - de).normalized()
    lado = h['lado'] if h['variante'] != 'desesperado' else 'R'
    lugar2, q = ga.aplicar_para_alvo(r, g, h['inicio'], lugar, direcao, alvo, lado)
    colocados[h['nome']] = (r, lugar2, direcao, lado, g)
    linha_do_tempo.append((h['nome'], h['inicio'], q_contato, h['inicio'] + g['fim'], h['variante'], h['final']))

# O fechamento: os dois mais perto fecham a mão nele de onde estão. O corpo
# não é reposicionado: o que falta para tocar vira avanço do próprio gesto
# (o herói se puxa para cima dele), sem deslize antes.
for nome, ponto, desloc in FECHAM:
    r, lugar_repouso, direcao, lado, _ = colocados[nome]
    # parte de onde o corpo está de fato 6 quadros antes (o gesto anterior pode
    # ainda estar recuando com o corpo deslocado: partir do repouso dava salto)
    cena.frame_set(FECHA - 6)
    bpy.context.view_layer.update()
    lugar = r.location.copy()
    q_contato = FECHA + ga.gesto(r, variante='alcance', lado=lado, final='segura', escala_tempo=0.9)['contato']
    alvo = eq.ponto(ELE, ponto, q_contato) + Vector(desloc)
    de = lugar_do_grupo(q_contato) + lugar
    fabrica = lambda extra, r=r, lado=lado: ga.gesto(r, variante='alcance', lado=lado, final='segura', semente=20, escala_tempo=0.9, alcance_extra=extra)  # noqa: E731
    g, q, erro = ga.aplicar_avancando(r, fabrica, FECHA, lugar, (alvo - de).normalized(), alvo, lado)
    linha_do_tempo.append((nome + ' (fecha)', FECHA, q_contato, FECHA + g['fim'], 'alcance ×0,9 avançando', 'segura'))

print('LINHA DO TEMPO (herói, início, contato, fim, variante, final):')
for item in linha_do_tempo:
    print('  ', item)

# ------------------------------------------------------------ luz, câmeras, render
cena_luz.iluminar_cinema(peito=None, chuva=False)
if not RAPIDO:
    cena_luz.chuva_procedural((30, 30, 34), (0, 0, 3), gotas=6000, comprimento=0.6, grossura=0.0075)
bpy.data.worlds['mundo-tempestade'].node_tree.nodes['Background'].inputs['Color'].default_value = (0.11, 0.13, 0.16, 1)
bpy.data.objects['recorte'].data.energy = 5.0
bpy.data.objects['chave'].data.energy = 2.0

FOV = 60.655


def camera(nome, de, para, fov=FOV):
    cd = bpy.data.cameras.new(nome)
    cd.sensor_fit = 'VERTICAL'
    cd.sensor_height = 24.0
    cd.lens = 12.0 / math.tan(math.radians(fov) / 2)
    cam = bpy.data.objects.new(nome, cd)
    cena.collection.objects.link(cam)
    cam.location = de
    cam.rotation_euler = (Vector(para) - Vector(de)).to_track_quat('-Z', 'Y').to_euler()
    return cam


# A câmera A, lateral (+X), enquadrando ele e os heróis no momento de Adão.
cena.frame_set(ADAO)
bpy.context.view_layer.update()
pontos = [eq.ponto(ELE, 'peito', ADAO), eq.ponto(ELE, 'pe_R', ADAO), eq.ponto(ELE, 'cabeca', ADAO)]
for r in clones:
    pontos.append(r.matrix_world @ r.pose.bones['Base_02'].head)
    pontos.append(r.matrix_world @ r.pose.bones['Head_06'].tail)
centro = sum(pontos, Vector()) / len(pontos)
ey = max(p.y for p in pontos) - min(p.y for p in pontos)
ez = max(p.z for p in pontos) - min(p.z for p in pontos)
tv = math.tan(math.radians(FOV) / 2)
th = tv * 9 / 16
dist = max((ez / 2 + 0.9) / tv, (ey / 2 + 0.9) / th)
# Um pouco abaixo do centro, olhando de leve para cima: ele e a massa se
# separam na vertical da imagem (a referência tem ar entre os dois). A câmera
# A é 3/4 (35° da lateral para o lado da cabeça dele): os corpos do miolo
# deixam de se sobrepor na profundidade. A lateral pura fica para comparar.
ANGULO_A = math.radians(35)
cam_a = camera('cam-A-3-4', (centro.x + dist * math.cos(ANGULO_A), centro.y + dist * math.sin(ANGULO_A), centro.z - 0.8), centro)
cam_l = camera('cam-L-lateral', (centro.x + dist, centro.y, centro.z - 0.8), centro)
print('CAM A (3/4) a', round(dist, 2), 'm do centro', [round(v, 2) for v in centro])
# A câmera do site, para o gate (32 m atrás e 5 m acima dele).
cam_s = cena_luz.camera_do_site('cam-S-site', eq.ponto(ELE, 'peito', 0))

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, 'material', 'blender', 'herois.blend'))

res_a = (360, 640) if RAPIDO else (540, 960)
cena.render.resolution_x, cena.render.resolution_y = res_a
cena.camera = cam_a
for q in (0, 130, 200, 230, 258, 280, 302, 330, 345, ADAO, 375, FECHA, 425, FIM):
    cena.frame_set(q)
    comum.still(PASTA, f'herois-A-{q:03d}.png')
cena.camera = cam_l
for q in (302, ADAO, 425):
    cena.frame_set(q)
    comum.still(PASTA, f'herois-L-{q:03d}.png')
cena.camera = cam_s
for q in (200, ADAO, 425):
    cena.frame_set(q)
    comum.still(PASTA, f'herois-S-{q:03d}.png')
if not SEM_VIDEO:
    cena.camera = cam_a
    cena.render.resolution_x, cena.render.resolution_y = res_a
    comum.video(PASTA, 'herois-A-', 0, FIM)
    cena.camera = cam_s
    cena.render.resolution_x, cena.render.resolution_y = (360, 640)
    comum.video(PASTA, 'herois-S-', 0, FIM)
print('HEROIS pronto', PASTA)
