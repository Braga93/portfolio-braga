# Queda (B7), F2b: a mesa de fluidez, o portão que todo movimento novo passa
# antes de chegar ao Braga (docs/animation/receita-da-fluidez.md, "A mesa de
# fluidez"; docs/portfolio/queda/Plano da queda.md, "F2b · Protótipo da massa"). Mede a
# velocidade de cada parte ao longo do tempo e reprova:
#   1. duas partes do mesmo grupo que começam ou param na mesma chave;
#   2. um trecho com o pico de velocidade fora da faixa de 35% a 65%, ou que
#      começa ou termina perto do pico (velocidade constante);
#   3. duas ações seguidas sem pausa entre elas;
#   4. um laço com salto na emenda.
# Sai o relatório (fluidez.md) e um gráfico por clipe (fluidez-<clipe>.png).
#
# Um arquivo com três modos, porque o Python do Blender não tem PIL e o do
# projeto não tem bpy:
#
#   D:/blender/blender.exe -b <arquivo.blend> -P tools/queda_fluidez.py -- --amostrar <curvas.json>
#   .venv-retrato/Scripts/python.exe -I tools/queda_fluidez.py <curvas.json> [--saida <pasta>] [--trechos]
#   .venv-retrato/Scripts/python.exe -I tools/queda_fluidez.py --regua [--saida <pasta>]
#
# A primeira linha (modo A) roda dentro do Blender e só amostra: lê
# cena['massa'] (texto JSON: a taxa, os clipes e a que clipe cada grupo
# pertence), põe a cena em cada quadro do clipe e grava a pose avaliada de cada
# grupo, sem salvar o .blend. A segunda (modo B) analisa e desenha; a pasta de
# saída é a do JSON, se --saida não vier; --trechos acrescenta ao relatório a
# tabela de todos os trechos grandes. Sai com código 1 se algo reprovou. A
# terceira (modo C) é a régua: passa o braço do corredor
# (src/render/corredor/ciclo.js) pela mesma análise e tem de dar zero
# reprovação; é o teste de que a mesa mede como a receita. Sem --saida, a régua
# só imprime.
#
# De onde vêm as definições. A receita dá os quatro itens em palavras; os
# números saíram de uma calibração no braço do corredor, o único movimento do
# site que o Braga considera fluido: com elas o braço passa nos quatro itens e
# quatro controles robóticos reprovam (interpolação linear entre as mesmas
# poses, o mesmo ease nas três juntas nas mesmas chaves, o laço cortado fora da
# pausa e uma senoide). Não são para ajustar aqui: se o braço deixar de passar,
# o erro é desta mesa. Dois critérios mudaram em 2026-12-04, ao rodar a massa
# de verdade, e estão marcados abaixo; o braço continua passando e o laço
# cortado continua reprovando.
#   D0  velocidade: a velocidade angular local de cada parte (o osso em relação
#       ao pai), em rad/s, entre amostras vizinhas na taxa do clipe, sem
#       suavizar: 2·acos(|q_i · q_{i+1}|)·fps, com q normalizado.
#   D1  parado: até 0,02 rad/s.
#   D2  trecho: uma corrida de intervalos acima do limiar, cortada onde o
#       sentido vira e em vale interno (mínimo local abaixo de 50% do menor dos
#       dois picos vizinhos). Trecho grande: caminho de 0,2 rad ou mais.
#   D3  item 1: no trecho grande, "começa" é a chave à esquerda do primeiro
#       intervalo com 10% do pico do trecho e "para" é a chave à direita do
#       último. Duas partes do grupo não repetem a chave de começo nem a de
#       parada. Mudou: o giro e a translação do mesmo objeto ("corpo" e
#       "lugar") são um movimento só, o corpo que anda no anel gira e translada
#       junto; os dois não se comparam entre si, só com as outras partes.
#   D4  item 2: o pico (o centro do platô de 98%) fica entre 35% e 65% do tempo
#       do trecho grande; o primeiro e o último intervalo têm no máximo 50% do
#       pico (é isto que pega a velocidade constante, que tem o platô no meio).
#   D5  item 3: (a) dois trechos grandes da mesma parte têm ao menos um
#       intervalo parado entre eles; (b) ação é a corrida em que alguma parte do
#       grupo se mexe e que contém um trecho grande; entre duas ações o grupo
#       inteiro fica parado por 0,1 s ou mais.
#   D6  item 4, só em laço: o salto de velocidade na emenda é no máximo o maior
#       entre o limiar e o maior salto entre intervalos vizinhos dentro do
#       clipe. Mudou: a calibração usava o percentil 95 desses saltos, que é
#       quase zero numa parte parada a maior parte do clipe; a emenda que caía
#       no meio de um movimento normal reprovava com um salto igual ao de
#       qualquer outro intervalo do mesmo trecho.
# O que esta mesa acrescenta para a massa:
#   - Quaternion não tem sinal: o sentido vira quando o produto escalar dos
#     vetores de rotação de dois intervalos vizinhos é negativo, e o salto da
#     emenda é a norma da diferença dos dois vetores.
#   - Translação (o lugar do corpo, em metros): rapidez em m/s, parado até
#     0,01 m/s, trecho grande de 0,10 m.
#   - Os dedos de uma mão são UMA parte ("dedos-L", "dedos-R"): fecham juntos em
#     cerca de 0,1 s, e osso a osso o item 1 reprovaria qualquer mão. A
#     velocidade da parte é a do osso mais rápido em cada intervalo; o sentido é
#     o do osso de maior caminho; o salto é o do osso que mais salta.
#   - Laço com revezamento: no laço de dentro da massa, cada corpo de um anel
#     termina o clipe onde o seguinte começa ("emenda" diz quem é o seguinte).
#     A cadeia fechada vira uma série circular só, e os quatro itens valem para
#     ela: um trecho pode atravessar a emenda, e o item 4 confere cada junção,
#     a velocidade e a pose (o último quadro de um contra o primeiro do
#     seguinte, contado como velocidade num intervalo).
#   - Grupo, nos itens 1 e 3b: uma armadura ou um vazio com todas as suas
#     partes, ou a cadeia do laço.

import json
import math
import os
import re
import sys

import numpy as np

sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # o console do Windows não é UTF-8
AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
# Dentro do Blender, os argumentos do script vêm depois de "--".
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]

# ------------------------------------------------------------------ definições
LIMIAR = {'giro': 0.02, 'lugar': 0.01}  # D1: parado é até aqui (rad/s, m/s)
GRANDE = {'giro': 0.2, 'lugar': 0.10}  # D2: caminho mínimo do trecho que conta (rad, m)
UNIDADE = {'giro': 'rad', 'lugar': 'm'}
VALE = 0.5  # D2: corta no mínimo local abaixo desta fração do menor pico vizinho
COMECO = 0.10  # D3: começa e para onde passa desta fração do pico do trecho
PLATO = 0.98  # D4: o pico é o centro dos intervalos acima desta fração do máximo
PICO_DE, PICO_ATE = 0.35, 0.65  # D4: onde o pico pode ficar, em fração do tempo do trecho
BORDA = 0.5  # D4: o primeiro e o último intervalo, em fração do pico
PAUSA = 0.1  # D5: segundos com o grupo inteiro parado entre duas ações
FOLGA = 1e-9  # só para a conta de ponto flutuante não decidir um empate

ITENS = {1: 'duas partes começam ou param na mesma chave',
         2: 'pico de velocidade fora de 35% a 65%, ou trecho que começa ou termina perto do pico',
         3: 'duas ações seguidas sem pausa',
         4: 'laço com salto na emenda'}


def num(x, casas=3):
    return f'{x:.{casas}f}'.replace('.', ',')


