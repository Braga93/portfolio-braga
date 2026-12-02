# B7 v2, Etapa B: blockout dos dois bonecos, modelados do zero pelas
# referências do Braga (material/bonecos/v2/referencias/).
#
# As larguras de frente vêm da medição das imagens (bonecos_v2_medir_referencias.py):
# os dois têm 1,85 m, queixo em 1,61, ombros com 0,45 de largura, a barra do
# sobretudo em 0,34 e a do paletó em 0,93. As profundidades (vista de lado)
# não aparecem nas referências: são proposta nossa, pela anatomia.
#
# Blockout = as formas principais e as silhuetas. As peças ainda são volumes
# separados que se encostam (cabeça, pescoço, roupa, mãos); a malha única do
# corpo, a topologia final e os detalhes (rosto, dedos, costuras) são a Etapa C.
#
#   D:/blender/blender.exe -b --factory-startup -P tools/bonecos_v2_blockout.py
# Salva material/blender/b7-bonecos-v2-blockout.blend

import math
import os
import sys

import bpy
from mathutils import Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..'))
sys.path.insert(0, AQUI)
import bonecos_v2_formas as F  # noqa: E402

SAIDA = os.path.join(RAIZ, 'material', 'blender', 'b7-bonecos-v2-blockout.blend')


# ---------------------------------------------------------------- materiais
def materiais():
    M = F.material
    return {
        'pele': M('v2-pele', (0.62, 0.40, 0.29), 0.55),
        'cabelo-escolhido': M('v2-cabelo-escolhido', (0.012, 0.011, 0.012), 0.35),
        'cabelo-clone': M('v2-cabelo-clone', (0.16, 0.095, 0.05), 0.6),
        'sobretudo': M('v2-sobretudo', (0.012, 0.012, 0.013), 0.55),
        'calca-escolhido': M('v2-calca-escolhido', (0.014, 0.014, 0.015), 0.7),
        'terno': M('v2-terno', (0.035, 0.035, 0.038), 0.6),
        'camisa': M('v2-camisa', (0.80, 0.80, 0.78), 0.7),
        'gravata': M('v2-gravata', (0.010, 0.030, 0.016), 0.45),
        'sapato': M('v2-sapato', (0.008, 0.008, 0.009), 0.18),
        'lente': M('v2-lente', (0.004, 0.005, 0.006), 0.05),
        'metal': M('v2-metal', (0.75, 0.75, 0.72), 0.25, metal=1.0),
        'fone': M('v2-fone', (0.55, 0.57, 0.58), 0.35),
    }


# ------------------------------------------------------------------ cabeça
# (z, meia largura, frente, trás, centro y): crânio alto, rosto mais plano
# na frente, queixo à frente do pescoço.
CABECA = [
    (1.612, 0.020, 0.012, 0.010, -0.052),
    (1.625, 0.034, 0.022, 0.030, -0.040),
    (1.645, 0.048, 0.050, 0.050, -0.022),
    (1.670, 0.058, 0.080, 0.070, -0.008),
    (1.695, 0.064, 0.090, 0.088, 0.0),
    (1.720, 0.068, 0.094, 0.098, 0.0),
    (1.745, 0.068, 0.096, 0.104, 0.0),
    (1.775, 0.066, 0.094, 0.108, 0.002),
    (1.805, 0.060, 0.086, 0.103, 0.004),
    (1.828, 0.047, 0.070, 0.088, 0.006),
    (1.843, 0.028, 0.044, 0.058, 0.008),
]


def anel_cabeca(z, pontos, inflar=0.0, n=2.3):
    a, bf, bb, cy = F.interp(CABECA, z)
    return F.anel(z, a + inflar, bf + inflar, bb + inflar, n=n, cy=cy, pontos=pontos)


