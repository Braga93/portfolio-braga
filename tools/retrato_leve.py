"""
O retrato do hero para um aparelho leve (celular e tablet): a mesma grade de quadros com um ponto por bloco.

Uso (depois de tools/gerar_retrato.py, com public/retrato pronto):
    python tools/retrato_leve.py

O hero desenha cada quadro com 142 x 83 blocos e lê um ponto no meio de cada um; o arquivo do computador tem 329 x 192
pontos por quadro e ocupa 55 MB na placa e outros 55 na memória. Aqui cada ponto é a média do bloco inteiro.
"""
import json, os
from PIL import Image

PASTA = os.path.join(os.path.dirname(__file__), '..', 'public', 'retrato')
BLOCOS_Y = 83  # o mesmo de src/render/retrato/analise.js

dados = json.load(open(os.path.join(PASTA, 'retrato.json'), encoding='utf8'))
colunas, total = dados['colunas'], dados['total']
fileiras = -(-total // colunas)
blocos_x = round(BLOCOS_Y * dados['ladoX'] / dados['ladoY'])


def refazer(imagem, lado, destino, reduzir):
    w, h = imagem.width // colunas, imagem.height // fileiras
    novo = Image.new(imagem.mode, (colunas * lado[0], fileiras * lado[1]))
    for q in range(total):
        x, y = q % colunas, q // colunas
        quadro = imagem.crop((x * w, y * h, (x + 1) * w, (y + 1) * h))
        novo.paste(reduzir(quadro, lado), (x * lado[0], y * lado[1]))
    novo.save(os.path.join(PASTA, destino), 'WEBP', method=6, quality=90)
    print(destino, novo.size, os.path.getsize(os.path.join(PASTA, destino)) // 1024, 'KB')


refazer(Image.open(os.path.join(PASTA, 'quadros.webp')).convert('RGBA'), (blocos_x, BLOCOS_Y), 'quadros-leve.webp',
        lambda quadro, lado: quadro.resize(lado, Image.BOX))
