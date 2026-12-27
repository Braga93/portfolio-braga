# Queda (B7), F1: as poses-chave do escolhido e do clone, posadas a partir das
# referências (material/queda/referencias, ver o LEIAME de lá), e os dois
# cortes. Cada pose sai como um quadro com o material de identificação do
# plano (docs/portfolio/queda/Plano da queda.md): R escolhido, G clones, B luz de trás,
# A silhueta. Quem pinta sobre as capturas é tools/queda_animatic.py.
#
# As poses se descrevem por direções: para onde aponta a cabeça, para onde
# olha o peito e para onde vai cada osso. O quadro é o da tela antes do giro
# da câmera: X para a direita, Z para cima (de onde vem o enxame) e Y para
# longe da câmera. As poses do clone têm +Z na direção do alvo (o braço
# esticado "para cima" aponta para o escolhido); quem monta a cena gira o
# quadro inteiro.
#
# Rodada 2 (2026-12-03), pelas notas do Braga. O escolhido está inconsciente:
# pernas só um pouco dobradas e nunca iguais, braços desiguais, mãos moles e
# pescoço pouco curvado (o vento bate na nuca). O clone é o contrário: olha
# para o escolhido, cotovelo um pouco recolhido, palma virada para ele e dedos
# em garra, como nos vídeos do Braga (material/queda/referencias).
#
# Rodada 3 (2026-12-03), só retoques: os dedos do escolhido ganham uma curva
# leve (ele não tem ossos nos dedos: a curva é uma chave de forma criada aqui,
# sem tocar no arquivo do boneco); o clone arremessado ganha dobras, mão solta
# e olhar; e, nos cortes, os clones usam variantes das poses, com a mão que não
# trabalha semifechada e um pouco mais de dobra em cotovelos e joelhos.
#
# Rodada 4 (2026-12-03), só mãos, pelas fotos da mão do Braga e pelas imagens
# de contato (material/queda/referencias/LEIAME.md): a mão mole dobra mais do
# indicador para o mínimo e o punho cai para o lado do vento (para o céu); a
# garra tem os nós retos; o agarra é um gancho; quem já segura fecha os dedos
# em volta do pulso, com o dorso da mão para a câmera; e, no quase, as duas
# mãos ficam a uns 3 cm.
#
# Rodada 5 (2026-12-03), quatro pontos do Braga. A mão mole do escolhido é
# peso morto: cai do punho para o lado do CHÃO, com a palma para baixo (na
# rodada 4 ela subia para o céu, como o LEIAME pedia, e leu como mão invertida).
# Os braços do fechado vão à vista de lado, com as mãos na barriga. E joelho e
# cotovelo são dobradiças: o script mede quanto cada dobra foge do lado certo
# (--juntas) e acerta os dois joelhos que dobravam de lado, sem tirar o pé do
# lugar.
#
# A câmera olha do mesmo lado que a do site (cena_luz.camera_do_site: 32 m
# atrás e 5 m acima do escolhido, 8,9° para baixo), mas sem perspectiva: a
# 32 m, um corpo de 2 m quase não tem.
#
#   D:/blender/blender.exe -b --factory-startup -P tools/queda_poses.py -- [--barro] [--px=N] [nome ...]
#
# Sem nomes, renderiza tudo e grava material/blender/queda-poses.blend (uma
# pose por quadro da linha do tempo, com marcador). --barro troca o material
# de identificação por um cinza iluminado, para conferir a pose; --px muda os
# pixels por metro (só para conferir de perto: o animatic usa 160).

import math
import os
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..'))
sys.path.insert(0, AQUI)
import clone_agente_poses as CP  # noqa: E402
import escolhido_queda as EQ  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
BARRO = '--barro' in args
SO = [a for a in args if not a.startswith('--')]
PERTO = any(a.startswith('--px=') for a in args)
JUNTAS = '--juntas' in args  # só confere as dobradiças, sem renderizar
SAIDA = os.path.join(RAIZ, 'material', 'queda', 'animatic', 'previa-perto' if PERTO else 'previa' if BARRO else 'poses')
os.makedirs(SAIDA, exist_ok=True)
cena = bpy.context.scene

# Uma pose avulsa cabe em 3,4 m; cada corte diz o seu tamanho. 160 px por metro.
PX_POR_METRO = next((int(a[5:]) for a in args if a.startswith('--px=')), 160)
CELULA_POSE = 3.4
INCLINACAO = math.atan2(5, 32)  # a câmera do site olha o escolhido 8,9° de cima


def V(x, y, z):
    return Vector((x, y, z)).normalized()


