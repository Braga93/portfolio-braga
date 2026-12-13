"""As silhuetas paradas do tom novo da queda (docs/queda/Plano da sessão 4.md,
E1): as máscaras das três pranchas aprovadas da Q1 (0,45, 0,65 e 0,85), um canal
por prancha, em public/queda/tom.webp, e o lugar de cada uma em
public/queda/quadros.json ("tom"), no formato das máscaras dos clarões
(tools/queda_clarao_montar.py).

As máscaras de origem são as de material/queda/ultima-luz/q4/contexto/alvos/
(tools/ultima_luz_q4_alvos.py): cada prancha refeita com ele onde ele está hoje,
em pixels da tela de 1920 x 1080, com as figuras já giradas. São só para julgar
o tom; as figuras de verdade entram na blocagem (E2).

Uso: python tools/queda_tom_mascaras.py
"""
import json
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
ALVOS = RAIZ / 'material' / 'queda' / 'ultima-luz' / 'q4' / 'contexto' / 'alvos'
SAIDA = RAIZ / 'public' / 'queda' / 'tom.webp'
QUADROS = RAIZ / 'public' / 'queda' / 'quadros.json'

# A tela de origem e a redução da máscara (silhueta lisa: metade basta).
TELA = (1920, 1080)
REDUCAO = 0.5
# Pixels da tela por metro das figuras: 37 com ele no tamanho 1 (o número da
# máscara do clarão de 0,80, em quadros.json) vezes o tamanho de hoje, 3.
PX_POR_METRO = 37.0 * 3
# nome, canal e se a máscara cobre o escolhido (em 0,85 as mãos fecham sobre a luz).
PRANCHAS = [('045', '0.45', 0, False), ('065', '0.65', 1, False), ('085', '0.85', 2, True)]


def main():
    alvos = json.loads((ALVOS / 'alvos.json').read_text(encoding='utf-8'))
    tamanho = (round(TELA[0] * REDUCAO), round(TELA[1] * REDUCAO))
    canais = []
    mascaras = {}
    for nome, chave, canal, na_frente in PRANCHAS:
        with Image.open(ALVOS / f'alvo-{nome}0.png') as alvo:
            if alvo.size != TELA:
                raise SystemExit(f'{alvo.filename}: esperava {TELA}, veio {alvo.size}')
            canais.append(alvo.convert('L').resize(tamanho, Image.LANCZOS))
        ele = alvos[chave]['ele']
        mascaras[nome] = {
            'canal': canal,
            'ele': [round(ele[0] * REDUCAO, 1), round(ele[1] * REDUCAO, 1)],
            'px_por_metro': PX_POR_METRO * REDUCAO,
            'giro': alvos[chave]['giro'],
            **({'na_frente': True} if na_frente else {}),
        }
    Image.merge('RGB', canais).save(SAIDA, quality=88, method=6)

    quadros = json.loads(QUADROS.read_text(encoding='utf-8'))
    quadros['tom'] = {'arquivo': SAIDA.name, 'largura': tamanho[0], 'altura': tamanho[1], 'mascaras': mascaras}
    QUADROS.write_text(json.dumps(quadros, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{SAIDA.name}: {tamanho[0]} x {tamanho[1]}, {SAIDA.stat().st_size / 1024:.0f} KB; quadros.json: tom ({", ".join(mascaras)})')


if __name__ == '__main__':
    main()
