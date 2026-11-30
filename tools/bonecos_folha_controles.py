# B7, etapa 5, passo 2: a folha da pose de teste feita só com os controles.
#   .venv-retrato/Scripts/python.exe -I tools/bonecos_folha_controles.py
import os

from PIL import Image, ImageDraw

import sys  # noqa: E402

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bonecos_folha_esqueleto import fonte  # noqa: E402  (mesma letra da folha do passo 1)

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PASTA = os.path.join(RAIZ, 'material', 'bonecos', 'etapa5')
VISTAS = [('controles-escolhido-frente', 'escolhido, frente'), ('controles-escolhido-lado', 'escolhido, lado'),
          ('controles-clone-frente', 'clone, frente'), ('controles-clone-lado', 'clone, lado')]
ESCALA = 0.8

ims = [Image.open(os.path.join(PASTA, a + '.png')).convert('RGB') for a, _ in VISTAS]
w, h = int(ims[0].width * ESCALA), int(ims[0].height * ESCALA)
topo = 110
folha = Image.new('RGB', (w * len(ims), topo + h), (245, 245, 245))
d = ImageDraw.Draw(folha)
d.text((20, 14), 'Etapa 5, passo 2: pose feita só com os controles', fill=(20, 20, 20), font=fonte(30))
d.text((20, 60), 'verde grande = alvo da mão ou do pé; verde pequeno = polo do cotovelo ou do joelho',
       fill=(60, 60, 60), font=fonte(20))
for i, (im, (_, r)) in enumerate(zip(ims, VISTAS)):
    folha.paste(im.resize((w, h)), (i * w, topo))
    d.text((i * w + 10, topo + 8), r, fill=(230, 230, 230), font=fonte(20))
folha.save(os.path.join(PASTA, 'folha-controles.png'))
