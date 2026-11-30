# B7, etapa 5, passos 3 e 4: a folha das poses-chave (escolhido ou clone).
# Colunas: as poses. Linhas: três quartos, lado, e a silhueta preta no tamanho
# que o boneco tem na tela (80 px de altura para 1,79 m), ampliada 3x sem
# suavizar para dar para ver.
#   .venv-retrato/Scripts/python.exe -I tools/bonecos_folha_poses.py escolhido
import json
import os
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bonecos_folha_esqueleto import fonte  # noqa: E402

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PASTA = os.path.join(RAIZ, 'material', 'bonecos', 'etapa5')
FIGURA = sys.argv[1] if len(sys.argv) > 1 else 'escolhido'
TELA = 80  # px de altura do boneco em pé na tela
AMPLIA = 3
FUNDO = (24, 24, 28)


def sobre_fundo(im):
    bg = Image.new('RGBA', im.size, FUNDO + (255,))
    bg.alpha_composite(im)
    return bg.convert('RGB')


def silhueta(im, escala):
    a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0)
    preto = Image.new('RGB', im.size, (255, 255, 255))
    preto.paste((0, 0, 0), mask=a)
    pequena = preto.resize((max(1, round(im.width * escala)), max(1, round(im.height * escala))), Image.LANCZOS)
    return pequena.resize((pequena.width * AMPLIA, pequena.height * AMPLIA), Image.NEAREST)


def principal():
    dados = json.load(open(os.path.join(PASTA, f'poses-{FIGURA}.json'), encoding='utf-8'))
    nomes = list(dados['poses'])
    escala = TELA / (dados['altura_m'] * dados['px_por_metro'])
    corte = (40, 60, 520, 700)
    colunas = []
    for n in nomes:
        tq = Image.open(os.path.join(PASTA, f'pose-{FIGURA}-{n}-34.png')).convert('RGBA')
        lado = Image.open(os.path.join(PASTA, f'pose-{FIGURA}-{n}-lado.png')).convert('RGBA')
        caminho_ar = os.path.join(PASTA, f'pose-{FIGURA}-{n}-ar.png')
        ar = Image.open(caminho_ar).convert('RGBA') if os.path.exists(caminho_ar) else None
        colunas.append((n, sobre_fundo(tq).crop(corte), sobre_fundo(lado).crop(corte),
                        silhueta(ar or tq, escala), sobre_fundo(ar).crop(corte) if ar else None))
    w = corte[2] - corte[0]
    h = corte[3] - corte[1]
    hs = colunas[0][3].height
    linhas = 3 if colunas[0][4] else 2
    topo, faixa = 110, 36
    folha = Image.new('RGB', (w * len(colunas), topo + linhas * h + faixa + hs + 20), (245, 245, 245))
    d = ImageDraw.Draw(folha)
    d.text((20, 14), f'Etapa 5: poses-chave do {FIGURA}', fill=(20, 20, 20), font=fonte(30))
    d.text((20, 60), 'três quartos, lado, e a silhueta com 80 px de altura (ampliada 3x). O pano está aberto por um vento genérico.',
           fill=(60, 60, 60), font=fonte(20))
    for i, (n, tq, lado, sil, ar) in enumerate(colunas):
        x = i * w
        folha.paste(tq, (x, topo))
        folha.paste(lado, (x, topo + h))
        if ar:
            folha.paste(ar, (x, topo + 2 * h))
            d.text((x + 10, topo + 2 * h + 8), 'no ar (de cabeça para baixo)', fill=(235, 235, 235), font=fonte(18))
        d.text((x + 10, topo + 8), n, fill=(235, 235, 235), font=fonte(22))
        sx = x + (w - sil.width) // 2
        folha.paste(sil, (sx, topo + linhas * h + faixa))
    d.text((20, topo + linhas * h + 6), 'silhueta na tela' + (' (como fica no ar)' if linhas == 3 else ''),
           fill=(20, 20, 20), font=fonte(20))
    folha.save(os.path.join(PASTA, f'folha-poses-{FIGURA}.png'))


principal()
