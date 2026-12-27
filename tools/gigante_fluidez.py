# Pílulas, a mesa de fluidez do gigante (docs/animation/receita-da-fluidez.md, "A mesa de fluidez";
# docs/portfolio/pilulas/Roteiro da entrada.md, E3): o portão que cada parte do movimento passa antes de chegar
# ao Braga. A mesa da queda (tools/queda_fluidez.py) lê a massa dos clones e não serve a este
# esqueleto; esta aplica os mesmos quatro itens às curvas que tools/gigante_entrada.py grava:
#   1. duas partes que começam ou param na mesma chave;
#   2. um trecho com o pico de velocidade fora da faixa de 35% a 65%, ou que começa ou termina
#      perto do pico;
#   3. a parada antes e depois da parte e, dentro dela, a pausa viva (pesquisa de 2026-12-20, na
#      receita): entre o começo e o fim nada fica mais de 0,2 s com todos os canais parados, e entre
#      os picos de duas ações seguidas há um vale abaixo de um quarto do pico por 0,15 s ou mais;
#   4. salto de velocidade (o laço não se aplica: a entrada toca uma vez). O salto que conta é o
#      isolado: o quanto a mudança de velocidade num quadro passa da média dos dois quadros vizinhos.
#      A primeira medida, a mudança bruta entre dois quadros, reprovava qualquer gesto curto a 24
#      quadros por segundo (um sino liso de 0,85 s já muda 19% do pico por quadro). Num trecho pequeno
#      ao lado de uma ação grande (a antecipação, a volta da mola) o salto se mede contra a ação do
#      canal: contra o pico do próprio trecho, 2°/s de mudança numa volta de 3° viravam 40%.
# E mais o que a receita não mede: o enquadramento quadro a quadro e, nas mãos, se elas passam na
# frente do rosto. Também monta o vídeo em barro da parte (a câmera da cena, com o perfil num canto).
#
# As pílulas (E4) têm a sua medida: escondidas com o punho fechado, sem atravessar a pele à vista, soltas
# acima da palma quando aparecem, sem salto, e no lugar aprovado no fim. "pilulas-opcoes" junta as três
# opções (pilulas-a, -b, -c) num vídeo só, lado a lado, de perto e de perfil.
#
# Rodar: .venv-retrato/Scripts/python.exe -I tools/gigante_fluidez.py <pasta> <cabeca|maos|dedos|pilulas-a|pilulas-opcoes|inteira> [sem-video]
# Sai: <pasta>/<parte>-fluidez.png, <parte>-fluidez.json, movimento-<parte>.mp4 e movimento-<parte>-tira.jpg.
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

PASTA, NOME = sys.argv[1], sys.argv[2]
PARTE = NOME.split('-')[0]                    # dedos-b é a parte dedos, numa segunda opção
SEM_VIDEO = 'sem-video' in sys.argv[3:]       # só mede e desenha o gráfico
OPCOES_DA_PILULA = dict(a='A · Só acompanha a palma', b='B · Sobe e assenta', c='C · Sobe, assenta e gira')
PAINEIS = {'pilulas-opcoes': {f'pilulas-{o}': titulo for o, titulo in OPCOES_DA_PILULA.items()},
           'pilulas-rolar': {'pilulas-b-risco': 'B · Sem rolar', 'pilulas-rola': 'B · Rolando'}}   # a marca clara nas duas, para comparar


def br(x, casas=2):
    return f'{x:.{casas}f}'.replace('.', ',')


def letra(n, forte=False):
    return ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf' if forte else 'C:/Windows/Fonts/segoeui.ttf', n)


