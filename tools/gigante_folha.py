# A folha das poses do gigante (docs/portfolio/pilulas/Plano das pílulas.md, PL3): junta os passes de
# tools/gigante_poses.py na textura C (a varredura) e monta uma folha com as poses lado a lado.
#
# Rodar (no ambiente do retrato):
#   .venv-retrato/Scripts/python.exe -I tools/gigante_folha.py [pasta das poses]
# Escreve na mesma pasta (material/pilulas/poses/, fora do Git): uma imagem por pose e poses.jpg.
#
# A varredura daqui é a régua da que o site vai desenhar: uma linha a cada 6 px, que sobe com a
# proximidade e engrossa com a luz. As pílulas não entram nela.
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'material', 'pilulas', 'poses')
poses = json.load(open(f'{P}/poses.json')) if os.path.exists(f'{P}/poses.json') else {}
W, H = 1920, 1080
VAZIO = np.array([0.014, 0.020, 0.019], np.float32)
FRIO = np.array([0.90, 0.97, 1.0], np.float32)
VERDE = np.array([0.36, 1.0, 0.50], np.float32)
OCULOS_DE_LEVE, ROSTO_QUASE_NADA = 0.62, 0.16  # a luz dos óculos e a do rosto na cabeça baixa
VERMELHA = np.array([0xC8, 0x10, 0x2E], np.float32) / 255
AZUL = np.array([0x1F, 0x4F, 0xD8], np.float32) / 255
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)


