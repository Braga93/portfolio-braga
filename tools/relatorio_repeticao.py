# Relatório de repetição de uma cena gravada: lê as faixas do NLA de todos os
# clones e conta, quadro a quadro, quantos fazem o mesmo clipe na mesma fase
# (tools/gestos.py). É a medida do "robótico" que faltava: a cena da massa de
# 30/11 tem 3 clipes repetidos centenas de vezes, e isto mostra.
#
#   D:/blender/blender.exe -b <cena.blend> -P tools/relatorio_repeticao.py -- [--de A --ate B]

import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gestos import Gesto, Uso, relatorio_repeticao, variedade_de_tempo  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def opcao(nome, padrao):
    return int(args[args.index(nome) + 1]) if nome in args else padrao


cena = bpy.context.scene
DE, ATE = opcao('--de', cena.frame_start), opcao('--ate', cena.frame_end)
clones = sorted([o for o in bpy.data.objects if o.type == 'ARMATURE' and o.name.startswith('clone-')], key=lambda o: o.name)
gestos = {}
usos = []
for i, r in enumerate(clones):
    for t in r.animation_data.nla_tracks:
        if t.name in ('mergulho', 'vida', 'segura'):
            continue  # a base e a vida não são gestos
        for st in t.strips:
            nome = st.action.name
            if nome not in gestos:
                q = int(st.action.frame_range[1] - st.action.frame_range[0])
                gestos[nome] = Gesto(nome, q, q // 3, q // 2, (q * 3) // 4, '-')
            usos.append(Uso(i, gestos[nome], st.frame_start, st.scale, nome.endswith('esquerda')))
por_quadro, resumo = relatorio_repeticao(usos, DE, ATE, passo=2)
print('REPETICAO', len(clones), 'clones,', resumo)
print('VARIEDADE de tempo (0 = metrônomo):', round(variedade_de_tempo(usos), 2))
piores = sorted(por_quadro, key=lambda x: -x[2])[:5]
print('PIORES quadros (quadro, ativos, iguais, gesto):', piores)