def cabeca(col, mat, nome):
    aneis = [F.anel(z, a, bf, bb, n=2.3, cy=cy, pontos=20) for z, a, bf, bb, cy in CABECA]
    partes = [F.loft(aneis, True, True, True)]
    # Nariz: uma cunha da ponte à base.
    T, P, B = Vector((0, -0.094, 1.728)), Vector((0, -0.118, 1.676)), Vector((0, -0.097, 1.664))
    L, R = Vector((0.017, -0.095, 1.67)), Vector((-0.017, -0.095, 1.67))
    partes.append(([T, P, B, L, R], [(0, 4, 1), (0, 1, 3), (4, 2, 1), (1, 2, 3)]))
    # Orelhas: placas com espessura, um pouco abertas para trás.
    contorno = [(0.0, 1.737), (0.016, 1.742), (0.027, 1.728), (0.026, 1.700), (0.016, 1.682), (0.004, 1.684)]
    for lado in (1, -1):
        dentro = [Vector((lado * 0.064, -0.002 + y, z)) for y, z in contorno]
        fora = [Vector((lado * (0.071 + 0.008 * y / 0.027), -0.002 + y, z)) for y, z in contorno]
        v, f = F.loft([dentro, fora], True, True, True)
        partes.append((v, f))
    v, f = F.juntar(*partes)
    return F.malha(nome, v, f, col, mat)


def pescoco(col, mat, nome):
    aneis = [F.anel(z, 0.05, 0.05, 0.055, cy=0.012 + 0.03 * (z - 1.48), pontos=12) for z in (1.46, 1.52, 1.58, 1.64)]
    v, f = F.loft(aneis, True, True, True)
    return F.malha(nome, v, f, col, mat)


def cabelo(col, mat, nome, linha, inflar, volume, espessura):
    """Casca sobre o crânio, cortada na linha do cabelo.

    linha: [(ângulo em graus a partir da frente, z da linha)], 0 = testa,
    180 = nuca. volume: quanto o topo sobe/estufa (penteado para trás)."""
    zs = [1.62 + 0.006 * i for i in range(40) if 1.62 + 0.006 * i < 1.846]
    aneis = []
    for z in zs:
        k = max(0.0, (z - 1.70) / 0.15)
        r = anel_cabeca(z, 36, inflar + volume * k)
        # Penteado para trás: o topo vai um pouco para trás.
        r = [p + Vector((0, 0.01 * k, 0.004 * k)) for p in r]
        aneis.append(r)
    v, f = F.loft(aneis, True, False, True)
    ob = F.malha(nome, v, f, col, mat)
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    tab = sorted(linha)

    def corte(x, y):
        ang = abs(math.degrees(math.atan2(x, -y)))
        return F.interp(tab, ang)[0]

    fora = [vv for vv in bm.verts if vv.co.z < corte(vv.co.x, vv.co.y)]
    bmesh.ops.delete(bm, geom=fora, context='VERTS')
    bm.to_mesh(ob.data)
    bm.free()
    m = ob.modifiers.new('espessura', 'SOLIDIFY')
    m.thickness = espessura
    m.offset = -1
    return ob


def oculos(col, mats, nome, meia_largura, meia_altura, n_lente):
    partes = []
    for lado in (1, -1):
        cx = lado * 0.032
        def contorno(y, s=1.0):
            pts = []
            for k in range(16):
                t = 2 * math.pi * k / 16
                c, sn = math.cos(t), math.sin(t)
                x = meia_largura * s * math.copysign(abs(c) ** (2 / n_lente), c)
                z = meia_altura * s * math.copysign(abs(sn) ** (2 / n_lente), sn)
                # A lente cai um pouco para fora (formato de óculos escuros).
                z -= 0.18 * abs(x) * (1 if x * lado > 0 else 0)
                pts.append(Vector((cx + x, y, 1.722 + z)))
            return pts
        partes.append(F.loft([contorno(-0.104), contorno(-0.109)], True, True, True))
        # Haste até a orelha.
        partes.append(F.tubo([Vector((lado * (0.032 + meia_largura), -0.105, 1.726)),
                              Vector((lado * 0.068, -0.06, 1.728)),
                              Vector((lado * 0.070, 0.005, 1.722))],
                             [(0.002, 0.003)] * 3, pontos=6))
    partes.append(F.tubo([Vector((-0.009, -0.108, 1.727)), Vector((0.009, -0.108, 1.727))], [(0.002, 0.002)] * 2, pontos=6))
    v, f = F.juntar(*partes)
    return F.malha(nome, v, f, col, mats['lente'])


