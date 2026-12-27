# Queda (B7), F2c: as silhuetas do quadro do clarão (docs/portfolio/queda/Plano da
# queda.md, "F2c · O quadro do clarão"). Renderiza no Blender o clone de
# clone-agente-rig.blend com um braço estendido e a mão aberta, só a forma
# (o canal A), bem de perto: no quadro as mãos entram grandes, por um lado da
# tela, e convergem no escolhido. Quem monta a imagem sobre a captura do site
# é tools/queda_clarao_montar.py.
#
# As mãos seguem as referências de material/queda/referencias (LEIAME de lá):
# a garra aberta (mao-garra-aberta: dedos em leque, dobra no meio e na ponta),
# a mão que vem fechando (mao-fechando: a dobra cresce em cascata do indicador
# ao mínimo) e o gancho (gemini-tornozelo-gancho, mao-gancho: dedos em gancho,
# polegar oposto). A mão espalmada, reta e aberta, é só passagem, nunca pose
# parada: por isso todas têm os dedos dobrados e o polegar vindo para dentro.
#
# Em silhueta a mão só se lê como mão com vãos de luz entre os dedos, e só se
# lê como garra se a dobra dos dedos aparecer no contorno. As duas coisas saem
# juntas numa vista só: a palma pedida para trás (180°), quando o antebraço
# gira pelo outro lado e a mão fica de três quartos pelo dorso. De 120° a 150°
# a mão sai chapada, como a espalmada; de 195° em diante os dedos caem uns
# sobre os outros; e com a palma para a câmera os dedos dobram para quem olha
# e encurtam, com as pontas quadradas.
#
# Cada unidade é o clone inteiro numa pose da F1: 'agarra', o braço direito
# para o alto, com a mão trocada, ou 'puxa', sem braço estendido, para os
# corpos de trás. Sai um PNG por unidade e um JSON com os pontos que o
# montador usa para pôr cada uma no lugar (punho, ponta da palma, cotovelo,
# ombro, cabeça, bacia e as pontas dos dedos, em pixels).
#
#   D:/blender/blender.exe -b --factory-startup -P tools/queda_clarao.py -- [--px=N] [nome ...]
#
# Sai: material/queda/clarao/silhuetas/<nome>.png e silhuetas.json.

import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import queda_poses as QP  # noqa: E402  (o clone, as poses e o render da F1)

sys.stdout.reconfigure(encoding='utf-8', errors='replace')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SO = [a for a in args if not a.startswith('--')]
PX = next((int(a[5:]) for a in args if a.startswith('--px=')), 2000)  # pixels por metro
SAIDA = os.path.join(QP.RAIZ, 'material', 'queda', 'clarao', 'silhuetas')
os.makedirs(SAIDA, exist_ok=True)
cena = QP.cena
V = QP.V

# As formas da mão: os graus da primeira falange e do resto do dedo, o leque,
# quanto a dobra cresce do indicador para o mínimo e o polegar (quanto abre e
# as duas dobras), como em queda_poses.dedos.
# A garra que fecha: a garra aberta com os nós já dobrando e o polegar oposto.
GARRA = dict(base=18, ponta=70, leque=1.9, cascata=0.25, dedao=(35, 25, 40))
# A mão que ainda se estica para alcançar: dedos mais compridos e mais juntos.
ALCANCE = dict(base=12, ponta=55, leque=1.3, cascata=0.3, dedao=(40, 15, 30))
# O gancho: os dedos juntos, bem dobrados no meio.
GANCHO = dict(base=8, ponta=100, leque=1.2, cascata=0.2, dedao=(35, 30, 35))


def palma(graus, sobe=0.15):
    """Para onde a palma olha, girando em volta do antebraço: 0 é para a
    câmera, 90 é para a esquerda do clone e 180 é para longe da câmera."""
    a = math.radians(graus)
    return (math.sin(a), -math.cos(a), sobe)


# A vista das três mãos (ver o cabeçalho): a palma pedida para trás e o punho
# um pouco tombado para a câmera.
VISTA = dict(palma=palma(180), ossos={'Palm.R_024': V(0.0, -0.22, 1)})

