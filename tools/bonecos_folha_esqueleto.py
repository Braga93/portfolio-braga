# B7, etapa 5, passo 1: a folha das poses de estresse e do vento.
#   .venv-retrato/Scripts/python.exe -I tools/bonecos_folha_esqueleto.py
import os

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PASTA = os.path.join(RAIZ, 'material', 'bonecos', 'etapa5')
ESTRESSE = [('01', 'repouso'), ('10', 'braços acima'), ('20', 'cotovelos 130°'),
            ('30', 'quadril e joelho'), ('40', 'agachado'), ('50', 'torção e cabeça')]
VENTO = [('frente', 'vento, frente'), ('lado', 'vento, lado'), ('costas', 'vento, costas')]
ESCALA = 0.6


def fonte(tamanho):
    for nome in ('segoeui.ttf', 'arial.ttf'):
        try:
            return ImageFont.truetype(nome, tamanho)
        except OSError:
            pass
    return ImageFont.load_default()


def linha(arquivos):
    ims = [Image.open(os.path.join(PASTA, a + '.png')).convert('RGB') for a, _ in arquivos]
    w, h = (int(ims[0].width * ESCALA), int(ims[0].height * ESCALA))
    return [(im.resize((w, h)), r) for im, (_, r) in zip(ims, arquivos)], w, h


def principal():
    linhas = []
    for figura in ('escolhido', 'clone'):
        linhas.append((f'{figura}: poses de estresse', linha([(f'estresse-{figura}-{q}', r) for q, r in ESTRESSE])))
        linhas.append((f'{figura}: cadeias abertas pelo vento', linha([(f'vento-{figura}-{v}', r) for v, r in VENTO])))
    _, w, h = linhas[0][1]
    titulo, rotulo = fonte(30), fonte(20)
    topo, faixa = 70, 40
    largura = w * 6
    altura = topo + len(linhas) * (faixa + h)
    folha = Image.new('RGB', (largura, altura), (245, 245, 245))
    d = ImageDraw.Draw(folha)
    d.text((20, 18), 'Etapa 5, passo 1: ossos das cadeias e pesos', fill=(20, 20, 20), font=titulo)
    y = topo
    for nome, (ims, _, _) in linhas:
        d.text((20, y + 8), nome, fill=(20, 20, 20), font=rotulo)
        y += faixa
        for i, (im, r) in enumerate(ims):
            folha.paste(im, (i * w, y))
            d.text((i * w + 10, y + 8), r, fill=(230, 230, 230), font=rotulo)
        y += h
    folha.save(os.path.join(PASTA, 'folha-esqueleto.png'))


if __name__ == "__main__":
    principal()