# -------------------------------------------------------------- membros
def manga(lado, fim_z, raio_fim=(0.033, 0.037)):
    s = lado
    caminho = [Vector((s * 0.170, 0.0, 1.49)), Vector((s * 0.194, 0.004, 1.40)), Vector((s * 0.200, 0.008, 1.30)),
               Vector((s * 0.206, 0.012, 1.17)), Vector((s * 0.208, 0.002, 1.06)), Vector((s * 0.208, -0.008, fim_z))]
    raios = [(0.054, 0.062), (0.043, 0.053), (0.041, 0.05), (0.037, 0.045), (0.034, 0.041), raio_fim]
    return F.tubo(caminho, raios, pontos=14)


def mao(lado, punho_z):
    s = lado
    z = punho_z
    caminho = [Vector((s * 0.209, -0.006, z)), Vector((s * 0.208, -0.008, z - 0.05)), Vector((s * 0.206, -0.010, z - 0.095)),
               Vector((s * 0.203, -0.018, z - 0.14)), Vector((s * 0.198, -0.03, z - 0.168))]
    # a = espessura (X, vista de frente: fina), b = largura da mão (Y).
    raios = [(0.020, 0.028), (0.018, 0.042), (0.016, 0.044), (0.012, 0.038), (0.007, 0.025)]
    partes = [F.tubo(caminho, raios, pontos=10, tampa_inicio=True, tampa_fim=True)]
    # Polegar: sai da base da palma para a frente e para baixo.
    partes.append(F.tubo([Vector((s * 0.205, -0.03, z - 0.03)), Vector((s * 0.196, -0.048, z - 0.065)),
                          Vector((s * 0.192, -0.052, z - 0.095))],
                         [(0.012, 0.012), (0.010, 0.010), (0.007, 0.007)], pontos=8, tampa_fim=True))
    return F.juntar(*partes)


def calca(col, mat, nome, topo=0.99):
    partes = []
    quadril = [F.anel(z, a, 0.11, 0.12, n=2.2, pontos=16) for z, a in ((topo, 0.165), (0.93, 0.172), (0.875, 0.172))]
    partes.append(F.loft(quadril, True, True, True))
    for s in (1, -1):
        pontos = [(0.90, 0.088, 0.085, 0.09), (0.80, 0.094, 0.071, 0.077), (0.62, 0.115, 0.057, 0.064),
                  (0.46, 0.137, 0.053, 0.057), (0.30, 0.156, 0.050, 0.052), (0.15, 0.170, 0.046, 0.048),
                  (0.07, 0.173, 0.049, 0.053)]
        caminho = [Vector((s * cx, -0.004 if z < 0.6 else 0.0, z)) for z, cx, a, b in pontos]
        partes.append(F.tubo(caminho, [(a, b) for z, cx, a, b in pontos], pontos=14, tampa_fim=True))
    v, f = F.juntar(*partes)
    return F.malha(nome, v, f, col, mat)


def sapatos(col, mat, nome):
    partes = []
    for s in (1, -1):
        gira = math.radians(8) * s  # pontas um pouco para fora
        def p(x, y, z):
            return Vector((s * 0.173 + x * math.cos(gira) - y * math.sin(gira) * -1, x * math.sin(gira) + y * math.cos(gira), z))
        # Ao longo do pé, do calcanhar à ponta (a = meia largura, b = meia altura).
        caminho = [p(0, 0.075, 0.048), p(0, 0.04, 0.052), p(0, -0.04, 0.045), p(0, -0.12, 0.033),
                   p(0, -0.18, 0.024), p(0, -0.212, 0.018)]
        raios = [(0.037, 0.046), (0.043, 0.050), (0.049, 0.044), (0.051, 0.032), (0.043, 0.023), (0.024, 0.016)]
        partes.append(F.tubo(caminho, raios, pontos=12, n=2.4, frente=Vector((0, 0, 1)), tampa_inicio=True, tampa_fim=True))
        # Cano do sapato em volta do tornozelo, por baixo da barra da calça.
        partes.append(F.tubo([p(0, 0.02, 0.06), p(0, 0.02, 0.125)], [(0.040, 0.047), (0.038, 0.044)], pontos=12, tampa_fim=True))
    v, f = F.juntar(*partes)
    return F.malha(nome, v, f, col, mat)


