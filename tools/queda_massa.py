# Queda (B7), F2b: a massa de clones (docs/queda/Plano da queda.md, "F2b ·
# Protótipo da massa"). Dezenove cópias do clone numa bola: por dentro, corpos
# passando por cima de corpos, sem parar; por fora, as mãos que tentam alcançar
# o escolhido e, no fim, alcançam. Sai daqui material/blender/queda-massa.blend,
# com os dois clipes em faixas do NLA ('laco' e 'historia'), e as prévias. Quem
# confere o movimento é tools/queda_fluidez.py (a mesa de fluidez); quem exporta
# para o site é tools/queda_massa_exportar.py.
#
# A BOLA é um novelo de três anéis: cada anel é uma corrente fechada de cinco corpos
# em volta do centro, cada corpo com a barriga para dentro e a cabeça no rumo do
# anel. Os anéis têm raios e inclinações diferentes, então um passa por cima do
# outro onde se cruzam; o primeiro fica quase no plano da tela, e os corpos dele
# aparecem de perfil no contorno. Todos rastejam ao longo do próprio anel.
#
# O LAÇO. Um corpo leva uma jornada (cinco laços) para dar a volta no anel, e a
# atuação dele ao longo da jornada não se repete: as braçadas têm intervalos
# diferentes. O corpo j do anel está sempre um laço à frente do corpo j−1 na
# mesma jornada; no fim do laço, cada corpo chegou exatamente aonde o da frente
# estava no começo, na mesma pose. Como os clones são iguais, o laço emenda sem
# salto, e num mesmo instante nenhum corpo do anel está no mesmo ponto da
# braçada que o vizinho.
#
# A BRAÇADA é a do nado da F2: as poses 'estica', 'agarra' e 'puxa' da F1 mais
# as duas de passagem de tools/queda_quadros.py. Quem rasteja tem o corpo
# curvado em volta da bola e a perna do outro lado subindo e empurrando; quem
# alcança usa o corpo reto do nado. Os tempos são os do vídeo do Braga
# (docs/queda/Referências.md): a mão sobe em 0,6 s e puxa em 1,3 s, e sai uma
# braçada a cada 2,9 s (no vídeo, 2,6 s; aqui o corpo inteiro para um instante
# entre uma e outra, como a mesa de fluidez pede).
#
# A HISTÓRIA (tocada pela rolagem; os quadros se ligam ao progresso por MARCOS):
# a bola chega de cima e para acima do escolhido; quatro corpos saem de dentro
# dela, de cabeça, na direção dele; três esticam o braço, um de cada vez e cada
# vez mais perto (os três quase, em 0,65, 0,71 e 0,77), e fecham a mão no
# vazio; em 0,80 a quarta mão fecha no pulso dele, outras duas fecham em
# seguida, e a bola desce sobre ele enquanto as mãos seguram.
#
# FLUIDEZ (docs/animation/receita-da-fluidez.md). Cada osso percorre as suas
# chaves no próprio tempo, com o atraso da cascata medida nos alcances reais
# (tronco antes; antebraço e punho depois), e com a velocidade em sino
# (ease_sino, pico a 40%). O parâmetro de cada osso é o ângulo que ele próprio
# gira, então o sino vale para cada parte, não só para a mão. Entre a subida e
# a puxada e entre uma braçada e a outra, cada parte para.
#
#   D:/blender/blender.exe -b --factory-startup -P tools/queda_massa.py -- [--barro] [--px=N] [--previa=h[:l],...] [--so=nome,...]
#
# Sem --previa, grava as ações e o .blend. Com --previa, só renderiza os quadros
# pedidos da história (h; o laço fica em l, ou em h módulo o laço) em
# material/queda/massa/previa, sem gravar nada. --so mostra só os corpos
# citados. --barro e --px são os de tools/queda_poses.py.

import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import queda_poses as QP  # noqa: E402  (as poses e o render da F1)
import queda_quadros as QQ  # noqa: E402  (as chaves de passagem e as curvas do nado da F2)
from gestos_alcance import ease_inout, ease_sino  # noqa: E402

sys.stdout.reconfigure(encoding='utf-8', errors='replace')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PREVIA = next((a.split('=')[1] for a in args if a.startswith('--previa=')), None)
SO = next((a.split('=')[1].split(',') for a in args if a.startswith('--so=')), None)
cena = QP.cena
V = QP.V

FPS = 30
SAIDA = os.path.join(QP.RAIZ, 'material', 'queda', 'massa')
BLEND = os.path.join(QP.RAIZ, 'material', 'blender', 'queda-massa.blend')
os.makedirs(os.path.join(SAIDA, 'previa'), exist_ok=True)