def pct(x):
    return f'{x * 100:.0f}%'


def tantos(n, um, varios):
    return f'{n} {um if n == 1 else varios}'


def erro(texto):
    raise SystemExit('ERRO ' + texto)


# ------------------------------------------------------------------ velocidades
def vetores_de_giro(q, fps):
    """D0 com direção: o vetor de rotação (eixo × ângulo, pelo caminho curto) de
    q_i⁻¹·q_{i+1}, por segundo. A norma é a velocidade angular da definição; o
    arco-tangente dá o mesmo ângulo que 2·acos(|q_i · q_{i+1}|) sem perder
    precisão perto de zero."""
    a, b = q[:-1], q[1:]
    w = np.einsum('ij,ij->i', a, b)
    v = a[:, :1] * b[:, 1:] - b[:, :1] * a[:, 1:] - np.cross(a[:, 1:], b[:, 1:])
    sinal = np.where(w < 0, -1.0, 1.0)  # q e −q são a mesma rotação
    w, v = w * sinal, v * sinal[:, None]
    seno = np.linalg.norm(v, axis=1)
    angulo = 2 * np.arctan2(seno, w)
    escala = np.where(seno > 1e-12, angulo / np.maximum(seno, 1e-12), 2.0)
    return v * escala[:, None] * fps


def parte_do_osso(nome):
    """Os dedos de uma mão contam como uma parte só (ver o cabeçalho)."""
    if re.match(r'f\d', nome):
        baixo = nome.lower()
        return 'dedos-L' if '.l' in baixo else 'dedos-R' if '.r' in baixo else 'dedos'
    return nome


class Parte:
    """Uma parte de uma série: um osso, o corpo, o lugar, ou os dedos de uma
    mão. Os membros são os ossos que a formam, cada um com o vetor de
    velocidade de cada intervalo."""

    def __init__(self, nome, tipo, membros):
        self.nome, self.tipo, self.membros = nome, tipo, membros
        normas = np.stack([np.linalg.norm(v, axis=1) for _, v in membros])
        self.w = normas.max(axis=0)  # a rapidez da parte: a do membro mais rápido
        self.v = membros[int(normas.sum(axis=1).argmax())][1]  # o sentido: o do membro de maior caminho
        self.lim, self.grande, self.un = LIMIAR[tipo], GRANDE[tipo], UNIDADE[tipo]
        self.trechos = []

    def salto(self, i, j):
        return max(float(np.linalg.norm(v[j] - v[i])) for _, v in self.membros)

    def saltos_vizinhos(self):
        """O salto de cada intervalo para o seguinte, na ordem da série."""
        return np.stack([np.linalg.norm(np.diff(v, axis=0), axis=1) for _, v in self.membros]).max(axis=0)


class Serie:
    """O que a mesa analisa de uma vez: um grupo (uma armadura ou um vazio, com
    todas as suas partes) ou, no laço com revezamento, a cadeia fechada de
    grupos emendada numa série circular."""

    def __init__(self, clipe, grupos, de, intervalos, fps, circular, partes, pontas, faltas):
        self.clipe, self.grupos, self.de, self.N, self.fps = clipe, grupos, de, intervalos, fps
        self.circular, self.partes, self.pontas, self.faltas = circular, partes, pontas, faltas
        self.n = intervalos * len(grupos)
        m = len(grupos)
        self.rotulo = grupos[0] if m == 1 else ' → '.join(grupos) if m <= 3 else f'{grupos[0]} → … → {grupos[-1]} ({m} grupos)'
        self.trechos, self.grandes, self.acoes, self.corridas, self.reprovacoes = [], [], [], [], []

    def onde(self, c, fim=False):
        """A chave c da série: (grupo, quadro da linha do tempo, segundos do
        clipe). Numa emenda, a chave é o último quadro de um grupo e o primeiro
        do seguinte; fim=True escolhe o último."""
        c = int(c)
        if self.circular:
            c %= self.n
        k, j = divmod(c, self.N)
        if k == len(self.grupos) or (fim and j == 0 and (k > 0 or self.circular)):
            k, j = (k - 1) % len(self.grupos), self.N
        return self.grupos[k], self.de + j, j / self.fps

    def txt_chave(self, c, fim=False):
        g, q, t = self.onde(c, fim)
        return (f'{g} q {q}' if len(self.grupos) > 1 else f'q {q}'), f'{num(t)} s'

    def txt_faixa(self, a, b):
        if self.circular and b - a >= self.n:  # o trecho de quem nunca para não tem fim
            quadro, tempo = self.txt_chave(a)
            return f'a volta inteira, desde {quadro}', f'desde {tempo}'
        (ga, qa, ta), (gb, qb, tb) = self.onde(a), self.onde(b, fim=True)
        if ga == gb and qb >= qa:
            return (f'{ga} q {qa}–{qb}' if len(self.grupos) > 1 else f'q {qa}–{qb}'), f'{num(ta)}–{num(tb)} s'
        if len(self.grupos) > 1:
            return f'{ga} q {qa} → {gb} q {qb}', f'{num(ta)} s → {num(tb)} s'
        return f'q {qa} → q {qb} (pela emenda)', f'{num(ta)} s → {num(tb)} s'


def ler_grupo(nome_clipe, nome, dados, intervalos, fps):
    """As partes de um grupo: {parte: (tipo, {osso: (amostras, velocidades)})}."""
    partes = {}
    for tipo, chave, largura in (('giro', 'giros', 4), ('lugar', 'lugares', 3)):
        for osso, amostras in (dados.get(chave) or {}).items():
            p = np.asarray(amostras, dtype=float)
            if p.shape != (intervalos + 1, largura):
                erro(f'{nome_clipe}/{nome}/{osso}: esperava {intervalos + 1} amostras de {largura} números, vieram {p.shape}')
            if tipo == 'giro':
                norma = np.linalg.norm(p, axis=1, keepdims=True)
                if norma.min() < 1e-6:
                    erro(f'{nome_clipe}/{nome}/{osso}: quaternion nulo')
                p = p / norma
                v = vetores_de_giro(p, fps)
            else:
                v = np.diff(p, axis=0) * fps
            parte = parte_do_osso(osso) if tipo == 'giro' else osso
            if parte in partes and partes[parte][0] != tipo:
                parte += ' (lugar)'
            partes.setdefault(parte, (tipo, {}))[1][osso] = (p, v)
    return partes


def salto_de_pose(tipo, fim, ini, fps):
    """A diferença entre duas poses que deviam ser a mesma, contada como a
    velocidade de um intervalo."""
    if tipo == 'giro':
        return float(np.linalg.norm(vetores_de_giro(np.stack([fim, ini]), fps)[0]))
    return float(np.linalg.norm(ini - fim)) * fps


