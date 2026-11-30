# B7, etapa 5, passo 4: as poses-chave do clone.
#
# Do plano: corpo quase parado e reto, mergulhando de cabeça para o
# escolhido; só os braços e as mãos trabalham. Os braços se esticam um de cada
# vez, como quem nada ou escala, e as mãos abrem e fecham tentando agarrar.
# Ritmo de máquina, mais regular que o dele.
#
# No quadro do corpo, "à frente da cabeça" (+Z) é para onde ele mergulha: o
# alvo fica acima da cabeça, e a cabeça se inclina para trás para olhar para lá.
# O ciclo do braço segue as fases do nado crawl (pesquisa da etapa 5):
#   estica  (entrada): um braço todo à frente, mão aberta em garra; o outro
#            no fim da empurrada, junto da coxa;
#   agarra  (pegada): a mão da frente fecha; o outro braço volta pelo alto,
#            cotovelo alto;
#   puxa    (puxada): a mão fechada puxa até o peito; o outro já está à frente;
#   segura: uma mão à frente, no tornozelo do clone da frente; a outra mais
#            baixa, no ombro de um vizinho: é o que monta a pirâmide;
#   arremessado: o clone jogado para fora nos "quase", sem controle.
#
#   D:/blender/blender.exe -b material/blender/b7-bonecos-etapa5.blend -P tools/bonecos_poses_clone.py -- <pasta>

import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..'))
sys.path.insert(0, AQUI)
import bonecos_pose as P  # noqa: E402

SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(RAIZ, 'material', 'bonecos', 'etapa5')
os.makedirs(SAIDA, exist_ok=True)

# A mão que estica: grande e aberta, com os dedos já curvos em garra (a
# "garra" da etapa 3 fecha demais e, a 80 px, vira punho).
P.MAOS['garra-aberta'] = {'dobra': {d: (12, 30, 22) for d in P.DEDOS}, 'abre': 14,
                          'polegar': (5, 10, 10), 'opoe': 5, 'pulso': 0}

# Pernas do mergulho: retas, quase juntas, pés esticados (o corpo "cai
# melhor" que o do escolhido).
PERNAS = {
    'perna_l': {'dir': (0.05, 0.06, -1), 'alcance': 0.98, 'polo': (0, -1, 0), 'ponta': (45, 0)},
    'perna_r': {'dir': (-0.04, 0.12, -1), 'alcance': 0.96, 'polo': (0, -1, 0), 'ponta': (40, 0)},
}
# Cabeça inclinada para trás: olha para onde mergulha.
OLHA = {'neck_01': (-14, 0, -3), 'head': (-14, 2, -4)}

