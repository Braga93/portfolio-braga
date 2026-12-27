# Pílulas, a entrada do gigante (docs/portfolio/pilulas/Roteiro da entrada.md, E3 · O movimento): a animação
# com chaves, num arquivo só e numa linha do tempo só, uma parte por vez. Lê
# material/pilulas/modelo/gigante.blend (que não é alterado) e grava
# material/pilulas/modelo/gigante-entrada.blend, com todas as partes já feitas.
#
# Rodar (fora do Git ficam o .blend e as saídas):
#   D:/blender/blender.exe -b material/pilulas/modelo/gigante.blend --python-exit-code 1
#       -P tools/gigante_entrada.py -- <parte> material/pilulas/diagnostico/movimento [so-curvas] [nome=...] [mistura=...] [mola=...] [mola_cabeca=...] [mola_maos=...] [pilula=a|b|c]
# <parte> é a que se mede e se renderiza: cabeca, maos, dedos, pilulas (a câmera da cena e uma de perto) ou inteira (a entrada toda, só a câmera da cena). Sai <saída>/<parte>-curvas.json (o que a
# mesa de fluidez lê: tools/gigante_fluidez.py) e os quadros em barro, <saída>/<parte>/cena-NNNN.png
# (a câmera da cena) e lado-NNNN.png (de perfil). Com so-curvas, não renderiza.
#
# Os tempos vêm do ritmo aprovado (E2, a duração média, 12 s), em segundos da entrada:
#   0 a brasa · 0,6 o olho · 2,0 a cabeça · 5,5 as mãos · 9,5 a oferta · 12,0 a espera.
# A mola (E4) é a que o Braga escolheu em 2026-12-21: 8% na cabeça e 4% nas mãos; mola=0 dá a E3 como
# ficou, e mola=..., mola_cabeca=... e mola_maos=... servem para comparar. Luz, névoa e textura são da E5.
import json
import math
import os
import sys

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
sys.path.insert(0, AQUI)
sys.path.insert(0, os.path.join(RAIZ, 'material', 'skills-blender', 'blender-camera-framing', 'scripts'))
import camera_frame as CF  # noqa: E402  (a skill de enquadramento)
import gigante_pose as gp  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PARTE = args[0] if args else 'cabeca'
SAI = os.path.abspath(args[1]) if len(args) > 1 else os.path.join(RAIZ, 'material', 'pilulas', 'diagnostico', 'movimento')   # completo: com um caminho relativo o Blender grava os quadros na raiz do disco C
SO_CURVAS = 'so-curvas' in args[2:]          # refaz as chaves e as medidas, sem renderizar os quadros
OPCOES = dict(a.split('=', 1) for a in args[2:] if '=' in a)
NOME = OPCOES.get('nome', PARTE)             # o nome das saídas, para pôr duas opções lado a lado (nome=dedos-b)
MISTURA = float(OPCOES.get('mistura', 0.0))  # dedos: 0 é a curva do gesto aprovado; acima disso, sai e assenta mais devagar
# E4: quanto cada ação passa do ponto antes de assentar. O Braga escolheu, em 2026-12-21: "mola c para a
# cabeça 8% e mola b para as mãos 4%". mola=... muda as duas de uma vez (mola=0 é a E3, sem mola).
MOLA = dict(cabeca=float(OPCOES.get('mola_cabeca', OPCOES.get('mola', 0.08))), maos=float(OPCOES.get('mola_maos', OPCOES.get('mola', 0.04))))
MOLA_DE, MOLA_ATE = 0.50, 1.22               # a onda da mola, em frações da janela de cada ação (o máximo cai a 86%)
MODELO = os.path.join(RAIZ, 'material', 'pilulas', 'modelo')
ARQUIVO = os.path.join(MODELO, 'gigante-entrada.blend')
os.makedirs(os.path.join(SAI, NOME), exist_ok=True)

cena = bpy.context.scene
arm = bpy.data.objects['Gigante']
cam = bpy.data.objects['Camera']
QPS = cena.render.fps
T_CABECA, T_MAOS, T_OFERTA, T_ESPERA = 2.0, 5.5, 9.5, 12.0
quadro_de = lambda t: 1 + round(t * QPS)
Q_FIM = quadro_de(T_ESPERA + 1.0)
cena.frame_start, cena.frame_end = 1, Q_FIM


def peso(u):
    """Começa devagar e termina mais devagar ainda: a velocidade é u²(1 − u)³, com o pico a 40% do
    tempo e 46% do caminho (a receita pede de 35% a 65%); a freada ocupa os outros 60%."""
    u = min(max(u, 0.0), 1.0)
    return u ** 3 * (20 - 45 * u + 36 * u ** 2 - 10 * u ** 3)


def na_janela(t, janela):
    a, b = janela
    return peso((t - a) / (b - a))


def com_mola(t, janela, mola):
    """A curva aprovada, com a mola por cima (E4): uma onda só, lisa, que nasce quando a ação já freia,
    leva-a a passar do ponto (o máximo é a 86% da janela) e some um pouco depois do fim dela. A ação
    passa do alvo e volta sem parar no caminho. Com a mola em zero é a curva aprovada, sem mudar nada.
    (A primeira forma, chegar devagar ao ponto mais alto e voltar, deixava tudo parado lá em cima.)"""
    a, b = janela
    u = (t - a) / (b - a)
    w = (u - MOLA_DE) / (MOLA_ATE - MOLA_DE)
    return peso(u) + (mola * 256 * w ** 4 * (1 - w) ** 4 if mola > 0.0 and 0.0 < w < 1.0 else 0.0)   # w⁴(1 − w)⁴: nasce e some sem tranco


def angulo(q):
    """O ângulo de um giro, em graus, pelo seno: perto de zero o cosseno perde a precisão e a curva ganha um degrau."""
    return 2 * math.degrees(math.atan2(Vector((q.x, q.y, q.z)).length, abs(q.w)))