def montar_series(nome_clipe, clipe, fps):
    de, ate = int(clipe['de']), int(clipe['ate'])
    intervalos = ate - de
    if intervalos < 1:
        erro(f'{nome_clipe}: o clipe precisa de pelo menos dois quadros (de {de} a {ate})')
    grupos = clipe.get('grupos') or {}
    lidos = {g: ler_grupo(nome_clipe, g, dados, intervalos, fps) for g, dados in grupos.items()}
    circular = bool(clipe.get('laco'))
    if circular:
        seguinte = {g: dados.get('emenda') or g for g, dados in grupos.items()}
        for g, h in seguinte.items():
            if h not in grupos:
                erro(f'{nome_clipe}/{g}: a emenda aponta para "{h}", que não é um grupo deste clipe')
        if sorted(seguinte.values()) != sorted(grupos):
            erro(f'{nome_clipe}: as emendas não fecham cadeias (algum grupo sucede dois, ou nenhum)')
        cadeias, vistos = [], set()
        for g in grupos:
            if g in vistos:
                continue
            cadeia, h = [g], seguinte[g]
            while h != g:
                cadeia.append(h)
                h = seguinte[h]
            vistos.update(cadeia)
            cadeias.append(cadeia)
    else:
        cadeias = [[g] for g in grupos]

    series = []
    for cadeia in cadeias:
        primeiro = lidos[cadeia[0]]
        partes, faltas = [], []
        pontas = [{} for _ in cadeia]
        for nome in dict.fromkeys(p for g in cadeia for p in lidos[g]):
            if any(nome not in lidos[g] or set(lidos[g][nome][1]) != set(primeiro.get(nome, (None, {}))[1]) for g in cadeia):
                faltas.append(nome)  # sem a mesma parte nos dois lados, não há emenda para medir
                continue
            tipo, ossos = primeiro[nome]
            membros = [(osso, np.concatenate([lidos[g][nome][1][osso][1] for g in cadeia])) for osso in ossos]
            partes.append(Parte(nome, tipo, membros))
            if circular:
                for j, g in enumerate(cadeia):
                    h = cadeia[(j + 1) % len(cadeia)]
                    pontas[j][nome] = max(salto_de_pose(tipo, lidos[g][nome][1][osso][0][-1], lidos[h][nome][1][osso][0][0], fps)
                                          for osso in ossos)
        series.append(Serie(nome_clipe, cadeia, de, intervalos, fps, circular, partes, pontas, faltas))
    return series


# ------------------------------------------------------------------ análise
def cortar(w, v, lim, circular):
    """D2: os trechos de uma parte, como [a, b, colado]: os intervalos a..b−1
    (em círculo, b pode passar do fim), e se o trecho seguinte começa sem
    nenhum intervalo parado no meio. É a função da calibração; em círculo, a
    série é rodada para começar num corte, para nenhum trecho ficar partido na
    ponta."""
    n = len(w)
    giro = 0
    if circular:
        acima = w > lim
        if not acima.all():
            if acima.any():
                giro = int(np.flatnonzero(~acima)[0])
        else:
            # Nunca para: começa onde o sentido vira ou, se nunca vira, logo
            # depois do intervalo mais lento, que é onde um corte caberia.
            vira = np.flatnonzero(np.einsum('ij,ij->i', np.roll(v, 1, axis=0), v) < 0)
            giro = int(vira[0]) if len(vira) else (int(w.argmin()) + 1) % n
        w, v = np.roll(w, -giro), np.roll(v, -giro, axis=0)
    corridas, i = [], 0
    while i < n:
        if w[i] > lim:
            a = i
            i += 1
            while i < n and w[i] > lim and float(v[i - 1] @ v[i]) >= 0:
                i += 1
            corridas.append((a, i))
        else:
            i += 1
    trechos = []
    for a, b in corridas:
        ini = a
        for k in range(a + 1, b - 1):
            # O vale fica com o trecho da esquerda. Os picos vizinhos são o
            # maior desde o último corte e o maior até o fim da corrida.
            if k > ini and w[k] < w[k - 1] and w[k] <= w[k + 1] and w[k] < VALE * min(w[ini:k].max(), w[k + 1:b].max()):
                trechos.append([ini, k + 1, False])
                ini = k + 1
        trechos.append([ini, b, False])
    for x, y in zip(trechos, trechos[1:]):
        x[2] = x[1] == y[0]
    if not circular:
        return trechos
    if trechos and trechos[-1][1] == n and trechos[0][0] == 0:
        trechos[-1][2] = True  # o último encosta no primeiro pela ponta
    return sorted([(a + giro) % n, (a + giro) % n + b - a, colado] for a, b, colado in trechos)


def medir(p, a, b, colado, n, fps):
    w = p.w[np.arange(a, b) % n]
    pico = float(w.max())
    plato = np.flatnonzero(w >= PLATO * pico)
    acima = np.flatnonzero(w >= COMECO * pico)
    caminho = float(w.sum()) / fps
    return dict(parte=p, a=a, b=b, colado=colado, caminho=caminho, grande=caminho >= p.grande, pico=pico,
                centro=a + float(plato.mean()) + 0.5, pos=(float(plato.mean()) + 0.5) / len(w),
                entra=float(w[0]) / pico, sai=float(w[-1]) / pico,
                comeca=a + int(acima[0]), para=a + int(acima[-1]) + 1)


def corridas_de(liga, circular):
    """As corridas de intervalos ligados, como (a, b); em círculo, b pode
    passar do fim."""
    n = len(liga)
    giro = 0
    if circular and liga.any() and not liga.all():
        giro = int(np.flatnonzero(~liga)[0])
        liga = np.roll(liga, -giro)
    saida, i = [], 0
    while i < n:
        if liga[i]:
            a = i
            while i < n and liga[i]:
                i += 1
            saida.append(((a + giro) % n, (a + giro) % n + i - a) if circular else (a, i))
        else:
            i += 1
    return sorted(saida)


