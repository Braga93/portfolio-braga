"""Monta a folha de silhuetas da mão (Q4, etapa 2) sobre o brilho dele, tirado
de uma captura do site. Uso: python3 montar_folha.py pasta captura.png saida.png"""
import sys
from PIL import Image, ImageDraw, ImageFont

pasta, captura, saida = sys.argv[1:4]
fundo = Image.open(captura).convert('RGBA')
W, H = fundo.size
# O brilho dele: o verde mais forte que não é branco (a luz da rua é branca).
g = fundo.convert('RGB').resize((W // 8, H // 8))
px = g.load()
melhor = (-1, 0, 0)
for y in range(g.size[1]):
    for x in range(g.size[0]):
        r, gg, b = px[x, y]
        v = gg - max(r, b) * 1.2
        if v > melhor[0]:
            melhor = (v, x, y)
cx, cy = melhor[1] * 8, melhor[2] * 8
LADO, T = 560, 200
# Ele fica onde as pontas dos dedos chegam (em cima, à esquerda do meio).
x0, y0 = cx - int(LADO * 0.36), cy - int(LADO * 0.34)
recorte = fundo.crop((x0, y0, x0 + LADO, y0 + LADO)).resize((T, T))
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
fp = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 12)
NOMES = {'V4': 'a mão da v4', 'A': 'A · tatear (0,45)', 'B': 'B · hesitar', 'C': 'C · garra (0,71)', 'D': 'D · alcançar (cerco)',
         'E': 'E · concha', 'F': 'F · agarrar (0,80)', 'G': 'G · cobrir', 'H': 'H · fechar sobre a luz (0,85)'}
ORDEM = ['V4', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
VISTAS = [('palma', 'palma'), ('tres-quartos', '3/4'), ('dorso', 'dorso')]
out = Image.new('RGB', (9 * T, 3 * (T + 24)), (14, 14, 14))
d = ImageDraw.Draw(out)
for i, k in enumerate(ORDEM):
    col, row = (i % 3) * 3, i // 3
    yy = row * (T + 24)
    d.text((col * T + 6, yy + 4), NOMES[k], fill=(255, 130, 130) if k == 'V4' else (235, 235, 235), font=f)
    for j, (v, rot) in enumerate(VISTAS):
        tile = recorte.copy()
        tile.alpha_composite(Image.open(f'{pasta}/mao-{k}-{v}.png').convert('RGBA').resize((T, T)))
        out.paste(tile.convert('RGB'), ((col + j) * T, yy + 24))
        d.text(((col + j) * T + 6, yy + 24 + T - 17), rot, fill=(210, 210, 210), font=fp)
    for j in range(1, 3):
        d.line(((col + j) * T, yy + 24, (col + j) * T, yy + 24 + T), fill=(14, 14, 14), width=2)
out.save(saida)
print(cx, cy)