# === a cabeça ==========================================================================================
# O caminho 2B das pranchas: recua e depois sobe. A primeira versão foi aprovada em 2026-12-20; no mesmo
# dia, depois da pesquisa de fluidez (docs/animation/receita-da-fluidez.md, "A pausa viva"), o Braga
# mandou fazer na cabeça o mesmo que nas mãos. O que entrou:
#   chega   a antecipação: antes de recuar, a cabeça vem 1,5 cm para perto, devagar;
#   deita   quem é arrastado: ao sair para trás, o rosto ainda deita 2,5° a mais, e só depois se ergue;
#   sobe    a cauda longa: a cabeça ainda assenta quando as mãos começam a vir (a pausa viva).
# Cada canal tem a sua janela, em segundos a partir do começo da cabeça (2,0 s da entrada); a
# antecipação começa antes, sobre o fim do olho. Nenhum começa nem para na mesma chave que outro.
CHEGA, DEITA = 0.015, 2.5
CABECA = dict(chega=(-0.45, 0.20), deita=(-0.20, 0.50), recua=(0.05, 2.20), gira=(0.50, 3.00), sobe=(0.95, 3.90))
# O giro da cabeça (achado em 2026-12-21, na exportação para o site): até aqui o modo de giro do osso era
# posto antes de gp.zerar, que volta todos os ossos para XYZ. As chaves de giro gravavam o quaternion,
# que o osso em XYZ não lê, e a cabeça só andava: nos quadros em barro das E3 e E4 ela nunca inclinou
# (os 22° de "deita" e "gira", com a mola, ficaram só nas medidas). Posto lado a lado, o Braga escolheu, no
# mesmo dia: "Inclina, como as pranchas". É o padrão; giro_cabeca=0 dá a cabeça como ela saía nas E3 e E4.
GIRA_CABECA = OPCOES.get('giro_cabeca', '1') == '1'
pb = arm.pose.bones['cabeca']
gp.zerar(arm)
pb.rotation_mode = 'QUATERNION'              # depois do zerar
bpy.context.view_layer.update()
alta = pb.matrix.copy()
gp.cabeca_na_lente(arm, cam)
bpy.context.view_layer.update()
baixa = pb.matrix.copy()
l0, r0, _ = baixa.decompose()
l1, r1, _ = alta.decompose()
if r0.dot(r1) < 0:
    r1.negate()
DA_CABECA = [o.name for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(('Cabeca', 'Cabelo', 'Oculos'))]


ergue = r0.inverted() @ r1                    # o giro que desfaz a inclinação: r1 = r0 @ ergue
GIRO_TOTAL = math.degrees(ergue.angle)


def cabeca_em(t):
    k = {n: com_mola(t - T_CABECA, CABECA[n], MOLA['cabeca'] if n == 'gira' else 0.0) for n in CABECA}   # a mola: no erguer do rosto (na subida, 6 mm não se viam)
    perto = -CHEGA * k['chega'] + (l1.y - l0.y + CHEGA) * k['recua']                 # ao longo do olhar: negativo é para perto da câmera
    graus = -DEITA * k['deita'] + (GIRO_TOTAL + DEITA) * k['gira']                   # negativo é deitar mais
    onde = Vector((l0.x + (l1.x - l0.x) * k['sobe'], l0.y + perto, l0.z + (l1.z - l0.z) * k['sobe']))
    return Matrix.LocRotScale(onde, r0 @ Quaternion(ergue.axis, math.radians(graus)), Vector((1, 1, 1))), dict(perto=perto, giro=graus, altura=(l1.z - l0.z) * k['sobe'])


# === as mãos chegando ==================================================================================
# Pelas pranchas aprovadas e pelo vídeo de referência do Braga: os punhos vêm do fundo em pé, com as
# costas da mão para a câmera, em linha reta; param perto (3 cm atrás do lugar aprovado); tombam para a
# frente em volta do pulso enquanto o pulso avança esses 3 cm, e chegam com a palma para cima. A mão é a
# fechada aprovada (material/pilulas/modelo/punho-fechado.npz, de material/pilulas/provas/exportar_punho.py).
FUNDO, ATRAS = 0.30, 0.03                    # de onde vêm (atrás da parada) e a parada (atrás do lugar aprovado), em metros
RECUO = 7.0                                  # a antecipação: o punho deita 7° para trás antes de tombar
# Segundos a partir do começo das mãos. A esquerda sai 0,125 s depois da direita: juntas, mas não
# na mesma chave (receita, regra 2). Nenhuma janela começa nem acaba a menos de três quadros de outra.
# Refeito em 2026-12-20 pela pesquisa de fluidez (docs/animation/receita-da-fluidez.md, "A pausa viva"):
# na primeira versão os punhos paravam de todo por 0,6 s e tombavam em 0,7 s, e o Braga disse que "a
# pausa seguida do movimento brusco deixou sem fluidez". Agora as frases se sobrepõem e nada para:
#   viaja   a viagem em pé tem uma cauda longa, que ainda anda devagar na pausa (a pausa viva);
#   recua   a antecipação: o punho deita para trás, no sentido contrário do tombo;
#   avanca  o pulso sai antes e puxa; o punho, arrastado, fica para trás e só depois vai;
#   tomba   o tombo dura o dobro de antes e acaba numa cauda longa: é a parada do punho cerrado.
# As janelas foram escolhidas para nenhum começo nem parada medidos cair a menos de três quadros de
# outro, contando as duas mãos. (Uma subida de 8 mm do pulso na antecipação foi testada e saiu: quase
# não se via, e punha mais dois começos e duas paradas por mão; o arco já vem do punho girando no pulso.)
MAOS = dict(viaja=(0.00, 2.90), recua=(1.75, 2.40), avanca=(2.25, 3.70), tomba=(2.50, 4.00))
ATRASO = dict(R=0.0, L=0.125)
punho = np.load(os.path.join(MODELO, 'punho-fechado.npz'))
PULSO = Vector(punho['pulso'])
EM_PE = lambda graus: Quaternion((1.0, 0.0, 0.0), math.radians(-(90.0 - graus)))   # 0: em pé, os nós para cima; 90: no lugar, a palma para cima
punhos = {}
for lado, espelho in (('R', 1.0), ('L', -1.0)):
    me = bpy.data.meshes.new(f'Punho.{lado}')
    v = (punho['v'] - punho['pulso']) * np.array([espelho, 1.0, 1.0])          # a origem do objeto é o pulso
    tri = punho['tri'] if espelho > 0 else punho['tri'][:, ::-1]
    me.from_pydata(v.tolist(), [], tri.tolist())
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(f'Punho.{lado}', me)
    cena.collection.objects.link(o)
    o.rotation_mode = 'QUATERNION'
    punhos[lado] = (o, Vector((PULSO.x * espelho, PULSO.y, PULSO.z)))