def tronco_roupa(tabela, aberturas, pontos=24, n=2.2):
    """Anéis do tronco da roupa. aberturas: [(z, meia abertura em metros)]."""
    aneis = []
    for z, a, bf, bb, cy in tabela:
        g = F.interp(aberturas, z)[0]
        abre = min(g / max(a, 1e-3), 1.2)
        aneis.append(F.anel(z, a, bf, bb, n=n, cy=cy, pontos=pontos, abre=abre))
    return aneis


def roupa(col, mat, nome, aneis, espessura):
    v, f = F.loft(aneis, fechado=False)
    ob = F.malha(nome, v, f, col, mat, soldar=1e-5)
    m = ob.modifiers.new('espessura', 'SOLIDIFY')
    m.thickness = espessura
    m.offset = -1
    return ob


# ------------------------------------------------------------ escolhido
SOBRETUDO = [
    (0.33, 0.295, 0.145, 0.22, 0.02), (0.43, 0.272, 0.14, 0.20, 0.018), (0.55, 0.243, 0.135, 0.18, 0.015),
    (0.67, 0.218, 0.13, 0.165, 0.012), (0.80, 0.195, 0.125, 0.15, 0.01), (0.90, 0.178, 0.12, 0.14, 0.008),
    (1.00, 0.165, 0.118, 0.13, 0.006), (1.10, 0.152, 0.112, 0.118, 0.004), (1.20, 0.148, 0.11, 0.11, 0.0),
    (1.30, 0.162, 0.118, 0.115, 0.0), (1.38, 0.180, 0.125, 0.12, 0.0), (1.44, 0.195, 0.125, 0.12, 0.0),
    (1.48, 0.208, 0.12, 0.12, 0.0), (1.505, 0.205, 0.112, 0.116, 0.004), (1.525, 0.182, 0.102, 0.106, 0.006),
    (1.545, 0.14, 0.088, 0.092, 0.008), (1.565, 0.074, 0.066, 0.074, 0.012),
]
# A fenda: fechada até o quadril, abre devagar e se alarga perto da barra.
FENDA = [(0.33, 0.10), (0.45, 0.035), (0.62, 0.012), (0.85, 0.003), (1.0, 0.0), (1.6, 0.0)]


def escolhido(mats):
    col = bpy.data.collections.new('v2-escolhido')
    bpy.context.scene.collection.children.link(col)
    obs = [cabeca(col, mats['pele'], 'v2-escolhido-cabeca'), pescoco(col, mats['pele'], 'v2-escolhido-pescoco')]
    obs.append(cabelo(col, mats['cabelo-escolhido'], 'v2-escolhido-cabelo',
                      [(0, 1.772), (12, 1.782), (35, 1.778), (60, 1.752), (90, 1.737), (120, 1.70), (150, 1.67), (180, 1.655)],
                      inflar=0.004, volume=0.020, espessura=0.010))
    obs.append(oculos(col, mats, 'v2-escolhido-oculos', 0.025, 0.010, 2.3))
    obs.append(roupa(col, mats['sobretudo'], 'v2-escolhido-sobretudo', tronco_roupa(SOBRETUDO, FENDA), 0.012))
    # Gola alta reta, com o pequeno V na frente.
    gola = [F.anel(z, a, b, b + 0.004, n=2.2, cy=0.012, pontos=20, abre=g / a)
            for z, a, b, g in ((1.552, 0.066, 0.066, 0.008), (1.585, 0.062, 0.062, 0.012), (1.612, 0.063, 0.063, 0.018))]
    obs.append(roupa(col, mats['sobretudo'], 'v2-escolhido-gola', gola, 0.008))
    v, f = F.juntar(manga(1, 0.965), manga(-1, 0.965))
    m = F.malha('v2-escolhido-mangas', v, f, col, mats['sobretudo'])
    s = m.modifiers.new('espessura', 'SOLIDIFY')
    s.thickness, s.offset = 0.008, -1
    obs.append(m)
    v, f = F.juntar(mao(1, 0.975), mao(-1, 0.975))
    obs.append(F.malha('v2-escolhido-maos', v, f, col, mats['pele']))
    obs.append(calca(col, mats['calca-escolhido'], 'v2-escolhido-calca'))
    obs.append(sapatos(col, mats['sapato'], 'v2-escolhido-sapatos'))
    return col, obs