# ------------------------------------------------------------------ a bola
# Os anéis: raio (m), a normal do plano do anel, onde começa a contar o ângulo
# (graus), o sentido em que os corpos andam e o deslocamento na jornada
# (quadros), para os anéis não baterem o mesmo tempo. O quadro é o da tela antes
# do giro da câmera, como em queda_poses.py: X para a direita, Z para cima e Y
# para longe da câmera.
ANEIS = [
    dict(raio=1.40, normal=(0.22, 0.96, 0.15), giro0=20, sentido=1, atraso=0),
    dict(raio=1.22, normal=(0.80, 0.45, 0.40), giro0=75, sentido=-1, atraso=37),
    dict(raio=1.05, normal=(-0.72, 0.42, 0.55), giro0=140, sentido=1, atraso=91),
]
CORPOS_POR_ANEL = 5

# ------------------------------------------------------------------ a braçada
# Em quadros de 30 qps a partir do instante em que o úmero sai. O vídeo do
# Braga dá a subida (0,6 s) e a puxada; entre as duas a mão assenta (os dedos
# fecham e as partes atrasadas chegam).
SUBIDA = 18
ASSENTA = 9
PUXADA = 38
BRACADA = SUBIDA + ASSENTA + PUXADA
# Cascata: quantos quadros cada parte sai depois do úmero (negativo: antes).
# Os números de tools/gestos_alcance.py (coluna −6, peito −5, pescoço e cabeça
# −4, clavícula −2, antebraço +4, punho +8), com a cabeça um quadro depois do
# pescoço; as pernas reagem logo depois do braço, cada uma no seu tempo, o
# corpo só anda depois que o braço começa a puxar, e os dedos vêm por último.
# Nenhum par de partes tem o mesmo número: nenhuma começa nem para na mesma
# chave que outra.
ATRASOS = [('Spine_03', -6), ('Chest_04', -5), ('Neck_05', -4), ('Head_06', -3), ('Arm.', -2), ('UpArm.', 0),
           ('LowArm.', 4), ('Palm.', 8), ('UpLeg.R', 3), ('LowLeg.R', 5), ('Foot.R', 7),
           ('UpLeg.L', 1), ('LowLeg.L', 6), ('Foot.L', 9)]
ATRASO_DO_CORPO = 2
ATRASO_DOS_DEDOS = 11
ANTES = -min(d for _, d in ATRASOS)  # quanto a primeira parte sai antes do úmero
DEPOIS = max(d for _, d in ATRASOS)  # quanto a última parte chega depois dele
CHEGA = SUBIDA + dict(ATRASOS)['Palm.']  # a mão chega ao alto tantos quadros depois de o úmero sair
# Os dedos de quem alcança, no tempo deles (depois do atraso): abrem em garra
# enquanto a mão sobe, viram gancho quando ela chega e fecham em punho logo
# depois, com uma parada entre um gesto e o outro.
DEDOS_ABREM = 8
DEDOS_GANCHO = (19, 23)
DEDOS_FECHAM = (30, 35)

# Quem rasteja: quando sai cada braçada ao longo da jornada (direita, esquerda,
# direita...). Os intervalos variam em volta de 88 quadros, e entre o fim de
# uma braçada e o começo da outra o corpo inteiro fica parado pelo menos 4
# quadros. São doze braçadas para cinco corpos: como doze e cinco não têm
# divisor comum, os corpos de um anel nunca saem juntos (com dez, as braçadas
# de todos caíam nos mesmos dois quadros do laço, e a bola inteira parava).
INTERVALOS = [84, 92, 88, 86, 90, 86, 90, 86, 88, 86, 88, 86]
assert len(INTERVALOS) % 2 == 0 and math.gcd(len(INTERVALOS), CORPOS_POR_ANEL) == 1
assert min(INTERVALOS) >= ANTES + BRACADA + DEPOIS + 4
INICIOS = [sum(INTERVALOS[:k]) + ANTES for k in range(len(INTERVALOS))]
JORNADA = sum(INTERVALOS)
LACO = JORNADA // CORPOS_POR_ANEL  # 210 quadros: 7 s
assert JORNADA % CORPOS_POR_ANEL == 0

# ------------------------------------------------------------------ as poses de quem rasteja
# No quadro do corpo, como em queda_poses.py: a cabeça é +Z (aqui, o rumo do
# anel), o peito olha para −Y (aqui, para o centro da bola) e a esquerda é +X.


def rx(v, graus):
    """Gira em volta do X do corpo: graus positivos levam +Z para −Y (para
    dentro da bola)."""
    a = math.radians(graus)
    c, s = math.cos(a), math.sin(a)
    return Vector((v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c)).normalized()