def analisar(s):
    n, fps = s.n, s.fps
    for p in s.partes:
        p.trechos = [medir(p, a, b, colado, n, fps) for a, b, colado in cortar(p.w, p.v, p.lim, s.circular)]
        s.trechos += p.trechos
    grandes = s.grandes = [t for t in s.trechos if t['grande']]

    def reprova(item, partes, quadros, medido, limite, **desenho):
        s.reprovacoes.append(dict(item=item, serie=s, partes=partes, quadros=quadros[0], segundos=quadros[1],
                                  medido=medido, limite=limite, **desenho))

    # Item 1 (D3): uma linha por chave repetida, com todas as partes que caem
    # nela. O giro e a translação do objeto contam como um movimento só.
    def movimento(p):
        return 'corpo e lugar' if p.nome == 'corpo' or p.tipo == 'lugar' else p.nome

    for campo, verbo in (('comeca', 'começam'), ('para', 'param')):
        juntas = {}
        for t in grandes:
            juntas.setdefault(t[campo] % n if s.circular else t[campo], []).append(t)
        for c in sorted(juntas):
            nomes = list(dict.fromkeys(t['parte'].nome for t in juntas[c]))
            if len({movimento(t['parte']) for t in juntas[c]}) > 1:
                reprova(1, nomes, s.txt_chave(c, fim=campo == 'para'), f'{len(nomes)} partes {verbo} na mesma chave',
                        '1 por chave (corpo e lugar contam como uma)', faixas=[(t['parte'].nome, t['a'], t['b']) for t in juntas[c]],
                        chaves=[c or n if campo == 'para' else c])  # a parada na ponta do laço desenha-se à direita

    # Item 2 (D4).
    for t in grandes:
        nome = t['parte'].nome
        if not PICO_DE - FOLGA <= t['pos'] <= PICO_ATE + FOLGA:
            reprova(2, [nome], s.txt_faixa(t['a'], t['b']), f"pico a {pct(t['pos'])} do trecho",
                    f'{pct(PICO_DE)} a {pct(PICO_ATE)}', faixas=[(nome, t['a'], t['b'])], picos=[t])
        if max(t['entra'], t['sai']) > BORDA + FOLGA:
            reprova(2, [nome], s.txt_faixa(t['a'], t['b']),
                    f"começa a {pct(t['entra'])} e termina a {pct(t['sai'])} do pico ({num(t['pico'])} {t['parte'].un}/s)",
                    f'no máximo {pct(BORDA)} do pico', faixas=[(nome, t['a'], t['b'])])

    # Item 3a (D5): dois trechos grandes da mesma parte, colados.
    for p in s.partes:
        ts = p.trechos
        pares = list(zip(ts, ts[1:])) + ([(ts[-1], ts[0])] if s.circular and ts else [])
        for x, y in pares:
            if x['colado'] and x['grande'] and y['grande']:
                faixas = [(p.nome, x['a'], x['b'])] + ([(p.nome, y['a'], y['b'])] if y is not x else [])
                reprova(3, [p.nome], s.txt_chave(x['b']),
                        'a parte nunca para: o trecho emenda nele mesmo' if y is x else 'dois trechos grandes colados, 0 intervalo parado entre eles',
                        'pelo menos 1 intervalo parado', faixas=faixas, chaves=[x['b']])

    # Item 3b (D5): a pausa do grupo inteiro entre duas ações.
    quieto = np.all([p.w <= p.lim for p in s.partes], axis=0) if s.partes else np.ones(n, dtype=bool)
    s.corridas = corridas_de(~quieto, s.circular)

    def contem(a, b, t):
        if not s.circular:
            return t['a'] >= a and t['b'] <= b
        return b - a >= n or (t['a'] - a) % n + t['b'] - t['a'] <= b - a

    acoes = s.acoes = [(a, b) for a, b in s.corridas if any(contem(a, b, t) for t in grandes)]
    pares = list(zip(acoes, acoes[1:]))
    if s.circular and acoes:
        pares.append((acoes[-1], (acoes[0][0] + n, acoes[0][1] + n)))
    for (_, b0), (a1, _) in pares:
        melhor = atual = 0
        for i in range(b0, a1):
            atual = atual + 1 if quieto[i % n] else 0
            melhor = max(melhor, atual)
        if melhor < PAUSA * fps - FOLGA:
            reprova(3, ['(o grupo todo)'], s.txt_faixa(b0, a1) if a1 > b0 else s.txt_chave(b0),
                    f'pausa de {num(melhor / fps)} s entre duas ações ({tantos(melhor, "intervalo parado", "intervalos parados")})',
                    f'pelo menos {num(PAUSA, 1)} s', pausas=[(b0, a1)])

    # Item 4 (D6), só em laço: cada junção da cadeia, a velocidade e a pose.
    if s.circular:
        dentro = np.arange(1, n) % s.N != 0  # os saltos de dentro de cada clipe, sem os das emendas
        for p in s.partes:
            internos = p.saltos_vizinhos()[dentro]
            ref = max(p.lim, float(internos.max())) if len(internos) else p.lim
            for j, g in enumerate(s.grupos):
                ultimo, primeiro = (j + 1) * s.N - 1, (j + 1) * s.N % n
                h = s.grupos[(j + 1) % len(s.grupos)]
                emenda = f'emenda {g} → {h}' if len(s.grupos) > 1 else 'emenda do laço'
                quadros = (f'{g} q {s.de + s.N} → {h} q {s.de}' if len(s.grupos) > 1 else f'q {s.de + s.N} → q {s.de}',
                           f'{num(s.N / fps)} s → {num(0)} s')
                marcas = dict(faixas=[(p.nome, max(ultimo - 2, 0), ultimo + 1), (p.nome, primeiro, primeiro + 3)],
                              chaves=[(j + 1) * s.N])
                salto = p.salto(ultimo, primeiro)
                if salto > ref + FOLGA:
                    reprova(4, [p.nome], quadros, f'salto de velocidade de {num(salto)} {p.un}/s na {emenda}',
                            f'no máximo {num(ref)} {p.un}/s', **marcas)
                pose = s.pontas[j].get(p.nome, 0.0)
                if pose > ref + FOLGA:
                    reprova(4, [p.nome], quadros,
                            f'salto de pose de {num(pose / fps, 4)} {p.un} na {emenda} (num intervalo, {num(pose)} {p.un}/s)',
                            f'no máximo {num(ref)} {p.un}/s', **marcas)
        for nome in s.faltas:
            reprova(4, [nome], ('—', '—'), 'a parte não existe em todos os grupos da cadeia: não há emenda para medir',
                    'a mesma parte em todos')
    s.reprovacoes.sort(key=lambda r: r['item'])


def linha_do_trecho(s, t):
    quadros, _ = s.txt_faixa(t['a'], t['b'])
    p = t['parte']
    return (f"{p.nome:14s} {quadros:14s} caminho {num(t['caminho'])} {p.un}  pico {num(t['pico'])} {p.un}/s a {pct(t['pos'])}"
            f"  bordas {pct(t['entra'])} e {pct(t['sai'])}  começa {s.txt_chave(t['comeca'])[0]}  para {s.txt_chave(t['para'], fim=True)[0]}"
            + ('  COLADO' if t['colado'] else ''))


# ------------------------------------------------------------------ relatório
def contar(series, item):
    return sum(1 for s in series for r in s.reprovacoes if r['item'] == item)