# ------------------------------------------------------------------ poses do escolhido
# Deitado de costas, a cabeça para a esquerda da tela e o peito para cima. O
# lado direito dele é o que a câmera vê. Controles FK do Rigify.
#
# 'pescoco' inclina a cabeça a partir do neutro, em graus: positivo para trás.
# O vento bate na nuca, então ela cai pouco para trás. As pernas ficam só um
# pouco dobradas (de 20° a 40° no joelho) e nunca iguais; os pés, soltos.
# 'maos_moles' diz, por mão, quantos graus o punho cede a partir do antebraço
# para o lado do chão (com o antebraço em pé, a mão tomba para o lado dos
# pés), com a palma por dentro da dobra (ver mao_mole_dele). O punho cede
# pouco; o resto da queda fica nos dedos, que 'dedos' curva (ver
# dedos_do_escolhido). 'palmas' diz para onde a palma olha numa mão que pousa.
ESC = {
    # A deriva, o braço direito no alto: o vento ergue um braço de cada vez.
    'desfalecido-a': {
        'cabeca': (-1, 0, 0.28), 'rosto': (0.05, -0.3, 1), 'pescoco': 19, 'dedos': 1.0, 'maos_moles': {'R': 45, 'L': 35},
        'ossos': {
            'spine_fk.003': V(-1, 0, 0.42),
            'upper_arm_fk.R': V(0.7, -0.4, 0.6), 'forearm_fk.R': V(0.3, -0.15, 0.92),
            'upper_arm_fk.L': V(0.95, 0.35, 0.05), 'forearm_fk.L': V(0.9, 0.15, 0.4),
            'thigh_fk.R': V(1, -0.15, 0.38), 'shin_fk.R': V(1, -0.05, -0.12), 'foot_fk.R': V(0.85, -0.25, 0.5),
            'thigh_fk.L': V(1, 0.2, 0.12), 'shin_fk.L': V(0.8, 0.05, -0.55), 'foot_fk.L': V(1, 0.25, 0.05),
        },
    },
    # A deriva, o outro extremo: o braço direito desce para junto do corpo e o
    # esquerdo sobe um pouco; as pernas trocam de altura.
    'desfalecido-b': {
        'cabeca': (-1, 0, 0.24), 'rosto': (0.05, -0.3, 1), 'pescoco': 15, 'dedos': 1.0, 'maos_moles': {'R': 25, 'L': 45},
        'ossos': {
            'spine_fk.003': V(-1, 0, 0.36),
            'upper_arm_fk.R': V(0.9, -0.4, 0.02), 'forearm_fk.R': V(0.9, -0.15, 0.32),
            'upper_arm_fk.L': V(0.85, 0.4, 0.25), 'forearm_fk.L': V(0.8, 0.1, 0.55),
            'thigh_fk.R': V(1, -0.15, 0.07), 'shin_fk.R': V(0.85, -0.05, -0.5), 'foot_fk.R': V(1, -0.25, 0.05),
            'thigh_fk.L': V(1, 0.2, 0.33), 'shin_fk.L': V(1, 0.08, -0.27), 'foot_fk.L': V(0.93, 0.25, 0.33),
        },
    },
    # O quase: um braço sobe mais, com a mão mole. Alcança por acaso. Da rodada
    # 1 ficaram o tronco, os braços e as mãos; mudaram as pernas e o pescoço.
    'quase': {
        'cabeca': (-1, 0, 0.26), 'rosto': (0.05, -0.3, 1), 'pescoco': 19, 'dedos': 1.0, 'maos_moles': {'R': 62, 'L': 35},
        'ossos': {
            'spine_fk.003': V(-1, 0, 0.4),
            'shoulder.R': V(-0.25, -0.75, 0.6),
            'upper_arm_fk.R': V(-0.12, -0.2, 1), 'forearm_fk.R': V(0.1, -0.1, 1),
            'upper_arm_fk.L': V(0.9, 0.3, 0.05), 'forearm_fk.L': V(0.85, 0.15, 0.3),
            'thigh_fk.R': V(1, -0.15, 0.3), 'shin_fk.R': V(1, -0.05, -0.2), 'foot_fk.R': V(0.9, -0.25, 0.4),
            'thigh_fk.L': V(1, 0.2, 0.05), 'shin_fk.L': V(0.8, 0.06, -0.6), 'foot_fk.L': V(1, 0.25, -0.04),
        },
    },
    # O puxado: boneco de pano pendurado pelo pulso direito, a cabeça caída
    # para trás. O tronco sobe na diagonal e as pernas ficam para trás. Da
    # rodada 1 ficou tudo, menos o braço esquerdo (agora aparece do outro lado,
    # à frente do peito, solto e dobrado) e as pernas (uma mais à frente).
    'puxado': {
        'cabeca': (-0.7, 0, 0.7), 'rosto': (0.6, -0.45, 0.6), 'dedos': 1.0, 'maos_moles': {'L': 25, 'R': 65},
        'ossos': {
            'spine_fk.003': V(-0.55, 0, 0.85),
            'neck': V(-0.8, 0, 0.5), 'head': V(-1, 0.1, 0.05),
            'shoulder.R': V(-0.2, -0.55, 0.8),
            'upper_arm_fk.R': V(-0.05, -0.05, 1), 'forearm_fk.R': V(0.05, 0, 1),
            'upper_arm_fk.L': V(0.85, -0.15, 0.1), 'forearm_fk.L': V(0.75, -0.3, -0.55),
            'thigh_fk.R': V(0.85, -0.15, -0.45), 'shin_fk.R': V(0.57, -0.05, -0.82), 'foot_fk.R': V(0.8, -0.15, -0.6),
            'thigh_fk.L': V(0.55, 0.15, -0.8), 'shin_fk.L': V(0.05, 0.05, -1), 'foot_fk.L': V(0.4, 0.15, -0.9),
        },
    },
    # O fechado: recolhido pelas mãos, sem esforço próprio, de cabeça baixa. O
    # corpo fica comprido, numa curva rasa, com os joelhos longe do peito: preso,
    # não encolhido. O braço de perto faz um V à vista: desce colado ao flanco
    # até o cotovelo, na cintura, e o antebraço sobe por fora do casaco até a
    # quina de cima da barriga, onde a mão mole deita sobre ela. O braço de longe
    # vem deitado por cima do corpo e a mão dele cai sobre a de perto. (Subindo em
    # pé por trás do tronco, o punho da manga espetava acima da barriga, em pontas.)
    # (O tronco dele tem uns 25 cm de largura e o ombro fica na linha do flanco:
    # um punho posto 'no meio da barriga' some dentro do casaco. A barriga é uma
    # ladeira que sobe para o fundo: a mão de perto vai deitada nela, com os
    # dedos menos curvos, para não entrar na roupa.)
    # Cruzados no peito, os antebraços apontavam para o fundo da cena e, de lado,
    # só se via um quarto deles: braço atrofiado (rodada 5).
    'fechado': {
        'cabeca': (-1, 0, 0.32), 'rosto': (0.15, -0.3, 1), 'pescoco': -20, 'dedos': 0.6,
        'dobradicas': ['upper_arm_fk.L', 'upper_arm_fk.R'], 'palmas': {'R': (-0.327, 0.38, -0.862), 'L': (-0.48, 0.29, -0.83)},
        'ossos': {
            'spine_fk.002': V(-1, 0, 0.42), 'spine_fk.003': V(-1, 0, 0.58),
            'upper_arm_fk.R': V(0.763, -0.259, -0.592), 'forearm_fk.R': V(0.828, 0.216, 0.517), 'hand_fk.R': V(0.633, 0.767, 0.11),
            'upper_arm_fk.L': V(0.969, 0.218, 0.126), 'forearm_fk.L': V(0.646, -0.739, -0.186), 'hand_fk.L': V(0.349, -0.798, -0.492),
            'thigh_fk.R': V(0.9, -0.15, 0.5), 'shin_fk.R': V(1, -0.05, -0.25), 'foot_fk.R': V(0.92, -0.2, 0.35),
            'thigh_fk.L': V(0.9, 0.2, 0.3), 'shin_fk.L': V(0.7, 0.08, -0.75), 'foot_fk.L': V(0.97, 0.2, -0.2),
        },
    },
}
ORDEM_ESC = ['spine_fk.001', 'spine_fk.002', 'spine_fk.003', 'neck', 'head', 'shoulder.L', 'shoulder.R',
             'upper_arm_fk.L', 'forearm_fk.L', 'hand_fk.L', 'upper_arm_fk.R', 'forearm_fk.R', 'hand_fk.R',
             'thigh_fk.L', 'shin_fk.L', 'foot_fk.L', 'thigh_fk.R', 'shin_fk.R', 'foot_fk.R']

# ------------------------------------------------------------------ poses do clone
# 'ossos' vai no quadro do CORPO: de pé, o peito para -Y, a esquerda em +X e a
# cabeça em +Z. 'tela' vai no quadro da pose, em que +Z é a direção do alvo.
# 'olha' é para onde o rosto vira (quadro da pose): sempre o escolhido.
# 'dobradicas' lista os ossos de cima (coxa, braço) que rodam em volta de si
# mesmos para o joelho ou o cotovelo dobrar do lado certo (ver acertar_dobradica).
# 'joelhos_a_frente' lista os lados ('L', 'R') em que o joelho gira para a
# frente do corpo com o quadril e o pé parados (ver joelho_para_a_frente).
# 'maos': a garra, por mão. 'base' e 'ponta' são os graus das duas falanges,
# 'leque' abre os dedos e 'palma' é para onde a palma olha (quadro do corpo;
# 'palma_tela', quadro da pose). O sentido da mão vem do osso Palm.
#
# Quem mergulha tem o vento vindo do alvo: as pernas vão para trás, de pés
# esticados, e nunca ficam iguais.
PERNAS_1 = {'UpLeg.L_036': V(0.07, -0.08, -1), 'LowLeg.L_037': V(0.05, 0.28, -1), 'Foot.L_038': V(0.02, 0, -1),
            'UpLeg.R_040': V(-0.06, 0.05, -1), 'LowLeg.R_041': V(-0.05, 0.14, -1), 'Foot.R_042': V(-0.02, -0.22, -1)}
PERNAS_2 = {'UpLeg.L_036': V(0.05, 0.06, -1), 'LowLeg.L_037': V(0.04, 0.12, -1), 'Foot.L_038': V(0.02, -0.25, -1),
            'UpLeg.R_040': V(-0.09, -0.14, -1), 'LowLeg.R_041': V(-0.06, 0.32, -1), 'Foot.R_042': V(-0.02, 0.05, -1)}