def punho_em(t, lado):
    s = t - T_MAOS - ATRASO[lado]
    k = {n: com_mola(s, MAOS[n], MOLA['maos'] if n == 'tomba' else 0.0) for n in MAOS}             # a mola: no tombo (no avanço do pulso, 1 mm não se via)
    _, no_lugar = punhos[lado]
    partes = dict(viaja=FUNDO * (1 - k['viaja']), avanca=ATRAS * (1 - k['avanca']), tomba=-RECUO * k['recua'] + (90.0 + RECUO) * k['tomba'])
    return no_lugar + Vector((0.0, partes['viaja'] + partes['avanca'], 0.0)), EM_PE(partes['tomba']), partes


# === os dedos abrindo ==================================================================================
# O gesto aprovado em 2026-12-20 (material/pilulas/diagnostico/gesto.mp4), como dado: material/pilulas/
# modelo/mao-abrindo.npz, de material/pilulas/provas/exportar_gesto.py. Lá ele dura 4,5 s; aqui toca
# nos 2,5 s da oferta (a duração média), com a mesma curva. Começa 0,2 s antes de a oferta começar,
# sobre a cauda do tombo, para as duas frases se sobreporem (a pausa viva da receita). Cada quadro é
# uma chave de forma na malha do punho.
abre = np.load(os.path.join(MODELO, 'mao-abrindo.npz'))
ABRINDO = abre['p'].astype(np.float64)
DURA_DEDOS, T_DEDOS = 2.5, T_OFERTA - 0.2


def dedos_em(t, lado):
    """Os pontos da mão (em relação ao pulso, mão direita) no instante t, e quanto do gesto já passou."""
    s = min(max((t - T_DEDOS - ATRASO[lado]) / DURA_DEDOS, 0.0), 1.0)
    s = ((1 - MISTURA) * s + MISTURA * (3 * s ** 2 - 2 * s ** 3)) * (len(ABRINDO) - 1)
    i = min(int(s), len(ABRINDO) - 2)
    return ABRINDO[i] * (1 - (s - i)) + ABRINDO[i + 1] * (s - i), s / (len(ABRINDO) - 1)


for lado, (o, _) in punhos.items():
    espelho = np.array([1.0 if lado == 'R' else -1.0, 1.0, 1.0])
    o.shape_key_add(name='fechada')
    qa, qb = quadro_de(T_DEDOS + ATRASO[lado]), quadro_de(T_DEDOS + ATRASO[lado] + DURA_DEDOS)
    for q in range(qa + 1, qb + 1):
        forma = o.shape_key_add(name=f'abre.{q:04d}', from_mix=False)
        forma.data.foreach_set('co', (dedos_em((q - 1) / QPS, lado)[0] * espelho).ravel())
        for quadro, valor in ((q - 1, 0.0), (q, 1.0)) + (((q + 1, 0.0),) if q < qb else ()):
            forma.value = valor
            forma.keyframe_insert('value', frame=quadro)

