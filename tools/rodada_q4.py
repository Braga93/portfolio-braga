"""Uma rodada dos quadros-chave: mede (teste de beleza) e monta cada quadro.

  python3 rodada_q4.py r1 0450 0650 0710 0850
Lê os JSON e renders trazidos do PC (uploads/.../q4/quadros), escreve em
rodadas/<rodada>/: q4-XXXX.png (o quadro montado), q4-XXXX-teste.json e um resumo.
"""
import glob
import json
import os
import sys

import cv2

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ultima_luz_q4_beleza import medir
from compor_q4_quadros import compor

PC = '/mnt/user-data/uploads/new_portifolio/material/queda/ultima-luz/q4/quadros'
CTX = '/home/trabalho/braga93/repo_vazio/material/medicao'
ALVOS = '/home/trabalho/q1/contexto/alvos'


def captura(nome):
    feitas = sorted(glob.glob(f'{CTX}/ctx-*.png'))
    alvo = int(nome[:4])
    return min(feitas, key=lambda f: abs(int(f[-8:-4]) - alvo))


def rodar(rodada, nomes, prefixo='q4'):
    pasta = f'/home/trabalho/q1/rodadas/{rodada}'
    os.makedirs(pasta, exist_ok=True)
    resumo = {}
    for nome in nomes:
        q = json.load(open(f'{PC}/{prefixo}-{nome}.json', encoding='utf-8'))
        q['render'] = f'{PC}/{prefixo}-{nome}-cores.png'
        local = f'{pasta}/{prefixo}-{nome}.json'
        json.dump(q, open(local, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        alvo = f'{ALVOS}/alvo-{nome[:4]}.png'
        r = medir(local, alvo if os.path.exists(alvo) else None)
        json.dump(r, open(f'{pasta}/{prefixo}-{nome}-teste.json', 'w'), ensure_ascii=False, indent=1)
        cap = captura(nome)
        img, cid = compor(local, cap)
        cv2.imwrite(f'{pasta}/{prefixo}-{nome}.png', img)
        falhas = [k for k, v in r['itens'].items() if not v.get('passou', True)]
        resumo[nome] = dict(passou=r['passou'], falhas=falhas, captura=os.path.basename(cap), cidade=round(cid, 3),
                            **{k: {kk: vv for kk, vv in v.items() if kk not in ('maos', 'passou')} for k, v in r['itens'].items()})
    json.dump(resumo, open(f'{pasta}/resumo.json', 'w'), ensure_ascii=False, indent=1)
    return resumo


if __name__ == '__main__':
    pref = 'q4'
    args = sys.argv[1:]
    if args and args[0].startswith('--prefixo='):
        pref = args.pop(0).split('=', 1)[1]
    res = rodar(args[0], args[1:], pref)
    for n, v in res.items():
        print(n, 'PASSOU' if v['passou'] else 'falhou: ' + ', '.join(v['falhas']),
              {k: v[k] for k in v['falhas']})
