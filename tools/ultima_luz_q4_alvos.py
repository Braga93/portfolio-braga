"""Q4 refeita: as máscaras das imagens aprovadas, refeitas com ele onde ele está
hoje (o teste de beleza, item B8). A Q1 (tools/ultima_luz_q1_montar.py, QUADROS)
e o clarão de 0,80 (tools/queda_clarao_montar.py, SILHUETAS) põem as mesmas
silhuetas da F2c em volta dele; aqui elas vão para a posição e o giro de hoje,
com as mesmas distâncias e ângulos em relação a ele.

  python3 ultima_luz_q4_alvos.py pasta_silhuetas saida_dir
Sai: alvo-0450.png, alvo-0650.png, alvo-0800.png, alvo-0850.png (1920 × 1080,
branco onde a imagem aprovada é preta) e alvos.json (as posições usadas).
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

SIL, SAIDA = sys.argv[1], sys.argv[2]
W, H = 1920, 1080
META = json.load(open(os.path.join(SIL, 'silhuetas.json')))
_c = {}

# Onde ele está hoje e o giro das figuras (node: queda-coreografia.js, alturaDele e giroDaRua).
ELE = {0.45: ((953, 505), 11.5), 0.65: ((970, 554), 36.5), 0.80: ((974, 550), 54.4), 0.85: ((975, 549), 58.8)}

# Da Q1 (tools/ultima_luz_q1_montar.py): a silhueta, o ponto dela, a distância
# dele (px) e o ângulo a partir do "acima dele" (graus), px por metro e giro a mais.
Q1 = {
    0.45: [dict(s='alcance', ponto='dedo2', dist=190, ang=-18, pxm=420, giro=10)],
    0.65: [dict(s='corpo', ponto='cabeca', dist=520, ang=30, pxm=300, giro=-10),
           dict(s='alcance', ponto='dedo2', dist=95, ang=-10, pxm=520, giro=6),
           dict(s='gancho', ponto='dedo2', dist=150, ang=30, pxm=470, giro=-24),
           dict(s='garra', ponto='dedo2', dist=170, ang=-46, pxm=440, giro=30)],
    0.85: [dict(s='corpo', ponto='cabeca', dist=700, ang=8, pxm=420, giro=-6),
           dict(s='gancho', ponto='dedo2', dist=60, ang=62, pxm=760, giro=-40),
           dict(s='alcance', ponto='dedo1', dist=80, ang=-70, pxm=700, giro=52),
           dict(s='garra', ponto='palma', dist=-40, ang=-6, pxm=1000, giro=6)],
}
# Do clarão de 0,80 (tools/queda_clarao_montar.py): ele em (1110, 646), giro 56.
F2C_ELE, F2C_GIRO = (1110, 646), 56.0
F2C = [
    dict(unidade='corpo', ponto='cabeca', em=(170, 250), rumo=33, px_m=2800, eixo=('bacia', 'cabeca')),
    dict(unidade='corpo', ponto='cabeca', em=(155, 840), rumo=-12, px_m=2600, eixo=('bacia', 'cabeca'), espelho=True),
    dict(unidade='alcance', ponto='palma', em=(570, 640), rumo=8, px_m=2200, espelho=True),
    dict(unidade='gancho', ponto='palma', em=(500, 960), rumo=-24, px_m=2000, espelho=True),
    dict(unidade='garra', ponto='palma', em=(1127, 657), rumo=90 - F2C_GIRO, px_m=3600),
]


def silhueta(nome):
    if nome not in _c:
        a = np.asarray(Image.open(os.path.join(SIL, META[nome]['arquivo'])))[..., 3].astype(np.float32) / 255
        _c[nome] = a
    return _c[nome], META[nome]


def pousar(nome, ponto, destino, angulo, escala, espelho=False):
    """Como ultima_luz_q1_montar.pousar: a silhueta girada 'angulo' (radianos, na
    tela, horário) e escalada, com o ponto dela no destino."""
    a, meta = silhueta(nome)
    if espelho:
        a = a[:, ::-1]
    s = escala / meta['px_por_metro']
    ax, ay = meta['pontos'][ponto]
    if espelho:
        ax = a.shape[1] - ax
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx, dy = xx - destino[0], yy - destino[1]
    c, sn = math.cos(-angulo), math.sin(-angulo)
    u = (c * dx - sn * dy) / s + ax
    v = (sn * dx + c * dy) / s + ay
    return ndimage.map_coordinates(a, [v, u], order=1, cval=0.0)


def q1(p):
    (sx, sy), giro = ELE[p]
    g = math.radians(giro)
    occ = np.zeros((H, W), np.float32)
    usados = []
    for m in Q1[p]:
        a = g + math.radians(m['ang'])
        cima = np.array([-math.sin(a), -math.cos(a)])
        destino = np.array([sx, sy]) + cima * m['dist']
        angulo = math.pi - a + math.radians(m['giro'])
        occ = np.maximum(occ, pousar(m['s'], m['ponto'], destino, angulo, m['pxm']))
        usados.append(dict(m, destino=[round(float(destino[0]), 1), round(float(destino[1]), 1)],
                           angulo_graus=round(math.degrees(angulo), 2)))
    return occ, usados


def f2c(p):
    (sx, sy), giro = ELE[p]
    d = math.radians(giro - F2C_GIRO)  # quanto o quadro gira a mais hoje (anti-horário na tela)
    occ = np.zeros((H, W), np.float32)
    usados = []
    for s in F2C:
        ox, oy = s['em'][0] - F2C_ELE[0], s['em'][1] - F2C_ELE[1]
        nx, ny = ox * math.cos(d) + oy * math.sin(d), -ox * math.sin(d) + oy * math.cos(d)
        em = (sx + nx, sy + ny)
        rumo = s['rumo'] - math.degrees(d)
        meta = META[s['unidade']]
        pts = {k: np.array(v, float) for k, v in meta['pontos'].items()}
        if s.get('espelho'):
            larg = meta['largura']
            for k in pts:
                pts[k][0] = larg - pts[k][0]
        e0, e1 = s.get('eixo', ('punho', 'palma'))
        v = pts[e1] - pts[e0]
        # A silhueta gira até o eixo dela apontar para 'rumo' (graus, 0 à direita, 90 para baixo).
        angulo = math.radians(rumo) - math.atan2(v[1], v[0])
        occ = np.maximum(occ, pousar(s['unidade'], s['ponto'], em, angulo, s['px_m'], s.get('espelho', False)))
        usados.append(dict(s, em_hoje=[round(em[0], 1), round(em[1], 1)], rumo_hoje=round(rumo, 2),
                           angulo_graus=round(math.degrees(angulo), 2)))
    return occ, usados


if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    todos = {}
    for p, f in ((0.45, q1), (0.65, q1), (0.80, f2c), (0.85, q1)):
        occ, usados = f(p)
        Image.fromarray(((occ > 0.5) * 255).astype(np.uint8)).save(os.path.join(SAIDA, f'alvo-{round(p * 1000):04d}.png'))
        todos[f'{p:.2f}'] = {'ele': ELE[p][0], 'giro': ELE[p][1], 'elementos': usados}
        print(p, 'cobre', round(float((occ > 0.5).mean()) * 100, 1), '%')
    json.dump(todos, open(os.path.join(SAIDA, 'alvos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