# As mãos seguem as fotos da mão do Braga (LEIAME das referências). 'base' é o
# nó do dedo e 'ponta' é o resto do dedo: a articulação do meio mais metade da
# de cima, porque o boneco tem dois ossos por dedo. 'cascata' faz a dobra
# crescer do indicador para o mínimo: os dedos nunca dobram todos por igual.
# 'dedao' é o polegar: quanto abre para longe dos dedos e as duas dobras.
GARRA = dict(base=4, ponta=80, leque=1.3, cascata=0.12, dedao=(25, 8, 25))       # mao-garra-aberta: leque, nós retos, polegar bem aberto
GANCHO = dict(base=6, ponta=108, leque=-1.0, cascata=0.08, dedao=(-35, 45, 20))  # mao-gancho: dedos juntos em gancho, polegar oposto
PEGA = dict(base=55, ponta=80, leque=-0.8, cascata=0.05, dedao=(-30, 40, 40))     # mao-pulso-fechada: fechada em volta de um pulso ou tornozelo
PUNHO = dict(base=72, ponta=88, leque=0.0)   # fechada no que pegou
ESPERA = dict(base=30, ponta=56, leque=0.9)  # a mão que não trabalha nas poses avulsas: meia garra, tensa
# No descanso os dedos do clone já vêm abertos uns 45°: leque negativo junta os dedos.
MOLE = dict(base=22, ponta=44, leque=-1.0, cascata=0.38, dedao=(-22, 8, 12))     # mao-solta: dedos juntos, de leve curvados, polegar ao lado do indicador
CLONE = {
    # Nado, a subida: o braço direito vai ao alvo com o cotovelo ainda um pouco
    # recolhido, o punho dobrado para trás e a palma virada para o escolhido.
    'estica': {
        'cabeca': (0, 0, 1), 'rosto': (0.5, -1, 0), 'olha': (0, 0, 1),
        'ossos': dict(PERNAS_1, **{
            'Chest_04': V(-0.04, 0.12, 1),
            'Arm.R_021': V(-0.55, -0.05, 0.85),
            'UpArm.R_022': V(-0.55, -0.4, 0.73), 'LowArm.R_023': V(0.06, -0.1, 1), 'Palm.R_024': V(-0.45, -0.09, 0.89),
            'UpArm.L_08': V(0.3, 0.1, -1), 'LowArm.L_09': V(0.2, -0.32, -0.92), 'Palm.L_010': V(0.12, -0.5, -0.85)}),
        'maos': {'r': dict(GARRA, palma=(0.3, 0, 1)), 'l': dict(ESPERA, palma=(-0.9, 0.3, -0.2))},
    },
    # Nado, o alto: o braço todo esticado, o ombro subindo atrás dele, e a mão
    # em gancho, no instante antes de fechar. O tronco pende para o lado do braço.
    'agarra': {
        'cabeca': (0, 0, 1), 'rosto': (0.5, -1, 0), 'olha': (0, 0, 1),
        'ossos': dict(PERNAS_2, **{
            'Spine_03': V(-0.04, 0, 1), 'Chest_04': V(-0.12, 0.1, 1),
            'Arm.R_021': V(-0.45, -0.05, 0.9),
            'UpArm.R_022': V(-0.12, -0.14, 1), 'LowArm.R_023': V(0, -0.1, 1), 'Palm.R_024': V(0.05, -0.38, 1),
            'UpArm.L_08': V(0.38, -0.05, -1), 'LowArm.L_09': V(0.2, -0.65, -0.75), 'Palm.L_010': V(0.1, -0.8, -0.55)}),
        'maos': {'r': dict(GANCHO, palma=(1, -0.3, 0)), 'l': dict(GARRA, palma=(-0.3, 0.2, -1))},
    },
    # Nado, a puxada: o punho direito chega ao peito, o cotovelo para trás. O
    # outro braço espera junto ao corpo.
    'puxa': {
        'cabeca': (0, 0, 1), 'rosto': (0.5, -1, 0), 'olha': (0, 0, 1),
        'ossos': dict(PERNAS_1, **{
            'Chest_04': V(0.05, 0.1, 1),
            'Arm.R_021': V(-1, 0.15, 0.05),
            'UpArm.R_022': V(-0.45, 0.4, -0.8), 'LowArm.R_023': V(0.55, -0.8, 0.15), 'Palm.R_024': V(0.5, -0.7, 0.4),
            'UpArm.L_08': V(0.32, 0.12, -1), 'LowArm.L_09': V(0.22, -0.4, -0.9), 'Palm.L_010': V(0.15, -0.6, -0.8),
            'UpLeg.R_040': V(-0.08, -0.12, -1), 'LowLeg.R_041': V(-0.06, 0.2, -1)}),
        'maos': {'r': dict(PUNHO, palma=(0, 0.6, 0.8)), 'l': dict(ESPERA, palma=(-0.6, 0.3, -0.7))},
    },
    # Segura: o punho de cima fechado no tornozelo de quem está à frente; a
    # outra mão engancha num vizinho, de lado, na altura do ombro. O corpo fica
    # inclinado uns 20° e o rosto continua no escolhido.
    'segura': {
        'cabeca': (0.34, 0, 0.94), 'rosto': (0.4, -1, -0.15), 'olha': (0, 0, 1),
        'ossos': {
            'Chest_04': V(-0.05, 0.1, 1),
            'Arm.R_021': V(-0.5, 0, 0.87),
            'UpArm.L_08': V(0.85, -0.3, 0.3), 'LowArm.L_09': V(0.75, -0.45, -0.45), 'Palm.L_010': V(0.5, -0.4, -0.75),
            'UpLeg.L_036': V(0.12, -0.1, -1), 'LowLeg.L_037': V(0.1, 0.22, -1), 'Foot.L_038': V(0.05, -0.2, -1),
            'UpLeg.R_040': V(-0.05, -0.2, -1), 'LowLeg.R_041': V(-0.03, 0.3, -1), 'Foot.R_042': V(0, 0.05, -1)},
        'tela': {'UpArm.R_022': V(-0.1, -0.1, 1), 'LowArm.R_023': V(0.04, -0.12, 1), 'Palm.R_024': V(0.06, -0.35, 1)},
        'maos': {'r': dict(PUNHO, palma_tela=(0.4, -1, 0)), 'l': dict(base=45, ponta=68, leque=0.7, palma=(-0.4, 0.1, -0.9))},
    },
    # Escala: sobe por cima dos outros. A mão de cima engancha e puxa, a de
    # baixo empurra na altura do peito, um joelho alto e a outra perna esticada.
    'escala': {
        'cabeca': (-0.12, 0, 1), 'rosto': (0.7, -1, 0), 'olha': (0, 0, 1),
        'ossos': {
            'Spine_03': V(0, -0.1, 1), 'Chest_04': V(-0.06, -0.12, 1),
            'Arm.R_021': V(-0.55, -0.1, 0.83),
            'UpArm.R_022': V(-0.5, -0.45, 0.75), 'LowArm.R_023': V(0.12, -0.38, 0.92), 'Palm.R_024': V(0.15, -0.75, 0.65),
            'UpArm.L_08': V(0.55, -0.15, -0.82), 'LowArm.L_09': V(0.05, -0.9, 0.42), 'Palm.L_010': V(-0.05, -0.95, 0.3),
            'UpLeg.L_036': V(0.22, -0.92, 0.32), 'LowLeg.L_037': V(0.05, 0.1, -1), 'Foot.L_038': V(0.05, -0.75, -0.65),
            'UpLeg.R_040': V(-0.1, 0.18, -1), 'LowLeg.R_041': V(-0.08, 0.42, -1), 'Foot.R_042': V(-0.03, 0.1, -1)},
        'maos': {'r': dict(base=50, ponta=72, leque=0.5, palma=(0, -0.5, -0.85)),
                 'l': dict(base=35, ponta=62, leque=1.0, palma=(0, -0.3, -0.95))},
    },
    # Arremessado A: jogado para fora, caindo de costas, de braços abertos. As
    # direções vão no quadro da pose, como na rodada 1, para o corpo ficar no
    # mesmo lugar; a rodada 3 trouxe as dobras que se veem da câmera (cotovelos,
    # joelhos e uma curva pequena no tronco), a mão solta e o olhar: a cabeça
    # vira para o lado para onde ele é jogado. Na perna direita dele (a da
    # esquerda da imagem) o joelho dobrava de lado, para dentro: lia como joelho
    # quebrado. Agora gira para a frente do corpo, com o quadril e o pé parados
    # (rodada 5). Só rodar a coxa não muda o desenho; reapontar a canela tira o
    # pé do lugar.
    'arremessado': {
        'cabeca': (-0.4, 0.15, 0.9), 'rosto': (0.25, -0.75, 0.65), 'olha': (0.95, -0.25, 0.1), 'olha_ate': 45, 'joelhos_a_frente': ['R'],
        'ossos': {'Spine_03': V(-0.06, -0.08, 1), 'Chest_04': V(-0.14, -0.2, 1)},
        'tela': {
            'UpArm.R_022': V(-1, -0.25, 0.3), 'LowArm.R_023': V(-0.55, -0.35, 0.85), 'Palm.R_024': V(-0.42, -0.52, 0.6),
            'UpArm.L_08': V(1, -0.2, 0.05), 'LowArm.L_09': V(0.85, -0.4, 0.5), 'Palm.L_010': V(0.71, -0.57, 0.24),
            'UpLeg.R_040': V(-0.4, -0.55, -0.8), 'LowLeg.R_041': V(-0.1, 0.1, -1), 'Foot.R_042': V(0.1, -0.29, -0.74),
            'UpLeg.L_036': V(0.75, -0.45, -0.6), 'LowLeg.L_037': V(0.42, 0.15, -0.9), 'Foot.L_038': V(0.56, -0.25, -0.66)},
        'maos': {'r': dict(MOLE, palma_tela=(0.4, -0.5, -0.75)), 'l': dict(MOLE, palma_tela=(-0.4, -0.5, -0.75))},
    },
    # Arremessado B: de cabeça para baixo, um joelho no peito, um braço cruzado.
    # Segue como na rodada 1 (a mão antiga, de clone_agente_poses), menos o joelho
    # da perna estendida: a canela abria para fora, e agora o joelho gira para a
    # frente do corpo, com o quadril e o pé parados (rodada 5).
    'arremessado-b': {
        'cabeca': (0.12, 0, -1), 'rosto': (-0.2, -1, -0.15), 'joelhos_a_frente': ['R'],
        'tela': {
            'Head_06': V(0.1, -0.2, -1),
            'UpArm.R_022': V(0.2, -0.6, 0.5), 'LowArm.R_023': V(-0.9, -0.4, 0.1), 'Palm.R_024': V(-0.9, -0.3, -0.1),
            'UpArm.L_08': V(-0.75, -0.1, -0.6), 'LowArm.L_09': V(-0.8, -0.2, -0.5), 'Palm.L_010': V(-0.75, -0.2, -0.6),
            'UpLeg.R_040': V(0.25, -0.35, 0.95), 'LowLeg.R_041': V(0.6, 0.1, 0.8),
            'UpLeg.L_036': V(-0.55, -0.75, 0.25), 'LowLeg.L_037': V(-0.5, 0.15, 0.9)},
        'maos': {'r': (0.6, 0.0), 'l': (0.15, 0.9)},
    },
}


