# Mesa de revisão, parte 1 (Blender): de um .blend com a cena animada, grava
# o que eu preciso para julgar movimento antes de mostrar ao Braga:
# - quadros de uma câmera, de "de" a "ate", de "passo" em "passo" (tiras);
# - nos marcos, N quadros-fantasma com fundo transparente (rastros);
# - as posições no mundo de ossos-chave de corpos escolhidos, quadro a
#   quadro (curvas de posição, velocidade e aceleração).
# A parte 2 (tools/mesa_montar.py, Python do projeto) monta as folhas.
#
#   D:/blender/blender.exe -b <cena.blend> -P tools/mesa_revisao.py -- <pasta> [opções]
#     --camera NOME       câmera (padrão: a da cena)
#     --de A --ate B      faixa de quadros (padrão: a da cena)
#     --passo P           um quadro a cada P nas tiras (padrão 5: 6 fps)
#     --marcos 250,300    quadros dos rastros
#     --fantasmas 8       quadros por rastro (padrão 8, um a cada 2)
#     --corpos a,b,c      objetos (rigs) das curvas (padrão: os 3 primeiros clone-*)
#     --ossos x,y         ossos das curvas (padrão: cabeça, mãos, pés, base)
#     --res 360x450       resolução dos quadros
#     --so-curvas         não renderiza, só grava as curvas

import json
import os
import sys

import bpy

args = sys.argv[sys.argv.index('--') + 1:]
PASTA = os.path.abspath(args[0])


def opcao(nome, padrao=None):
    if nome in args:
        return args[args.index(nome) + 1]
    return padrao


cena = bpy.context.scene
cam = bpy.data.objects[opcao('--camera')] if opcao('--camera') else cena.camera
DE = int(opcao('--de', cena.frame_start))
ATE = int(opcao('--ate', cena.frame_end))
PASSO = int(opcao('--passo', 5))
MARCOS = [int(m) for m in opcao('--marcos', '').split(',') if m]
FANTASMAS = int(opcao('--fantasmas', 8))
RES = [int(x) for x in opcao('--res', '360x450').split('x')]
OSSOS = opcao('--ossos', 'Head_06,Palm.L_010,Palm.R_024,Foot.L_038,Foot.R_042,Base_02').split(',')
corpos = opcao('--corpos')
if corpos:
    CORPOS = [bpy.data.objects[n] for n in corpos.split(',')]
else:
    CORPOS = sorted([o for o in bpy.data.objects if o.type == 'ARMATURE' and o.name.startswith('clone-')], key=lambda o: o.name)[:3]
SO_CURVAS = '--so-curvas' in args

os.makedirs(os.path.join(PASTA, 'quadros'), exist_ok=True)
os.makedirs(os.path.join(PASTA, 'rastros'), exist_ok=True)

# ---- curvas: posições no mundo, quadro a quadro
curvas = {o.name: {n: [] for n in OSSOS if n in o.pose.bones} for o in CORPOS}
for f in range(DE, ATE + 1):
    cena.frame_set(f)
    for o in CORPOS:
        for n in curvas[o.name]:
            p = o.matrix_world @ o.pose.bones[n].head
            curvas[o.name][n].append([round(p.x, 4), round(p.y, 4), round(p.z, 4)])
info = {
    'de': DE, 'ate': ATE, 'passo': PASSO, 'marcos': MARCOS, 'fantasmas': FANTASMAS, 'fps': cena.render.fps,
    'camera': cam.name if cam else None, 'res': RES, 'ossos': OSSOS, 'corpos': [o.name for o in CORPOS], 'curvas': curvas,
}
with open(os.path.join(PASTA, 'curvas.json'), 'w', encoding='utf-8') as arq:
    json.dump(info, arq)
print('CURVAS', len(CORPOS), 'corpos', OSSOS, DE, '-', ATE)
if SO_CURVAS:
    sys.exit(0)

# ---- renders
cena.camera = cam
cena.render.resolution_x, cena.render.resolution_y = RES
cena.render.resolution_percentage = 100
ims = cena.render.image_settings
try:
    ims.media_type = 'IMAGE'
except (AttributeError, TypeError):
    pass
ims.file_format = 'PNG'
for nome in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
    try:
        cena.render.engine = nome
        break
    except TypeError:
        continue


def render(caminho):
    cena.render.filepath = caminho
    bpy.ops.render.render(write_still=True)


# tiras: fundo normal
cena.render.film_transparent = False
ims.color_mode = 'RGB'
n = 0
for f in range(DE, ATE + 1, PASSO):
    cena.frame_set(f)
    render(os.path.join(PASTA, 'quadros', f'{cam.name}-{f:04d}.png'))
    n += 1
print('QUADROS', n)

# rastros: fantasmas com fundo transparente
cena.render.film_transparent = True
ims.color_mode = 'RGBA'
for m in MARCOS:
    for k in range(FANTASMAS):
        f = m - 2 * (FANTASMAS - 1 - k)
        cena.frame_set(f)
        render(os.path.join(PASTA, 'rastros', f'{cam.name}-{m:04d}-{k:02d}.png'))
    print('RASTRO', m)
cena.render.film_transparent = False
print('MESA pronta', PASTA)
