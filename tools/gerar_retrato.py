"""
Gera o retrato animado a partir do vídeo da cabeça girando.

Uso:
    python gerar_retrato.py VIDEO PASTA_DE_SAIDA

Saída na pasta:
    retrato-atlas.png / .webp   grade com os quadros usados, com transparência
    retrato-dados.js            textura embutida + roteiro do loop + medidas da cabeça,
                                lido pela página de teste (funciona abrindo o HTML direto)
    quadros.webp + retrato.json a mesma textura e os mesmos dados em arquivos separados,
                                como o site carrega (B2): gere direto em public/retrato
    profundidade.webp / .png    a profundidade de cada quadro, na mesma grade (metade do tamanho)

O que o script faz:
    1. Extrai o vídeo a FPS quadros por segundo, num recorte que vai do topo da cabeça
       até abaixo dos ombros.
    2. Recorta a silhueta de cada quadro.
    3. Coloca o recorte no meio de um quadro mais largo e estende os ombros para fora
       do vídeo, em curva, até os cantos de baixo. O trapézio e os ombros do vídeo ficam
       como estão; só o que estava fora da imagem é completado.
    4. Monta o roteiro do loop:
         MODO = 'vaivem': o vídeo inteiro em velocidade normal, e de trás para frente
                          quando chega ao fim.
         MODO = 'poses':  pausas de PAUSA_ALVO segundos em cada pose, ligadas pelos giros.
         MODO = 'original': um trecho do vídeo com os mesmos movimentos e tempos do
                          vídeo do site original (TRECHO), a 30 quadros por segundo,
                          tocado como lá: do fim para o começo e depois de volta.

Precisa de: ffmpeg (no PATH ou na variável FFMPEG) e os pacotes numpy, pillow,
opencv-python, rembg, onnxruntime. A profundidade usa o modelo em .venv-retrato/profundidade
(model_fp16.onnx de onnx-community/depth-anything-v2-small). O onnxruntime não tem versão para o Python 3.15:
use o ambiente .venv-retrato (Python 3.12), na raiz do projeto.
"""
import base64
import hashlib
import io
import json
import os
import subprocess
import sys
import tempfile

import cv2
import numpy as np
from PIL import Image, ImageFilter
from rembg import new_session, remove

# --- ajustes ----------------------------------------------------------------
MODO = 'original'         # 'vaivem', 'poses' ou 'original'
FPS = 30                  # quadros por segundo guardados (a página toca em velocidade real)
PAUSA_ALVO = 2.0          # só no modo 'poses'

# Só no modo 'original'. O vídeo do site original (/glitch-portrait.af, lido no
# navegador) tem 213 quadros a 30 por segundo (7,1 s): perfil para a esquerda
# olhando para baixo, a virada, de frente, a virada e o perfil para a direita
# (tempos medidos em material/referencia/gravacao-site-original.mp4). Cada par
# é (tempo no clipe, tempo no nosso vídeo); entre eles, o tempo é interpolado:
TRECHO = [
    (0.00, 13.25),  # perfil para a esquerda, parado (0,9 s)
    (0.90, 14.15),  # vira para a frente (0,75 s)
    (1.65, 14.95),  # de frente (3,55 s; o nosso tem 3,4 s)
    (5.20, 18.35),  # vira para a direita (1,1 s, devagar; na introdução ainda está
                    # em três-quartos até ~1,4 s depois do portão)
    (6.32, 19.45),  # perfil para a direita, parado (0,75 s)
    (7.07, 20.20),
]

# Recorte do vídeo (já em pé): toda a largura, de TOPO até TOPO + ALTURA.
# Vídeo novo (material/materiais_novos/Video correto.mov, 1970 x 3588): a cabeça
# ocupa no recorte a mesma fração que ocupava no vídeo antigo (1080 x 1920, TOPO
# 330, ALTURA 1400, LARGURA_TOTAL 2400).
TOPO = 937
ALTURA = 2437
# Largura final do quadro, em pixels do vídeo. O que passa da largura do vídeo
# é completado com os ombros estendidos (a mesma proporção do antigo).
LARGURA_TOTAL = round(ALTURA * 2400 / 1400)
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')

