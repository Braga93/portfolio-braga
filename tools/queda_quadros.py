# Queda (B7), F2: os quadros das sequências dos clones, renderizados no
# Blender com o material de identificação da F1 (G clone, B luz de trás,
# A silhueta) e a mesma câmera das poses (tools/queda_poses.py). Nesta etapa,
# só o nado. Quem monta o atlas é tools/queda_atlas.py.
#
# O nado (docs/portfolio/queda/Fichas das sequências.md, "clone · nado"): 24 quadros a
# 15 qps, em loop. O braço direito trabalha do 0 ao 11 e o esquerdo repete em
# espelho do 12 ao 23; o braço que descansa fica parado, com o punho junto ao
# peito (é onde a puxada termina e onde a subida começa). Por braço:
#   0      punho no peito, saindo devagar (a demora)
#   1 e 2  a subida acelera e a mão abre em garra
#   3 a 5  freia contra o vento, o braço quase esticado; os dedos fecham do 4
#   6      agarra, parado
#   7 a 9  puxa até o peito, rápido no começo e freando no fim
#   10, 11 o retardo, quase parado, antes de o outro braço sair
# As poses-chave são as da F1 ('estica', 'agarra' e o braço de 'puxa', com o
# punho no peito) e duas de passagem, novas: 'sobe' (o cotovelo vem à frente e
# a mão sobe ao lado da cabeça, sem cobrir o rosto) e 'puxa-meio' (o cotovelo
# desce pelo lado e o punho passa acima do ombro). O corpo não espelha: só os
# braços trocam.
#
# Espaçamento: a subida segue o sino medido nos alcances reais
# (gestos_alcance.ease_sino, pico a 40% do tempo e do caminho, freio mais
# longo); a puxada, um sino de pico cedo. O parâmetro de cada trecho é o
# comprimento do caminho da mão (medido aqui), para o sino valer na mão.
# Cascata: o tronco sai antes (pescoço e cabeça junto), o antebraço e o punho
# atrasam, as pernas reagem depois; os dedos têm canal próprio. A gravata não
# tem osso: o atraso dela, que a ficha pede, fica de fora.
#
#   D:/blender/blender.exe -b --factory-startup -P tools/queda_quadros.py -- [--borrao] [--sem-render]
#
# Sai: material/queda/quadros/nado/nado-00.png ... nado-23.png (640 px, 4× a
#      célula do atlas; com --borrao, em nado-borrao/) e nado.json (o lado da
#      célula em metros e onde fica a âncora); material/blender/queda-nado.blend,
#      a animação, para a mesa de revisão (tools/mesa_revisao.py).
# --sem-render só monta a animação, grava o .blend e imprime as tabelas.

import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import queda_poses as QP  # noqa: E402  (as poses e o render da F1; o principal de lá não roda)
from gestos_alcance import ease_inout, ease_sino  # noqa: E402

sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # as tabelas têm acentos
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
BORRAO = '--borrao' in args
SEM_RENDER = '--sem-render' in args
cena = QP.cena
V = QP.V

QPS = 15
QUADROS = 24
METADE = QUADROS // 2  # os quadros de um braço
PX = 640  # 4× a célula de 160 px do atlas; queda_atlas.py reduz
MARGEM = 0.07  # folga em volta do corpo, por lado, em fração da célula
SUFIXO = '-borrao' if BORRAO else ''
SAIDA = os.path.join(QP.RAIZ, 'material', 'queda', 'quadros', 'nado' + SUFIXO)
BLEND = os.path.join(QP.RAIZ, 'material', 'blender', 'queda-nado' + SUFIXO + '.blend')
os.makedirs(SAIDA, exist_ok=True)

# ------------------------------------------------------------------ poses-chave
# No quadro do corpo, como em queda_poses.py: o peito olha para -Y, a esquerda
# é +X e a cabeça +Z (que é também a direção do alvo). Aqui só o braço
# direito; o esquerdo é o espelho.
DIREITO = ('Arm.R_021', 'UpArm.R_022', 'LowArm.R_023', 'Palm.R_024')


def da_f1(nome):
    return {n: v for n, v in QP.CLONE[nome]['ossos'].items() if n in DIREITO}


