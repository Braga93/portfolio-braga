"""Q4 refeita: o teste de beleza das mãos (material/queda/ultima-luz/q4/contexto/teste-de-beleza.md).

Mede um quadro-chave a partir do render das silhuetas, em que cada clone tem uma
cor, e do JSON que o Blender escreve ao lado do render (tools/ultima_luz_q4_quadros.py).

  python3 ultima_luz_q4_beleza.py quadro.json [alvo.png] > resultado.json

O JSON do quadro traz: p (a rolagem), ele [x, y] (onde ele está na tela),
render (o PNG com as cores dos clones) e elementos, cada um com nome, cor
[r, g, b], papel ('mao' ou 'corpo'), tipo ('aberta', 'garra', 'gancho' ou
'fechando'), palma [x, y], pxm (pixels por metro na mão) e cabeca [x, y].
O alvo, se vier, é a máscara da imagem aprovada (branco onde é preto lá).
"""
import json
import math
import sys

import cv2
import numpy as np

# Os limiares do teste. Fixados em 12/12, antes dos quadros; não mudam nos ajustes.
B1 = {'aberta': (0.80, 3), 'garra': (0.80, 3), 'gancho': (0.88, 2), 'fechando': (0.88, 2), 'espessura': 0.30,
      'raio_m': 0.16, 'fundo_vao': 0.08}
B2 = {0.45: 140, 0.65: 140, 0.71: 50}          # px até a ponta mais perto; 0,80 e 0,85: cobrir o núcleo
B3 = {'resultante': 0.45, 'vao_graus': 120}
B4 = 1.6
B5 = {0.45: (0.0, 0.10), 0.65: (0.0, 0.20), 0.71: (0.10, 0.40), 0.80: (0.30, 0.75), 0.85: (0.45, 0.90)}
DISCO = 60
NUCLEO = 14
B7 = 2
B8 = 0.60


def mais_perto(tabela, p):
    return tabela[min(tabela, key=lambda q: abs(q - p))]


def separar(render, elementos):
    """A máscara de cada clone: cada pixel opaco vai para a cor mais perto."""
    im = cv2.imread(render, cv2.IMREAD_UNCHANGED)
    a = im[..., 3] > 127
    idx = np.nonzero(a)
    bgr = im[..., :3][idx].astype(np.int32)
    cores = np.array([e['cor'][::-1] for e in elementos], np.int32)  # RGB -> BGR
    dono_px = ((bgr[:, None, :] - cores[None, :, :]) ** 2).sum(-1).argmin(-1)
    dono = np.full(a.shape, -1, np.int32)
    dono[idx] = dono_px
    return a, [dono == i for i in range(len(elementos))]


def forma_da_mao(mascara, palma, pxm):
    """Solidez, vãos e espessura da mão (a região em volta da palma)."""
    h, w = mascara.shape
    r = max(8, int(B1['raio_m'] * pxm))
    x, y = int(round(palma[0])), int(round(palma[1]))
    regiao = np.zeros_like(mascara)
    cv2.circle(regiao.view(np.uint8), (x, y), r, 1, -1)
    m = (mascara & regiao.astype(bool)).astype(np.uint8)
    if m.sum() < 30:
        return None
    contornos, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(contornos, key=cv2.contourArea)
    area = cv2.contourArea(c)
    casco = cv2.convexHull(c)
    solidez = area / max(cv2.contourArea(casco), 1)
    vaos = 0
    casco_i = cv2.convexHull(c, returnPoints=False)
    if casco_i is not None and len(casco_i) > 3:
        try:
            defeitos = cv2.convexityDefects(c, casco_i)
        except cv2.error:
            defeitos = None
        if defeitos is not None:
            comprimento = 0.19 * pxm  # a mão do clone tem uns 19 cm
            vaos = int((defeitos.reshape(-1, 4)[:, 3] / 256.0 > B1["fundo_vao"] * comprimento).sum())
    mm = cv2.moments(c)
    cov = np.array([[mm['mu20'], mm['mu11']], [mm['mu11'], mm['mu02']]]) / max(mm['m00'], 1)
    ev = np.sort(np.linalg.eigvalsh(cov))
    espessura = math.sqrt(max(ev[0], 0) / max(ev[1], 1e-9))
    return {'solidez': round(solidez, 3), 'vaos': vaos, 'espessura': round(espessura, 3), 'px': int(m.sum())}


