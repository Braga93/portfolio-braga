# B7, etapa 2: monta as folhas de prévia dos corpos base a partir dos renders
# de tools/bonecos_corpo_base.py.
#   python -I tools/bonecos_folhas.py material/bonecos/etapa2
# - giro.png: os 8 ângulos;
# - proporcao-linhas.png: a vista de frente com uma linha a cada cabeça;
# - silhuetas.png: cada corpo em preto, nas alturas que terá na tela (80 e 40 px).

import os
import sys

from PIL import Image, ImageDraw

PASTA = sys.argv[1]


def ler_medidas():
    medidas = {}
    with open(os.path.join(PASTA, 'medidas.txt'), encoding='utf-8') as f:
        for linha in f:
            partes = linha.split()
            if partes[0] == 'altura_quadro':
                medidas['_quadro'] = float(partes[1])
            else:
                nome = partes[0]
                medidas[nome] = {partes[i]: float(partes[i + 1]) for i in range(1, len(partes), 2)}
    return medidas


def giro():
    quadros = [Image.open(os.path.join(PASTA, f'giro-{a:03d}.png')).convert('RGB') for a in range(0, 360, 45)]
    w, h = quadros[0].size
    escala = 0.5
    w2, h2 = int(w * escala), int(h * escala)
    folha = Image.new('RGB', (w2 * 4, h2 * 2))
    for n, q in enumerate(quadros):
        folha.paste(q.resize((w2, h2), Image.LANCZOS), ((n % 4) * w2, (n // 4) * h2))
    folha.save(os.path.join(PASTA, 'giro.png'))


def proporcao(medidas):
    imagem = Image.open(os.path.join(PASTA, 'proporcao.png')).convert('RGB')
    tamanho = imagem.size[1]
    quadro = medidas['_quadro']
    ppm = tamanho / quadro
    altura_cena = quadro / 1.08
    desenho = ImageDraw.Draw(imagem)

    def linha_z(z):
        return tamanho / 2 - (z - altura_cena / 2) * ppm

    def coluna_x(x):
        return tamanho / 2 + x * ppm

    for nome, m in medidas.items():
        if nome == '_quadro':
            continue
        n = int(round(m['cabecas'] * 2))  # meias cabeças, para 7,5
        cabeca = m['altura'] / m['cabecas']
        centro = coluna_x(m['x'])
        for k in range(n + 1):
            z = m['base'] + m['altura'] - k * cabeca / 2
            if z < m['base'] - 1e-6:
                break
            y = linha_z(z)
            inteira = k % 2 == 0
            cor = (90, 200, 120) if inteira else (60, 110, 75)
            desenho.line((centro - 170, y, centro + 170, y), fill=cor, width=2 if inteira else 1)
            if inteira:
                desenho.text((centro + 176, y - 6), str(k // 2), fill=cor)
        desenho.text((centro - 60, 8), f"{nome}: {m['cabecas']:g} cabecas", fill=(220, 220, 220))
    imagem.save(os.path.join(PASTA, 'proporcao-linhas.png'))


def silhuetas(medidas):
    vistas = ['frente', 'tres-quartos', 'lado']
    alturas = [80, 40]
    nomes = [n for n in medidas if n != '_quadro']
    margem = 16
    celula = 120
    folha = Image.new('RGB', (margem + len(vistas) * len(nomes) * (celula // 2 + margem) * len(alturas), 2 * celula + 60), 'white')
    desenho = ImageDraw.Draw(folha)
    x = margem
    for alvo in alturas:
        for vista in vistas:
            imagem = Image.open(os.path.join(PASTA, f'silhueta-{vista}.png')).convert('L')
            w = imagem.size[0]
            for nome in nomes:
                # Cada corpo ocupa a sua metade do quadro.
                metade = imagem.crop((0, 0, w // 2, w)) if nome == nomes[0] else imagem.crop((w // 2, 0, w, w))
                caixa = metade.point(lambda v: 255 if v < 128 else 0).getbbox()
                corpo = metade.crop(caixa)
                # A escala é a do mais alto, para manter a diferença de altura.
                escala = alvo / max(medidas[n]['altura'] for n in nomes) * medidas[nome]['altura'] / corpo.size[1]
                pequeno = corpo.resize((max(1, round(corpo.size[0] * escala)), max(1, round(corpo.size[1] * escala))), Image.LANCZOS)
                folha.paste(pequeno, (x, 30 + 80 - pequeno.size[1]))
                desenho.text((x, 120), f'{nome[:3]} {vista[:4]} {alvo}', fill=(120, 120, 120))
                x += max(pequeno.size[0], 40) + margem
    folha = folha.crop((0, 0, x, folha.size[1]))
    folha.save(os.path.join(PASTA, 'silhuetas.png'))


medidas = ler_medidas()
giro()
proporcao(medidas)
silhuetas(medidas)