def medir_pilulas(nome):
    """A medida das pílulas de uma opção: o que reprova e os números para o relatório."""
    d = json.load(open(os.path.join(PASTA, f'{nome}-curvas.json'), encoding='utf-8'))
    c, qps, falhas, numeros = d['curvas'], d['qps'], [], {}
    t = np.array([x['t'] for x in c])
    if d['pilula']['antes_de_abrir'] > 0:
        falhas.append(f"a pílula se vê com o punho ainda fechado ({br(100 * d['pilula']['antes_de_abrir'], 1)}% dela)")
    if not all(x['quadro'].get('cabe') for x in c if 'quadro' in x):
        falhas.append('as pílulas saem do quadro')
    for lado in ('R', 'L'):
        p = [x[f'pilula_{lado}'] for x in c]
        abre = d['pilula']['t_dedos'] + d['atraso'][lado]
        vista, folga = np.array([x['a_vista'] for x in p]), np.array([x['folga_mm'] for x in p])
        na_mao = np.array([x['na_mao'] for x in p])
        v = np.linalg.norm(np.gradient(na_mao, t, axis=0), axis=1) * 1000          # mm/s, em relação à mão
        dv = np.abs(np.diff(v))
        salto = float(np.max(np.abs(dv[1:-1] - 0.5 * (dv[:-2] + dv[2:]))) / v.max())
        if vista[t < abre].max() > 0:
            falhas.append(f'{lado}: a pílula se vê antes de os dedos começarem a abrir')
        atravessa = [x for x in p if x['a_vista_da_pele_mm'] is not None and x['a_vista_da_pele_mm'] < 0.3 and x['folga_mm'] < -0.5]
        if atravessa:
            falhas.append(f"{lado}: a pílula atravessa a pele à vista ({br(-min(x['folga_mm'] for x in atravessa), 1)} mm)")
        if folga[vista > 0.9].min() < 3.0:
            falhas.append(f'{lado}: a pílula encosta na palma quando está à vista (folga de {br(folga[vista > 0.9].min(), 1)} mm): ela não pousa')
        if salto > 0.12:
            falhas.append(f'{lado}: salto de {br(100 * salto, 0)}% do pico na velocidade da pílula')
        if p[-1]['da_ancora_mm'] > 0.2 or p[-1]['falta_girar'] > 0.2:
            falhas.append(f"{lado}: não acaba no lugar aprovado (faltam {br(p[-1]['da_ancora_mm'], 2)} mm e {br(p[-1]['falta_girar'], 2)}°)")
        fim = na_mao[-1]
        acima = (na_mao - fim) @ np.array(d['pilula']['normal'])* 1000 * (1.0 if lado == 'R' else 1.0)
        numeros[lado] = dict(aparece=round(float(t[vista > 0.01][0] - abre), 2), inteira=round(float(t[vista > 0.99][0] - abre), 2), para=round(float(t[np.where(v > 0.02 * v.max())[0][-1]] - abre), 2),
                             pico_mm_s=round(float(v.max()), 1), salto=round(salto, 3), folga_no_fim=float(folga[-1]), folga_minima_a_vista=float(folga[vista > 0.9].min()),
                             passa_do_lugar_mm=round(float(acima[vista > 0.9].max()), 2), atraso_mm=round(float(max(x['da_ancora_mm'] for x, a in zip(p, vista) if a > 0.5)), 2),
                             vira_graus=round(float(max(x['falta_girar'] for x, a in zip(p, vista) if a > 0.3)), 1))
    return d, falhas, numeros