# A luz da cabeça, de 5 em 5% (do mais escuro ao mais claro), medida no
# retrato aprovado (o vídeo antigo, na mesma conta de luz da página). O vídeo
# novo é bem mais claro: cada quadro passa por uma curva que leva a luz da
# cabeça dele para esta, e o rosto fica no mesmo escuro de antes. None desliga.
LUZ_ALVO = [3, 14, 17, 20, 22, 25, 28, 31, 36, 41, 49, 62, 81, 98, 111, 126, 140, 153, 163, 174, 254]

# Profundidade (para a introdução do hero, como no original: o limiar desce do
# que está mais perto para o mais longe). 1 = mais perto. O modelo é o mesmo do
# gerador do autor (depth.fojcikdominik.com): Depth Anything V2 Small, fp16
# (onnx-community/depth-anything-v2-small, Apache 2.0), em .venv-retrato.
# Na cabeça vale o modelo; no corpo, como a câmera está baixa e o modelo põe o
# peito mais perto que o rosto, a profundidade cai a partir do pescoço e mais
# ainda na beirada, para seguir a ordem da gravação do original
# (material/referencia/intro_original_passos.png). Faixas medidas lá:
MODELO_PROFUNDIDADE = os.path.join(os.path.dirname(__file__), '..', '.venv-retrato', 'profundidade', 'model_fp16.onnx')
# Cada valor é o limiar no instante da gravação em que a parte aparece:
# brilho nasce 0,77 s; centro da cabeça 0,91 s; beirada 1,04 s; ombros
# 1,11–1,24 s; linha do ombro some 1,37 s.
PROF_CABECA = (0.90, 0.98)   # do mais longe ao mais perto da cabeça
# O corpo fica numa faixa estreita, para acender inteiro de uma vez (1,11 a
# 1,17 s) e aparecer junto (1,24 s); só a beirada fica para trás.
PROF_PESCOCO = 0.87          # o corpo começa aqui, no pescoço...
PROF_CORPO = 0.03            # ...e cai isto até o canto mais longe
PROF_BEIRADA = 0.09          # e mais isto na beirada (a linha do ombro some por último)
# No arquivo, só esta faixa ocupa os 8 bits (0 = fora da pessoa), para a
# cabeça não ficar em poucos degraus.
PROF_FAIXA = (0.6, 1.0)

TRABALHO = 512            # altura usada no recorte da silhueta
PROCESSO = 256            # altura usada para estender os ombros
LADO_Y = 192              # altura de cada quadro na textura final


def extrair(video, pasta, inicio=None, duracao=None):
    os.makedirs(pasta, exist_ok=True)
    filtro = f'fps={FPS},crop=iw:{ALTURA}:0:{TOPO},scale=-2:{TRABALHO}:flags=lanczos'
    trecho = ['-ss', str(inicio), '-t', str(duracao)] if inicio is not None else []
    subprocess.run([FFMPEG, '-v', 'error', '-y', *trecho, '-i', video, '-vf', filtro,
                    os.path.join(pasta, 'f_%04d.png')], check=True)
    nomes = sorted(n for n in os.listdir(pasta) if n.endswith('.png'))
    return [np.asarray(Image.open(os.path.join(pasta, n)).convert('RGB')) for n in nomes]


# --- roteiro ----------------------------------------------------------------
def miniatura(img):
    cinza = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
    return cv2.resize(cv2.GaussianBlur(cinza[: int(img.shape[0] * 0.8)], (0, 0), 4), (52, 64)).astype(np.float32)


def achar_giros(frames):
    mini = [miniatura(f) for f in frames]
    d = np.array([np.abs(mini[i + 1] - mini[i]).mean() for i in range(len(mini) - 1)])
    suave = np.convolve(d, np.ones(3) / 3, mode='same')
    base = np.median(suave)
    limite = base + (suave.max() - base) * 0.12
    giros, ini = [], None
    for i, v in enumerate(suave):
        if v > limite and ini is None:
            ini = i
        if v <= limite and ini is not None:
            if i - ini >= 4:
                giros.append((ini, i + 1))
            ini = None
    return giros


def roteiro_vaivem(n):
    """0, 1, ..., n-1, n-2, ..., 1 (e volta ao 0): ida e volta sem repetir as pontas."""
    return list(range(n)) + list(range(n - 2, 0, -1))


def roteiro_original(n):
    """n-1, ..., 0, 1, ..., n-2 (e volta ao n-1): como o original, que começa
    no último quadro e toca para trás."""
    return list(range(n - 1, -1, -1)) + list(range(1, n - 1))


