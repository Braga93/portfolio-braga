# A massa viva de mãos: ensaio no Blender (aba "Coreografia dos clones",
# "Correção do conceito: a massa viva de mãos", 30/11; "Mais clones: a massa
# cheia", subpasso 5, com o Huddle de INSIDE como referência).
#
# A massa é um cone arredondado (uma bala) com a ponta nele, que desce já
# formado de cima. Duas camadas de corpos:
# - a CASCA: N clones com esqueleto, que fluem pela superfície. Cada um tem
#   uma coordenada no cone (quanto para a frente, ângulo, profundidade) e um
#   ciclo: rasteja para a ponta em puxadas (alcança, agarra, puxa: o corpo só
#   avança na puxada de cada braço; eles não nadam) e volta por dentro para o
#   fundo (a massa rola sobre si mesma, como lava);
# - o MIOLO: N_MIOLO corpos sem vida própria, por dentro, quase escondidos,
#   que dão a densidade de carne (no site, instâncias).
# O NÚCLEO ELÁSTICO (à Huddle): por baixo de tudo, BOLAS bolas presas por
# molas ao lugar delas no cone (a espinha macro: a ponta que persegue, a
# chegada, as investidas) e umas às outras (arestas com comprimento-alvo que
# acompanha a forma), com impulsos aleatórios como "votos" e os safanões das
# investidas. A simulação roda aqui em Python e é gravada: o site só toca a
# gravação. Cada corpo (casca e miolo) é deslocado pelo campo de deformação
# das bolas em volta: a massa ganha inércia, tremor e sobra.
# As MÃOS: a cada ciclo de braço, um clipe de caça com os braços alternando;
# uma onda de braços viaja do fundo à ponta e faz quem ela passa esticar o
# braço inteiro; na ponta, quem a onda pega tenta agarrá-lo e falha. O
# GERENTE DE BRAÇOS mantém sempre 2 ou 3 braços apontando ou agarrando ele
# (agarra, segura, recolhe), à Huddle. Quem volta por dentro vai de braços
# soltos. Os clipes ficam abaixo da camada vida (frente A) e da cabeça que
# olha para ele.
# As TENTATIVAS: os marcos da decupagem (scenes/ensaio-queda.js). Ele foge
# para o lado antes de cada bote; a massa inteira investe e erra: nos botes 1
# (q. 250) e 2 (300) o clone da ponta é arremessado e volta pelo alto; no 3
# (345) a ponta toca e escorrega; no 4 (375) três clones da ponta o agarram
# (mãos nele, exatas) e a massa passa dele e se fecha em volta (420).
#
#   D:/blender/blender.exe -b material/blender/clone-agente-animado.blend -P tools/clone_massa_ensaio.py -- <saída.blend> <pasta> [--sem-video]

import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import clone_enxame_comum as comum  # noqa: E402
from clone_enxame_comum import suave  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:]
SAIDA_BLEND, PREVIA = os.path.abspath(args[0]), os.path.abspath(args[1])
SEM_VIDEO = '--sem-video' in args
os.makedirs(PREVIA, exist_ok=True)
cena = comum.cena
FIM = 440
N = 60             # a casca: clones com esqueleto
N_MIOLO = 80       # o miolo: corpos por dentro
random.seed(7)

# ------------------------------------------------------------ os marcos
# Casados com a decupagem do scroll: tentativa 1 erra em 250 (progresso 0,65),
# a 2 em 300 (0,71), a 3 toca em 345 (0,77), a 4 agarra em 375 (0,80), fechada em 420 (0,88).
T1, T2, T3, T4 = 230, 280, 325, 351  # início de cada tentativa (bote 20 quadros depois; agarre 24)
BOTES = (T1 + 20, T2 + 20, T3 + 20)
AGARRE = T4 + 24
# as fugas dele (quadro de início, de fim, quanto anda em x): as mesmas que o
# site aplica ao escolhido (tools/gerar_enxame.mjs, extras da cena)
FUGAS = [(T1 + 10, T1 + 20, 0.45), (T2 + 10, T2 + 18, -0.5), (T3 + 10, T3 + 18, 0.2)]


