# Queda (B7), F1: o animatic com imagens paradas. Pinta as poses-chave de
# tools/queda_poses.py sobre os 9 fundos capturados do site (as capturas da
# F0b sem as cápsulas) e grava uma imagem de 1920 × 1080 por progresso.
#
#   .venv-retrato/Scripts/python.exe -I tools/queda_animatic.py
#
# Entra:  material/queda/animatic/fundos/fundo-0XX.png   (capturas do site)
#         material/queda/animatic/poses/*.png            (R escolhido, G clones, B luz de trás, A silhueta)
# Sai:    material/queda/animatic/queda-0XX.png          (originais)
#         testes/queda/animatic/queda-0XX.webp           (o que animatic.html mostra)
#
# As contas da cena são as do site: a câmera de queda.js (campo de visão de
# 60,655°, o escolhido em (0, -2,5, -16)), os tempos e as distâncias do
# ensaio (ensaio-queda.js) e o giro das figuras de cidade.js. A pintura segue
# o plano: os clones com a sombra da paleta, o escolhido com o verde do código
# estourado, e o canal B soma a luz de trás.

import math
import os
import random

import numpy as np
from PIL import Image, ImageFilter

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PASTA = os.path.join(RAIZ, 'material', 'queda', 'animatic')
SITE = os.path.join(RAIZ, 'testes', 'queda', 'animatic')
os.makedirs(SITE, exist_ok=True)

L, A = 1920, 1080
FOCO = (A / 2) / math.tan(math.radians(60.655) / 2)  # px por unidade a 1 de distância
FUNDO = 16.0  # a que distância da câmera fica o escolhido
LY = -2.5  # e quanto abaixo do eixo
METROS_POR_UNIDADE = 2.0  # ESCALA_ENXAME = 0,5
PX_POR_METRO_POSE = 160  # como saem de queda_poses.py
PX_M = FOCO / FUNDO / METROS_POR_UNIDADE  # px por metro no plano aberto (28,8)

# Cores (src/data/cores.js, paleta "chuva"), em 0..1.
SOMBRA = np.array([3, 6, 4]) / 255
RECORTE = np.array([111, 154, 126]) / 255
PICO = np.array([232, 255, 240]) / 255
VERDE = np.array([0, 214, 57]) / 255
CLONE = SOMBRA + (RECORTE - SOMBRA) * 0.12
NUCLEO = np.array([0.3, 1.0, 0.45])  # o verde do código estourado: o corpo dele

# A força da luz de trás (o canal B): fora do relâmpago e no relâmpago. É o
# número a mexer se a torre não se ler contra os prédios escuros.
LUZ_DE_TRAS = 0.55
LUZ_NO_RELAMPAGO = 1.0

# Os tempos do ensaio.
ESCOLHIDO = (0.1, 0.42)
CLONES = (0.12, 0.4)
ALCANCE = 0.8
trecho = lambda p, a, b: min(max((p - a) / (b - a), 0), 1)  # noqa: E731
suave = lambda x: x * x * (3 - 2 * x)  # noqa: E731


def giro(p):
    """Quanto as figuras giram na tela, em graus (cidade.js: o giro da câmera
    menos o que a rua torce onde elas estão). 36° em 0,65; 64° em 0,95."""
    avanco = (1 - math.cos(math.pi * trecho(p, 0.24, 1))) / 2
    return math.degrees((math.pi / 2 - math.pi * (6 / 0.1) / 430) * avanco)


def na_tela(x, y, z, graus):
    """Ponto do grupo "frente" (unidades do site) → pixel."""
    a = math.radians(graus)
    xr = x * math.cos(a) - y * math.sin(a)
    yr = x * math.sin(a) + y * math.cos(a)
    return L / 2 + FOCO * xr / -z, A / 2 - FOCO * yr / -z


# ------------------------------------------------------------------ pintura
_poses = {}


def pose(nome):
    if nome not in _poses:
        _poses[nome] = Image.open(os.path.join(PASTA, 'poses', nome + '.png')).convert('RGBa')  # alfa pré-multiplicado
    return _poses[nome]


