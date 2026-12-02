# Mesa de revisão, parte 2 (Python do projeto): monta, da pasta que
# tools/mesa_revisao.py gravou, as folhas que eu leio antes de mostrar:
# - tiras-<cam>.png: os quadros em grade, rotulados;
# - rastro-<cam>-<marco>.png: os quadros-fantasma sobrepostos (o mais antigo
#   mais apagado): mostra arcos, aceleração e sobra; um quadro parado dá uma
#   imagem só, um salto dá fantasmas separados;
# - curvas-<corpo>.png: velocidade e aceleração dos ossos-chave no tempo, com
#   os marcos; serve para ver ritmo (periódico = relógio), saltos e pausas;
# - lado-a-lado-<marco>.png: o quadro do marco ao lado da referência;
# - <cam>.mp4: os quadros em vídeo (para o Braga).
#
#   .venv-retrato/Scripts/python.exe -I tools/mesa_montar.py <pasta> [--referencia imagem] [--colunas 6]

import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

args = sys.argv[1:]
PASTA = os.path.abspath(args[0])


def opcao(nome, padrao=None):
    if nome in args:
        return args[args.index(nome) + 1]
    return padrao


REFERENCIA = opcao('--referencia')
COLUNAS = int(opcao('--colunas', 6))
with open(os.path.join(PASTA, 'curvas.json'), encoding='utf-8') as arq:
    info = json.load(arq)
cam = info['camera']
FPS = info['fps']
try:
    FONTE = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 18)
    FONTE_P = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 14)
except OSError:
    FONTE = FONTE_P = ImageFont.load_default()
FUNDO = (30, 30, 34)


def rotular(im, texto):
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, im.width, 26), fill=(0, 0, 0))
    d.text((6, 4), texto, fill=(235, 235, 235), font=FONTE_P)
    return im


