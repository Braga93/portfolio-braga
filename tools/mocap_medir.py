# Mede alcances em capturas ASF/AMC (CMU) para calibrar o gesto dos clones:
# duração, pico e forma da velocidade da mão; ordem e atraso das juntas
# (pelve → lombar → dorsal → tórax → clavícula → úmero → antebraço → punho →
# mão); investida do tronco; sobra depois da extensão máxima. Desenha as
# curvas, a cascata e os fantasmas (bonecos de palito) de cada alcance.
#
#   python -I -X utf8 tools/mocap_medir.py <pasta_saida> <asf>:<amc>:<rotulo>:<lados> ...
#   lados = "l", "r" ou "lr"
#
# Saída: <rotulo>-velocidade.png (a trilha inteira), <rotulo>-<lado>-<n>-cascata.png,
# <rotulo>-<lado>-<n>-fantasmas.png, <rotulo>-<lado>-<n>-tira.png, medidas.json,
# relatorio.md.

import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter1d

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mocap_asf import carregar, segmentos  # noqa: E402

FPS = 120
SIGMA = 2            # quadros de suavização (~17 ms)
MIN_PICO = 1.2       # m/s: abaixo disso não é alcance
MIN_INTERVALO = int(0.35 * FPS)
LIMIAR = 0.10        # fração do pico que marca início e fim do movimento
JUNTAS = ['root', 'lowerback', 'upperback', 'thorax', '{l}clavicle', '{l}humerus', '{l}radius', '{l}wrist', '{l}hand']
NOMES = {'root': 'pelve', 'lowerback': 'lombar', 'upperback': 'dorsal', 'thorax': 'tórax',
         'clavicle': 'clavícula', 'humerus': 'úmero', 'radius': 'antebraço', 'wrist': 'punho', 'hand': 'mão'}


def fonte(tam=14):
    for nome in ('arial.ttf', 'C:/Windows/Fonts/arial.ttf', 'DejaVuSans.ttf'):
        try:
            return ImageFont.truetype(nome, tam)
        except OSError:
            continue
    return ImageFont.load_default()


F, FG = fonte(14), fonte(18)


# ------------------------------------------------------------ cinemática
def serie(pos, nome):
    return np.array([p[nome] for p in pos])


def suave(a):
    return gaussian_filter1d(a, SIGMA, axis=0, mode='nearest')


def velocidade(a):
    return np.gradient(a, axis=0) * FPS


def omega_local(rot, nome, pai):
    """Velocidade angular (graus/s) da junta, descontado o pai."""
    n = len(rot)
    w = np.zeros(n)
    L = []
    for t in range(n):
        R = rot[t][nome]
        if pai is not None:
            R = rot[t][pai].T @ R
        L.append(R)
    for t in range(n - 1):
        rel = L[t].T @ L[t + 1]
        c = (np.trace(rel) - 1) / 2
        w[t] = math.degrees(math.acos(max(-1.0, min(1.0, c)))) * FPS
    w[-1] = w[-2]
    return gaussian_filter1d(w, SIGMA, mode='nearest')


def eventos(rapidez):
    """Picos de rapidez da mão acima de MIN_PICO, cada um com início e fim
    (onde a rapidez cai a LIMIAR do pico ou passa por um mínimo local)."""
    n = len(rapidez)
    picos = []
    for i in range(1, n - 1):
        if rapidez[i] < MIN_PICO:
            continue
        a, b = max(0, i - MIN_INTERVALO), min(n, i + MIN_INTERVALO + 1)
        if rapidez[i] >= rapidez[a:b].max():
            picos.append(i)
    saida = []
    for p in picos:
        lim = LIMIAR * rapidez[p]
        i = p
        while i > 0 and rapidez[i - 1] > lim and rapidez[i - 1] <= rapidez[i] * 1.02:
            i -= 1
        # se parou num mínimo local alto, aceita (movimento emendado)
        j = p
        while j < n - 1 and rapidez[j + 1] > lim and rapidez[j + 1] <= rapidez[j] * 1.02:
            j += 1
        if saida and i <= saida[-1][2]:
            i = saida[-1][2]
        saida.append((i, p, j))
    return saida


