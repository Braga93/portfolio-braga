# Queda (B7), F2: o atlas dos clones. Junta os quadros que
# tools/queda_quadros.py renderiza (640 px, RGBA: G o clone, B a luz de trás,
# A a silhueta) numa grade de células de 160 px e escreve o JSON que o site lê
# (src/render/scenes/queda.js). Nesta etapa, só o nado.
#
#   .venv-retrato/Scripts/python.exe -I tools/queda_atlas.py [--borrao]
#
# O atlas guarda a luz de trás já multiplicada pelo alfa (cinza = B × A nos
# três canais, A no alfa). Assim a redução de 640 para 160 px, os mipmaps e o
# filtro linear do site fazem a média certa na borda, sem halo claro nem
# escuro: a cor que fica debaixo do transparente não entra na conta. O shader
# divide pelo alfa de volta. WebP sem perda e com "exact" (o codificador não
# mexe no RGB de nenhum pixel); o script relê o arquivo e confere.
#
# A grade é a da decisão de 2026-12-02: 25 × 3 células de 160 px, 4000 × 480,
# com lugar para as 68 células do plano; o nado ocupa as 24 primeiras.
#
# Sai: public/queda/clones.webp (com --borrao, clones-borrao.webp, na mesma
#      grade), public/queda/quadros.json, material/queda/quadros/folha-nado.png
#      (as células na paleta do site, ampliadas 2×, para conferir) e
#      testes/queda/nado/nado-cor.webp (os quadros pintados, para a página de
#      revisão testes/queda/nado.html, que abre direto no navegador).

import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # o console do Windows não é UTF-8
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
BORRAO = '--borrao' in sys.argv[1:]
SUFIXO = '-borrao' if BORRAO else ''
QUADROS = os.path.join(RAIZ, 'material', 'queda', 'quadros', 'nado' + SUFIXO)
PUBLICO = os.path.join(RAIZ, 'public', 'queda')
TESTE = os.path.join(RAIZ, 'testes', 'queda', 'nado')

CELULA = 160
COLUNAS, LINHAS = 25, 3
ANEL = 2  # a borda de cada célula que precisa ficar vazia (px)

# Cores (src/data/cores.js, paleta "chuva"), em sRGB de 0 a 1, e a conta do
# animatic da F1 (tools/queda_animatic.py), que o site repete.
SOMBRA = np.array([3, 6, 4]) / 255
RECORTE = np.array([111, 154, 126]) / 255
PICO = np.array([232, 255, 240]) / 255
CLONE = SOMBRA + (RECORTE - SOMBRA) * 0.12
LUZ_DE_TRAS = 0.55
# Fundos medidos nas capturas da F1 em 0,30 (material/queda/animatic/fundos):
# a névoa no meio da tela e os prédios.
NEVOA = np.array([104, 167, 126]) / 255
PREDIOS = np.array([35, 69, 43]) / 255


def ler_quadros():
    with open(os.path.join(QUADROS, 'nado.json'), encoding='utf-8') as arq:
        info = json.load(arq)
    quadros = []
    for k in range(info['quadros']):
        im = np.asarray(Image.open(os.path.join(QUADROS, f'nado-{k:02d}.png')).convert('RGBA'), dtype=np.float64) / 255
        quadros.append(im)
    return info, quadros


def reduzir(im, vezes):
    """Média em caixa de vezes × vezes, com a luz de trás multiplicada pelo
    alfa: devolve (B × A, A)."""
    a = im[..., 3]
    b = im[..., 2] * a
    lado = im.shape[0] // vezes

    def caixa(x):
        return x.reshape(lado, vezes, lado, vezes).mean(axis=(1, 3))

    return caixa(b), caixa(a)


def margens(a8):
    """Quantos pixels vazios sobram em cada lado da célula (esquerda, direita,
    cima, baixo)."""
    linhas = np.where(a8.any(axis=1))[0]
    colunas = np.where(a8.any(axis=0))[0]
    lado = a8.shape[0]
    return colunas[0], lado - 1 - colunas[-1], linhas[0], lado - 1 - linhas[-1]


def pintar(b, a, fundo, forca, cor):
    """A célula na paleta do site, como no animatic: o clone na cor de sombra,
    mais a luz de trás; o fundo onde não há clone. b vem multiplicado por a."""
    return fundo * (1 - a)[..., None] + a[..., None] * CLONE + (b * forca)[..., None] * cor


