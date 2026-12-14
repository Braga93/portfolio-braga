"""As silhuetas paradas da queda (docs/queda/Plano da sessão 4.md, E1 e E2): as
máscaras dos quadros aprovados, um canal por quadro, em public/queda/, e o lugar
de cada uma em public/queda/quadros.json, no formato das máscaras dos clarões
(tools/queda_clarao_montar.py). São poses seguradas, sem animação.

Três imagens, cada uma com até três máscaras (uma por canal):
- tom.webp ("tom"): as três pranchas aprovadas da Q1 (0,45, 0,65 e 0,85), o
  arranjo "fiel". Vêm de material/queda/ultima-luz/q4/contexto/alvos/
  (tools/ultima_luz_q4_alvos.py): cada prancha refeita com ele onde ele está
  hoje.
- sino.webp ("sino") e sino-b.webp ("sinoB"): os quadros-chave do arranjo
  "sino" (0,45, 0,65 e 0,85; e 0,71), em que todos chegam de um lado só. Vêm
  dos renders de uma cor por clone de tools/ultima_luz_q4_quadros.py, em
  material/queda/ultima-luz/q4/quadros/ (a forma é o alfa).
- em sino-b.webp, a máscara "sombra": a sombra antes do dono (o plano P5 da
  blocagem, E2). É a mão do clarão aprovado de 0,80 (public/queda/claroes.webp),
  borrada e menor, para passar como sombra na parede acesa.

Tudo em pixels da tela de 1920 x 1080, com as figuras já giradas.

Uso: python tools/queda_tom_mascaras.py
"""
import json
from pathlib import Path

from PIL import Image, ImageFilter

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


def do_alvo(chave):
    """A máscara e os dados de uma prancha da Q1 (branco = silhueta)."""
    dados = json.loads((Q4 / 'contexto' / 'alvos' / 'alvos.json').read_text(encoding='utf-8'))[chave]
    with Image.open(Q4 / 'contexto' / 'alvos' / f'alvo-{round(float(chave) * 1000):04d}.png') as img:
        return img.convert('L'), dados['ele'], dados['giro']


def do_sino(nome):
    """A máscara e os dados de um quadro-chave do sino (a forma é o alfa)."""
    dados = json.loads((Q4 / 'quadros' / f'{nome}.json').read_text(encoding='utf-8'))
    with Image.open(Q4 / 'quadros' / f'{nome}-cores.png') as img:
        return img.convert('RGBA').getchannel('A'), dados['ele'], dados['giro']


# A sombra antes do dono: quantos pixels da máscara por metro (com 79, o quadro
# inteiro do clarão ocupa pouco mais de metade da altura da tela, e a mão, um
# terço) e o raio do borrão, em pixels da máscara reduzida.
SOMBRA = {'px_por_metro': 79.0, 'borrao': 12}


def da_sombra():
    """A mão do clarão de 0,80, borrada: a forma, onde ele fica nela e o giro (0: o plano é posto na tela pelo roteiro)."""
    quadros = json.loads(QUADROS.read_text(encoding='utf-8'))['claroes']
    x, y, largura, altura = quadros['quadro']
    ele = quadros['mascaras']['080']['ele']
    with Image.open(PUBLICO / quadros['arquivo']) as img:
        forma = img.convert('RGB').getchannel('R').crop((x, y, x + largura, y + altura))
    if forma.size != TELA:
        raise SystemExit(f'sombra: esperava {TELA}, veio {forma.size}')
    return forma, [ele[0] - x, ele[1] - y], 0.0


# chave em quadros.json -> (arquivo, [(nome da máscara, fonte, se cobre o escolhido)])
# Em 0,85 as mãos fecham sobre a luz: a máscara fica na frente dele.
CONJUNTOS = {
    'tom': ('tom.webp', [('045', do_alvo('0.45'), False), ('065', do_alvo('0.65'), False), ('085', do_alvo('0.85'), True)]),
    'sino': (
        'sino.webp',
        [('045', do_sino('q4-0450-sino3'), False), ('065', do_sino('q4-0650-sino'), False), ('085', do_sino('q4-0850-sino'), True)],
    ),
    'sinoB': ('sino-b.webp', [('071', do_sino('q4-0710-sino'), False), ('sombra', da_sombra(), False)]),
}


def main():
    tamanho = (round(TELA[0] * REDUCAO), round(TELA[1] * REDUCAO))
    quadros = json.loads(QUADROS.read_text(encoding='utf-8'))
    for chave, (arquivo, pranchas) in CONJUNTOS.items():
        canais = [Image.new('L', tamanho, 0) for _ in range(3)]
        mascaras = {}
        for canal, (nome, (forma, ele, giro), na_frente) in enumerate(pranchas):
            if forma.size != TELA:
                raise SystemExit(f'{chave} {nome}: esperava {TELA}, veio {forma.size}')
            canais[canal] = forma.resize(tamanho, Image.LANCZOS)
            if nome == 'sombra':
                canais[canal] = canais[canal].filter(ImageFilter.GaussianBlur(SOMBRA['borrao']))
            mascaras[nome] = {
                'canal': canal,
                'ele': [round(ele[0] * REDUCAO, 1), round(ele[1] * REDUCAO, 1)],
                'px_por_metro': SOMBRA['px_por_metro'] if nome == 'sombra' else PX_POR_METRO * REDUCAO,
                'giro': giro,
                **({'na_frente': True} if na_frente else {}),
            }
        Image.merge('RGB', canais).save(PUBLICO / arquivo, quality=88, method=6)
        quadros[chave] = {'arquivo': arquivo, 'largura': tamanho[0], 'altura': tamanho[1], 'mascaras': mascaras}
        print(f'{arquivo}: {tamanho[0]} x {tamanho[1]}, {(PUBLICO / arquivo).stat().st_size / 1024:.0f} KB ({", ".join(mascaras)})')
    QUADROS.write_text(json.dumps(quadros, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
