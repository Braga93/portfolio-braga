# B7, etapa 5, passo 3: as poses-chave do escolhido.
#
# Um homem comum caindo, não um herói posando. Regras da pesquisa (aba
# "Etapa 5" do plano):
# - nunca arqueado e firme (o arco é a posição estável; ele gira porque não a
#   tem): quadril solto, costas um pouco curvadas;
# - nada simétrico: o giro nasce de um ombro mais baixo, de uma perna dobrada;
# - as mãos procuram apoio (o reflexo de quem cai), abrem e voltam, nunca
#   ficam mortas;
# - juntas sempre um pouco dobradas (alcance < 1), salvo onde uma força estica
#   o membro (o giro chato, o puxão).
#
# As seis poses, no quadro do corpo (a atitude no ar vem da cena, no site):
#   debatendo-a, debatendo-b: duas fases da luta por equilíbrio;
#   giro-chato: braços e pernas abertos pela força do giro (Baumgartner);
#   quase: a torção para fugir da mão, cabeça virada para o enxame;
#   puxado: o tranco quando a primeira mão o pega;
#   fechado: o corpo que se fecha (O Juízo Final, Michelangelo).
#
# Prévia: cada pose de três quartos e de lado, e a silhueta no tamanho de 80
# px. O pano está aberto por um vento genérico (as molas são o passo 7).
#
#   D:/blender/blender.exe -b material/blender/b7-bonecos-etapa5.blend -P tools/bonecos_poses_escolhido.py -- <pasta>

import os
import sys

from mathutils import Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..'))
sys.path.insert(0, AQUI)
import bonecos_pose as P  # noqa: E402

SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(RAIZ, 'material', 'bonecos', 'etapa5')
os.makedirs(SAIDA, exist_ok=True)


def mao_no_rosto(esq, lado, tipo):
    """Fechado: a mão tapa metade do rosto (o condenado de Michelangelo)."""
    R = P.quadro(esq, 'head')
    cabeca = esq.pose.bones['head'].head
    alvo = cabeca + R @ Vector((0.035, -0.13, 0.07))
    aponta = R @ Vector((-0.35, -0.1, 1))
    P.alvo_em(esq, lado, tipo, alvo, aponta, R @ Vector((0.6, 0.3, -1)), torce=-70)


def mao_na_barriga(esq, lado, tipo):
    """Fechado: o outro braço cruza a barriga e segura o lado do corpo."""
    R = P.quadro(esq, 'spine_01')
    base = esq.pose.bones['spine_01'].head
    alvo = base + R @ Vector((0.1, -0.17, 0.06))
    P.alvo_em(esq, lado, tipo, alvo, R @ Vector((1, 0.35, 0.1)), R @ Vector((-1, 0.2, -0.6)), torce=80)


