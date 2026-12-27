# As peças do Devorador (docs/portfolio/queda/Perseguidores.md), refeitas no refino da queda em
# 2026-12-23: dez pedaços de prédio, com a textura do prédio da cidade
# (public/cidade/bloco.glb, de Colin.Greenall, CC BY 4.0), que a cidade já carrega. A
# fachada é modelada: cada janela é um vão fundo com o vidro lá dentro, há sacadas,
# vãos arrombados, a ponta arrancada em degraus com as lajes e os ferros à mostra. E
# cada canto leva a sombra dele, calculada aqui. (As de antes, caixas com a foto do
# prédio, estão em material/queda/guardados-2026-12-23.)
#
# Cada peça: a raiz em (0, 0, 0), crescendo para +Y (glTF), a
# fachada de fora em +Z e a de dentro em -Z; a unidade é a largura de um vão.
#
# A cor de cada vértice (COLOR_0): r = a sombra do canto (1 = aberto); g = o que é
# (0 concreto, 0,5 ferro, 1 vidro); b = o sorteio da janela; a = o andar (0 a 1, de
# 16). No vidro, a uv é o lugar dentro da janela (0 a 1); no resto, a da textura do
# prédio da cidade.
#
# Rodar: D:/blender/blender.exe -b --factory-startup -P tools/devorador_pecas.py -- [SAIDA.glb] [folha.png]
# (sem dizer onde, em material/queda/devorador/pecas-brutas.glb) e depois, para o site:
# node tools/gerar_devorador.mjs. Com "leve" no nome da folha, ela mostra as peças leves.
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PX = 1024
ANDAR = 56.8 / 209
COLUNA = (345, 0, 462, 682)
LISO = (500, 12, 660, 92)
BEIRAL = (470, 104, 682, 660)
QUEBRADO = (60, 720, 320, 1000)
FERRO = (1004, 560, 1016, 612)
CONCRETO, METAL, VIDRO = 0.0, 0.5, 1.0
# As versões leves ("TorreLeve"...), para o que fica longe e para o celular: a mesma forma
# geral, com o vidro rente à parede e sem ferros, parapeitos nem batentes. (O sorteio delas
# é outro: as janelas e as pontas quebradas não caem nos mesmos lugares.)
LEVE = False


