# Pílulas: o mapa dos vincos da mão do gigante, para o site (public/pilulas/vincos.webp). Lê o relevo que
# tools/gigante_assar.py mediu na mão escaneada aprovada (material/pilulas/modelo/vincos.npy) e guarda só
# o que é cavado: no vermelho, os vincos finos (as linhas da palma e das juntas); no verde, as covas
# largas. Fora da mão, a cor da borda continua, para a textura reduzida não puxar preto.
#
# Rodar:  .venv-retrato/Scripts/python.exe -I tools/gigante_vincos.py
import os

import cv2
import numpy as np
from PIL import Image

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ENTRADA = os.path.join(RAIZ, 'material', 'pilulas', 'modelo', 'vincos.npy')
SAIDA = os.path.join(RAIZ, 'public', 'pilulas', 'vincos.webp')

mapa = np.load(ENTRADA)[::-1]                  # a textura do glTF começa no alto
tem = ~np.isnan(mapa[..., 0])
mapa = np.nan_to_num(mapa)
dentro = tem.astype(np.float32)
perto = np.clip((3.2 - mapa[..., 3]) / 1.2, 0, 1)   # longe da mão aprovada, o relevo não vale
borra = lambda x, s: cv2.GaussianBlur(x.astype(np.float32), (0, 0), s)


def cavado(altura, limite_mm, largura):
    fundo = np.clip(-altura, 0, limite_mm) / limite_mm * perto * dentro
    return np.clip(borra(fundo, largura) / np.maximum(borra(dentro, largura), 0.05), 0, 1)


img = np.stack([cavado(mapa[..., 0], 0.35, 1.6), cavado(mapa[..., 1] * 0.6 + mapa[..., 2] * 0.4, 1.1, 3)], -1).astype(np.float32)
cheio = dentro.copy()
for _ in range(10):                            # a borda, dez pontos para fora
    soma, peso = cv2.blur(img * cheio[..., None], (3, 3)), cv2.blur(cheio, (3, 3))
    novo = (peso > 0) & (cheio == 0)
    img[novo] = (soma / np.maximum(peso, 1e-6)[..., None])[novo]
    cheio[novo] = 1
rgb = np.zeros((*cheio.shape, 3), np.uint8)
rgb[..., :2] = np.round(img * 255)
Image.fromarray(rgb).save(SAIDA, quality=88, method=6)
print('vincos:', os.path.normpath(SAIDA), f'{os.path.getsize(SAIDA) / 1024:.0f} KB', 'média', img[tem].mean(0).round(3))