def relatorio(caminho, origem, fps, clipes, graficos, com_trechos):
    total = sum(len(s.reprovacoes) for c in clipes for s in c['series'])
    L = ['# Mesa de fluidez', '',
         f'- Curvas: `{origem}`, a {fps:g} quadros por segundo.',
         f'- Resultado: **{"REPROVADO" if total else "PASSOU"}**, ' + (tantos(total, 'reprovação', 'reprovações') if total else 'nenhuma reprovação') + '.',
         '- Gráficos: ' + (', '.join(f'`{g}`' for g in graficos) or 'nenhum') + '.',
         '- Os quadros são os da linha do tempo; os segundos contam do começo do clipe. Os dedos de cada mão são uma parte só (`dedos-L`, `dedos-R`).',
         '', '## Resumo por clipe', '',
         '| Clipe | Quadros | Tipo | Grupos | Partes | Trechos grandes | Item 1 | Item 2 | Item 3 | Item 4 |',
         '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |']
    for c in clipes:
        ss = c['series']
        cadeias = sum(1 for s in ss if len(s.grupos) > 1)
        grupos = str(sum(len(s.grupos) for s in ss)) + (f' ({tantos(cadeias, "cadeia", "cadeias")})' if cadeias else '')
        L.append(f"| {c['nome']} | {c['de']} a {c['ate']} ({num(c['intervalos'] / fps, 2)} s) | {'laço' if c['laco'] else 'tocado uma vez'} | {grupos} "
                 f"| {sum(len(s.partes) for s in ss)} | {sum(len(s.grandes) for s in ss)} | {contar(ss, 1)} | {contar(ss, 2)} | {contar(ss, 3)} "
                 f"| {contar(ss, 4) if c['laco'] else '—'} |")
    for c in clipes:
        L += ['', f"### {c['nome']}", '', '| Grupo ou cadeia | Partes | Trechos grandes | Ações | Item 1 | Item 2 | Item 3 | Item 4 |',
              '| --- | --- | --- | --- | --- | --- | --- | --- |']
        for s in c['series']:
            L.append(f"| {' → '.join(s.grupos)} | {len(s.partes)} | {len(s.grandes)} | {len(s.acoes)} | {contar([s], 1)} | {contar([s], 2)} "
                     f"| {contar([s], 3)} | {contar([s], 4) if c['laco'] else '—'} |")
    L += ['', '## O que reprovou', '']
    if not total:
        L += ['Nada.', '']
    for item, titulo in ITENS.items():
        linhas = [r for c in clipes for s in c['series'] for r in s.reprovacoes if r['item'] == item]
        if not linhas:
            continue
        L += [f'### Item {item} · {titulo} ({len(linhas)})', '', '| Clipe | Grupo | Parte | Quadros | Segundos | Medido | Limite |',
              '| --- | --- | --- | --- | --- | --- | --- |']
        for r in linhas:
            s = r['serie']
            partes = ', '.join(p if p.startswith('(') else f'`{p}`' for p in r['partes'])
            L.append(f"| {s.clipe} | {s.rotulo} | {partes} | {r['quadros']} | {r['segundos']} | {r['medido']} | {r['limite']} |")
        L.append('')
    if com_trechos:
        L += ['## Trechos grandes', '', '| Clipe | Grupo | Parte | Quadros | Segundos | Caminho | Pico | Pico em | Entra | Sai | Começa | Para |',
              '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |']
        for c in clipes:
            for s in c['series']:
                for t in s.grandes:
                    p = t['parte']
                    quadros, segundos = s.txt_faixa(t['a'], t['b'])
                    L.append(f"| {s.clipe} | {s.rotulo} | `{p.nome}` | {quadros} | {segundos} | {num(t['caminho'])} {p.un} | {num(t['pico'])} {p.un}/s "
                             f"| {pct(t['pos'])} | {pct(t['entra'])} | {pct(t['sai'])} | {s.txt_chave(t['comeca'])[0]} | {s.txt_chave(t['para'], fim=True)[0]} |")
        L.append('')
    L += ['## Definições em uso', '',
          'Calibradas no braço do corredor, a régua de `docs/animation/receita-da-fluidez.md`; o cabeçalho de `tools/queda_fluidez.py` explica cada uma.', '',
          '- Velocidade: a de cada parte em relação ao pai (osso contra o osso pai; corpo e lugar pela matriz local do objeto), entre amostras vizinhas '
          f'na taxa do clipe ({fps:g} por segundo), sem suavizar. Giro em rad/s; lugar em m/s.',
          f"- Parado: até {num(LIMIAR['giro'], 2)} rad/s; lugar, até {num(LIMIAR['lugar'], 2)} m/s.",
          f'- Trecho: corrida de intervalos acima do limiar, cortada onde o sentido vira e em vale abaixo de {pct(VALE)} do menor pico vizinho. '
          f"Trecho grande: caminho de {num(GRANDE['giro'], 1)} rad ou mais; lugar, {num(GRANDE['lugar'], 2)} m ou mais.",
          f'- Item 1: o trecho grande começa na chave à esquerda do primeiro intervalo com {pct(COMECO)} do pico e para na chave à direita do último; '
          'duas partes do grupo não repetem a chave de começo nem a de parada. O giro e a translação do mesmo objeto (`corpo` e `lugar`) são um movimento só '
          'e não se comparam entre si.',
          f'- Item 2: o pico (centro do platô de {pct(PLATO)}) fica entre {pct(PICO_DE)} e {pct(PICO_ATE)} do tempo do trecho grande; '
          f'o primeiro e o último intervalo têm no máximo {pct(BORDA)} do pico.',
          f'- Item 3: dois trechos grandes da mesma parte têm pelo menos 1 intervalo parado entre eles; entre duas ações, o grupo inteiro fica parado por {num(PAUSA, 1)} s ou mais.',
          '- Item 4 (só em laço): em cada emenda, o salto de velocidade e o salto de pose (contado como velocidade num intervalo) são no máximo o maior entre o limiar '
          'e o maior salto entre intervalos vizinhos da mesma parte dentro do clipe.',
          '- Dedos: os ossos de dedo de cada mão formam uma parte; vale o osso mais rápido em cada intervalo.',
          '- Laço com revezamento: a cadeia de grupos que se emendam é analisada como uma série circular; um trecho pode atravessar a emenda.', '']
    with open(caminho, 'w', encoding='utf-8', newline='\n') as arq:
        arq.write('\n'.join(L))


# ------------------------------------------------------------------ gráfico
# A aparência é a de tools/mesa_montar.py (o fundo e as fontes), copiada: aquele
# arquivo roda inteiro ao ser importado. A cor é a família da parte, e o lado
# esquerdo é a mesma cor tracejada: com nove famílias, sem roxo e com o
# vermelho guardado para a reprovação, não há nove cores que se distingam; as
# sete daqui se distinguem entre si e do vermelho. Quem identifica a parte é o
# relatório; a cor só orienta.
FUNDO = (30, 30, 34)
TINTA = (235, 235, 235)
TINTA_2 = (170, 170, 170)
EIXO = (120, 120, 120)
GRADE = (66, 66, 72)
VERMELHO = (255, 48, 48)
FAMILIAS = {'tronco': (236, 226, 106), 'cabeça': (128, 128, 128), 'braço direito': (240, 138, 28), 'braço esquerdo': (240, 138, 28),
            'perna direita': (47, 179, 68), 'perna esquerda': (47, 179, 68), 'dedos': (25, 184, 196), 'corpo': (51, 140, 237),
            'lugar': (242, 242, 242), 'outras': (184, 184, 184)}
LARGURA, ESQ, DIR = 1800, 300, 28
TOPO, ALTO, BARRA, RODAPE, VAO = 22, 150, 10, 24, 16
PASSO = TOPO + ALTO + BARRA + RODAPE + VAO
ALTURA_MAX = 6000


def lado_de(nome):
    m = re.search(r'\.([RrLl])(?:[._]\d+)?$', nome) or re.search(r'(?<=[a-z])([RL])_\d+$', nome)
    return m.group(1).upper() if m else ''


def familia(parte, tipo):
    if tipo == 'lugar':
        return 'lugar'
    if parte == 'corpo':
        return 'corpo'
    if parte.startswith('dedos'):
        return 'dedos'
    lado = lado_de(parte)
    if re.match(r'(UpLeg|LowLeg|Foot|Toe)', parte) and lado:
        return 'perna direita' if lado == 'R' else 'perna esquerda'
    if re.match(r'(Neck|Head)', parte):
        return 'cabeça'
    if re.match(r'(Base|Spine|Chest|Pelvis)', parte):
        return 'tronco'
    return 'braço direito' if lado == 'R' else 'braço esquerdo' if lado == 'L' else 'outras'


def tracejada(parte, fam):
    return fam.endswith(('esquerdo', 'esquerda')) or parte == 'dedos-L'


def pedacos(a, b, n):
    """Os intervalos a..b−1 em pedaços que não atravessam a ponta do gráfico."""
    saida, atual = [], []
    for i in range(a, b):
        if atual and i % n == 0:
            saida.append(atual)
            atual = []
        atual.append(i % n)
    return saida + [atual] if atual else saida


