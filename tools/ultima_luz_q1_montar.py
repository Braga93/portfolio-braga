"""A última luz, Q1 (docs/portfolio/queda/A última luz.md): as três imagens paradas e a prancha.

Método da F2c (a colagem aprovada), com a luz dele no lugar do clarão:
- o fundo é a captura real do site (tools/ultima_luz_q1_capturar.py, com a deriva
  dos blocos desligada numa cópia local, para alinhar com o Blender);
- a cidade vai para o escuro: só a luz dele age;
- a luz dele nas fachadas vem do Blender (tools/ultima_luz_q1_cena.py: a cidade
  reconstruída pela conta de src/render/cidade/cidade.js), sem a massa;
- as mãos são as silhuetas da F2c (tools/queda_clarao.py), em contraluz;
- a sombra delas e os raios são feitos na tela, a partir da posição dele (luz
  volumétrica em espaço de tela), a técnica que o site pode usar.

Resultado da rodada 1 (2026-12-06): a sombra da massa gravada projetada nas
fachadas não se lê com a câmera do site (as fachadas ficam quase paralelas ao
olhar, e a massa vira um tufo). Esta montagem é a direção em contraluz.

Rodar: python tools/ultima_luz_q1_montar.py   (precisa de numpy, scipy, Pillow e OpenEXR)
Entra: material/queda/ultima-luz/q1/q1-fundo-0XX.png e q1-0XX-semmassa-luz.exr,
       material/queda/clarao/silhuetas/, material/queda/clarao/site-hero.png e site-corredor.png,
       testes/queda/clarao-080.png
Sai:   testes/queda/ultima-luz-q1-045.png, -065.png, -085.png e ultima-luz-q1-prancha.png
"""
import json
import math
import os
import sys

import numpy as np
import OpenEXR
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
Q1 = os.path.join(RAIZ, 'material', 'queda', 'ultima-luz', 'q1')
CAPTURAS = Q1
PASSES = Q1
SILHUETAS = os.path.join(RAIZ, 'material', 'queda', 'clarao', 'silhuetas')
SAIDA = os.path.join(RAIZ, 'testes', 'queda')


def ler(caminho):
    with OpenEXR.File(caminho) as f:
        canais = f.channels()
        for nome in ('RGBA', 'RGB'):
            if nome in canais:
                return np.asarray(canais[nome].pixels, dtype=np.float32)
        return np.stack([np.asarray(canais[n].pixels, dtype=np.float32) for n in ('R', 'G', 'B') if n in canais], -1)

VERDE = np.array([0, 214, 57]) / 255
TV = math.tan(math.radians(60.655) / 2)

# Onde ele fica na tela (do Blender: lugar_dele(v), projetado) e o giro das figuras.
ELE = {'045': (988, 682, 11.5), '065': (1046, 655, 36.4), '085': (1083, 615, 57.6)}

# Cada mão: a silhueta, o ponto dela que vai no lugar, onde (distância dele em px
# e ângulo a partir do "acima dele"), a escala (px por metro) e um giro a mais.
QUADROS = {
    '045': dict(
        maos=[dict(s='alcance', ponto='dedo2', dist=190, ang=-18, pxm=420, giro=10)],
        luz=0.75, nevoa=0.9, cidade=0.03, raios=0.6,
    ),
    '065': dict(
        maos=[
            dict(s='corpo', ponto='cabeca', dist=520, ang=30, pxm=300, giro=-10),
            dict(s='alcance', ponto='dedo2', dist=95, ang=-10, pxm=520, giro=6),
            dict(s='gancho', ponto='dedo2', dist=150, ang=30, pxm=470, giro=-24),
            dict(s='garra', ponto='dedo2', dist=170, ang=-46, pxm=440, giro=30),
        ],
        luz=0.9, nevoa=0.9, cidade=0.028, raios=0.9,
    ),
    '085': dict(
        maos=[
            dict(s='corpo', ponto='cabeca', dist=700, ang=8, pxm=420, giro=-6),
            dict(s='gancho', ponto='dedo2', dist=60, ang=62, pxm=760, giro=-40),
            dict(s='alcance', ponto='dedo1', dist=80, ang=-70, pxm=700, giro=52),
            dict(s='garra', ponto='palma', dist=-40, ang=-6, pxm=1000, giro=6),
        ],
        luz=0.7, nevoa=0.9, cidade=0.02, raios=1.6,
    ),
}


def srgb_para_linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def linear_para_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055)


def zoom(a, w, h):
    if a.shape[:2] == (h, w):
        return a
    return ndimage.zoom(a, (h / a.shape[0], w / a.shape[1]), order=1)


_SIL = {}


def silhueta(nome):
    if nome not in _SIL:
        meta = json.load(open(f'{SILHUETAS}/silhuetas.json'))[nome]
        a = np.asarray(Image.open(f'{SILHUETAS}/{meta["arquivo"]}'))[..., 3].astype(np.float32) / 255
        _SIL[nome] = (a, meta)
    return _SIL[nome]