class Tela:
    def __init__(self, fundo):
        self.cor = np.asarray(Image.open(fundo).convert('RGB'), dtype=np.float32) / 255
        self.luz = np.zeros((A, L), dtype=np.float32)  # onde o escolhido aparece aceso

    def colar(self, nome, cx, cy, px_por_metro, graus, espelho=False, luz=1.0, tras=LUZ_DE_TRAS, cor_tras=RECORTE):
        im = pose(nome)
        if espelho:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        lado = max(2, round(im.width * px_por_metro / PX_POR_METRO_POSE))
        im = im.resize((lado, lado), Image.LANCZOS).rotate(graus, resample=Image.BICUBIC, expand=True)
        px = np.asarray(im, dtype=np.float32) / 255
        x0, y0 = round(cx - im.width / 2), round(cy - im.height / 2)
        ax, ay = max(x0, 0), max(y0, 0)
        bx, by = min(x0 + im.width, L), min(y0 + im.height, A)
        if ax >= bx or ay >= by:
            return
        px = px[ay - y0:by - y0, ax - x0:bx - x0]
        r, g, b, a = (px[..., i] for i in range(4))
        alvo = self.cor[ay:by, ax:bx]
        aceso = r * luz
        corpo_dele = CLONE + (NUCLEO - CLONE) * min(luz, 1)
        alvo *= (1 - a)[..., None]
        alvo += g[..., None] * CLONE + r[..., None] * corpo_dele + (b * tras)[..., None] * cor_tras
        self.luz[ay:by, ax:bx] = self.luz[ay:by, ax:bx] * (1 - a) + aceso

    def acender(self, grande=False):
        """O brilho em volta do escolhido: o bloom do site, de perto e de longe."""
        if not self.luz.any():
            return
        base = Image.fromarray(np.uint8(np.clip(self.luz, 0, 1) * 255))
        camadas = [(5, 0.9), (16, 0.75), (44, 0.6)] + ([(110, 0.45)] if grande else [])
        for raio, peso in camadas:
            borrado = np.asarray(base.filter(ImageFilter.GaussianBlur(raio)), dtype=np.float32) / 255
            self.cor += (borrado * peso)[..., None] * VERDE

    def clarear(self, quanto):
        """O clarão do relâmpago no fundo (a captura parada não tem)."""
        self.cor += (PICO - self.cor) * quanto

    def gravar(self, nome):
        im = Image.fromarray(np.uint8(np.clip(self.cor, 0, 1) * 255))
        im.save(os.path.join(PASTA, nome + '.png'))
        im.save(os.path.join(SITE, nome + '.webp'), quality=90)
        print('IMAGEM', nome)


# ------------------------------------------------------------------ o enxame
def enxame(rng, p, tipo):
    """Os clones no plano aberto: lista de (x, y, z, pose, giro próprio,
    espelho), em unidades do site, com o escolhido em (0, LY, -FUNDO).
    'chegando': espalhados, fechando a pirâmide (0,12 a 0,40);
    'torre': o sino invertido, pelas três regras; 'fechada': em volta dele."""
    descida = 14 * (1 - trecho(p, *CLONES)) ** 2
    aproxima = trecho(p, CLONES[1], ALCANCE) ** 1.5
    distancia = descida + 4 + (0.45 - 4) * aproxima
    junta = suave(trecho(p, CLONES[0] + 0.05, CLONES[1]))
    aperta = suave(trecho(p, ALCANCE, ALCANCE + 0.08))
    estica = 1.0 if tipo == 'quase' else 0.0
    topo = LY + distancia * (1 - aperta) + 0.35 * aperta  # onde fica a ponta
    saida = []
    for k in range(8):  # camada 0 = a ponta; 1, 3, 6, ... 36 clones
        quantos = (k + 1) * (k + 2) // 2
        altura = k * 0.5 * (1 + 0.5 * estica * max(0, 1 - k / 3)) * (1 - 0.35 * aperta)
        raio = 0.08 + 2.2 * (k / 7) ** 1.7  # flancos côncavos: abre devagar e depois depressa
        for _ in range(quantos):
            angulo = rng.uniform(0, 2 * math.pi)
            r = raio * math.sqrt(rng.random())
            x = r * math.cos(angulo)
            z = r * math.sin(angulo) * 0.6
            y = altura + rng.uniform(-0.22, 0.22)
            x += 0.3 * y  # a torre pende para um lado
            if k == 0:
                y -= 0.5 * estica
            if tipo == 'quase' and k <= 2:
                x += 0.55 * (1 - k / 3)  # a ponta passa ao lado dele
                y -= 0.75 * (1 - k / 3)
            # antes de juntar, espalhados
            ex, ey, ez = (rng.random() - 0.5) * 7, rng.random() * 6 + 1.5, (rng.random() - 0.5) * 3
            x, y, z = ex + (x - ex) * junta, ey + (y - ey) * junta, ez + (z - ez) * junta
            px, py = x, topo + y
            # o corpo mergulha de cabeça para ele; os de trás, mais para baixo
            dx, dy = 0 - px, LY - py
            n = math.hypot(dx, dy) or 1
            peso = min(k / 8, 0.7)
            dx, dy = dx / n * (1 - peso), dy / n * (1 - peso) - peso
            proprio = math.degrees(math.atan2(dy, dx)) - 90 + rng.uniform(-14, 14)
            superficie = r > raio * 0.72 or k == 7
            if tipo == 'chegando':
                nome = rng.choice(['estica', 'agarra', 'puxa', 'estica'])
            elif k <= 1:
                nome = rng.choice(['estica', 'agarra'])
            elif superficie and rng.random() < 0.55:
                nome = 'escala'
            else:
                nome = 'segura' if rng.random() < 0.8 else 'agarra'
            saida.append((px, py, -FUNDO + z, 'clone-' + nome, proprio, rng.random() < 0.5))
    if tipo == 'fechada':  # os que fecham em volta dele, por baixo e pelos lados
        for _ in range(14):
            angulo = rng.uniform(math.pi * 0.9, math.pi * 2.1)
            r = rng.uniform(0.35, 0.8)
            px, py = r * math.cos(angulo), LY + 0.35 + r * math.sin(angulo)
            proprio = math.degrees(math.atan2(LY + 0.35 - py, -px)) - 90 + rng.uniform(-20, 20)
            saida.append((px, py, -FUNDO + rng.uniform(-0.6, 0.6), 'clone-segura', proprio, rng.random() < 0.5))
    return sorted(saida, key=lambda c: c[2])  # os de trás primeiro


