"""Ajuste do modelo dos projetos aos números medidos no original.

Simula a cena (câmera, painéis rígidos sobre um tambor raso, desvio lateral,
giro, lente de TV) e mede o resultado do mesmo jeito que tools/medicao/medir.js:
caixa e área da silhueta, e uma reta no miolo (60% central) de cada borda.
Depois procura os números do modelo que mais se aproximam do original.

Alvos, tirados de material/medicao/roteiro-30fps-trilhas.json:
- painel parado no centro: caixa e curvatura das bordas;
- vizinhos parados: caixa visível e giro da borda virada para o centro;
- caminho: para cada faixa de altura do centro do painel, x do centro,
  ângulo de cada borda e área (só painéis inteiros na tela).

Uso: python tools/medicao/ajustar.py            → ajusta e grava ajuste.json
     python tools/medicao/ajustar.py --mostrar  → só compara o ajuste gravado
"""

import json
import math
import os
import statistics as est
import sys

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PASTA = os.path.join(RAIZ, 'material', 'medicao')

LARG_PX, ALT_PX = 1920, 1080  # tela da gravação
ASPECTO = LARG_PX / ALT_PX
FOV = 50.0
DIST = 6.0
TAN = math.tan(math.radians(FOV / 2))
ALTURA_TELA = 2 * DIST * TAN  # altura vista no plano z = 0
MIOLO = 0.2

# ---------------------------------------------------------------- alvos

def alvos():
    with open(os.path.join(PASTA, 'roteiro-30fps-trilhas.json'), encoding='utf-8') as arq:
        dados = json.load(arq)
    # Só as passagens de projetos com conteúdo escuro: nos de conteúdo claro
    # parte do painel some no fundo, a área parada cai de 0,307 para ~0,27 e o
    # centro medido puxa até 2,5% para a esquerda.
    pontos = []
    for tr in dados['trilhas']:
        perto = [p['area'] for p in tr['pontos']
                 if abs(p['cy'] - 0.5) < 0.03 and not any(p['encosta'].values()) and p['area'] > 0.1]
        if perto and est.median(perto) >= 0.29:
            pontos += tr['pontos']
    inteiros = [p for p in pontos if not any(p['encosta'].values()) and p['area'] > 0.1]

    def med(lista, chave):
        valores = [p[chave] for p in lista if p.get(chave) is not None]
        return est.median(valores) if len(valores) >= 5 else None

    faixas = []
    for k in range(-6, 7):
        y = 0.5 + k * 0.05
        lista = [p for p in inteiros if abs(p['cy'] - y) <= 0.025]
        if len(lista) < 10:
            continue
        faixas.append({
            'y': y,
            'y_mediana': med(lista, 'cy'),
            'n': len(lista),
            'x': med(lista, 'cx'),
            'cima': med(lista, 'cima'),
            'baixo': med(lista, 'baixo'),
            'esquerda': med(lista, 'esquerda'),
            'direita': med(lista, 'direita'),
            'area': med(lista, 'area'),
        })
    # Parado no centro (centro a menos de 0,01 do meio e área grande).
    parados = [p for p in inteiros if abs(p['cx'] - 0.5) < 0.012 and abs(p['cy'] - 0.5) < 0.012 and p['area'] > 0.29]
    caixa = [est.median(p['caixa'][i] for p in parados) for i in range(4)]
    flechas = {lado: med(parados, f'flecha_{lado}') for lado in ('cima', 'baixo', 'esq', 'dir')}
    return {
        'faixas': faixas,
        'parado': {'caixa': caixa, 'flechas': flechas, 'n': len(parados)},
        # Vizinhos comuns parados (medidos na análise: simétricos).
        'vizinho_cima': {'caixa_x': (0.184, 0.386), 'y_max': 0.146, 'angulo': 22.3},
        'vizinho_baixo': {'caixa_x': (0.614, 0.814), 'y_min': 0.852, 'angulo': 22.1},
    }

# ---------------------------------------------------------------- simulação

