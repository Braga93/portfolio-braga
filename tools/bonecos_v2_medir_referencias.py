# B7 v2, Etapa B: mede as duas referências do Braga (vista de frente).
# Separa a figura do fundo marrom pela cor: o fundo e o chão são quentes
# (vermelho bem acima do azul); a roupa é cinza/preta neutra; pele e camisa
# são claras. Para cada linha da imagem guarda as bordas esquerda e direita
# da figura (só a parte ligada ao centro do corpo) e grava:
#   material/bonecos/v2/referencias/perfil-<figura>.json
#   material/bonecos/v2/referencias/perfil-<figura>.png  (máscara sobre a imagem, para conferir)
#   .venv-retrato/Scripts/python.exe -I tools/bonecos_v2_medir_referencias.py

import json
import os

from PIL import Image

RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PASTA = os.path.join(RAIZ, 'material', 'bonecos', 'v2', 'referencias')
FIGURAS = {'escolhido': 'ref-escolhido.webp', 'clone': 'ref-clone.jpg'}


def e_figura(r, g, b):
    quente = r - b
    luz = (r + g + b) / 3
    if luz > 105:  # pele, camisa, reflexo dos sapatos
        return True
    return quente < 9  # roupa neutra; o fundo e o chão têm r - b >= 10


def medir(figura, arquivo):
    im = Image.open(os.path.join(PASTA, arquivo)).convert('RGB')
    w, h = im.size
    px = im.load()
    mascara = [[e_figura(*px[x, y]) for x in range(w)] for y in range(h)]
    # Centro do corpo: a coluna com mais pixels de figura no meio da imagem.
    contagem = [sum(mascara[y][x] for y in range(h)) for x in range(w)]
    centro = max(range(w // 3, 2 * w // 3), key=lambda x: contagem[x])
    linhas = []
    for y in range(h):
        fila = mascara[y]
        # Todas as faixas da linha; junta faixas separadas por menos de 3 px.
        faixas, x = [], 0
        while x < w:
            if fila[x]:
                x0 = x
                while x < w and fila[x]:
                    x += 1
                if faixas and x0 - faixas[-1][1] < 3:
                    faixas[-1][1] = x
                else:
                    faixas.append([x0, x])
            x += 1
        faixas = [f for f in faixas if f[1] - f[0] >= 3]
        linhas.append(faixas)
    # Topo e base: primeira e última linha com faixa perto do centro.
    perto = [y for y, fs in enumerate(linhas) if any(f[0] - 40 <= centro <= f[1] + 40 for f in fs)]
    topo, base = min(perto), max(perto)
    dados = {'arquivo': arquivo, 'largura': w, 'altura': h, 'centro_x': centro, 'topo': topo, 'base': base,
             'linhas': {y: linhas[y] for y in range(topo, base + 1)}}
    json.dump(dados, open(os.path.join(PASTA, f'perfil-{figura}.json'), 'w'), indent=0)
    # Prévia: a máscara em verde sobre a imagem escurecida.
    previa = im.point(lambda v: v // 3)
    pp = previa.load()
    for y in range(topo, base + 1):
        for x0, x1 in linhas[y]:
            for x in range(x0, x1):
                r, g, b = px[x, y]
                pp[x, y] = (r // 2, min(255, g // 2 + 120), b // 2)
    for x in range(w):
        pp[x, topo] = pp[x, base] = (255, 0, 0)
    previa.save(os.path.join(PASTA, f'perfil-{figura}.png'))
    print(figura, 'centro', centro, 'topo', topo, 'base', base, 'altura px', base - topo)


if __name__ == '__main__':
    for figura, arquivo in FIGURAS.items():
        medir(figura, arquivo)