def fuga(f):
    return sum(d * suave(a, b, f) for a, b, d in FUGAS)


# ------------------------------------------------------------ o escolhido provisório
def escolhido(f):
    return Vector((fuga(f) + 0.2 * math.sin(f / 37), 0.0, 0.08 * math.sin(f / 23)))  # ele deriva e foge


def pega(f):
    """O ponto que as mãos buscam: o alto dele (ele cai de cabeça)."""
    return escolhido(f) + Vector((0, 0, 0.85))


# ------------------------------------------------------------ a forma da massa
COMPRIMENTO = 4.0          # da ponta ao fundo (m)
RAIO = 1.5                 # raio máximo do cone (no fundo)
ATRASO = 10                # a ponta segue onde ele estava há ATRASO quadros
DE_CIMA = 9.0              # de onde a massa desce (m acima do lugar dela)
CHEGADA = (0, 130)         # a descida (progresso 0,12 a 0,40)
CRAWL = 0.75               # fração do ciclo rastejando para a frente (o resto volta por dentro)
PUXA = (0.4, 0.85)         # em cada ciclo de braço, o corpo avança só nesta parte (a puxada)
ONDA = 110                 # uma onda de braços sai do fundo a cada ONDA quadros
PONTA = 0.2                # até aqui (s) o clone está na ponta: a onda vira tentativa de agarro


def raio_do_cone(s):
    """s = 0 na ponta, 1 no fundo. Uma bala: a ponta arredondada com
    inclinação finita (os corpos da ponta apontam para ele, não para o lado)."""
    return RAIO * (0.2 + 0.8 * (1 - (1 - s) ** 2))


def investe(f):
    """Quanto a ponta avança sobre ele (m, para baixo): nas tentativas 1 e 2
    avança e recua; na 3 toca e escorrega; na 4 fica e passa dele."""
    v = 0.0
    for fb, alt, volta in zip(BOTES, (0.7, 0.7, 0.95), (22, 22, 28)):
        v += alt * suave(fb - 14, fb, f) * (1 - suave(fb + 2, fb + volta, f))
    return v + 1.5 * suave(T4 + 4, T4 + 40, f)


def fecha(f):
    """Depois do agarre a massa se fecha sobre ele: mais curta, mais larga."""
    return suave(T4 + 10, T4 + 55, f)


def comprimento(f):
    return COMPRIMENTO * (1 - 0.25 * fecha(f))


def ponta(f):
    desce = DE_CIMA * (1 - suave(*CHEGADA, f)) ** 1.6
    return pega(f - ATRASO) + Vector((0, 0, 0.5 + desce - investe(f)))


def solta(f):
    """Ao descer, a massa vem um pouco mais aberta e se aperta ao chegar."""
    return 1.0 + 0.3 * (1 - suave(*CHEGADA, f))


def no_cone(s, rho, theta, f):
    """A posição ideal (sem o núcleo elástico) de um ponto do cone."""
    s = min(max(s, 0.0), 1.0)
    r = rho * raio_do_cone(s) * solta(f) * (1 + 0.2 * fecha(f))
    return ponta(f) + Vector((r * math.cos(theta), r * math.sin(theta), s * comprimento(f)))


# ------------------------------------------------------------ o núcleo elástico
BOLAS = 40                 # bolas do núcleo
ALCANCE_BOLA = 0.85        # até onde uma bola deforma os corpos em volta (m)
MOLA_LUGAR = 22.0          # mola de cada bola ao lugar dela no cone (1/s²): a espinha macro
MOLA_ARESTA = 50.0         # mola entre bolas vizinhas (1/s²)
AMORTECE = 3.2             # amortecimento (1/s): oscila e para
VOTO = (0.06, 0.9)         # a cada quadro, cada bola tem VOTO[0] de chance de um impulso de VOTO[1] m/s
SAFANAO = 2.2              # impulso da investida em cada bola (m/s), para ele
DT, SUB = 1.0 / 30.0, 4