BRACO = {
    # O punho junto ao peito e o cotovelo para trás: o braço direito de 'puxa'.
    'peito': da_f1('puxa'),
    # De passagem: o cotovelo vem à frente, um pouco abaixo do ombro, e a mão
    # sobe ao lado da cabeça, por fora. A subida vai com o cotovelo à frente, não
    # pelo lado. Na primeira versão a mão passava na frente do rosto e, em
    # silhueta, a cabeça sumia por três quadros.
    'sobe': {'Arm.R_021': V(-0.85, -0.1, 0.5), 'UpArm.R_022': V(-0.4, -0.88, -0.25),
             'LowArm.R_023': V(0, 0.55, 0.835), 'Palm.R_024': V(-0.05, 0.4, 0.92)},
    'estica': da_f1('estica'),
    'agarra': da_f1('agarra'),
    # De passagem: o cotovelo sai para o lado, na altura do ombro, e o punho
    # desce na frente dele, perto do corpo. A mão volta por um caminho próprio
    # (a subida foi com o cotovelo à frente), sem varrer para fora como no nado.
    'puxa-meio': {'Arm.R_021': V(-0.9, 0.1, 0.35), 'UpArm.R_022': V(-0.85, 0.2, 0),
                  'LowArm.R_023': V(0.45, -0.45, 0.75), 'Palm.R_024': V(0.4, -0.45, 0.8)},
}
# Para onde a palma olha em cada chave. A forma dos dedos não vem daqui: tem
# canal próprio (DEDOS, abaixo).
MAO = {
    'peito': dict(QP.PUNHO, palma=(0, 0.6, 0.8)),
    'sobe': dict(QP.GARRA, palma=(1, -0.2, 0.3)),
    'estica': QP.CLONE['estica']['maos']['r'],
    'agarra': QP.CLONE['agarra']['maos']['r'],
    'puxa-meio': dict(QP.PUNHO, palma=(1, -0.2, -0.2)),
}
# O tronco quase não se mexe: pende um pouco para o lado do braço que estica
# (como em 'estica' e 'agarra') e volta ao meio com os dois punhos no peito.
TRONCO = {
    'peito': {'Chest_04': V(0, 0.1, 1)},
    'sobe': {'Chest_04': V(-0.02, 0.11, 1)},
    'estica': {'Chest_04': V(-0.04, 0.12, 1)},
    'agarra': {'Spine_03': V(-0.04, 0, 1), 'Chest_04': V(-0.12, 0.1, 1)},
    'puxa-meio': {'Spine_03': V(-0.02, 0, 1), 'Chest_04': V(-0.07, 0.1, 1)},
}
# As pernas da F1: as de 'agarra' enquanto o braço está no alto.
PERNAS = {'peito': QP.PERNAS_1, 'sobe': QP.PERNAS_1, 'estica': QP.PERNAS_1, 'agarra': QP.PERNAS_2, 'puxa-meio': QP.PERNAS_2}
# O cotovelo é dobradiça (queda_poses.acertar_dobradica): o úmero gira em volta
# de si até a dobra cair do lado certo, sem mudar para onde os ossos apontam.
# Sem isso, o cotovelo de 'estica' dobrava 103° fora do lado certo e o do
# punho no peito, 54°; parado passava, mas a animação torcia o braço entre
# uma chave e outra.
DOBRADICAS = ['UpArm.R_022', 'UpArm.L_08']

SUBIDA = ['peito', 'sobe', 'estica', 'agarra']  # quadros 0 a 6 de cada braço
PUXADA = ['agarra', 'puxa-meio', 'peito']  # quadros 6 a 9; 10 e 11 parados no peito
PALMA = {'R': 'Palm.R_024', 'L': 'Palm.L_010'}


def espelho(ossos):
    """Direita e esquerda trocadas (nomes e x), no quadro do corpo."""
    return {QP.TROCA.get(n, n): Vector((-v[0], v[1], v[2])) for n, v in ossos.items()}


def espelho_mao(m):
    return {c: ((-v[0], v[1], v[2]) if c.startswith('palma') else v) for c, v in m.items()}