# ---------------------------------------------------------------- clone
PALETO = [
    (0.93, 0.174, 0.118, 0.13, 0.006), (0.95, 0.172, 0.118, 0.128, 0.006), (1.00, 0.168, 0.116, 0.125, 0.005),
    (1.10, 0.155, 0.11, 0.115, 0.003), (1.20, 0.148, 0.108, 0.11, 0.0), (1.30, 0.165, 0.118, 0.115, 0.0),
    (1.38, 0.185, 0.125, 0.12, 0.0), (1.44, 0.20, 0.125, 0.12, 0.0), (1.48, 0.21, 0.12, 0.12, 0.0),
    (1.505, 0.208, 0.112, 0.116, 0.004), (1.525, 0.185, 0.102, 0.106, 0.006), (1.545, 0.142, 0.088, 0.092, 0.008),
    (1.565, 0.072, 0.068, 0.076, 0.012),
]
# O V das lapelas fecha no primeiro botão (1,27); abaixo do segundo (1,13) as
# frentes se afastam até a barra.
DECOTE = [(0.93, 0.045), (0.98, 0.03), (1.05, 0.012), (1.13, 0.0), (1.27, 0.0), (1.36, 0.02),
          (1.44, 0.038), (1.50, 0.05), (1.57, 0.056)]