if NOME in PAINEIS:                           # as opções lado a lado: de perto, com o perfil embaixo; uma vez no tempo certo e outra em câmera lenta
    PAINEL = PAINEIS[NOME]
    PW, H = 640, 720
    W = PW * len(PAINEL)
    dados = {o: json.load(open(os.path.join(PASTA, f'{o}-curvas.json'), encoding='utf-8')) for o in PAINEL}
    C, QPS, T0 = next(iter(dados.values()))['curvas'], next(iter(dados.values()))['qps'], next(iter(dados.values()))['t0']

    def quadro(c, lenta):
        f = Image.new('RGB', (W, H), (15, 21, 19))
        for i, (o, titulo) in enumerate(PAINEL.items()):
            f.paste(Image.open(os.path.join(PASTA, o, f"perto-{c['q']:04d}.png")).convert('RGB').resize((PW, H), Image.LANCZOS), (i * PW, 0))
            lado = Image.open(os.path.join(PASTA, o, f"lado-{c['q']:04d}.png")).convert('RGB').crop((40, 90, 440, 300)).resize((320, 168), Image.LANCZOS)
            f.paste(lado, (i * PW + PW - 320 - 16, H - 168 - 16))
            dd = ImageDraw.Draw(f)
            dd.rectangle((i * PW + PW - 320 - 16, H - 168 - 16, i * PW + PW - 16, H - 16), outline=(60, 72, 66))
            dd.text((i * PW + PW - 320 - 8, H - 168 - 12), 'de perfil', font=letra(14), fill=(150, 162, 156))
            dd.text((i * PW + 22, 18), titulo, font=letra(23, True), fill=(236, 240, 238))
            if i:
                dd.line((i * PW, 0, i * PW, H), fill=(48, 58, 54), width=2)
        dd.text((22, H - 44), f"{br(max(c['t'] - T0, 0.0), 1)} s" + (' · em câmera lenta, a metade da velocidade' if lenta else ' · em barro, de perto: a mão da esquerda na tela'), font=letra(20), fill=(150, 162, 156))
        return f

    saida = os.path.join(PASTA, f'movimento-{NOME}.mp4')
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(QPS), '-i', '-',
                           '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-movflags', '+faststart', saida], stdin=subprocess.PIPE)
    for lenta in (False, True):
        for c in C:
            f = quadro(c, lenta).tobytes()
            ff.stdin.write(f * (2 if lenta else 1))
    ff.stdin.close()
    assert ff.wait() == 0
    # a tira: cada opção numa linha, nos mesmos instantes
    instantes = [T0 + s for s in (0.55, 0.85, 1.05, 1.30, 1.60, 2.00, 2.70)]
    tira = Image.new('RGB', (len(instantes) * 384 + 150, len(PAINEL) * 296 - 8), (15, 21, 19))
    dd = ImageDraw.Draw(tira)
    for j, (o, titulo) in enumerate(PAINEL.items()):
        dd.text((14, j * 296 + 110), titulo.split(' · ')[-1].replace(' ', '\n'), font=letra(24, True), fill=(236, 240, 238))
        for i, s in enumerate(instantes):
            c = min(C, key=lambda x: abs(x['t'] - s))
            im = Image.open(os.path.join(PASTA, o, f"perto-{c['q']:04d}.png")).convert('RGB').crop((0, 0, 640, 480)).resize((384, 288), Image.LANCZOS)   # a metade de baixo do quadro de perto é vazia
            ImageDraw.Draw(im).text((10, 8), f"{br(c['t'] - T0, 2)} s", font=letra(18), fill=(214, 214, 206))
            tira.paste(im, (150 + i * 384, j * 296))
    tira.save(os.path.join(PASTA, f'movimento-{NOME}-tira.jpg'), quality=90)
    print('feito', saida, 2 * len(C), 'quadros')
    sys.exit(0)
if PARTE == 'pilulas':                        # uma opção das pílulas: só a medida
    d, falhas, numeros = medir_pilulas(NOME)
    json.dump(dict(parte=PARTE, opcao=d['pilula']['opcao'], reprovou=falhas, numeros=numeros), open(os.path.join(PASTA, f'{NOME}-fluidez.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('PASSOU' if not falhas else 'REPROVOU', falhas)
    for lado, n in numeros.items():
        print(lado, n)
    sys.exit(0)
D = json.load(open(os.path.join(PASTA, f'{NOME}-curvas.json'), encoding='utf-8'))
QPS, T0 = D['qps'], D['t0']
C = D['curvas']
if PARTE == 'inteira':                        # a entrada toda: só o vídeo; as medidas são as de cada parte
    W, H = 1280, 720
    molas = D.get('molas') or dict(cabeca=D.get('mola', 0.0), maos=D.get('mola', 0.0))
    titulo = 'A entrada inteira · em barro · ' + ('sem mola' if max(molas.values()) <= 0 else f"mola: cabeça {100 * molas['cabeca']:.0f}%, mãos {100 * molas['maos']:.0f}%")
    if 'pilula' in D:
        titulo += f" · pílula {D['pilula']['opcao'].upper()}"
    nota_do_barro = 'em barro: as mãos escurecem com a distância, no lugar da névoa'
    saida = os.path.join(PASTA, f'movimento-{NOME}.mp4')
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(QPS), '-i', '-',
                           '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', saida], stdin=subprocess.PIPE)
    for c in C:
        f = Image.open(os.path.join(PASTA, NOME, f"cena-{c['q']:04d}.png")).convert('RGB').resize((W, H), Image.LANCZOS)
        dd = ImageDraw.Draw(f)
        dd.text((28, 22), titulo, font=ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 22), fill=(236, 240, 238))
        dd.text((28, H - 46), [r for r, a in D['tempos'] if c['t'] >= a][-1], font=ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 22), fill=(150, 162, 156))
        dd.text((28, 52), nota_do_barro, font=ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 16), fill=(150, 162, 156))
        dd.text((W - 110, H - 46), f"{c['t']:.1f} s".replace('.', ','), font=ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 22), fill=(150, 162, 156))
        ff.stdin.write(f.tobytes())
    ff.stdin.close()
    assert ff.wait() == 0
    print('feito', saida, len(C), 'quadros')
    sys.exit(0)