# O corpo curva em volta da bola: tantos graus por metro ao longo dele quanto o
# raio do anel pede (1 / raio). O braço inteiro gira com o ombro para dentro da
# curva: no alto, a mão vai buscar adiante, em volta da bola. Os números abaixo
# são metros ao longo do corpo, a partir do abdômen: onde está cada parte.
ONDE = {'Spine_03': 0.15, 'Chest_04': 0.5, 'olha': 0.9}
ONDE_O_BRACO = {'peito': 0.5, 'sobe': 0.62, 'estica': 0.76, 'agarra': 0.84, 'puxa-meio': 0.66}
# O tronco: quanto pende para o lado do braço que trabalha (x) e quanto da
# curva mantém (ele estica para alcançar).
TRONCO = {'peito': (0.0, 1.0), 'sobe': (-0.03, 0.95), 'estica': (-0.07, 0.85), 'agarra': (-0.14, 0.7), 'puxa-meio': (-0.08, 0.85)}
# As pernas, escritas para a esquerda. Estendida: acompanha a curva pelo
# quadril; o joelho só dobra para trás, então a canela não entra na bola. Alta:
# a de 'escala' da F1, com a coxa mais para o lado, para o joelho não furar a
# bola.
PERNA_ESTENDIDA = {'UpLeg.L_036': V(0.10, -0.65, -1), 'LowLeg.L_037': V(0.08, -0.50, -1), 'Foot.L_038': V(0.04, -0.9, -1)}
PERNA_ALTA = {'UpLeg.L_036': V(0.62, -0.62, 0.30), 'LowLeg.L_037': V(0.10, 0.05, -1), 'Foot.L_038': V(0.05, -0.6, -0.8)}
# Quanto a perna do outro lado já subiu em cada chave (0 estendida, 1 alta).
JOELHO = {'peito': 0.0, 'sobe': 0.35, 'estica': 0.75, 'agarra': 1.0, 'puxa-meio': 0.55}
# As mãos de quem rasteja não mudam: meia garra. A 37 px por metro, dedo não lê.
MAO_QUE_RASTEJA = dict(QP.ESPERA, palma=(0, -1, 0.2))
CHAVES_SUBIDA = ['peito', 'sobe', 'estica', 'agarra']
CHAVES_PUXADA = ['agarra', 'puxa-meio', 'peito']
PALMA = QQ.PALMA


def mistura(a, b, w):
    return {n: (Vector(a[n]) * (1 - w) + Vector(b[n]) * w).normalized() for n in a}


def chave_do_rastejo(chave, lado, raio):
    """A pose-chave de quem rasteja num anel de raio 'raio', com o braço 'lado'
    trabalhando."""
    pende, curva = TRONCO[chave]
    graus = math.degrees(1 / raio)  # por metro ao longo do corpo
    ossos = {
        'Spine_03': rx(V(pende * 0.3, 0, 1), graus * ONDE['Spine_03'] * curva),
        'Chest_04': rx(V(pende, 0, 1), graus * ONDE['Chest_04'] * curva),
    }
    ossos.update(mistura(PERNA_ESTENDIDA, PERNA_ALTA, JOELHO[chave]))  # a esquerda sobe quando o braço direito trabalha
    ossos.update(QQ.espelho(PERNA_ESTENDIDA))
    ossos.update({n: rx(v, graus * ONDE_O_BRACO[chave]) for n, v in QQ.BRACO[chave].items()})
    ossos.update(QQ.espelho({n: rx(v, graus * ONDE_O_BRACO['peito']) for n, v in QQ.BRACO['peito'].items()}))
    olha = rx(V(pende * 1.5, 0, 1), graus * ONDE['olha'])  # para onde vai, em volta da bola
    if lado == 'L':
        ossos = QQ.espelho(ossos)
        olha = Vector((-olha[0], olha[1], olha[2]))
    return {'cabeca': (0, 0, 1), 'rosto': (0, -1, 0), 'olha': tuple(olha), 'olha_ate': 55, 'ossos': ossos,
            'maos': {'r': MAO_QUE_RASTEJA, 'l': QQ.espelho_mao(MAO_QUE_RASTEJA)},
            'dobradicas': QQ.DOBRADICAS + ['UpLeg.L_036', 'UpLeg.R_040']}


# ------------------------------------------------------------------ curvas
def atraso(nome):
    if QQ.eh_dedo(nome):
        return ATRASO_DOS_DEDOS
    for prefixo, d in ATRASOS:
        if nome.startswith(prefixo):
            return d
    return 0