def pousar(nome, ponto, destino, angulo, escala, w, h):
    """A silhueta girada (ângulo em radianos, na tela) e escalada, com o ponto dela no destino."""
    a, meta = silhueta(nome)
    s = escala / meta['px_por_metro']
    ax, ay = meta['pontos'][ponto]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx, dy = xx - destino[0], yy - destino[1]
    c, sn = math.cos(-angulo), math.sin(-angulo)
    u = (c * dx - sn * dy) / s + ax
    v = (sn * dx + c * dy) / s + ay
    return ndimage.map_coordinates(a, [v, u], order=1, cval=0.0)


def visibilidade(occ, S, alfa=0.35, passos=96, alcance=None):
    """Quanto da luz dele chega a cada pixel na tela: a integral da oclusão no
    segmento do pixel até ele (absorção). Com alcance, só conta a oclusão a até
    alcance px dele: as mãos perto dele (perto da luz, em 3D) tiram a luz das
    paredes; as que estão perto da câmera só escurecem a névoa."""
    h, w = occ.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx, dy = S[0] - xx, S[1] - yy
    comp = np.sqrt(dx * dx + dy * dy)
    soma = np.zeros_like(occ)
    for i in range(1, passos + 1):
        t = i / passos
        o = ndimage.map_coordinates(occ, [yy + dy * t, xx + dx * t], order=1, cval=0.0)
        if alcance is not None:
            o = o * ((1 - t) * comp < alcance)
        soma += o
    return np.exp(-alfa * soma / passos * comp)


def raios(fonte, S, passos=120, decai=0.985):
    """Os raios de luz: cada pixel soma a luz do caminho até ele (o desfoque radial
    da luz volumétrica em espaço de tela)."""
    h, w = fonte.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx, dy = S[0] - xx, S[1] - yy
    soma = np.zeros_like(fonte)
    peso, total = 1.0, 0.0
    for i in range(passos):
        t = i / passos
        soma += peso * ndimage.map_coordinates(fonte, [yy + dy * t, xx + dx * t], order=1, cval=0.0)
        total += peso
        peso *= decai
    return soma / total