POSES = {
    'estica': {
        'coluna': {'pelvis': (0, 0, 4), 'spine_01': (-2, 0, 4), 'spine_02': (-2, -2, 5), 'spine_03': (-2, -3, 6), **OLHA},
        'ombros': {'clavicle_r': (0, 14, 0)},
        'membros': {
            'braco_r': {'dir': (-0.12, -0.25, 1), 'alcance': 0.97, 'polo': (-1, 0.4, 0), 'ponta': (5, 0), 'torce': -20},
            'braco_l': {'dir': (0.3, 0.15, -1), 'alcance': 0.88, 'polo': (0.6, 1, 0), 'ponta': (10, 0), 'torce': 10},
            **PERNAS,
        },
        'maos': {'r': ('garra-aberta', None), 'l': ('punho', None)},
    },
    'agarra': {
        'coluna': {'pelvis': (0, 0, -2), 'spine_01': (-2, 0, -2), 'spine_02': (-2, 1, -3), 'spine_03': (-2, 2, -4), **OLHA},
        'ombros': {'clavicle_r': (0, 10, 0), 'clavicle_l': (0, -8, 0)},
        'membros': {
            'braco_r': {'dir': (-0.1, -0.45, 0.88), 'alcance': 0.86, 'polo': (-1, 0.3, -0.2), 'ponta': (15, 0), 'torce': -20},
            'braco_l': {'dir': (0.55, 0.15, 0.35), 'alcance': 0.55, 'polo': (1, 0.6, 0.6), 'ponta': (25, 0), 'torce': 30},
            **PERNAS,
        },
        'maos': {'r': ('agarrando', None), 'l': ('aberta', None)},
    },
    'puxa': {
        'coluna': {'pelvis': (0, 0, -5), 'spine_01': (-2, 0, -5), 'spine_02': (-2, 2, -6), 'spine_03': (-2, 3, -6), **OLHA},
        'ombros': {'clavicle_l': (0, -14, 0)},
        'membros': {
            'braco_r': {'dir': (-0.15, -0.85, -0.1), 'alcance': 0.42, 'polo': (-1, 0, 0.3), 'ponta': (20, 0), 'torce': -30},
            'braco_l': {'dir': (0.12, -0.25, 1), 'alcance': 0.96, 'polo': (1, 0.4, 0), 'ponta': (5, 0), 'torce': 20},
            **PERNAS,
        },
        'maos': {'r': ('punho', None), 'l': ('garra-aberta', None)},
    },
    'segura': {
        'coluna': {'pelvis': (0, 0, 2), 'spine_01': (-3, 0, 2), 'spine_02': (-3, 1, 2), 'spine_03': (-3, 1, 2),
                   'neck_01': (-8, 0, 0), 'head': (-8, 2, 2)},
        'ombros': {'clavicle_r': (0, 12, 0), 'clavicle_l': (0, -10, 0)},
        'membros': {
            'braco_l': {'dir': (0.28, -0.3, 0.9), 'alcance': 0.88, 'polo': (1, 0.5, 0), 'ponta': (20, 0), 'torce': 25},
            'braco_r': {'dir': (-0.5, -0.7, 0.45), 'alcance': 0.8, 'polo': (-1, 0.3, -0.4), 'ponta': (25, 0), 'torce': -30},
            'perna_l': {'dir': (0.1, 0.05, -1), 'alcance': 0.97, 'polo': (0, -1, 0), 'ponta': (45, 0)},
            'perna_r': {'dir': (-0.1, 0.1, -1), 'alcance': 0.95, 'polo': (0, -1, 0), 'ponta': (40, 0)},
        },
        'maos': {'l': ('agarrando', None), 'r': ('agarrando', {'index': (10, 10, 5)})},
    },
    'arremessado': {
        'coluna': {'pelvis': (8, 6, 10), 'spine_01': (-10, 4, 8), 'spine_02': (-10, 5, 8), 'spine_03': (-8, 6, 6),
                   'neck_01': (-16, 8, 10), 'head': (-18, 12, 16)},
        'ombros': {'clavicle_l': (0, -12, 0)},
        'membros': {
            'braco_l': {'dir': (0.8, 0.6, 0.35), 'alcance': 0.95, 'polo': (0, 1, -0.6), 'ponta': (-30, 0), 'torce': 20},
            'braco_r': {'dir': (-0.6, 0.7, -0.4), 'alcance': 0.9, 'polo': (-0.4, 0.4, -1), 'ponta': (-20, 0), 'torce': -10},
            'perna_l': {'dir': (0.4, 0.3, -0.85), 'alcance': 0.95, 'polo': (0.3, -1, 0), 'ponta': (20, 0)},
            'perna_r': {'dir': (-0.2, -0.5, -0.6), 'alcance': 0.7, 'polo': (-0.2, -1, 0.5), 'ponta': (-5, 0)},
        },
        'maos': {'l': ('aberta', None), 'r': ('garra', {'pinky': (-15, -15, 0)})},
    },
}


def principal():
    # O paletó abre menos que o sobretudo: eles caem "melhor", como máquinas.
    # Terceira vista: de cabeça para baixo, mergulhando (como fica na cena).
    P.renderizar_poses('clone', POSES, SAIDA, 1.86, {'graus': (16, 5), 'gravata': (30, 10)}, atitude=(155, 0, 20))


principal()