# O antebraço e a mão vão direto da primeira à última chave de cada trecho.
# Pelas chaves de passagem eles iam e voltavam (o giro do antebraço muda de uma
# chave para a outra), e a mesa de fluidez lia duas ações coladas, sem pausa.
SO_AS_PONTAS = ('LowArm.', 'Palm.')


def curva_do_osso(nome, quats):
    """Os quaternions de um osso nas chaves de um trecho, com o parâmetro de
    cada chave (0 a 1) pelo ângulo que o osso já girou até ela. Uma chave em
    que o osso não saiu do lugar não entra."""
    if nome.startswith(SO_AS_PONTAS):
        quats = [quats[0], quats[-1]]
    quats = QQ.alinhar([np.array(q, dtype=float) for q in quats])
    chaves, ts = [quats[0]], [0.0]
    for q in quats[1:]:
        angulo = 2 * math.acos(min(1.0, abs(float(np.dot(chaves[-1], q)))))
        if angulo > 1e-4:
            chaves.append(q)
            ts.append(ts[-1] + angulo)
    if len(chaves) < 2:
        return None  # o osso não se mexe neste trecho
    return [t / ts[-1] for t in ts], chaves


def no_trecho(curva, parado, w):
    """O osso em w (0 a 1) do trecho: de chave em chave pelo caminho mais curto,
    andando o mesmo ângulo a cada passo de w. Assim a velocidade dele é a do
    ease, um sino só. (A curva de Catmull-Rom do nado da F2 dava um pico no
    começo de quem ficava parado entre as duas primeiras chaves; a mesa de
    fluidez apontou.)"""
    if curva is None:
        return parado
    ts, chaves = curva
    i = max(k for k in range(len(ts) - 1) if ts[k] <= w) if w > 0 else 0
    return QQ.slerp(chaves[i], chaves[i + 1], (w - ts[i]) / (ts[i + 1] - ts[i]))


class Bracada:
    """As curvas de todos os ossos na braçada de cada lado, para um jeito de
    posar: 'posar(chave, lado)' devolve a pose no formato de queda_poses.py."""

    def __init__(self, rig, posar, dedos_vivos=False, conferir=None):
        self.ossos = [pb.name for pb in rig.pose.bones]
        self.dedos_vivos = dedos_vivos
        self.chaves, self.maos = {}, {}
        for lado in 'RL':
            for chave in sorted(set(CHAVES_SUBIDA + CHAVES_PUXADA)):
                nome = f'massa-{chave}-{lado}'
                QP.CLONE[nome] = posar(chave, lado)
                QP.posar_clone(rig, nome)
                if conferir:
                    QP.conferir_juntas(rig, QP.JUNTAS_CLONE, 'clone', f'{conferir}-{chave}-{lado}')
                self.chaves[chave, lado] = {n: np.array(q) for n, (_, q) in QQ.capturar(rig).items()}
                if chave == 'agarra':  # onde fica a mão no alto, a partir do abdômen, no espaço do boneco
                    self.maos[lado] = rig.pose.bones[PALMA[lado]].tail - rig.pose.bones['Spine_03'].head
        self.descanso = self.chaves['peito', 'R']
        difere = max(float(np.abs(self.descanso[n] - self.chaves['peito', 'L'][n]).max()) for n in self.ossos)
        if difere > 1e-3:
            print('AVISO o descanso não é igual dos dois lados:', round(difere, 4))
        self.curvas = {}
        for lado in 'RL':
            for nome in self.ossos:
                self.curvas[lado, 'subida', nome] = curva_do_osso(nome, [self.chaves[c, lado][nome] for c in CHAVES_SUBIDA])
                self.curvas[lado, 'puxada', nome] = curva_do_osso(nome, [self.chaves[c, lado][nome] for c in CHAVES_PUXADA])
        self.animados = sorted({n for (_, _, n), c in self.curvas.items() if c is not None})
        QP.zerar(rig)

    def osso(self, nome, lado, desde, segura=False):
        """O quaternion do osso 'desde' quadros depois de a braçada do lado
        'lado' chegar a ele (já com o atraso dele descontado). Com 'segura', a
        mão fica no alto, fechada no que pegou, e o braço não puxa."""
        if lado is None or desde <= 0:
            return self.descanso[nome]
        if self.dedos_vivos and QQ.eh_dedo(nome):
            return self.dedo(nome, lado, desde)
        alto = self.chaves['agarra', lado][nome]
        if desde <= SUBIDA:
            return no_trecho(self.curvas[lado, 'subida', nome], self.descanso[nome], ease_sino(desde / SUBIDA, 0.4))
        if segura or desde <= SUBIDA + ASSENTA:
            return alto
        if desde <= BRACADA:
            return no_trecho(self.curvas[lado, 'puxada', nome], alto, ease_sino((desde - SUBIDA - ASSENTA) / PUXADA, 0.4))
        return self.descanso[nome]

    def dedo(self, nome, lado, desde):
        punho, garra, gancho = self.descanso[nome], self.chaves['estica', lado][nome], self.chaves['agarra', lado][nome]
        if desde <= DEDOS_ABREM:
            return QQ.slerp(punho, garra, ease_inout(desde / DEDOS_ABREM))
        if desde <= DEDOS_GANCHO[0]:
            return garra
        if desde <= DEDOS_GANCHO[1]:
            return QQ.slerp(garra, gancho, ease_inout((desde - DEDOS_GANCHO[0]) / (DEDOS_GANCHO[1] - DEDOS_GANCHO[0])))
        if desde <= DEDOS_FECHAM[0]:
            return gancho
        if desde <= DEDOS_FECHAM[1]:
            return QQ.slerp(gancho, punho, ease_inout((desde - DEDOS_FECHAM[0]) / (DEDOS_FECHAM[1] - DEDOS_FECHAM[0])))
        return punho