# ---- tiras
quadros = sorted(a for a in os.listdir(os.path.join(PASTA, 'quadros')) if a.startswith(cam + '-') and a.endswith('.png'))
if quadros:
    ims = [Image.open(os.path.join(PASTA, 'quadros', a)).convert('RGB') for a in quadros]
    w, h = ims[0].size
    linhas = (len(ims) + COLUNAS - 1) // COLUNAS
    folha = Image.new('RGB', (w * COLUNAS, h * linhas), FUNDO)
    for k, (a, im) in enumerate(zip(quadros, ims)):
        f = int(a[len(cam) + 1:-4])
        folha.paste(rotular(im, f'{f}  ({f / FPS:.2f} s)'), ((k % COLUNAS) * w, (k // COLUNAS) * h))
    folha.save(os.path.join(PASTA, f'tiras-{cam}.png'))
    print('TIRAS', len(ims), 'quadros')
    # vídeo para o Braga
    try:
        import cv2
        saida = os.path.join(PASTA, f'{cam}.mp4')
        vid = cv2.VideoWriter(saida, cv2.VideoWriter_fourcc(*'mp4v'), max(1, FPS // info['passo']), (w, h))
        for im in ims:
            vid.write(cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR))
        vid.release()
        print('VIDEO', saida)
    except Exception as e:  # noqa: BLE001
        print('VIDEO não gravado:', e)

# ---- rastros
for m in info['marcos']:
    nomes = sorted(a for a in os.listdir(os.path.join(PASTA, 'rastros')) if a.startswith(f'{cam}-{m:04d}-'))
    if not nomes:
        continue
    base = None
    n = len(nomes)
    for k, a in enumerate(nomes):
        im = Image.open(os.path.join(PASTA, 'rastros', a)).convert('RGBA')
        if base is None:
            base = Image.new('RGBA', im.size, FUNDO + (255,))
        alfa = 0.12 + 0.88 * (k / max(1, n - 1)) ** 2  # o mais antigo quase some; o atual inteiro
        a_ = im.split()[3].point(lambda v, alfa=alfa: int(v * alfa))
        im.putalpha(a_)
        base.alpha_composite(im)
    folha = base.convert('RGB')
    rotular(folha, f'rastro {m}: {n} quadros, 1 a cada 2 ({2 * (n - 1) / FPS:.2f} s)')
    folha.save(os.path.join(PASTA, f'rastro-{cam}-{m:04d}.png'))
    print('RASTRO', m)

# ---- curvas de velocidade e aceleração
DE, ATE = info['de'], info['ate']
CORES = [(120, 200, 255), (255, 170, 90), (170, 255, 140), (255, 120, 160), (220, 220, 120), (180, 150, 255)]


def grafico(titulo, series, marcos, largura=1200, altura=260, unidade=''):
    im = Image.new('RGB', (largura, altura), FUNDO)
    d = ImageDraw.Draw(im)
    esq, dir_, topo, base = 60, largura - 20, 36, altura - 30
    maior = max((max(s) for _, s in series if len(s)), default=1.0) or 1.0
    d.text((8, 6), titulo, fill=(235, 235, 235), font=FONTE)
    d.line((esq, base, dir_, base), fill=(120, 120, 120))
    d.line((esq, topo, esq, base), fill=(120, 120, 120))
    d.text((6, topo - 8), f'{maior:.1f}{unidade}', fill=(180, 180, 180), font=FONTE_P)
    d.text((6, base - 16), '0', fill=(180, 180, 180), font=FONTE_P)
    nq = ATE - DE
    def x_de(f):
        return esq + (dir_ - esq) * (f - DE) / max(1, nq)
    for m in marcos:
        if DE <= m <= ATE:
            d.line((x_de(m), topo, x_de(m), base), fill=(90, 90, 90))
            d.text((x_de(m) + 2, base + 4), str(m), fill=(160, 160, 160), font=FONTE_P)
    for (nome, s), cor in zip(series, CORES):
        pts = [(x_de(DE + i), base - (base - topo) * v / maior) for i, v in enumerate(s)]
        if len(pts) > 1:
            d.line(pts, fill=cor, width=2)
    lx = esq
    for (nome, s), cor in zip(series, CORES):
        d.rectangle((lx, altura - 22, lx + 12, altura - 10), fill=cor)
        d.text((lx + 16, altura - 26), nome, fill=(220, 220, 220), font=FONTE_P)
        lx += 16 + 8 * len(nome) + 24
    return im


for corpo, ossos in info['curvas'].items():
    vel, ace = [], []
    for osso, pts in ossos.items():
        p = np.array(pts)
        if len(p) < 3:
            continue
        v = np.linalg.norm(np.diff(p, axis=0), axis=1) * FPS
        a = np.linalg.norm(np.diff(p, n=2, axis=0), axis=1) * FPS * FPS
        vel.append((osso, list(v)))
        ace.append((osso, list(a)))
    if not vel:
        continue
    g1 = grafico(f'{corpo}: velocidade dos ossos (m/s)', vel, info['marcos'], unidade=' m/s')
    g2 = grafico(f'{corpo}: aceleração (m/s²): picos = estalos; serra = tremor; ondas iguais = relógio', ace, info['marcos'], unidade=' m/s²')
    folha = Image.new('RGB', (g1.width, g1.height + g2.height), FUNDO)
    folha.paste(g1, (0, 0))
    folha.paste(g2, (0, g1.height))
    folha.save(os.path.join(PASTA, f'curvas-{corpo}.png'))
    print('CURVAS', corpo)

# ---- lado a lado com a referência
if REFERENCIA and os.path.exists(REFERENCIA):
    ref = Image.open(REFERENCIA).convert('RGB')
    for m in info['marcos']:
        cand = [a for a in quadros if int(a[len(cam) + 1:-4]) == m]
        if not cand:
            # o quadro mais perto do marco
            cand = sorted(quadros, key=lambda a: abs(int(a[len(cam) + 1:-4]) - m))[:1]
        if not cand:
            continue
        im = Image.open(os.path.join(PASTA, 'quadros', cand[0])).convert('RGB')
        alt = 720
        im2 = im.resize((int(im.width * alt / im.height), alt))
        ref2 = ref.resize((int(ref.width * alt / ref.height), alt))
        folha = Image.new('RGB', (im2.width + ref2.width + 12, alt + 30), FUNDO)
        folha.paste(im2, (0, 30))
        folha.paste(ref2, (im2.width + 12, 30))
        d = ImageDraw.Draw(folha)
        d.text((6, 6), f'cena, quadro {m}', fill=(235, 235, 235), font=FONTE)
        d.text((im2.width + 18, 6), 'referência', fill=(235, 235, 235), font=FONTE)
        folha.save(os.path.join(PASTA, f'lado-a-lado-{m:04d}.png'))
        print('LADO A LADO', m)
print('MESA montada em', PASTA)