# === as pílulas ========================================================================================
# E4. O que o Braga pediu: a pílula "de forma alguma deve brotar do nada dentro da mão" (ela vai dentro
# do punho desde o primeiro quadro); fica solta acima da palma na oferta e na espera, e não pousa (a
# prancha 4B); e, dos primeiros vídeos, "as pílulas não parecem interagir e não estão naturais nas
# mãos, parecem mais dois PNGs". O estudo (material/pilulas/provas/pilula_estudo.py) achou o motivo: no
# caminho antigo a pílula ia em linha reta do meio do punho ao lugar aprovado, chegava com 40% do gesto
# e ficava parada no ar enquanto a palma ainda se mexia 13 mm por baixo dela. Agora:
#   presa   até os dedos a soltarem, a pílula é rígida com o punho (no meio dele, escondida);
#   âncora  o lugar aprovado, preso à palma: acompanha a palma quadro a quadro enquanto a mão abre
#           (o encaixe rígido dos pontos da pele debaixo da pílula, entre a mão aberta e cada quadro);
#   alvo    do lugar no punho à âncora, na janela SAI_DO_PUNHO (a curva de peso);
#   mola    a pílula não é posta no alvo: é puxada para ele por uma mola amortecida, a 240 passos por
#           segundo, e segue a palma com um atraso pequeno (2 mm). No site será a mesma conta, por
#           quadro, com dt. Três jeitos de mola foram medidos (duro, médio, solto) e deram a mesma
#           imagem: de 1,5 a 3,5 mm de diferença com a pílula à vista. Por isso a escolha não é a mola.
# A escolha (pilula=a, b ou c) é o que a pílula faz além de acompanhar a palma:
#   a  só acompanha a palma;
#   b  sobe e assenta: quando os dedos a soltam, sobe 6 mm além do lugar, ao longo da normal da
#      palma, e volta devagar (o máximo a 37,5% da janela: sobe devagar, assenta mais devagar ainda);
#   c  sobe, assenta e gira: além disso, sai do punho 35° virada, em volta da normal da palma, e se
#      alinha devagar, passando 2° do ponto antes de assentar.
# A pílula é um objeto solto no mundo (Capsula.R, a vermelha, e Capsula.L, a azul), com chaves de lugar
# e de giro; no fim fica exatamente no lugar e no giro aprovados.
PILULA = OPCOES.get('pilula', 'b')
JEITO = dict(w0=9.0, zeta=0.60, tau=0.10)    # a mola do lugar (frequência e amortecimento) e o tempo do giro
SOBE, GIRA = dict(a=(0.0, 0.0), b=(0.006, 0.0), c=(0.006, 35.0))[PILULA]   # metros além do lugar; graus de que ela parte virada
SOBE_JANELA, GIRA_JANELA = (0.90, 2.90), (0.25, 2.45)   # segundos depois de os dedos começarem a abrir
SOBE, GIRA = float(OPCOES.get('sobe', SOBE)), float(OPCOES.get('gira', GIRA))   # sobe=... e gira=... só para testar
# rola=1: o pedido do Braga em 2026-12-21, "se desse para dar um efeito de que ela rola ao se movimentar
# na mão". A pílula gira em volta do próprio comprimento enquanto se move na mão (a folga de 7,7 mm
# continua: ela não pousa). Primeiro foi medido o rolar de verdade, sem escorregar, pelo quanto ela
# anda sobre a palma: dá só uns 90° à vista, e para trás (ela rola mais escondida no punho e volta um
# pouco ao assentar). Não se lê como rolar. Por isso o giro é desenhado: VOLTAS voltas na janela
# ROLA_JANELA, com a curva de peso (sai devagar, assenta mais devagar ainda), no sentido em que ela
# anda ao sair dos dedos. Termina em voltas inteiras, no giro aprovado.
# risco=1: uma cápsula lisa, de uma cor, girando em volta do próprio comprimento é igual em todos os
# ângulos; sem uma marca o rolar não se vê. O risco é uma linha fina, clara, ao longo dela, como a
# impressão de uma cápsula de verdade (proposta minha, aprovada com o rolar).
# Aprovado pelo Braga em 2026-12-21 ("Sim, fica assim"): a B, rolando uma volta, com a linha clara. É o
# padrão; rola=0 e risco=0 dão a pílula sem rolar e sem a linha, para comparar.
ROLA, RISCO = OPCOES.get('rola', '1') == '1', OPCOES.get('risco', '1') == '1'
VOLTAS = float(OPCOES.get('voltas', 1.0))
ROLA_JANELA = (0.40, 2.90)                   # segundos depois de os dedos começarem a abrir; a posição assenta aos 2,66 s
SAI_DO_PUNHO = tuple(float(x) for x in OPCOES.get('sai', '0.25,1.00').split(','))   # segundos depois de os dedos começarem a abrir (sai=a,b só para testar)
PASSOS = 10                                  # passos da mola por quadro (240 por segundo)
gigante = json.load(open(os.path.join(MODELO, 'gigante.json'), encoding='utf-8'))
C_SOLTA = np.array(gigante['pilula']) - np.array(punho['pulso'])   # o lugar aprovado, solta acima da palma (em relação ao pulso, mão direita)
C_PRESA = np.array(punho['pilula']) - np.array(punho['pulso'])     # o meio do punho fechado
TRIS = [tuple(int(i) for i in f) for f in punho['tri']]
_pele = BVHTree.FromPolygons([tuple(p) for p in ABRINDO[-1]], TRIS).find_nearest(Vector(C_SOLTA))[0]
N_PALMA = np.array((Vector(C_SOLTA) - _pele).normalized())
PALMA = np.where((np.linalg.norm(ABRINDO[-1] - np.array(_pele), axis=1) < 0.026) & (((C_SOLTA - ABRINDO[-1]) @ N_PALMA) > 0.004))[0]
ANCORA, GIRO_PALMA = [], []
for f in range(len(ABRINDO)):                 # o movimento rígido da palma, da mão aberta a cada quadro do gesto (Kabsch)
    X, Y = ABRINDO[-1][PALMA], ABRINDO[f][PALMA]
    mx, my = X.mean(0), Y.mean(0)
    Us, _, Vt = np.linalg.svd((Y - my).T @ (X - mx))
    R = Us @ np.diag([1.0, 1.0, float(np.sign(np.linalg.det(Us) * np.linalg.det(Vt)))]) @ Vt
    ANCORA.append(R @ C_SOLTA + my - R @ mx)
    q = Matrix(R.tolist()).to_quaternion()
    if GIRO_PALMA and q.dot(GIRO_PALMA[-1]) < 0:
        q.negate()
    GIRO_PALMA.append(q)


def ancora_em(t, lado):
    """A âncora da pílula e o giro da palma no instante t, no espaço da mão (em relação ao pulso)."""
    s = min(max((t - T_DEDOS - ATRASO[lado]) / DURA_DEDOS, 0.0), 1.0)
    s = ((1 - MISTURA) * s + MISTURA * (3 * s ** 2 - 2 * s ** 3)) * (len(ABRINDO) - 1)
    i = min(int(s), len(ABRINDO) - 2)
    c = ANCORA[i] * (1 - (s - i)) + ANCORA[i + 1] * (s - i)
    q = GIRO_PALMA[i].slerp(GIRO_PALMA[i + 1], s - i)
    if lado == 'L':                           # a outra mão é o espelho: o lugar troca o x; o giro, o y e o z
        c, q = c * np.array([-1.0, 1.0, 1.0]), Quaternion((q.w, q.x, -q.y, -q.z))
    return Vector(c), q


def onda(u):
    """Uma subida que volta: nasce devagar, tem o máximo (1) a 37,5% e some mais devagar ainda."""
    return u ** 3 * (1.0 - u) ** 5 / (0.375 ** 3 * 0.625 ** 5) if 0.0 < u < 1.0 else 0.0