def aberto(tela, p, tipo, pose_dele, luz, relampago=False, semente=7):
    graus = giro(p)
    rng = random.Random(semente)
    tras = LUZ_NO_RELAMPAGO if relampago else LUZ_DE_TRAS
    cor_tras = PICO if relampago else RECORTE
    chegada = 1 - (1 - trecho(p, *ESCOLHIDO)) ** 2
    pego = suave(trecho(p, ALCANCE, ALCANCE + 0.04))
    ey = LY + 18 * (1 - chegada) + 0.35 * pego
    clones = enxame(rng, p, tipo)
    pintou = False
    for clone in clones + [None]:
        if not pintou and (clone is None or clone[2] > -FUNDO):  # ele entra na ordem da distância
            cx, cy = na_tela(0, ey, -FUNDO, graus)
            tela.colar('esc-' + pose_dele, cx, cy, PX_M, graus, luz=luz, tras=tras, cor_tras=cor_tras)
            pintou = True
        if clone is None:
            break
        x, y, z, nome, proprio, espelho = clone
        cx, cy = na_tela(x, y, z, graus)
        escala = PX_M * FUNDO / -z
        tela.colar(nome, cx, cy, escala, graus + (-proprio if espelho else proprio), espelho, tras=tras, cor_tras=cor_tras)
    if tipo == 'quase':  # o arremessado do primeiro quase, saindo da ponta
        topo = LY + (4 + (0.45 - 4) * trecho(p, CLONES[1], ALCANCE) ** 1.5)
        cx, cy = na_tela(1.9, topo + 0.2, -FUNDO + 0.4, graus)
        tela.colar('clone-arremessado', cx, cy, PX_M, graus - 55, tras=tras, cor_tras=cor_tras)
    if relampago:
        tela.clarear(0.06)
    tela.acender()


def corte(tela, p, nome, px_por_metro, centro, luz, relampago):
    """O corte: o mesmo ponto de vista, mais perto, girado como as figuras."""
    if relampago:
        tela.clarear(0.06)
    tela.colar(nome, centro[0], centro[1], px_por_metro, giro(p), luz=luz,
               tras=LUZ_NO_RELAMPAGO if relampago else LUZ_DE_TRAS, cor_tras=PICO if relampago else RECORTE)
    tela.acender(grande=True)


# ------------------------------------------------------------------ as 9 imagens
def principal():
    fundo = lambda n: os.path.join(PASTA, 'fundos', f'fundo-{n}.png')  # noqa: E731

    t = Tela(fundo('005'))  # só a cidade
    t.gravar('queda-005')

    t = Tela(fundo('025'))  # ele entra; o enxame chega
    aberto(t, 0.25, 'chegando', 'desfalecido-a', 1.0)
    t.gravar('queda-025')

    t = Tela(fundo('030'))  # o primeiro relâmpago
    aberto(t, 0.30, 'chegando', 'desfalecido-b', 1.0, relampago=True)
    t.gravar('queda-030')

    t = Tela(fundo('050'))  # entre a chegada e a pirâmide
    aberto(t, 0.50, 'torre', 'desfalecido-a', 1.0)
    t.gravar('queda-050')

    t = Tela(fundo('065'))  # o primeiro quase
    aberto(t, 0.65, 'quase', 'desfalecido-b', 1.0)
    t.gravar('queda-065')

    t = Tela(fundo('072'))  # o corte do quase, no clarão
    corte(t, 0.72, 'corte-quase', 215, (L / 2 - 40, A / 2 + 30), 1.0, True)
    t.gravar('queda-072')

    t = Tela(fundo('082'))  # o alcance, no clarão
    corte(t, 0.82, 'corte-alcance-a', 200, (L / 2, A / 2 + 20), 1.0, True)
    t.gravar('queda-082')

    t = Tela(fundo('088'))  # o alcance, fim: a luz luta
    corte(t, 0.88, 'corte-alcance-b', 205, (L / 2, A / 2 + 30), 0.5, False)
    t.gravar('queda-088')

    t = Tela(fundo('095'))  # a luz apagou
    aberto(t, 0.95, 'fechada', 'fechado', 0.0)
    t.gravar('queda-095')


principal()