PARES = [('Arm.R_021', 'Arm.L_07'), ('UpArm.R_022', 'UpArm.L_08'), ('LowArm.R_023', 'LowArm.L_09'),
         ('Palm.R_024', 'Palm.L_010'), ('UpLeg.R_040', 'UpLeg.L_036'), ('LowLeg.R_041', 'LowLeg.L_037'),
         ('Foot.R_042', 'Foot.L_038')]
TROCA = {**dict(PARES), **{b: a for a, b in PARES}}
MAOS = {'r': ('LowArm.R_023', 'Palm.R_024'), 'l': ('LowArm.L_09', 'Palm.L_010')}


def espelhar(pose):
    """A mesma pose com a direita e a esquerda trocadas."""
    vira = lambda v: Vector((-v[0], v[1], v[2]))  # noqa: E731
    troca = lambda d: {TROCA.get(n, n): vira(v) for n, v in d.items()}  # noqa: E731
    nova = {'cabeca': tuple(vira(pose['cabeca'])), 'rosto': tuple(vira(pose['rosto'])),
            'ossos': troca(pose.get('ossos', {})), 'tela': troca(pose.get('tela', {})), 'maos': {}}
    if 'olha' in pose:
        nova['olha'] = tuple(vira(pose['olha']))
    if 'dobradicas' in pose:
        nova['dobradicas'] = [TROCA.get(n, n) for n in pose['dobradicas']]
    if 'joelhos_a_frente' in pose:
        nova['joelhos_a_frente'] = ['L' if lado == 'R' else 'R' for lado in pose['joelhos_a_frente']]
    for lado, m in pose.get('maos', {}).items():
        if isinstance(m, dict):
            m = {c: (tuple(vira(v)) if c.startswith('palma') else v) for c, v in m.items()}
        nova['maos']['l' if lado == 'r' else 'r'] = m
    return nova


def variante(base, ossos=None, tela=None, maos=None):
    """A pose 'base' com algumas direções trocadas e algumas mãos refeitas (a
    palma continua olhando para onde olhava)."""
    pose = CLONE[base]
    nova = dict(pose, ossos=dict(pose.get('ossos', {}), **(ossos or {})), tela=dict(pose.get('tela', {}), **(tela or {})))
    nova['maos'] = {lado: ({c: v for c, v in m.items() if c.startswith('palma')} | maos[lado]) if lado in (maos or {}) else m
                    for lado, m in pose.get('maos', {}).items()}
    return nova


# Nos cortes os corpos aparecem grandes. São as mesmas poses, com um pouco mais
# de dobra em cotovelos e joelhos e com as mãos das referências de contato: a
# que não trabalha vai mole, levada pelo vento (que para o clone vem do alvo),
# e a que já segura fecha em volta do que pegou, com o dorso para a câmera. As
# poses avulsas, que vão virar as sequências, ficam como estão.
CLONE['estica-corte'] = variante('estica', maos={'l': MOLE}, ossos={
    'UpArm.L_08': V(0.42, 0.05, -0.92), 'LowArm.L_09': V(0.16, -0.42, -0.9), 'Palm.L_010': V(0.05, -0.13, -1),
    'UpLeg.L_036': V(0.34, -0.2, -1), 'LowLeg.L_037': V(-0.12, 0.4, -1),
    'UpLeg.R_040': V(-0.1, -0.02, -1), 'LowLeg.R_041': V(-0.4, 0.28, -1)})
CLONE['agarra-corte'] = variante('agarra', maos={'l': dict(MOLE, palma=(-1, 0.2, 0)), 'r': dict(PEGA, palma=(-0.2, 1, 0))}, ossos={
    'UpArm.R_022': V(-0.3, -0.2, 0.93), 'LowArm.R_023': V(0.03, -0.1, 1), 'Palm.L_010': V(0.11, -0.36, -0.93),
    'UpLeg.L_036': V(0.1, -0.08, -1), 'LowLeg.L_037': V(0.42, 0.24, -1),
    'UpLeg.R_040': V(-0.36, -0.22, -1), 'LowLeg.R_041': V(0.06, 0.42, -1)})
CLONE['segura-corte'] = variante('segura', maos={'l': MOLE, 'r': dict(PEGA, palma_tela=(-0.3, 1, 0))},
                                 ossos={'UpLeg.L_036': V(0.26, -0.1, -1), 'LowLeg.L_037': V(-0.1, 0.32, -1), 'LowLeg.R_041': V(-0.36, 0.38, -1)},
                                 tela={'UpArm.R_022': V(-0.3, -0.15, 0.94), 'LowArm.R_023': V(0.05, -0.12, 1)})
CLONE['escala-corte'] = variante('escala', maos={'l': MOLE}, ossos={'LowLeg.R_041': V(-0.02, 0.5, -1)})

# 'estica~' é o espelho de 'estica', e assim por diante.
CLONE.update({nome + '~': espelhar(pose) for nome, pose in list(CLONE.items())})


# ------------------------------------------------------------------ montar
def orientar(rig, cabeca, rosto):
    """Gira o corpo inteiro: o eixo do corpo (pés → cabeça) aponta para
    'cabeca' e o peito olha para 'rosto'. Os dois bonecos, em descanso, ficam
    de pé (+Z) olhando para -Y."""
    z = Vector(cabeca).normalized()
    f = Vector(rosto)
    f = (f - z * f.dot(z)).normalized()
    y = -f
    x = y.cross(z)
    rig.rotation_mode = 'QUATERNION'
    rig.rotation_quaternion = Matrix((x, y, z)).transposed().to_quaternion()
    rig.location = (0, 0, 0)
    bpy.context.view_layer.update()


def ancorar(rig, osso, lugar=(0, 0, 0)):
    """Põe o abdômen (a cabeça do osso) em 'lugar'."""
    bpy.context.view_layer.update()
    rig.location = Vector(lugar) - (rig.matrix_world @ rig.pose.bones[osso].head - rig.location)
    bpy.context.view_layer.update()


def zerar(rig):
    for pb in rig.pose.bones:
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)
        if pb.rotation_mode == 'QUATERNION':
            pb.rotation_quaternion = (1, 0, 0, 0)
        else:
            pb.rotation_euler = (0, 0, 0)
    bpy.context.view_layer.update()


def eixo(rig, nome):
    """Para onde aponta o osso (o eixo Y dele), no mundo."""
    bpy.context.view_layer.update()
    return (CP.mundo(rig, rig.pose.bones[nome]).to_3x3() @ Vector((0, 1, 0))).normalized()


def girar_mundo(rig, nome, q):
    """Gira o osso no lugar, por um giro dado no mundo."""
    pb = rig.pose.bones[nome]
    bpy.context.view_layer.update()
    M = CP.mundo(rig, pb)
    novo = Matrix.Translation(M.translation) @ q.to_matrix().to_4x4() @ M.to_3x3().normalized().to_4x4()
    pb.matrix = rig.matrix_world.inverted() @ novo
    bpy.context.view_layer.update()


# Joelho e cotovelo são dobradiças: o osso de baixo só sai da linha do de cima
# para um lado. No descanso (de pé, em T, olhando para -Y) o joelho dobra para
# trás (+Y) e o cotovelo para a frente (-Y). A direção fica guardada no espaço
# do osso de cima, para valer em qualquer pose.
JUNTAS_CLONE = [('UpLeg.L_036', 'LowLeg.L_037', 1), ('UpLeg.R_040', 'LowLeg.R_041', 1),
                ('UpArm.L_08', 'LowArm.L_09', -1), ('UpArm.R_022', 'LowArm.R_023', -1)]
JUNTAS_DELE = [('thigh_fk.L', 'shin_fk.L', 1), ('thigh_fk.R', 'shin_fk.R', 1),
               ('upper_arm_fk.L', 'forearm_fk.L', -1), ('upper_arm_fk.R', 'forearm_fk.R', -1)]
DOBRA = {}  # (boneco, osso de cima) -> para onde a junta dobra, no espaço do osso de cima


def medir_dobras(rig, juntas, boneco):
    """Com o boneco no descanso."""
    mundo = rig.matrix_world.to_3x3().normalized()
    for cima, _, sinal in juntas:
        osso = (rig.matrix_world @ rig.pose.bones[cima].matrix).to_3x3().normalized()
        DOBRA[boneco, cima] = osso.inverted() @ (mundo @ Vector((0, sinal, 0)))


def dobra_certa(rig, cima, boneco):
    """Para onde a junta dobra agora, no mundo, perpendicular ao osso de cima."""
    t = eixo(rig, cima)
    d = (rig.matrix_world @ rig.pose.bones[cima].matrix).to_3x3().normalized() @ DOBRA[boneco, cima]
    return (d - t * d.dot(t)).normalized()


