"""Análise da medição longa (tools/medicao/medir.js → medirLongo).

Lê material/medicao/<nome>.json e escreve material/medicao/<nome>-analise.txt
e <nome>-trilhas.json. Só descreve o que os números mostram:

- segue cada painel de um quadro para o outro (trilhas);
- separa trechos parados (nada se mexe além de um limite) de passagens;
- nos trechos parados: pose de cada painel e quanto ela oscila sozinha;
- nas passagens: duração, curva de aceleração do painel que chega ao centro,
  e posição/giro de cada painel ao longo do caminho, com a velocidade.

Uso: python tools/medicao/analisar.py roteiro-30fps
"""

import json
import math
import os
import statistics as est
import sys

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PASTA = os.path.join(RAIZ, 'material', 'medicao')

AREA_MIN = 0.003  # manchas menores são ruído
AREA_MAX = 0.6  # maior que isso é o hero ocupando a tela
PARADO = 0.0012  # deslocamento máximo do centro entre quadros para contar como parado
PARADO_MIN = 0.4  # segundos mínimos de um trecho parado


def carregar(nome):
    with open(os.path.join(PASTA, f'{nome}.json'), encoding='utf-8') as arquivo:
        return json.load(arquivo)


def angulo(painel, lado):
    borda = painel['bordas'][lado]
    return borda['angulo'] if borda.get('valida') else None


def seguir(quadros):
    """Liga as manchas de quadros vizinhos pelo centro mais próximo."""
    trilhas = []
    abertas = []  # (trilha, último centro)
    for quadro in quadros:
        paineis = [p for p in quadro['paineis'] if AREA_MIN <= p['area'] <= AREA_MAX]
        usados = set()
        novas = []
        for trilha, (cx, cy) in abertas:
            melhor = None
            for k, p in enumerate(paineis):
                if k in usados:
                    continue
                d = math.hypot(p['centro'][0] - cx, p['centro'][1] - cy)
                if d < 0.12 and (melhor is None or d < melhor[0]):
                    melhor = (d, k)
            if melhor:
                usados.add(melhor[1])
                p = paineis[melhor[1]]
                trilha['pontos'].append({'t': quadro['t'], **resumo(p)})
                novas.append((trilha, p['centro']))
        for k, p in enumerate(paineis):
            if k not in usados:
                trilha = {'id': len(trilhas), 'pontos': [{'t': quadro['t'], **resumo(p)}]}
                trilhas.append(trilha)
                novas.append((trilha, p['centro']))
        abertas = novas
    return trilhas


def resumo(p):
    return {
        'area': p['area'],
        'cx': p['centro'][0],
        'cy': p['centro'][1],
        'caixa': p['caixa'],
        'cima': angulo(p, 'cima'),
        'baixo': angulo(p, 'baixo'),
        'esquerda': angulo(p, 'esquerda'),
        'direita': angulo(p, 'direita'),
        'flecha_cima': p['bordas']['cima'].get('flecha') if p['bordas']['cima'].get('valida') else None,
        'flecha_baixo': p['bordas']['baixo'].get('flecha') if p['bordas']['baixo'].get('valida') else None,
        'flecha_esq': p['bordas']['esquerda'].get('flecha') if p['bordas']['esquerda'].get('valida') else None,
        'flecha_dir': p['bordas']['direita'].get('flecha') if p['bordas']['direita'].get('valida') else None,
        'cantos': p['cantos'],
        'encosta': p['encosta'],
    }


def principal(quadro):
    """O maior painel que não é tela cheia."""
    candidatos = [p for p in quadro['paineis'] if 0.1 <= p['area'] <= AREA_MAX]
    return max(candidatos, key=lambda p: p['area']) if candidatos else None


def movimento(quadros):
    """Deslocamento do painel principal entre quadros (None se não há)."""
    saida = [None]
    for anterior, atual in zip(quadros, quadros[1:]):
        a = principal(anterior)
        b = principal(atual)
        if a is None or b is None:
            saida.append(None)
            continue
        d = math.hypot(b['centro'][0] - a['centro'][0], b['centro'][1] - a['centro'][1])
        # Troca de painel principal = salto grande: conta como movimento.
        saida.append(d)
    return saida


def trechos(quadros, fps):
    mov = movimento(quadros)
    parado = [m is not None and m < PARADO for m in mov]
    lista = []
    inicio = None
    for k, p in enumerate(parado + [False]):
        if p and inicio is None:
            inicio = k
        if not p and inicio is not None:
            if (k - inicio) / fps >= PARADO_MIN:
                lista.append((inicio, k - 1))
            inicio = None
    return lista