# ------------------------------------------------------------------ quem rasteja
def bracada_da_jornada(nome, u):
    """Em que braçada o osso está no ponto u da jornada: o lado e há quantos
    quadros ela chegou a ele."""
    t = (u - atraso(nome)) % JORNADA
    antes = [k for k, s in enumerate(INICIOS) if s <= t]
    i = antes[-1] if antes else len(INICIOS) - 1  # antes da primeira: ainda é a última da volta anterior
    return 'RL'[i % 2], (t - INICIOS[i]) % JORNADA


def andado(u):
    """Quanto da volta no anel o corpo já deu no ponto u da jornada (0 a 1): um
    passo por braçada, na puxada, em sino."""
    t = (u - ATRASO_DO_CORPO) % JORNADA
    passo = 1.0 / len(INICIOS)
    return sum(passo * ease_sino(min(max((t - s - SUBIDA - ASSENTA) / PUXADA, 0.0), 1.0), 0.4) for s in INICIOS)


def base_do_anel(anel):
    n = Vector(anel['normal']).normalized()
    cima = Vector((0, 0, 1))
    e1 = (cima - n * cima.dot(n)).normalized()
    return e1, n.cross(e1)


def no_anel(anel, j, quadro, ancora):
    """Onde está, para onde aponta e que pose tem o corpo j do anel no quadro
    do laço. O corpo j está j laços à frente na jornada."""
    u = (j * LACO + quadro + anel['atraso']) % JORNADA
    a = math.radians(anel['giro0']) + anel['sentido'] * 2 * math.pi * andado(u)
    e1, e2 = anel['base']
    fora = e1 * math.cos(a) + e2 * math.sin(a)
    rumo = (e2 * math.cos(a) - e1 * math.sin(a)) * anel['sentido']
    giro = Matrix((fora.cross(rumo), fora, rumo)).transposed()  # colunas: X, Y e Z do corpo
    rastejo = anel['rastejo']
    pose = {nome: rastejo.osso(nome, *bracada_da_jornada(nome, u)) for nome in rastejo.ossos}
    return fora * anel['raio'] - giro @ ancora, giro.to_quaternion(), pose


# ------------------------------------------------------------------ a história
# Os quadros da história e o progresso da seção a que cada um corresponde (reto
# entre os marcos). Os do ensaio (src/render/scenes/ensaio-queda.js), com o fim
# esticado até 1,00: depois de 0,90 a bola já fechou e só os últimos braços
# acabam de puxar.
MARCOS = [(0.12, 0), (0.40, 130), (0.65, 250), (0.71, 298), (0.77, 345), (0.80, 375), (0.90, 440), (1.00, 480)]
FIM = MARCOS[-1][1]
# A altura do centro da bola acima do escolhido (m): quadro em que cada descida
# começa e acaba, e a altura no fim dela. Entre uma descida e outra a bola fica
# parada. Chega de fora da tela (as cápsulas de queda.js vinham de 36 m), para
# acima dele, e desce um degrau antes de cada tentativa; no alcance, desce
# enquanto os braços puxam.
ALTURA_DE_ONDE_VEM = 36.0
DESCIDAS = [(0, 130, 6.2), (140, 222, 4.1), (262, 292, 3.7), (308, 338, 3.4), (385, 446, 2.3)]
# Na última descida a bola desce por cima de quem alcança: eles ficam onde
# estão (as mãos não saem do que seguram) e somem para dentro dela.
ULTIMA_DESCIDA = DESCIDAS[-1][0]
# Quem alcança sai de dentro da bola de cabeça, ao longo da própria mira: tantos
# metros para trás, antes de sair.
FUNDO = 1.5
RAIO_DA_SAIDA = 1.30  # onde fica o abdômen de quem já saiu, a partir do centro
# O giro entre uma mira e a outra leva tantos quadros.
REMIRA = 16