def lente(nx, ny, k, kx=1.0):
    """Coordenada nominal (-1..1) → coordenada na tela depois da lente.
    A lente busca em c·(1 + k(kx·cx² + cy²)); a cena é desenhada com margem,
    então a posição nominal n aparece onde c·(1 + k(kx·cx² + cy²)) = n.
    kx > 1 curva mais no sentido da largura."""
    if k == 0:
        return nx, ny
    cx, cy = nx, ny
    for _ in range(8):
        fator = 1 + k * (kx * cx * cx + cy * cy)
        cx, cy = nx / fator, ny / fator
    return cx, cy


def lente_tv(nx, ny, a, b):
    """Lente de TV comum: busca em (cx·(1 + a·cy²), cy·(1 + b·cx²)).
    O meio de cada borda da tela não se mexe; os cantos curvam."""
    cx, cy = nx, ny
    for _ in range(10):
        cx = nx / (1 + a * cy * cy)
        cy = ny / (1 + b * cx * cx)
    return cx, cy


def projetar(p, k):
    x, y, z = p
    zc = z - DIST
    nx = (x / -zc) / (TAN * ASPECTO)
    ny = (y / -zc) / TAN
    if len(k) == 3:
        cx, cy = lente_tv(nx, ny, k[1], k[2])
    else:
        cx, cy = lente(nx, ny, k[0], k[1])
    return ((cx + 1) / 2, (1 - cy) / 2)  # fração da tela, y para baixo


def rot_z(p, a):
    c, s = math.cos(a), math.sin(a)
    return (p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2])


def rot_x(p, a):
    c, s = math.cos(a), math.sin(a)
    return (p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c)


def rot_eixo(p, eixo, a):
    """Rodrigues: gira p em torno do eixo unitário pelo ângulo a."""
    ux, uy, uz = eixo
    c, s = math.cos(a), math.sin(a)
    x, y, z = p
    ponto = ux * x + uy * y + uz * z
    cruz = (uy * z - uz * y, uz * x - ux * z, ux * y - uy * x)
    return (
        x * c + cruz[0] * s + ux * ponto * (1 - c),
        y * c + cruz[1] * s + uy * ponto * (1 - c),
        z * c + cruz[2] * s + uz * ponto * (1 - c),
    )


def pose(s, m):
    """Posição, eixo da inclinação, ângulo e giro de um painel no ponto s do caminho.

    Tambor com o eixo inclinado de `eixo` radianos no plano da tela: o painel anda
    na direção perpendicular ao eixo e se inclina girando em torno dele. Com eixo 0
    é o tambor deitado, e o desvio lateral vem de `desvio`."""
    angulo = s / m['raio']
    distancia = m['raio'] * math.sin(angulo)
    fi = m.get('eixo', 0.0)
    # A inclinação do painel pode girar em torno de um eixo próprio
    # (eixo_incl), diferente da direção do caminho.
    fi_incl = m.get('eixo_incl', fi)
    eixo = (math.cos(fi_incl), math.sin(fi_incl), 0.0)
    x = (-math.sin(fi) * distancia - m.get('desvio', 0.0) * distancia
         - m.get('desvio3', 0.0) * distancia ** 3 / ALTURA_TELA ** 2)
    y = math.cos(fi) * distancia
    z = m['raio'] * math.cos(angulo) - m['raio']
    giro = m['giro'] * min(abs(distancia) / (0.85 * ALTURA_TELA), 1.3) ** m['curva']
    return (x, y, z), eixo, -angulo * m.get('incl', 1.0), giro


def contorno(s, m, n=48):
    """Bordas do painel na tela: dict lado → lista de pontos (fração da tela)."""
    (px, py, pz), eixo, inclinacao, giro = pose(s, m)
    w = m['largura'] * ALTURA_TELA
    h = m['altura'] * ALTURA_TELA

    def mundo(lx, ly):
        p = rot_eixo(rot_z((lx, ly, 0.0), giro), eixo, inclinacao)
        if 'lente_a' in m:
            lente_usada = ('tv', m['lente_a'], m['lente_b'])
        else:
            lente_usada = (m['lente'], m.get('lente_x', 1.0))
        return projetar((p[0] + px, p[1] + py, p[2] + pz), lente_usada)

    t = [i / (n - 1) for i in range(n)]
    return {
        'cima': [mundo(-w / 2 + w * u, h / 2) for u in t],
        'baixo': [mundo(-w / 2 + w * u, -h / 2) for u in t],
        'esquerda': [mundo(-w / 2, -h / 2 + h * u) for u in t],
        'direita': [mundo(w / 2, -h / 2 + h * u) for u in t],
    }