class Peca:
    def __init__(self, nome, semente):
        self.leve = LEVE
        nome += 'Leve' if LEVE else ''
        self.nome, self.pontos, self.faces, self.uvs, self.tipos = nome, [], [], [], []
        self.r = random.Random(semente)

    def face(self, cantos, regiao=LISO, tipo=CONCRETO, sorte=0.0, andar=0.0):
        """Três ou quatro cantos, vistos de fora no sentido anti-horário."""
        n = len(self.pontos)
        self.pontos += [Vector(c) for c in cantos]
        self.faces.append(tuple(range(n, n + len(cantos))))
        if tipo == VIDRO:
            uv = [(0, 0), (1, 0), (1, 1), (0, 1)]
        else:
            # Um pedaço da região do tamanho da face, sorteado: assim o grão do
            # concreto tem a mesma escala em toda parte.
            x0, y0, x1, y1 = regiao
            a, b = Vector(cantos[1]) - Vector(cantos[0]), Vector(cantos[-1]) - Vector(cantos[0])
            w, h = min(a.length * 209, x1 - x0), min(b.length * 209, y1 - y0)
            u0, v0 = x0 + self.r.random() * (x1 - x0 - w), y0 + self.r.random() * (y1 - y0 - h)
            uv = [(u0 / PX, 1 - (v0 + h) / PX), ((u0 + w) / PX, 1 - (v0 + h) / PX), ((u0 + w) / PX, 1 - v0 / PX), (u0 / PX, 1 - v0 / PX)]
        self.uvs.append(uv[: len(cantos)])
        self.tipos.append((tipo, sorte, andar))

    def caixa(self, x0, x1, y0, y1, z0, z1, regiao=LISO, sem='', fecha=1.0, tipo=CONCRETO):
        """Uma caixa; "sem": as faces que não se fazem (f, t, e, d, c, b)."""
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        a, b, c, d = (mx + (x0 - mx) * fecha, mx + (x1 - mx) * fecha, mz + (z0 - mz) * fecha, mz + (z1 - mz) * fecha)
        if 'f' not in sem: self.face([(x0, y0, z1), (x1, y0, z1), (b, y1, d), (a, y1, d)], regiao, tipo)
        if 't' not in sem: self.face([(x1, y0, z0), (x0, y0, z0), (a, y1, c), (b, y1, c)], regiao, tipo)
        if 'd' not in sem: self.face([(x1, y0, z1), (x1, y0, z0), (b, y1, c), (b, y1, d)], regiao, tipo)
        if 'e' not in sem: self.face([(x0, y0, z0), (x0, y0, z1), (a, y1, d), (a, y1, c)], regiao, tipo)
        if 'c' not in sem: self.face([(a, y1, d), (b, y1, d), (b, y1, c), (a, y1, c)], regiao, tipo)
        if 'b' not in sem: self.face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], regiao, tipo)

    def ferro(self, x, y, z, dx, dy, dz, grosso=0.012, dobra=0.5):
        """Um vergalhão torto, em dois lances."""
        if self.leve: return
        meio = Vector((x + dx * 0.35, y + dy * 0.6, z + dz * 0.35))
        ponta = Vector((x + dx * (1 + dobra), y + dy, z + dz * (1 + dobra)))
        base = Vector((x, y, z))
        anel = lambda c, g: [c + Vector((-g, 0, g * 0.6)), c + Vector((g, 0, g * 0.6)), c + Vector((0, 0, -g))]
        a, b = anel(base, grosso), anel(meio, grosso * 0.85)
        for i in range(3):
            j = (i + 1) % 3
            self.face([a[i], a[j], b[j], b[i]], FERRO, METAL)
            self.face([b[i], b[j], ponta], FERRO, METAL)

    def fachada(self, x0, x1, de, alturas, z, frente=1, fundo=0.032, jeito=None):
        """A fachada de um corpo, de x0 a x1, a partir do andar "de": uma coluna de
        janelas por item de "alturas" (até que andar cada uma vai). "frente": 1 olha
        para +Z; -1, para -Z."""
        r = self.r
        n = len(alturas)
        w = (x1 - x0) / n
        jeito = jeito or {}
        colunas = [r.choices(['janela', 'varanda', 'fita', 'cega'], jeito.get('pesos', (5, 2, 3, 1)))[0] for _ in range(n)]
        for i in range(n):
            a = x0 + i * w
            for k in range(de, alturas[i]):
                y = k * ANDAR
                tipo = colunas[i]
                s = r.random()
                if s < jeito.get('arrombado', 0.09): tipo = 'vao'
                elif s < 0.14: tipo = 'cega'
                self.celula(a, a + w, y, y + ANDAR, z, frente, fundo, tipo, k)

    def celula(self, a, b, y0, y1, z, s, fundo, tipo, andar):
        w, h = b - a, y1 - y0
        P = (lambda x, y, d: (x, y, z - s * d)) if s > 0 else (lambda x, y, d: (a + b - x, y, z - s * d))
        if tipo == 'cega':
            self.face([P(a, y0, 0), P(b, y0, 0), P(b, y1, 0), P(a, y1, 0)], BEIRAL)
            return
        mx, ry0, ry1, d = {
            'janela': (0.15, 0.30, 0.84, fundo),
            'varanda': (0.08, 0.06, 0.86, fundo * 1.7),
            'fita': (0.03, 0.34, 0.80, fundo * 0.8),
            'vao': (0.06, 0.05, 0.93, fundo * 4.5),
        }[tipo]
        xa, xb, ya, yb = a + mx * w, b - mx * w, y0 + ry0 * h, y0 + ry1 * h
        if self.leve:
            self.face([P(a, y0, 0), P(b, y0, 0), P(b, y1, 0), P(a, y1, 0)], BEIRAL)
            sorte, pedaco = self.r.random(), [self.r.random() for _ in range(2 if tipo == 'vao' else 0)]
            if tipo != 'vao': self.face([P(xa, ya, -0.02), P(xb, ya, -0.02), P(xb, yb, -0.02), P(xa, yb, -0.02)], tipo=VIDRO, sorte=sorte, andar=(andar % 16) / 16)
            else: self.face([P(xa, ya, -0.02), P(xb, ya, -0.02), P(xb, yb, -0.02), P(xa, yb, -0.02)], tipo=VIDRO, sorte=0.996, andar=0)
            return
        self.face([P(a, y0, 0), P(b, y0, 0), P(b, ya, 0), P(a, ya, 0)], LISO)
        self.face([P(a, yb, 0), P(b, yb, 0), P(b, y1, 0), P(a, y1, 0)], LISO)
        self.face([P(a, ya, 0), P(xa, ya, 0), P(xa, yb, 0), P(a, yb, 0)], COLUNA)
        self.face([P(xb, ya, 0), P(b, ya, 0), P(b, yb, 0), P(xb, yb, 0)], COLUNA)
        self.face([P(xa, ya, 0), P(xb, ya, 0), P(xb, ya, d), P(xa, ya, d)], LISO)
        self.face([P(xa, yb, d), P(xb, yb, d), P(xb, yb, 0), P(xa, yb, 0)], LISO)
        self.face([P(xa, ya, 0), P(xa, ya, d), P(xa, yb, d), P(xa, yb, 0)], LISO)
        self.face([P(xb, ya, d), P(xb, ya, 0), P(xb, yb, 0), P(xb, yb, d)], LISO)
        if tipo == 'vao':
            # Arrombado: o fundo escuro, um pedaço de parede pendurado.
            self.face([P(xa, ya, d), P(xb, ya, d), P(xb, yb, d), P(xa, yb, d)], QUEBRADO)
            c = self.r.uniform(0.25, 0.6)
            self.face([P(xa, ya, 0.004), P(xa + (xb - xa) * c, ya, 0.004), P(xa, ya + (yb - ya) * self.r.uniform(0.4, 0.9), 0.004)], QUEBRADO)
            return
        self.face([P(xa, ya, d), P(xb, ya, d), P(xb, yb, d), P(xa, yb, d)], tipo=VIDRO, sorte=self.r.random(), andar=(andar % 16) / 16)
        if tipo == 'varanda':
            # O parapeito, para fora.
            t, yp = -0.055, y0 + 0.40 * h
            self.face([P(a, y0, t), P(b, y0, t), P(b, yp, t), P(a, yp, t)], BEIRAL)
            self.face([P(a, yp, t), P(b, yp, t), P(b, yp, t + 0.018), P(a, yp, t + 0.018)], LISO)
            self.face([P(a, y0, 0), P(a, y0, t), P(a, yp, t), P(a, yp, 0)], LISO)
            self.face([P(b, y0, t), P(b, y0, 0), P(b, yp, 0), P(b, yp, t)], LISO)
            self.face([P(a, y0, 0), P(b, y0, 0), P(b, y0, t), P(a, y0, t)], LISO)

    def corpo(self, x0, x1, de, alturas, z0, z1, tras=True, lados='ed', rasga=1.0, ferros=2, jeito=None):
        """Um prédio: fachada na frente e atrás, os lados, e a ponta arrancada, coluna
        a coluna, cada uma na altura dela."""
        r = self.r
        n = len(alturas)
        w = (x1 - x0) / n
        self.fachada(x0, x1, de, alturas, z1, 1, jeito=jeito)
        if tras: self.fachada(x0, x1, de, alturas[::-1], z0, -1, jeito=jeito)
        y0 = de * ANDAR
        for i, alto in enumerate(alturas):
            a, b, y = x0 + i * w, x0 + (i + 1) * w, alto * ANDAR
            antes = alturas[i - 1] if i > 0 else (de if 'e' in lados else alto)
            depois = alturas[i + 1] if i < n - 1 else (de if 'd' in lados else alto)
            if antes < alto: self.face([(a, antes * ANDAR, z0), (a, antes * ANDAR, z1), (a, y, z1), (a, y, z0)], COLUNA if i == 0 else QUEBRADO)
            if depois < alto: self.face([(b, depois * ANDAR, z1), (b, depois * ANDAR, z0), (b, y, z0), (b, y, z1)], COLUNA if i == n - 1 else QUEBRADO)
            # A ponta: a laje rasgada, um resto de parede de cada lado e os ferros.
            if rasga <= 0:
                self.face([(a, y, z1), (b, y, z1), (b, y, z0), (a, y, z0)], QUEBRADO)
                continue
            m = (z0 + z1) / 2
            yl = y - ANDAR * 0.35 * r.random()
            self.face([(a, y, z1), (b, y, z1), (b, yl, m), (a, yl, m)], QUEBRADO)
            self.face([(a, yl, m), (b, yl, m), (b, y, z0), (a, y, z0)], QUEBRADO)
            for z, s in ((z1, 1), (z0, -1)):
                h1, h2 = (ANDAR * rasga * r.uniform(0.15, 1.15) for _ in range(2))
                c = r.uniform(0.2, 0.8)
                p, q, t = (a, y, z), (a + (b - a) * c, y, z), (a + (b - a) * c * r.uniform(0, 0.5), y + h1, z - s * 0.012)
                self.face([p, q, t] if s > 0 else [q, p, t], QUEBRADO)
                p, q, t = (a + (b - a) * c, y, z), (b, y, z), (b - (b - a) * (1 - c) * r.uniform(0, 0.5), y + h2, z - s * 0.012)
                self.face([p, q, t] if s > 0 else [q, p, t], QUEBRADO)
            for _ in range(ferros):
                self.ferro(r.uniform(a, b), y - 0.02, r.uniform(z0, z1), r.uniform(-0.09, 0.09), r.uniform(0.1, 0.34), r.uniform(-0.09, 0.09))
        if de > 0: self.face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], QUEBRADO)

    def laje(self, x0, x1, y, z0, z1, alto=0.036):
        self.caixa(x0, x1, y - alto / 2, y + alto / 2, z0, z1, LISO)

    def sombras(self, alcance=0.42, raios=26):
        """A sombra de cada canto: quantos raios, da face para fora, batem perto."""
        arvore = BVHTree.FromPolygons(self.pontos, self.faces)
        r = random.Random(5)
        dirs = []
        for i in range(raios):
            u, f = (i + 0.5) / raios, i * 2.399963
            s = math.sqrt(u)
            dirs.append((s * math.cos(f), s * math.sin(f), math.sqrt(1 - u)))
        saida = []
        for f in self.faces:
            c = [self.pontos[i] for i in f]
            meio = sum(c, Vector()) / len(c)
            normal = (c[1] - c[0]).cross(c[-1] - c[0])
            normal = normal.normalized() if normal.length > 1e-9 else Vector((0, 1, 0))
            t = normal.orthogonal().normalized()
            b = normal.cross(t)
            daFace = []
            for p in c:
                o = p.lerp(meio, 0.12) + normal * 0.004
                luz = 0.0
                for dx, dy, dz in dirs:
                    bate = arvore.ray_cast(o, t * dx + b * dy + normal * dz, alcance)
                    luz += 1.0 if bate[0] is None else min(bate[3] / alcance, 1.0) ** 1.5 * 0.6
                daFace.append(luz / raios)
            saida.append(daFace)
        return saida

    def objeto(self):
        malha = bpy.data.meshes.new(self.nome)
        malha.from_pydata([(p.x, -p.z, p.y) for p in self.pontos], [], self.faces)
        camada = malha.uv_layers.new(name='UVMap')
        cor = malha.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
        i = 0
        for uv, (tipo, sorte, andar), sombra in zip(self.uvs, self.tipos, self.sombras()):
            for (u, v), s in zip(uv, sombra):
                camada.data[i].uv = (u, v)
                cor.data[i].color = (s, tipo, sorte, andar)
                i += 1
        malha.update()
        o = bpy.data.objects.new(self.nome, malha)
        bpy.context.scene.collection.objects.link(o)
        return o