def pose(chave, lado):
    """A pose-chave com o braço 'lado' ('R' ou 'L') trabalhando e o outro
    parado no peito. O corpo, a cabeça e o olhar não espelham; o tronco e as
    pernas pendem para o lado do braço que trabalha."""
    ossos = {}
    if lado == 'R':
        ossos.update(PERNAS[chave])
        ossos.update(TRONCO[chave])
        ossos.update(BRACO[chave])
        ossos.update(espelho(BRACO['peito']))
        maos = {'r': MAO[chave], 'l': espelho_mao(MAO['peito'])}
    else:
        ossos.update(PERNAS[chave] if PERNAS[chave] is QP.PERNAS_1 else espelho(PERNAS[chave]))
        ossos.update(espelho(TRONCO[chave]))
        ossos.update(espelho(BRACO[chave]))
        ossos.update(BRACO['peito'])
        maos = {'l': espelho_mao(MAO[chave]), 'r': MAO['peito']}
    return {'cabeca': (0, 0, 1), 'rosto': (0.5, -1, 0), 'olha': (0, 0, 1), 'ossos': ossos, 'maos': maos,
            'dobradicas': DOBRADICAS}


# ------------------------------------------------------------------ tempo
# Cascata, em quadros de 15 qps (negativo: sai antes). Os números de
# gestos_alcance (30 qps, disparo de 18 quadros) encolhidos para a subida de 6
# quadros, e menores na mão: o úmero anda "junto com a mão" (arquivo de regras), e um
# antebraço atrasado meio quadro já levava o pico da mão do quadro 2 para o 3,5
# e encurtava o freio. O clone é máquina, e o quadro 6 precisa ler parado.
ATRASOS = [('Spine_03', -1.0), ('Chest_04', -0.8), ('Neck_05', -0.6), ('Head_06', -0.6),
           ('Arm.', -0.2), ('UpArm.', 0.0), ('LowArm.', 0.2), ('Palm.', 0.45),
           ('UpLeg.', 1.2), ('LowLeg.', 1.2), ('Foot.', 1.2), ('Toe.', 1.2)]
# Os dedos do braço que trabalha, no tempo do braço (0 a 12): fechados no
# peito, abrem em garra na subida (prontos no 2), começam a fechar no 4 e
# fecham mais rápido no contato (gancho no 6), viram punho na puxada.
DEDOS = [(0.0, 'PUNHO', None), (0.6, 'PUNHO', None), (2.2, 'GARRA', ease_inout), (4.0, 'GARRA', None),
         (6.0, 'GANCHO', lambda x: x * x), (7.6, 'PUNHO', ease_inout)]
PRESETS_DEDOS = {'PUNHO': 'peito', 'GARRA': 'estica', 'GANCHO': 'agarra'}  # a chave de onde cada mão sai


def atraso(nome):
    for prefixo, d in ATRASOS:
        if nome.startswith(prefixo):
            return d
    return 0.0


def eh_dedo(nome):
    return nome.startswith('f') and nome[1:2].isdigit()


def mao_do_dedo(nome):
    return 'R' if '.r_' in nome else 'L'


# Os trechos de um braço: do quadro, até o quadro, e o pico do sino.
TRECHOS = {'subida': (0, 6, 0.4), 'puxada': (6, 9, 0.1)}


def feito_no_trecho(nome, s):
    de, ate, pico = TRECHOS[nome]
    return ease_sino((s - de) / (ate - de), pico)  # ease_sino prende em 0 e 1


def tempo_do_braco(s):
    """s: o tempo dentro da metade de um braço (0 a 12 quadros). Devolve o
    trecho e quanto dele já foi feito, de 0 a 1, medido no caminho da mão.
    Do 9 ao 12, a puxada já acabou: o retardo."""
    nome = 'subida' if s <= TRECHOS['subida'][1] else 'puxada'
    return nome, feito_no_trecho(nome, s)


# ------------------------------------------------------------------ curvas
def alinhar(qs):
    """Os quaternions de uma chave para a seguinte, no mesmo hemisfério."""
    saida = [qs[0]]
    for q in qs[1:]:
        saida.append(-q if np.dot(q, saida[-1]) < 0 else q)
    return saida


