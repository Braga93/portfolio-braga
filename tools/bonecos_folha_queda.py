# B7, etapa 5, passo 5: a folha do vídeo da queda do escolhido (um quadro por
# segundo, para ver que nada se repete).
#   .venv-retrato/Scripts/python.exe -I tools/bonecos_folha_queda.py
import os
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bonecos_folha_esqueleto import fonte  # noqa: E402

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PASTA = os.path.join(RAIZ, 'material', 'bonecos', 'etapa5')
LADO = 420
# O que o roteiro de bonecos_anima_escolhido.py dá em cada segundo.
NOTAS = {0: 'debatendo A', 1: 'mistura A → B', 2: 'debatendo B', 3: 'debatendo A', 4: 'debatendo B',
         5: 'mistura B → A', 6: 'debatendo A; o giro acelera', 7: 'giro chato', 9: 'giro chato, ~1 volta/s'}

ims = [Image.open(os.path.join(PASTA, f'queda-escolhido-{s:02d}s.png')).convert('RGB').crop((60, 40, 540, 520)).resize((LADO, LADO))
       for s in range(10)]
topo = 100
folha = Image.new('RGB', (LADO * 5, topo + LADO * 2), (245, 245, 245))
d = ImageDraw.Draw(folha)
d.text((20, 14), 'Etapa 5, passo 5: a queda do escolhido, um quadro por segundo (10 s)', fill=(20, 20, 20), font=fonte(30))
d.text((20, 58), 'poses do passo 3 + ruído + atraso por parte; o corpo gira sem controle e acelera até o giro chato. Pano: vento provisório.',
       fill=(60, 60, 60), font=fonte(20))
for s, im in enumerate(ims):
    x, y = (s % 5) * LADO, topo + (s // 5) * LADO
    folha.paste(im, (x, y))
    d.text((x + 10, y + 8), f'{s} s' + (f' · {NOTAS[s]}' if s in NOTAS else ''), fill=(235, 235, 235), font=fonte(20))
folha.save(os.path.join(PASTA, 'folha-queda-escolhido.png'))