def inicio_junta(w, a, b, fracao=0.25):
    """Primeiro quadro em [a, b] em que a junta passa de 'fracao' do seu pico
    nessa janela e fica lá por 3 quadros. Devolve (início, pico)."""
    jan = w[a:b + 1]
    if jan.max() <= 1e-6:
        return None, None
    lim = fracao * jan.max()
    for k in range(len(jan) - 3):
        if jan[k] >= lim and jan[k + 1] >= lim and jan[k + 2] >= lim:
            return a + k, a + int(jan.argmax())
    return None, a + int(jan.argmax())


def medir_trilha(asf, amc, rotulo, lados, pasta):
    ossos, pos, rot = carregar(asf, amc)
    n = len(pos)
    t = np.arange(n) / FPS
    resultados = []
    curvas_trilha = {}
    for lado in lados:
        mao = suave(serie(pos, f'{lado}hand'))
        ombro = suave(serie(pos, f'{lado}clavicle'))
        torax = suave(serie(pos, 'thorax'))
        raiz = suave(serie(pos, 'root'))
        v = velocidade(mao)
        rapidez = np.linalg.norm(v, axis=1)
        extensao = np.linalg.norm(mao - ombro, axis=1)
        curvas_trilha[lado] = (rapidez, extensao)
        omegas = {}
        for j in JUNTAS:
            nome = j.format(l=lado)
            pai = ossos[nome].pai.nome if ossos[nome].pai is not None else None
            omegas[nome] = omega_local(rot, nome, pai)
        for k, (a, p, b) in enumerate(eventos(rapidez), 1):
            u = mao[b] - mao[a]
            dist = float(np.linalg.norm(u))
            if dist < 0.15:
                continue
            u /= dist
            estende = float(extensao[b] - extensao[a])
            if estende < 0.06:
                continue  # não é alcance (recolhe, ou gira a mão no lugar)
            dur = (b - a) / FPS
            # sobra: a mão passa do ponto e volta?
            fim_busca = min(n - 1, b + int(0.5 * FPS))
            s = (mao[a:fim_busca + 1] - mao[a]) @ u
            im = int(s.argmax())
            depois = min(len(s) - 1, im + int(0.3 * FPS))
            sobra = float(s[im] - s[depois])
            # cascata
            cascata = []
            ja, jb = max(0, a - int(0.15 * FPS)), b
            for j in JUNTAS:
                nome = j.format(l=lado)
                ini, pico = inicio_junta(omegas[nome], ja, jb)
                cascata.append({
                    'junta': NOMES[nome[1:] if nome[0] in 'lr' and nome[1:] in NOMES else nome],
                    'inicio_ms': None if ini is None else round((ini - a) / FPS * 1000),
                    'pico_ms': None if pico is None else round((pico - p) / FPS * 1000),
                    'pico_graus_s': round(float(omegas[nome][ja:jb + 1].max())),
                })
            ev = {
                'trilha': rotulo, 'lado': lado, 'evento': k,
                'quadros_120': [int(a), int(p), int(b)],
                'duracao_s': round(dur, 3), 'duracao_q30': round(dur * 30, 1),
                'pico_m_s': round(float(rapidez[p]), 2),
                'pico_em_fracao': round((p - a) / max(1, b - a), 2),
                'rapidez_media_m_s': round(float(rapidez[a:b + 1].mean()), 2),
                'distancia_m': round(dist, 3),
                'extensao_ombro_mao_m': [round(float(extensao[a]), 3), round(float(extensao[b]), 3)],
                'mao_acima_do_ombro_m': round(float(mao[b][1] - ombro[b][1]), 3),
                'torax_investe_m': round(float((torax[b] - torax[a]) @ u), 3),
                'pelve_investe_m': round(float((raiz[b] - raiz[a]) @ u), 3),
                'sobra_m': round(sobra, 3),
                'sobra_apos_fim_ms': round((im + a - b) / FPS * 1000),
                'cascata': cascata,
                # a curva inteira (120 fps) de 150 ms antes do início a 500 ms depois do fim, para comparar
                'rapidez_120': [round(float(x), 3) for x in rapidez[max(0, a - int(0.15 * FPS)):fim_busca + 1]],
                'rapidez_120_inicio': int(a - max(0, a - int(0.15 * FPS))),
            }
            resultados.append(ev)
            base = os.path.join(pasta, f'{rotulo}-{lado}-{k}')
            desenhar_cascata(t, rapidez, extensao, omegas, lado, a, p, b, ev, base + '-cascata.png')
            desenhar_fantasmas(pos, ossos, mao, u, a, p, b, fim_busca, lado, base + '-fantasmas.png')
            desenhar_tira(pos, ossos, u, a, p, b, min(n - 1, b + int(0.3 * FPS)), lado, base + '-tira.png')
    desenhar_trilha(t, curvas_trilha, resultados, rotulo, os.path.join(pasta, f'{rotulo}-velocidade.png'))
    return resultados