class Nucleo:
    def __init__(self):
        self.coord = []
        for b in range(BOLAS):
            s = (b + 0.5) / BOLAS
            self.coord.append((s, random.uniform(0.0, 0.85), random.uniform(0, 2 * math.pi)))
        rest0 = [self.lugar(c, 130) for c in self.coord]
        self.arestas = []
        for a in range(BOLAS):
            perto = sorted(range(BOLAS), key=lambda b: (rest0[a] - rest0[b]).length)[1:6]
            for b in perto:
                if (b, a) not in self.arestas:
                    self.arestas.append((a, b))
        self.pos = {}      # quadro -> lista de posições
        self.desloc = {}   # quadro -> lista de (posição, deslocamento em relação ao lugar)

    def lugar(self, c, f):
        return no_cone(c[0], c[1], c[2], f)

    def simular(self, fim):
        p = [self.lugar(c, 0) for c in self.coord]
        v = [Vector() for _ in range(BOLAS)]
        for f in range(0, fim + 1):
            for _ in range(SUB):
                dt = DT / SUB
                fr = f  # o lugar do quadro (a espinha macro)
                rest = [self.lugar(c, fr) for c in self.coord]
                acel = [MOLA_LUGAR * (rest[b] - p[b]) - AMORTECE * v[b] for b in range(BOLAS)]
                for a, b in self.arestas:
                    d = p[b] - p[a]
                    alvo = (rest[b] - rest[a]).length
                    if d.length > 1e-6:
                        forca = MOLA_ARESTA * (d.length - alvo) * d.normalized()
                        acel[a] += forca
                        acel[b] -= forca
                for b in range(BOLAS):
                    v[b] += acel[b] * dt
                    p[b] += v[b] * dt
            # os votos: impulsos aleatórios; e os safanões das investidas
            for b in range(BOLAS):
                if random.random() < VOTO[0]:
                    v[b] += Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized() * VOTO[1]
            for fb in BOTES + (T4 + 4,):
                if f == fb - 14:
                    for b in range(BOLAS):
                        v[b] += (pega(f) - p[b]).normalized() * SAFANAO
            rest = [self.lugar(c, f) for c in self.coord]
            self.pos[f] = [q.copy() for q in p]
            self.desloc[f] = [(rest[b], p[b] - rest[b]) for b in range(BOLAS)]

    def campo(self, x, f):
        """O deslocamento do núcleo no ponto x: média dos deslocamentos das
        bolas, pesada pela distância ao lugar delas."""
        soma, peso = Vector(), 0.0
        for rest, d in self.desloc[f]:
            w = math.exp(-(x - rest).length_squared / (2 * ALCANCE_BOLA ** 2))
            soma += d * w
            peso += w
        return soma / peso if peso > 1e-9 else Vector()


NUCLEO = Nucleo()