def altura(f):
    h = ALTURA_DE_ONDE_VEM
    for de, ate, final in DESCIDAS:
        if f <= de:
            break
        h = h + (final - h) * ease_sino((f - de) / (ate - de), 0.42) if f < ate else final
    return h


def giro_do_corpo(direcao, frente):
    """A matriz do boneco que aponta a cabeça para 'direcao' com o peito virado
    o mais possível para 'frente' (como queda_poses.orientar)."""
    z = Vector(direcao).normalized()
    f = Vector(frente)
    f = (f - z * f.dot(z)).normalized()
    y = -f
    return Matrix((y.cross(z), y, z)).transposed()


class Mao:
    """Um corpo que alcança. 'sai' é a direção, a partir do centro da bola, do
    lugar por onde ele sai; 'frente' é para onde o peito vira; 'saida' são os
    quadros em que ele sai de dentro; 'bracadas' é a lista de (quadro em que a
    mão chega, lado, ponto que ela busca no mundo, quanto o corpo sai a mais
    para chegar lá, ou None para chegar exatamente)."""

    def __init__(self, nome, sai, frente, saida, bracadas):
        self.nome, self.frente, self.saida = nome, frente, saida
        self.lugar = Vector(sai).normalized() * RAIO_DA_SAIDA
        self.bracadas = [dict(inicio=chega - CHEGA, chega=chega, lado=lado, alvo=Vector(alvo), mais=mais, segura=mais is None)
                         for chega, lado, alvo, mais in bracadas]
        for a, b in zip(self.bracadas, self.bracadas[1:]):
            # entre o fim de uma braçada e o começo da outra: pausa, o giro para a nova mira e outra pausa
            a['remira'] = a['inicio'] + BRACADA + DEPOIS + 5
            assert a['remira'] + REMIRA + 4 <= b['inicio'] - ANTES, (nome, a['chega'], b['chega'])
        assert saida[1] + 4 <= self.bracadas[0]['inicio'] - ANTES, nome

    def mirar(self, alcanca):
        """Acha, para cada braçada, a direção do corpo (e o quanto ele sai) que
        põe a mão no ponto buscado quando ela chega ao alto."""
        for b in self.bracadas:
            alvo = b['alvo'] - Vector((0, 0, altura(min(b['chega'], ULTIMA_DESCIDA))))  # no espaço da bola
            mao = alcanca.maos[b['lado']]
            d = (alvo - self.lugar).normalized()
            for _ in range(12):  # a mão não fica bem na linha do corpo: corrige a mira pelo desvio dela
                v = giro_do_corpo(d, self.frente) @ mao
                d = (alvo - self.lugar - (v - d * v.dot(d))).normalized()
            giro = giro_do_corpo(d, self.frente)
            falta = (alvo - self.lugar - giro @ mao).dot(d)
            b['giro'] = giro.to_quaternion()
            b['mais'] = falta if b['mais'] is None else b['mais']
            print(f"MIRA {self.nome} quadro {b['chega']}: sai {b['mais']:+.2f} m a mais; a mão para a {falta - b['mais']:.2f} m do ponto")

    def no_quadro(self, f, alcanca, ancora):
        """Onde está, para onde aponta e que pose tem no quadro f da história,
        no espaço da bola."""
        k = max((i for i, b in enumerate(self.bracadas) if f >= b['inicio'] - ANTES), default=0)
        atual = self.bracadas[k]
        giro, mais = atual['giro'], atual['mais']
        if k + 1 < len(self.bracadas) and f > atual['remira']:  # o giro para a mira seguinte
            w = ease_inout(min((f - atual['remira']) / REMIRA, 1.0))
            giro = giro.slerp(self.bracadas[k + 1]['giro'], w)
            mais = mais + (self.bracadas[k + 1]['mais'] - mais) * w
        dentro = FUNDO * (1 - ease_sino(min(max((f - self.saida[0]) / (self.saida[1] - self.saida[0]), 0.0), 1.0), 0.42))
        M = giro.to_matrix()
        lugar = self.lugar + (M @ Vector((0, 0, 1))) * (mais - dentro) - M @ ancora
        lugar.z += altura(ULTIMA_DESCIDA) - altura(max(f, ULTIMA_DESCIDA))  # parado no mundo enquanto a bola desce
        pose = {}
        for nome in alcanca.ossos:
            t = f - atraso(nome)
            feitas = [b for b in self.bracadas if b['inicio'] <= t]
            ultima = feitas[-1] if feitas else None
            pose[nome] = alcanca.osso(nome, ultima['lado'], t - ultima['inicio'], ultima['segura']) if ultima else alcanca.descanso[nome]
        return lugar, giro, pose