def desenhar(clipe, pasta, fps):
    from PIL import Image, ImageDraw, ImageFont
    try:
        fonte = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 18)
        fonte_p = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 14)
    except OSError:
        fonte = fonte_p = ImageFont.load_default()
    series = clipe['series']
    nome = clipe['nome']
    # As folhas de uma rodada anterior saem, para uma página que já não existe
    # não passar por atual.
    antigas = re.compile(re.escape(f'fluidez-{nome}') + r'(-\d+)?\.png$')
    for a in os.listdir(pasta):
        if antigas.match(a):
            os.remove(os.path.join(pasta, a))
    if not series:
        return []

    def linha(d, pts, cor, largura, traco):
        if len(pts) < 2:
            return
        if not traco:
            d.line(pts, fill=cor, width=largura, joint='curve')
            return
        resto, cheio = 7.0, True
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            comp, andado = math.hypot(x1 - x0, y1 - y0), 0.0
            while comp - andado > 1e-9:
                passo = min(resto, comp - andado)
                if cheio:
                    t0, t1 = andado / comp, (andado + passo) / comp
                    d.line((x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0, x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1), fill=cor, width=largura)
                andado += passo
                resto -= passo
                if resto <= 1e-9:
                    cheio = not cheio
                    resto = 7.0 if cheio else 5.0

    def caber(d, texto, fnt, largura):
        if d.textlength(texto, font=fnt) <= largura:
            return texto
        while texto and d.textlength(texto + '…', font=fnt) > largura:
            texto = texto[:-1]
        return texto + '…'

    # A legenda: as famílias que aparecem neste clipe e os sinais.
    presentes = {}
    for s in series:
        for p in s.partes:
            fam = familia(p.nome, p.tipo)
            presentes[fam] = presentes.get(fam, False) or tracejada(p.nome, fam)
    # Parte sem família conhecida (o braço da régua, um rig de teste): se forem
    # poucas, cada uma ganha uma cor que as famílias do clipe não usam e entra
    # na legenda pelo nome; senão, todas ficam na cor de "outras".
    soltas = list(dict.fromkeys(p.nome for s in series for p in s.partes if familia(p.nome, p.tipo) == 'outras'))
    usadas = {FAMILIAS[fam] for fam in presentes} | {FAMILIAS['outras'], FAMILIAS['cabeça']}
    livres = [cor for cor in dict.fromkeys(FAMILIAS.values()) if cor not in usadas]
    cor_solta = dict(zip(soltas, livres)) if len(soltas) <= len(livres) else {}

    def aparencia(p):
        fam = familia(p.nome, p.tipo)
        return (cor_solta[p.nome], False) if p.nome in cor_solta else (FAMILIAS[fam], tracejada(p.nome, fam))

    legenda = [('familia', fam, FAMILIAS[fam], fam.endswith(('esquerdo', 'esquerda'))) for fam in FAMILIAS
               if fam in presentes and not (fam == 'outras' and cor_solta)]
    legenda += [('familia', parte, cor, False) for parte, cor in cor_solta.items()]
    if presentes.get('dedos'):
        legenda.append(('familia', 'dedos da mão esquerda', FAMILIAS['dedos'], True))
    legenda += [('traco', 'começo e parada de trecho grande', TINTA, False), ('ponto', 'pico', TINTA, False),
                ('barra', 'ação do grupo (barra de baixo)', TINTA_2, False), ('reprova', 'reprovou', VERMELHO, False)]
    medidor = ImageDraw.Draw(Image.new('RGB', (8, 8)))
    lugares, x, y = [], ESQ, 0
    for it in legenda:
        w = 30 + medidor.textlength(it[1], font=fonte_p) + 22
        if x + w > LARGURA - DIR:
            x, y = ESQ, y + 22
        lugares.append((x, y))
        x += w
    cabeca = 62 + y + 30

    def faixa(d, s, y0):
        n = s.n
        topo, base = y0 + TOPO, y0 + TOPO + ALTO
        util = LARGURA - ESQ - DIR

        def X(c):
            return ESQ + util * c / n

        def Y(v):
            return base - (ALTO - 10) * v

        def xc(c):  # a chave no gráfico: a que cai na ponta fica à direita
            return X(c if c <= n else c - n)

        varios = len(s.grupos) > 1
        # As emendas da cadeia, os marcos do clipe e o eixo de quadros.
        px = util / n
        passo = next((p for p in (1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000) if p * px >= 56), 2000)
        for k, g in enumerate(s.grupos):
            x0 = X(k * s.N)
            if k:
                d.line((x0, y0 + 4, x0, base), fill=GRADE)
            if varios:
                d.text((x0 + 4, y0 + 2), caber(d, g, fonte_p, util / len(s.grupos) - 8), fill=TINTA_2, font=fonte_p)
            for m, rotulo in clipe['marcos']:
                if s.de <= m <= s.de + s.N:
                    xm = X(k * s.N + m - s.de)
                    d.line((xm, topo, xm, base), fill=GRADE)
                    if not varios:
                        d.text((xm + 3, y0 + 2), rotulo or f'{m:g}', fill=TINTA_2, font=fonte_p)
            for f in range(s.de, s.de + s.N + 1):
                if f % passo == 0 and not (f == s.de + s.N and k < len(s.grupos) - 1):
                    xf = X(k * s.N + f - s.de)
                    d.line((xf, base, xf, base + BARRA + 3), fill=EIXO)
                    d.text((xf - d.textlength(str(f), font=fonte_p) / 2, base + BARRA + 4), str(f), fill=TINTA_2, font=fonte_p)
        d.line((ESQ, base, LARGURA - DIR, base), fill=EIXO)
        d.line((ESQ, topo, ESQ, base), fill=EIXO)
        if s.circular:
            d.line((LARGURA - DIR, y0 + 4, LARGURA - DIR, base), fill=GRADE)

        # A barra de baixo: onde o grupo se mexe; clara nas ações.
        for a, b in s.corridas:
            cor = TINTA_2 if (a, b) in s.acoes else GRADE
            for pedaco in pedacos(a, b, n):
                d.rectangle((X(pedaco[0]), base + 3, X(pedaco[-1] + 1), base + 6), fill=cor)

        # As curvas, cada uma normalizada ao próprio pico. A parte que nunca
        # passa do limiar não entra: normalizada, o ruído dela pareceria gesto.
        largura = 2 if len(s.partes) <= 8 else 1
        curvas = {}
        for p in s.partes:
            if p.w.max() <= p.lim:
                continue
            yn = p.w / p.w.max()
            cor, traco = aparencia(p)
            curvas[p.nome] = (yn, cor)
            linha(d, [(X(i + 0.5), Y(yn[i])) for i in range(n)], cor, largura, traco)

        def na_chave(yn, c):
            if s.circular:
                return (yn[(c - 1) % n] + yn[c % n]) / 2
            return yn[0] if c <= 0 else yn[n - 1] if c >= n else (yn[c - 1] + yn[c]) / 2

        for t in s.grandes:
            yn, cor = curvas[t['parte'].nome]
            for c in (t['comeca'], t['para']):
                yk = Y(na_chave(yn, c))
                d.line((xc(c), yk - 6, xc(c), yk + 6), fill=cor, width=2)
            xp, yp = xc(t['centro']), Y(t['pico'] / t['parte'].w.max())
            d.ellipse((xp - 5, yp - 5, xp + 5, yp + 5), fill=FUNDO)
            d.ellipse((xp - 3, yp - 3, xp + 3, yp + 3), fill=cor)

        # O que reprovou, por cima de tudo.
        for r in s.reprovacoes:
            for nome_parte, a, b in r.get('faixas', ()):
                if nome_parte not in curvas:
                    continue
                yn = curvas[nome_parte][0]
                for pedaco in pedacos(a, b, n):
                    pts = [(X(i + 0.5), Y(yn[i])) for i in pedaco]
                    if len(pts) > 1:
                        d.line(pts, fill=VERMELHO, width=3, joint='curve')
                    else:
                        d.ellipse((pts[0][0] - 2, pts[0][1] - 2, pts[0][0] + 2, pts[0][1] + 2), fill=VERMELHO)
            for c in r.get('chaves', ()):
                d.line((xc(c), topo, xc(c), base), fill=VERMELHO)
            for t in r.get('picos', ()):
                xp, yp = xc(t['centro']), Y(t['pico'] / t['parte'].w.max())
                d.ellipse((xp - 7, yp - 7, xp + 7, yp + 7), outline=VERMELHO, width=2)
            for a, b in r.get('pausas', ()):
                for pedaco in pedacos(a, max(b, a + 1), n):
                    d.rectangle((X(pedaco[0]) - 1, base + 2, X(pedaco[-1] + 1) + 1, base + 7), fill=VERMELHO)

        # À esquerda: o nome, as contas e, se reprovou, os itens e as partes.
        cabe = ESQ - 20
        d.text((10, topo - 4), caber(d, s.grupos[0] + (' → …' if varios else ''), fonte, cabe), fill=TINTA, font=fonte)
        yt = topo + 22
        linhas = [f'cadeia de {len(s.grupos)} grupos, até {s.grupos[-1]}'] if varios else []
        linhas.append(f'{tantos(len(s.partes), "parte", "partes")}, {tantos(len(s.grandes), "trecho grande", "trechos grandes")}')
        linhas.append(tantos(len(s.acoes), 'ação', 'ações'))
        for texto in linhas:
            d.text((10, yt), caber(d, texto, fonte_p, cabe), fill=TINTA_2, font=fonte_p)
            yt += 18
        if not s.reprovacoes:
            d.text((10, yt), 'passou', fill=TINTA_2, font=fonte_p)
            return
        itens = ', '.join(f'{i} ({contar([s], i)})' for i in ITENS if contar([s], i))
        d.text((10, yt), caber(d, 'REPROVOU: item ' + itens, fonte_p, cabe), fill=VERMELHO, font=fonte_p)
        yt += 18
        nomes = list(dict.fromkeys(p for r in s.reprovacoes for p in r['partes'] if not p.startswith('(')))
        fundo_da_faixa = base + BARRA + RODAPE
        while nomes and yt + 18 <= fundo_da_faixa:
            texto = nomes.pop(0)
            while nomes and d.textlength(texto + ', ' + nomes[0], font=fonte_p) <= cabe:
                texto += ', ' + nomes.pop(0)
            if nomes and yt + 36 > fundo_da_faixa:  # é a última linha que cabe
                texto = caber(d, texto, fonte_p, cabe - 80) + f' e mais {len(nomes)}'
                nomes = []
            d.text((10, yt), caber(d, texto, fonte_p, cabe), fill=VERMELHO, font=fonte_p)
            yt += 18

    por_pagina = max(1, (ALTURA_MAX - cabeca - 8) // PASSO)
    paginas = [series[i:i + por_pagina] for i in range(0, len(series), por_pagina)]
    total = sum(len(s.reprovacoes) for s in series)
    arquivos = []
    for k, pagina in enumerate(paginas):
        im = Image.new('RGB', (LARGURA, cabeca + len(pagina) * PASSO + 8), FUNDO)
        d = ImageDraw.Draw(im)
        titulo = f'Mesa de fluidez · {nome}'
        d.text((10, 8), titulo, fill=TINTA, font=fonte)
        resultado = f'REPROVOU: {tantos(total, "reprovação", "reprovações")}' if total else 'PASSOU'
        d.text((10 + d.textlength(titulo, font=fonte) + 24, 8), resultado, fill=VERMELHO if total else TINTA, font=fonte)
        sub = (f"quadros {clipe['de']} a {clipe['ate']} ({num(clipe['intervalos'] / fps, 2)} s a {fps:g} por segundo), "
               f"{'laço' if clipe['laco'] else 'tocado uma vez'}; velocidade de cada parte no tempo, cada curva normalizada ao próprio pico; "
               'embaixo de cada faixa, os quadros')
        if len(paginas) > 1:
            sub += f'; página {k + 1} de {len(paginas)}'
        d.text((10, 36), sub, fill=TINTA_2, font=fonte_p)
        for (tipo, texto, cor, traco), (lx, ly) in zip(legenda, lugares):
            ym = 62 + ly + 10
            if tipo == 'familia':
                linha(d, [(lx, ym), (lx + 24, ym)], cor, 2, traco)
            elif tipo == 'traco':
                d.line((lx + 12, ym - 6, lx + 12, ym + 6), fill=cor, width=2)
            elif tipo == 'ponto':
                d.ellipse((lx + 9, ym - 3, lx + 15, ym + 3), fill=cor)
            elif tipo == 'barra':
                d.rectangle((lx, ym - 2, lx + 24, ym + 1), fill=cor)
            else:
                d.line((lx, ym, lx + 24, ym), fill=cor, width=3)
            d.text((lx + 30, 62 + ly), texto, fill=TINTA, font=fonte_p)
        for j, s in enumerate(pagina):
            faixa(d, s, cabeca + j * PASSO)
        arquivo = f'fluidez-{nome}.png' if len(paginas) == 1 else f'fluidez-{nome}-{k + 1}.png'
        im.save(os.path.join(pasta, arquivo))
        arquivos.append(arquivo)
    return arquivos


# ------------------------------------------------------------------ modo B
def ler_marcos(bruto):
    """Os marcos de um clipe como [(quadro, rótulo)]. A massa grava pares
    [progresso da rolagem, quadro], e o rótulo é o progresso; também aceita só
    os quadros, ou pares de quadro e nome em qualquer ordem."""
    itens = list(bruto.items()) if isinstance(bruto, dict) else list(bruto or [])
    marcos = []
    for it in itens:
        valores = list(it.values()) if isinstance(it, dict) else list(it) if isinstance(it, (list, tuple)) else [it]
        numeros = [v for v in valores if isinstance(v, (int, float)) and not isinstance(v, bool)]
        if len(numeros) >= 2:
            marcos.append((numeros[1], f'{numeros[0]:g}'.replace('.', ',')))
        elif numeros:
            marcos.append((numeros[0], next((v for v in valores if isinstance(v, str)), '')))
    return marcos


def mesa(dados, origem, pasta, com_trechos=False, listar=False):
    """Analisa todos os clipes, grava o relatório e os gráficos (se houver
    pasta), imprime o resumo e devolve quantas reprovações houve."""
    if 'fps' not in dados or 'clipes' not in dados:
        erro(f'{origem}: faltam "fps" ou "clipes"; o arquivo tem de ser o que o modo --amostrar grava')
    fps = float(dados['fps'])
    clipes = []
    for nome, clipe in dados['clipes'].items():
        series = montar_series(nome, clipe, fps)
        for s in series:
            analisar(s)
        clipes.append(dict(nome=nome, de=int(clipe['de']), ate=int(clipe['ate']), intervalos=int(clipe['ate']) - int(clipe['de']),
                           laco=bool(clipe.get('laco')), marcos=ler_marcos(clipe.get('marcos')), series=series))
    graficos = []
    if pasta:
        os.makedirs(pasta, exist_ok=True)
        for c in clipes:
            graficos += desenhar(c, pasta, fps)
        relatorio(os.path.join(pasta, 'fluidez.md'), origem, fps, clipes, graficos, com_trechos)

    print(f'MESA DE FLUIDEZ  {origem}  {fps:g} quadros por segundo')
    reprovadas = []
    for c in clipes:
        ss = c['series']
        print(f"  {c['nome']}: {'laço' if c['laco'] else 'tocado uma vez'}, quadros {c['de']} a {c['ate']}; "
              f"{tantos(sum(len(s.grupos) for s in ss), 'grupo', 'grupos')} em {tantos(len(ss), 'série', 'séries')}, "
              f"{tantos(sum(len(s.partes) for s in ss), 'parte', 'partes')}, {tantos(sum(len(s.grandes) for s in ss), 'trecho grande', 'trechos grandes')}; "
              f"reprovações: item 1: {contar(ss, 1)}, item 2: {contar(ss, 2)}, item 3: {contar(ss, 3)}, "
              f"item 4: {contar(ss, 4) if c['laco'] else 'não se aplica'}")
        for s in ss:
            if listar:
                for t in s.grandes:
                    print('      ' + linha_do_trecho(s, t))
                print(f'      ações: {[s.txt_faixa(a, b)[0] for a, b in s.acoes]}')
            reprovadas += s.reprovacoes
    for r in reprovadas[:40]:
        s = r['serie']
        print(f"  REPROVA item {r['item']} | {s.clipe} | {s.rotulo} | {', '.join(r['partes'])} | {r['quadros']} | {r['segundos']} | "
              f"{r['medido']} (limite: {r['limite']})")
    if len(reprovadas) > 40:
        print(f'  … e mais {len(reprovadas) - 40} no relatório')
    if pasta:
        print('RELATORIO', os.path.join(pasta, 'fluidez.md'))
        for g in graficos:
            print('GRAFICO', os.path.join(pasta, g))
    print('RESULTADO:', f'REPROVADO, {tantos(len(reprovadas), "reprovação", "reprovações")}' if reprovadas else 'PASSOU, nenhuma reprovação')
    return len(reprovadas)


# ------------------------------------------------------------------ modo C
def regua():
    """O braço do corredor como um clipe: 120 poses [ombro, cotovelo, punho] em
    laço, uma a cada 1/24 s. Cada junta é uma dobradiça; em quaternion, um giro
    em volta de um eixo fixo."""
    caminho = os.path.join(RAIZ, 'src', 'render', 'corredor', 'ciclo.js')
    with open(caminho, encoding='utf-8') as arq:
        texto = arq.read()
    bloco = re.search(r'poses\s*:\s*\[((?:\s*\[[^\[\]]*\]\s*,?)+)\s*\]', texto)
    poses = re.findall(r'\[\s*([-+.\deE]+)\s*,\s*([-+.\deE]+)\s*,\s*([-+.\deE]+)\s*\]', bloco.group(1)) if bloco else []
    if len(poses) != 120:
        erro(f'esperava 120 poses em {caminho}, achei {len(poses)}')
    taxa = re.search(r'passo\s*:\s*1\s*/\s*(\d+)', texto)
    angulos = np.array(poses + poses[:1], dtype=float)  # a pose 0 de novo no fim fecha o laço
    giros = {nome: [[math.cos(a / 2), math.sin(a / 2), 0.0, 0.0] for a in angulos[:, j]]
             for j, nome in enumerate(('ombro', 'cotovelo', 'punho'))}
    return {'fps': int(taxa.group(1)) if taxa else 24,
            'clipes': {'braco': {'de': 0, 'ate': 120, 'laco': True, 'grupos': {'braco-do-corredor': {'giros': giros, 'lugares': {}}}}}}


# ------------------------------------------------------------------ modo A
def amostrar(caminho):
    import bpy
    cena = bpy.context.scene
    if 'massa' not in cena:
        erro("a cena não traz a propriedade 'massa' (o JSON com os clipes e os grupos)")
    bruto = cena['massa']
    massa = json.loads(bruto) if isinstance(bruto, str) else bruto.to_dict()
    da_cena = cena.render.fps / cena.render.fps_base
    fps = massa.get('fps') or da_cena
    if abs(fps - da_cena) > 1e-6:
        print(f"AVISO a taxa de cena['massa'] ({fps:g}) não é a da cena ({da_cena:g}); vale a primeira")
    saida = {'fps': int(fps) if float(fps).is_integer() else fps, 'origem': os.path.basename(bpy.data.filepath), 'clipes': {}}
    for g, info in massa['grupos'].items():
        if info.get('clipe') not in massa['clipes']:
            erro(f'o grupo "{g}" aponta para o clipe "{info.get("clipe")}", que não existe na propriedade massa da cena')
    quadro_antes = cena.frame_current
    for nome, clipe in massa['clipes'].items():
        de, ate = int(clipe['de']), int(clipe['ate'])
        nomes = [g for g, info in massa['grupos'].items() if info.get('clipe') == nome]
        for g in nomes:
            if g not in cena.objects:
                erro(f'o grupo "{g}" do clipe "{nome}" não é um objeto da cena')
        objetos = [cena.objects[g] for g in nomes]
        grupos = {}
        for g in nomes:
            emenda = massa['grupos'][g].get('emenda')
            grupos[g] = {**({'emenda': emenda} if emenda else {}), 'giros': {'corpo': []}, 'lugares': {'lugar': []}}
        # Cada grupo só é amostrado nos quadros do clipe dele; a pose é a
        # avaliada (com restrições e NLA), não a das curvas.
        for f in range(de, ate + 1):
            cena.frame_set(f)
            avaliacao = bpy.context.evaluated_depsgraph_get()
            for g, ob in zip(nomes, objetos):
                av = ob.evaluated_get(avaliacao)
                local = av.matrix_local
                q = local.to_quaternion()
                q.normalize()
                grupos[g]['giros']['corpo'].append([round(x, 6) for x in q])
                grupos[g]['lugares']['lugar'].append([round(x, 6) for x in local.translation])
                if av.type != 'ARMATURE':
                    continue
                inversas = {}
                for pb in av.pose.bones:
                    if pb.parent:
                        if pb.parent.name not in inversas:
                            inversas[pb.parent.name] = pb.parent.matrix.inverted_safe()
                        q = (inversas[pb.parent.name] @ pb.matrix).to_quaternion()
                    else:
                        q = pb.matrix.to_quaternion()
                    q.normalize()
                    grupos[g]['giros'].setdefault(pb.name, []).append([round(x, 6) for x in q])
        saida['clipes'][nome] = {'de': de, 'ate': ate, 'laco': bool(clipe.get('laco')), 'grupos': grupos}
        if clipe.get('marcos'):
            saida['clipes'][nome]['marcos'] = clipe['marcos']
        print(f"AMOSTRADO {nome}: {tantos(len(nomes), 'grupo', 'grupos')}, quadros {de} a {ate}, "
              f"{tantos(sum(len(x['giros']) + 1 for x in grupos.values()), 'canal', 'canais')}")
    cena.frame_set(quadro_antes)
    caminho = os.path.abspath(caminho)
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, 'w', encoding='utf-8') as arq:
        json.dump(saida, arq, ensure_ascii=False, separators=(',', ':'))
    print(f'CURVAS {caminho}  {os.path.getsize(caminho) / 1024:.0f} KB  {fps:g} quadros por segundo')