def catmull(ts, vals, t):
    """Curva de Catmull-Rom pelos valores nas chaves (parâmetros ts)."""
    n = len(ts)
    if t <= ts[0]:
        return vals[0]
    if t >= ts[-1]:
        return vals[-1]
    i = max(k for k in range(n - 1) if ts[k] <= t)

    def tangente(k):
        if k == 0:
            return (vals[1] - vals[0]) / (ts[1] - ts[0])
        if k == n - 1:
            return (vals[-1] - vals[-2]) / (ts[-1] - ts[-2])
        return (vals[k + 1] - vals[k - 1]) / (ts[k + 1] - ts[k - 1])

    h = ts[i + 1] - ts[i]
    s = (t - ts[i]) / h
    s2, s3 = s * s, s * s * s
    return ((2 * s3 - 3 * s2 + 1) * vals[i] + (s3 - 2 * s2 + s) * h * tangente(i)
            + (-2 * s3 + 3 * s2) * vals[i + 1] + (s3 - s2) * h * tangente(i + 1))


def slerp(a, b, w):
    if np.dot(a, b) < 0:
        b = -b
    d = min(1.0, float(np.dot(a, b)))
    if d > 0.9995:
        q = a + (b - a) * w
    else:
        th = math.acos(d)
        q = (math.sin((1 - w) * th) * a + math.sin(w * th) * b) / math.sin(th)
    return q / np.linalg.norm(q)


# ------------------------------------------------------------------ montar
def capturar(rig):
    bpy.context.view_layer.update()
    return {pb.name: (np.array(pb.location), np.array(pb.rotation_quaternion)) for pb in rig.pose.bones}


def ponta(rig, lado):
    bpy.context.view_layer.update()
    return np.array(rig.matrix_world @ rig.pose.bones[PALMA[lado]].tail)


def aplicar(rig, valores):
    for nome, (loc, q) in valores.items():
        pb = rig.pose.bones[nome]
        pb.location = loc
        pb.rotation_quaternion = q


def posar_chaves(rig):
    """Posa cada chave nos dois lados, confere as dobradiças e guarda os
    valores locais de todos os ossos e a ponta da mão que trabalha."""
    chaves, pontas = {}, {}
    raiz = None
    for lado in 'RL':
        for chave in BRACO:
            nome = f'nado-{chave}-{lado}'
            QP.CLONE[nome] = pose(chave, lado)
            QP.posar_clone(rig, nome)
            QP.conferir_juntas(rig, QP.JUNTAS_CLONE, 'clone', nome)
            chaves[chave, lado] = capturar(rig)
            pontas[chave, lado] = ponta(rig, lado)
            agora = (tuple(round(x, 6) for x in rig.location), tuple(round(x, 6) for x in rig.rotation_quaternion))
            if raiz is None:
                raiz = agora
            elif agora != raiz:
                print('AVISO a raiz mudou entre as chaves:', nome, agora, raiz)
    return chaves, pontas


def montar_trecho(rig, chaves, pontas, nomes, lado, tela):
    """Um trecho (subida ou puxada) de um lado: a curva de cada osso pelas
    chaves e o mapa de 'quanto do caminho da mão' para o parâmetro da curva.
    O caminho é medido na tela (tela() projeta na câmera): o que anda para
    longe ou para perto da câmera não aparece no quadro. Medido em 3D, a mão
    da subida ia para trás entre o quadro 2 e o 3, e na tela o passo caía de
    26 para 23 cm e voltava a 26."""
    ossos = [n for n in chaves[nomes[0], lado] if not eh_dedo(n)]
    curvas = {n: ([chaves[c, lado][n][0] for c in nomes], alinhar([chaves[c, lado][n][1] for c in nomes])) for n in ossos}
    # O parâmetro das chaves: o comprimento das cordas da ponta da mão.
    cordas = [float(np.linalg.norm(pontas[b, lado] - pontas[a, lado])) for a, b in zip(nomes, nomes[1:])]
    ts = [0.0]
    for c in cordas:
        ts.append(ts[-1] + c)
    ts = [t / ts[-1] for t in ts]
    # O caminho de verdade, amostrado: o mapa inverte o comprimento do arco.
    amostras = np.linspace(0, 1, 161)
    pontos = []
    for t in amostras:
        aplicar(rig, {n: valor(curvas[n], ts, t) for n in ossos})
        pontos.append(tela(ponta(rig, lado)))
    passos = np.linalg.norm(np.diff(np.array(pontos), axis=0), axis=1)
    arco = np.concatenate([[0.0], np.cumsum(passos)])
    print(f'TRECHO {lado} {" > ".join(nomes):36s} chaves em {[round(t, 3) for t in ts]}  caminho da mão na tela {arco[-1] * 100:5.1f} cm')
    return {'curvas': curvas, 'ts': ts, 'mapa': lambda f: float(np.interp(f * arco[-1], arco, amostras))}