def degrau(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def no_tamanho(a):
    """Um passe renderizado menor (os quadros do gesto em movimento) volta ao tamanho da cena."""
    return a if a.shape[:2] == (H, W) else cv2.resize(a, (W, H), interpolation=cv2.INTER_LINEAR)


def subir(a, dy):
    """Desloca um passe para cima (dy em pontos da tela; negativo desce): é como a respiração entra na prévia."""
    if not dy:
        return a
    return cv2.warpAffine(a, np.float32([[1, 0, 0], [0, 1, -dy]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def subir_maos(a, dys):
    """O mesmo, com um deslocamento para cada mão (a da esquerda da tela e a da direita)."""
    if not dys or not (dys[0] or dys[1]):
        return a
    fora = np.empty_like(a)
    fora[:, :W // 2], fora[:, W // 2:] = subir(a, dys[0])[:, :W // 2], subir(a, dys[1])[:, W // 2:]
    return fora


def ler_cor(nome):
    return no_tamanho(np.asarray(Image.open(f'{P}/{nome}.png').convert('RGBA')).astype(np.float32) / 255)


def ler_luz(nome):
    c = ler_cor(nome)
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722, c[..., 3]


def ler(nome):
    luz, alfa = ler_luz(nome)
    p = no_tamanho(cv2.imread(f'{P}/{nome}-prof.png', cv2.IMREAD_UNCHANGED).astype(np.float32) / 65535)
    return luz, alfa, (p[..., 2] if p.ndim == 3 else p)


def igualar(luz, alfa, alvo, percentil):
    return luz * (alvo / max(float(np.percentile(luz[alfa > 0.9], percentil)), 1e-3))


def varredura(c, relevo, passo=6, sobe=34):
    fase = ((YY - relevo * sobe) % passo) / passo
    meia = np.clip(c * 1.7, 0, 1) ** 0.8 * 0.46
    linha = np.clip((meia - np.abs(fase - 0.5)) * passo + 0.5, 0, 1)
    return linha * (0.22 + 0.78 * np.clip(c * 1.35, 0, 1)) * (c > 0.006)


def bolha(cx, cy, raio):
    return np.exp(-(((XX - cx) ** 2 + (YY - cy) ** 2) / (raio * raio)))


def acabar(rgb, grao=0.018):
    rgb = rgb * (1 - 0.35 * np.clip(np.hypot((XX - W / 2) / (W * 0.62), (YY - H / 2) / (H * 0.62)), 0, 1) ** 2)[..., None]
    rgb += np.random.default_rng(7).normal(0, grao, (H, W, 1)).astype(np.float32) * (0.35 + rgb.mean(-1, keepdims=True))
    return (np.clip(rgb, 0, 1) * 255).astype(np.uint8)


def compor(nome, info):
    """Uma pose na varredura. O diagnóstico das mãos (material/pilulas/provas/diag_folha.py) usa
    chaves a mais de info, todas opcionais: cabeca_de, maos_de e pilulas_de (o nome da pose de
    onde ler aquele passe), maos_ganho (a luz das mãos; 1 = inteira), maos_alvo e maos_percentil
    (como a luz delas é igualada), pilulas_ganho, maos_mistura (uma lista de (pose, peso): duas
    mãos na mesma forma, uma passando para a outra) e brilho_de com brilho_ganho (o passe das
    mãos só com a luz das pílulas: tinge a mão onde essa luz alcança, mesmo com a pílula escondida)
    e dentro_px com dentro_ganho (onde a pílula está dentro da mão fechada: um brilho fraco que
    atravessa os dedos). A entrada inteira (diag_entrada_folha.py) usa ainda cabeca_dy e maos_dy (a
    respiração: quanto a cabeça e cada mão sobem, em pontos), brasa_ganho (o brilho da brasa) e
    brasa_escala (o tamanho dela e do que ela ilumina, que encolhe quando a lente se afasta),
    cabeca_revela ((quanto de 0 a 1, x, y): a luz do rosto nasce nesse ponto, a lente, e se espalha
    dali, deixando a boca por último), maos_nevoa (a névoa: o que
    está longe some e o que chega perto aparece), maos_pulso_tela (o punho em pé: o pulso some no
    escuro pelo lugar dele na tela, e não por ser o que está mais longe), pilulas_dy, pilulas_sombra e pilulas_linhas (a
    pílula como objeto: anda com atraso em relação à mão, faz sombra na palma e leva um pouco das
    linhas da imagem) e _sai (um dicionário que recebe o que foi desenhado, para a poeira saber
    o que fica na frente dela)."""
    dyc, dym = info.get('cabeca_dy', 0.0), info.get('maos_dy')
    luz_h, a_h, p_h = (subir(x, dyc) for x in ler(f"{info.get('cabeca_de', nome)}-cabeca"))
    cx, cy = info['cabeca_px']
    cy -= dyc
    esc_b = info.get('brasa_escala', 1.0)
    R = info['cabeca_alto_px']
    em_volta = np.hypot((XX - cx) / (R * 0.64), (YY - cy) / (R * 0.93))
    a_hc = a_h * np.where(YY < cy, 1.0, 1 - degrau(0.795, 0.885, em_volta))  # some logo abaixo do queixo
    da_brasa = 'brasa_px' in info
    if da_brasa:
        # Só a brasa ilumina. O que importa é os óculos aparecerem de leve; do rosto, quase nada:
        # aceso, ele parecia sorrir (correção do Braga, 2026-12-20).
        bx, by = info['brasa_px']
        by -= dyc
        luz_o, a_o, p_o = (subir(x, dyc) for x in ler(f'{nome}-oculos'))
        ganho = OCULOS_DE_LEVE / max(float(np.percentile(luz_o[a_o > 0.9], 99.5)), 1e-3)
        rosto = np.minimum(luz_h * ganho, 1.0) * a_hc * ROSTO_QUASE_NADA * bolha(bx, by, 190 * esc_b)
        oculos = np.minimum(luz_o * ganho, 1.0) * (0.02 + 0.98 * bolha(bx, by, 430 * esc_b))
        cinza = rosto * (1 - a_o) + oculos * a_o
        p_h = p_h * (1 - a_o) + p_o * a_o
        a_hc = np.maximum(a_hc * bolha(bx, by, 260 * esc_b), a_o)
    else:
        cinza = igualar(luz_h, a_h, 0.80, 98) * 0.62 * a_hc
        if 'cabeca_revela' in info:
            quanto, rx, ry = info['cabeca_revela']
            ry -= dyc
            longe_da_lente = np.hypot(XX - rx, (YY - ry) * np.where(YY > ry, 1.7, 1.0)) / R   # para baixo custa mais: a boca fica por último
            cinza = cinza * (1 - degrau(quanto * 1.95 - 0.55, quanto * 1.95, longe_da_lente))
    relevo = p_h * a_hc
    presenca = a_hc
    a_maos = 0.0
    if info['maos']:
        alvo_m = info.get('maos_alvo', 0.60 if info['pilulas'] else 0.46)
        nev, limpas = info.get('maos_nevoa'), [1.0]

        def pronta(de):
            luz_m, a_m, p_m = (subir_maos(x, dym) for x in ler(f'{de}-maos'))
            fundo = float(np.percentile(p_m[a_m > 0.9], 2))
            no_pulso = degrau(fundo + 0.006, fundo + 0.050, p_m)  # o pulso, a parte mais longe, some no escuro
            borda = degrau(fundo, fundo + 0.030, p_m)
            pt = info.get('maos_pulso_tela')
            if pt:  # o punho em pé: o pulso não é o que está mais longe, é o que está embaixo na tela
                meio_x = sum(w[0] for w, _ in pt['maos']) / len(pt['maos'])
                t = np.zeros_like(p_m)
                for (wx, wy), (kx, ky) in pt['maos']:
                    deste_lado = (XX < meio_x) if wx < meio_x else (XX >= meio_x)
                    t = np.where(deste_lado, ((XX - wx) * (kx - wx) + (YY - wy) * (ky - wy)) / max((kx - wx) ** 2 + (ky - wy) ** 2, 1.0), t)
                q = pt['quanto']
                no_pulso = no_pulso * (1 - q) + degrau(-0.35, 0.35, t) * q
                borda = borda * (1 - q) + degrau(-0.80, -0.30, t) * q
            luz_m = np.minimum(igualar(luz_m, a_m, alvo_m, info.get('maos_percentil', 90)), 1.0) * (0.05 + 0.95 * no_pulso) * info.get('maos_ganho', 1.0)
            limpa = 1.0
            if nev:
                longe_dela = nev['perto'] + (1 - p_m) * (nev['longe'] - nev['perto']) + nev.get('ruido', 0.0)
                limpa = 1 - degrau(nev['d0'], nev['d1'], longe_dela)
                limpas[0] = limpa
            return luz_m * limpa, a_m * borda * limpa, p_m, a_m * no_pulso ** 1.3 * limpa

        partes = info.get('maos_mistura') or [(info.get('maos_de', nome), 1.0)]
        if len(partes) == 1:
            luz_m, a_mc, p_m, pres_m = pronta(partes[0][0])
        else:  # cada mão é preparada inteira, e só então as duas se misturam: assim a passagem não dá salto
            prontas = [(pronta(de), peso) for de, peso in partes]
            a_mc = sum(q[1] * w for q, w in prontas)
            luz_m = sum(q[0] * q[1] * w for q, w in prontas) / np.maximum(a_mc, 1e-4)
            p_m = sum(q[2] * q[1] * w for q, w in prontas) / np.maximum(a_mc, 1e-4)
            pres_m = sum(q[3] * w for q, w in prontas)
        cinza = cinza * (1 - a_mc) + luz_m * a_mc
        relevo = relevo * (1 - a_mc) + p_m * a_mc
        presenca = np.maximum(a_hc * (1 - a_mc), pres_m)
        a_maos = a_mc
    c = varredura(cinza, relevo) * np.clip(presenca, 0, 1)
    cor = np.zeros((H, W, 3), np.float32)
    if info['pilulas']:
        pil = subir_maos(ler_cor(f"{info.get('pilulas_de', nome)}-pilulas"), info.get('pilulas_dy', dym))
        a = pil[..., 3]
        g_p = info.get('pilulas_ganho', 1.0)
        sombra = info.get('pilulas_sombra')
        if sombra:  # a sombra da pílula na palma: afasta-se dela e amolece quando a pílula sobe
            for k, lado in enumerate((XX < W / 2, XX >= W / 2)):
                mancha = cv2.GaussianBlur(subir(a * lado, -sombra[0][k]), (0, 0), 6 + 0.10 * sombra[0][k])
                c = c * (1 - sombra[1] * np.clip(mancha * 1.7, 0, 1))
        for tom, lado in ((VERMELHA, XX < W / 2), (AZUL, XX >= W / 2)):
            al = a * lado
            halo = cv2.GaussianBlur(al, (0, 0), 52) * 2.4 + cv2.GaussianBlur(al, (0, 0), 16) * 0.45
            cor += (halo * (0.03 + 1.2 * c * (1 - a)))[..., None] * tom * g_p
        c = c * (1 - a)
        cor_p = pil[..., :3]
        if info.get('pilulas_linhas'):
            fase_p = ((YY - relevo * 34) % 6) / 6
            cor_p = cor_p * (1 - info['pilulas_linhas'] * (np.abs(fase_p - 0.5) >= 0.31))[..., None]
        cor += cor_p * a[..., None] * 1.12 * g_p
    if info.get('dentro_px'):
        for k, (tom, (px, py)) in enumerate(zip((VERMELHA, AZUL), info['dentro_px'])):
            dentro = bolha(px, py - (dym[k] if dym else 0.0), info.get('dentro_raio', 70)) * a_maos * info.get('dentro_ganho', 1.0)
            cor += (dentro * (0.05 + 0.9 * c))[..., None] * tom
    if info.get('brilho_de'):
        luz_b, a_b = (subir_maos(x, dym) for x in ler_luz(f"{info['brilho_de']}-maos"))
        b = np.clip(luz_b * a_b * info.get('brilho_ganho', 1.0), 0, 1) * (limpas[0] if info['maos'] else 1.0)
        for tom, lado in ((VERMELHA, XX < W / 2), (AZUL, XX >= W / 2)):
            bl = b * lado
            cor += (bl * (0.10 + 1.1 * c) + cv2.GaussianBlur(bl, (0, 0), 10) * 0.12)[..., None] * tom
    if da_brasa:  # só a brasa ilumina: as linhas saem verdes, e ela aparece
        bx, by = info['brasa_px']
        rgb = VAZIO + c[..., None] * (VERDE * 0.85 + 0.15)
        rgb += (bolha(bx, by, 11 * esc_b) * 1.9 + bolha(bx, by, 48 * esc_b) * 0.36 + bolha(bx, by, 210 * esc_b) * 0.06)[..., None] * VERDE * info.get('brasa_ganho', 1.0)
    else:
        rgb = VAZIO + c[..., None] * FRIO + cor
    if '_sai' in info:
        info['_sai'].update(presenca=np.clip(presenca, 0, 1), relevo=relevo)
    return acabar(rgb)


if __name__ == '__main__':
    quadros, estudos = [], []
    for nome, info in poses.items():
        q = compor(nome, info)
        Image.fromarray(q).save(f'{P}/{nome}.jpg', quality=93)
        (estudos if info.get('estudo') else quadros).append((info['titulo'], q, nome))

    forte = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 30)
    pe = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 20)
    LW, LH, MG, TT, G = 960, 540, 40, 58, 16
    f = Image.new('RGB', (MG * 2 + LW * 2 + G, MG + 2 * (LH + TT) + 44), (15, 21, 19))
    dr = ImageDraw.Draw(f)
    for i, (titulo, q, _) in enumerate(quadros):
        x, y = MG + (i % 2) * (LW + G), MG - 12 + (i // 2) * (LH + TT)
        dr.text((x, y), f'{i + 1} · {titulo}', font=forte, fill=(255, 255, 255))
        f.paste(Image.fromarray(q).resize((LW, LH), Image.LANCZOS), (x, y + TT - 14))
    dr.text((MG, MG - 12 + 2 * (LH + TT) + 2), 'Poses paradas do gigante, com os ossos. Cabeça e mãos do Blender Studio (CC0); óculos, cabelo, pílulas e esqueleto nossos. Nada aqui se mexe ainda.', font=pe, fill=(120, 136, 130))
    f.save(f'{P}/poses.jpg', quality=90)
    if estudos:  # as formas de as mãos chegarem fechadas, lado a lado: na cena e de perto, sem textura
        opcoes = [next(x for x in quadros if x[2] == 'fechadas'), *estudos]
        rotulos = ['A · O punho de costas', 'B · O punho de palma para cima', 'C', 'D']
        CW = 900
        CH = round(CW * 9 / 16)
        DH = 390
        g2 = Image.new('RGB', (MG * 2 + len(opcoes) * CW + (len(opcoes) - 1) * G, MG + TT + CH + G + DH + 44), (15, 21, 19))
        d2 = ImageDraw.Draw(g2)
        for i, (titulo, q, nome) in enumerate(opcoes):
            x = MG + i * (CW + G)
            d2.text((x, MG - 12), rotulos[i], font=forte, fill=(255, 255, 255))
            g2.paste(Image.fromarray(q).resize((CW, CH), Image.LANCZOS), (x, MG + TT - 14))
            barro = Image.new('RGBA', (W, H), (26, 32, 30, 255))
            barro.alpha_composite(Image.open(f'{P}/{nome}-maos.png').convert('RGBA'))
            rec = barro.convert('RGB').crop((330, 500, 1590, 1046))
            g2.paste(rec.resize((CW, DH), Image.LANCZOS), (x, MG + TT - 14 + CH + G))
        d2.text((MG, MG + TT - 14 + CH + G + DH + 10), 'Como as mãos chegam fechadas, já com as técnicas tiradas dos modelos de referência: em cima, na cena; embaixo, as mesmas mãos de perto, sem textura.', font=pe, fill=(120, 136, 130))
        g2.save(f'{P}/maos-fechadas-opcoes.jpg', quality=90)
    hsv = cv2.cvtColor(cv2.cvtColor(quadros[-1][1], cv2.COLOR_RGB2BGR), cv2.COLOR_BGR2HSV).astype(int)
    g = hsv[..., 0] * 2
    fo = (hsv[..., 1] > 90) & (hsv[..., 2] > 50)
    print('feito', f.size, '| roxo na oferta:', int((fo & (g >= 262) & (g <= 325)).sum()), 'de', W * H)