# coluna: graus (X frente, Y esquerda, Z vira à esquerda) por osso, em ordem.
# membros: direção no quadro do peito/quadril, alcance, polo (para onde a
# junta aponta), ponta (dobra da mão/pé), torce (giro da mão em volta do
# antebraço).
POSES = {
    'debatendo-a': {
        'coluna': {
            'pelvis': (-6, 4, 6),
            'spine_01': (8, 0, 4),
            'spine_02': (7, -3, 5),
            'spine_03': (5, -6, 6),
            'neck_01': (6, 4, -10),
            'head': (4, 6, -14),
        },
        'ombros': {'clavicle_l': (0, 0, 0), 'clavicle_r': (0, -8, 0)},
        'membros': {
            'braco_l': {'dir': (1, -0.15, 0.75), 'alcance': 0.86, 'polo': (0.2, 1, -0.6), 'ponta': (-15, 0), 'torce': 20},
            'braco_r': {'dir': (-0.85, -0.55, -0.15), 'alcance': 0.86, 'polo': (-0.3, 0.8, -0.5), 'ponta': (20, 0), 'torce': -30},
            'perna_l': {'dir': (0.25, -0.3, -0.85), 'alcance': 0.85, 'polo': (0.2, -1, 0.3), 'ponta': (-10, 0)},
            'perna_r': {'dir': (-0.12, 0.3, -0.95), 'alcance': 0.94, 'polo': (-0.1, -1, -0.1), 'ponta': (25, 0)},
        },
        'maos': {'l': ('aberta', {'pinky': (10, 10, 5)}), 'r': ('agarrando', {'index': (-10, -10, 0)})},
    },
    'debatendo-b': {
        'coluna': {
            'pelvis': (4, -5, -8),
            'spine_01': (-4, -3, -6),
            'spine_02': (-5, -4, -7),
            'spine_03': (-3, -6, -8),
            'neck_01': (-8, -3, 6),
            'head': (-10, -6, 12),
        },
        'ombros': {'clavicle_l': (0, 10, 0), 'clavicle_r': (0, 0, 0)},
        'membros': {
            'braco_l': {'dir': (-0.2, -0.95, 0.1), 'alcance': 0.78, 'polo': (0.8, 0.3, -0.6), 'ponta': (30, 0), 'torce': 40},
            'braco_r': {'dir': (-0.75, 0.55, 0.45), 'alcance': 0.9, 'polo': (-0.2, 0.2, -1), 'ponta': (-20, 0), 'torce': 10},
            'perna_l': {'dir': (0.3, 0.08, -0.95), 'alcance': 0.93, 'polo': (0.3, -1, 0), 'ponta': (20, 0)},
            'perna_r': {'dir': (-0.1, 0.35, -0.7), 'alcance': 0.62, 'polo': (0, -1, -0.6), 'ponta': (35, 0)},
        },
        'maos': {'l': ('garra', None), 'r': ('aberta', {'index': (8, 5, 0), 'middle': (5, 5, 0)})},
    },
    'giro-chato': {
        'coluna': {
            'pelvis': (0, 3, 0),
            'spine_01': (-4, 0, 2),
            'spine_02': (-3, 2, 0),
            'spine_03': (-2, 3, -3),
            'neck_01': (-12, 8, 4),
            'head': (-14, 14, 10),
        },
        'ombros': {'clavicle_l': (0, -6, 0), 'clavicle_r': (0, -10, 0)},
        'membros': {
            'braco_l': {'dir': (1, 0.35, 0.05), 'alcance': 0.95, 'polo': (0, 1, -0.3), 'ponta': (-25, 0), 'torce': 30},
            'braco_r': {'dir': (-0.9, 0.15, 0.45), 'alcance': 0.8, 'polo': (0, 1, -0.6), 'ponta': (-10, 8), 'torce': -15},
            'perna_l': {'dir': (0.6, 0.25, -0.75), 'alcance': 0.97, 'polo': (0.3, -1, 0), 'ponta': (30, 0)},
            'perna_r': {'dir': (-0.4, 0.2, -0.9), 'alcance': 0.8, 'polo': (-0.3, -1, 0.2), 'ponta': (25, 0)},
        },
        'maos': {'l': ('aberta', None), 'r': ('aberta', {'ring': (12, 8, 4), 'pinky': (15, 10, 5)})},
    },
    'quase': {
        'coluna': {
            'pelvis': (-4, 0, 22),
            'spine_01': (4, -3, -10),
            'spine_02': (4, -4, -14),
            'spine_03': (2, -5, -14),
            'neck_01': (-10, -4, -20),
            'head': (-14, -6, -30),
        },
        'ombros': {'clavicle_l': (0, 0, 0), 'clavicle_r': (0, 12, 0)},
        'membros': {
            'braco_l': {'dir': (-0.15, -0.8, 0.25), 'alcance': 0.45, 'polo': (1, 0.3, -0.6), 'ponta': (30, 0), 'torce': 60},
            'braco_r': {'dir': (-0.6, 0.35, 0.75), 'alcance': 0.88, 'polo': (-0.4, -0.2, -1), 'ponta': (-25, 0), 'torce': -20},
            'perna_l': {'dir': (0.15, 0.4, -0.65), 'alcance': 0.6, 'polo': (0, -1, -0.5), 'ponta': (35, 0)},
            'perna_r': {'dir': (-0.1, -0.25, -0.95), 'alcance': 0.95, 'polo': (0, -1, 0), 'ponta': (10, 0)},
        },
        'maos': {'l': ('punho', {'index': (-20, -25, -15)}), 'r': ('aberta', {'thumb': (10, 0, 0)})},
    },
    'puxado': {
        'coluna': {
            'pelvis': (6, 0, -4),
            'spine_01': (-7, 2, -3),
            'spine_02': (-8, 3, -2),
            'spine_03': (-6, 2, 0),
            'neck_01': (-12, 3, 4),
            'head': (-16, 4, 8),
        },
        'ombros': {'clavicle_l': (0, 12, 0), 'clavicle_r': (0, -16, 0)},
        'membros': {
            'braco_l': {'dir': (0.3, -0.25, 0.92), 'alcance': 0.93, 'polo': (0.3, 0.6, -0.3), 'ponta': (-30, 0), 'torce': 0},
            'braco_r': {'dir': (-0.85, 0.35, 0.2), 'alcance': 0.9, 'polo': (-0.2, 0.6, -0.8), 'ponta': (-15, 5), 'torce': -40},
            'perna_l': {'dir': (0.06, 0.08, -1), 'alcance': 0.99, 'polo': (0, -1, 0), 'ponta': (40, 0)},
            'perna_r': {'dir': (-0.18, -0.35, -0.7), 'alcance': 0.68, 'polo': (-0.1, -1, 0.4), 'ponta': (-5, 0)},
        },
        'maos': {'l': ('aberta', {'middle': (6, 4, 0)}), 'r': ('garra', {'pinky': (-10, -10, 0)})},
    },
    'fechado': {
        'coluna': {
            'pelvis': (10, 0, 4),
            'spine_01': (10, 2, -4),
            'spine_02': (9, 3, -5),
            'spine_03': (7, 2, -6),
            'neck_01': (14, 2, -6),
            'head': (16, 6, -18),
        },
        'ombros': {'clavicle_l': (0, -4, 6), 'clavicle_r': (0, 0, -6)},
        'membros': {
            'braco_l': {'em': mao_no_rosto},
            'braco_r': {'em': mao_na_barriga},
            'perna_l': {'dir': (0.04, -0.62, -0.62), 'alcance': 0.58, 'polo': (0.05, -1, 0.5), 'ponta': (25, 0)},
            'perna_r': {'dir': (-0.02, -0.5, -0.72), 'alcance': 0.62, 'polo': (-0.05, -1, 0.45), 'ponta': (30, 0)},
        },
        'maos': {'l': ('aberta', {'index': (10, 15, 10), 'middle': (12, 15, 10), 'ring': (14, 15, 8)}), 'r': ('agarrando', None)},
    },
}


def principal():
    P.renderizar_poses('escolhido', POSES, SAIDA, 1.79)


principal()