def fmt(v, casas=3):
    return '—' if v is None else f'{v:.{casas}f}'


def media(valores):
    valores = [v for v in valores if v is not None]
    return est.mean(valores) if valores else None


def desvio(valores):
    valores = [v for v in valores if v is not None]
    return est.pstdev(valores) if len(valores) > 1 else None


def amplitude(valores):
    valores = [v for v in valores if v is not None]
    return (max(valores) - min(valores)) if valores else None


def periodo(tempos, valores):
    """Período dominante pelas passagens pela média (cruzamentos de subida)."""
    pares = [(t, v) for t, v in zip(tempos, valores) if v is not None]
    if len(pares) < 10:
        return None
    m = est.mean(v for _, v in pares)
    cruzamentos = [pares[i][0] for i in range(1, len(pares)) if pares[i - 1][1] < m <= pares[i][1]]
    if len(cruzamentos) < 2:
        return None
    return (cruzamentos[-1] - cruzamentos[0]) / (len(cruzamentos) - 1)


def main(nome):
    dados = carregar(nome)
    quadros = dados['quadros']
    fps = dados['fps']
    linhas = []
    escrever = linhas.append

    escrever(f'Análise de {nome}: {len(quadros)} quadros a {fps} por segundo, {dados["largura"]}×{dados["altura"]} de trabalho.')
    escrever('Posições em fração da tela (x da esquerda, y de cima). Ângulos em graus, anti-horário positivo.')
    escrever('')

    # ---------- trechos parados ----------
    paradas = trechos(quadros, fps)
    escrever(f'TRECHOS PARADOS ({len(paradas)}): painel principal e vizinhos, média e oscilação')
    resumo_paradas = []
    for ini, fim in paradas:
        bloco = quadros[ini:fim + 1]
        tempos = [q['t'] for q in bloco]
        prin = [principal(q) for q in bloco]
        cx = [p['centro'][0] for p in prin]
        cy = [p['centro'][1] for p in prin]
        area = [p['area'] for p in prin]
        cima = [angulo(p, 'cima') for p in prin]
        baixo = [angulo(p, 'baixo') for p in prin]
        esq = [angulo(p, 'esquerda') for p in prin]
        dirt = [angulo(p, 'direita') for p in prin]
        caixa = [p['caixa'] for p in prin]
        escrever(
            f'  {tempos[0]:6.2f}–{tempos[-1]:6.2f}s  centro ({fmt(media(cx))}, {fmt(media(cy))})'
            f'  caixa x {fmt(media([c[0] for c in caixa]))}–{fmt(media([c[2] for c in caixa]))}'
            f' y {fmt(media([c[1] for c in caixa]))}–{fmt(media([c[3] for c in caixa]))}'
            f'  área {fmt(media(area))}'
        )
        escrever(
            f'      bordas: cima {fmt(media(cima), 2)}  baixo {fmt(media(baixo), 2)}'
            f'  esquerda {fmt(media(esq), 2)}  direita {fmt(media(dirt), 2)}'
        )
        escrever(
            f'      oscilação (pico a pico): centro x {fmt(amplitude(cx), 4)} y {fmt(amplitude(cy), 4)}'
            f'  área {fmt(amplitude(area), 4)}  giro cima {fmt(amplitude(cima), 2)}°'
            f'  período x {fmt(periodo(tempos, cx), 2)}s y {fmt(periodo(tempos, cy), 2)}s'
        )
        # Vizinhos: as outras manchas, pela média de posição e ângulo.
        vizinhos = {}
        for q in bloco:
            p0 = principal(q)
            for p in q['paineis']:
                if p is p0 or not (AREA_MIN <= p['area'] <= AREA_MAX):
                    continue
                lado = 'cima' if p['centro'][1] < 0.5 else 'baixo'
                vizinhos.setdefault(lado, []).append(p)
        for lado, lista in sorted(vizinhos.items()):
            borda = 'baixo' if lado == 'cima' else 'cima'
            escrever(
                f'      vizinho de {lado}: centro ({fmt(media([p["centro"][0] for p in lista]))}, {fmt(media([p["centro"][1] for p in lista]))})'
                f'  caixa x {fmt(media([p["caixa"][0] for p in lista]))}–{fmt(media([p["caixa"][2] for p in lista]))}'
                f' y {fmt(media([p["caixa"][1] for p in lista]))}–{fmt(media([p["caixa"][3] for p in lista]))}'
                f'  borda de {borda} {fmt(media([angulo(p, borda) for p in lista]), 2)}°  área {fmt(media([p["area"] for p in lista]))}'
            )
        resumo_paradas.append({'inicio': tempos[0], 'fim': tempos[-1], 'centro': [media(cx), media(cy)]})
    escrever('')

    # ---------- passagens ----------
    escrever('PASSAGENS (entre dois trechos parados): duração e curva do painel que chega ao centro')
    trilhas = seguir(quadros)
    for (_, fim_a), (ini_b, _) in zip(paradas, paradas[1:]):
        t0 = quadros[fim_a]['t']
        t1 = quadros[ini_b]['t']
        duracao = t1 - t0
        # Painel que chega: o principal do trecho parado seguinte; acha a trilha dele.
        chegada = principal(quadros[ini_b])
        trilha = None
        for tr in trilhas:
            for ponto in tr['pontos']:
                if abs(ponto['t'] - quadros[ini_b]['t']) < 1e-6 and abs(ponto['cx'] - chegada['centro'][0]) < 1e-6:
                    trilha = tr
        if not trilha:
            escrever(f'  {t0:6.2f}→{t1:6.2f}s  duração {duracao:.2f}s  (painel que chega não foi seguido)')
            continue
        pontos = [p for p in trilha['pontos'] if t0 - 1e-6 <= p['t'] <= t1 + 1e-6]
        if len(pontos) < 3:
            escrever(f'  {t0:6.2f}→{t1:6.2f}s  duração {duracao:.2f}s  (painel apareceu tarde: {len(pontos)} pontos)')
            continue
        y0 = pontos[0]['cy']
        y1 = pontos[-1]['cy']
        sentido = 'desce (o painel sobe)' if y1 < y0 else 'sobe (o painel desce)'
        fracoes = [(p['t'] - pontos[0]['t'], (p['cy'] - y0) / (y1 - y0) if y1 != y0 else 0) for p in pontos]
        marcos = []
        for alvo in (0.25, 0.5, 0.75, 0.9):
            ponto = next((t for t, f in fracoes if f >= alvo), None)
            marcos.append(f'{int(alvo * 100)}% em {fmt(ponto, 2)}s')
        escrever(
            f'  {t0:6.2f}→{t1:6.2f}s  duração {duracao:.2f}s  scroll {sentido}  centro y {y0:.3f}→{y1:.3f}  '
            + ', '.join(marcos)
        )
    escrever('')

    # ---------- caminho: pose contra posição, com velocidade ----------
    escrever('CAMINHO: pose dos painéis por faixa de altura do centro (y), separando parados, lentos e rápidos')
    escrever('  velocidade = |Δy| por segundo do próprio painel; lento < 0,4 tela/s, rápido ≥ 1,0 tela/s')
    faixas = {}
    for tr in trilhas:
        pts = tr['pontos']
        for a, b in zip(pts, pts[1:]):
            dt = b['t'] - a['t']
            if dt <= 0 or dt > 0.05:
                continue
            vel = abs(b['cy'] - a['cy']) / dt
            tipo = 'parado' if vel < 0.02 else 'lento' if vel < 0.4 else 'rapido' if vel >= 1.0 else 'medio'
            faixa = round(b['cy'] * 20) / 20
            faixas.setdefault(faixa, {}).setdefault(tipo, []).append(b)
    for faixa in sorted(faixas):
        partes = []
        for tipo in ('parado', 'lento', 'medio', 'rapido'):
            lista = faixas[faixa].get(tipo)
            if not lista:
                continue
            partes.append(
                f'{tipo} n{len(lista)}: x {fmt(media([p["cx"] for p in lista]))}'
                f' cima {fmt(media([p["cima"] for p in lista]), 1)} baixo {fmt(media([p["baixo"] for p in lista]), 1)}'
                f' esq {fmt(media([p["esquerda"] for p in lista]), 1)} dir {fmt(media([p["direita"] for p in lista]), 1)}'
                f' área {fmt(media([p["area"] for p in lista]))}'
            )
        escrever(f'  y≈{faixa:.2f}: ' + ' | '.join(partes))

    with open(os.path.join(PASTA, f'{nome}-analise.txt'), 'w', encoding='utf-8') as arquivo:
        arquivo.write('\n'.join(linhas) + '\n')
    with open(os.path.join(PASTA, f'{nome}-trilhas.json'), 'w', encoding='utf-8') as arquivo:
        json.dump({'paradas': resumo_paradas, 'trilhas': trilhas}, arquivo)
    print('\n'.join(linhas[:12]))
    print(f'... ({len(linhas)} linhas em material/medicao/{nome}-analise.txt)')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'roteiro-30fps')
