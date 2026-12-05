# Queda (B7), F2c: monta o quadro do clarão de 0,80 (docs/queda/Plano da
# queda.md, "F2c · O quadro do clarão"): uma imagem só, parada, sem código no
# site.
#
#   .venv-retrato/Scripts/python.exe -I tools/queda_clarao_montar.py [--previa caminho.jpg] [--comparar]
#
# Entra:  material/queda/clarao/fundo-080.png          a captura do site em 0,80, no pico do
#                                                      relâmpago, sem figuras (ver abaixo)
#         material/queda/clarao/silhuetas/*.png        as mãos e os corpos (tools/queda_clarao.py)
#         material/queda/animatic/poses/esc-quase.png  o escolhido da F1 (tools/queda_poses.py)
#         material/queda/clarao/site-hero.png          capturas do site para a comparação: o hero em
#         material/queda/clarao/site-corredor.png      0,35 e o corredor em 0,20, no instante 20 s
# Sai:    testes/queda/clarao-080.png                  1920 × 1080
#         testes/queda/clarao-080-comparar.png         com --comparar: o quadro ao lado do hero e do
#                                                      corredor, os três no mesmo tamanho
#
# O fundo é uma captura de verdade (__medicao.capturar em 1920 × 1080, no
# instante 66,117 s, que é pico de relâmpago em queda.js), com a lente, o
# granulado e a cidade. O site não tem como esconder as figuras, e a etapa não
# põe código nele: na hora da captura o escolhido e os clones foram encolhidos
# a zero pelo depurador do Chrome, dentro do worker, sem tocar em arquivo
# nenhum.
#
# O clarão em silhueta ([[Decisões]], 2026-12-03) é feito aqui, na imagem: as
# sombras esmagam no preto, os claros estouram no branco puxado para o verde e
# a luz espalha por cima do que está perto dela, de modo que da cidade sobra
# só o desenho dos prédios na base. As mãos e os corpos entram só como forma,
# em preto, de contorno duro. A fita de vídeo do site é refeita por cima de
# tudo (as bordas serrilhadas, as linhas e o granulado), porque no estouro a
# da captura some. O escolhido é o da F1, na escala em que o site o mostra, e
# o verde dele é a única cor.

import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.stdout.reconfigure(encoding='utf-8', errors='replace')
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PASTA = os.path.join(RAIZ, 'material', 'queda', 'clarao')
SAIDA = os.path.join(RAIZ, 'testes', 'queda', 'clarao-080.png')
PREVIA = sys.argv[sys.argv.index('--previa') + 1] if '--previa' in sys.argv else None
L, A = 1920, 1080

# Cores (src/data/cores.js, paleta "chuva"), de 0 a 1.
SOMBRA = np.array([3, 6, 4], np.float32) / 255
PICO = np.array([232, 255, 240], np.float32) / 255
VERDE = np.array([0, 214, 57], np.float32) / 255
NUCLEO = np.array([0.3, 1.0, 0.45], np.float32)  # o corpo dele, como no animatic da F1

# O escolhido na captura de 0,80: onde o site o põe (com a lente), quantos
# pixels por metro ele tem ali e quanto as figuras giram na tela. Com esse
# giro, quem cai desce na tela a 34° da horizontal (90 - GIRO): é a direção da
# chuva na captura e a diagonal da mão que fecha nele.
ELE = (1110, 646)
PX_M_DELE = 37.0
GIRO = 56.0
DESCIDA = 90 - GIRO

# O clarão: abaixo de LO é preto, acima de HI é branco; ESPALHA soma a luz
# borrada (o que estoura clareia o que está em volta).
LO, HI = 0.05, 0.13
ESPALHA = 0.8
RAIO_DA_LUZ = 90
# O brilho em volta dele: raio (px) e peso de cada camada.
BRILHO_DELE = ((14, 0.5), (40, 0.42), (86, 0.33), (170, 0.16))
# A fita de vídeo do site, por cima de tudo: quanto cada linha sai do lugar nas
# figuras (px), quanto o brilho muda de uma linha para a outra (na captura a
# média por linha varia 1,5%; aqui um pouco mais, porque o clarão é um quadro
# só), o granulado e o teto do branco. Com o branco no máximo a fita some e
# metade do quadro fica chapada; o teto deixa as linhas e o grão aparecerem.
SERRILHA = 0.9
FITA = 0.022
GRAO = 0.010
TETO = 0.975