def desvio(nome, ajuste):
    """A correção em 'feito' nos quadros inteiros vira um desvio no tempo,
    reto entre eles: feito = sino(s + desvio). Somada direto em 'feito', a
    correção recuava nas pontas, onde o sino está parado."""
    de, ate, _ = TRECHOS[nome]
    fino = np.linspace(de, ate, 601)
    sino = np.array([feito_no_trecho(nome, s) for s in fino])
    quadros = np.arange(de, ate + 1)
    alvo = np.array([feito_no_trecho(nome, s) for s in quadros]) + ajuste
    return np.interp(alvo, sino, fino) - quadros


def calibrar(rig, trechos, dedos, ossos, tela, lado, voltas=8):
    """Acerta o tempo de cada trecho para que a mão salte na tela, de um
    quadro ao outro, o que o sino manda. O mapa do arco não basta: o caminho
    faz curva (o salto entre dois quadros, em linha reta, é mais curto que o
    arco) e a cascata atrasa o antebraço e o punho. O desvio no tempo é igual
    para todos os ossos (a cascata continua a mesma) e as pontas de cada
    trecho não mudam."""
    meia = 0 if lado == 'R' else METADE

    def medir(quadros):
        pts = []
        for s in quadros:
            aplicar(rig, pose_no_quadro(meia + s, trechos, dedos, ossos))
            pts.append(tela(ponta(rig, lado)))
        return np.linalg.norm(np.diff(np.array(pts), axis=0), axis=1)

    for nome, (de, ate, _) in TRECHOS.items():
        tr = trechos[lado][nome]
        quadros = np.arange(de, ate + 1)
        alvo = np.array([feito_no_trecho(nome, s) for s in quadros])
        ajuste = np.zeros(len(quadros))
        for _ in range(voltas):
            passos = medir(quadros)
            feito = np.concatenate([[0.0], np.cumsum(passos)]) / passos.sum()
            ajuste[1:-1] += 0.8 * (alvo - feito)[1:-1]
            tr['desvio'] = desvio(nome, ajuste)
        passos = medir(quadros)
        if np.any(np.diff(quadros + tr['desvio']) <= 0):
            print(f'AVISO o tempo do trecho {nome} {lado} voltou para trás depois do ajuste')
        print(f'AJUSTE {lado} {nome:7s} passos na tela {[round(float(p) * 100, 1) for p in passos]}'
              f'  alvo {[round(float(x * passos.sum()) * 100, 1) for x in np.diff(alvo)]}'
              f'  desvio em quadros {[round(float(x), 2) for x in tr["desvio"]]}')


def valor(curva, ts, t):
    locs, quats = curva
    loc = catmull(ts, locs, t)
    q = catmull(ts, quats, t)
    return loc, q / np.linalg.norm(q)