def conferir_juntas(rig, juntas, boneco, nome):
    """Imprime, por junta, quanto dobra e quanto a dobra foge do lado certo:
    0° é dobra limpa, 90° é dobra de lado e 180° é dobra ao contrário."""
    for cima, baixo, _ in juntas:
        t, s = eixo(rig, cima), eixo(rig, baixo)
        quanto = math.degrees(t.angle(s))
        if quanto < 8:
            print(f'JUNTA {nome:20s} {baixo:15s} dobra {quanto:5.1f}')
            continue
        de_fato = (s - t * s.dot(t)).normalized()
        erro = math.degrees(de_fato.angle(dobra_certa(rig, cima, boneco)))
        print(f'JUNTA {nome:20s} {baixo:15s} dobra {quanto:5.1f}  fora do lado certo {erro:5.1f}')


def acertar_dobradica(rig, cima, para_onde, boneco):
    """Gira o osso de cima em volta de si mesmo (o quadril ou o ombro rodam)
    até a dobradiça apontar para onde o osso de baixo vai. Devolve os graus."""
    t = eixo(rig, cima)
    alvo = Vector(para_onde).normalized()
    alvo = alvo - t * alvo.dot(t)
    if alvo.length < 0.12:
        return 0.0
    alvo.normalize()
    agora = dobra_certa(rig, cima, boneco)
    angulo = math.atan2(t.dot(agora.cross(alvo)), agora.dot(alvo))
    girar_mundo(rig, cima, Quaternion(t, angulo))
    return math.degrees(angulo)


PERNAS_CLONE = {'L': ('UpLeg.L_036', 'LowLeg.L_037', 'Foot.L_038'), 'R': ('UpLeg.R_040', 'LowLeg.R_041', 'Foot.R_042')}


def joelho_para_a_frente(rig, lado, boneco='clone'):
    """Conserta um joelho que dobra de lado sem mexer no que já estava aprovado:
    o quadril e o tornozelo ficam onde estão, e o joelho gira em volta da linha
    quadril-tornozelo até apontar para a frente do corpo. A dobra continua do
    mesmo tamanho, mas passa a ser só para trás da coxa; o pé não sai do lugar
    nem muda de direção."""
    coxa, canela, pe = PERNAS_CLONE[lado]
    pb = rig.pose.bones
    bpy.context.view_layer.update()
    quadril = CP.mundo(rig, pb[coxa]).translation.copy()
    joelho = CP.mundo(rig, pb[canela]).translation.copy()
    tornozelo = CP.mundo(rig, pb[pe]).translation.copy()
    do_pe = eixo(rig, pe)
    linha = tornozelo - quadril
    d = linha.length
    linha.normalize()
    frente = rig.matrix_world.to_3x3().normalized() @ Vector((0, -1, 0))
    para_fora = frente - linha * frente.dot(linha)
    if para_fora.length < 0.2:
        return
    para_fora.normalize()
    c, k = (joelho - quadril).length, (tornozelo - joelho).length
    ao_longo = (c * c - k * k + d * d) / (2 * d)
    novo = quadril + linha * ao_longo + para_fora * math.sqrt(max(c * c - ao_longo * ao_longo, 0.0))
    CP.apontar(rig, coxa, (novo - quadril).normalized())
    acertar_dobradica(rig, coxa, (tornozelo - novo).normalized(), boneco)
    CP.apontar(rig, canela, (tornozelo - novo).normalized())
    CP.apontar(rig, pe, do_pe)


def inclinar_cabeca(rig, graus):
    """Escolhido: inclina a cabeça a partir do neutro, para trás (graus > 0) ou
    para a frente; 40% no pescoço e 60% na cabeça."""
    esquerda = (rig.matrix_world.to_3x3() @ Vector((1, 0, 0))).normalized()
    for nome, parte in (('neck', 0.4), ('head', 0.6)):
        girar_mundo(rig, nome, Quaternion(esquerda, -math.radians(graus * parte)))


CHAVE_DEDOS = 'dedos-moles'


def dedos_do_escolhido(rig):
    """O boneco do escolhido não tem ossos nos dedos, e a malha os traz retos e
    espalmados. Aqui nasce uma chave de forma em 'esc-pele' que dobra os quatro
    dedos num arco suave para o lado da palma (do indicador, 40°, ao mínimo,
    80° na ponta, como em mao-solta.jpg), aproxima-os um pouco e traz o polegar para dentro: mão
    mole, nem punho nem garra. A chave vive só na cena do render; o arquivo do
    boneco não muda. No descanso a mão vai ao longo de X, com a palma para baixo
    e o polegar à frente (-Y)."""
    pele = pele_do_escolhido(rig)
    if not pele.data.shape_keys:
        pele.shape_key_add(name='Basis')
    chave = pele.shape_key_add(name=CHAVE_DEDOS)
    NOS, PONTA, ALTURA, MEIO = 0.698, 0.085, 1.366, 0.012  # a linha dos nós dos dedos, o comprimento, a altura e o meio da mão
    for v in pele.data.vertices:
        x, y, z = v.co
        lado = 1 if x > 0 else -1
        u = abs(x) - NOS
        if u > 0 and z > 1.345:  # um dedo: dobra em arco para a palma
            abertura = math.radians(40 + 40 * min(1, max(0, (y + 0.015) / 0.065)))
            raio = PONTA / abertura
            a = u / raio
            dz = z - ALTURA
            chave.data[v.index].co = (lado * (NOS + (raio + dz) * math.sin(a)),
                                      MEIO + (y - MEIO) * (1 - 0.12 * min(1, u / PONTA)),
                                      ALTURA - raio + (raio + dz) * math.cos(a))
        elif z < 1.348 and 0.64 < abs(x) < 0.70 and y < 0:  # o polegar: gira 18° para junto do indicador
            t = min(1, (abs(x) - 0.64) / 0.05)
            px, py = abs(x) - 0.64, y + 0.002
            c, sn = math.cos(math.radians(18)), math.sin(math.radians(18))
            chave.data[v.index].co = (lado * (0.64 + px * c - py * sn), -0.002 + px * sn + py * c + 0.006 * t, z + 0.004 * t)
    chave.value = 0.0
    return chave


def pele_do_escolhido(rig):
    return next(o for o in bpy.data.objects if o.parent == rig and o.name.startswith('esc-pele'))


def chave_dos_dedos(rig):
    chaves = pele_do_escolhido(rig).data.shape_keys
    return chaves.key_blocks[CHAVE_DEDOS] if chaves and CHAVE_DEDOS in chaves.key_blocks else dedos_do_escolhido(rig)


PALMA_DELE = {}  # a normal da palma do escolhido no espaço do osso da mão (no descanso a palma olha para baixo)


def medir_palma_dele(rig):
    """Com o boneco no descanso."""
    mundo = rig.matrix_world.to_3x3().normalized()
    for lado in 'LR':
        osso = (rig.matrix_world @ rig.pose.bones['hand_fk.' + lado].matrix).to_3x3().normalized()
        PALMA_DELE[lado] = osso.inverted() @ (mundo @ Vector((0, 0, -1)))


QUEDA_DA_MAO = (0.35, 0, -1)  # para o chão e um pouco para os pés (ele cai de costas, a cabeça à esquerda)


def virar_palma_dele(rig, lado, normal):
    """Roda a mão do escolhido em volta do próprio eixo até a palma olhar o
    mais possível para 'normal'. Devolve os graus rodados."""
    mao = 'hand_fk.' + lado
    h = eixo(rig, mao)
    alvo = Vector(normal) - h * Vector(normal).dot(h)
    if alvo.length < 0.05:
        return 0.0
    alvo.normalize()
    n = (rig.matrix_world @ rig.pose.bones[mao].matrix).to_3x3().normalized() @ PALMA_DELE[lado]
    n = (n - h * n.dot(h)).normalized()
    angulo = math.atan2(h.dot(n.cross(alvo)), n.dot(alvo))
    girar_mundo(rig, mao, Quaternion(h, angulo))
    return math.degrees(angulo)


def mao_mole_dele(rig, lado, cai):
    """A mão mole é peso morto (rodada 5; mao-solta.jpg, mao-mole-pendurada.png
    e gemini-escolhido-deriva.jpg): o punho cede 'cai' graus a partir do
    antebraço para o lado do chão e, com o antebraço em pé, tomba para o lado
    dos pés. A palma fica por dentro da dobra, olhando para o chão e para o
    corpo, para os dedos curvarem no mesmo sentido: o dorso fica para o céu e
    as pontas dos dedos nunca apontam para cima."""
    ante, mao = 'forearm_fk.' + lado, 'hand_fk.' + lado
    f, chao = eixo(rig, ante), Vector(QUEDA_DA_MAO).normalized()
    em_volta = f.cross(chao)
    h = f.copy()
    if em_volta.length > 1e-4:
        h = Quaternion(em_volta.normalized(), min(math.radians(cai), f.angle(chao))) @ f
    CP.apontar(rig, mao, h)
    por_dentro = -(f - h * f.dot(h))
    virar_palma_dele(rig, lado, por_dentro if por_dentro.length > 0.05 else chao)