t = np.array([c['t'] for c in C])
col = lambda chave, campo, i=None: np.array([c[chave][campo] if i is None else c[chave][campo][i] for c in C])
VERDE, VERDE_CLARO, AMBAR, AMBAR_CLARO, CLARO = (120, 200, 140), (176, 226, 188), (232, 190, 96), (244, 222, 168), (214, 214, 206)
if PARTE == 'cabeca':
    ROTULO, PERFIL = 'Tempo 2 · A cabeça', 'de perfil · a marca verde é a câmera'
    # (nome, valores, unidade, cor, o nome de cada trecho na ordem em que acontecem)
    CANAIS = [('perto', col('cabeca', 'perto'), 'm', VERDE, ['chega perto (antecipação)', 'recua (para longe)']),
              ('giro', col('cabeca', 'giro'), '°', CLARO, ['deita mais (antecipação)', 'desfaz a inclinação']), ('sobe', col('cabeca', 'altura'), 'm', AMBAR, ['sobe'])]
elif PARTE == 'dedos':
    ROTULO, PERFIL = 'Tempo 4 · A oferta: os dedos abrindo', 'de perfil · a marca verde é a câmera'
    NOME_DO_DEDO = dict(index='o indicador', middle='o médio', ring='o anelar', pinky='o mínimo', thumb='o polegar')
    TOM = dict(thumb=AMBAR, index=VERDE, middle=CLARO, ring=VERDE_CLARO, pinky=AMBAR_CLARO)
    CANAIS = []
    for lado in ('R', 'L'):
        for k, dedo in enumerate(D['dedos']):                      # o caminho que a ponta de cada dedo já andou, em relação ao pulso
            ponta = np.array([c[f'dedos_{lado}']['pontas'][k] for c in C])
            andou = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(ponta, axis=0), axis=1))])
            CANAIS.append((f'{lado}-{dedo}', andou, 'm', TOM[dedo], [f'{NOME_DO_DEDO[dedo]} abre']))
else:
    ROTULO, PERFIL = 'Tempo 3 · As mãos chegando', 'de perfil · as linhas: onde a névoa fecha e onde limpa'
    CANAIS = []
    for lado, quem, tons in (('R', 'a da esquerda na tela', (VERDE, CLARO, AMBAR, AMBAR)), ('L', 'a da direita na tela', (VERDE_CLARO, CLARO, AMBAR_CLARO, AMBAR_CLARO))):
        CANAIS += [(f'{lado}-viaja', col(f'punho_{lado}', 'viaja'), 'm', tons[0], [f'{quem} vem do fundo']),
                   (f'{lado}-avanca', col(f'punho_{lado}', 'avanca'), 'm', tons[1], [f'{quem}: o pulso avança e puxa']),
                   (f'{lado}-tomba', col(f'punho_{lado}', 'tomba'), '°', tons[2], [f'{quem} deita para trás (antecipação)', f'{quem} tomba para a frente'])]
OPCAO = {'dedos': ' · opção A', 'dedos-b': ' · opção B'}.get(NOME, '') if PARTE == 'dedos' else ''
LIMIAR, FAIXA, NA_PONTA, SALTO, PAUSA = 0.02, (0.35, 0.65), 0.20, 0.12, 0.15
forte = lambda n: ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', n)
leve = lambda n: ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', n)
FUNDO, BRANCO, CINZA = (15, 21, 19), (236, 240, 238), (150, 162, 156)