def pilula_no_tempo(lado, eixo, raio):
    """O lugar e o giro da pílula em cada quadro da entrada, no mundo, onde a âncora está e quanto ela
    já rolou (radianos, em volta do próprio comprimento, antes do acerto para voltas inteiras)."""
    espelho = 1.0 if lado == 'R' else -1.0
    de_lado = eixo.cross(Vector(N_PALMA * np.array([espelho, 1.0, 1.0]))).normalized()   # andar nesta direção, na palma, faz rolar
    rolou, antes = 0.0, None
    presa_na_mao = Vector(C_PRESA * np.array([espelho, 1.0, 1.0]))
    normal_na_mao = Vector(N_PALMA * np.array([espelho, 1.0, 1.0]))
    q0 = ancora_em(0.0, lado)[1]
    dt = 1.0 / (QPS * PASSOS)
    k = 1.0 - math.exp(-dt / JEITO['tau'])
    X = V = Q = Q2 = None
    quadros = []
    for n in range((Q_FIM - 1) * PASSOS + 1):
        t = n * dt
        s = t - T_DEDOS - ATRASO[lado]
        onde, giro, _ = punho_em(t, lado)
        c, q = ancora_em(t, lado)
        presa, ancora, b = onde + giro @ presa_na_mao, onde + giro @ c, na_janela(s, SAI_DO_PUNHO)
        vira = Quaternion(normal_na_mao, espelho * math.radians(GIRA * (1.0 - com_mola(s, GIRA_JANELA, 0.06 if GIRA else 0.0))))   # c: parte virada e se alinha
        if X is None or s <= SAI_DO_PUNHO[0]:     # presa: rígida com o punho; a velocidade dela é a do punho
            V = (presa - X) / dt if X is not None else Vector((0.0, 0.0, 0.0))
            X, Q = presa.copy(), giro @ q0 @ vira
            Q2 = Q.copy()
        else:                                     # solta: a mola puxa para o alvo; o giro segue em dois estágios (sai e assenta devagar)
            alvo = presa.lerp(ancora, b) + giro @ (q @ normal_na_mao) * (SOBE * onda((s - SOBE_JANELA[0]) / (SOBE_JANELA[1] - SOBE_JANELA[0])))   # b e c: sobe além do lugar e volta
            V = V + (JEITO['w0'] ** 2 * (alvo - X) - 2.0 * JEITO['zeta'] * JEITO['w0'] * V) * dt
            X = X + V * dt
            Q2 = Q2.slerp(giro @ q0.slerp(q, b) @ vira, k)
            Q = Q.slerp(Q2, k)
        na_palma = (giro @ q).inverted() @ (X - ancora)   # onde ela está, na palma deste instante
        if antes is not None and s > SAI_DO_PUNHO[0]:
            rolou += (na_palma - antes).dot(de_lado) / raio
        antes = na_palma
        if n % PASSOS == 0:
            quadros.append((X.copy(), Q.copy(), ancora.copy(), giro.inverted() @ (X - onde), rolou))
    return quadros


capsulas, CORES = {}, dict(R=(0.62, 0.10, 0.08, 1.0), L=(0.10, 0.20, 0.62, 1.0))
EIXO, ROLAGEM, riscos = {}, {}, {}
for lado, (_, pulso_no_lugar) in punhos.items():
    de = bpy.data.objects[f'Pilula.{lado}']
    me = de.data.copy()
    me.transform(de.matrix_world)             # a pílula no lugar aprovado, no mundo
    me.transform(Matrix.Translation(-(pulso_no_lugar + Vector(C_SOLTA * np.array([1.0 if lado == 'R' else -1.0, 1.0, 1.0])))))   # a origem do objeto é o centro dela
    o = bpy.data.objects.new(f'Capsula.{lado}', me)
    cena.collection.objects.link(o)
    o.rotation_mode = 'QUATERNION'
    pv = np.array([list(v.co) for v in me.vertices])
    eixo = Vector(np.linalg.svd(pv - pv.mean(0), full_matrices=False)[2][0])   # o comprimento da pílula
    radial = pv - np.outer(pv @ np.array(eixo), np.array(eixo))
    raio = float(np.linalg.norm(radial, axis=1).max())
    no_tempo = pilula_no_tempo(lado, eixo, raio)
    fim = no_tempo[-1][4]
    voltas = round(fim / (2 * math.pi)) or (1 if fim >= 0 else -1)
    acerto = voltas * 2 * math.pi / fim if abs(fim) > 0.5 else 0.0   # voltas inteiras: para no giro aprovado
    EIXO[lado], ROLAGEM[lado] = eixo, dict(raio_mm=round(raio * 1000, 2), sem_acerto_graus=round(math.degrees(fim), 1), voltas=voltas, acerto=round(acerto, 4))
    capsulas[lado] = (o, no_tempo, acerto)
    if RISCO:                                 # a linha fina ao longo da pílula, virada para a câmera quando ela está parada
        centro = pulso_no_lugar + Vector(C_SOLTA * np.array([1.0 if lado == 'R' else -1.0, 1.0, 1.0]))
        e1 = cam.matrix_world.translation - centro
        e1 = (e1 - eixo * e1.dot(eixo)).normalized()
        e2 = eixo.cross(e1)
        ao_longo = pv @ np.array(eixo)
        pontos, faces = [], []
        for i, sx in enumerate(np.linspace(ao_longo.min() + raio, ao_longo.max() - raio, 41)):
            perto_dali = np.abs(ao_longo - ao_longo[np.argmin(np.abs(ao_longo - sx))]) < 0.0002   # o anel da malha mais perto
            r = float(np.linalg.norm(radial[perto_dali], axis=1).max()) + 0.00012
            for lado_da_linha in (-1.0, 1.0):
                ang = lado_da_linha * 0.0005 / r
                pontos.append(eixo * float(sx) + (e1 * math.cos(ang) + e2 * math.sin(ang)) * r)
            if i:
                faces.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
        mr = bpy.data.meshes.new(f'Risco.{lado}')
        mr.from_pydata([list(p) for p in pontos], [], faces)
        risco = bpy.data.objects.new(f'Risco.{lado}', mr)
        cena.collection.objects.link(risco)
        risco.parent = o
        risco.matrix_parent_inverse = Matrix.Identity(4)
        riscos[lado] = risco