def pecas():
    A = ANDAR
    lista = []

    # A torre: três prumadas, a do meio mais alta, cada coluna arrancada na sua altura.
    p = Peca('Torre', 3)
    p.corpo(-0.5, -0.16, 0, [7, 8], -0.24, 0.2)
    p.corpo(-0.16, 0.2, 0, [10, 9], -0.28, 0.27)
    p.corpo(0.2, 0.5, 0, [7, 5], -0.2, 0.22)
    for k in (3, 6): p.laje(-0.19, 0.23, k * A, -0.31, 0.31)
    p.laje(-0.53, -0.15, 5 * A, -0.27, 0.24)
    lista.append(p)

    # A agulha: comprida, com a caixa d'água e a escada de fora.
    p = Peca('Agulha', 8)
    p.corpo(-0.27, 0.27, 0, [11, 12, 10], -0.2, 0.2)
    for k in (4, 8): p.laje(-0.31, 0.31, k * A, -0.23, 0.24)
    for k in range(1, 9): p.caixa(0.27, 0.36, (k + 0.05) * A, (k + 0.12) * A, -0.08, 0.1, LISO, sem='e')
    lista.append(p)

    # As lajes: o esqueleto, com os pilares, e um resto de parede.
    p = Peca('Lajes', 21)
    p.caixa(-0.13, 0.13, 0, 7.4 * A, -0.09, 0.09, COLUNA)
    for k in range(7):
        f = 1 - 0.07 * k
        x0, x1, z0, z1 = -0.5 * f + 0.05 * (k % 3), 0.46 * f, -0.3 * f, 0.32 * f
        p.laje(x0, x1, (k + 0.6) * A, z0, z1, 0.05)
        if k < 6:
            for x, z in ((x0 + 0.05, z1 - 0.05), (x1 - 0.05, z1 - 0.05), (x0 + 0.05, z0 + 0.05), (x1 - 0.05, z0 + 0.05)):
                if p.r.random() < 0.72: p.caixa(x - 0.018, x + 0.018, (k + 0.65) * A, (k + 1.5) * A, z - 0.018, z + 0.018, COLUNA, sem='cb')
        for _ in range(3): p.ferro(p.r.choice([x0, x1]), (k + 0.6) * A, p.r.uniform(z0, z1), p.r.uniform(-0.12, 0.12), p.r.uniform(-0.05, 0.12), p.r.uniform(-0.06, 0.06))
    p.fachada(-0.34, 0.02, 1, [4, 3], 0.25)
    lista.append(p)

    # O canto: duas fachadas em L.
    p = Peca('Canto', 34)
    p.corpo(-0.5, 0.22, 0, [5, 6, 6], -0.16, 0.12)
    p.corpo(0.22, 0.5, 0, [8, 7], -0.16, 0.5, tras=True)
    for k in (2, 4): p.laje(-0.53, 0.24, k * A, -0.18, 0.16)
    lista.append(p)

    # O bloco: curto e gordo, com os aparelhos de ar.
    p = Peca('Bloco', 41)
    p.corpo(-0.5, 0.5, 0, [5, 5, 4, 3], -0.36, 0.34, rasga=0.7)
    for x, k in ((-0.32, 0.4), (0.3, 1.5), (-0.1, 2.5)): p.caixa(x - 0.06, x + 0.06, k * A, (k + 0.42) * A, 0.34, 0.42, LISO, sem='t')
    for k in (1, 3): p.laje(-0.53, 0.53, k * A, -0.38, 0.38)
    lista.append(p)

    # A parede: uma fachada fina, rasgada em degraus em cima e embaixo.
    p = Peca('Parede', 55)
    for x0, x1, de, ate in ((-0.5, -0.25, 1, 6), (-0.25, 0.0, 0, 8), (0.0, 0.25, 0, 7), (0.25, 0.5, 1, 4)): p.corpo(x0, x1, de, [ate], -0.05, 0.05, ferros=3)
    for k in (2, 5): p.laje(-0.27, 0.27, k * A, -0.09, 0.13)
    lista.append(p)

    # O dente da coroa: uma torre que afina em degraus.
    p = Peca('Dente', 62)
    p.corpo(-0.42, 0.42, 0, [5, 6, 5], -0.24, 0.24, rasga=0.5, ferros=0)
    p.corpo(-0.28, 0.3, 5, [8, 9], -0.18, 0.17, rasga=0.6, ferros=1)
    p.corpo(-0.13, 0.17, 8, [11], -0.11, 0.1, rasga=1.4, ferros=5)
    p.laje(-0.46, 0.46, 3 * A, -0.28, 0.29)
    lista.append(p)

    # A presa: a lasca de um prédio, que acaba em ponta. É o que cerca a garganta.
    p = Peca('Presa', 73)
    lances = [(0.0, 0.30, 0.15, 0.0), (0.5, 0.245, 0.125, 0.015), (1.0, 0.17, 0.09, 0.05), (1.4, 0.085, 0.05, 0.10), (1.72, 0.006, 0.006, 0.17)]
    for (ya, xa, za, ca), (yb, xb, zb, cb) in zip(lances, lances[1:]):
        t = p.r.uniform(-0.02, 0.02)
        q = [(-xa, ya, ca + za), (xa, ya, ca + za), (xa, ya, ca - za), (-xa, ya, ca - za)]
        s = [(-xb + t, yb, cb + zb), (xb + t, yb, cb + zb), (xb + t, yb, cb - zb), (-xb + t, yb, cb - zb)]
        for i in range(4):
            j = (i + 1) % 4
            p.face([q[i], q[j], s[j], s[i]], QUEBRADO if i % 2 else BEIRAL)
    for k in range(5):
        y = 0.18 + 0.27 * k
        f = 1 - y / 1.9
        p.laje(-0.33 * f, 0.33 * f, y, -0.15 * f + 0.02 * k, 0.19 * f + 0.02 * k, 0.03)
        if k < 4: p.celula(-0.2 * f, 0.02 * f, y + 0.02, y + 0.25, 0.155 * f + 0.02 * k, 1, 0.02, 'janela', k)
        if k < 4: p.celula(0.02 * f, 0.2 * f, y + 0.02, y + 0.25, 0.155 * f + 0.02 * k, 1, 0.02, p.r.choice(['janela', 'vao']), k)
    for _ in range(5): p.ferro(p.r.uniform(-0.05, 0.05), p.r.uniform(1.2, 1.55), 0.1, p.r.uniform(-0.12, 0.12), p.r.uniform(0.2, 0.4), p.r.uniform(-0.04, 0.12), 0.009)
    lista.append(p)

    # O andar: o pedaço da garganta. As lajes para fora desenham o fundo da boca.
    p = Peca('Andar', 88)
    p.fachada(-0.5, 0.5, 0, [6, 6, 6], 0.04, 1, jeito={'pesos': (4, 0, 5, 2), 'arrombado': 0.2})
    p.face([(0.5, 0, -0.06), (-0.5, 0, -0.06), (-0.5, 6 * A, -0.06), (0.5, 6 * A, -0.06)], LISO)
    for k in range(1, 7): p.caixa(-0.5, 0.5, k * A - 0.03, k * A + 0.03, 0.04, 0.17, LISO, sem='ted')
    lista.append(p)

    # O caco: entulho com um resto de janela.
    p = Peca('Caco', 97)
    p.corpo(-0.42, 0.4, 0, [2, 3], -0.26, 0.24, rasga=1.0, ferros=3)
    lista.append(p)
    return lista