# ------------------------------------------------------------------ cena
def montar():
    ele, clone = QP.carregar()
    QP.posar_escolhido(ele, 'quase', (0, 0, 0))
    bpy.context.view_layer.update()
    # onde estão as partes dele que as mãos buscam (o braço erguido é o de mão mais alta)
    pulso = max((ele.matrix_world @ ele.pose.bones[n].head for n in ('hand_fk.L', 'hand_fk.R')), key=lambda p: p.z)
    ombro = ele.matrix_world @ ele.pose.bones['spine_fk.003'].tail
    joelho = max((ele.matrix_world @ ele.pose.bones[n].tail for n in ('thigh_fk.L', 'thigh_fk.R')), key=lambda p: p.z)
    print('ELE pulso', [round(x, 2) for x in pulso], 'ombro', [round(x, 2) for x in ombro], 'joelho', [round(x, 2) for x in joelho])

    ancora = clone.data.bones['Spine_03'].head_local.copy()
    for k, anel in enumerate(ANEIS):
        anel['base'] = base_do_anel(anel)
        anel['rastejo'] = Bracada(clone, lambda chave, lado, r=anel['raio']: chave_do_rastejo(chave, lado, r),
                                  conferir='rasteja' if k == 0 else None)
    alcanca = Bracada(clone, QQ.pose, dedos_vivos=True)

    # Quem alcança. O primeiro quase passa longe e ao lado; o segundo, mais
    # perto; o terceiro quase toca; a quarta mão fecha no pulso, e as duas
    # primeiras voltam e fecham no ombro e no joelho.
    maos = [
        Mao('mao-0', (-0.52, -0.30, -0.80), (-0.2, -1, 0), (150, 195),
            [(250, 'R', pulso + Vector((-0.8, 0, 0.3)), 0.0), (410, 'R', ombro, None)]),
        Mao('mao-1', (0.45, -0.28, -0.85), (0.4, -1, 0), (163, 208),
            [(298, 'L', pulso + Vector((0.45, -0.1, 0.15)), 0.1), (425, 'L', joelho, None)]),
        Mao('mao-2', (0.10, 0.32, -0.94), (0.3, -1, 0), (178, 223),
            [(345, 'R', pulso, 0.2)]),
        Mao('mao-3', (-0.12, -0.22, -0.97), (0.3, -1, 0), (196, 241),
            [(374, 'L', pulso, None)]),
    ]
    for mao in maos:
        mao.mirar(alcanca)

    centro = bpy.data.objects.new('massa', None)
    cena.collection.objects.link(centro)
    rigs = [clone] + [QP.copiar(clone, f'copia-{i}') for i in range(1, len(ANEIS) * CORPOS_POR_ANEL + len(maos))]
    for rig in rigs:
        rig.parent = centro
        rig.rotation_mode = 'QUATERNION'
        for pb in rig.pose.bones:
            pb.rotation_mode = 'QUATERNION'
    corpos = []
    for anel in ANEIS:
        for j in range(CORPOS_POR_ANEL):
            rig = rigs[len(corpos)]
            rig.name = f'corpo-{len(corpos):02d}'
            corpos.append((anel, j, rig))
    for mao, rig in zip(maos, rigs[len(corpos):]):
        rig.name = mao.nome
        mao.rig = rig
    return ele, centro, corpos, maos, alcanca, ancora


def por(rig, lugar, giro, pose):
    rig.location = lugar
    rig.rotation_quaternion = giro
    for nome, q in pose.items():
        rig.pose.bones[nome].rotation_quaternion = q


def por_no_quadro(centro, corpos, maos, alcanca, ancora, historia, laco):
    centro.location = (0, 0, altura(historia))
    for anel, j, rig in corpos:
        por(rig, *no_anel(anel, j, laco, ancora))
    for mao in maos:
        por(mao.rig, *mao.no_quadro(historia, alcanca, ancora))
    bpy.context.view_layer.update()