# ------------------------------------------------------------------ entrada
def opcao(nome):
    return ARGS[ARGS.index(nome) + 1] if nome in ARGS and ARGS.index(nome) + 1 < len(ARGS) else None


def principal():
    """Devolve o código de saída: 0 passou, 1 reprovou, 2 uso errado."""
    if '--amostrar' in ARGS:
        if not opcao('--amostrar'):
            erro('faltou o caminho do JSON depois de --amostrar')
        amostrar(opcao('--amostrar'))
        return 0
    pasta = opcao('--saida')
    if '--regua' in ARGS:
        return 1 if mesa(regua(), 'src/render/corredor/ciclo.js (a régua)', pasta and os.path.abspath(pasta), '--trechos' in ARGS, listar=True) else 0
    soltos = [a for k, a in enumerate(ARGS) if not a.startswith('--') and (k == 0 or ARGS[k - 1] != '--saida')]
    if len(soltos) != 1:
        print('uso: queda_fluidez.py <curvas.json> [--saida <pasta>] [--trechos]  |  --regua [--saida <pasta>]  |  '
              '(no Blender) -- --amostrar <curvas.json>')
        return 2
    caminho = os.path.abspath(soltos[0])
    with open(caminho, encoding='utf-8') as arq:
        dados = json.load(arq)
    return 1 if mesa(dados, os.path.basename(caminho), os.path.abspath(pasta) if pasta else os.path.dirname(caminho), '--trechos' in ARGS) else 0


if __name__ == '__main__':
    try:
        codigo = principal()
    except Exception:  # noqa: BLE001  (dentro do Blender, um erro sem isto sairia com código 0)
        import traceback
        traceback.print_exc()
        codigo = 1
    if codigo:  # com 0, o Blender segue e fecha sozinho
        sys.exit(codigo)