# ------------------------------------------------------------ os corpos
class Clone:
    """A coordenada de um clone da casca na massa e o seu ciclo de fluxo."""
    def __init__(self, i):
        self.i = i
        self.u0 = random.uniform(0, 1)
        self.periodo = random.uniform(240, 380)   # um ciclo inteiro (rasteja e volta)
        self.theta0 = random.uniform(0, 2 * math.pi)
        self.giro_fase = random.uniform(0, 2 * math.pi)
        self.giro_amp = random.uniform(0.2, 0.45)
        self.fundo = random.uniform(0.3, 0.45)    # quão para dentro vai na volta
        self.braco = random.uniform(30, 44)       # um ciclo de braço (quadros)
        self.ciclos = max(2, round(CRAWL * self.periodo / self.braco))  # puxadas por rastejada
        self.lado0 = random.choice(('r', 'l'))

    def puxadas(self):
        """(quadro de início, número do ciclo, total de ciclos) de cada ciclo de braço,
        em cada rastejada que cai dentro da gravação."""
        saida = []
        m = math.floor(-60 / self.periodo - self.u0) - 1
        while True:
            comeco = (m - self.u0) * self.periodo
            if comeco > FIM + 40:
                break
            for j in range(self.ciclos):
                f0 = comeco + j * CRAWL * self.periodo / self.ciclos
                if -60 <= f0 <= FIM + 40:
                    saida.append((f0, j, self.ciclos))
            m += 1
        return saida

    def coord(self, f):
        """(s, rho, theta): posição no cone no quadro f."""
        total = self.u0 + f / self.periodo
        voltas = math.floor(total)
        u = total - voltas
        if u < CRAWL:
            # a rastejada em puxadas: o corpo avança só na puxada de cada braço
            x = u / CRAWL * self.ciclos
            j = min(int(x), self.ciclos - 1)
            t = min(max((x - j - PUXA[0]) / (PUXA[1] - PUXA[0]), 0.0), 1.0)
            s = 1.0 - (j + t * t * (3 - 2 * t)) / self.ciclos
            rho = 1.0
            w = 0.0
        else:
            w = (u - CRAWL) / (1 - CRAWL)
            s = w
            rho = 1.0 - (1.0 - self.fundo) * math.sin(math.pi * w)
        # o redemoinho acumula a cada volta (sem salto na virada do ciclo)
        theta = self.theta0 + self.giro_amp * math.sin(2 * math.pi * f / 150.0 + self.giro_fase) + 1.2 * (voltas + w)
        return s, rho, theta

    def lugar(self, f, s=None, rho=None, theta=None):
        if s is None:
            s, rho, theta = self.coord(f)
        ideal = no_cone(s, rho, theta, f)
        return ideal + NUCLEO.campo(ideal, f)

    def eixo(self, f):
        """Onde o clone aponta (a cabeça, rumo à ponta) e para onde é a barriga (o miolo)."""
        s, rho, theta = self.coord(f)
        d = 0.02
        a = self.lugar(f, s - d, rho, theta)
        b = self.lugar(f, s + d, rho, theta)
        t = (a - b).normalized()
        miolo = no_cone(s, 0.0, theta, f)
        miolo = miolo + NUCLEO.campo(miolo, f)
        n = (miolo - self.lugar(f)).normalized()
        n = (n - t * n.dot(t)).normalized()
        return t, n


class Miolo(Clone):
    """Um corpo do miolo: fica no lugar dele (com uma deriva lenta), por dentro."""
    def __init__(self, i):
        super().__init__(i)
        self.s0 = random.uniform(0.05, 0.98)
        self.rho0 = random.uniform(0.15, 0.78)
        self.deriva = random.uniform(-0.3, 0.3)

    def coord(self, f):
        return self.s0, self.rho0, self.theta0 + self.deriva * f / 150.0


def base_do_corpo(r):
    """No espaço do rig, com a pose do mergulho: o eixo da cabeça e o da barriga."""
    cena.frame_set(0)
    pb = r.pose.bones
    cabeca = (pb['Head_06'].head - pb['Base_02'].head).normalized()
    peito = pb['Chest_04'].matrix.to_3x3() @ comum.frente_local(r, 'Chest_04')
    peito = (peito - cabeca * peito.dot(cabeca)).normalized()
    return cabeca, peito


def rotacao_para(cabeca_obj, peito_obj, t, n):
    """A rotação que leva (cabeça, barriga) do rig para (t, n) do mundo."""
    def base(a, b):
        c = a.cross(b).normalized()
        m = Matrix.Identity(3)
        m.col[0], m.col[1], m.col[2] = a, b, c
        return m
    return base(t, n) @ base(cabeca_obj, peito_obj).inverted()