def isolado(v):
    """O maior salto isolado: a mudança de velocidade num quadro, menos a média das mudanças vizinhas."""
    dv = np.abs(np.diff(v))
    return float(np.max(np.abs(dv[1:-1] - 0.5 * (dv[:-2] + dv[2:])))) if len(dv) > 2 else 0.0


# --- os trechos de cada canal: onde a velocidade passa de 2% do pico do canal, cortados onde ela muda de sentido
trechos, curvas_v, reprovou = [], [], []
for nome, valor, unidade, cor, nomes in CANAIS:
    com_sinal = np.gradient(valor, t)
    v = np.abs(com_sinal)
    curvas_v.append((nome, v / v.max(), cor))
    ativo = v > LIMIAR * v.max()
    corridas, i = [], 0
    while i < len(ativo):
        if ativo[i]:
            j = i
            while j + 1 < len(ativo) and ativo[j + 1] and np.sign(com_sinal[j + 1]) == np.sign(com_sinal[i]):
                j += 1
            if j - i >= 2:
                corridas.append((i, j, j + 1 < len(ativo) and ativo[j + 1], i > 0 and ativo[i - 1]))   # acabou ou começou numa troca de sentido?
            i = j + 1
        else:
            i += 1
    # Um trecho pequeno ao lado de um grande (a antecipação antes da ação) é cortado alto demais pelo
    # limiar do canal: cada trecho se estende até 2% do pico dele mesmo, sem trocar de sentido nem
    # entrar no vizinho.
    estendidas = []
    for n, (a, b, vf, vc) in enumerate(corridas):
        pico = v[a:b + 1].max()
        piso = estendidas[-1][1] + 1 if estendidas else 0
        teto = corridas[n + 1][0] - 1 if n + 1 < len(corridas) else len(v) - 1
        while a - 1 >= piso and v[a - 1] > LIMIAR * pico and np.sign(com_sinal[a - 1]) == np.sign(com_sinal[a]):
            a -= 1
        while b + 1 <= teto and v[b + 1] > LIMIAR * pico and np.sign(com_sinal[b + 1]) == np.sign(com_sinal[b]):
            b += 1
        estendidas.append((a, b, vf, vc))
    corridas = estendidas
    if len(corridas) == len(nomes) + 1 and D.get('mola', 0.0) > 0:
        nomes = nomes + [nomes[-1].split(' ')[0] + ': assenta (a mola)' if ':' not in nomes[-1] else nomes[-1].split(':')[0] + ': assenta (a mola)']
    if len(corridas) != len(nomes):
        reprovou.append(f'"{nome}" tem {len(corridas)} trechos, e o desenho previa {len(nomes)}')
    for (a, b, vira_no_fim, vira_no_comeco), rotulo in zip(corridas, nomes):
        pico = float(v[a:b + 1].max())
        ip = a + int(np.argmax(v[a:b + 1]))
        caminho = np.abs(valor - valor[a]) / max(abs(valor[b] - valor[a]), 1e-9)
        m = dict(canal=nome, rotulo=rotulo, unidade=unidade, cor=cor, total=round(float(abs(valor[min(b + 1, len(v) - 1)] - valor[max(a - 1, 0)])), 5), pico=round(pico, 5),
                 comeca=round(float(t[a]), 3), para=round(float(t[b]), 3), dura=round(float(t[b] - t[a]), 3), pico_no_tempo=round(float((t[ip] - t[a]) / (t[b] - t[a])), 3),
                 pico_no_caminho=round(float(caminho[ip]), 3), sai_a=round(float(v[a - 1] / pico), 3) if a > 0 and np.sign(com_sinal[a - 1]) == np.sign(com_sinal[a]) else 0.0,
                 chega_a=round(float(v[b + 1] / pico), 3) if b + 1 < len(v) and np.sign(com_sinal[b + 1]) == np.sign(com_sinal[b]) else 0.0,   # numa troca de sentido a velocidade passa por zero
                 maior_salto=round(float(isolado(v[max(a - 2, 0):b + 3]) / (pico if pico > 0.5 * float(v.max()) else float(v.max()))), 3))   # num trecho pequeno (a antecipação, a mola), em relação à ação do canal
        trechos.append(m)
        if 'assenta' not in rotulo and not (FAIXA[0] <= m['pico_no_tempo'] <= FAIXA[1] and FAIXA[0] <= m['pico_no_caminho'] <= FAIXA[1]):   # a volta da mola não é uma ação: sai de uma troca de sentido e freia
            reprovou.append(f"item 2: o pico de \"{rotulo}\" está a {br(100 * m['pico_no_tempo'], 0)}% do tempo e {br(100 * m['pico_no_caminho'], 0)}% do caminho")
        if m['sai_a'] > NA_PONTA or m['chega_a'] > NA_PONTA:
            reprovou.append(f"item 2: \"{rotulo}\" começa ou termina perto do pico")
        if m['maior_salto'] > SALTO:
            reprovou.append(f"item 4: \"{rotulo}\" tem um salto de {br(100 * m['maior_salto'], 0)}% do pico entre dois quadros")