# === as chaves: uma por quadro, a 24 por segundo, na linha do tempo da entrada ======================
curvas, anterior = [], None
for q in range(1, Q_FIM + 1):
    cena.frame_set(q)                         # o quadro antes da pose, como a skill de animação pede
    t = (q - 1) / QPS
    pb.matrix, partes_c = cabeca_em(t)
    if not GIRA_CABECA:
        pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)   # o giro do fim, parado: a cabeça como saía nas E3 e E4
    if anterior is not None and pb.rotation_quaternion.dot(anterior) < 0:
        pb.rotation_quaternion.negate()       # o mesmo hemisfério do quadro anterior
    anterior = pb.rotation_quaternion.copy()
    pb.keyframe_insert('location', frame=q, group='cabeca')
    pb.keyframe_insert('rotation_quaternion', frame=q, group='cabeca')
    c = dict(q=q, t=round(t, 4))
    for lado, (o, _) in punhos.items():
        onde, giro, partes = punho_em(t, lado)
        o.location, o.rotation_quaternion = onde, giro
        o.keyframe_insert('location', frame=q)
        o.keyframe_insert('rotation_quaternion', frame=q)
        c[f'punho_{lado}'] = dict(onde=[round(x, 5) for x in onde], falta_tombar=round(angulo(giro.rotation_difference(EM_PE(90.0))), 5), **{n: round(x, 6) for n, x in partes.items()})
        pontos, quanto = dedos_em(t, lado)
        c[f'dedos_{lado}'] = dict(quanto=round(quanto, 5), pontas=[[round(float(x), 6) for x in pontos[i]] for i in abre['pontas']])
        cap, no_tempo, acerto = capsulas[lado]
        X, Q, ancora, na_mao, rolou = no_tempo[q - 1]
        sinal = -1.0 if ROLAGEM[lado]['sem_acerto_graus'] < 0 else 1.0   # o sentido em que ela anda ao sair dos dedos
        rolou = sinal * VOLTAS * 2 * math.pi * na_janela(t - T_DEDOS - ATRASO[lado], ROLA_JANELA) if ROLA else 0.0
        Q = Q @ Quaternion(EIXO[lado], rolou)     # o rolar: em volta do comprimento dela
        if cap.animation_data and Q.dot(cap.rotation_quaternion) < 0:
            Q = -Q                            # o mesmo hemisfério do quadro anterior
        cap.location, cap.rotation_quaternion = X, Q
        cap.keyframe_insert('location', frame=q)
        cap.keyframe_insert('rotation_quaternion', frame=q)
        c[f'pilula_{lado}'] = dict(onde=[round(x, 6) for x in X], na_mao=[round(x, 6) for x in na_mao], da_ancora_mm=round((X - ancora).length * 1000, 3),
                                   falta_girar=round(angulo(Q.rotation_difference(giro)), 4), rolou_graus=round(math.degrees(rolou), 2))
    bpy.context.view_layer.update()
    onde, giro, _ = pb.matrix.decompose()
    c['cabeca'] = dict(onde=[round(x, 5) for x in onde], falta_girar=round(angulo(giro.rotation_difference(r1)), 5), gira=GIRA_CABECA, **{n: round(x, 6) for n, x in partes_c.items()})
    curvas.append(c)
arm.animation_data.action.name = 'entrada'
for o in bpy.data.objects:
    if o.name.startswith(('Mao.', 'Pilula.')):
        o.hide_render = True                  # a mão aberta e as pílulas entram com a parte dos dedos e a E4
if OPCOES.get('salvar', '1') == '1':          # salvar=0: só os quadros, sem trocar o arquivo que o site exporta
    bpy.ops.wm.save_as_mainfile(filepath=ARQUIVO, copy=True)

# === a parte pedida: o trecho da linha do tempo, as medidas e os quadros em barro ===================
TRECHO = dict(cabeca=(T_CABECA - 1.0, T_CABECA + 3.9 + (1.0 if MOLA['cabeca'] > 0 else 0.5)), maos=(T_MAOS - 0.4, T_OFERTA + 0.6), dedos=(T_OFERTA - 0.8, T_ESPERA + 0.8), pilulas=(T_OFERTA - 0.8, T_ESPERA + 0.8), inteira=(0.0, T_ESPERA + 1.0))[PARTE]
Q0, Q1 = quadro_de(TRECHO[0]), quadro_de(TRECHO[1])
do_trecho = [c for c in curvas if Q0 <= c['q'] <= Q1]
ALVOS = dict(cabeca=DA_CABECA, maos=['Punho.R', 'Punho.L'], dedos=['Punho.R', 'Punho.L'], pilulas=['Capsula.R', 'Capsula.L'], inteira=[])[PARTE]
# As mãos passam na frente do rosto? Um raio da câmera por cada ponto da mão: conta o que acerta a
# cabeça atrás dela, do queixo para cima (o queixo fica uns 11,5 cm abaixo da linha dos olhos).
cena.frame_set(Q1)
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
cabeca_ob = bpy.data.objects['Cabeca'].evaluated_get(dg)
oculos = np.array([list(o.evaluated_get(dg).matrix_world @ v.co) for o in bpy.data.objects if o.name.startswith('Oculos') for v in o.evaluated_get(dg).data.vertices])
QUEIXO_Z = float(oculos[:, 2].mean() - 0.115)
OLHO = cam.matrix_world.translation.copy()
para_dentro = cabeca_ob.matrix_world.inverted()


def na_frente_do_rosto(p):
    direcao = (p - OLHO).normalized()
    achou, ponto, _, _ = cabeca_ob.ray_cast(para_dentro @ p, para_dentro.to_3x3() @ direcao)
    return achou and (cabeca_ob.matrix_world @ ponto).z > QUEIXO_Z


for c in do_trecho:
    if PARTE == 'inteira' or ((c['q'] - Q0) % 2 and c['q'] != Q1):   # a entrada inteira só se renderiza: as medidas são das partes
        continue
    try:                                      # o enquadramento, pela skill: o que se quer ver cabe no quadro?
        r = CF.run(objects=ALVOS, vertices=True, safe=(0.0, 0.0, 1.0, 1.0), frames=str(c['q']))
        c['quadro'] = dict(cabe=bool(r.get('pass')), limites=[round(float(x), 4) for x in r['bounds']] if r.get('bounds') is not None else None)
    except Exception as e:
        c['quadro'] = dict(erro=str(e)[:160])
    if PARTE == 'maos':                       # quanto dos punhos fica na frente do rosto (do queixo para cima)
        cena.frame_set(c['q'])
        bpy.context.view_layer.update()
        dentro = total = 0
        for o, _ in punhos.values():
            for v in list(o.data.vertices)[::3]:
                dentro, total = dentro + int(na_frente_do_rosto(o.matrix_world @ v.co)), total + 1
        c['no_rosto'] = round(dentro / total, 4)