def pose_no_quadro(f, trechos, dedos, ossos):
    """Os valores locais de todos os ossos no quadro f (0 a 24, pode ser
    fracionário), com a cascata e o canal dos dedos."""
    valores = {}
    for n in ossos:
        if eh_dedo(n):
            mao = mao_do_dedo(n)
            s = (f % QUADROS) - (0 if mao == 'R' else METADE)
            presets = dedos[mao]
            if not 0 <= s < METADE:
                valores[n] = presets['PUNHO'][n]
                continue
            q = presets['PUNHO'][n][1]
            for (sa, a, _), (sb, b, ease) in zip(DEDOS, DEDOS[1:]):
                if s < sb:
                    w = ease((s - sa) / (sb - sa)) if ease else 0.0
                    q = slerp(presets[a][n][1], presets[b][n][1], w)
                    break
            valores[n] = (presets['PUNHO'][n][0], q)
            continue
        tau = (f - atraso(n)) % QUADROS
        lado = 'R' if tau < METADE else 'L'
        s = tau - (0 if lado == 'R' else METADE)
        nome_trecho, _ = tempo_do_braco(s)
        tr = trechos[lado][nome_trecho]
        de, ate, _ = TRECHOS[nome_trecho]
        s += float(np.interp(s, np.arange(de, ate + 1), tr['desvio']))  # calibrar()
        valores[n] = valor(tr['curvas'][n], tr['ts'], tr['mapa'](feito_no_trecho(nome_trecho, s)))
    return valores


def erros_das_juntas(rig):
    """Por junta: quanto dobra e quanto a dobra foge do lado certo (graus)."""
    saida = []
    for cima, baixo, _ in QP.JUNTAS_CLONE:
        t, s = QP.eixo(rig, cima), QP.eixo(rig, baixo)
        quanto = math.degrees(t.angle(s))
        if quanto < 8:
            saida.append((baixo, quanto, 0.0))
            continue
        de_fato = (s - t * s.dot(t)).normalized()
        saida.append((baixo, quanto, math.degrees(de_fato.angle(QP.dobra_certa(rig, cima, 'clone')))))
    return saida


def caixa_na_camera(rig, direita, cima):
    """Os limites do corpo deformado, projetados nos eixos da câmera."""
    dg = bpy.context.evaluated_depsgraph_get()
    xs, ys = [], []
    for ob in QP.malhas(rig):
        ev = ob.evaluated_get(dg)
        me = ev.to_mesh()
        co = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get('co', co)
        M = np.array(ev.matrix_world)
        mundo = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        ev.to_mesh_clear()
        xs.append(mundo @ direita)
        ys.append(mundo @ cima)
    xs, ys = np.concatenate(xs), np.concatenate(ys)
    return xs.min(), xs.max(), ys.min(), ys.max()