def conferir_maos_dele(rig, nome):
    """Imprime, por mão, quanto o punho cede, se a palma olha para baixo e para
    onde apontam as pontas dos dedos (elevação: negativa é para o chão)."""
    for lado in 'RL':
        f, h = eixo(rig, 'forearm_fk.' + lado), eixo(rig, 'hand_fk.' + lado)
        n = ((rig.matrix_world @ rig.pose.bones['hand_fk.' + lado].matrix).to_3x3().normalized() @ PALMA_DELE[lado]).normalized()
        pontas = (h * math.cos(math.radians(60)) + n * math.sin(math.radians(60))).normalized()  # os dedos curvam uns 60° para a palma
        elev = lambda v: math.degrees(math.asin(max(-1, min(1, v.z))))  # noqa: E731
        aviso = '  << PONTAS PARA O CEU' if pontas.z > 0.3 else ''
        print(f'MAO   {nome:20s} {lado}  punho cede {math.degrees(f.angle(h)):5.1f}  antebraco {elev(f):6.1f}  mao {elev(h):6.1f}  '
              f'palma {elev(n):6.1f}  pontas {elev(pontas):6.1f}{aviso}')


def posar_escolhido(rig, nome, lugar=(0, 0, 0)):
    pose = ESC[nome]
    zerar(rig)
    orientar(rig, pose['cabeca'], pose['rosto'])
    de_baixo = {cima: baixo for cima, baixo, _ in JUNTAS_DELE}
    for osso in ORDEM_ESC:
        if osso in pose['ossos']:
            CP.apontar(rig, osso, pose['ossos'][osso])
            if osso in pose.get('dobradicas', ()):
                acertar_dobradica(rig, osso, pose['ossos'][de_baixo[osso]], 'ele')
    if 'pescoco' in pose:
        inclinar_cabeca(rig, pose['pescoco'])
    for lado, cai in pose.get('maos_moles', {}).items():
        mao_mole_dele(rig, lado, cai)
    for lado, normal in pose.get('palmas', {}).items():
        virar_palma_dele(rig, lado, normal)
    chave_dos_dedos(rig).value = pose.get('dedos', 0.0)
    ancorar(rig, 'torso', lugar)


ROSTO = []  # a frente do rosto do clone, no espaço do osso da cabeça (medida no descanso)


def olhar(rig, direcao, limite=68.0):
    """Clone: vira o rosto para 'direcao' até onde o pescoço deixa; 40% no
    pescoço e 60% na cabeça."""
    pb = rig.pose.bones
    for nome in ('Neck_05', 'Head_06'):
        pb[nome].rotation_quaternion = (1, 0, 0, 0)
    bpy.context.view_layer.update()
    rosto = (CP.mundo(rig, pb['Head_06']).to_3x3().normalized() @ ROSTO[0]).normalized()
    em_volta, angulo = rosto.rotation_difference(Vector(direcao).normalized()).to_axis_angle()
    angulo = min(angulo, math.radians(limite))
    girar_mundo(rig, 'Neck_05', Quaternion(em_volta, angulo * 0.4))
    girar_mundo(rig, 'Head_06', Quaternion(em_volta, angulo * 0.6))


def olhar_para(rig, ponto):
    olhar(rig, Vector(ponto) - CP.mundo(rig, rig.pose.bones['Head_06']).translation)


def normal_da_palma(rig, lado):
    bpy.context.view_layer.update()
    return (CP.mundo(rig, rig.pose.bones[MAOS[lado][1]]).to_3x3().normalized() @ CP.NORMAL_PALMA[lado]).normalized()


def virar_mao(rig, lado, direcao, normal):
    """Aponta a mão para 'direcao' com a palma virada o mais possível para
    'normal'. O giro vem do antebraço (até 90° para cada lado), como num braço
    de verdade; o punho só completa o que faltar, até 40°."""
    ante, palma = MAOS[lado]
    pb = rig.pose.bones
    partida = pb[ante].rotation_quaternion.copy()
    normal = Vector(normal).normalized()

    def tentar(graus):
        pb[ante].rotation_quaternion = partida
        pb[palma].rotation_quaternion = (1, 0, 0, 0)
        girar_mundo(rig, ante, Quaternion(eixo(rig, ante), math.radians(graus)))
        CP.apontar(rig, palma, direcao)
        return normal_da_palma(rig, lado).dot(normal)

    tentar(max(range(-90, 91, 10), key=tentar))
    e, n = eixo(rig, palma), normal_da_palma(rig, lado)
    alvo = normal - e * normal.dot(e)
    if alvo.length > 1e-4:
        alvo.normalize()
        falta = math.atan2(e.dot(n.cross(alvo)), n.dot(alvo))
        girar_mundo(rig, palma, Quaternion(e, max(-0.7, min(0.7, falta))))


def dedos(rig, lado, base, ponta, leque, polegar=1.0, cascata=0.0, dedao=None):
    """Dobra os dedos para a palma: 'base' e 'ponta' são os graus da primeira
    e da segunda falange. 'leque' abre os dedos para fora do dedo médio (o
    polegar, mais que os outros). 'cascata' faz a dobra crescer do indicador
    (1 - cascata) para o mínimo (1 + cascata). 'dedao' põe o polegar à mão:
    (quanto abre para longe dos dedos, dobra da base, dobra da ponta), em graus;
    sem ele, 'polegar' só dobra o polegar mais ou menos que os outros."""
    n = normal_da_palma(rig, lado)
    ind = CP.mundo(rig, CP.osso_dedo(rig, 1, 1, lado)).translation
    mini = CP.mundo(rig, CP.osso_dedo(rig, 4, 1, lado)).translation
    para_o_indicador = (ind - mini).normalized()
    abre = {0: 3.0, 1: 1.5, 2: 0.5, 3: -0.5, 4: -1.5}
    for dedo in range(5):
        peso = 1 + cascata * (dedo - 2.5) / 1.5 if dedo else 1.0
        for falange, graus in ((1, base), (2, ponta)):
            osso = CP.osso_dedo(rig, dedo, falange, lado)
            if osso is None:
                continue
            d = eixo(rig, osso.name)
            if falange == 1:
                de_lado = (para_o_indicador - d * para_o_indicador.dot(d)).normalized()
                a = math.radians(dedao[0] if dedo == 0 and dedao else leque * abre[dedo] * 10)
                d = (d * math.cos(a) + de_lado * math.sin(a)).normalized()
            if dedo == 0:
                g = math.radians(dedao[falange] if dedao else graus * 0.6 * polegar)
            else:
                g = math.radians(graus * peso)
            para_a_palma = (n - d * n.dot(d)).normalized()
            CP.apontar(rig, osso.name, (d * math.cos(g) + para_a_palma * math.sin(g)).normalized())


def posar_clone(rig, nome, lugar=(0, 0, 0), giro=None):
    """giro: matriz 3×3 que gira o quadro inteiro da pose (para os cortes)."""
    pose = CLONE[nome]
    giro = giro or Matrix.Identity(3)
    zerar(rig)
    orientar(rig, giro @ Vector(pose['cabeca']), giro @ Vector(pose['rosto']))
    corpo = rig.matrix_world.to_3x3().normalized()  # o quadro do corpo, no mundo
    maos = pose.get('maos', {})
    de_baixo = {cima: baixo for cima, baixo, _ in JUNTAS_CLONE}

    def no_mundo(osso):
        if osso in pose.get('tela', {}):
            return (giro @ pose['tela'][osso]).normalized()
        if osso in pose.get('ossos', {}):
            return (corpo @ pose['ossos'][osso]).normalized()
        return None

    for osso in CP.CADEIA:
        d = no_mundo(osso)
        lado = {'Palm.R_024': 'r', 'Palm.L_010': 'l'}.get(osso)
        if d is None or (lado and isinstance(maos.get(lado), dict)):  # a mão em garra é virada depois
            continue
        CP.apontar(rig, osso, d)
        if osso in pose.get('dobradicas', ()):
            acertar_dobradica(rig, osso, no_mundo(de_baixo[osso]), 'clone')
    if 'olha' in pose:
        olhar(rig, giro @ Vector(pose['olha']), pose.get('olha_ate', 68.0))
    for lado, m in maos.items():
        if isinstance(m, dict):
            normal = giro @ Vector(m['palma_tela']) if 'palma_tela' in m else corpo @ Vector(m['palma'])
            virar_mao(rig, lado, no_mundo(MAOS[lado][1]), normal)
            dedos(rig, lado, m['base'], m['ponta'], m['leque'], m.get('polegar', 1.0), m.get('cascata', 0.0), m.get('dedao'))
        else:
            CP.mao(rig, lado, *m)
    for lado in pose.get('joelhos_a_frente', ()):
        joelho_para_a_frente(rig, lado)
    ancorar(rig, 'Spine_03', lugar)