# As unidades: a pose da F1 de onde sai, a forma da mão, o giro da palma e os
# ossos que mudam (direções no quadro do corpo, como em queda_poses.py).
UNIDADES = {
    'garra': dict(pose='agarra', mao=GARRA, **VISTA),
    'alcance': dict(pose='agarra', mao=ALCANCE, **VISTA),
    'gancho': dict(pose='agarra', mao=GANCHO, **VISTA),
    # Um corpo de trás, sem braço estendido: o 'puxa' da F1, com os punhos no peito.
    'corpo': dict(pose='puxa'),
}
PONTOS = {'punho': ('Palm.R_024', 'head'), 'palma': ('Palm.R_024', 'tail'), 'cotovelo': ('LowArm.R_023', 'head'),
          'ombro': ('UpArm.R_022', 'head'), 'cabeca': ('Head_06', 'tail'), 'bacia': ('Spine_03', 'head')}


def vertices(rig):
    """Os vértices das malhas do boneco como estão posados, no mundo."""
    grafo = bpy.context.evaluated_depsgraph_get()
    todos = []
    for o in QP.malhas(rig):
        avaliado = o.evaluated_get(grafo)
        malha = avaliado.to_mesh()
        co = np.empty(len(malha.vertices) * 3, dtype=np.float32)
        malha.vertices.foreach_get('co', co)
        avaliado.to_mesh_clear()
        M = np.array(avaliado.matrix_world)
        todos.append(co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3])
    return np.concatenate(todos)


def principal():
    _, clone = QP.carregar()
    QP.mostrar([clone])
    cam = QP.preparar_render()
    dados = {}
    for nome, u in UNIDADES.items():
        if SO and nome not in SO:
            continue
        chave = f'clarao-{nome}'
        maos = {'r': dict(u['mao'], palma=u['palma'])} if 'mao' in u else None
        QP.CLONE[chave] = QP.variante(u['pose'], maos=maos, ossos=u.get('ossos'))
        QP.posar_clone(clone, chave)
        bpy.context.view_layer.update()
        # A câmera do site (queda_poses.enquadrar), sem perspectiva, no tamanho do boneco.
        QP.enquadrar(cam, (0, 0, 0), 1.0)
        bpy.context.view_layer.update()
        R = cam.matrix_world.to_3x3()
        direita, cima = np.array(R.col[0]), np.array(R.col[1])
        pontos = vertices(clone)
        x, y = pontos @ direita, pontos @ cima
        margem = 0.03
        x0, x1, y0, y1 = x.min() - margem, x.max() + margem, y.min() - margem, y.max() + margem
        centro = Vector(direita) * ((x0 + x1) / 2) + Vector(cima) * ((y0 + y1) / 2)
        cam.location += centro - (Vector(direita) * (cam.location @ Vector(direita)) + Vector(cima) * (cam.location @ Vector(cima)))
        largura, altura = round((x1 - x0) * PX), round((y1 - y0) * PX)
        cam.data.ortho_scale = max(x1 - x0, y1 - y0)
        cena.render.resolution_x, cena.render.resolution_y = largura, altura
        cena.render.filepath = os.path.join(SAIDA, nome + '.png')
        bpy.ops.render.render(write_still=True)
        marcas = {}
        for rotulo, (osso, ponta) in PONTOS.items():
            p = clone.matrix_world @ getattr(clone.pose.bones[osso], ponta)
            marcas[rotulo] = [round(float((np.array(p) @ direita - x0) * PX), 1), round(float((y1 - np.array(p) @ cima) * PX), 1)]
        for dedo in range(5):  # as pontas dos dedos, do polegar (0) ao mínimo (4)
            osso = QP.CP.osso_dedo(clone, dedo, 2, 'r') or QP.CP.osso_dedo(clone, dedo, 1, 'r')
            p = np.array(clone.matrix_world @ osso.tail)
            marcas[f'dedo{dedo}'] = [round(float((p @ direita - x0) * PX), 1), round(float((y1 - p @ cima) * PX), 1)]
        dados[nome] = {'arquivo': nome + '.png', 'px_por_metro': PX, 'largura': largura, 'altura': altura, 'pontos': marcas}
        print('SILHUETA', nome, largura, 'x', altura, marcas)
    caminho = os.path.join(SAIDA, 'silhuetas.json')
    antigos = {}
    if os.path.exists(caminho):
        with open(caminho, encoding='utf-8') as arq:
            antigos = json.load(arq)
    antigos.update(dados)
    with open(caminho, 'w', encoding='utf-8') as arq:
        json.dump(antigos, arq, indent=1)


if __name__ == '__main__':
    principal()
