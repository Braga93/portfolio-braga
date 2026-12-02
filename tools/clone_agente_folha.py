# Clone: folha das poses-chave (três quartos e lado de cada pose, com o nome).
#   python -I tools/clone_agente_folha.py <pasta das poses> <saída.png>
import sys

from PIL import Image, ImageDraw, ImageFont

PASTA, SAIDA = sys.argv[1], sys.argv[2]
POSES = [('1-mergulho', 'Mergulho'), ('2-mira', 'Mira'), ('3-bote', 'Bote'), ('4-erro', 'Erro'),
         ('5-reorganizacao', 'Reorganização'), ('6-nova-tentativa', 'Nova tentativa'), ('7-agarre', 'Agarre'),
         ('8-segura', 'Segura'), ('9-arremessado', 'Arremessado')]
T = 300
fundo = (40, 40, 44)
try:
    fonte = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 22)
except OSError:
    fonte = ImageFont.load_default()
colunas = 3
linhas = (len(POSES) + colunas - 1) // colunas
folha = Image.new('RGB', (colunas * 2 * T, linhas * (T + 36)), fundo)
d = ImageDraw.Draw(folha)
for i, (arq, nome) in enumerate(POSES):
    x0 = (i % colunas) * 2 * T
    y0 = (i // colunas) * (T + 36)
    d.text((x0 + 12, y0 + 6), f'{i + 1}. {nome}', fill=(225, 225, 225), font=fonte)
    for j, vista in enumerate(('tres-quartos', 'lado')):
        im = Image.open(f'{PASTA}/pose-{arq}-{vista}.png').convert('RGB')
        im.thumbnail((T, T))
        folha.paste(im, (x0 + j * T, y0 + 36))
folha.save(SAIDA)
print('ok', SAIDA)