def carregar():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    ele = EQ.carregar(RAIZ)
    zerar(ele)
    medir_palma_dele(ele)
    medir_dobras(ele, JUNTAS_DELE, 'ele')
    caminho = os.path.join(RAIZ, 'material', 'blender', 'clone-agente-rig.blend')
    with bpy.data.libraries.load(caminho, link=False) as (src, dst):
        dst.objects = [n for n in src.objects if n.startswith('clone-')]
    for o in dst.objects:
        cena.collection.objects.link(o)
    clone = bpy.data.objects['clone-rig']
    for pb in clone.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    CP.medir_palmas(clone)  # deixa o clone no descanso, de pé e olhando para -Y
    ROSTO[:] = [CP.mundo(clone, clone.pose.bones['Head_06']).to_3x3().normalized().inverted() @ Vector((0, -1, 0))]
    medir_dobras(clone, JUNTAS_CLONE, 'clone')
    return ele, clone


def copiar(rig, nome):
    """Outra cópia do clone (o esqueleto novo e as malhas, que dividem os dados)."""
    novo = rig.copy()
    novo.name = nome
    cena.collection.objects.link(novo)
    for filho in [o for o in bpy.data.objects if o.parent == rig]:
        c = filho.copy()
        c.parent = novo
        for m in c.modifiers:
            if m.type == 'ARMATURE':
                m.object = novo
        cena.collection.objects.link(c)
    return novo


def malhas(rig):
    return [o for o in bpy.data.objects if o.parent == rig and o.type == 'MESH']


def mostrar(visiveis):
    for o in bpy.data.objects:
        if o.type in ('MESH', 'ARMATURE'):
            dono = o if o.type == 'ARMATURE' else o.parent
            o.hide_render = dono not in visiveis


# ------------------------------------------------------------------ materiais e luz
def material_id(nome, cor):
    """Emite a cor de identificação (R ou G puro) e responde só em azul à luz
    de trás."""
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nos, elos = m.node_tree.nodes, m.node_tree.links
    nos.clear()
    sai = nos.new('ShaderNodeOutputMaterial')
    soma = nos.new('ShaderNodeAddShader')
    emite = nos.new('ShaderNodeEmission')
    emite.inputs['Color'].default_value = (*cor, 1)
    difuso = nos.new('ShaderNodeBsdfDiffuse')
    difuso.inputs['Color'].default_value = (0, 0, 1, 1)
    elos.new(emite.outputs[0], soma.inputs[0])
    elos.new(difuso.outputs[0], soma.inputs[1])
    elos.new(soma.outputs[0], sai.inputs['Surface'])
    return m


def material_barro():
    m = bpy.data.materials.new('barro')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.6, 0.6, 0.6, 1)
    b.inputs['Roughness'].default_value = 0.8
    return m


def vestir(rig, material):
    for o in malhas(rig):
        for i in range(len(o.data.materials)):
            o.data.materials[i] = material


def sol(nome, direcao, energia):
    """Um sol que brilha na direção dada (de onde vem para onde vai)."""
    d = bpy.data.lights.new(nome, 'SUN')
    d.energy, d.angle = energia, 0.1
    o = bpy.data.objects.new(nome, d)
    cena.collection.objects.link(o)
    o.rotation_euler = Vector(direcao).normalized().to_track_quat('-Z', 'Y').to_euler()
    return o


def preparar_render():
    for nome in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            cena.render.engine = nome
            break
        except TypeError:
            continue
    mundo = bpy.data.worlds.new('mundo-queda')
    mundo.use_nodes = True
    fundo = mundo.node_tree.nodes['Background']
    fundo.inputs['Color'].default_value = (0.5, 0.5, 0.5, 1) if BARRO else (0, 0, 0, 1)
    fundo.inputs['Strength'].default_value = 0.35 if BARRO else 0.0
    cena.world = mundo
    cena.render.film_transparent = True
    cena.view_settings.view_transform = 'Standard'
    cena.view_settings.look = 'None'
    ims = cena.render.image_settings
    ims.file_format, ims.color_mode, ims.color_depth = 'PNG', 'RGBA', '8'
    cd = bpy.data.cameras.new('camera-queda')
    cd.type = 'ORTHO'
    cam = bpy.data.objects.new('camera-queda', cd)
    cena.collection.objects.link(cam)
    cena.camera = cam
    return cam