trechos.sort(key=lambda m: m['comeca'])
for i, m in enumerate(trechos):                                    # item 1: ninguém começa nem para junto
    for n in trechos[i + 1:]:
        if abs(m['comeca'] - n['comeca']) < 1.5 / QPS:
            reprovou.append(f"item 1: \"{m['rotulo']}\" e \"{n['rotulo']}\" começam na mesma chave")
        if abs(m['para'] - n['para']) < 1.5 / QPS:
            reprovou.append(f"item 1: \"{m['rotulo']}\" e \"{n['rotulo']}\" param na mesma chave")
inicio, fim = min(m['comeca'] for m in trechos), max(m['para'] for m in trechos)
parada_antes, parada_depois = float(inicio - t[0]), float(t[-1] - fim)
if parada_antes < PAUSA or parada_depois < PAUSA:
    reprovou.append(f'item 3: falta a parada antes ({br(parada_antes)} s) ou depois ({br(parada_depois)} s)')
pausa_morta = vale = None
if True:                                                            # a pausa viva: nada parado no meio da parte
    dentro = (t >= inicio) & (t <= fim)
    tudo = np.max([v for _, v, _ in curvas_v], axis=0)              # a parte que mais se mexe, a cada quadro
    parado, maior, corrida = tudo < 0.01, 0, 0
    for i in np.where(dentro)[0]:
        corrida = corrida + 1 if parado[i] else 0
        maior = max(maior, corrida)
    pausa_morta = maior / QPS
    if pausa_morta > 0.2:
        reprovou.append(f'item 3: {br(pausa_morta)} s com tudo parado no meio da parte (pausa morta)')
    vales = []
    for lado in (('R', 'L') if PARTE == 'maos' else ()):                                         # entre a viagem e o tombo, a ação principal baixa de um quarto do pico?
        viaja = next(v for n, v, _ in curvas_v if n == f'{lado}-viaja')
        tomba = next(v for n, v, _ in curvas_v if n == f'{lado}-tomba')
        entre = (t > t[int(np.argmax(viaja))]) & (t < t[int(np.argmax(tomba))])
        vales.append(float((np.maximum(viaja, tomba)[entre] < 0.25).sum() / QPS))
    vale = min(vales) if vales else None
    if vale is not None and vale < PAUSA:
        reprovou.append(f'item 3: entre a viagem e o tombo a pausa não se lê (só {br(vale)} s abaixo de um quarto do pico)')
# --- o enquadramento, quadro a quadro ---------------------------------------------------------------
com_quadro = [c for c in C if 'quadro' in c and 'cabe' in c['quadro']]
cabe = [c['quadro']['cabe'] for c in com_quadro]
primeiro = next((c['t'] for c in com_quadro if c['quadro']['cabe']), None)
sai_de_novo = any((not x) for x in cabe[cabe.index(True):]) if True in cabe else True
if sai_de_novo:
    reprovou.append('o enquadramento: não cabe no quadro, ou cabe e sai de novo')