# ------------------------------------------------------------ montagem
def principal():
    comum.limpar_cena()
    todos = comum.copiar_clones(N + N_MIOLO)
    clones, miolo = todos[:N], todos[N:]
    for k, r in enumerate(miolo):
        r.name = f'miolo-{k:02d}'
    comum.alinhar_hemisferios(['mergulho', 'segura', 'caca-direita', 'caca-esquerda', 'agarre-direita', 'agarre-esquerda',
                               'arremessado'])
    for r in todos:
        ad = r.animation_data or r.animation_data_create()
        ad.action = None
        t0 = ad.nla_tracks.new()
        t0.name = 'mergulho'
        s = t0.strips.new('mergulho', int(-random.uniform(0, 59)), bpy.data.actions['mergulho'])
        s.repeat = 10
        s.scale = random.uniform(0.9, 1.1)

    NUCLEO.simular(FIM)
    maior = max(d.length for f in range(0, FIM + 1, 10) for _, d in NUCLEO.desloc[f])
    medio = sum(d.length for f in range(0, FIM + 1, 10) for _, d in NUCLEO.desloc[f]) / (BOLAS * (FIM // 10 + 1))
    print('NUCLEO', BOLAS, 'bolas', len(NUCLEO.arestas), 'arestas; deslocamento médio', round(medio, 2), 'm, máximo', round(maior, 2), 'm')

    massa = [Clone(i) for i in range(N)]
    dentro = [Miolo(N + k) for k in range(N_MIOLO)]

    # ---- as mãos: clipes em faixas abaixo da vida (uma piscina de faixas por clone)
    def faixa_livre(ad, faixas, a, b):
        for t in faixas:
            if all(st.frame_end <= a or st.frame_start >= b for st in t.strips):
                return t
        t = ad.nla_tracks.new()
        t.name = f'maos-{len(faixas)}'
        faixas.append(t)
        return t

    def clipe(ad, faixas, nome, f0, escala, entra, sai, segura=False):
        acao = bpy.data.actions[nome]
        dur = (acao.frame_range[1] - acao.frame_range[0]) * escala
        a, b = int(round(f0)), int(round(f0 + dur))
        if b <= a + 2:
            return None
        # a faixa nasce com o comprimento inteiro da ação e só depois encurta
        t = faixa_livre(ad, faixas, a, a + int(acao.frame_range[1] - acao.frame_range[0]) + 2)
        st = t.strips.new(nome, a, acao)
        st.scale = escala
        st.blend_in = min(entra, (b - a) / 2)
        st.blend_out = min(sai, (b - a) / 2)
        if segura:
            st.extrapolation = 'HOLD_FORWARD'
        return st

    def frente_da_onda(f):
        return 1.0 - ((f / ONDA) % 1.0)

    CONTA = {'escala': 0, 'onda': 0, 'agarro': 0}
    FAIXAS = {}
    for i, r in enumerate(clones):
        ad = r.animation_data
        faixas = FAIXAS[i] = []
        c = massa[i]
        # a onda de braços: em que quadros ela passa por este clone, e onde ele estava
        passa = []
        s_ant, w_ant = None, None
        for f in range(-60, FIM + 41):
            sf, rho, _ = c.coord(f)
            wf = frente_da_onda(f)
            if s_ant is not None and rho >= 0.99 and (s_ant - w_ant) * (sf - wf) < 0:
                passa.append((f, sf))
            s_ant, w_ant = sf, wf
        fortes = set()
        for f, sf in passa:
            if sf < PONTA:
                # na ponta: tenta agarrá-lo e falha (fecha as mãos no nada e solta)
                clipe(ad, faixas, random.choice(('agarre-direita', 'agarre-esquerda')), f, 1.0, 5, 10)
                CONTA['agarro'] += 1
            else:
                fortes.add(f)
        # a escalada: a cada ciclo de braço, um clipe de caça (os braços alternam);
        # quando a onda acabou de passar, o braço vai inteiro (escala 1)
        lado = c.lado0
        for f0, j, n in c.puxadas():
            forte = any(f0 - 8 <= fo <= f0 + c.braco * 0.4 for fo in fortes)
            escala = 1.0 if forte else c.braco / 50.0
            clipe(ad, faixas, 'caca-direita' if lado == 'r' else 'caca-esquerda', f0 - 10, escala, 6, 8)
            CONTA['onda' if forte else 'escala'] += 1
            lado = 'l' if lado == 'r' else 'r'
    print('MAOS clipes: escalada', CONTA['escala'], 'onda (braço inteiro)', CONTA['onda'], 'agarros falhos', CONTA['agarro'])

    # ---- as tentativas: quem está na ponta em cada bote
    def na_ponta(f, quantos, fora=()):
        ordem = sorted((massa[i].coord(f)[0], i) for i in range(N) if massa[i].coord(f)[1] >= 0.99 and i not in fora)
        return [i for _, i in ordem[:quantos]]

    def faixa_nova(r, nome):
        t = r.animation_data.nla_tracks.new()
        t.name = nome
        return t

    # botes 1 e 2: o clone da ponta é arremessado e volta pelo alto para a massa
    ARREMESSO = {}  # clone -> (quadro do bote, direção de saída)
    for fb in BOTES[:2]:
        i = na_ponta(fb, 1, fora=tuple(ARREMESSO))[0]
        th = massa[i].coord(fb)[2]
        ARREMESSO[i] = (fb, Vector((math.cos(th), math.sin(th), 0)).normalized())
        st = faixa_nova(clones[i], 'arremesso').strips.new('arremessado', fb - 2, bpy.data.actions['arremessado'])
        st.blend_in, st.blend_out = 4, 12
    # a 4a tentativa: três da ponta o agarram e as mãos ficam nele
    AGARRA = {}  # clone -> (lado, deslocamento em volta dele)
    for k, i in enumerate(na_ponta(T4, 3, fora=tuple(ARREMESSO))):
        lado = 'r' if k % 2 == 0 else 'l'
        ang = 2 * math.pi * k / 3 + 0.4
        AGARRA[i] = (lado, Vector((0.25 * math.cos(ang), 0.25 * math.sin(ang), -0.12 * k)))
        st = faixa_nova(clones[i], 'agarre').strips.new('agarre-' + ('direita' if lado == 'r' else 'esquerda'), T4,
                                                        bpy.data.actions['agarre-direita' if lado == 'r' else 'agarre-esquerda'])
        st.blend_in = 6
        st.extrapolation = 'HOLD_FORWARD'
    print('TENTATIVAS arremessados', {i: fb for i, (fb, _) in ARREMESSO.items()}, 'agarram', {i: l for i, (l, _) in AGARRA.items()})

    # ---- o gerente de braços (à Huddle): da chegada ao agarre, sempre 2 ou 3
    # braços apontando ou agarrando ele: os clones mais perto da ponta
    # agarram (clipe), seguram e recolhem (a mistura de saída), em turnos
    # desencontrados
    GERENTE = 0
    ocupados = {}  # clone -> até quando
    for f0 in range(CHEGADA[1], T4 - 10, 15):
        ativos = [i for i, ate in ocupados.items() if ate > f0]
        if len(ativos) >= 3:
            continue
        fora = tuple(ativos) + tuple(ARREMESSO) + tuple(AGARRA)
        for i in na_ponta(f0, 3 - len(ativos), fora=fora):
            dur = random.randint(40, 70)
            st = clipe(clones[i].animation_data, FAIXAS[i], 'agarre-' + random.choice(('direita', 'esquerda')), f0,
                       dur / 36.0, 6, 14)
            if st is not None:
                ocupados[i] = f0 + dur
                GERENTE += 1
    print('GERENTE de braços: agarros', GERENTE)

    vida_cb = {}
    for i, r in enumerate(clones):
        vida_cb[i], _ = comum.camada_vida(r, i, 0, FIM + 40)
    # as palmas de quem agarra (no espaço do clone, com a vida e o clipe): a
    # posição do corpo é calculada para a mão pousar nele
    PALMA = {i: {} for i in AGARRA}
    for f in range(T4, FIM + 1):
        cena.frame_set(f)
        for i, (lado, _) in AGARRA.items():
            PALMA[i][f] = clones[i].pose.bones['Palm.R_024' if lado == 'r' else 'Palm.L_010'].tail.copy()
    cabeca_obj, peito_obj = base_do_corpo(clones[0])
    print('CORPO eixo da cabeça', tuple(round(x, 2) for x in cabeca_obj), 'barriga', tuple(round(x, 2) for x in peito_obj))

    ONDE = {}
    def gravar(r, corpo, i, casca):
        r.rotation_mode = 'QUATERNION'
        ONDE[r.name] = {}
        for f in range(0, FIM + 1):
            t, n = corpo.eixo(f)
            loc = corpo.lugar(f)
            R = rotacao_para(cabeca_obj, peito_obj, t, n)
            rot = R.to_quaternion()
            if casca and i in ARREMESSO:
                fb, direcao = ARREMESSO[i]
                if fb <= f <= fb + 65:
                    # voa para fora e para cima, rodando; depois volta a ser levado pela massa
                    tv = suave(fb, fb + 34, f)
                    voo = corpo.lugar(fb) + direcao * 3.4 * tv + Vector((0, 0, 1.4 * tv))
                    giro = Quaternion(Vector((0.3, 0.2, 1)).normalized(), tv * 9) @ R.to_quaternion()
                    w = suave(fb + 45, fb + 65, f)
                    loc = voo.lerp(loc, w)
                    rot = giro.slerp(rot, w)
            if casca and i in AGARRA and f >= T4:
                lado, desloc = AGARRA[i]
                alvo = pega(f) + desloc - R @ PALMA[i][f]
                loc = loc.lerp(alvo, suave(T4, AGARRE, f))
            ONDE[r.name][f] = loc
            r.location = loc
            r.rotation_quaternion = rot
            r.keyframe_insert('location', frame=f)
            r.keyframe_insert('rotation_quaternion', frame=f)
        # os quatérnios do objeto no mesmo hemisfério, quadro a quadro
        act = r.animation_data.action
        qs = {}
        for fc in comum.curvas(act):
            if fc.data_path == 'rotation_quaternion':
                qs[fc.array_index] = fc
        pts = [qs[k].keyframe_points for k in range(4)]
        for k in range(1, len(pts[0])):
            dot = sum(pts[j][k].co[1] * pts[j][k - 1].co[1] for j in range(4))
            if dot < 0:
                for j in range(4):
                    pts[j][k].co[1] = -pts[j][k].co[1]
        for j in range(4):
            qs[j].update()

    for i, r in enumerate(clones):
        gravar(r, massa[i], i, True)
    for k, r in enumerate(miolo):
        gravar(r, dentro[k], k, False)
    comum.olhar_para(clones, vida_cb, pega, FIM + 40)

    # conferências: densidade (distância entre centros), velocidade, mãos no agarre
    for q in (0, 65, 130, 200, 300, 440):
        cena.frame_set(q)
        ps = [r.matrix_world.translation.copy() for r in clones]
        viz = sorted(min((ps[a] - ps[b]).length for b in range(N) if b != a) for a in range(N))
        cabecas = [(r.matrix_world @ r.pose.bones['Head_06'].tail).z for r in clones]
        print('DENSIDADE quadro', q, 'casca, vizinho mais perto: min', round(viz[0], 2), 'mediana', round(viz[N // 2], 2),
              'max', round(viz[-1], 2), '| cabeça mais baixa', round(min(cabecas) - (escolhido(q).z + 0.9), 2), 'm acima dos pés dele')
    for nome in ('clone-00', 'clone-07', 'clone-13', 'miolo-05'):
        vel = [(ONDE[nome][f] - ONDE[nome][f - 1]).length * 30 for f in range(131, FIM + 1)]
        print('VELOCIDADE', nome, 'm/s media', round(sum(vel) / len(vel), 2), 'max', round(max(vel), 2))
    for q in (AGARRE, 400, 420, 440):
        cena.frame_set(q)
        erros = []
        for i, (lado, desloc) in AGARRA.items():
            r = clones[i]
            mao = r.matrix_world @ r.pose.bones['Palm.R_024' if lado == 'r' else 'Palm.L_010'].tail
            erros.append(round((mao - (pega(q) + desloc)).length * 100, 1))
        print('AGARRE quadro', q, 'erro das mãos nele (cm)', erros)

    esc = comum.criar_escolhido(escolhido, FIM)
    comum.iluminar()
    larga = comum.camera('cam-larga', 40)
    alvo_cam = Vector((0.3, 0.3, 3.4))
    comum.apontar(larga, alvo_cam + Vector((-11.3, -15.3, -2.1)).normalized() * 15.5, alvo_cam)
    meio = comum.camera('cam-meio', 50)
    for f in range(0, FIM + 1, 2):
        foco = pega(f) + Vector((0, 0, 2.0))
        comum.apontar(meio, foco + Vector((-3.4, -4.6, -0.6)) * 1.9, foco)
        meio.keyframe_insert('location', frame=f)
        meio.keyframe_insert('rotation_euler', frame=f)
    # de perto: segue o clone 3 (a posição, não o giro), de fora da massa
    perto = comum.camera('cam-perto', 45)
    seg = bpy.data.objects.new('seg', None)
    cena.collection.objects.link(seg)
    cl = seg.constraints.new('COPY_LOCATION')
    cl.target = clones[3]
    foco = bpy.data.objects.new('foco', None)
    cena.collection.objects.link(foco)
    foco.parent = seg
    perto.parent = seg
    tt = perto.constraints.new('TRACK_TO')
    tt.target, tt.track_axis, tt.up_axis = foco, 'TRACK_NEGATIVE_Z', 'UP_Y'
    for f in range(0, FIM + 1, 2):
        sf, rho, th = massa[3].coord(f)
        fora = Vector((math.cos(th), math.sin(th), 0.25)).normalized()
        perto.location = fora * 3.2 + Vector((0, 0, 0.3))
        perto.keyframe_insert('location', frame=f)
    cena.camera = larga
    cena.frame_start, cena.frame_end = 0, FIM
    cena.render.fps = 30
    cena.render.resolution_x, cena.render.resolution_y = 720, 900
    bpy.ops.wm.save_as_mainfile(filepath=SAIDA_BLEND)
    print('BLEND', SAIDA_BLEND)
    for q in (0, 40, 80, 130, 200, 250, 262, 300, 345, 375, 420, 440):
        cena.frame_set(q)
        comum.still(PREVIA, f'massa-{q:03d}.png')
    cena.camera = meio
    for q in (130, 170, 210, 240, 250, 258, 300, 345, 375, 400, 420, 440):
        cena.frame_set(q)
        comum.still(PREVIA, f'meio-{q:03d}.png')
    cena.camera = perto
    for q in (160, 175, 190, 205, 220, 235):
        cena.frame_set(q)
        comum.still(PREVIA, f'perto-{q:03d}.png')
    if SEM_VIDEO:
        return
    cena.camera = larga
    comum.video(PREVIA, 'massa-', 0, FIM)
    cena.camera = meio
    comum.video(PREVIA, 'meio-', 120, FIM)
    cena.camera = perto
    comum.video(PREVIA, 'perto-', 150, 260)


principal()
