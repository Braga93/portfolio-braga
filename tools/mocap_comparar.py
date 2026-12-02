# Compara a rapidez da mão nos alcances medidos no CMU (120 fps) com o gesto
# do conceito (herói, 30 fps, curvas finas da mesa): um gráfico só, curvas
# alinhadas no início do movimento.
#   python -I -X utf8 tools/mocap_comparar.py <saida.png> <medidas.json> <rotulo>=<curvas.json> ...
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mocap_medir import F, FG, Grafico  # noqa: E402

ESCOLHIDOS = [('144_22', 'l', 9, 'CMU 144_22 alcance 9 (só o braço)', (30, 60, 200)),
              ('13_10', 'l', 3, 'CMU 13_10 alcance 3 (para cima, com o corpo)', (0, 140, 90)),
              ('144_24', 'r', 21, 'CMU 144_24 alcance 21 (afundo do corpo todo)', (120, 60, 160))]
CORES_CONCEITO = [(220, 120, 0), (200, 0, 0), (0, 0, 0), (90, 90, 90)]


def rapidez_conceito(caminho):
    d = json.load(open(caminho, encoding='utf-8'))
    p = np.array(d['curvas']['heroi']['Palm.R_024'])
    s = np.linalg.norm(np.gradient(p, axis=0) * 30, axis=1)
    pk = int(s.argmax())
    a = pk
    while a > 0 and s[a - 1] <= s[a]:  # volta até o vale antes do pico: o início do disparo
        a -= 1
    ini = max(0, a - 5)
    return (np.arange(ini, len(s)) - a) / 30 * 1000, s[ini:]


def main():
    saida, medidas = sys.argv[1], json.load(open(sys.argv[2], encoding='utf-8'))
    img = Image.new('RGB', (1400, 620), 'white')
    d = ImageDraw.Draw(img)
    d.text((10, 8), 'Rapidez da mão (m/s) contra o tempo desde o início do movimento (ms): capturas reais × gesto do conceito',
           fill='black', font=FG)
    curvas = []
    for trilha, lado, n, rotulo, cor in ESCOLHIDOS:
        ev = next(e for e in medidas if e['trilha'] == trilha and e['lado'] == lado and e['evento'] == n)
        s = np.array(ev['rapidez_120'])
        t = (np.arange(len(s)) - ev['rapidez_120_inicio']) / 120 * 1000
        curvas.append((t, s, rotulo, cor))
    for par, cor in zip(sys.argv[3:], CORES_CONCEITO):
        rotulo, caminho = par.split('=', 1)
        t, s = rapidez_conceito(caminho)
        curvas.append((t, s, rotulo, cor))
    tmax = 1300
    g = Grafico(img, (10, 40, 1390, 560), np.array([-150, tmax]), [s for _, s, _, _ in curvas], '', 'm/s')
    for x in range(0, tmax + 1, 100):
        g.marca(x, (225, 225, 225))
        d.text((g.px(x) - 10, 562), str(x), fill=(120, 120, 120), font=F)
    g.marca(0, (0, 150, 0), 'início')
    for t, s, rotulo, cor in curvas:
        m = t <= tmax
        g.linha(t[m], s[m], cor, 3)
    y = 50
    for _, _, rotulo, cor in curvas:
        d.rectangle((1050, y, 1070, y + 12), fill=cor)
        d.text((1078, y - 2), rotulo, fill='black', font=F)
        y += 20
    d.text((10, 590), 'capturas do CMU: 1,3 a 2,7 m/s no pico, 0,55 a 1,2 s de movimento; curvas do conceito medidas pela mesa a 30 fps', fill=(80, 80, 80), font=F)
    img.save(saida)
    print('PNG', saida)


if __name__ == '__main__':
    main()