def principal():
    info, quadros = ler_quadros()
    px = info['px']
    vezes = px // CELULA
    assert px == CELULA * vezes, 'o quadro precisa ser múltiplo da célula'
    total = info['quadros']
    assert total <= COLUNAS * LINHAS

    atlas = np.zeros((LINHAS * CELULA, COLUNAS * CELULA, 4), dtype=np.uint8)
    celulas = []
    pior = None
    for k, im in enumerate(quadros):
        b, a = reduzir(im, vezes)
        a8 = np.round(a * 255).astype(np.uint8)
        b8 = np.minimum(np.round(b * 255), a8).astype(np.uint8)  # B × A nunca passa de A
        sobra = margens(a8)
        anel = np.concatenate([a8[:ANEL].ravel(), a8[-ANEL:].ravel(), a8[:, :ANEL].ravel(), a8[:, -ANEL:].ravel()])
        if anel.any():
            print(f'AVISO quadro {k}: a silhueta encosta na borda da célula ({int((anel > 0).sum())} pixels)')
        if pior is None or min(sobra) < min(pior[1]):
            pior = (k, sobra)
        x0, y0 = (k % COLUNAS) * CELULA, (k // COLUNAS) * CELULA
        atlas[y0:y0 + CELULA, x0:x0 + CELULA] = np.dstack([b8, b8, b8, a8])
        celulas.append((b8 / 255, a8 / 255))
    print(f'MARGEM menor: quadro {pior[0]}, (esquerda, direita, cima, baixo) = {tuple(int(x) for x in pior[1])} px')

    os.makedirs(PUBLICO, exist_ok=True)
    nome = f'clones{SUFIXO}.webp'
    caminho = os.path.join(PUBLICO, nome)
    Image.fromarray(atlas, 'RGBA').save(caminho, 'WEBP', lossless=True, exact=True, quality=100, method=6)
    relido = np.asarray(Image.open(caminho).convert('RGBA'))
    if not np.array_equal(relido, atlas):
        raise SystemExit(f'ERRO o WebP relido difere do atlas em {int((relido != atlas).any(axis=2).sum())} pixels')
    print(f'ATLAS {caminho}  {atlas.shape[1]} × {atlas.shape[0]}  {os.path.getsize(caminho) / 1024:.0f} KB (relido igual)')

    # O JSON: um verbete por atlas; cada sequência diz onde começa, quantos
    # quadros tem, o lado da célula em metros e onde fica a âncora (o abdômen,
    # no meio da célula na horizontal e "centro" acima do meio na vertical, em
    # fração da célula).
    caminho_json = os.path.join(PUBLICO, 'quadros.json')
    dados = {}
    if os.path.exists(caminho_json):
        with open(caminho_json, encoding='utf-8') as arq:
            dados = json.load(arq)
    clones = dados.get('clones', {})
    clones.update({'largura': atlas.shape[1], 'altura': atlas.shape[0], 'celula': CELULA, 'colunas': COLUNAS,
                   'linhas': LINHAS, 'premultiplicado': True})
    clones['arquivos'] = {**clones.get('arquivos', {}), ('borrao' if BORRAO else 'normal'): nome}
    clones.setdefault('sequencias', {})['nado'] = {'inicio': 0, 'quadros': total, 'qps': info['qps'], 'modo': 'loop',
                                                   'metros': info['metros'], 'centro': info['centro']}
    dados['clones'] = clones
    with open(caminho_json, 'w', encoding='utf-8') as arq:
        json.dump(dados, arq, indent=2, ensure_ascii=False)
        arq.write('\n')
    print('JSON', caminho_json)

    # Folha de contato: as células do atlas, do jeito que o site pinta fora do
    # relâmpago, sobre a névoa de 0,30, ampliadas 2× sem suavizar.
    folha_colunas = 8
    folha = Image.new('RGB', (folha_colunas * CELULA * 2, -(-total // folha_colunas) * CELULA * 2))
    escrita = ImageDraw.Draw(folha)
    for k, (b, a) in enumerate(celulas):
        cor = pintar(b, a, NEVOA, LUZ_DE_TRAS, RECORTE)
        cel = Image.fromarray(np.uint8(np.clip(cor, 0, 1) * 255 + 0.5)).resize((CELULA * 2, CELULA * 2), Image.NEAREST)
        x, y = (k % folha_colunas) * CELULA * 2, (k // folha_colunas) * CELULA * 2
        folha.paste(cel, (x, y))
        escrita.text((x + 6, y + 4), str(k), fill=(10, 30, 16))
    caminho_folha = os.path.join(RAIZ, 'material', 'queda', 'quadros', f'folha-nado{SUFIXO}.png')
    folha.save(caminho_folha)
    print('FOLHA', caminho_folha)

    # A página de revisão: os quadros a 320 px (metade do render), já pintados,
    # com alfa (a página só desenha, não lê pixels, e abre direto do disco).
    # Quatro linhas: a luz de trás do animatic, a do plano (só no relâmpago),
    # e as duas no pico do relâmpago.
    os.makedirs(TESTE, exist_ok=True)
    lado = px // 2
    variantes = [(LUZ_DE_TRAS, RECORTE), (0.0, RECORTE), (1.0, PICO), (1.0, RECORTE)]
    pagina = np.zeros((len(variantes) * lado, total * lado, 4), dtype=np.uint8)
    for k, im in enumerate(quadros):
        b, a = reduzir(im, 2)
        for v, (forca, cor) in enumerate(variantes):
            reto = np.where(a > 0, b / np.maximum(a, 1e-6), 0)
            rgb = CLONE + (reto * forca)[..., None] * cor
            pagina[v * lado:(v + 1) * lado, k * lado:(k + 1) * lado] = np.dstack(
                [np.uint8(np.clip(rgb, 0, 1) * 255 + 0.5), np.uint8(np.round(a * 255))])
    caminho_pagina = os.path.join(TESTE, f'nado-cor{SUFIXO}.webp')
    Image.fromarray(pagina, 'RGBA').save(caminho_pagina, 'WEBP', lossless=True, method=4)
    print(f'PAGINA {caminho_pagina}  {os.path.getsize(caminho_pagina) / 1024:.0f} KB')


principal()
