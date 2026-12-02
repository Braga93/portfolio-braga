# Leitor de ASF/AMC (Acclaim, como o CMU distribui): devolve, por quadro, a
# posição de cada junta em metros e a rotação global de cada osso.
#
# Convenções do formato (as mesmas do leitor de CalciferZh e do manual do
# Acclaim): cada osso tem um eixo local C (ângulos "axis", ordem XYZ = x
# primeiro, R = Rz·Ry·Rx); os graus de liberdade do AMC são rotações nesse
# eixo local, então no espaço do mundo o osso gira C·L·C⁻¹; a rotação global é
# a do pai vezes isso; a posição da ponta é a da base mais direção·comprimento
# girados. A raiz traduz (TX TY TZ) e gira (RX RY RZ) do mesmo jeito.
# Unidades do CMU: comprimento em 1/0,45 polegada; ângulos em graus; Y para cima.

import math

import numpy as np

POLEGADA = 0.0254
ESCALA_CMU = POLEGADA / 0.45  # 1 unidade do CMU = 0,05644 m


def _rot(eixo, graus):
    a = math.radians(graus)
    c, s = math.cos(a), math.sin(a)
    if eixo == 'x':
        return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    if eixo == 'y':
        return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def euler(angulos, ordem='XYZ'):
    """Matriz de rotação: o primeiro eixo da ordem é aplicado primeiro
    (R = R3·R2·R1). 'angulos' é (rx, ry, rz) em graus, sempre nessa ordem."""
    por_eixo = dict(zip('xyz', angulos))
    R = np.eye(3)
    for letra in ordem.lower():
        R = _rot(letra, por_eixo[letra]) @ R
    return R


class Osso:
    __slots__ = ('nome', 'direcao', 'comprimento', 'C', 'Cinv', 'dof', 'pai', 'filhos')

    def __init__(self, nome):
        self.nome = nome
        self.direcao = np.zeros(3)
        self.comprimento = 0.0
        self.C = np.eye(3)
        self.Cinv = np.eye(3)
        self.dof = []
        self.pai = None
        self.filhos = []


def ler_asf(caminho):
    """Devolve (ossos: dict nome→Osso, ordem_raiz: lista de dof da raiz)."""
    ossos = {'root': Osso('root')}
    ordem_raiz = ['tx', 'ty', 'tz', 'rx', 'ry', 'rz']
    secao = None
    atual = None
    with open(caminho, encoding='latin-1') as f:
        linhas = [l.strip() for l in f]
    i = 0
    while i < len(linhas):
        l = linhas[i]
        i += 1
        if not l or l.startswith('#'):
            continue
        if l.startswith(':'):
            secao = l.split()[0][1:]
            continue
        partes = l.split()
        if secao == 'root':
            if partes[0] == 'order':
                ordem_raiz = [p.lower() for p in partes[1:]]
            elif partes[0] == 'axis':
                ossos['root'].C = euler((0, 0, 0), partes[1])
                ossos['root'].Cinv = ossos['root'].C.T
        elif secao == 'bonedata':
            if partes[0] == 'begin':
                atual = None
            elif partes[0] == 'name':
                atual = Osso(partes[1])
                ossos[partes[1]] = atual
            elif partes[0] == 'direction':
                atual.direcao = np.array([float(x) for x in partes[1:4]])
            elif partes[0] == 'length':
                atual.comprimento = float(partes[1]) * ESCALA_CMU
            elif partes[0] == 'axis':
                ang = [float(x) for x in partes[1:4]]
                ordem = partes[4] if len(partes) > 4 else 'XYZ'
                atual.C = euler(ang, ordem)
                atual.Cinv = atual.C.T
            elif partes[0] == 'dof':
                atual.dof = [p.lower() for p in partes[1:]]
            elif partes[0] == 'end':
                atual = None
        elif secao == 'hierarchy':
            if partes[0] in ('begin', 'end'):
                continue
            pai = ossos[partes[0]]
            for nome in partes[1:]:
                ossos[nome].pai = pai
                pai.filhos.append(ossos[nome])
    return ossos, ordem_raiz


def ler_amc(caminho):
    """Devolve lista de quadros; cada quadro é dict nome→lista de floats."""
    quadros = []
    atual = None
    with open(caminho, encoding='latin-1') as f:
        for l in f:
            l = l.strip()
            if not l or l.startswith('#') or l.startswith(':'):
                continue
            partes = l.split()
            if len(partes) == 1 and partes[0].isdigit():
                atual = {}
                quadros.append(atual)
                continue
            if atual is None:
                continue
            atual[partes[0]] = [float(x) for x in partes[1:]]
    return quadros


def _ordem_percurso(ossos):
    fila, ordem = [ossos['root']], []
    while fila:
        o = fila.pop(0)
        ordem.append(o)
        fila.extend(o.filhos)
    return ordem


def posicoes(ossos, ordem_raiz, quadros):
    """Para cada quadro: (pos: dict nome→vetor (m) da PONTA do osso — a raiz é a
    pelve; rot: dict nome→matriz global 3×3). Devolve duas listas."""
    ordem = _ordem_percurso(ossos)
    todas_pos, todas_rot = [], []
    for q in quadros:
        pos, rot = {}, {}
        raiz = ossos['root']
        valores = dict(zip(ordem_raiz, q.get('root', [0] * 6)))
        t = np.array([valores.get('tx', 0), valores.get('ty', 0), valores.get('tz', 0)]) * ESCALA_CMU
        L = euler((valores.get('rx', 0), valores.get('ry', 0), valores.get('rz', 0)))
        rot['root'] = raiz.C @ L @ raiz.Cinv
        pos['root'] = t
        for o in ordem[1:]:
            ang = {'rx': 0.0, 'ry': 0.0, 'rz': 0.0}
            for chave, v in zip(o.dof, q.get(o.nome, [])):
                ang[chave] = v
            L = euler((ang['rx'], ang['ry'], ang['rz']))
            rot[o.nome] = rot[o.pai.nome] @ o.C @ L @ o.Cinv
            pos[o.nome] = pos[o.pai.nome] + rot[o.nome] @ (o.direcao * o.comprimento)
        todas_pos.append(pos)
        todas_rot.append(rot)
    return todas_pos, todas_rot


def segmentos(ossos):
    """Pares (pai, filho) para desenhar o boneco de palito."""
    return [(o.pai.nome, o.nome) for o in _ordem_percurso(ossos)[1:]]


def carregar(asf, amc):
    ossos, ordem_raiz = ler_asf(asf)
    quadros = ler_amc(amc)
    pos, rot = posicoes(ossos, ordem_raiz, quadros)
    return ossos, pos, rot


if __name__ == '__main__':
    # validação rápida: blender/python -I tools/mocap_asf.py <asf> <amc>
    import sys
    ossos, pos, rot = carregar(sys.argv[1], sys.argv[2])
    nomes = list(pos[0].keys())
    ys = np.array([[p[n][1] for n in nomes] for p in pos])
    print('quadros', len(pos), 'ossos', len(nomes))
    print('altura (cabeça − pé mais baixo) m: %.2f' % (ys[:, nomes.index('head')].max() - ys.min()))
    print('pé mais baixo ao longo do tempo: min %.3f  mediana %.3f  max %.3f' % (
        ys.min(), float(np.median(ys.min(axis=1))), ys.min(axis=1).max()))
    for n in ('lfemur', 'ltibia', 'rhumerus', 'rradius', 'rhand', 'head'):
        print('%-9s %.3f m' % (n, ossos[n].comprimento))