def remapear(frames, inicio):
    """Os quadros do clipe (FPS por segundo) tirados dos quadros extraídos a
    partir de 'inicio' segundos, pelo mapa de tempos de TRECHO (o mais próximo)."""
    clipe, nosso = zip(*TRECHO)
    total = int(round(clipe[-1] * FPS)) + 1
    indices = [int(round((np.interp(j / FPS, clipe, nosso) - inicio) * FPS)) for j in range(total)]
    return [frames[min(max(i, 0), len(frames) - 1)] for i in indices]


def roteiro_poses(n, giros):
    p = int(round(PAUSA_ALVO * FPS))
    meia = max(1, p // 2)
    limites = [0] + [x for g in giros for x in g] + [n]
    pausas = [(limites[2 * k], limites[2 * k + 1]) for k in range(len(giros) + 1)]

    def pausa_meio(a, b):
        if b - a <= p:
            return list(range(a, b))
        return list(range(a, a + meia)) + list(range(b - (p - meia), b))

    def ida_e_volta(a, b):
        seq = list(range(a, b))
        while len(seq) < p:
            volta = seq[-2::-1] if len(seq) > 1 else seq
            seq = seq + volta[: p - len(seq)]
        return seq[:p]

    g1 = list(range(*giros[0]))
    roteiro = []
    for k in range(1, len(giros)):
        roteiro += pausa_meio(*pausas[k]) + list(range(*giros[k]))
    roteiro += ida_e_volta(*pausas[-1]) + g1[::-1]
    a, b = pausas[0]
    ida = list(range(b - 1, max(a, b - 1 - meia) - 1, -1))
    roteiro += ida + ida[-2::-1] + g1
    return roteiro


# --- silhueta -----------------------------------------------------------------
def so_a_pessoa(alfa):
    """Mantém só a maior região da silhueta e desfaz ligações finas com o fundo nos ombros."""
    m = (alfa > 0.5).astype(np.uint8)
    linha_ombro = int(alfa.shape[0] * 0.74)
    aberto = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    m[linha_ombro:] = aberto[linha_ombro:]
    n, rotulos, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    if n <= 1:
        return alfa
    maior = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    manter = cv2.dilate((rotulos == maior).astype(np.uint8), np.ones((3, 3), np.uint8))
    manter = cv2.GaussianBlur(manter.astype(np.float32), (0, 0), 1.2)
    return alfa * np.clip(manter, 0, 1)


def estender_ombros(rgb, alfa, borda_e, borda_d):
    """Completa os ombros fora do vídeo, em curva, até os cantos de baixo do quadro.

    Em cada lado: acha onde a camisa encosta na borda do vídeo e a inclinação do trapézio
    logo antes. A borda do ombro continua com essa inclinação e vai virando para baixo
    até chegar na vertical no canto inferior do quadro (uma curva de Bézier).
    A cor é a da camisa perto da borda, escurecendo um pouco para fora.
    """
    h, w = alfa.shape
    rgb = rgb.astype(np.float32)
    m = alfa > 0.5
    for lado in ('esquerdo', 'direito'):
        sinal = -1 if lado == 'esquerdo' else 1                # para onde é "fora"
        borda = borda_e if lado == 'esquerdo' else borda_d
        dentro = borda - sinal * 2
        canto = 0 if lado == 'esquerdo' else w - 1
        # Linha onde a camisa passa a encostar na borda (e continua encostando).
        coluna = m[:, dentro]
        r0 = None
        for r in range(int(h * 0.45), h - 10):
            if coluna[r: r + 10].all():
                r0 = r
                break
        if r0 is None:
            continue
        # Inclinação do trapézio: altura do contorno em colunas um pouco para dentro.
        alturas = []
        for dx in range(4, 31, 2):
            col = m[:, dentro - sinal * dx]
            rs = np.where(col[int(h * 0.4):])[0]
            if len(rs):
                alturas.append((dx, int(h * 0.4) + rs[0]))
        if len(alturas) >= 4:
            dxs, ys = np.array(alturas, dtype=np.float32).T
            inclinacao = max(0.15, -np.polyfit(dxs, ys, 1)[0])   # quanto desce por pixel para fora
        else:
            inclinacao = 0.3
        # Bézier: começa na borda do vídeo seguindo o trapézio e termina vertical no canto de baixo.
        p0 = np.array([borda, r0], np.float32)
        p2 = np.array([canto, h - 1], np.float32)
        y_ctrl = min(h - 1, r0 + inclinacao * abs(borda - canto))
        p1 = np.array([canto, y_ctrl], np.float32)
        ts = np.linspace(0, 1, 400)[:, None]
        curva = (1 - ts) ** 2 * p0 + 2 * (1 - ts) * ts * p1 + ts ** 2 * p2
        x_da_linha = np.interp(np.arange(r0, h), curva[:, 1], curva[:, 0])
        # Cor da camisa perto da borda (mediana, para não criar listras).
        faixa = rgb[r0:, min(dentro, dentro - sinal * 10): max(dentro, dentro - sinal * 10) + 1]
        faixa_m = m[r0:, min(dentro, dentro - sinal * 10): max(dentro, dentro - sinal * 10) + 1]
        cor = np.median(faixa[faixa_m], axis=0) if faixa_m.any() else np.array([20, 20, 25], np.float32)
        for k, r in enumerate(range(r0, h)):
            x_fim = int(round(x_da_linha[k]))
            # Começa 2 pixels para dentro do vídeo, para cobrir a emenda da borda.
            if lado == 'esquerdo':
                xs = np.arange(max(0, x_fim), borda + 3)
                dist = (xs - x_fim) / max(1, borda + 2 - x_fim)
            else:
                xs = np.arange(borda - 2, min(w - 1, x_fim) + 1)
                dist = (x_fim - xs) / max(1, x_fim - borda + 2)
            sombra = 0.7 + 0.3 * np.clip(dist, 0, 1)
            alfa[r, xs] = 1.0
            rgb[r, xs] = cor[None, :] * sombra[:, None]
    alfa = cv2.GaussianBlur(alfa, (0, 0), 0.8)
    return rgb.clip(0, 255).astype(np.uint8), alfa


def bordas(mascara):
    h = mascara.shape[0]
    esq = np.full(h, -1)
    dir_ = np.full(h, -1)
    for r in range(h):
        xs = np.where(mascara[r])[0]
        if len(xs):
            esq[r], dir_[r] = xs.min(), xs.max()
    return esq, dir_


def pescoco(mascara):
    """Linha mais estreita entre o queixo e os ombros."""
    esq, dir_ = bordas(mascara)
    h = mascara.shape[0]
    melhor = None
    for r in range(int(h * 0.5), int(h * 0.78)):
        if esq[r] < 0:
            continue
        largura = dir_[r] - esq[r]
        if melhor is None or largura < melhor[0]:
            melhor = (largura, r)
    return melhor[1]


# --- principal ------------------------------------------------------------------
def profundidade_do_modelo(frames, usados, tamanho, cache):
    """A profundidade crua do modelo (maior = mais perto) de cada quadro usado,
    no tamanho (largura, altura) dado, suavizada com os quadros vizinhos para
    não tremer. Fica guardada em cache, como as silhuetas."""
    if os.path.exists(cache):
        guardadas = dict(np.load(cache))
        if all(str(i) in guardadas for i in usados):
            return {i: guardadas[str(i)] for i in usados}
    import onnxruntime as ort
    sessao = ort.InferenceSession(MODELO_PROFUNDIDADE, providers=['CPUExecutionProvider'])
    entrada = sessao.get_inputs()[0].name
    cruas = {}
    print('calculando a profundidade de', len(usados), 'quadros...')
    for i in usados:
        img = Image.fromarray(frames[i])
        largura = round(img.width * 518 / img.height / 14) * 14
        x = np.asarray(img.resize((largura, 518), Image.BICUBIC), np.float32) / 255
        x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)[None].astype(np.float32)
        d = sessao.run(None, {entrada: x})[0][0].astype(np.float32)
        cruas[i] = cv2.resize(d, tamanho, interpolation=cv2.INTER_AREA)
    suaves = {i: np.mean([cruas[j] for j in (i - 1, i, i + 1) if j in cruas], axis=0) for i in usados}
    np.savez_compressed(cache, **{str(i): v for i, v in suaves.items()})
    return suaves