# As pílulas: quanto de cada uma se vê da câmera e a folga até a pele da mão dela, quadro a quadro. A
# mão é a malha já deformada do quadro; dentro ou fora dela se decide por três raios (a maioria vence:
# um raio só erra quando rasa uma aresta). A folga negativa é a pílula dentro da pele: dentro do punho
# fechado ela encosta nos dedos e na palma, e isso não se vê. O que não pode é atravessar à vista: por
# isso se mede também o quanto a parte que a câmera vê fica longe da pele (perto de zero, ela está
# saindo de dentro de um dedo).
def pilula_e_mao(lado):
    cap, (mao, _) = capsulas[lado][0], punhos[lado]
    dg = bpy.context.evaluated_depsgraph_get()
    oe = mao.evaluated_get(dg)
    me = oe.to_mesh()
    co = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', co)
    oe.to_mesh_clear()
    M = np.array(mao.matrix_world)
    bvh = BVHTree.FromPolygons((co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]).tolist(), TRIS)
    Mc = cap.matrix_world
    pontos = [Mc @ v.co for v in list(cap.data.vertices)[::3]]

    def dentro(p):
        votos = 0
        for d in ((OLHO - p).normalized(), Vector((0.0, 0.0, 1.0)), Vector((0.3, -0.2, -1.0)).normalized()):
            o, n = p.copy(), 0
            while n < 40:
                h = bvh.ray_cast(o, d)
                if h[0] is None:
                    break
                n, o = n + 1, h[0] + d * 1e-5
            votos += n % 2
        return votos >= 2

    folga = min(bvh.find_nearest(p)[3] * (-1.0 if dentro(p) else 1.0) for p in pontos)
    vistos = [p for p in pontos if bvh.ray_cast(OLHO, (p - OLHO).normalized(), (p - OLHO).length - 2e-4)[0] is None]
    return round(folga * 1000, 2), round(len(vistos) / len(pontos), 4), round(min(bvh.find_nearest(p)[3] for p in vistos) * 1000, 2) if vistos else None


antes_de_abrir = 0.0
if PARTE == 'pilulas':
    for q in range(quadro_de(T_MAOS), Q0, 2):   # com o punho fechado (vindo, parado, tombando), a pílula se vê?
        cena.frame_set(q)
        bpy.context.view_layer.update()
        antes_de_abrir = max(antes_de_abrir, *(pilula_e_mao(lado)[1] for lado in capsulas))
    for c in do_trecho:
        cena.frame_set(c['q'])
        bpy.context.view_layer.update()
        for lado in capsulas:
            c[f'pilula_{lado}']['folga_mm'], c[f'pilula_{lado}']['a_vista'], c[f'pilula_{lado}']['a_vista_da_pele_mm'] = pilula_e_mao(lado)

json.dump(dict(parte=PARTE, qps=QPS, q0=Q0, q1=Q1, t0=dict(cabeca=T_CABECA, maos=T_MAOS, dedos=T_OFERTA, pilulas=T_OFERTA, inteira=0.0)[PARTE], janelas=dict(cabeca=CABECA, maos=MAOS, dedos=dict(abre=(T_DEDOS - T_OFERTA, T_DEDOS - T_OFERTA + DURA_DEDOS)), pilulas=dict(sai=SAI_DO_PUNHO), inteira={})[PARTE],
               pilula=dict(opcao=PILULA, jeito=JEITO, sobe=SOBE, gira=GIRA, rola=ROLA, risco=RISCO, rolagem=ROLAGEM, normal=[round(float(x), 5) for x in N_PALMA], antes_de_abrir=antes_de_abrir, t_dedos=T_DEDOS, dura_dedos=DURA_DEDOS), atraso=ATRASO, mola=MOLA.get(PARTE, max(MOLA.values())), molas=MOLA,
               tempos=[['0 · A brasa', 0.0], ['1 · O olho', 0.6], ['2 · A cabeça', T_CABECA], ['3 · As mãos', T_MAOS], ['4 · A oferta', T_OFERTA], ['5 · A espera', T_ESPERA]],
               dedos=[str(d) for d in abre['dedos']],
               fundo=FUNDO, atras=ATRAS, camera=[round(x, 4) for x in cam.matrix_world.translation], curvas=do_trecho),
          open(os.path.join(SAI, f'{NOME}-curvas.json'), 'w', encoding='utf-8'), indent=1)
if SO_CURVAS:
    print('@@JSON@@' + json.dumps(dict(parte=PARTE, quadros=Q1 - Q0 + 1, arquivo=ARQUIVO, so_curvas=True)))
    sys.exit(0)

# --- os quadros em barro: sem textura, sem névoa, sem a luz da cena. Só o movimento ---------------------
cena.render.engine = 'BLENDER_WORKBENCH'
sh = cena.display.shading
sh.light, sh.color_type = 'STUDIO', 'OBJECT'
sh.show_cavity, sh.show_shadows, sh.show_object_outline = True, False, False
for o in bpy.data.objects:
    if o.type == 'MESH':
        o.color = (0.16, 0.17, 0.17, 1.0) if o.name.startswith('Oculos') else (0.50, 0.49, 0.46, 1.0) if o.name.startswith('Cabelo') else (0.66, 0.64, 0.60, 1.0)
for lado, (cap, _, _) in capsulas.items():
    cap.color = CORES[lado]                   # vermelho e azul só nas pílulas
    cap.hide_render = PARTE not in ('pilulas', 'inteira')   # nas partes já aprovadas (cabeça, mãos, dedos), o barro é o mesmo de antes
for risco in riscos.values():
    risco.color = (0.93, 0.90, 0.84, 1.0)     # claro: lê como a impressão de uma cápsula de verdade
    risco.hide_render = PARTE not in ('pilulas', 'inteira')
if PARTE == 'cabeca':
    for o, _ in punhos.values():
        o.hide_render = True                  # uma parte por vez: aqui, só a cabeça