def ajustar_reta(pontos, horizontal):
    """v = a + b·u em pixels; devolve ângulo como medir.js."""
    if len(pontos) < 6:
        return None
    # Pixels de uma tela com a proporção atual (ASPECTO pode mudar).
    largura_px = ALT_PX * ASPECTO
    us = [(p[0] * largura_px if horizontal else p[1] * ALT_PX) for p in pontos]
    vs = [(p[1] * ALT_PX if horizontal else p[0] * largura_px) for p in pontos]
    mu = sum(us) / len(us)
    suu = sum((u - mu) ** 2 for u in us)
    if suu == 0:
        return None
    b = sum((u - mu) * v for u, v in zip(us, vs)) / suu
    return math.degrees(math.atan(-b)) if horizontal else math.degrees(math.atan(b))


def flecha(pontos, horizontal, lado):
    """Quanto o meio da borda se afasta da reta entre as pontas (fração da tela)."""
    if len(pontos) < 6:
        return None
    a, b = pontos[0], pontos[-1]
    meio = pontos[len(pontos) // 2]
    if horizontal:
        corda = (a[1] + b[1]) / 2
        desvio = meio[1] - corda  # positivo = para baixo
        return -desvio if lado == 'cima' else desvio
    corda = (a[0] + b[0]) / 2
    desvio = meio[0] - corda
    return -desvio if lado == 'esq' else desvio


def medir(s, m):
    bordas = contorno(s, m)
    todos = [p for lista in bordas.values() for p in lista]
    visiveis = [p for p in todos if 0 <= p[0] <= 1 and 0 <= p[1] <= 1] or todos
    x0 = min(p[0] for p in visiveis)
    x1 = max(p[0] for p in visiveis)
    y0 = min(p[1] for p in visiveis)
    y1 = max(p[1] for p in visiveis)
    saida = {'caixa': (x0, y0, x1, y1)}
    for lado, lista in bordas.items():
        horizontal = lado in ('cima', 'baixo')
        if horizontal:
            corte = (x1 - x0) * MIOLO
            uteis = [p for p in lista if x0 + corte <= p[0] <= x1 - corte and 0 < p[1] < 1]
        else:
            corte = (y1 - y0) * MIOLO
            uteis = [p for p in lista if y0 + corte <= p[1] <= y1 - corte and 0 < p[0] < 1]
        saida[lado] = ajustar_reta(uteis, horizontal)
    # Área e centro do polígono (contorno fechado), só para painéis inteiros.
    poligono = bordas['cima'] + bordas['direita'][::-1] + bordas['baixo'][::-1] + bordas['esquerda']
    area = 0.0
    cx = 0.0
    cy = 0.0
    for (xa, ya), (xb, yb) in zip(poligono, poligono[1:] + poligono[:1]):
        cruz = xa * yb - xb * ya
        area += cruz
        cx += (xa + xb) * cruz
        cy += (ya + yb) * cruz
    area /= 2
    if area != 0:
        cx /= 6 * area
        cy /= 6 * area
    saida['area'] = abs(area)
    saida['centro'] = (cx, cy)
    saida['flechas'] = {
        'cima': flecha(bordas['cima'][10:-10], True, 'cima'),
        'baixo': flecha(bordas['baixo'][10:-10], True, 'baixo'),
        'esq': flecha(bordas['esquerda'][10:-10], False, 'esq'),
        'dir': flecha(bordas['direita'][10:-10], False, 'dir'),
    }
    return saida


def tabela_centros(m, n=25):
    """Centro y do painel para uma grade de pontos do caminho."""
    lista = []
    for i in range(n):
        s = (-1.4 + 2.8 * i / (n - 1)) * ALTURA_TELA
        lista.append((s, medir(s, m)['centro'][1]))
    return lista


def s_para_centro(y_alvo, tabela):
    """Ponto do caminho em que o centro do painel fica em y_alvo (interpolado)."""
    for (sa, ya), (sb, yb) in zip(tabela, tabela[1:]):
        if (ya - y_alvo) * (yb - y_alvo) <= 0 and ya != yb:
            return sa + (sb - sa) * (y_alvo - ya) / (yb - ya)
    return None

# ---------------------------------------------------------------- erro

def erros(m, alvo, detalhar=False):
    linhas = []
    total = 0.0

    def soma(nome, simulado, medido, escala):
        nonlocal total
        if simulado is None or medido is None:
            return
        e = (simulado - medido) / escala
        total += e * e
        if detalhar:
            linhas.append(f'    {nome:28s} medido {medido:8.3f}  modelo {simulado:8.3f}  dif {simulado - medido:+7.3f}')

    # Parado no centro.
    parado = medir(0.0, m)
    for i, nome in enumerate(('caixa x0', 'caixa y0', 'caixa x1', 'caixa y1')):
        soma(f'parado {nome}', parado['caixa'][i], alvo['parado']['caixa'][i], 0.005)
    for lado, valor in alvo['parado']['flechas'].items():
        soma(f'parado flecha {lado}', parado['flechas'][lado], valor, 0.003)

    # Vizinhos parados.
    espaco = m['espaco'] * ALTURA_TELA
    cima = medir(espaco, m)
    baixo = medir(-espaco, m)
    soma('vizinho cima x0', cima['caixa'][0], alvo['vizinho_cima']['caixa_x'][0], 0.01)
    soma('vizinho cima x1', cima['caixa'][2], alvo['vizinho_cima']['caixa_x'][1], 0.01)
    soma('vizinho cima y1', cima['caixa'][3], alvo['vizinho_cima']['y_max'], 0.01)
    soma('vizinho cima giro', cima['baixo'], alvo['vizinho_cima']['angulo'], 1.5)
    soma('vizinho baixo x0', baixo['caixa'][0], alvo['vizinho_baixo']['caixa_x'][0], 0.01)
    soma('vizinho baixo x1', baixo['caixa'][2], alvo['vizinho_baixo']['caixa_x'][1], 0.01)
    soma('vizinho baixo y0', baixo['caixa'][1], alvo['vizinho_baixo']['y_min'], 0.01)
    soma('vizinho baixo giro', baixo['cima'], alvo['vizinho_baixo']['angulo'], 1.5)

    # Caminho.
    tabela = tabela_centros(m)
    for faixa in alvo['faixas']:
        s = s_para_centro(faixa['y'], tabela)
        if s is None:
            total += 25
            continue
        sim = medir(s, m)
        rotulo = f'y {faixa["y"]:.2f}'
        soma(f'{rotulo} x', sim['centro'][0], faixa['x'], 0.01)
        # Área com tolerância folgada: o conteúdo claro do TRIAR e do CATALOGUE
        # some no fundo e puxa a área medida para baixo.
        soma(f'{rotulo} área', sim['area'], faixa['area'], 0.025)
        for lado in ('cima', 'baixo', 'esquerda', 'direita'):
            soma(f'{rotulo} {lado}', sim[lado], faixa[lado], 1.5)
    return total, linhas

# ---------------------------------------------------------------- busca

MODELOS = {
    # Tambor deitado com desvio lateral à parte (o atual).
    'deitado': {
        'parametros': ['altura', 'largura', 'raio', 'espaco', 'desvio', 'desvio3', 'giro', 'curva', 'lente'],
        'inicial': {'altura': 0.7, 'largura': 1.06, 'raio': 2.5 * ALTURA_TELA, 'espaco': 0.82,
                    'desvio': 0.3, 'desvio3': 0.0, 'giro': 0.5, 'curva': 3.0, 'lente': 0.155},
        'passos': [0.05, 0.08, 1.5, 0.08, 0.1, 0.1, 0.15, 0.6, 0.04],
    },
    # Tambor com o eixo inclinado no plano da tela: o desvio sai da inclinação.
    'inclinado': {
        'parametros': ['altura', 'largura', 'raio', 'espaco', 'eixo', 'giro', 'curva', 'lente'],
        'inicial': {'altura': 0.7, 'largura': 1.06, 'raio': 2.5 * ALTURA_TELA, 'espaco': 0.82,
                    'eixo': 0.3, 'giro': 0.4, 'curva': 3.0, 'lente': 0.155},
        'passos': [0.05, 0.08, 1.5, 0.08, 0.1, 0.15, 0.6, 0.04],
    },
    # O mesmo, com a inclinação do painel livre do raio e a lente curvando mais
    # na largura que na altura.
    'inclinado2': {
        'parametros': ['altura', 'largura', 'raio', 'espaco', 'eixo', 'incl', 'giro', 'curva', 'lente', 'lente_x'],
        'inicial': {'altura': 0.634, 'largura': 0.979, 'raio': 2.63 * ALTURA_TELA, 'espaco': 0.987,
                    'eixo': 0.372, 'incl': 1.0, 'giro': 0.3, 'curva': 3.06, 'lente': 0.168, 'lente_x': 1.0},
        'passos': [0.04, 0.06, 1.5, 0.06, 0.08, 0.5, 0.1, 0.5, 0.04, 0.5],
    },
    # Igual, com a lente de TV comum (horizontal depende da altura e vice-versa).
    'inclinado_tv': {
        'parametros': ['altura', 'largura', 'raio', 'espaco', 'eixo', 'incl', 'giro', 'curva', 'lente_a', 'lente_b'],
        'inicial': {'altura': 0.637, 'largura': 1.074, 'raio': 1.78 * ALTURA_TELA, 'espaco': 1.11,
                    'eixo': 0.41, 'incl': 0.81, 'giro': 0.11, 'curva': 2.9, 'lente_a': 0.1, 'lente_b': 0.3},
        'passos': [0.04, 0.06, 1.0, 0.06, 0.06, 0.2, 0.08, 0.5, 0.05, 0.1],
    },
    # Igual, com a inclinação do painel em volta de um eixo próprio (eixo_incl),
    # separado da direção do caminho (eixo). É o modelo em uso
    # (src/render/scenes/projetos.js); parte do último ajuste.
    'inclinado_tv2': {
        'parametros': ['altura', 'largura', 'raio', 'espaco', 'eixo', 'eixo_incl', 'incl', 'giro', 'curva',
                       'lente_a', 'lente_b'],
        'inicial': {'altura': 0.6005, 'largura': 0.9497, 'raio': 1.5804 * ALTURA_TELA, 'espaco': 1.0144,
                    'eixo': 0.3476, 'eixo_incl': 0.5531, 'incl': 0.568, 'giro': 0.1014, 'curva': 2.9419,
                    'lente_a': 0.1411, 'lente_b': 0.4901},
        'passos': [0.02, 0.03, 0.2 * ALTURA_TELA, 0.03, 0.03, 0.08, 0.08, 0.03, 0.3, 0.03, 0.06],
    },
}
LIMITES = {
    'altura': (0.4, 1.0), 'largura': (0.6, 1.6), 'raio': (0.5 * ALTURA_TELA, 20 * ALTURA_TELA), 'espaco': (0.5, 1.4),
    'desvio': (-0.2, 0.8), 'desvio3': (-1.0, 1.0), 'giro': (0.0, 1.5), 'curva': (1.0, 6.0), 'lente': (0.0, 0.4),
    'eixo': (-0.2, 1.0), 'incl': (0.0, 5.0), 'lente_x': (0.2, 5.0),
    'lente_a': (0.0, 1.0), 'lente_b': (0.0, 1.0), 'eixo_incl': (-0.5, 1.5),
}


def custo(v, alvo, parametros):
    m = dict(zip(parametros, v))
    for chave, valor in m.items():
        lo, hi = LIMITES[chave]
        if not lo <= valor <= hi:
            return 1e9
    try:
        return erros(m, alvo)[0]
    except (ZeroDivisionError, ValueError, TypeError):
        return 1e9


def nelder_mead(f, x0, passos, iteracoes=450):
    n = len(x0)
    simplex = [x0[:]] + [[x0[j] + (passos[j] if j == i else 0) for j in range(n)] for i in range(n)]
    valores = [f(x) for x in simplex]
    for it in range(iteracoes):
        ordem = sorted(range(n + 1), key=lambda i: valores[i])
        simplex = [simplex[i] for i in ordem]
        valores = [valores[i] for i in ordem]
        centro = [sum(simplex[i][j] for i in range(n)) / n for j in range(n)]
        pior = simplex[-1]
        refl = [centro[j] + (centro[j] - pior[j]) for j in range(n)]
        fr = f(refl)
        if fr < valores[0]:
            exp = [centro[j] + 2 * (centro[j] - pior[j]) for j in range(n)]
            fe = f(exp)
            simplex[-1], valores[-1] = (exp, fe) if fe < fr else (refl, fr)
        elif fr < valores[-2]:
            simplex[-1], valores[-1] = refl, fr
        else:
            contr = [centro[j] + 0.5 * (pior[j] - centro[j]) for j in range(n)]
            fc = f(contr)
            if fc < valores[-1]:
                simplex[-1], valores[-1] = contr, fc
            else:
                melhor = simplex[0]
                simplex = [melhor] + [[melhor[j] + 0.5 * (x[j] - melhor[j]) for j in range(n)] for x in simplex[1:]]
                valores = [valores[0]] + [f(x) for x in simplex[1:]]
        if it % 100 == 0:
            print(f'  volta {it}: erro {valores[0]:.2f}', flush=True)
    i = min(range(n + 1), key=lambda k: valores[k])
    return simplex[i], valores[i]


def ajustar(nome, alvo):
    modelo = MODELOS[nome]
    parametros = modelo['parametros']
    v = [modelo['inicial'][p] for p in parametros]
    passos = modelo['passos']
    melhor, valor = v, custo(v, alvo, parametros)
    for rodada in range(3):
        melhor, valor = nelder_mead(lambda x: custo(x, alvo, parametros), melhor, passos)
        passos = [p * 0.5 for p in passos]
        print(f'  {nome} rodada {rodada}: erro {valor:.2f}', flush=True)
    return dict(zip(parametros, melhor)), valor


def mostrar(nome, m, alvo):
    total, linhas = erros(m, alvo, detalhar=True)
    print(f'\nMODELO {nome}')
    for p, valor in m.items():
        exibido = valor / ALTURA_TELA if p == 'raio' else valor
        extra = '  (× altura da tela)' if p in ('raio', 'altura', 'largura', 'espaco') else ''
        extra = f'  ({math.degrees(valor):.1f}°)' if p == 'eixo' else extra
        print(f'  {p:8s} {exibido:8.4f}{extra}')
    print(f'ERRO TOTAL {total:.2f}  (cada termo: diferença ÷ tolerância, ao quadrado)')
    print('\n'.join(linhas))


def main():
    alvo = alvos()
    caminho = os.path.join(PASTA, 'ajuste.json')
    if '--mostrar' in sys.argv:
        with open(caminho, encoding='utf-8') as arq:
            salvos = json.load(arq)
    else:
        print(f'{len(alvo["faixas"])} faixas de caminho, {alvo["parado"]["n"]} quadros parados no centro', flush=True)
        salvos = {}
        escolhidos = [a for a in sys.argv[1:] if a in MODELOS] or list(MODELOS)
        for nome in escolhidos:
            m, valor = ajustar(nome, alvo)
            salvos[nome] = {'modelo': m, 'erro': valor}
        if os.path.exists(caminho):
            with open(caminho, encoding='utf-8') as arq:
                anteriores = json.load(arq)
            anteriores.update(salvos)
            salvos = anteriores
        with open(caminho, 'w', encoding='utf-8') as arq:
            json.dump(salvos, arq, indent=1)
    for nome, dados in salvos.items():
        mostrar(nome, dados['modelo'], alvo)


if __name__ == '__main__':
    main()