# ------------------------------------------------------------ desenho
class Grafico:
    def __init__(self, img, caixa, x, ys, titulo='', unidade=''):
        self.d = ImageDraw.Draw(img)
        self.x0, self.y0, self.x1, self.y1 = caixa
        self.xa, self.xb = float(x[0]), float(x[-1])
        self.ya, self.yb = 0.0, max(1e-6, max(float(np.nanmax(y)) for y in ys)) * 1.08
        self.d.rectangle(caixa, outline=(170, 170, 170), fill=(252, 252, 252))
        if titulo:
            self.d.text((self.x0 + 6, self.y0 + 4), titulo, fill=(30, 30, 30), font=F)
        self.d.text((self.x0 + 6, self.y1 - 18), '0', fill=(120, 120, 120), font=F)
        self.d.text((self.x0 + 6, self.y0 + 22), f'{self.yb / 1.08:.2g} {unidade}', fill=(120, 120, 120), font=F)

    def px(self, x):
        return self.x0 + (x - self.xa) / max(1e-9, self.xb - self.xa) * (self.x1 - self.x0)

    def py(self, y):
        return self.y1 - (y - self.ya) / (self.yb - self.ya) * (self.y1 - self.y0)

    def linha(self, x, y, cor, largura=2):
        pts = [(self.px(float(a)), self.py(float(b))) for a, b in zip(x, y)]
        if len(pts) > 1:
            self.d.line(pts, fill=cor, width=largura)

    def marca(self, x, cor, rotulo=''):
        X = self.px(x)
        self.d.line([(X, self.y0), (X, self.y1)], fill=cor, width=1)
        if rotulo:
            self.d.text((X + 3, self.y1 - 34), rotulo, fill=cor, font=F)


def desenhar_trilha(t, curvas, resultados, rotulo, caminho):
    img = Image.new('RGB', (1600, 260 * len(curvas) + 40), 'white')
    d = ImageDraw.Draw(img)
    d.text((10, 8), f'{rotulo}: rapidez da mão (m/s) ao longo da trilha; faixas = alcances medidos', fill='black', font=FG)
    for i, (lado, (rapidez, extensao)) in enumerate(curvas.items()):
        g = Grafico(img, (10, 40 + i * 260, 1590, 40 + i * 260 + 240), t, [rapidez], f'mão {lado}', 'm/s')
        for ev in resultados:
            if ev['lado'] != lado:
                continue
            a, p, b = ev['quadros_120']
            d.rectangle((g.px(t[a]), g.y0 + 1, g.px(t[b]), g.y1 - 1), fill=(255, 236, 200))
            d.text((g.px(t[a]) + 2, g.y0 + 40), str(ev['evento']), fill=(180, 90, 0), font=F)
        g.linha(t, rapidez, (30, 60, 200))
    img.save(caminho)


