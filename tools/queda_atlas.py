# Queda (B7): o atlas do escolhido. Junta os quadros dele numa grade de células
# de 192 px e escreve o verbete "escolhido" do JSON que o site lê
# (src/render/scenes/queda.js).
#
#   .venv-retrato/Scripts/python.exe -I tools/queda_atlas.py
#
# F3 do plano (docs/portfolio/queda/Plano da queda.md, "F3 · Um clarão no site"): dois
# quadros parados, as poses da F1 que tools/queda_poses.py renderizou
# (material/queda/animatic/poses, 544 px a 160 px por metro; A é a silhueta):
# 'desfalecido-a', fora dos clarões, e 'quase', a pose dele na imagem aprovada
# do clarão de 0,80. O movimento (o flutuando, de tools/queda_quadros.py) entra
# na F5, nesta mesma grade: 21 × 3 células cabem em 4032 × 576 px.
#
# O atlas guarda só a forma: a silhueta, no alfa (repetida nos três canais de
# cor, para o arquivo se ver num visualizador). No site a cor dele é uma só, a
# luz verde, então não existe cor de textura para vazar na borda: é o halo que
# o plano manda conferir. A redução de 544 para 192 px é feita só na silhueta.
# WebP sem perda e com "exact" (o codificador não mexe em nenhum pixel); o
# script relê o arquivo e confere.
#
# O atlas dos clones (o nado da F2) saiu do site e ficou na tag
# queda-f2b-suspensa, com a versão deste script que o montava.
#
# Sai: public/queda/escolhido.webp, o verbete "escolhido" de
#      public/queda/quadros.json e material/queda/quadros/folha-escolhido.png
#      (as células ampliadas 3×, na luz dele sobre o escuro, para conferir).

import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # o console do Windows não é UTF-8
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
POSES = os.path.join(RAIZ, 'material', 'queda', 'animatic', 'poses')
PUBLICO = os.path.join(RAIZ, 'public', 'queda')
FOLHA = os.path.join(RAIZ, 'material', 'queda', 'quadros', 'folha-escolhido.png')

CELULA = 192
PX_POR_METRO_POSE = 160  # como saem de queda_poses.py
ANEL = 2  # a borda de cada célula que precisa ficar vazia (px)
# Os quadros, na ordem das células: o nome que o site usa e a pose da F1.
QUADROS = [('desfalecido-a', 'esc-desfalecido-a'), ('quase', 'esc-quase')]
COLUNAS, LINHAS = len(QUADROS), 1

# Só para a folha de conferência: o verde do código e o escuro da paleta "chuva".
VERDE = np.array([0, 214, 57]) / 255
SOMBRA = np.array([3, 6, 4]) / 255


def principal():
    atlas = np.zeros((LINHAS * CELULA, COLUNAS * CELULA, 4), dtype=np.uint8)
    lugares = {}
    metros = None
    for k, (nome, pose) in enumerate(QUADROS):
        im = Image.open(os.path.join(POSES, pose + '.png')).convert('RGBA')
        assert im.width == im.height, 'a pose precisa ser quadrada'
        lado = im.width / PX_POR_METRO_POSE
        assert metros in (None, lado), 'as poses precisam ter o mesmo tamanho'
        metros = lado
        a8 = np.asarray(im.getchannel('A').resize((CELULA, CELULA), Image.LANCZOS))
        anel = np.concatenate([a8[:ANEL].ravel(), a8[-ANEL:].ravel(), a8[:, :ANEL].ravel(), a8[:, -ANEL:].ravel()])
        if anel.any():
            print(f'AVISO {nome}: a silhueta encosta na borda da célula ({int((anel > 0).sum())} pixels)')
        linhas = np.where(a8.any(axis=1))[0]
        colunas = np.where(a8.any(axis=0))[0]
        sobra = (colunas[0], CELULA - 1 - colunas[-1], linhas[0], CELULA - 1 - linhas[-1])
        print(f'QUADRO {k} {nome}: margem (esquerda, direita, cima, baixo) = {tuple(int(x) for x in sobra)} px')
        x0, y0 = (k % COLUNAS) * CELULA, (k // COLUNAS) * CELULA
        atlas[y0:y0 + CELULA, x0:x0 + CELULA] = np.dstack([a8, a8, a8, a8])
        lugares[nome] = k

    os.makedirs(PUBLICO, exist_ok=True)
    caminho = os.path.join(PUBLICO, 'escolhido.webp')
    Image.fromarray(atlas, 'RGBA').save(caminho, 'WEBP', lossless=True, exact=True, quality=100, method=6)
    relido = np.asarray(Image.open(caminho).convert('RGBA'))
    if not np.array_equal(relido, atlas):
        raise SystemExit(f'ERRO o WebP relido difere do atlas em {int((relido != atlas).any(axis=2).sum())} pixels')
    print(f'ATLAS {caminho}  {atlas.shape[1]} × {atlas.shape[0]}  {os.path.getsize(caminho) / 1024:.1f} KB (relido igual)')

    # O JSON: a grade, o lado da célula em metros (a âncora, o abdômen, é o meio
    # dela) e o lugar de cada quadro.
    caminho_json = os.path.join(PUBLICO, 'quadros.json')
    dados = {}
    if os.path.exists(caminho_json):
        with open(caminho_json, encoding='utf-8') as arq:
            dados = json.load(arq)
    dados['escolhido'] = {'arquivo': 'escolhido.webp', 'largura': atlas.shape[1], 'altura': atlas.shape[0],
                          'celula': CELULA, 'colunas': COLUNAS, 'linhas': LINHAS, 'metros': metros, 'quadros': lugares}
    with open(caminho_json, 'w', encoding='utf-8') as arq:
        json.dump(dados, arq, indent=2, ensure_ascii=False)
        arq.write('\n')
    print('JSON', caminho_json)

    # Folha de conferência: as células na luz dele sobre o escuro, ampliadas 3×
    # sem suavizar.
    vezes = 3
    folha = Image.new('RGB', (COLUNAS * CELULA * vezes, LINHAS * CELULA * vezes))
    escrita = ImageDraw.Draw(folha)
    for nome, k in lugares.items():
        x0, y0 = (k % COLUNAS) * CELULA, (k // COLUNAS) * CELULA
        a = atlas[y0:y0 + CELULA, x0:x0 + CELULA, 3].astype(np.float64)[..., None] / 255
        cor = SOMBRA * (1 - a) + VERDE * a
        cel = Image.fromarray(np.uint8(np.clip(cor, 0, 1) * 255 + 0.5)).resize((CELULA * vezes, CELULA * vezes), Image.NEAREST)
        folha.paste(cel, (x0 * vezes, y0 * vezes))
        escrita.text((x0 * vezes + 8, y0 * vezes + 6), f'{k} {nome}', fill=(150, 190, 160))
    os.makedirs(os.path.dirname(FOLHA), exist_ok=True)
    folha.save(FOLHA)
    print('FOLHA', FOLHA)


if __name__ == '__main__':
    principal()
