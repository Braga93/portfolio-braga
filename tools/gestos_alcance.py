# O vocabulário de gestos de alcance dos clones (fase 3 do plano da massa),
# calibrado pelas capturas do CMU e pelo conceito recalibrado (aba
# "Coreografia dos clones": "Medição nas capturas do CMU" e "Conceito
# recalibrado pelas capturas"). Importado por scripts rodando no Blender.
#
# Um gesto é: chaves (quadro relativo, pose por osso, ease do trecho), a
# cascata (atraso por osso), canais próprios (dedos), a investida do corpo
# (metros rumo ao alvo) e a janela do tremor. aplicar() grava tudo como
# chaves de quaternion por cima da pose que o rig tiver no quadro de início
# (a pose do mergulho, ou a da vida da massa). Números:
# - disparo de 18 quadros em sino assimétrico (pico a 40%, média/pico 0,64);
#   desesperado ×0,8 com dois braços; cansado ×1,4 e o braço cede;
# - cascata: peito −5, coluna −6, cabeça/pescoço −4, clavícula −2, úmero 0,
#   antebraço +4, punho +8 quadros;
# - dedos: abrem até 70% do trajeto, começam a fechar 3 quadros antes do
#   contato previsto, fecham mais rápido no contato (Cesqui 2016);
# - investida do tronco 0,55 m em 25 quadros, em sino;
# - final "segura": treme 17 quadros, recua em 12 (sem solavanco), solta;
#   final "falha": fecha sobre o nada, recolhe 15 cm em 9 quadros, pausa,
#   tenta de novo menor, recua e solta.

import math
import random

from mathutils import Quaternion, Vector

import clone_enxame_comum as comum

FPS = 30
cena = comum.cena
OSSOS = {'R': {'clav': 'Arm.R_021', 'up': 'UpArm.R_022', 'low': 'LowArm.R_023', 'palma': 'Palm.R_024'},
         'L': {'clav': 'Arm.L_07', 'up': 'UpArm.L_08', 'low': 'LowArm.L_09', 'palma': 'Palm.L_010'}}
BRACO = ('UpArm.R_022', 'LowArm.R_023', 'Palm.R_024', 'UpArm.L_08', 'LowArm.L_09', 'Palm.L_010')
VARIANTES = {
    'alcance': dict(escala_tempo=1.0, forca=1.0),
    'desesperado': dict(escala_tempo=0.8, forca=1.2, dois_bracos=True),
    'cansado': dict(escala_tempo=1.4, forca=0.85, cansado=True),
}


# ------------------------------------------------------------ eases
def ease_inout(t):
    return t * t * (3 - 2 * t)


def ease_out(t):
    return 1 - (1 - t) ** 3


def ease_sino(t, pico=0.4):
    """Velocidade em sino assimétrico: pico em 'pico' do tempo, desaceleração
    mais longa, média/pico 2/π. A forma medida nos alcances reais."""
    t = min(1.0, max(0.0, t))
    if t <= pico:
        return pico * (1 - math.cos(math.pi * t / (2 * pico)))
    u = 0.5 + (t - pico) / (2 * (1 - pico))
    return pico - (1 - pico) * math.cos(math.pi * u)


def ease_sino_40(t):
    return ease_sino(t, 0.4)


def interp_1d(chaves, f):
    if f <= chaves[0][0]:
        return chaves[0][1]
    for (fa, a), (fb, b) in zip(chaves, chaves[1:]):
        if f <= fb:
            return a + (b - a) * ease_inout((f - fa) / max(1, fb - fa))
    return chaves[-1][1]


def dedos(rig, lado):
    """Nomes dos ossos de dedo de um lado ('R' ou 'L')."""
    sufixo = '.' + lado.lower()
    return [b.name for b in rig.data.bones if b.name.startswith('f') and b.name[1].isdigit() and sufixo in b.name]