no_rosto = max((c.get('no_rosto', 0.0) for c in C), default=0.0)
if PARTE == 'dedos':
    if not all(cabe):
        reprovou.append('o enquadramento: as mãos saem do quadro em algum momento')
    nota = f'As mãos cabem no quadro do começo ao fim. Tudo parado no meio: {br(pausa_morta)} s.'
elif PARTE == 'maos':
    if not all(cabe):
        reprovou.append('o enquadramento: as mãos saem do quadro em algum momento')
    if no_rosto > 0.005:
        reprovou.append(f'as mãos passam na frente do rosto ({br(100 * no_rosto, 1)}% delas, no pior quadro)')
    nota = f"As mãos cabem no quadro do começo ao fim; na frente do rosto, {br(100 * no_rosto, 1)}% delas no pior quadro. Tudo parado no meio: {br(pausa_morta)} s. A pausa entre a viagem e o tombo: {br(vale)} s."
else:
    nota = (f'A cabeça cabe inteira no quadro a partir de {br(primeiro - T0)} s e não sai mais.' if primeiro is not None else 'A cabeça não chega a caber no quadro.') + f' Tudo parado no meio: {br(pausa_morta)} s.'
nota2 = f'Parada antes da parte: {br(parada_antes)} s; depois: {br(parada_depois)} s.'

# --- o gráfico: a velocidade de cada canal, cada um em relação ao seu pico ---------------------------
GW, GH, MG = 1500, 380, 60
g = Image.new('RGB', (GW + MG * 2, 110 + GH + 110 + 34 * len([m for m in trechos if PARTE == 'cabeca' or m['canal'].startswith('R-')]) + 140), FUNDO)
d = ImageDraw.Draw(g)
d.text((MG, 26), f'{ROTULO}{OPCAO} · A velocidade de cada parte do movimento', font=forte(30), fill=BRANCO)
x_de = lambda s: MG + (s - t[0]) / (t[-1] - t[0]) * GW
y_de = lambda r: 110 + GH - r * GH
d.rectangle((MG, 110, MG + GW, 110 + GH), outline=(48, 58, 54))
for s in np.arange(np.ceil((t[0] - T0) * 2) / 2, t[-1] - T0 + 1e-6, 0.5):
    d.line((x_de(s + T0), 110 + GH, x_de(s + T0), 110 + GH + 6), fill=CINZA)
    d.text((x_de(s + T0) - 12, 110 + GH + 10), br(s, 1), font=leve(16), fill=CINZA)
d.text((MG, 110 + GH + 34), 'segundos, a partir do começo da parte', font=leve(15), fill=CINZA)
for nome, v, cor in curvas_v:
    if PARTE == 'cabeca' or nome.startswith('R-'):      # nas mãos, o gráfico e a tabela mostram uma; a outra é medida igual
        d.line([(x_de(t[i]), y_de(v[i])) for i in range(len(t))], fill=cor, width=3)
na_tabela = [m for m in trechos if PARTE == 'cabeca' or m['canal'].startswith('R-')]
for m in na_tabela:
    for s in (m['comeca'], m['para']):
        d.line((x_de(s), 110 + GH - 14, x_de(s), 110 + GH), fill=m['cor'], width=3)
y = 110 + GH + 76
COLS = (500, 600, 700, 795, 885, 1020, 1345)
d.text((MG, y), 'Parte', font=forte(19), fill=CINZA)
for x, cab in zip(COLS, ('Quanto', 'Começa', 'Para', 'Dura', 'Pico', 'O pico cai a', 'Salto isolado')):
    d.text((MG + x, y), cab, font=forte(19), fill=CINZA)
for m in na_tabela:
    y += 34
    d.rectangle((MG, y + 8, MG + 22, y + 16), fill=m['cor'])
    d.text((MG + 34, y), m['rotulo'], font=leve(20), fill=BRANCO)
    quanto = f"{br(100 * m['total'], 0)} cm" if m['unidade'] == 'm' else f"{br(1000 * m['total'], 0)} mm" if m['unidade'] == 'mm' else f"{br(m['total'], 0)}°"
    pico = f"{br(100 * m['pico'], 0)} cm/s" if m['unidade'] == 'm' else f"{br(1000 * m['pico'], 0)} mm/s" if m['unidade'] == 'mm' else f"{br(m['pico'], 0)}°/s"
    for x, txt in zip(COLS, (quanto, f"{br(m['comeca'] - T0)} s", f"{br(m['para'] - T0)} s", f"{br(m['dura'])} s", pico,
                             f"{br(100 * m['pico_no_tempo'], 0)}% do tempo, {br(100 * m['pico_no_caminho'], 0)}% do caminho", f"{br(100 * m['maior_salto'], 0)}% do pico")):
        d.text((MG + x, y), txt, font=leve(20), fill=BRANCO)