cena.world = cena.world or bpy.data.worlds.new('Mundo')
cena.world.use_nodes = False
cena.world.color = (0.012, 0.016, 0.014)
cena.render.film_transparent = False
cena.render.image_settings.file_format = 'PNG'
cena.view_settings.view_transform = 'Standard'


BARRO, ESCURO = (0.66, 0.64, 0.60), (0.012, 0.016, 0.014)
FRENTE = (cam.matrix_world.to_3x3() @ Vector((0.0, 0.0, -1.0))).normalized()
MEIO_DO_PUNHO = Vector(np.asarray(punho['v'] - punho['pulso']).mean(0))


def no_lugar_da_nevoa():
    """Na entrada inteira, em barro: os punhos escurecem com a distância, nas medidas da névoa das pranchas
    (fechada a 74 cm da câmera, limpa a 47 cm), e não se desenham enquanto estão além dela. Sem isto,
    eles ficam à vista ao lado da cabeça enquanto ela recua, o que na cena a névoa esconde."""
    for lado, (o, _) in punhos.items():
        meio = o.matrix_world @ Vector((MEIO_DO_PUNHO.x * (1.0 if lado == 'R' else -1.0), MEIO_DO_PUNHO.y, MEIO_DO_PUNHO.z))
        u = min(max(((meio - cam.matrix_world.translation).dot(FRENTE) - 0.47) / (0.74 - 0.47), 0.0), 1.0)
        limpa = (1 - u * u * (3 - 2 * u)) ** 2
        o.hide_render = limpa < 0.002
        o.color = tuple(e + (b - e) * limpa for b, e in zip(BARRO, ESCURO)) + (1.0,)
        cap = capsulas[lado][0]               # a pílula vai dentro do punho: some e escurece com ele
        cap.hide_render = o.hide_render
        cap.color = tuple(e + (b - e) * limpa for b, e in zip(CORES[lado][:3], ESCURO)) + (1.0,)
        if lado in riscos:
            riscos[lado].hide_render = o.hide_render
            riscos[lado].color = tuple(e + (b - e) * limpa for b, e in zip((0.93, 0.90, 0.84), ESCURO)) + (1.0,)


def renderizar(prefixo, camera, largura, altura):
    cena.camera = camera
    cena.render.resolution_x, cena.render.resolution_y, cena.render.resolution_percentage = largura, altura, 100
    for q in range(Q0, Q1 + 1):
        cena.frame_set(q)
        if PARTE == 'inteira':
            bpy.context.view_layer.update()
            no_lugar_da_nevoa()
        cena.render.filepath = os.path.join(SAI, NOME, f'{prefixo}-{q:04d}.png')
        bpy.ops.render.render(write_still=True)


renderizar('cena', cam, 1280, 720)
if PARTE == 'pilulas':                        # de perto: a mesma câmera, com a lente fechada na mão da esquerda na tela (a pílula vermelha)
    perto = bpy.data.objects.new('Perto', cam.data.copy())
    cena.collection.objects.link(perto)
    perto.data.lens = cam.data.lens * 2.9
    perto.location = cam.matrix_world.translation
    no_lugar = punhos['R'][1] + Vector(C_SOLTA)
    perto.rotation_euler = (no_lugar + Vector((-0.006, -0.02, -0.012)) - perto.location).to_track_quat('-Z', 'Y').to_euler()
    renderizar('perto', perto, 640, 720)
    # de perfil, de perto: do meio das duas mãos, olhando para a da esquerda na tela. É onde se vê a folga
    # entre a pílula e a pele (no barro não há sombra: a do Workbench é dura e suja a palma).
    perfil = bpy.data.objects.new('PerfilPerto', bpy.data.cameras.new('PerfilPerto'))
    cena.collection.objects.link(perfil)
    perfil.data.type, perfil.data.ortho_scale, perfil.data.clip_start = 'ORTHO', 0.26, 0.001
    perfil.location, perfil.rotation_euler = (0.0, no_lugar.y + 0.015, no_lugar.z - 0.005), (math.radians(90), 0.0, math.radians(90))
    renderizar('lado', perfil, 480, 360)
    print('@@JSON@@' + json.dumps(dict(parte=PARTE, nome=NOME, quadros=Q1 - Q0 + 1, pilula=PILULA, rola=ROLA, rolagem=ROLAGEM, molas=MOLA, arquivo=ARQUIVO)))
    sys.exit(0)
if PARTE == 'inteira':
    print('@@JSON@@' + json.dumps(dict(parte=PARTE, nome=NOME, quadros=Q1 - Q0 + 1, molas=MOLA, arquivo=ARQUIVO)))
    sys.exit(0)
# de perfil: uma câmera sem perspectiva, olhando de lado, com uma marca onde a câmera da cena está
perfil = bpy.data.objects.new('Perfil', bpy.data.cameras.new('Perfil'))
cena.collection.objects.link(perfil)
perfil.data.type, perfil.data.ortho_scale = 'ORTHO', 1.5
perfil.location, perfil.rotation_euler = (2.5, -0.33, -0.12), (math.radians(90), 0.0, math.radians(90))
bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.03, radius2=0.0, depth=0.07, location=cam.matrix_world.translation - Vector((0.0, 0.035, 0.0)), rotation=(math.radians(90), 0.0, 0.0))
bpy.context.object.name = 'MarcaDaCamera'
bpy.context.object.color = (0.25, 0.62, 0.36, 1.0)
if PARTE == 'maos':                           # onde a névoa das pranchas fecha (74 cm da câmera) e onde limpa (47 cm)
    for dist in (0.74, 0.47):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=cam.matrix_world.translation + Vector((0.0, dist, 0.0)), scale=(0.9, 0.004, 0.34))
        bpy.context.object.name = f'Nevoa.{round(dist * 100)}'
        bpy.context.object.color = (0.25, 0.62, 0.36, 1.0)
renderizar('lado', perfil, 640, 360)
print('@@JSON@@' + json.dumps(dict(parte=PARTE, quadros=Q1 - Q0 + 1, q0=Q0, q1=Q1, arquivo=ARQUIVO)))