# ------------------------------------------------------------ o gesto
def gesto(rig, variante='alcance', lado='R', final='segura', semente=0, escala_tempo=None, forca=None, alcance_extra=0.0):
    """Monta o gesto de alcance. Devolve um dict com chaves, atraso, especiais,
    investida, tremor, fim, contato (quadro previsto do contato) e ossos.
    alcance_extra (m): quanto a mais o corpo avança a partir do disparo e não
    volta (um agarre que puxa o corpo até o alvo, em vez de reposicioná-lo)."""
    par = dict(VARIANTES[variante])
    if escala_tempo is not None:
        par['escala_tempo'] = escala_tempo
    if forca is not None:
        par['forca'] = forca
    et, fr = par['escala_tempo'], par['forca']
    cansado = par.get('cansado', False)
    lados = ['R', 'L'] if par.get('dois_bracos') else [lado]
    T = lambda q: int(round(q * et))  # noqa: E731

    def braco(l, up, low, palma, dedo):
        o = OSSOS[l]
        d = {o['clav']: (up * 0.25, 0, 0), o['up']: (up, 0, 0), o['low']: (low, 0, 0), o['palma']: (palma, 0, 0)}
        for n in dedos(rig, l):
            d[n] = (dedo, 0, 0)
        return d

    def pose(peito, cabeca, up, low, palma, dedo):
        p = {'Chest_04': (peito, 0, 0), 'Spine_03': (peito * 0.5, 0, 0), 'Head_06': (cabeca, 0, 0), 'Neck_05': (cabeca * 0.5, 0, 0)}
        for l in lados:
            p.update(braco(l, up * fr, low, palma, dedo))
        return p

    chaves = [(0, pose(0, 0, 0, 0, 0, 0), ease_inout),
              (T(10), pose(-12, -14, -28 * fr, 48, -10, -6), ease_inout),       # antecipa
              (T(28), pose(26, 22, 64, -8, 18, -26), ease_sino_40),             # dispara; o fim do sino é a sobra
              (T(35), pose(24, 20, 60, -2, 15, -20), ease_inout)]               # assenta
    fd = 0.6 if cansado else 1.0
    canal = [(0, 0.0), (T(10), -6.0), (T(23), -26.0), (T(25), -22.0), (T(28), 6.0 * fd), (T(31), 30.0 * fd)]
    if cansado:
        chaves += [(T(52), pose(16, 10, 48, 6, 8, 6), ease_inout),            # o braço cede
                   (T(64), pose(4, -4, 22, 24, 4, 10), ease_inout),
                   (T(78), pose(0, -6, 6, 10, 0, 4), ease_inout)]
        canal += [(T(52), 20.0 * fd), (T(64), 8.0), (T(78), 2.0)]
        investida = [(0, 0.0), (T(10), -0.10), (T(35), 0.55 * fr), (T(52), 0.50 * fr), (T(64), 0.30), (T(78), 0.0)]
        tremor = (T(35), T(52))
        contato = T(28)
    elif final == 'falha':
        # fecha sobre o nada e recolhe 15 cm em 9 quadros; pausa; tenta de
        # novo, menor; recua e solta
        # recolhe pouco e em 9 quadros (15 cm na mão em 300 ms, como na captura:
        # 8° a menos no úmero, o cotovelo dobra), pausa, tenta de novo menor
        chaves += [(T(44), pose(22, 18, 56, 4, 14, 28), ease_inout),
                   (T(50), pose(20, 16, 54, 6, 12, 26), ease_inout),
                   (T(64), pose(22, 18, 54, 0, 12, -14), ease_sino_40),
                   (T(69), pose(20, 16, 50, 4, 10, 26), ease_inout),
                   (T(80), pose(6, 2, 20, 22, 4, 10), ease_inout),
                   (T(94), pose(0, 0, 4, 6, 0, 2), ease_inout)]
        canal += [(T(44), 26.0), (T(50), 20.0), (T(58), -18.0), (T(61), -14.0), (T(64), 8.0), (T(67), 30.0),
                  (T(80), 10.0), (T(94), 2.0)]
        investida = [(0, 0.0), (T(10), -0.10), (T(35), 0.55 * fr), (T(44), 0.44 * fr), (T(50), 0.44 * fr),
                     (T(64), 0.52 * fr), (T(69), 0.50 * fr), (T(80), 0.28), (T(94), 0.0)]
        tremor = (T(31), T(44))
        contato = T(28)
    else:  # segura
        chaves += [(T(52), pose(23, 18, 58, 0, 12, 28), ease_inout),           # segura tremendo
                   (T(64), pose(6, 4, 24, 20, 4, 10), ease_inout),             # recua em 12 quadros
                   (T(78), pose(0, 0, 4, 6, 0, 2), ease_inout)]                # solta
        canal += [(T(52), 28.0), (T(64), 12.0), (T(78), 2.0)]
        investida = [(0, 0.0), (T(10), -0.10), (T(35), 0.55 * fr), (T(52), 0.52 * fr), (T(64), 0.30), (T(78), 0.0)]
        tremor = (T(35), T(52))
        contato = T(28)
    # O avanço extra: um vetor do mundo que o corpo percorre com o perfil em
    # sino do disparo (de T(10) a T(35)) e não devolve: o herói se puxa até
    # o alvo (usado por aplicar_avancando). Um número vale ao longo de direcao.
    extra_vetor = None
    if alcance_extra:
        if isinstance(alcance_extra, (int, float)):
            investida = [(q, v + (alcance_extra if q >= T(28) else 0.0)) for q, v in investida]
        else:
            extra_vetor = Vector(alcance_extra)
    atraso = {'Chest_04': -5, 'Spine_03': -6, 'Head_06': -4, 'Neck_05': -4}
    especiais = {}
    for l in lados:
        o = OSSOS[l]
        atraso.update({o['clav']: -2, o['up']: 0, o['low']: 4, o['palma']: 8})
        for n in dedos(rig, l):
            atraso[n] = 0
            especiais[n] = canal
    ossos = set()
    for _, p, _ in chaves:
        ossos.update(p.keys())
    return {'chaves': chaves, 'atraso': atraso, 'especiais': especiais, 'investida': investida, 'tremor': tremor,
            'fim': chaves[-1][0] + max(atraso.values()), 'contato': contato, 'ossos': ossos, 'lados': lados,
            'variante': variante, 'final': final, 'semente': semente,
            'extra_vetor': extra_vetor, 'perfil_extra': (T(10), T(35))}