def igualar_luz(atlas, cabeca):
    """Leva a luz da cabeça (onde há pessoa, entre o topo e o pescoço de cada
    quadro) para LUZ_ALVO. A mesma curva vale para os três canais e para o
    quadro inteiro, então os ombros escurecem junto."""
    a = np.asarray(atlas).astype(np.float32)
    luz = a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
    linha = (np.arange(a.shape[0]) % LADO_Y) / LADO_Y
    na_cabeca = (linha >= cabeca['centroY'] - cabeca['altura'] / 2) & (linha <= cabeca['centroY'] + cabeca['altura'] / 2)
    pessoa = (a[..., 3] >= 128) & na_cabeca[:, None]
    de = np.percentile(luz[pessoa], np.linspace(0, 100, len(LUZ_ALVO)))
    de = np.maximum.accumulate(de + np.arange(len(de)) * 1e-3)  # crescente, para a interpolação
    de[0], de[-1] = min(de[0], 0), max(de[-1], 255)
    alvo = np.array(LUZ_ALVO, np.float32)
    alvo[0], alvo[-1] = min(alvo[0], 0), max(alvo[-1], 255)
    a[..., :3] = np.interp(a[..., :3], de, alvo)
    print('luz da cabeça igualada: mediana', round(float(np.median(luz[pessoa]))), '->', LUZ_ALVO[len(LUZ_ALVO) // 2])
    return Image.fromarray(a.round().clip(0, 255).astype(np.uint8), 'RGBA')


def principal(video, saida):
    os.makedirs(saida, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        print('extraindo o vídeo a', FPS, 'quadros por segundo...')
        if MODO == 'original':
            inicio = TRECHO[0][1] - 0.5
            frames = extrair(video, os.path.join(tmp, 'q'), inicio, TRECHO[-1][1] - inicio + 0.5)
            frames = remapear(frames, inicio)
        else:
            frames = extrair(video, os.path.join(tmp, 'q'))
    n = len(frames)
    if MODO == 'original':
        roteiro = roteiro_original(n)
    elif MODO == 'poses':
        giros = achar_giros(frames)
        roteiro = roteiro_poses(n, giros)
    else:
        roteiro = roteiro_vaivem(n)
    usados = sorted(set(roteiro))
    print(f'{n} quadros; roteiro com {len(roteiro)} passos ({len(roteiro) / FPS:.1f} s), {len(usados)} quadros diferentes')

    # Medidas do quadro final, na resolução de processamento.
    h = PROCESSO
    w_video = int(round(frames[0].shape[1] / frames[0].shape[0] * h))
    w = int(round(LARGURA_TOTAL / ALTURA * h))
    borda_e = (w - w_video) // 2
    borda_d = borda_e + w_video - 1
    lado_x = int(round(LADO_Y * w / h))

    # O recorte da silhueta é a parte demorada: fica guardado numa pasta temporária,
    # e rodar o script de novo com o mesmo vídeo só refaz o resto.
    estado = os.stat(video)
    chave = f'{os.path.basename(video)}-{estado.st_size}-{int(estado.st_mtime)}-{FPS}-{TOPO}-{ALTURA}-{h}-{MODO}'
    if MODO == 'original':
        chave += repr(TRECHO)
    cache = os.path.join(tempfile.gettempdir(), 'retrato-silhuetas-' + hashlib.md5(chave.encode()).hexdigest()[:12] + '.npz')
    alfas_video = dict(np.load(cache)) if os.path.exists(cache) else {}
    faltam = [i for i in usados if str(i) not in alfas_video]
    if faltam:
        print('recortando a silhueta de', len(faltam), 'quadros...')
        sessao = new_session('u2net_human_seg')
        for i in faltam:
            alfa = remove(Image.fromarray(frames[i]), session=sessao, only_mask=True)
            alfa = alfa.convert('L').filter(ImageFilter.GaussianBlur(1.2))
            alfas_video[str(i)] = np.asarray(alfa.resize((w_video, h), Image.LANCZOS), dtype=np.uint8)
        np.savez_compressed(cache, **alfas_video)
    # --- ombros parados ---------------------------------------------------------
    # O recorte do fundo escuro varia de um quadro para o outro e faz o contorno dos
    # ombros tremer. Como o corpo não se mexe no vídeo, ombros e extensão usam a mediana
    # de todos os quadros; só a cabeça e o pescoço seguem cada quadro.
    alfas = {i: so_a_pessoa(alfas_video[str(i)].astype(np.float32) / 255) for i in usados}
    rgbs = {i: np.asarray(Image.fromarray(frames[i]).resize((w_video, h), Image.LANCZOS)).astype(np.float32)
            for i in usados}
    medidas = []
    for i in usados:
        m = alfas[i] > 0.5
        r = pescoco(m)
        esq, dir_ = bordas(m)
        medidas.append((r, (dir_[r] - esq[r]) / 2, (dir_[r] + esq[r]) / 2))
    r_pesc, meia, cx = np.median(np.array(medidas, dtype=np.float32), axis=0)

    def degrau(a, b, v):
        t = np.clip((v - a) / (b - a), 0, 1)
        return t * t * (3 - 2 * t)
    ys = np.arange(h, dtype=np.float32)[:, None]
    xs = np.arange(w_video, dtype=np.float32)[None, :]
    lados = degrau(meia + 6, meia + 22, np.abs(xs - cx))      # fora da coluna do pescoço
    abaixo = degrau(r_pesc - 6, r_pesc + 10, ys)              # abaixo da linha do pescoço
    fundo = degrau(r_pesc + 24, r_pesc + 48, ys)              # bem abaixo: tudo parado
    peso = abaixo * np.maximum(lados, fundo)                  # 1 = parado, 0 = segue o quadro

    alfa_parado = np.median(np.stack([alfas[i] for i in usados]), axis=0)
    rgb_parado = np.median(np.stack([rgbs[i] for i in usados]), axis=0)
    base_rgb = np.zeros((h, w, 3), np.uint8)
    base_alfa = np.zeros((h, w), np.float32)
    base_rgb[:, borda_e: borda_d + 1] = rgb_parado.clip(0, 255).astype(np.uint8)
    base_alfa[:, borda_e: borda_d + 1] = alfa_parado
    base_rgb, base_alfa = estender_ombros(base_rgb, base_alfa, borda_e, borda_d)
    # Valores do corpo parado já com a emenda da extensão coberta.
    rgb_parado = base_rgb[:, borda_e: borda_d + 1].astype(np.float32)
    alfa_parado = base_alfa[:, borda_e: borda_d + 1]

    quadros = {}
    for i in usados:
        a = alfas[i] * (1 - peso) + alfa_parado * peso
        c = rgbs[i] * (1 - peso[..., None]) + rgb_parado * peso[..., None]
        rgb = base_rgb.copy()
        alf = base_alfa.copy()
        rgb[:, borda_e: borda_d + 1] = c.clip(0, 255).astype(np.uint8)
        alf[:, borda_e: borda_d + 1] = a
        quadros[i] = (rgb, alf)

    colunas = int(np.ceil(np.sqrt(len(usados) * LADO_Y / lado_x)))
    linhas = int(np.ceil(len(usados) / colunas))
    atlas = Image.new('RGBA', (lado_x * colunas, LADO_Y * linhas), (0, 0, 0, 0))
    posicao, topos, pescocos, centros = {}, [], [], []
    for k, i in enumerate(usados):
        rgb, a = quadros[i]
        rgba = Image.fromarray(np.dstack([rgb, (a * 255).clip(0, 255).astype(np.uint8)]), 'RGBA')
        atlas.paste(rgba.resize((lado_x, LADO_Y), Image.LANCZOS), ((k % colunas) * lado_x, (k // colunas) * LADO_Y))
        posicao[i] = k
        m = a > 0.5
        topo = np.where(m.any(axis=1))[0].min()
        pesc = pescoco(m[:, borda_e: borda_d + 1])
        ys, xs = np.where(m[:pesc])
        topos.append(topo)
        pescocos.append(pesc)
        centros.append(xs.mean())

    topo, pesc, centro_x = np.median(topos), np.median(pescocos), np.median(centros)
    cabeca = {
        'centroX': round(float(centro_x / w), 4),
        'centroY': round(float((topo + pesc) / 2 / h), 4),
        'altura': round(float((pesc - topo) / h), 4),
    }
    print('cabeça (fração do quadro):', cabeca, '| quadro na textura:', lado_x, 'x', LADO_Y)
    if LUZ_ALVO:
        atlas = igualar_luz(atlas, cabeca)

    # --- profundidade ---------------------------------------------------------------
    # Mesma grade do atlas, na metade do tamanho (a introdução lê por bloco).
    cruas = profundidade_do_modelo(frames, usados, (w_video, h), cache.replace('retrato-silhuetas-', 'retrato-profundidade-'))
    na_cabeca = np.arange(h)[:, None] < r_pesc
    valores = np.concatenate([cruas[i][(alfas[i] > 0.5) & na_cabeca] for i in usados])
    perto_lo, perto_hi = np.percentile(valores, [1, 99])
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    cx_quadro = cx + borda_e
    alcance = np.hypot(max(cx_quadro, w - cx_quadro), h - r_pesc)
    afastar = np.clip(np.hypot(X - cx_quadro, Y - r_pesc) / alcance, 0, 1)
    abaixo_pesc = degrau(r_pesc - 6, r_pesc + 10, Y)
    beirada_px = 4 * h / 83  # 4 blocos do site (o quadro tem 83 blocos de altura, analise.js)
    lado_px, lado_py = lado_x // 2, LADO_Y // 2
    prof_atlas = Image.new('L', (lado_px * colunas, lado_py * linhas), 0)
    for k, i in enumerate(usados):
        _, a = quadros[i]
        cab = PROF_CABECA[0] + (PROF_CABECA[1] - PROF_CABECA[0]) * np.clip((cruas[i] - perto_lo) / (perto_hi - perto_lo), 0, 1)
        dentro = cv2.distanceTransform((a > 0.5).astype(np.uint8), cv2.DIST_L2, 3)
        corpo = PROF_PESCOCO - PROF_CORPO * afastar - PROF_BEIRADA * (1 - np.clip(dentro / beirada_px, 0, 1)) ** 2
        d = corpo.copy()
        d[:, borda_e: borda_d + 1] = cab * (1 - abaixo_pesc[:, :1]) + corpo[:, borda_e: borda_d + 1] * abaixo_pesc[:, :1]
        cod = 1 + (d - PROF_FAIXA[0]) / (PROF_FAIXA[1] - PROF_FAIXA[0]) * 254
        cod = np.where(a > 0.02, cod, 0)
        img = Image.fromarray(cod.round().clip(0, 255).astype(np.uint8), 'L')
        prof_atlas.paste(img.resize((lado_px, lado_py), Image.BILINEAR), ((k % colunas) * lado_px, (k // colunas) * lado_py))
    prof_atlas.save(os.path.join(saida, 'profundidade.png'), optimize=True)
    with open(os.path.join(saida, 'profundidade.webp'), 'wb') as f:
        b = io.BytesIO()
        prof_atlas.convert('RGB').save(b, 'WEBP', lossless=True, method=6)
        f.write(b.getvalue())

    atlas.save(os.path.join(saida, 'retrato-atlas.png'), optimize=True)
    buf = io.BytesIO()
    atlas.save(buf, 'WEBP', quality=90, method=6)
    with open(os.path.join(saida, 'retrato-atlas.webp'), 'wb') as f:
        f.write(buf.getvalue())

    dados = {
        'ladoX': lado_x,
        'ladoY': LADO_Y,
        'colunas': colunas,
        'total': len(usados),
        'fps': FPS,
        'roteiro': [posicao[i] for i in roteiro],
        'cabeca': cabeca,
        # profundidade.webp: a mesma grade, com quadros deste tamanho (1 = mais perto).
        # Valor v do arquivo: 0 = fora; senão faixa[0] + (v − 1) / 254 · (faixa[1] − faixa[0]).
        'profundidade': {'ladoX': lado_px, 'ladoY': lado_py, 'faixa': list(PROF_FAIXA)},
    }
    with open(os.path.join(saida, 'quadros.webp'), 'wb') as f:
        f.write(buf.getvalue())
    with open(os.path.join(saida, 'retrato.json'), 'w', encoding='utf-8') as f:
        json.dump(dados, f, separators=(',', ':'))
    with open(os.path.join(saida, 'retrato-dados.js'), 'w', encoding='utf-8') as f:
        f.write('// Retrato animado: textura, roteiro do loop e medidas da cabeça.\n')
        f.write('// Gerado por tools/gerar_retrato.py. Não edite à mão.\n')
        f.write('window.RETRATO = ' + json.dumps(dados, separators=(',', ':')) + ';\n')
        f.write('window.RETRATO.atlas = "data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode() + '";\n')
    print('pronto:', len(usados), 'quadros em', saida)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    principal(sys.argv[1], sys.argv[2])