# ------------------------------------------------------------------ gravar
def gravar(objeto, clipe, quadros, canais):
    """Uma ação com uma chave por quadro em cada canal ({(caminho, índice):
    valores}), posta numa faixa do NLA com o nome do clipe: o exportador junta
    numa animação só as faixas de mesmo nome de todos os objetos."""
    dados = objeto.animation_data_create()
    acao = bpy.data.actions.new(f'{clipe}-{objeto.name}')
    fenda = acao.slots.new(id_type='OBJECT', name=objeto.name)
    saco = acao.layers.new('camada').strips.new(type='KEYFRAME').channelbag(fenda, ensure=True)
    pares = np.empty(2 * len(quadros))
    pares[0::2] = quadros
    for (caminho, indice), valores in canais.items():
        curva = saco.fcurves.new(caminho, index=indice)
        curva.keyframe_points.add(len(quadros))
        pares[1::2] = valores
        curva.keyframe_points.foreach_set('co', pares)
        for ponto in curva.keyframe_points:
            ponto.interpolation = 'LINEAR'
        curva.update()
    faixa = dados.nla_tracks.new()
    faixa.name = clipe
    trecho = faixa.strips.new(clipe, int(quadros[0]), acao)
    trecho.action_slot = fenda


def canais_de(estados):
    """De uma lista de (lugar, giro, pose) por quadro aos canais da ação. Os
    quaternions de cada canal seguem no mesmo hemisfério de um quadro para o
    outro, senão a interpolação entre duas chaves dá a volta longa."""
    canais = {}
    lugares = np.array([list(lugar) for lugar, _, _ in estados])
    for k in range(3):
        canais['location', k] = lugares[:, k]
    series = {'rotation_quaternion': [np.array(giro) for _, giro, _ in estados]}
    for nome in estados[0][2]:
        series[f'pose.bones["{nome}"].rotation_quaternion'] = [np.array(pose[nome]) for _, _, pose in estados]
    for caminho, quats in series.items():
        quats = np.array(QQ.alinhar(quats))
        for k in range(4):
            canais[caminho, k] = quats[:, k]
    return canais


def principal():
    ele, centro, corpos, maos, alcanca, ancora = montar()
    print('MASSA', len(corpos), 'corpos em', len(ANEIS), 'anéis e', len(maos), 'que alcançam; laço de', LACO,
          'quadros, história de', FIM, '; ossos que se mexem no rastejo:', len(ANEIS[0]['rastejo'].animados),
          'e no alcance:', len(alcanca.animados))
    cena.render.fps = FPS
    cena.frame_start, cena.frame_end = 0, FIM

    if PREVIA:
        cam = QP.preparar_render()
        if QP.BARRO:
            barro = QP.material_barro()
            for rig in [rig for _, _, rig in corpos] + [mao.rig for mao in maos] + [ele]:
                QP.vestir(rig, barro)
            QP.sol('chave', (0.5, 0.8, -0.6), 3.0)
            QP.sol('preenche', (-0.7, 0.6, 0.1), 0.8)
        if SO:
            QP.mostrar([bpy.data.objects[n] for n in SO] + [ele])
        for par in PREVIA.split(','):
            historia = int(par.split(':')[0])
            laco = int(par.split(':')[1]) if ':' in par else historia % LACO
            por_no_quadro(centro, corpos, maos, alcanca, ancora, historia, laco)
            QP.enquadrar(cam, (0, 0, min(altura(historia), 6.2) / 2 + 0.3), 9.0)
            cena.render.filepath = os.path.join(SAIDA, 'previa', f'massa-{historia:03d}.png')
            bpy.ops.render.render(write_still=True)
            print('PREVIA', cena.render.filepath)
        return

    # O laço: os corpos dos anéis.
    quadros = np.arange(0, LACO + 1)
    for anel, j, rig in corpos:
        gravar(rig, 'laco', quadros, canais_de([no_anel(anel, j, int(f), ancora) for f in quadros]))
    # A história: a bola e quem alcança.
    quadros = np.arange(0, FIM + 1)
    gravar(centro, 'historia', quadros, {('location', 2): np.array([altura(int(f)) for f in quadros])})
    for mao in maos:
        gravar(mao.rig, 'historia', quadros, canais_de([mao.no_quadro(int(f), alcanca, ancora) for f in quadros]))

    # Para a mesa de fluidez e para o exportador: os clipes e quem está em cada um.
    grupos = {'massa': {'clipe': 'historia'}}
    for k, (anel, j, rig) in enumerate(corpos):
        seguinte = k - j + (j + 1) % CORPOS_POR_ANEL  # o corpo da frente no mesmo anel: é onde este chega no fim do laço
        grupos[rig.name] = {'clipe': 'laco', 'emenda': corpos[seguinte][2].name}
    for mao in maos:
        grupos[mao.nome] = {'clipe': 'historia'}
    cena['massa'] = json.dumps({
        'fps': FPS,
        'clipes': {'laco': {'de': 0, 'ate': LACO, 'laco': True}, 'historia': {'de': 0, 'ate': FIM, 'laco': False, 'marcos': MARCOS}},
        'grupos': grupos,
    })
    cena.frame_set(0)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    print('BLEND', BLEND)


if __name__ == '__main__':
    principal()