def perfil_extra(g, f):
    """0 antes do disparo, sobe em sino até 1 no assentar, fica em 1."""
    a, b = g['perfil_extra']
    return ease_sino_40((f - a) / max(1, b - a)) if f > a else 0.0


def interpolar(g, osso, f):
    f = f - g['atraso'].get(osso, 0)
    if osso in g['especiais']:
        return (interp_1d(g['especiais'][osso], f), 0.0, 0.0)
    chaves = g['chaves']
    if f <= chaves[0][0]:
        return chaves[0][1].get(osso, (0, 0, 0))
    for (fa, pa, _), (fb, pb, ease) in zip(chaves, chaves[1:]):
        if f <= fb:
            t = (f - fa) / max(1, fb - fa)
            a, b = pa.get(osso, (0, 0, 0)), pb.get(osso, (0, 0, 0))
            e = ease(t)
            return tuple(a[i] + (b[i] - a[i]) * e for i in range(3))
    return chaves[-1][1].get(osso, (0, 0, 0))


def avanco(g, f):
    inv = g['investida']
    for (fa, a), (fb, b) in zip(inv, inv[1:]):
        if fa <= f <= fb:
            t = (f - fa) / max(1, fb - fa)
            return a + (b - a) * (ease_sino_40(t) if b > a else ease_inout(t))
    return inv[-1][1] if f > inv[-1][0] else 0.0


# ------------------------------------------------------------ gravar no rig
def aplicar(rig, g, inicio, lugar, direcao, tremor_graus=0.9):
    """Grava o gesto no rig a partir do quadro 'inicio', por cima da pose que o
    rig tiver nesse quadro; o corpo investe de 'lugar' ao longo de 'direcao'
    (unitário). Devolve o último quadro gravado."""
    # Os ossos que se armam antes (atraso negativo: peito, cabeça) já estão em
    # movimento no quadro 'inicio'; a gravação começa no menor atraso, onde
    # todos estão na pose zero, e a base é lida lá. (Lendo em 'inicio', uma
    # segunda aplicação tomava a antecipação do peito como base e acumulava.)
    f0 = min(0, min(g['atraso'].values()))
    cena.frame_set(inicio + f0)
    comum.bpy.context.view_layer.update()
    for n in g['ossos']:
        rig.pose.bones[n].rotation_mode = 'QUATERNION'
    base = {n: rig.pose.bones[n].rotation_quaternion.copy() for n in g['ossos']}
    eixos = {n: comum.eixos_do_osso(rig, n) for n in g['ossos']}
    rnd = random.Random(g['semente'])
    ta, tb = g['tremor']
    for f in range(f0, g['fim'] + 1):
        for n in g['ossos']:
            d, l, tz = interpolar(g, n, f)
            if ta <= f <= tb and n in BRACO:
                d += rnd.gauss(0, tremor_graus)
            q = base[n] @ Quaternion(eixos[n]['dobra'], math.radians(d)) @ Quaternion(eixos[n]['lado'], math.radians(l)) @ Quaternion(eixos[n]['torce'], math.radians(tz))
            rig.pose.bones[n].rotation_quaternion = q
            rig.pose.bones[n].keyframe_insert('rotation_quaternion', frame=inicio + f)
        loc = Vector(lugar) + Vector(direcao) * avanco(g, f)
        if g.get('extra_vetor') is not None:
            loc += g['extra_vetor'] * perfil_extra(g, f)
        rig.location = loc
        rig.keyframe_insert('location', frame=inicio + f)
    return inicio + g['fim']