def desenhar_cascata(t, rapidez, extensao, omegas, lado, a, p, b, ev, caminho):
    ja, jb = max(0, a - int(0.15 * FPS)), min(len(t) - 1, b + int(0.3 * FPS))
    tt = (t[ja:jb + 1] - t[a]) * 1000
    linhas = len(JUNTAS)
    img = Image.new('RGB', (1200, 300 + 70 * linhas + 60), 'white')
    d = ImageDraw.Draw(img)
    d.text((10, 8), f"{ev['trilha']} mão {lado} alcance {ev['evento']}: dur {ev['duracao_s']:.2f} s "
                    f"({ev['duracao_q30']} q a 30 fps), pico {ev['pico_m_s']} m/s a {int(ev['pico_em_fracao'] * 100)}% do trajeto, "
                    f"tórax investe {ev['torax_investe_m']:.2f} m, sobra {ev['sobra_m']:.3f} m", fill='black', font=FG)
    g = Grafico(img, (10, 40, 1190, 290), tt, [rapidez[ja:jb + 1]], 'rapidez da mão (m/s); laranja = ombro→mão (m, escala própria)', 'm/s')
    g.linha(tt, rapidez[ja:jb + 1], (30, 60, 200))
    ext = extensao[ja:jb + 1]
    g.linha(tt, (ext - ext.min()) / max(1e-6, ext.max() - ext.min()) * g.yb / 1.08, (230, 140, 20), 1)
    for x, cor, r in ((0, (0, 150, 0), 'início'), ((p - a) / FPS * 1000, (200, 0, 0), 'pico'), ((b - a) / FPS * 1000, (0, 0, 0), 'fim')):
        g.marca(x, cor, r)
    y = 300
    d.text((10, y), 'cascata: velocidade angular de cada junta (normalizada ao seu pico na janela); ponto = início, traço = pico', fill=(60, 60, 60), font=F)
    y += 22
    for j, c in zip(JUNTAS, ev['cascata']):
        nome = j.format(l=lado)
        w = omegas[nome][ja:jb + 1]
        g2 = Grafico(img, (160, y, 1190, y + 60), tt, [w / max(1e-6, w.max())])
        d.text((12, y + 20), f"{c['junta']} {c['pico_graus_s']}°/s", fill='black', font=F)
        g2.linha(tt, w / max(1e-6, w.max()), (90, 90, 90), 1)
        for x, cor in ((0, (0, 150, 0)), ((p - a) / FPS * 1000, (200, 0, 0)), ((b - a) / FPS * 1000, (0, 0, 0))):
            g2.marca(x, cor)
        if c['inicio_ms'] is not None:
            X = g2.px(c['inicio_ms'])
            d.ellipse((X - 4, y + 26, X + 4, y + 34), fill=(0, 120, 220))
            d.text((X + 6, y + 22), f"{c['inicio_ms']:+d} ms", fill=(0, 120, 220), font=F)
        if c['pico_ms'] is not None:
            X = g2.px((p - a) / FPS * 1000 + c['pico_ms'])
            d.line([(X, y + 4), (X, y + 56)], fill=(200, 0, 0), width=2)
        y += 70
    img.save(caminho)


def _projetar(pos, ossos, u, quadros, lado):
    """Projeção lateral: X ao longo da direção horizontal do alcance, Y para cima.
    Devolve função ponto→(X,Y) em metros e os pares de segmentos."""
    ux = np.array([u[0], 0.0, u[2]])
    if np.linalg.norm(ux) < 1e-6:
        ux = np.array([1.0, 0.0, 0.0])
    ux /= np.linalg.norm(ux)

    def proj(pt):
        return float(pt @ ux), float(pt[1])
    return proj, segmentos(ossos)


