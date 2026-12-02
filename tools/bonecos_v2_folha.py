# B7 v2: folhas de avaliação dos bonecos a partir das vistas de bonecos_v2_vistas.py.
#   comparacao-<figura>.png: a referência do Braga, o nosso modelo no mesmo
#     enquadramento, e as duas silhuetas sobrepostas (vermelho = só na
#     referência, azul = só no nosso, cinza = nas duas), com a sobreposição (IoU).
#   vistas-<figura>.png: frente, lado, costas, três quartos e rosto; embaixo, o aramado.
#   dupla.png: os dois lado a lado.
#   .venv-retrato/Scripts/python.exe -I tools/bonecos_v2_folha.py <pasta das vistas> [título]

import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bonecos_v2_medir_referencias import e_figura  # noqa: E402

RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
REFS = os.path.join(RAIZ, 'material', 'bonecos', 'v2', 'referencias')
PASTA = sys.argv[1]
TITULO = sys.argv[2] if len(sys.argv) > 2 else 'Etapa B: blockout'
REF = {'escolhido': 'ref-escolhido.webp', 'clone': 'ref-clone.jpg'}
FUNDO = (58, 47, 32)


def fonte(t):
    for f in ('arial.ttf', 'segoeui.ttf'):
        try:
            return ImageFont.truetype(f, t)
        except OSError:
            pass
    return ImageFont.load_default()


def sobre(im, cor=FUNDO):
    bg = Image.new('RGBA', im.size, cor + (255,))
    bg.alpha_composite(im.convert('RGBA'))
    return bg.convert('RGB')


def mascara_ref(fig, topo_cabelo):
    im = Image.open(os.path.join(REFS, REF[fig])).convert('RGB')
    px = im.load()
    w, h = im.size
    m = Image.new('L', (w, h), 0)
    mp = m.load()
    for y in range(topo_cabelo, 760):
        for x in range(w):
            if e_figura(*px[x, y]):
                mp[x, y] = 255
    # O cabelo castanho do clone é quente como o fundo: entra pelo contorno
    # da cabeça medido à mão (topo em y = 39).
    return m


def comparacao(fig):
    ref = Image.open(os.path.join(REFS, REF[fig])).convert('RGB')
    nosso = Image.open(os.path.join(PASTA, f'{fig}-ref.png')).convert('RGBA')
    if nosso.size != ref.size:  # a do clone tem 1 px a mais de largura
        nosso = nosso.resize(ref.size)
    a_ref = mascara_ref(fig, 30)
    a_nos = nosso.getchannel('A').point(lambda v: 255 if v > 128 else 0)
    w, h = ref.size
    sob = Image.new('RGB', (w, h), (245, 245, 245))
    pr, pn, ps = a_ref.load(), a_nos.load(), sob.load()
    inter = uniao = 0
    for y in range(h):
        for x in range(w):
            r, n = pr[x, y] > 0, pn[x, y] > 0
            if r or n:
                uniao += 1
            if r and n:
                inter += 1
                ps[x, y] = (150, 150, 150)
            elif r:
                ps[x, y] = (220, 40, 40)
            elif n:
                ps[x, y] = (40, 90, 230)
    iou = inter / max(uniao, 1)
    folha = Image.new('RGB', (w * 3 + 40, h + 80), (245, 245, 245))
    d = ImageDraw.Draw(folha)
    for i, (im, t) in enumerate(((ref, 'referência'), (sobre(nosso), 'nosso blockout'),
                                 (sob, f'silhuetas: cinza = iguais, vermelho = só na ref., azul = só no nosso  (IoU {iou:.2f})'))):
        folha.paste(im, (i * (w + 20), 70))
        d.text((i * (w + 20) + 6, 8), t if i < 2 else 'silhuetas sobrepostas', fill=(20, 20, 20), font=fonte(26))
        if i == 2:
            d.text((i * (w + 20) + 6, 40), f'cinza = nas duas, vermelho = só na referência, azul = só no nosso. IoU {iou:.2f}',
                   fill=(60, 60, 60), font=fonte(15))
    folha.save(os.path.join(PASTA, f'comparacao-{fig}.png'))
    return iou


def vistas(fig):
    nomes = ['frente', 'lado', 'costas', 'tres-quartos']
    ims = [sobre(Image.open(os.path.join(PASTA, f'{fig}-{n}.png'))) for n in nomes]
    arames = [sobre(Image.open(os.path.join(PASTA, f'{fig}-{n}-aramado.png')), (18, 18, 20))
              for n in ('frente', 'lado', 'tres-quartos')]
    rosto = sobre(Image.open(os.path.join(PASTA, f'{fig}-rosto.png'))).resize((400, 400))
    rosto_a = sobre(Image.open(os.path.join(PASTA, f'{fig}-rosto-aramado.png')), (18, 18, 20)).resize((400, 400))
    w, h = ims[0].size
    folha = Image.new('RGB', (w * 4 + 420, 60 + h * 2), (245, 245, 245))
    d = ImageDraw.Draw(folha)
    d.text((10, 12), f'{TITULO}: {fig} (frente, lado, costas, três quartos; embaixo, o aramado)', fill=(20, 20, 20), font=fonte(28))
    for i, im in enumerate(ims):
        folha.paste(im, (i * w, 60))
    for i, im in enumerate(arames):
        folha.paste(im, (i * w, 60 + h))
    folha.paste(rosto, (w * 4 + 10, 60))
    folha.paste(rosto_a, (w * 4 + 10, 60 + h))
    folha.save(os.path.join(PASTA, f'vistas-{fig}.png'))


def dupla():
    a = sobre(Image.open(os.path.join(PASTA, 'dupla-frente.png')))
    b = sobre(Image.open(os.path.join(PASTA, 'dupla-tres-quartos.png')))
    folha = Image.new('RGB', (a.width + b.width, a.height), FUNDO)
    folha.paste(a, (0, 0))
    folha.paste(b, (a.width, 0))
    folha.save(os.path.join(PASTA, 'dupla.png'))


if __name__ == '__main__':
    medidas = {}
    for fig in REF:
        if os.path.exists(os.path.join(PASTA, f'{fig}-ref.png')):
            medidas[fig] = round(comparacao(fig), 3)
            vistas(fig)
    if os.path.exists(os.path.join(PASTA, 'dupla-frente.png')):
        dupla()
    json.dump(medidas, open(os.path.join(PASTA, 'iou.json'), 'w'))
    print('IoU', medidas)
