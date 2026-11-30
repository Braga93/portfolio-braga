# B7, etapa 4: monta as folhas de prévia da roupa a partir dos renders de
# tools/bonecos_roupa.py e tools/bonecos_roupa_escolhido.py.
#   python -I tools/bonecos_folhas_roupa.py <pasta> <nome> <vista de perto> [<outra vista de perto>]
# - folha-<nome>-giro.png: frente, três quartos, lado e costas;
# - folha-<nome>-perto.png: as vistas de perto lado a lado.

import os
import sys

from PIL import Image

PASTA, NOME = sys.argv[1], sys.argv[2]
PERTO = sys.argv[3:]

giro = Image.new('RGB', (2800, 1000))
for i, vista in enumerate(['frente', 'tres-quartos', 'lado', 'costas']):
    giro.paste(Image.open(os.path.join(PASTA, f'{NOME}-{vista}.png')).convert('RGB'), (i * 700, 0))
giro.crop((0, 150, 2800, 950)).save(os.path.join(PASTA, f'folha-{NOME}-giro.png'))

perto = Image.new('RGB', (900 * len(PERTO), 900))
for i, vista in enumerate(PERTO):
    perto.paste(Image.open(os.path.join(PASTA, f'{NOME}-{vista}.png')).convert('RGB'), (i * 900, 0))
perto.save(os.path.join(PASTA, f'folha-{NOME}-perto.png'))