# As silhuetas, de trás para a frente: a unidade (tools/queda_clarao.py), o
# ponto dela que vai para "em" (um dos pontos do JSON), para onde ela aponta na
# tela (graus, 0 para a direita e 90 para baixo; nas mãos é o eixo do punho à
# ponta da palma), os pixels por metro e se entra espelhada. Todas vêm do mesmo
# lado, o de cima da queda, e as mãos apontam para ele.
SILHUETAS = [
    # os corpos de trás, colados na câmera: o escuro de onde os braços saem
    dict(unidade='corpo', ponto='cabeca', em=(170, 250), rumo=33, px_m=2800, eixo=('bacia', 'cabeca')),
    dict(unidade='corpo', ponto='cabeca', em=(155, 840), rumo=-12, px_m=2600, eixo=('bacia', 'cabeca'), espelho=True),
    # as duas mãos de trás, saindo do escuro: a que se estica e a que já vem em gancho
    dict(unidade='alcance', ponto='palma', em=(570, 640), rumo=8, px_m=2200, espelho=True),
    dict(unidade='gancho', ponto='palma', em=(500, 960), rumo=-24, px_m=2000, espelho=True),
    # a garra que fecha nele, na diagonal da queda: ele fica sobre o preto da palma
    dict(unidade='garra', ponto='palma', em=(1127, 657), rumo=DESCIDA, px_m=3600),
]


def suave(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def borrar(a, raio):
    return np.asarray(Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(raio)), np.float32) / 255


def serrilhar(mascara):
    """O filtro de TV do site desloca cada linha da imagem um pouco para o lado
    (as bordas da captura saem serrilhadas). O mesmo nas figuras, com um
    sorteio fixo."""
    sorteio = np.random.default_rng(1980)
    desvios = sorteio.normal(0, SERRILHA, A) + 0.8 * np.sin(np.arange(A) / 23.0)
    x = np.arange(L, dtype=np.float32)
    saida = np.empty_like(mascara)
    for y in range(A):
        saida[y] = np.interp(x - desvios[y], x, mascara[y])
    return saida


def clarao(fundo):
    """Quanto de branco fica em cada ponto do fundo no pico do clarão."""
    luz = fundo @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    return suave(LO, HI, luz + ESPALHA * borrar(luz * 2, RAIO_DA_LUZ) / 2)


with open(os.path.join(PASTA, 'silhuetas', 'silhuetas.json'), encoding='utf-8') as arq:
    UNIDADES = json.load(arq)
_formas = {}


def forma(nome):
    if nome not in _formas:
        _formas[nome] = Image.open(os.path.join(PASTA, 'silhuetas', UNIDADES[nome]['arquivo'])).split()[3]
    return _formas[nome]


def por_silhueta(preto, unidade, ponto, em, rumo, px_m, espelho=False, eixo=('punho', 'palma')):
    """Soma a silhueta de uma unidade à máscara do preto: o 'ponto' dela vai
    para 'em' e o eixo aponta para 'rumo'."""
    dados = UNIDADES[unidade]
    im = forma(unidade)
    pontos = {k: np.array(v, np.float64) for k, v in dados['pontos'].items()}
    if espelho:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
        for p in pontos.values():
            p[0] = im.width - p[0]
    ancora = pontos[ponto]
    escala = px_m / dados['px_por_metro']
    im = im.resize((max(2, round(im.width * escala)), max(2, round(im.height * escala))), Image.LANCZOS)
    v = pontos[eixo[1]] - pontos[eixo[0]]  # o que aponta para 'rumo': a mão ou, num corpo, da bacia à cabeça
    gira = math.degrees(math.atan2(v[1], v[0])) - rumo  # anti-horário na tela, como Image.rotate
    centro = np.array([im.width / 2, im.height / 2])
    girada = im.rotate(gira, resample=Image.BICUBIC, expand=True)
    a = math.radians(gira)
    d = ancora * escala - centro
    na_girada = np.array([girada.width / 2, girada.height / 2]) + np.array(
        [d[0] * math.cos(a) + d[1] * math.sin(a), -d[0] * math.sin(a) + d[1] * math.cos(a)])
    x0, y0 = round(em[0] - na_girada[0]), round(em[1] - na_girada[1])
    ax, ay, bx, by = max(x0, 0), max(y0, 0), min(x0 + girada.width, L), min(y0 + girada.height, A)
    if ax >= bx or ay >= by:
        return
    parte = np.asarray(girada.crop((ax - x0, ay - y0, bx - x0, by - y0)), np.float32) / 255
    preto[ay:by, ax:bx] = 1 - (1 - preto[ay:by, ax:bx]) * (1 - parte)