def montar(nome, meia=False):
    q = QUADROS[nome]
    cap = srgb_para_linear(np.asarray(Image.open(f'{CAPTURAS}/q1-fundo-{nome}.png').convert('RGB')).astype(np.float32) / 255)
    if meia:
        cap = np.stack([ndimage.zoom(cap[..., i], 0.5, order=1) for i in range(3)], -1)
    h, w = cap.shape[:2]
    k = w / 1920
    sx, sy, giro = ELE[nome]
    S = (sx * k, sy * k)
    g = math.radians(giro)

    # A luz dele nas fachadas (Blender, sem a massa) e a textura da captura.
    luz = zoom(ler(f'{PASSES}/q1-{nome}-semmassa-luz.exr')[..., :3].mean(-1), w, h)
    luma = cap @ np.array([0.2126, 0.7152, 0.0722])
    textura = np.clip(luma / (ndimage.gaussian_filter(luma, 12 * k) + 1e-3), 0.4, 1.8)
    # Fontes claras da captura que não são ele (o brilho branco de uma janela, por exemplo): fora.
    clarao_branco = ndimage.gaussian_filter((luma > 0.35).astype(np.float32), 6 * k)
    textura = textura * (1 - clarao_branco) + clarao_branco * 0.5
    local = ndimage.uniform_filter(luma, int(25 * k) | 1)
    janelas = np.clip((luma - local * 1.6) / 0.15, 0, 1) * np.clip((0.45 - luma) / 0.15, 0, 1)
    sat = cap[..., 1] - np.maximum(cap[..., 0], cap[..., 2])
    sat_rel = sat / (cap[..., 1] + 1e-4)
    ele = np.clip((sat_rel - 0.45) / 0.25, 0, 1) * np.clip((cap[..., 1] - 0.15) / 0.3, 0, 1)
    ele = ndimage.gaussian_filter(ele, 2 * k)
    yy0, xx0 = np.mgrid[0:h, 0:w].astype(np.float32)
    ele = ele / (1 + (np.hypot(xx0 - S[0], yy0 - S[1]) / (90 * k)) ** 4)
    # O corpo dele (o verde quase branco do atlas): o que é muito claro bem perto dele.
    corpo_dele = np.clip((luma - 0.35) / 0.2, 0, 1) / (1 + (np.hypot(xx0 - S[0], yy0 - S[1]) / (45 * k)) ** 6)
    ele = np.maximum(ele, ndimage.gaussian_filter(corpo_dele, 1.0 * k))

    # As mãos.
    occ = np.zeros((h, w), np.float32)
    for m in q['maos']:
        # "acima dele" na tela, girado com as figuras; ang abre para os lados.
        a = g + math.radians(m['ang'])
        cima = np.array([-math.sin(a), -math.cos(a)])
        destino = np.array(S) + cima * m['dist'] * k
        # A silhueta tem a mão no alto e o corpo embaixo: o corpo vai para longe dele.
        angulo = math.pi - a + math.radians(m['giro'])
        occ = np.maximum(occ, pousar(m['s'], m['ponto'], destino, angulo, m['pxm'] * k, w, h))

    V_nevoa = visibilidade(occ, S, alfa=0.06)
    V_parede = visibilidade(occ, S, alfa=0.5, alcance=140 * k)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.hypot(xx - S[0], yy - S[1]) / k
    nevoa = (0.6 / (1 + (r / 60) ** 2) + 0.035 / (1 + (r / 200) ** 2)) * q['nevoa']
    nucleo = (1 / (1 + (r / 28) ** 2)) * (1 - occ)
    feixes = raios(nucleo, S) * q['raios'] / (1 + (r / 170) ** 2)

    # A cidade no escuro: a névoa clara do céu também desce (sem estourar).
    mancha = ndimage.gaussian_filter(ndimage.binary_dilation((luma > 0.8) & (cap.min(-1) > 0.75 * cap.max(-1)), iterations=int(38 * k)).astype(np.float32), 8 * k)
    mancha = mancha * (np.hypot(xx0 - S[0], yy0 - S[1]) > 160 * k)
    fora = 1 - mancha
    cap_cheia = np.stack([ndimage.gaussian_filter(cap[..., i] * fora, 40 * k) for i in range(3)], -1) / (ndimage.gaussian_filter(fora, 40 * k)[..., None] + 1e-4)
    cap = cap * fora[..., None] + cap_cheia * mancha[..., None]
    luma = cap @ np.array([0.2126, 0.7152, 0.0722])
    base = cap * q['cidade'] / (1 + 10 * luma[..., None]) * (1 - janelas[..., None]) + cap * 0.22 * janelas[..., None] / (1 + 4 * luma[..., None])
    pintada = (np.clip(luz / 0.4, 0, None) ** 2.2 * 0.4)[..., None] * 0.65 * q['luz'] * textura[..., None] * VERDE
    acesa = nevoa[..., None] * VERDE
    saida = base + pintada * V_parede[..., None] + acesa * V_nevoa[..., None] + feixes[..., None] * VERDE
    # Ele, onde não está coberto.
    saida = saida + cap * ele[..., None] * (1 - occ[..., None]) * 0.9

    # As mãos: pretas, com o fio verde na borda que olha para ele.
    gy, gx = np.gradient(ndimage.gaussian_filter(occ, 0.8 * k))
    n = np.hypot(gx, gy) + 1e-6
    para_ele = ((S[0] - xx) * (-gx) + (S[1] - yy) * (-gy)) / (n * (np.hypot(S[0] - xx, S[1] - yy) + 1e-3))
    borda = np.clip(n * 2.0 / k, 0, 1) * np.clip(para_ele, 0, 1) * np.clip((nevoa + feixes) * 1.6, 0, 1)
    saida = saida * (1 - occ[..., None]) + (borda * 0.55)[..., None] * VERDE
    # Sem estourar para o ciano: o que passa de 1 encolhe inteiro, mantendo o tom.
    pico = np.maximum(saida.max(-1, keepdims=True), 1e-6)
    saida = saida * np.where(pico > 0.8, (0.8 + (1 - np.exp(-(pico - 0.8) / 0.2)) * 0.2) / pico, 1.0)

    srgb = linear_para_srgb(saida)
    rng = np.random.default_rng(7)
    srgb = srgb + rng.normal(0, 0.016, srgb.shape[:2])[..., None]
    img = Image.fromarray((np.clip(srgb, 0, 1) * 255).astype(np.uint8))
    return img, float(occ.mean())



def prancha():
    W, H, M = 960, 540, 32
    try:
        fonte = ImageFont.truetype('arial.ttf', 22)
    except OSError:
        fonte = ImageFont.load_default()
    clarao = os.path.join(RAIZ, 'material', 'queda', 'clarao')
    linhas = [
        [('0,45 · a primeira mão chega na luz', f'{SAIDA}/ultima-luz-q1-045.png'), ('0,65 · o cerco', f'{SAIDA}/ultima-luz-q1-065.png'), ('0,85 · o apagar', f'{SAIDA}/ultima-luz-q1-085.png')],
        [('0,80 · o clarão aprovado (F2c)', f'{SAIDA}/clarao-080.png'), ('hero (site)', f'{clarao}/site-hero.png'), ('corredor (site)', f'{clarao}/site-corredor.png')],
    ]
    p = Image.new('RGB', (3 * W + 4 * M, 2 * (H + 40) + 3 * M), (12, 12, 12))
    d = ImageDraw.Draw(p)
    for i, linha in enumerate(linhas):
        for j, (rotulo, caminho) in enumerate(linha):
            x, y = M + j * (W + M), M + i * (H + 40 + M)
            p.paste(Image.open(caminho).convert('RGB').resize((W, H), Image.LANCZOS), (x, y + 40))
            d.text((x, y + 8), rotulo, fill=(220, 220, 220), font=fonte)
    p.save(f'{SAIDA}/ultima-luz-q1-prancha.png')


if __name__ == '__main__':
    for nome in [a for a in sys.argv[1:] if not a.startswith('--')] or ['045', '065', '085']:
        img, cob = montar(nome)
        img.save(f'{SAIDA}/ultima-luz-q1-{nome}.png')
        print(nome, img.size, f'massa cobre {cob * 100:.1f}%')
    prancha()