def desenhar_fantasmas(pos, ossos, mao, u, a, p, b, fim, lado, caminho, passo=6):
    proj, segs = _projetar(pos, ossos, u, None, lado)
    ini = max(0, a - int(0.2 * FPS))
    quadros = list(range(ini, fim + 1, passo))
    pts = [[proj(pos[q][n]) for n in pos[q]] for q in quadros]
    xs = [x for fr in pts for x, _ in fr]
    ys = [y for fr in pts for _, y in fr]
    x0, x1, y0, y1 = min(xs) - 0.2, max(xs) + 0.2, min(ys) - 0.1, max(ys) + 0.2
    W, H = 1100, 820
    esc = min((W - 40) / (x1 - x0), (H - 80) / (y1 - y0))
    img = Image.new('RGB', (W, H), 'white')
    d = ImageDraw.Draw(img)

    def px(pt):
        x, y = pt
        return 20 + (x - x0) * esc, H - 20 - (y - y0) * esc
    d.text((10, 6), f'fantasmas a cada {passo} quadros ({passo / FPS * 1000:.0f} ms): claro = antes, escuro = depois; '
                    f'verde = início, vermelho = pico, preto = fim; traço vermelho = caminho da mão {lado}', fill='black', font=F)
    for i, q in enumerate(quadros):
        f = i / max(1, len(quadros) - 1)
        cinza = int(215 - 170 * f)
        cor, larg = (cinza, cinza, cinza), 2
        if abs(q - a) < passo / 2:
            cor, larg = (0, 150, 0), 4
        elif abs(q - p) < passo / 2:
            cor, larg = (200, 0, 0), 4
        elif abs(q - b) < passo / 2:
            cor, larg = (0, 0, 0), 4
        for pai, filho in segs:
            d.line([px(proj(pos[q][pai])), px(proj(pos[q][filho]))], fill=cor, width=larg)
    d.line([px(proj(mao[q])) for q in range(ini, fim + 1)], fill=(220, 30, 30), width=2)
    img.save(caminho)