def principal():
    ele, clone = QP.carregar()
    cam = QP.preparar_render()
    QP.vestir(clone, QP.material_id('id-clone', (0, 1, 0)))
    QP.mostrar([clone])
    # A luz de trás das poses avulsas do clone na F1 (queda_poses.principal):
    # dois sóis de trás, um de cada lado, e um "de cima", que no quadro do clone
    # (de cabeça para o alvo) vem de baixo.
    for nome, direcao, energia in (('tras-esq', (0.64, -0.77, 0.2), 3.0), ('tras-dir', (-0.64, -0.77, 0.2), 3.0),
                                   ('tras-cima', (0, -0.35, 0.94), 2.5)):
        QP.sol(nome, direcao, energia)
    cena.render.dither_intensity = 0.0
    cena.render.fps = QPS
    cena.render.use_motion_blur = BORRAO
    if BORRAO:
        cena.render.motion_blur_shutter = 0.5

    # Os eixos da câmera (a direção dela não muda com o enquadramento).
    QP.enquadrar(cam, (0, 0, 0), 3.0)
    bpy.context.view_layer.update()
    R = cam.matrix_world.to_3x3()
    direita, cima = np.array(R.col[0]), np.array(R.col[1])

    def tela(p):
        return np.array([p @ direita, p @ cima])

    chaves, pontas = posar_chaves(clone)
    raiz_loc, raiz_rot = clone.location.copy(), clone.rotation_quaternion.copy()
    trechos = {lado: {nome: montar_trecho(clone, chaves, pontas, nomes, lado, tela)
                      for nome, nomes in (('subida', SUBIDA), ('puxada', PUXADA))} for lado in 'RL'}
    for lado in 'RL':
        for nome, (de, ate, _) in TRECHOS.items():
            trechos[lado][nome]['desvio'] = np.zeros(ate - de + 1)
    dedos = {lado: {preset: chaves[chave, lado] for preset, chave in PRESETS_DEDOS.items()} for lado in 'RL'}
    ossos = list(chaves['peito', 'R'].keys())
    clone.location, clone.rotation_quaternion = raiz_loc, raiz_rot
    for lado in 'RL':
        calibrar(clone, trechos, dedos, ossos, tela, lado)

    # Uma chave por quadro (do 0 ao 25 da linha do tempo: o quadro 1 é o 0 do
    # ciclo; o 0 e o 25 repetem as pontas, para o borrão de movimento emendar).
    if clone.animation_data:
        clone.animation_data_clear()
    print('QUADRO  mão direita (cm)      mão esquerda (cm)     passo (3D, na tela)  juntas fora do lado certo')
    pontas_quadro = []
    for k in range(0, QUADROS + 2):
        f = (k - 1) % QUADROS
        cena.frame_set(k)
        clone.location, clone.rotation_quaternion = raiz_loc, raiz_rot
        aplicar(clone, pose_no_quadro(f, trechos, dedos, ossos))
        bpy.context.view_layer.update()
        QP.chavear(clone, k)
        for pb in clone.pose.bones:
            pb.keyframe_insert('location', frame=k)
        if 1 <= k <= QUADROS:
            r, l = ponta(clone, 'R'), ponta(clone, 'L')
            pontas_quadro.append((r, l))
            lado = 'R' if f < METADE else 'L'
            atual = r if lado == 'R' else l
            antes = pontas_quadro[-2][0 if lado == 'R' else 1] if len(pontas_quadro) > 1 else atual
            juntas = ', '.join(f'{b.split("_")[0]} {e:.0f}' for b, q, e in erros_das_juntas(clone) if e > 25)
            print(f'{f:6d}  {r[0]*100:6.1f} {r[1]*100:6.1f} {r[2]*100:6.1f}   {l[0]*100:6.1f} {l[1]*100:6.1f} {l[2]*100:6.1f}'
                  f'   {np.linalg.norm(atual - antes) * 100:5.1f} {np.linalg.norm(tela(atual) - tela(antes)) * 100:5.1f}  {juntas}')
    cena.frame_start, cena.frame_end = 1, QUADROS

    # A célula: a mesma câmera das poses da F1; a âncora (o abdômen, no centro
    # do mundo) fica no meio da célula na horizontal (o espelho no site troca
    # só o u) e a caixa do corpo, em todos os quadros, no meio na vertical.
    caixa = [math.inf, -math.inf, math.inf, -math.inf]
    for k in range(1, QUADROS + 1):
        cena.frame_set(k)
        x0, x1, y0, y1 = caixa_na_camera(clone, direita, cima)
        caixa = [min(caixa[0], x0), max(caixa[1], x1), min(caixa[2], y0), max(caixa[3], y1)]
    largura = 2 * max(-caixa[0], caixa[1])
    altura = caixa[3] - caixa[2]
    metros = max(largura, altura) / (1 - 2 * MARGEM)
    meio = (caixa[2] + caixa[3]) / 2
    QP.enquadrar(cam, Vector(cima * meio), metros)
    cena.render.resolution_x = cena.render.resolution_y = PX
    print(f'CELULA {metros:.3f} m  (corpo {largura:.2f} × {altura:.2f} m)  centro {meio:+.3f} m acima da âncora')

    if not SEM_RENDER:
        for k in range(1, QUADROS + 1):
            cena.frame_set(k)
            cena.render.filepath = os.path.join(SAIDA, f'nado-{k - 1:02d}.png')
            bpy.ops.render.render(write_still=True)
            print('QUADRO', k - 1)
        with open(os.path.join(SAIDA, 'nado.json'), 'w', encoding='utf-8') as arq:
            json.dump({'sequencia': 'nado', 'quadros': QUADROS, 'qps': QPS, 'px': PX, 'metros': round(metros, 4),
                       'centro': [0.0, round(meio / metros, 4)], 'borrao': BORRAO}, arq, indent=2)
    cena.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    print('BLEND', BLEND)


# Só roda quando chamado direto: outra ferramenta pode importar as chaves e as
# curvas daqui sem renderizar o nado (era o caso de tools/queda_massa.py, que
# ficou na tag queda-f2b-suspensa).
if __name__ == '__main__':
    principal()