y += 54
d.text((MG, y), ('PASSOU nos quatro itens da receita e no enquadramento.' if not reprovou else 'REPROVOU: ' + '; '.join(reprovou))[:175], font=forte(21), fill=VERDE if not reprovou else AMBAR)
d.text((MG, y + 34), nota, font=leve(19), fill=CINZA)
d.text((MG, y + 62), nota2 + (' A tabela e o gráfico mostram a mão da esquerda na tela; a outra faz o mesmo 0,125 s depois, e foi medida igual.' if PARTE != 'cabeca' else ''), font=leve(19), fill=CINZA)
g.save(os.path.join(PASTA, f'{NOME}-fluidez.png'))
for m in trechos:
    m.pop('cor')
json.dump(dict(parte=PARTE, trechos=trechos, reprovou=reprovou, parada_antes=round(parada_antes, 3), parada_depois=round(parada_depois, 3),
               cabe_desde=None if primeiro is None else round(primeiro - T0, 3), sai_de_novo=bool(sai_de_novo), no_rosto=no_rosto, pausa_morta=pausa_morta, vale=vale),
          open(os.path.join(PASTA, f'{NOME}-fluidez.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)

print('PASSOU' if not reprovou else 'REPROVOU', reprovou)
for m in trechos:
    print({k: m[k] for k in ('rotulo', 'total', 'pico', 'comeca', 'para', 'pico_no_tempo', 'pico_no_caminho', 'sai_a', 'chega_a', 'maior_salto')})
print(nota, nota2)
if SEM_VIDEO:
    sys.exit(0)

# --- o vídeo em barro: a câmera da cena, com a vista de perfil num canto -------------------------------
W, H, LW, LH = 1280, 720, 400, 225
saida = os.path.join(PASTA, f'movimento-{NOME}.mp4')
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(QPS), '-i', '-',
                       '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-movflags', '+faststart', saida], stdin=subprocess.PIPE)
tira = []
for i, c in enumerate(C):
    f = Image.open(os.path.join(PASTA, NOME, f"cena-{c['q']:04d}.png")).convert('RGB').resize((W, H), Image.LANCZOS)
    lado = Image.open(os.path.join(PASTA, NOME, f"lado-{c['q']:04d}.png")).convert('RGB').resize((LW, LH), Image.LANCZOS)
    ly = 24 if PARTE in ('maos', 'dedos') else H - LH - 24      # nas mãos o perfil vai para cima: embaixo ele taparia a mão que chega
    f.paste(lado, (W - LW - 24, ly))
    dd = ImageDraw.Draw(f)
    dd.rectangle((W - LW - 24, ly, W - 24, ly + LH), outline=(60, 72, 66))
    dd.text((W - LW - 16, ly + 4), PERFIL, font=leve(15), fill=CINZA)
    dd.text((28, 22), f'{ROTULO}{OPCAO} · em barro, sem luz nem névoa', font=forte(22), fill=BRANCO)
    dd.text((28, H - 46), f"{br(max(c['t'] - T0, 0.0), 1)} s", font=leve(22), fill=CINZA)
    ff.stdin.write(f.tobytes())
    if i % max(len(C) // 11, 1) == 0:
        tira.append(f.resize((426, 240), Image.LANCZOS))
ff.stdin.close()
assert ff.wait() == 0
tira = tira[:12]
folha = Image.new('RGB', (4 * 426 + 3 * 6, ((len(tira) + 3) // 4) * 246 - 6), FUNDO)
for i, q in enumerate(tira):
    folha.paste(q, ((i % 4) * 432, (i // 4) * 246))
folha.save(os.path.join(PASTA, f'movimento-{NOME}-tira.jpg'), quality=90)