def clone(mats):
    col = bpy.data.collections.new('v2-clone')
    bpy.context.scene.collection.children.link(col)
    obs = [cabeca(col, mats['pele'], 'v2-clone-cabeca'), pescoco(col, mats['pele'], 'v2-clone-pescoco')]
    obs.append(cabelo(col, mats['cabelo-clone'], 'v2-clone-cabelo',
                      [(0, 1.797), (25, 1.792), (45, 1.785), (70, 1.765), (90, 1.738), (120, 1.705), (150, 1.675), (180, 1.665)],
                      inflar=0.003, volume=0.007, espessura=0.007))
    obs.append(oculos(col, mats, 'v2-clone-oculos', 0.026, 0.0105, 3.5))
    obs.append(roupa(col, mats['terno'], 'v2-clone-paleto', tronco_roupa(PALETO, DECOTE), 0.01))
    # Camisa por dentro (só aparece no V) e o colarinho em volta do pescoço.
    camisa = [F.anel(z, a * 0.9, bf * 0.92, bb * 0.92, n=2.2, cy=cy, pontos=20) for z, a, bf, bb, cy in PALETO if z >= 1.1]
    v, f = F.loft(camisa, True, True, True)
    obs.append(F.malha('v2-clone-camisa', v, f, col, mats['camisa']))
    colar = [F.anel(z, a, b, b + 0.004, n=2.2, cy=0.012, pontos=20, abre=g / a)
             for z, a, b, g in ((1.535, 0.062, 0.062, 0.012), (1.565, 0.058, 0.058, 0.016), (1.588, 0.058, 0.058, 0.02))]
    obs.append(roupa(col, mats['camisa'], 'v2-clone-colarinho', colar, 0.006))
    # Lapelas: placas dobradas sobre o peito, ao longo do V.
    partes = []
    for s in (1, -1):
        borda, fora = [], []
        for z, larg in ((1.565, 0.03), (1.52, 0.05), (1.47, 0.058), (1.44, 0.05), (1.36, 0.04), (1.29, 0.018), (1.27, 0.002)):
            g = F.interp(DECOTE, z)[0]
            a, bf, bb, cy = F.interp(PALETO, z)
            yb = -bf * math.sqrt(max(0.0, 1 - (g / a) ** 2)) - 0.004
            borda.append(Vector((s * g, yb, z)))
            xf = g + larg
            yf = -bf * math.sqrt(max(0.0, 1 - (xf / a) ** 2)) - 0.004
            fora.append(Vector((s * xf, yf, z)))
        partes.append(F.loft([borda, fora], fechado=False))
    v, f = F.juntar(*partes)
    lap = F.malha('v2-clone-lapelas', v, f, col, mats['terno'])
    sm = lap.modifiers.new('espessura', 'SOLIDIFY')
    sm.thickness, sm.offset = 0.005, 1
    obs.append(lap)
    # Gravata: nó no colarinho, lâmina até a cintura (por dentro do paletó).
    gravata = F.tubo([Vector((0, -0.105, 1.556)), Vector((0, -0.112, 1.51)), Vector((0, -0.118, 1.42)),
                      Vector((0, -0.117, 1.30)), Vector((0, -0.112, 1.21))],
                     [(0.013, 0.009), (0.012, 0.004), (0.018, 0.004), (0.024, 0.004), (0.026, 0.004)],
                     pontos=8, n=4, tampa_inicio=True, tampa_fim=True)
    obs.append(F.malha('v2-clone-gravata', *gravata, col, mats['gravata']))
    v, f = F.juntar(manga(1, 0.945), manga(-1, 0.945))
    m = F.malha('v2-clone-mangas', v, f, col, mats['terno'])
    s2 = m.modifiers.new('espessura', 'SOLIDIFY')
    s2.thickness, s2.offset = 0.008, -1
    obs.append(m)
    # Punhos brancos aparecendo abaixo da manga.
    punhos = F.juntar(*[F.tubo([Vector((s * 0.210, -0.008, 0.955)), Vector((s * 0.209, -0.009, 0.932))],
                               [(0.031, 0.035), (0.03, 0.034)], pontos=12) for s in (1, -1)])
    obs.append(F.malha('v2-clone-punhos', *punhos, col, mats['camisa']))
    v, f = F.juntar(mao(1, 0.94), mao(-1, 0.94))
    obs.append(F.malha('v2-clone-maos', v, f, col, mats['pele']))
    obs.append(calca(col, mats['terno'], 'v2-clone-calca'))
    obs.append(sapatos(col, mats['sapato'], 'v2-clone-sapatos'))
    # Detalhes que a referência mostra (só a posição, no blockout):
    # botões, bolsos com aba, prendedor da gravata, broche, fone em espiral.
    def caixa(c, meia):
        cx, cy, cz = c
        hx, hy, hz = meia
        vs = [Vector((cx + dx * hx, cy + dy * hy, cz + dz * hz)) for dz in (-1, 1) for dy in (-1, 1) for dx in (-1, 1)]
        fs = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
        return vs, fs
    det = [caixa((0, -0.121, 1.27), (0.007, 0.003, 0.007)), caixa((0, -0.118, 1.13), (0.007, 0.003, 0.007))]
    for s in (1, -1):
        det.append(caixa((s * 0.095, -0.120, 1.03), (0.045, 0.004, 0.012)))
    obs.append(F.malha('v2-clone-botoes-bolsos', *F.juntar(*det), col, mats['terno']))
    obs.append(F.malha('v2-clone-prendedor', *caixa((0, -0.124, 1.44), (0.02, 0.002, 0.0025)), col, mats['metal']))
    obs.append(F.malha('v2-clone-broche', *F.tubo([Vector((0.118, -0.126, 1.485)), Vector((0.118, -0.132, 1.485))],
                                                  [(0.008, 0.008)] * 2, pontos=10, frente=Vector((0, 0, 1)),
                                                  tampa_inicio=True, tampa_fim=True), col, mats['metal']))
    espiral = []
    for i in range(70):
        k = i / 69
        ang = k * 2 * math.pi * 11
        base = Vector((-0.074, 0.028, 1.69)).lerp(Vector((-0.064, 0.05, 1.548)), k)
        espiral.append(base + Vector((math.cos(ang) * 0.006, math.sin(ang) * 0.006, 0)))
    obs.append(F.malha('v2-clone-fone', *F.tubo(espiral, [(0.0016, 0.0016)] * len(espiral), pontos=5), col, mats['fone']))
    return col, obs


def principal():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = materiais()
    for fig, fazer in (('escolhido', escolhido), ('clone', clone)):
        col, obs = fazer(mats)
        raiz = bpy.data.objects.new(f'v2-{fig}-raiz', None)
        col.objects.link(raiz)
        for o in obs:
            o.parent = raiz
    os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=SAIDA)
    for o in bpy.data.objects:
        if o.type == 'MESH':
            print('OBJ', o.name, len(o.data.vertices), 'v', len(o.data.polygons), 'f')


if __name__ == '__main__':
    principal()
