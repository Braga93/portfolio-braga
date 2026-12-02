# Fase 3, subpasso 1: a FOLHA DE VOCABULÁRIO. Cinco clones lado a lado, todos
# deitados no ar reaching para a esquerda, cada um com uma entrada do
# vocabulário (tools/gestos_alcance.py), começando no mesmo quadro, para
# comparar tempo, cascata e finais num vídeo só e na mesa de revisão.
#
#   D:/blender/blender.exe -b material/blender/clone-agente-animado.blend -P tools/vocabulario_folha.py -- <pasta> [--rapido] [--sem-video]

import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cena_luz  # noqa: E402
import clone_enxame_comum as comum  # noqa: E402
import gestos_alcance as ga  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:]
PASTA = os.path.abspath(args[0])
RAPIDO = '--rapido' in args
SEM_VIDEO = '--sem-video' in args
os.makedirs(PASTA, exist_ok=True)
cena = comum.cena
RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
FPS = 30
# O gesto começa no quadro 0: antes dele o clipe do mergulho ainda anda, e a
# troca para a ação gravada daria um salto de velocidade (visto na mesa).
INICIO = 0
FIM = 105

# as entradas da folha, de cima para baixo
ENTRADAS = [
    ('alcance-R-segura', dict(variante='alcance', lado='R', final='segura')),
    ('alcance-L-segura', dict(variante='alcance', lado='L', final='segura')),
    ('alcance-R-falha', dict(variante='alcance', lado='R', final='falha')),
    ('desesperado', dict(variante='desesperado', final='segura')),
    ('cansado', dict(variante='cansado')),
]

comum.limpar_cena()
clones = comum.copiar_clones(len(ENTRADAS))
cena.frame_start, cena.frame_end = 0, FIM
cena.render.fps = FPS

for i, (r, (nome, par)) in enumerate(zip(clones, ENTRADAS)):
    ad = r.animation_data or r.animation_data_create()
    ad.action = None
    for t in list(ad.nla_tracks):
        ad.nla_tracks.remove(t)
    st = ad.nla_tracks.new().strips.new('mergulho', 0, bpy.data.actions['mergulho'])
    st.extrapolation = 'HOLD'
    # cabeça para -X (alcança para a esquerda da tela); a barriga fica no plano
    # da imagem, para o braço girar de frente para a câmera: +Z põe o braço
    # direito perto da câmera (o alcance sobe), -Z põe o esquerdo (desce)
    ga.orientar(r, (-1, 0, 0), (0, 0, -1) if par.get('lado') == 'L' else (0, 0, 1))
    lugar = Vector((-0.2, 0.0, 2.6 - i * 1.3))
    g = ga.gesto(r, semente=i, **par)
    fim = ga.aplicar(r, g, INICIO, lugar, Vector((-1, 0, 0)))
    print('FOLHA', nome, 'quadros', INICIO, 'a', fim, 'contato previsto em', INICIO + g['contato'])

# luz e câmera
cena_luz.iluminar_cinema(peito=None, chuva=False)
bpy.data.worlds['mundo-tempestade'].node_tree.nodes['Background'].inputs['Color'].default_value = (0.11, 0.13, 0.16, 1)
bpy.data.objects['recorte'].data.energy = 5.0
bpy.data.objects['chave'].data.energy = 2.0
cd = bpy.data.cameras.new('cam-folha')
cd.sensor_fit = 'VERTICAL'
cd.sensor_height = 24.0
cd.lens = 12.0 / math.tan(math.radians(60.655) / 2)
cam = bpy.data.objects.new('cam-folha', cd)
cena.collection.objects.link(cam)
cam.location = (0.0, -6.6, 0.0)
cam.rotation_euler = (Vector((0, 1, 0))).to_track_quat('-Z', 'Y').to_euler()
cena.camera = cam
cena.render.resolution_x, cena.render.resolution_y = (480, 720) if RAPIDO else (720, 1080)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, 'material', 'blender', 'vocabulario.blend'))
for q in (INICIO, INICIO + 17, INICIO + 28, INICIO + 36, INICIO + 52, INICIO + 64, INICIO + 78):
    cena.frame_set(q)
    comum.still(PASTA, f'folha-{q:03d}.png')
if not SEM_VIDEO:
    comum.video(PASTA, 'folha-', 0, FIM)
print('FOLHA pronta', PASTA)
