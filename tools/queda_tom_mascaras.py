"""As silhuetas paradas da queda (docs/queda/Plano da sessão 4.md, E1 e E2): as
máscaras dos quadros aprovados, um canal por quadro, em public/queda/, e o lugar
de cada uma em public/queda/quadros.json, no formato das máscaras dos clarões
(tools/queda_clarao_montar.py). São poses seguradas, sem animação.

As imagens, cada uma com até três máscaras (uma por canal):
- sino.webp ("sino") e sino-b.webp ("sinoB"): os quadros-chave do arranjo
  "sino" (0,45, 0,65 e 0,85; e 0,71), em que todos chegam de um lado só. Vêm
  dos renders de uma cor por clone de tools/ultima_luz_q4_quadros.py, em
  material/queda/ultima-luz/q4/quadros/ (a forma é o alfa).
- massa.webp ("massa"): a massa longe do primeiro clarão, de corpos inteiros
  (tools/queda_e3_massa.py).
- sombra.webp: a mão da sombra antes do dono (E3.3), que tira a luz dele das
  fachadas (src/render/cidade/cidade.js). Uma mão só, a amarela do render
  q4-0850-sino, com o braço saindo pela borda de cima e os dedos para baixo. A
  de antes era a mão do clarão de 0,80 borrada, com três mãos: virava mancha.
(O arranjo "fiel", as três pranchas aprovadas da Q1 em tom.webp, saiu na limpeza
do portão da E2, em 2026-12-14: o Braga escolheu o sino, a decisão D9. A imagem
está em material/queda/guardados-2026-12-14/ e na tag queda-e2 do Git.)

Tudo em pixels da tela de 1920 x 1080, com as figuras já giradas.

Uso: python tools/queda_tom_mascaras.py
"""
import json
import math
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent
Q4 = RAIZ / 'material' / 'queda' / 'ultima-luz' / 'q4'
PUBLICO = RAIZ / 'public' / 'queda'
QUADROS = PUBLICO / 'quadros.json'

# A tela de origem e a redução da máscara (silhueta lisa: metade basta).
TELA = (1920, 1080)
REDUCAO = 0.5
# Pixels da tela por metro das figuras: 37 com ele no tamanho 1 (o número da
# máscara do clarão de 0,80, em quadros.json) vezes o tamanho de hoje, 3.
PX_POR_METRO = 37.0 * 3


def do_sino(nome):
    """A máscara e os dados de um quadro-chave do sino (a forma é o alfa)."""
    dados = json.loads((Q4 / 'quadros' / f'{nome}.json').read_text(encoding='utf-8'))
    with Image.open(Q4 / 'quadros' / f'{nome}-cores.png') as img:
        return img.convert('RGBA').getchannel('A'), dados['ele'], dados['giro']


# A mão da sombra: onde ficam o ombro e a palma no render (dão o giro do braço),
# quantos pixels do render cabem no lado do recorte, o lado da imagem, onde a
# palma cai nela (o mesmo de PALMA_NA_SOMBRA, em cidade.js: 0,48 e 0,64 é o meio
# da mão, um pouco acima deste ponto) e o raio do borrão.
SOMBRA = {
    'render': 'q4-0850-sino-cores.png',
    'ombro': (610, 365),
    'palma': (995, 535),
    'recorte': 640,
    'lado': 512,
    'palma_em': (0.5, 0.66),
    'borrao': 2.6,
}


def gravar_sombra():
    with Image.open(Q4 / 'quadros' / SOMBRA['render']) as img:
        r, g, b, a = img.convert('RGBA').split()
    # A cor do clone amarelo, por faixa em cada canal.
    sim = lambda canal, f: canal.point(lambda v: 255 if f(v) else 0)
    forma = sim(r, lambda v: v > 200)
    for outra in (sim(g, lambda v: v > 190), sim(b, lambda v: v < 150), sim(a, lambda v: v > 128)):
        forma = ImageChops.darker(forma, outra)
    forma = forma.filter(ImageFilter.MedianFilter(5))
    (ox, oy), (px, py) = SOMBRA['ombro'], SOMBRA['palma']
    # O eixo do braço vira o "para baixo" da imagem.
    giro = math.atan2(py - oy, px - ox) - math.pi / 2
    c, s = math.cos(giro), math.sin(giro)
    k = SOMBRA['recorte'] / SOMBRA['lado']
    mx, my = (f * SOMBRA['recorte'] for f in SOMBRA['palma_em'])
    mao = forma.transform(
        (SOMBRA['lado'],) * 2,
        Image.AFFINE,
        (c * k, -s * k, px - c * mx + s * my, s * k, c * k, py - s * mx - c * my),
        resample=Image.BICUBIC,
    ).filter(ImageFilter.GaussianBlur(SOMBRA['borrao']))
    destino = PUBLICO / 'sombra.webp'
    Image.merge('RGB', (mao,) * 3).save(destino, quality=86, method=6)
    print(f'sombra.webp: {SOMBRA["lado"]} x {SOMBRA["lado"]}, {destino.stat().st_size / 1024:.1f} KB')


# chave em quadros.json -> (arquivo, [(nome da máscara, fonte, se cobre o
# escolhido)], a redução). Na massa há clones pequenos: ela perde menos pontos.
# Em 0,85 as mãos fecham sobre a luz: a máscara fica na frente dele.
CONJUNTOS = {
    'sino': (
        'sino.webp',
        [('045', do_sino('q4-0450-sino3'), False), ('065', do_sino('q4-0650-sino'), False), ('085', do_sino('q4-0850-sino'), True)],
        REDUCAO,
    ),
    'sinoB': ('sino-b.webp', [('071', do_sino('q4-0710-sino'), False)], REDUCAO),
    'massa': ('massa.webp', [('massa', do_sino('q4-0330-massa'), False)], 0.75),
}


def main():
    quadros = json.loads(QUADROS.read_text(encoding='utf-8'))
    for chave, (arquivo, pranchas, reducao) in CONJUNTOS.items():
        tamanho = (round(TELA[0] * reducao), round(TELA[1] * reducao))
        canais = [Image.new('L', tamanho, 0) for _ in range(3)]
        mascaras = {}
        for canal, (nome, (forma, ele, giro), na_frente) in enumerate(pranchas):
            if forma.size != TELA:
                raise SystemExit(f'{chave} {nome}: esperava {TELA}, veio {forma.size}')
            canais[canal] = forma.resize(tamanho, Image.LANCZOS)
            mascaras[nome] = {
                'canal': canal,
                'ele': [round(ele[0] * reducao, 1), round(ele[1] * reducao, 1)],
                'px_por_metro': PX_POR_METRO * reducao,
                'giro': giro,
                **({'na_frente': True} if na_frente else {}),
            }
        Image.merge('RGB', canais).save(PUBLICO / arquivo, quality=88, method=6)
        quadros[chave] = {'arquivo': arquivo, 'largura': tamanho[0], 'altura': tamanho[1], 'mascaras': mascaras}
        print(f'{arquivo}: {tamanho[0]} x {tamanho[1]}, {(PUBLICO / arquivo).stat().st_size / 1024:.0f} KB ({", ".join(mascaras)})')
    QUADROS.write_text(json.dumps(quadros, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    gravar_sombra()


if __name__ == '__main__':
    main()
