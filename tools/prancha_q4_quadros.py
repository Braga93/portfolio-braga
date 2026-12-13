"""A prancha dos quadros-chave da Q4: aprovado | fiel em 3D | sino em 3D, por batida,
com o resultado do teste de beleza em cada quadro.

  python3 prancha_q4_quadros.py rodadas/final saida.png
"""
import json
import os
import sys

import cairocffi as cairo
import cv2
import numpy as np

APROVADOS = '/mnt/user-data/uploads/new_portifolio/testes/queda'
BATIDAS = [
    ('0450', '0,45 · a primeira mão chega na luz', 'ultima-luz-q1-045.png', '0450-c1', '0450-sino3'),
    ('0650', '0,65 · o cerco', 'ultima-luz-q1-065.png', '0650-fiel', '0650-sino'),
    ('0710', '0,71 · o quase', None, '0710-fiel', '0710-sino'),
    ('0800', '0,80 · o clarão', 'clarao-080.png', '0800-c2', None),
    ('0850', '0,85 · o apagar', 'ultima-luz-q1-085.png', '0850-q1', '0850-sino'),
]
ITENS = ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8']
NOTAS = {
    '0450': 'fiel: a mão 60 px mais perto da luz (B2) leva o B8 a 0,50; no aprovado ela ficava a 200 px.',
    '0650': '',
    '0710': 'o quase: a garra desce sobre ele e a sombra dela corta a luz na parede.',
    '0800': 'B1 e B5 falham como no aprovado: a mão de trás fica tapada e ele brilha por cima da garra.',
    '0850': 'fiel = a Q1: os braços vêm de três lados (B3 0,39, a estrela). sino: B3 0,89.',
}
TW, TH = 640, 360
M = 24


def tile(caminho):
    im = cv2.imread(caminho)
    im = cv2.resize(im, (TW, TH), interpolation=cv2.INTER_AREA)
    im = cv2.cvtColor(im, cv2.COLOR_BGR2BGRA)
    im[..., 3] = 255
    return im


def colar(ctx, im, x, y):
    h, w = im.shape[:2]
    buf = np.ascontiguousarray(im)
    s = cairo.ImageSurface.create_for_data(bytearray(buf.tobytes()), cairo.FORMAT_ARGB32, w, h, w * 4)
    ctx.set_source_surface(s, x, y)
    ctx.paint()


def texto(ctx, x, y, t, tam=15, cor=(0.85, 0.9, 0.86), negrito=False):
    ctx.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if negrito else cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(tam)
    ctx.set_source_rgb(*cor)
    ctx.move_to(x, y)
    ctx.show_text(t)


def selos(ctx, x, y, teste, novo=False):
    """Uma fila de selos: verde passou, vermelho falhou, cinza não se aplica
    (no sino, o B8 não conta: é um arranjo novo de propósito)."""
    for i, k in enumerate(ITENS):
        v = teste['itens'].get(k)
        if novo and k == 'B8':
            v = None
        cx = x + i * 46
        if v is None:
            cor = (0.3, 0.3, 0.3)
        elif v.get('passou'):
            cor = (0.1, 0.62, 0.3)
        else:
            cor = (0.78, 0.2, 0.2)
        ctx.set_source_rgb(*cor)
        ctx.rectangle(cx, y, 42, 20)
        ctx.fill()
        texto(ctx, cx + 9, y + 15, k, 12, (1, 1, 1), True)


def main(pasta, saida):
    W = M + 3 * (TW + M)
    H = 70 + len(BATIDAS) * (TH + 70) + 20
    sup = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
    ctx = cairo.Context(sup)
    ctx.set_source_rgb(0.05, 0.06, 0.055)
    ctx.paint()
    texto(ctx, M, 34, 'Q4 refeita · quadros-chave em 3D (12/12)', 22, negrito=True)
    for i, t in enumerate(['aprovado (Q1 / F2c)', 'fiel: o aprovado com corpos posados', 'sino: tudo chega de um lado só']):
        texto(ctx, M + i * (TW + M), 60, t, 15, (0.6, 0.75, 0.65))
    for j, (b, titulo, aprov, fiel, sino) in enumerate(BATIDAS):
        y = 70 + j * (TH + 70)
        texto(ctx, M, y + 22, titulo, 17, negrito=True)
        texto(ctx, M + 380, y + 22, NOTAS.get(b, ''), 14, (0.6, 0.68, 0.62))
        for i, nome in enumerate([aprov, fiel, sino]):
            x = M + i * (TW + M)
            yy = y + 32
            if nome is None:
                ctx.set_source_rgb(0.1, 0.11, 0.1)
                ctx.rectangle(x, yy, TW, TH)
                ctx.fill()
                msg = 'sem quadro aprovado' if i == 0 else 'igual ao fiel (o clarão já vem de um lado)'
                texto(ctx, x + 20, yy + TH / 2, msg, 15, (0.5, 0.55, 0.5))
                continue
            caminho = f'{APROVADOS}/{nome}' if i == 0 else f'{pasta}/q4-{nome}.png'
            colar(ctx, tile(caminho), x, yy)
            if i > 0:
                teste = json.load(open(f'{pasta}/q4-{nome}-teste.json'))
                selos(ctx, x + 6, yy + TH - 26, teste, novo=(i == 2))
    sup.write_to_png(saida)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