def enquadrar(cam, centro, metros):
    centro = Vector(centro)
    cam.location = centro + Vector((0, -math.cos(INCLINACAO), math.sin(INCLINACAO))) * 30
    cam.rotation_euler = (centro - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam.data.ortho_scale = metros
    lado = round(metros * PX_POR_METRO)
    cena.render.resolution_x = cena.render.resolution_y = lado
    cena.render.resolution_percentage = 100


def renderizar(nome):
    if JUNTAS:
        return
    cena.render.filepath = os.path.join(SAIDA, nome + '.png')
    bpy.ops.render.render(write_still=True)
    print('QUADRO', nome)


def ponta(rig, osso):
    bpy.context.view_layer.update()
    return rig.matrix_world @ rig.pose.bones[osso].tail


def giro_para(direcao, frente=(0.3, -1, 0), rosto=(0.5, -1, 0)):
    """Matriz que leva o +Z da pose do clone à direção dada (o clone mergulha
    para lá), com o peito virado o mais possível para 'frente'."""
    z = Vector(direcao).normalized()
    f = Vector(frente)
    f = (f - z * f.dot(z)).normalized()
    y = -f
    x = y.cross(z)
    base = Matrix((x, y, z)).transposed()
    # a pose foi escrita com +Z no alvo e o peito para 'rosto': desfaz esse quadro
    z0 = Vector((0, 0, 1))
    f0 = Vector((rosto[0], rosto[1], 0)).normalized()
    y0 = -f0
    x0 = y0.cross(z0)
    return base @ Matrix((x0, y0, z0)).transposed().inverted()


def levar_mao(rig, pose, direcao, mao, alvo, frente=(0.3, -1, 0), olha=None, pega=False):
    """Posa o clone mergulhando em 'direcao' e o desloca até a ponta da palma
    'mao' ('r' ou 'l') ficar em 'alvo'. 'olha': o ponto do escolhido que ele
    encara. Com 'pega', o que vai para 'alvo' é o miolo da mão fechada (3 cm à
    frente da palma), para os dedos fecharem em volta do que ela segura."""
    posar_clone(rig, pose, giro=giro_para(direcao, frente, CLONE[pose]['rosto']))
    palma = MAOS[mao][1]
    ponto = ponta(rig, palma)
    if pega:
        ponto = ponto + normal_da_palma(rig, mao) * 0.03 - eixo(rig, palma) * 0.02
    rig.location += Vector(alvo) - ponto
    bpy.context.view_layer.update()
    if olha is not None:
        olhar_para(rig, olha)


def pontos_da_mao(rig, osso, raio=0.21):
    """Os vértices das malhas do boneco a menos de 'raio' do punho, no mundo."""
    import numpy as np
    bpy.context.view_layer.update()
    punho = np.array(CP.mundo(rig, rig.pose.bones[osso]).translation)
    grafo = bpy.context.evaluated_depsgraph_get()
    achados = []
    for o in malhas(rig):
        avaliado = o.evaluated_get(grafo)
        malha = avaliado.to_mesh()
        co = np.empty(len(malha.vertices) * 3, dtype=np.float32)
        malha.vertices.foreach_get('co', co)
        avaliado.to_mesh_clear()
        M = np.array(avaliado.matrix_world)
        mundo = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
        achados.append(mundo[np.linalg.norm(mundo - punho, axis=1) < raio])
    return np.concatenate(achados)


def aproximar(rig, mao, ele, mao_dele, direcao, vao=0.03):
    """Desloca o clone ao longo de 'direcao' até a mão dele ficar a 'vao'
    metros da mão do escolhido (a menor distância entre as duas malhas)."""
    import numpy as np
    d = Vector(direcao).normalized()
    for _ in range(10):
        a, b = pontos_da_mao(rig, MAOS[mao][1]), pontos_da_mao(ele, 'hand_fk.' + mao_dele)
        dist = float(np.sqrt(((a[:, None, :] - b[None, :, :]) ** 2).sum(axis=2)).min())
        if abs(dist - vao) < 0.003:
            break
        rig.location += d * (dist - vao) * 0.8
    print('VAO', round(dist, 3))
    return dist


# ------------------------------------------------------------------ os cortes
def antes(alvo, direcao, falta):
    """O ponto que fica 'falta' metros antes do alvo, para quem vem em 'direcao'."""
    return Vector(alvo) - Vector(direcao).normalized() * falta


def corte_quase(ele, clones):
    """0,71 a 0,75: a garra do clone desce até quase tocar a mão mole dele."""
    posar_escolhido(ele, 'quase')
    mao_dele = ponta(ele, 'hand_fk.R')
    vem = (0.3, 0.05, -1)
    levar_mao(clones[0], 'estica-corte', vem, 'r', antes(mao_dele + Vector((0.1, 0, 0.02)), vem, 0.2), olha=mao_dele)
    aproximar(clones[0], 'r', ele, 'R', vem)  # mao-quase.png: a garra e a mão mole a uns 3 cm
    olhar_para(clones[0], mao_dele)
    return [ele, clones[0]], (-0.2, 0, 1.05), 3.8


def corte_alcance_a(ele, clones):
    """0,82: a primeira mão já o segura pelo pulso; as outras três chegam em
    garra, cada uma de um lado e numa pose."""
    posar_escolhido(ele, 'puxado')
    pb = ele.pose.bones
    onde = lambda osso: ele.matrix_world @ pb[osso].head  # noqa: E731
    peito = onde('spine_fk.003')
    levar_mao(clones[0], 'agarra-corte', (0.1, 0, -1), 'r', ponta(ele, 'forearm_fk.R') + Vector((0, 0, -0.02)), frente=(-0.4, -1, 0), olha=onde('head'), pega=True)
    vem = (0.8, 0.1, -0.6)
    levar_mao(clones[1], 'estica-corte', vem, 'r', antes(onde('neck') + Vector((-0.1, 0, 0.1)), vem, 0.3), frente=(0.3, -1, 0), olha=onde('neck'))
    vem = (-0.45, -0.1, -0.9)
    levar_mao(clones[2], 'escala-corte~', vem, 'l', antes(onde('spine_fk.002') + Vector((0.1, -0.1, 0.1)), vem, 0.34), frente=(0.5, -1, 0), olha=peito)
    vem = (-0.9, 0.1, -0.42)
    levar_mao(clones[3], 'estica-corte~', vem, 'l', antes(onde('shin_fk.R') + Vector((0.05, 0, 0.05)), vem, 0.36), frente=(0.2, -1, 0), olha=onde('shin_fk.R'))
    return [ele] + clones[:4], (0.1, 0, 0.85), 4.6


def corte_alcance_b(ele, clones):
    """0,88: o último quadro. Quatro mãos fechadas nele; o corpo recolhido."""
    posar_escolhido(ele, 'fechado')
    pb = ele.pose.bones
    onde = lambda osso: ele.matrix_world @ pb[osso].head  # noqa: E731
    peito = onde('spine_fk.003')
    levar_mao(clones[0], 'agarra-corte', (0.55, 0.05, -1), 'r', onde('upper_arm_fk.R') + Vector((0.04, 0, 0.0)), frente=(-0.5, -1, 0), olha=onde('head'), pega=True)
    # a segunda mão fecha no braço de longe dele, que passa por cima do peito: é quase o mesmo lugar da
    # tela em que ela pegava o cotovelo na rodada 4
    levar_mao(clones[1], 'segura-corte', (0.05, -0.1, -1), 'r', onde('upper_arm_fk.L').lerp(ponta(ele, 'upper_arm_fk.L'), 0.7), frente=(0.3, -1, 0), olha=peito, pega=True)
    levar_mao(clones[2], 'agarra-corte~', (-0.4, 0.05, -1), 'l', onde('shin_fk.R').lerp(ponta(ele, 'shin_fk.R'), 0.45), frente=(0.6, -1, 0), olha=peito, pega=True)
    levar_mao(clones[3], 'segura-corte~', (-0.85, 0.1, -0.6), 'l', ponta(ele, 'shin_fk.L') + Vector((-0.07, 0, 0.03)), frente=(0.1, -1, 0), olha=peito, pega=True)
    return [ele] + clones[:4], (0.15, 0, 0.9), 4.4


CORTES = {'corte-quase': corte_quase, 'corte-alcance-a': corte_alcance_a, 'corte-alcance-b': corte_alcance_b}


# ------------------------------------------------------------------ principal
def chavear(rig, quadro):
    rig.keyframe_insert('location', frame=quadro)
    rig.keyframe_insert('rotation_quaternion', frame=quadro)
    for pb in rig.pose.bones:
        caminho = 'rotation_quaternion' if pb.rotation_mode == 'QUATERNION' else 'rotation_euler'
        if rig.name == 'clone-rig' or pb.name in ORDEM_ESC:
            pb.keyframe_insert(caminho, frame=quadro)
    if rig.name != 'clone-rig':
        chave_dos_dedos(rig).keyframe_insert('value', frame=quadro)


def principal():
    ele, clone = carregar()
    cam = preparar_render()
    if BARRO:
        barro = material_barro()
        vestir(ele, barro)
        vestir(clone, barro)
        sol('chave', (0.5, 0.8, -0.6), 3.0)
        sol('preenche', (-0.7, 0.6, 0.1), 0.8)
    else:
        vestir(ele, material_id('id-escolhido', (1, 0, 0)))
        vestir(clone, material_id('id-clone', (0, 1, 0)))
    # A luz de trás são três sóis: dois de trás, um de cada lado (acendem as
    # duas bordas de um corpo em pé, e continuam valendo quando o quadro gira
    # na tela), e um de cima, 20° atrás da vertical (acende o dorso de um corpo
    # deitado). Nas poses avulsas do clone o quadro está de cabeça para baixo
    # (o +Z é o alvo), então "de cima" ali é de baixo.
    def luzes(sinal, nome):
        return [sol(f'tras-esq-{nome}', (0.64, -0.77, -0.2 * sinal), 0.0), sol(f'tras-dir-{nome}', (-0.64, -0.77, -0.2 * sinal), 0.0),
                sol(f'tras-cima-{nome}', (0, -0.35, -0.94 * sinal), 0.0)]

    def acender(grupo, liga):
        for luz, energia in zip(grupo, (3.0, 3.0, 2.5)):
            luz.data.energy = energia if liga and not BARRO else 0.0

    de_cima, de_baixo = luzes(1, 'cena'), luzes(-1, 'clone')
    acender(de_cima, True)
    clones = [clone] + [copiar(clone, f'clone-{i}') for i in range(1, 4)]

    quer = lambda nome: not SO or nome in SO  # noqa: E731
    # Cada pose avulsa é chaveada no seu quadro antes do render: o render
    # reavalia a animação, e uma pose sem chave voltaria à do quadro anterior.
    quadro = 1
    for nome in ESC:
        if quer('esc-' + nome):
            cena.frame_set(quadro)
            posar_escolhido(ele, nome)
            conferir_juntas(ele, JUNTAS_DELE, 'ele', 'esc-' + nome)
            conferir_maos_dele(ele, 'esc-' + nome)
            chavear(ele, quadro)
            cena.timeline_markers.new('esc-' + nome, frame=quadro)
            mostrar([ele])
            enquadrar(cam, (0, 0, 0), CELULA_POSE)
            renderizar('esc-' + nome)
        quadro += 1
    acender(de_cima, False)
    acender(de_baixo, True)
    for nome in [n for n in CLONE if not n.endswith('~') and not n.endswith('-corte')]:
        if quer('clone-' + nome):
            cena.frame_set(quadro)
            posar_clone(clone, nome)
            conferir_juntas(clone, JUNTAS_CLONE, 'clone', 'clone-' + nome)
            chavear(clone, quadro)
            cena.timeline_markers.new('clone-' + nome, frame=quadro)
            mostrar([clone])
            enquadrar(cam, (0, 0, 0), CELULA_POSE)
            renderizar('clone-' + nome)
        quadro += 1
    acender(de_baixo, False)
    acender(de_cima, True)
    if not SO and not BARRO and not JUNTAS:
        mostrar([ele, clone])
        destino = os.path.join(RAIZ, 'material', 'blender', 'queda-poses.blend')
        bpy.ops.wm.save_as_mainfile(filepath=destino)
        print('BLEND', destino)
    # Os cortes vêm depois de gravar o arquivo: são montados sem chaves.
    for nome, montar in CORTES.items():
        if not quer(nome):
            continue
        for rig in [ele] + clones:
            if rig.animation_data:
                rig.animation_data_clear()
        chaves = pele_do_escolhido(ele).data.shape_keys
        if chaves and chaves.animation_data:
            chaves.animation_data_clear()
        visiveis, centro, metros = montar(ele, clones)
        for i, rig in enumerate(visiveis):
            conferir_juntas(rig, JUNTAS_DELE if rig == ele else JUNTAS_CLONE, 'ele' if rig == ele else 'clone', f'{nome}/{"ele" if rig == ele else i}')
        mostrar(visiveis)
        enquadrar(cam, centro, metros)
        renderizar(nome)


# tools/queda_quadros.py importa as poses e o render daqui sem rodar a F1.
if __name__ == '__main__':
    principal()