def base_do_corpo(rig, quadro=0):
    """No quadro dado: a direção da cabeça (base→cabeça) e a frente do peito,
    no espaço do objeto, para orientar o corpo inteiro."""
    cena.frame_set(quadro)
    comum.bpy.context.view_layer.update()
    pb = rig.pose.bones
    cabeca = (pb['Head_06'].head - pb['Base_02'].head).normalized()
    peito = pb['Chest_04'].matrix.to_3x3() @ comum.frente_local(rig, 'Chest_04')
    peito = (peito - cabeca * peito.dot(cabeca)).normalized()
    return cabeca, peito


def orientar(rig, cabeca_para, barriga_para, quadro=0):
    """Gira o objeto para a cabeça apontar 'cabeca_para' e a barriga
    'barriga_para' (vetores do mundo)."""
    from mathutils import Matrix
    cab, pei = base_do_corpo(rig, quadro)
    t = Vector(cabeca_para).normalized()
    n = Vector(barriga_para)
    n = (n - t * n.dot(t)).normalized()

    def base(a, b):
        c = a.cross(b).normalized()
        m = Matrix.Identity(3)
        m.col[0], m.col[1], m.col[2] = a, b, c
        return m
    rig.rotation_mode = 'QUATERNION'
    rig.rotation_quaternion = (base(t, n) @ base(cab, pei).inverted()).to_quaternion()


def palma_em(rig, lado, q):
    cena.frame_set(q)
    comum.bpy.context.view_layer.update()
    return rig.matrix_world @ rig.pose.bones[OSSOS[lado]['palma']].tail


def quadro_mais_perto(rig, lado, alvo, de, ate):
    return min(range(de, ate + 1), key=lambda q: (palma_em(rig, lado, q) - alvo).length)


def aplicar_para_alvo(rig, g, inicio, lugar, direcao, alvo, lado=None):
    """Duas passadas: grava, mede onde a palma chega mais perto do alvo, desloca
    o corpo pelo erro e grava de novo. Devolve (lugar corrigido, quadro)."""
    lado = lado or g['lados'][0]
    lugar2 = Vector(lugar)
    aplicar(rig, g, inicio, lugar2, direcao)
    q = quadro_mais_perto(rig, lado, alvo, inicio, inicio + g['fim'])
    erro = alvo - palma_em(rig, lado, q)
    passadas = [round(erro.length * 100, 1)]
    for _ in range(3):
        if erro.length < 0.005:
            break
        lugar2 = lugar2 + erro
        aplicar(rig, g, inicio, lugar2, direcao)
        q = quadro_mais_perto(rig, lado, alvo, inicio, inicio + g['fim'])
        erro = alvo - palma_em(rig, lado, q)
        passadas.append(round(erro.length * 100, 1))
    print('GESTO', g['variante'], g['final'], lado, 'palma a', passadas[-1], 'cm do alvo no quadro', q, '(erro por passada, cm:', passadas, ')')
    return lugar2, q


def aplicar_avancando(rig, fabrica, inicio, lugar, direcao, alvo, lado, passadas=4):
    """Como aplicar_para_alvo, mas sem mudar o lugar do corpo: o que falta para
    a palma chegar ao alvo vira avanço do corpo dentro do próprio gesto
    (alcance_extra), ao longo de 'direcao'. fabrica(extra) devolve o gesto.
    Sobra só o erro lateral. Devolve (gesto, quadro, erro em m)."""
    direcao = Vector(direcao).normalized()
    extra = Vector((0.0, 0.0, 0.0))
    g = fabrica(extra)
    aplicar(rig, g, inicio, lugar, direcao)
    q = quadro_mais_perto(rig, lado, alvo, inicio, inicio + g['fim'])
    erro = alvo - palma_em(rig, lado, q)
    historico = [round(erro.length * 100, 1)]
    for _ in range(passadas):
        if erro.length < 0.01:
            break
        # o que falta à mão vira avanço do corpo (a mão chega durante o
        # disparo, quando o perfil ainda não é 1: por isso itera)
        extra = extra + erro
        g = fabrica(extra)
        aplicar(rig, g, inicio, lugar, direcao)
        q = quadro_mais_perto(rig, lado, alvo, inicio, inicio + g['fim'])
        erro = alvo - palma_em(rig, lado, q)
        historico.append(round(erro.length * 100, 1))
    print('GESTO avançando', g['variante'], lado, 'avanço extra', round(extra.length, 2), 'm; palma a', historico[-1], 'cm do alvo no quadro', q, '(por passada:', historico, ')')
    return g, q, erro