def folha(objetos, caminho):
    """A folha de conferência: cada peça de frente e de trás, com a sombra dos cantos."""
    cena = bpy.context.scene
    mat = bpy.data.materials.new('peca')
    mat.use_nodes = True
    nos, liga = mat.node_tree.nodes, mat.node_tree.links
    princ = next(n for n in nos if n.type == 'BSDF_PRINCIPLED')
    cor = nos.new('ShaderNodeVertexColor')
    cor.layer_name = 'Color'
    separa = nos.new('ShaderNodeSeparateColor')
    liga.new(cor.outputs['Color'], separa.inputs[0])
    mistura = nos.new('ShaderNodeMath')
    mistura.operation = 'POWER'
    liga.new(separa.outputs[0], mistura.inputs[0])
    mistura.inputs[1].default_value = 1.4
    liga.new(mistura.outputs[0], princ.inputs['Base Color'])
    liga.new(separa.outputs[1], princ.inputs['Metallic'])
    princ.inputs['Roughness'].default_value = 0.45
    for o in cena.objects: o.hide_render = True  # as peças da outra versão ficam todas na origem
    for i, o in enumerate(objetos):
        o.data.materials.append(mat)
        for k, giro in enumerate((28, 208)):
            copia = bpy.data.objects.new(f'{o.name}{k}', o.data)
            copia.matrix_world = Matrix.Translation((i * 1.45, 0, -k * 4.0)) @ Matrix.Rotation(math.radians(giro), 4, 'Z')
            cena.collection.objects.link(copia)
    camera = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cena.collection.objects.link(camera)
    cena.camera = camera
    camera.data.type, camera.data.ortho_scale = 'ORTHO', 15
    camera.location = (6.6, -20, 1.2)
    camera.rotation_euler = (math.radians(86), 0, 0)
    for giro, energia in (((50, 0, 35), 3.2), ((70, 0, -60), 0.9)):
        sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN'))
        sol.data.energy = energia
        sol.rotation_euler = [math.radians(g) for g in giro]
        cena.collection.objects.link(sol)
    cena.world = bpy.data.worlds.new('w')
    cena.world.color = (0.03, 0.03, 0.03)
    cena.render.resolution_x, cena.render.resolution_y = 1920, 1080
    cena.render.filepath = caminho
    bpy.ops.render.render(write_still=True)


argumentos = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
saida = os.path.abspath(argumentos[0]) if argumentos else os.path.join(RAIZ, 'material', 'queda', 'devorador', 'pecas-brutas.glb')
resto = argumentos[1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
objetos = [p.objeto() for p in pecas()]
cheias = list(objetos)
LEVE = True
objetos += [p.objeto() for p in pecas()]
for o in objetos:
    o.data.calc_loop_triangles()
    print('PECA', o.name, 'tri', len(o.data.loop_triangles), 'altura', round(max(v.co.z for v in o.data.vertices), 2))
os.makedirs(os.path.dirname(saida), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=saida, export_format='GLB', export_yup=True, export_materials='NONE', export_animations=False, export_tangents=False, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_active_vertex_color_when_no_material=True)
print('SALVO', saida, os.path.getsize(saida))
if resto: folha(objetos[len(cheias):] if 'leve' in resto[0] else cheias, resto[0])
