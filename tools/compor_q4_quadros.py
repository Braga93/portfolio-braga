"""Q4 refeita, etapa 3: monta o quadro-chave sobre a captura do site.

Entra a captura do site no mesmo ponto da rolagem (contexto/capturas/ctx-XXXX.png,
de capturar_contexto.py) e o render das silhuetas com uma cor por clone
(tools/ultima_luz_q4_quadros.py). Sai a imagem para olhar: a cidade escurece
conforme as mãos tomam a luz, a luz dele vira névoa e raios que as mãos cortam,
e as mãos ficam pretas com o fio verde na borda que olha para ele (a receita da
Q1, tools/ultima_luz_q1_montar.py, sem os passes do Blender: tudo na tela).

  python3 compor_q4_quadros.py quadro.json captura.png saida.png [--cidade 0.3] [--meia]
"""
import argparse
import json
import math

import cv2
import numpy as np

VERDE = np.array([57, 214, 0], np.float32) / 255  # BGR


def linear(u8):
    c = u8.astype(np.float32) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)


def srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055)


def radial(fonte, S, passos=64, decai=1.0):
    """A média de 'fonte' no caminho de cada pixel até S (amostra t = escala 1−t em torno de S)."""
    h, w = fonte.shape
    soma = np.zeros_like(fonte)
    peso, total = 1.0, 0.0
    for i in range(passos):
        s = 1 - i / passos
        M = np.float32([[s, 0, S[0] * (1 - s)], [0, s, S[1] * (1 - s)]])
        soma += peso * cv2.warpAffine(fonte, M, (w, h), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                                      borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        total += peso
        peso *= decai
    return soma / total


def clarao(cap, occ, S, k):
    """O clarão aprovado de 0,80 (testes/queda/clarao-080.png): o céu estoura em
    verde muito claro, a cidade fica só em traço, as figuras viram recorte preto e
    ele brilha por cima de tudo, com o halo verde."""
    h, w = occ.shape
    c = linear(cap)
    luma = c @ np.float32([0.0722, 0.7152, 0.2126])
    detalhe = np.clip((cv2.GaussianBlur(luma, (0, 0), 6 * k) - luma) * 6, 0, 1)
    ceu = linear(np.uint8([[[234, 248, 226]]]))[0, 0]
    fundo = ceu[None, None, :] * (1 - 0.55 * detalhe[..., None])
    linhas = 1 - 0.035 * ((np.arange(h) % 3) == 0)
    fundo = fundo * linhas[:, None, None]
    saida = fundo * (1 - occ[..., None])
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.hypot(xx - S[0], yy - S[1]) / k
    halo = 0.85 / (1 + (r / 38) ** 2.2)
    verde = linear(np.uint8([[[57, 214, 0]]]))[0, 0]
    saida = saida + halo[..., None] * verde * 1.4
    # Ele: o claro da captura bem perto dele, num verde quase branco.
    ele = np.clip((luma - 0.12) / 0.25, 0, 1) / (1 + (r / 55) ** 6)
    ele = cv2.GaussianBlur(ele, (0, 0), 1.2 * k)
    corpo = linear(np.uint8([[[205, 255, 190]]]))[0, 0]
    return saida * (1 - ele[..., None]) + corpo * ele[..., None]


def sombra_nas_paredes(occ, S, escala=1.9):
    """E1: a silhueta das mãos projetada pela luz dele nas paredes: a mesma forma,
    ampliada a partir dele (as paredes estão mais longe dele que as mãos)."""
    M = np.float32([[escala, 0, S[0] * (1 - escala)], [0, escala, S[1] * (1 - escala)]])
    h, w = occ.shape
    sombra = cv2.warpAffine(occ, M, (w, h), flags=cv2.INTER_LINEAR, borderValue=0)
    return cv2.GaussianBlur(sombra, (0, 0), 2.5)


def compor(quadro, captura, cidade=None, meia=False, nevoa=0.9, raios=1.0, modo=None, luz=None, so_sombra=False, brilho=0.5):
    q = json.load(open(quadro, encoding='utf-8'))
    modo = modo or q.get('modo') or ('clarao' if 0.78 <= q['p'] <= 0.82 else 'escuro')
    cap = cv2.imread(captura, cv2.IMREAD_COLOR)
    cores = cv2.imread(q['render'], cv2.IMREAD_UNCHANGED)
    if meia:
        cap = cv2.resize(cap, (960, 540), interpolation=cv2.INTER_AREA)
        cores = cv2.resize(cores, (960, 540), interpolation=cv2.INTER_AREA)
    h, w = cap.shape[:2]
    k = w / 1920
    S = (q['ele'][0] * k, q['ele'][1] * k)
    occ = cores[..., 3].astype(np.float32) / 255
    if so_sombra:
        modo = 'escuro'
    if modo == 'clarao':
        out = srgb(clarao(cap, occ, S, k))
        out = out + np.random.default_rng(7).normal(0, 0.012, out.shape[:2])[..., None]
        return (np.clip(out, 0, 1) * 255).astype(np.uint8), 1.0
    if cidade is None:
        # A cidade escurece com a luz tomada: quanto do disco de 60 px em volta dele está coberto.
        yy, xx = np.mgrid[0:h, 0:w]
        disco = np.hypot(xx - S[0], yy - S[1]) < 60 * k
        coberto = float(occ[disco].mean()) if disco.any() else 0
        cidade = float(np.interp(q['p'], [0.45, 0.65, 0.71, 0.80, 0.85, 0.89], [0.3, 0.1, 0.07, 0.05, 0.035, 0.03]))
        cidade *= 1 - 0.5 * coberto
    if luz is None:
        luz = float(np.interp(q['p'], [0.45, 0.65, 0.85], [0.75, 0.9, 0.7]))  # a da Q1
    c = linear(cap)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.hypot(xx - S[0], yy - S[1]) / k
    luma = c @ np.float32([0.0722, 0.7152, 0.2126])
    # Ele: o que é claro bem perto dele fica como está (o corpo e o halo da captura).
    ele = np.clip((luma - 0.12) / 0.25, 0, 1) / (1 + (r / 70) ** 6)
    ele = cv2.GaussianBlur(ele, (0, 0), 1.5 * k)
    # Fontes claras da captura que não são ele (um poste, uma janela branca): no
    # lugar delas, a cor da cidade em volta (a Q1 fazia o mesmo com o céu claro).
    branco = cv2.dilate(((luma > 0.3) & (r > 90)).astype(np.uint8), np.ones((5, 5), np.uint8), iterations=int(6 * k) + 1)
    branco = cv2.GaussianBlur(branco.astype(np.float32), (0, 0), 6 * k)
    fora = 1 - np.clip(branco * 1.5, 0, 1)
    p = cv2.resize(c * fora[..., None], (w // 8, h // 8), interpolation=cv2.INTER_AREA)
    pf = cv2.resize(fora, (w // 8, h // 8), interpolation=cv2.INTER_AREA)
    p = cv2.GaussianBlur(p, (0, 0), 5) / (cv2.GaussianBlur(pf, (0, 0), 5)[..., None] + 1e-4)
    cheia = cv2.resize(p, (w, h), interpolation=cv2.INTER_LINEAR)
    c2 = c * fora[..., None] + cheia * (1 - fora[..., None])
    l2 = c2 @ np.float32([0.0722, 0.7152, 0.2126])
    base = c2 * cidade / (1 + 2 * l2[..., None])
    vis = radial(1 - occ, S, 48)  # quanto do caminho até ele está livre
    # A luz dele nas fachadas (a Q1 tirava do Blender; aqui, da textura da captura):
    # cai com a distância e some atrás das mãos que estão perto dele (as perto da
    # câmera só escurecem a névoa).
    textura = np.clip(l2 / (cv2.GaussianBlur(l2, (0, 0), 12 * k) + 1e-3), 0.4, 1.8)
    perto = occ * (r < 140)
    vis_parede = radial(1 - perto, S, 48) ** 6
    if so_sombra:
        # Sem as figuras, a parede acesa por ele é a tela onde elas aparecem.
        vis_parede = vis_parede * (1 - 0.95 * sombra_nas_paredes(occ, S))
        luz = luz * 2.6
    alcance_luz = 105 * (1.8 if so_sombra else 1.0)
    pintada = textura ** 1.5 * (0.32 / (1 + (r / alcance_luz) ** 2.2)) * vis_parede * luz
    nucleo = (1 / (1 + (r / 26) ** 2)) * (1 - occ)
    pequeno = cv2.resize(nucleo, (w // 2, h // 2), interpolation=cv2.INTER_AREA)
    feixes = cv2.resize(radial(pequeno, (S[0] / 2, S[1] / 2), 96, 0.985), (w, h)) * raios / (1 + (r / 190) ** 2)
    halo = (0.55 / (1 + (r / 60) ** 2) + 0.05 / (1 + (r / 240) ** 2)) * nevoa
    saida = base + (pintada + halo * vis ** 3)[..., None] * VERDE + feixes[..., None] * VERDE
    saida = saida * (1 - ele[..., None]) + np.maximum(saida, c) * ele[..., None]
    if so_sombra:
        # Elas não aparecem: só o que tiram da luz (a névoa e os raios já foram cortados).
        occ = occ * 0
    # As mãos: pretas, com o fio verde na borda que olha para ele.
    o = cv2.GaussianBlur(occ, (0, 0), 0.8 * k)
    gx, gy = cv2.Sobel(o, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(o, cv2.CV_32F, 0, 1, ksize=3) / 8
    n = np.hypot(gx, gy) + 1e-6
    para_ele = ((S[0] - xx) * (-gx) + (S[1] - yy) * (-gy)) / (n * (np.hypot(S[0] - xx, S[1] - yy) + 1e-3))
    borda = np.clip(n * 2.2 / k, 0, 1) * np.clip(para_ele, 0, 1) * np.clip((halo + feixes) * 1.8, 0, 1)
    # O brilho dele vaza por cima das bordas pretas (o halo da lente): é o que
    # mostra a luz escapando entre os dedos quando a mão já o cobre.
    claro = (saida * (1 - occ[..., None])).max(-1)
    pq = cv2.resize(np.clip(claro - 0.04, 0, None), (w // 4, h // 4), interpolation=cv2.INTER_AREA)
    vaza = cv2.resize(cv2.GaussianBlur(pq, (0, 0), 4) + cv2.GaussianBlur(pq, (0, 0), 14), (w, h)) * brilho
    saida = saida * (1 - occ[..., None]) + (borda * 0.6)[..., None] * VERDE + vaza[..., None] * VERDE
    pico = np.maximum(saida.max(-1, keepdims=True), 1e-6)
    saida = saida * np.where(pico > 0.8, (0.8 + (1 - np.exp(-(pico - 0.8) / 0.2)) * 0.2) / pico, 1.0)
    out = srgb(saida)
    out = out + np.random.default_rng(7).normal(0, 0.012, out.shape[:2])[..., None]
    return (np.clip(out, 0, 1) * 255).astype(np.uint8), cidade


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('quadro')
    ap.add_argument('captura')
    ap.add_argument('saida')
    ap.add_argument('--cidade', type=float)
    ap.add_argument('--meia', action='store_true')
    ap.add_argument('--so-sombra', action='store_true')
    a = ap.parse_args()
    img, cid = compor(a.quadro, a.captura, a.cidade, a.meia, so_sombra=a.so_sombra)
    cv2.imwrite(a.saida, img)
    print(a.saida, round(cid, 3))