def desenhar_tira(pos, ossos, u, a, p, b, depois, lado, caminho):
    """Seis quadros como uma prancha de Muybridge: início, 25%, 50%, 75%, fim, +300 ms."""
    proj, segs = _projetar(pos, ossos, u, None, lado)
    quadros = [a, a + (b - a) // 4, a + (b - a) // 2, a + 3 * (b - a) // 4, b, depois]
    rot = ['início', '25%', '50%', '75%', 'fim', '+300 ms']
    todos = [proj(pos[q][n]) for q in quadros for n in pos[q]]
    x0, x1 = min(x for x, _ in todos) - 0.3, max(x for x, _ in todos) + 0.3
    y0, y1 = min(y for _, y in todos) - 0.1, max(y for _, y in todos) + 0.15
    pw, ph = 230, 420
    esc = min((pw - 20) / (x1 - x0), (ph - 40) / (y1 - y0))
    img = Image.new('RGB', (pw * 6 + 20, ph + 30), 'white')
    d = ImageDraw.Draw(img)
    for i, (q, r) in enumerate(zip(quadros, rot)):
        ox = 10 + i * pw

        def px(pt, ox=ox):
            x, y = pt
            return ox + 10 + (x - x0) * esc, ph - 10 - (y - y0) * esc
        d.rectangle((ox, 0, ox + pw - 4, ph), outline=(200, 200, 200))
        d.text((ox + 6, ph + 6), f'{r} (q {q}, {(q - a) / FPS * 1000:+.0f} ms)', fill='black', font=F)
        for pai, filho in segs:
            cor = (200, 0, 0) if filho.startswith(lado) and filho[1:] in ('humerus', 'radius', 'wrist', 'hand') else (40, 40, 40)
            d.line([px(proj(pos[q][pai])), px(proj(pos[q][filho]))], fill=cor, width=3)
    img.save(caminho)


# ------------------------------------------------------------ relatório
def relatorio(resultados, caminho):
    linhas = ['# Alcances medidos nas capturas do CMU', '',
              '| trilha | mão | n | dur (s) | q a 30 fps | pico (m/s) | pico em | média (m/s) | dist (m) | ombro→mão | mão acima do ombro | tórax investe | sobra | fim→máx |',
              '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|']
    for e in resultados:
        linhas.append(f"| {e['trilha']} | {e['lado']} | {e['evento']} | {e['duracao_s']:.2f} | {e['duracao_q30']} | {e['pico_m_s']} | "
                      f"{int(e['pico_em_fracao'] * 100)}% | {e['rapidez_media_m_s']} | {e['distancia_m']:.2f} | "
                      f"{e['extensao_ombro_mao_m'][0]:.2f}→{e['extensao_ombro_mao_m'][1]:.2f} | {e['mao_acima_do_ombro_m']:+.2f} | "
                      f"{e['torax_investe_m']:+.2f} | {e['sobra_m']:.3f} | {e['sobra_apos_fim_ms']:+d} ms |")
    linhas += ['', '## Cascata (início de cada junta em ms a partir do início da mão; pico em ms a partir do pico da mão)', '']
    def ms(v):
        return '—' if v is None else f'{v:+d}'
    for e in resultados:
        linhas.append(f"- {e['trilha']} mão {e['lado']} alcance {e['evento']}: " + '; '.join(
            f"{c['junta']} {ms(c['inicio_ms'])}/{ms(c['pico_ms'])} ({c['pico_graus_s']}°/s)" for c in e['cascata']))
    linhas += ['', '## Medianas por sujeito', '']
    for grupo in sorted({e['trilha'].split('_')[0] for e in resultados}):
        evs = [e for e in resultados if e['trilha'].startswith(grupo + '_')]
        med = lambda chave: float(np.median([e[chave] for e in evs]))  # noqa: E731
        casc = {}
        for j in ('úmero', 'antebraço', 'punho', 'tórax', 'pelve'):
            vals = [c['pico_ms'] for e in evs for c in e['cascata'] if c['junta'] == j and c['pico_ms'] is not None]
            casc[j] = float(np.median(vals)) if vals else None
        linhas.append(f"- sujeito {grupo} ({len(evs)} alcances): dur {med('duracao_s'):.2f} s ({med('duracao_q30'):.0f} q a 30 fps); "
                      f"pico {med('pico_m_s'):.2f} m/s em {med('pico_em_fracao') * 100:.0f}% do trajeto; "
                      f"média/pico {np.median([e['rapidez_media_m_s'] / e['pico_m_s'] for e in evs]):.2f}; "
                      f"tórax investe {med('torax_investe_m'):+.2f} m; recuo nos 300 ms após o máximo {med('sobra_m'):.3f} m; "
                      "pico angular em relação ao pico da mão (ms): " + ', '.join(f"{j} {v:+.0f}" for j, v in casc.items() if v is not None))
    with open(caminho, 'w', encoding='utf-8') as f:
        f.write('\n'.join(linhas) + '\n')
    return '\n'.join(linhas)


def main():
    pasta = sys.argv[1]
    os.makedirs(pasta, exist_ok=True)
    todos = []
    for arg in sys.argv[2:]:
        asf, amc, rotulo, lados = arg.split(':')
        todos.extend(medir_trilha(asf, amc, rotulo, list(lados), pasta))
    with open(os.path.join(pasta, 'medidas.json'), 'w', encoding='utf-8') as f:
        json.dump(todos, f, ensure_ascii=False, indent=1)
    print(relatorio(todos, os.path.join(pasta, 'relatorio.md')))


if __name__ == '__main__':
    main()