def escolhido():
    """Onde o corpo dele cobre a tela (0 a 1), na escala e no giro do site."""
    im = Image.open(os.path.join(RAIZ, 'material', 'queda', 'animatic', 'poses', 'esc-quase.png')).convert('RGBa')
    lado = round(im.width * PX_M_DELE / 160)  # as poses da F1 saem a 160 px por metro
    im = im.resize((lado, lado), Image.LANCZOS).rotate(GIRO, resample=Image.BICUBIC, expand=True)
    corpo = np.zeros((A, L), np.float32)
    x0, y0 = round(ELE[0] - im.width / 2), round(ELE[1] - im.height / 2)
    corpo[y0:y0 + im.height, x0:x0 + im.width] = np.asarray(im, np.float32)[..., 0] / 255
    return corpo


def principal():
    fundo = np.asarray(Image.open(os.path.join(PASTA, 'fundo-080.png')).convert('RGB'), np.float32) / 255
    branco = clarao(fundo)
    preto = np.zeros((A, L), np.float32)
    for silhueta in SILHUETAS:
        por_silhueta(preto, **silhueta)
    preto = serrilhar(borrar(preto, 1.0))  # a captura do site não tem borda de 1 pixel
    branco = branco * (1 - preto)
    cor = SOMBRA + (PICO - SOMBRA) * branco[..., None]

    # A luz dele: o corpo aceso e o brilho em volta, que tinge o branco e acende o preto.
    corpo = serrilhar(escolhido())
    # O brilho é a soma de sinos em volta dele (a conta direta: borrar uma figura
    # tão pequena em 8 bits dá degraus).
    yy, xx = np.mgrid[0:A, 0:L].astype(np.float32)
    d2 = (xx - ELE[0]) ** 2 + (yy - ELE[1]) ** 2
    brilho = np.clip(sum(peso * np.exp(-d2 / (2 * raio * raio)) for raio, peso in BRILHO_DELE), 0, 1)
    cor += (VERDE * 1.15 - cor) * (brilho * 0.92)[..., None]
    cor += (NUCLEO + (PICO - NUCLEO) * 0.55 - cor) * corpo[..., None]  # o corpo dele passa do branco, como no site

    # A luz do clarão espalha por cima das bordas do preto, sem passar do branco.
    claro = np.clip(cor @ np.array([0.2126, 0.7152, 0.0722], np.float32) - 0.55, 0, 1) * 2
    vaza = np.clip(0.22 * borrar(claro, 7) + 0.10 * borrar(claro, 28), 0, 1)
    cor += (PICO - cor) * vaza[..., None]

    # A fita: cada linha com um brilho um pouco diferente e o granulado, por cima de tudo.
    sorteio = np.random.default_rng(80)
    linhas = TETO * (1 + sorteio.normal(0, FITA, A)).astype(np.float32)
    cor *= linhas[:, None, None]
    cor += sorteio.normal(0, GRAO, (A, L, 1)).astype(np.float32)

    saida = Image.fromarray(np.uint8(np.clip(cor, 0, 1) * 255 + 0.5))
    cobre = float((preto > 0.5).mean())
    print(f'SILHUETAS cobrem {cobre * 100:.0f}% do quadro; branco {float((branco > 0.5).mean()) * 100:.0f}%')
    if PREVIA:
        saida.resize((L // 2, A // 2), Image.LANCZOS).save(PREVIA, quality=90)
        print('PREVIA', PREVIA)
    else:
        saida.save(SAIDA)
        print('IMAGEM', SAIDA)


def comparar():
    """O quadro ao lado das capturas do hero e do corredor, sem redimensionar
    nenhum: as duas do site em cima, o clarão embaixo, no meio."""
    margem, vao, legenda = 48, 32, 56
    largura, altura = 2 * margem + 2 * L + vao, 2 * margem + 2 * (A + legenda) + vao
    folha = Image.new('RGB', (largura, altura), (26, 32, 28))  # mais claro que o preto dos painéis, para a borda de cada um aparecer
    try:
        letra = ImageFont.truetype('consola.ttf', 30)
    except OSError:
        letra = ImageFont.load_default()
    desenho = ImageDraw.Draw(folha)
    embaixo = margem + A + legenda + vao
    paineis = [
        (os.path.join(PASTA, 'site-hero.png'), 'hero', margem, margem),
        (os.path.join(PASTA, 'site-corredor.png'), 'corredor', margem + L + vao, margem),
        (SAIDA, 'queda: o clarão de 0,80 (teste da F2c)', (largura - L) // 2, embaixo),
    ]
    for caminho, nome, x, y in paineis:
        painel = Image.open(caminho).convert('RGB')
        assert painel.size == (L, A), (caminho, painel.size)
        folha.paste(painel, (x, y))
        desenho.text((x, y + A + 14), nome, font=letra, fill=(150, 190, 160))
    destino = SAIDA.replace('.png', '-comparar.png')
    folha.save(destino)
    print('COMPARAR', destino)


if __name__ == '__main__':
    if '--comparar' in sys.argv:
        comparar()
    else:
        principal()