def medir(quadro, alvo=None):
    q = json.load(open(quadro, encoding='utf-8'))
    p = q['p']
    S = np.array(q['ele'], float)
    els = q['elementos']
    tudo, mascaras = separar(q['render'], els)
    h, w = tudo.shape
    yy, xx = np.mgrid[0:h, 0:w]
    dist_ele = np.hypot(xx - S[0], yy - S[1])
    res = {'p': p, 'itens': {}}

    # B1, a mão lê como mão
    formas, b1 = [], True
    for e, m in zip(els, mascaras):
        if e['papel'] != 'mao' or e.get('de_frente') is False:
            continue
        f = forma_da_mao(m, e['palma'], e['pxm'])
        if f is None:
            continue
        # Correção de medição (12/12, depois da rodada 2; os limiares não mudam): se
        # outro clone tapa a mão (mais de 30% da região em volta da palma), o que
        # se vê é a silhueta junta, então é ela que se mede.
        r = max(8, int(B1['raio_m'] * e['pxm']))
        regiao = np.hypot(xx - e['palma'][0], yy - e['palma'][1]) <= r
        meu, junto = int((m & regiao).sum()), int((tudo & regiao).sum())
        if junto and meu / junto < 0.7:
            fu = forma_da_mao(tudo, e['palma'], e['pxm'])
            if fu is not None:
                f = dict(fu, medida='silhueta junta (mão tapada)')
        lim_sol, lim_vaos = B1[e['tipo']]
        ok = f['solidez'] <= lim_sol and f['vaos'] >= lim_vaos and f['espessura'] >= B1['espessura']
        b1 &= ok
        formas.append({'nome': e['nome'], 'tipo': e['tipo'], **f, 'passou': ok})
    res['itens']['B1'] = {'passou': b1, 'maos': formas}

    # B2, contraluz
    maos = [m for e, m in zip(els, mascaras) if e['papel'] == 'mao']
    uniao_maos = np.any(maos, axis=0) if maos else np.zeros_like(tudo)
    perto = float(dist_ele[uniao_maos].min()) if uniao_maos.any() else 1e9
    nucleo = dist_ele <= NUCLEO
    cobre_nucleo = float((tudo & nucleo).sum() / max(nucleo.sum(), 1))
    if p >= 0.78:
        b2 = cobre_nucleo >= 0.5
    else:
        b2 = perto <= mais_perto(B2, p)
    res['itens']['B2'] = {'passou': b2, 'px_ate_ele': round(perto, 1), 'nucleo_coberto': round(cobre_nucleo, 3)}

    # B3, agrupado (direção de cada braço, vista dele). Correção de medição
    # (12/12, rodada 4): só conta o clone que se vê (8000 px ou mais); um clone
    # escondido atrás dos outros não muda o desenho e não pode mudar a nota.
    angulos = []
    for e, m in zip(els, mascaras):
        if m.sum() < 8000:
            continue
        cy, cx = np.argwhere(m).mean(0)
        angulos.append(math.atan2(cy - S[1], cx - S[0]))
    if len(angulos) >= 3:
        r = abs(np.mean(np.exp(1j * np.array(angulos))))
        a = np.sort(np.mod(angulos, 2 * math.pi))
        vaos = np.diff(np.concatenate([a, [a[0] + 2 * math.pi]]))
        maior = math.degrees(vaos.max())
        b3 = r >= B3['resultante'] and maior >= B3['vao_graus']
        res['itens']['B3'] = {'passou': bool(b3), 'resultante': round(float(r), 3), 'maior_vao': round(maior, 1),
                              'n': len(angulos)}
    else:
        res['itens']['B3'] = {'passou': True, 'n': len(angulos), 'nota': 'menos de 3 braços'}

    # B4, três planos
    escalas = [e['pxm'] for e in els if e['papel'] == 'mao']
    if len(escalas) >= 3:
        razao = max(escalas) / min(escalas)
        res['itens']['B4'] = {'passou': razao >= B4, 'razao': round(razao, 2)}
    else:
        res['itens']['B4'] = {'passou': True, 'nota': 'menos de 3 mãos'}

    # B5, a luz vai sendo tomada (a ordem entre batidas é conferida na prancha)
    disco = dist_ele <= DISCO
    coberto = float((tudo & disco).sum() / disco.sum())
    lo, hi = mais_perto(B5, p)
    res['itens']['B5'] = {'passou': lo <= coberto <= hi, 'coberto': round(coberto, 3), 'faixa': [lo, hi]}

    # B6, nenhum braço cortado. Correção de medição (12/12): um clone tapado por
    # outro não está cortado se a silhueta junta em que ele está chega na borda.
    _, rotulos = cv2.connectedComponents(tudo.astype(np.uint8))
    cortados = []
    for e, m in zip(els, mascaras):
        if not m.any():
            continue
        junto = np.isin(rotulos, np.unique(rotulos[m]))
        borda = junto[0].any() or junto[-1].any() or junto[:, 0].any() or junto[:, -1].any()
        cab = e.get('cabeca')
        cabeca_dentro = cab is not None and 0 <= cab[0] < w and 0 <= cab[1] < h
        if not (borda or cabeca_dentro):
            cortados.append(e['nome'])
    res['itens']['B6'] = {'passou': not cortados, 'cortados': cortados}

    # B7, frestas em 0,85
    if p >= 0.83:
        luz = (disco & ~tudo).astype(np.uint8)
        n, _, stats, _ = cv2.connectedComponentsWithStats(luz)
        pedacos = int((stats[1:, cv2.CC_STAT_AREA] > 20).sum())
        res['itens']['B7'] = {'passou': pedacos >= B7, 'pedacos': pedacos}

    # B8, igual ao aprovado
    if alvo:
        t = cv2.imread(alvo, cv2.IMREAD_GRAYSCALE) > 127
        a = cv2.resize(tudo.astype(np.uint8), (480, 270), interpolation=cv2.INTER_AREA) > 0
        b = cv2.resize(t.astype(np.uint8), (480, 270), interpolation=cv2.INTER_AREA) > 0
        iou = float((a & b).sum() / max((a | b).sum(), 1))
        res['itens']['B8'] = {'passou': iou >= B8, 'iou': round(iou, 3)}

    res['passou'] = all(v['passou'] for v in res['itens'].values())
    return res


if __name__ == '__main__':
    r = medir(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
    print(json.dumps(r, ensure_ascii=False, indent=1))
