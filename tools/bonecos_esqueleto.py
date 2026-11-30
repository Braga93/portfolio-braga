# B7, etapa 5, passo 1: os ossos das cadeias da roupa e os pesos.
#
# Lê os pontos da etapa 4 (material/bonecos/etapa4/pontos-de-osso.json, no
# espaço do esqueleto) e cria, em cada esqueleto de jogo do MPFB, uma cadeia de
# ossos por linha de pontos. As cadeias vão se mexer com molas no site
# (decidido pelo Braga: "Aprovo, com molas").
#
# Pesos (só nas peças que pendem; o resto da roupa fica como está):
# - barra do sobretudo: cada vértice segue as duas cadeias mais perto do mesmo
#   lado (as abas de trás nunca se colam pela fenda); acima da fenda, perto do
#   meio das costas, os dois lados se misturam para o pano não rasgar;
# - mangas largas: só o pano que se afasta do braço segue a cadeia; o que
#   encosta no antebraço fica com ele;
# - abas do paletó: abaixo do botão, na frente, perto da cadeia;
# - gravata: do nó para baixo.
# Em todas, o peso da cadeia cresce aos poucos a partir da raiz (sem vinco) e
# divide-se entre ossos vizinhos. No fim, no máximo 4 ossos por vértice,
# pesos abaixo de 0,01 saem, e tudo é normalizado (regras da skill
# blender-character-rigging).
#
# Prévia: as poses de estresse da skill (stress_poses.py) mais uma pose de
# vento, com as cadeias abertas.
#
#   D:/blender/blender.exe -b material/blender/b7-bonecos-etapa4.blend -P tools/bonecos_esqueleto.py -- <pasta>

import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..'))
sys.path.insert(0, AQUI)
sys.path.insert(0, os.path.join(RAIZ, 'material', 'skills-blender', 'blender-character-rigging', 'scripts'))
import bonecos_materiais as M  # noqa: E402
import stress_poses  # noqa: E402

SAIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(RAIZ, 'material', 'bonecos', 'etapa5')
os.makedirs(SAIDA, exist_ok=True)
PONTOS = os.path.join(RAIZ, 'material', 'bonecos', 'etapa4', 'pontos-de-osso.json')

# Quanto pano, a partir da raiz, leva para a cadeia assumir (m).
RAMPA = {'sobretudo': 0.08, 'manga': 0.04, 'paleto': 0.05, 'gravata': 0.03}
MISTURA_COSTAS = 0.03  # meia largura da mistura dos dois lados acima da fenda
SOLTO = (0.008, 0.03)  # manga: distância do braço em que o pano começa e termina de soltar
ABA_PALETO = (0.05, 0.12)  # paletó: distância da cadeia em que o peso some
MAX_OSSOS = 4
PERNA = ('thigh_', 'calf_', 'foot_', 'ball_')
MINIMO = 0.01

# Pose de vento da prévia: abertura do primeiro osso e de cada osso seguinte.
VENTO = {'sobretudo': (28, 7), 'manga': (22, 6), 'paleto': (20, 6), 'gravata': (30, 10)}

PECA = {'sobretudo': 'escolhido-sobretudo', 'manga': 'escolhido-sobretudo',
        'paleto': 'clone-paleto', 'gravata': 'clone-camisa'}


def tipo(nome):
    if 'manga' in nome:
        return 'manga'
    return nome.split('-')[0]


def nome_osso(cadeia, i):
    partes = cadeia.split('-')
    lado = {'esq': 'l', 'dir': 'r'}.get(partes[-1])
    base = '_'.join(partes[:-1] if lado else partes)
    return f'{base}_{i + 1:02d}' + (f'_{lado}' if lado else '')


def lado_de(cadeia):
    return 1 if cadeia.endswith('-esq') else -1 if cadeia.endswith('-dir') else 0


def suave(a, b, x):
    if b == a:
        return 1.0 if x >= b else 0.0
    t = min(max((x - a) / (b - a), 0.0), 1.0)
    return t * t * (3 - 2 * t)


# --- Ossos -------------------------------------------------------------------

def criar_ossos(esqueleto, cadeias):
    """Uma cadeia de ossos por linha de pontos, presa ao osso pai. O eixo Z
    de cada osso aponta para fora do corpo (é para onde o pano se abre)."""
    bpy.context.view_layer.objects.active = esqueleto
    for o in bpy.context.selected_objects:
        o.select_set(False)
    esqueleto.hide_set(False)
    esqueleto.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    ossos = esqueleto.data.edit_bones
    centro = ossos['pelvis'].head.copy()
    for c in cadeias:
        pontos = [Vector(p) for p in c['pontos']]
        pai = ossos[c['osso_pai']]
        nomes = []
        for i, (a, b) in enumerate(zip(pontos, pontos[1:])):
            nome = nome_osso(c['nome'], i)
            if nome in ossos:
                ossos.remove(ossos[nome])
            osso = ossos.new(nome)
            osso.head, osso.tail = a, b
            osso.parent = pai
            osso.use_connect = i > 0
            osso.use_deform = True
            if c['tipo'] == 'manga':
                braco = ossos[c['osso_pai']]
                eixo = (braco.tail - braco.head).normalized()
                fora = a - braco.head
                fora -= eixo * fora.dot(eixo)
            elif c['tipo'] == 'gravata':
                fora = Vector((0, -1, 0))
            else:
                fora = Vector((a.x - centro.x, a.y - centro.y, 0))
            osso.align_roll(fora.normalized())
            pai = osso
            nomes.append(nome)
        c['ossos'] = nomes
    bpy.ops.object.mode_set(mode='OBJECT')


# --- Pesos -------------------------------------------------------------------

def no_traco(v, pontos):
    """O ponto da linha mais perto de v: distância, distância ao longo da
    linha desde a raiz (negativa acima da raiz) e o comprimento de cada
    trecho."""
    melhor = None
    andado = 0.0
    trechos = []
    for i, (a, b) in enumerate(zip(pontos, pontos[1:])):
        d = b - a
        L = d.length
        trechos.append(L)
        t = (v - a).dot(d) / (L * L)
        if i == 0 and t < 0:
            s = t * L
            dist = (v - a).length
        else:
            t = min(max(t, 0.0), 1.0)
            s = andado + t * L
            dist = (v - (a + d * t)).length
        if melhor is None or dist < melhor[0]:
            melhor = (dist, s)
        andado += L
    return melhor[0], melhor[1], trechos


def divisao(s, trechos):
    """Divide o peso entre ossos vizinhos: cada osso pesa 1 no meio dele e cai
    a zero no meio dos vizinhos."""
    meios, andado = [], 0.0
    for L in trechos:
        meios.append(andado + L / 2)
        andado += L
    s = min(max(s, meios[0]), meios[-1])
    pesos = [max(0.0, 1 - abs(s - m) / L) for m, L in zip(meios, trechos)]
    soma = sum(pesos) or 1.0
    return [p / soma for p in pesos]


def pesos_atuais(objeto):
    nomes = {g.index: g.name for g in objeto.vertex_groups}
    return [{nomes[g.group]: g.weight for g in v.groups if g.weight > 0} for v in objeto.data.vertices]


def gravar_pesos(objeto, pesos):
    """Troca os pesos dos OSSOS: no máximo MAX_OSSOS por vértice, sem os
    menores que MINIMO, normalizados. Os outros grupos que vieram do MPFB
    ("body", "nipple", "Right"...) não são ossos: ficam como estavam e não
    entram na conta (contá-los deixava vértices com só 25% de peso de osso,
    e o resto parado: as lâminas do primeiro vídeo do passo 5)."""
    ossos = {b.name for b in objeto.parent.data.bones if b.use_deform}
    grupos = {g.name: g for g in objeto.vertex_groups if g.name in ossos}
    todos = list(range(len(objeto.data.vertices)))
    for g in grupos.values():
        g.remove(todos)
    for i, p in enumerate(pesos):
        p = {n: w for n, w in p.items() if n in ossos}
        maiores = sorted(p.items(), key=lambda kv: -kv[1])[:MAX_OSSOS]
        maiores = [(n, w) for n, w in maiores if w >= MINIMO]
        soma = sum(w for _, w in maiores) or 1.0
        for n, w in maiores:
            if n not in grupos:
                grupos[n] = objeto.vertex_groups.new(name=n)
            grupos[n].add([i], w / soma, 'REPLACE')


def no_esqueleto(esqueleto, objeto):
    m = esqueleto.matrix_world.inverted() @ objeto.matrix_world
    return [m @ v.co for v in objeto.data.vertices]


def bvh_no_esqueleto(esqueleto, objeto):
    m = esqueleto.matrix_world.inverted() @ objeto.matrix_world
    vs = [m @ v.co for v in objeto.data.vertices]
    return BVHTree.FromPolygons(vs, [p.vertices[:] for p in objeto.data.polygons])


def misturar(original, cadeia, k):
    """(1 - k) do peso antigo + a cadeia (que já soma k)."""
    novo = {n: w * (1 - k) for n, w in original.items()}
    for n, w in cadeia.items():
        novo[n] = novo.get(n, 0.0) + w
    return novo


def pesos_sobretudo(esqueleto, objeto, cadeias, fenda):
    vs = no_esqueleto(esqueleto, objeto)
    antigos = pesos_atuais(objeto)
    barra = [c for c in cadeias if c['tipo'] == 'sobretudo']
    novos = []
    for v, antigo in zip(vs, antigos):
        if v.z > max(Vector(c['pontos'][0]).z for c in barra):
            novos.append(antigo)
            continue
        # A barra não segue as pernas: o peso que veio das coxas e canelas
        # passa para o quadril. Sem isso, quando a perna sobe ela arrasta o
        # pano e estica uma aba como lâmina (visto no vídeo do passo 5). As
        # pernas atravessando o pano ficam com as cápsulas do passo 7.
        antigo = dict(antigo)
        for n in [n for n in antigo if n.startswith(PERNA)]:
            antigo['pelvis'] = antigo.get('pelvis', 0.0) + antigo.pop(n)
        # Fator de cada lado: acima da fenda, perto do meio das costas, os
        # dois lados se misturam; no resto, cada vértice é de um lado só.
        if v.y > 0 and v.z > fenda:
            fe = suave(-MISTURA_COSTAS, MISTURA_COSTAS, v.x)
        else:
            fe = 1.0 if v.x >= 0 else 0.0
        cadeia_peso, k_total = {}, 0.0
        for lado, f in ((1, fe), (-1, 1 - fe)):
            if f <= 0:
                continue
            medidas = []
            for c in barra:
                if lado_de(c['nome']) != lado:
                    continue
                d, s, trechos = no_traco(v, [Vector(p) for p in c['pontos']])
                medidas.append((d, s, trechos, c))
            medidas.sort(key=lambda m: m[0])
            perto = medidas[:2]
            inv = [1 / max(d, 1e-3) ** 2 for d, *_ in perto]
            soma = sum(inv)
            for (d, s, trechos, c), w in zip(perto, inv):
                k = suave(0.0, RAMPA['sobretudo'], s) * (w / soma) * f
                for osso, p in zip(c['ossos'], divisao(s, trechos)):
                    cadeia_peso[osso] = cadeia_peso.get(osso, 0.0) + k * p
                k_total += k
        novos.append(misturar(antigo, cadeia_peso, k_total))
    return novos


def pesos_mangas(esqueleto, objeto, cadeias, corpo, novos):
    vs = no_esqueleto(esqueleto, objeto)
    pele = bvh_no_esqueleto(esqueleto, corpo)
    ossos = esqueleto.data.bones
    for c in [c for c in cadeias if c['tipo'] == 'manga']:
        lado = c['osso_pai'][-1]
        pontos = [Vector(p) for p in c['pontos']]
        for i, (v, antigo) in enumerate(zip(vs, novos)):
            braco = sum(w for n, w in antigo.items() if n in (f'lowerarm_{lado}', f'hand_{lado}'))
            if braco < 0.3:
                continue
            d, s, trechos = no_traco(v, pontos)
            if d > 0.15:
                continue
            perto = pele.find_nearest(v)
            folga = perto[3] if perto[0] is not None else 0.0
            k = suave(*SOLTO, folga) * suave(0.0, RAMPA['manga'], s) * braco
            if k <= 0:
                continue
            peso = {o: k * p for o, p in zip(c['ossos'], divisao(s, trechos))}
            novos[i] = misturar(antigo, peso, k)
    return novos


def pesos_paleto(esqueleto, objeto, cadeias):
    vs = no_esqueleto(esqueleto, objeto)
    antigos = pesos_atuais(objeto)
    novos = []
    for v, antigo in zip(vs, antigos):
        cadeia_peso, k_total = {}, 0.0
        for c in cadeias:
            lado = lado_de(c['nome'])
            if v.x * lado < -0.002 or v.y > -0.02:
                continue
            pontos = [Vector(p) for p in c['pontos']]
            d, s, trechos = no_traco(v, pontos)
            k = suave(0.0, RAMPA['paleto'], s) * (1 - suave(*ABA_PALETO, d))
            for osso, p in zip(c['ossos'], divisao(s, trechos)):
                cadeia_peso[osso] = cadeia_peso.get(osso, 0.0) + k * p
            k_total += k
        if k_total > 1:
            cadeia_peso = {n: w / k_total for n, w in cadeia_peso.items()}
            k_total = 1.0
        novos.append(misturar(antigo, cadeia_peso, k_total) if k_total > 0 else antigo)
    return novos


def pesos_gravata(esqueleto, objeto, c, pescoco_y):
    vs = no_esqueleto(esqueleto, objeto)
    antigos = pesos_atuais(objeto)
    da_gravata = set()
    for p in objeto.data.polygons:
        if p.material_index == 1:
            da_gravata.update(p.vertices)
    pontos = [Vector(p) for p in c['pontos']]
    novos = []
    for i, (v, antigo) in enumerate(zip(vs, antigos)):
        if i not in da_gravata or v.y > pescoco_y - 0.03:
            novos.append(antigo)
            continue
        d, s, trechos = no_traco(v, pontos)
        k = suave(0.0, RAMPA['gravata'], s)
        peso = {o: k * p for o, p in zip(c['ossos'], divisao(s, trechos))}
        novos.append(misturar(antigo, peso, k))
    return novos


def copiar_para_lod(fonte, destino):
    """O LOD pega os pesos do vértice mais perto da peça cheia."""
    arvore = KDTree(len(fonte.data.vertices))
    for i, v in enumerate(fonte.data.vertices):
        arvore.insert(v.co, i)
    arvore.balance()
    antigos = pesos_atuais(fonte)
    gravar_pesos(destino, [antigos[arvore.find(v.co)[1]] for v in destino.data.vertices])


# --- Prévia ------------------------------------------------------------------

def girar(esqueleto, pb, eixo, graus):
    bpy.context.view_layer.update()
    cabeca = pb.head.copy()
    R = Matrix.Rotation(math.radians(graus), 4, eixo)
    pb.matrix = Matrix.Translation(cabeca) @ R @ Matrix.Translation(-cabeca) @ pb.matrix
    bpy.context.view_layer.update()


def pose_de_vento(esqueleto, cadeias):
    """Cada cadeia se abre para fora, mais na ponta (o pano que o vento
    levanta). Só para conferir os pesos."""
    centro = esqueleto.pose.bones['pelvis'].head
    for c in cadeias:
        primeiro, cada = VENTO[c['tipo']]
        for i, nome in enumerate(c['ossos']):
            pb = esqueleto.pose.bones[nome]
            bpy.context.view_layer.update()
            direcao = (pb.tail - pb.head).normalized()
            if c['tipo'] == 'gravata':
                fora = Vector((0, -1, 0))
            elif c['tipo'] == 'manga':
                braco = esqueleto.pose.bones[c['osso_pai']]
                eixo = (braco.tail - braco.head).normalized()
                fora = pb.head - braco.head
                fora -= eixo * fora.dot(eixo)
            else:
                fora = Vector((pb.head.x - centro.x, pb.head.y - centro.y, 0))
            eixo = direcao.cross(fora.normalized())
            if eixo.length < 1e-4:
                continue
            girar(esqueleto, pb, eixo.normalized(), primeiro if i == 0 else cada)


def principal():
    dados = json.load(open(PONTOS, encoding='utf-8'))['cadeias']
    for c in dados:
        c['tipo'] = tipo(c['nome'])
    figuras = {f: [c for c in dados if c['figura'] == f] for f in ('escolhido', 'clone')}

    esc_esq = bpy.data.objects['escolhido-esqueleto']
    clo_esq = bpy.data.objects['clone-esqueleto']
    criar_ossos(esc_esq, figuras['escolhido'])
    criar_ossos(clo_esq, figuras['clone'])

    # Sobretudo: barra e mangas.
    sobretudo = bpy.data.objects['escolhido-sobretudo']
    fenda = min(Vector(c['pontos'][0]).z for c in figuras['escolhido'] if 'aba-fenda' in c['nome'])
    novos = pesos_sobretudo(esc_esq, sobretudo, figuras['escolhido'], fenda)
    novos = pesos_mangas(esc_esq, sobretudo, figuras['escolhido'], bpy.data.objects['escolhido'], novos)
    gravar_pesos(sobretudo, novos)

    # Paletó e gravata do clone.
    paleto = bpy.data.objects['clone-paleto']
    gravar_pesos(paleto, pesos_paleto(clo_esq, paleto, [c for c in figuras['clone'] if c['tipo'] == 'paleto']))
    camisa = bpy.data.objects['clone-camisa']
    pescoco_y = clo_esq.data.bones['neck_01'].head_local.y
    gravata = [c for c in figuras['clone'] if c['tipo'] == 'gravata'][0]
    gravar_pesos(camisa, pesos_gravata(clo_esq, camisa, gravata, pescoco_y))

    # Os LOD do clone recebem os pesos novos.
    for nivel in (1, 2):
        for nome in ('clone-paleto', 'clone-camisa'):
            lod = bpy.data.objects.get(f'{nome}_LOD{nivel}')
            if lod:
                copiar_para_lod(bpy.data.objects[nome], lod)

    resumo = []
    for esq in (esc_esq, clo_esq):
        resumo.append(f'{esq.name}: {len(esq.data.bones)} ossos')
    for c in dados:
        resumo.append(f"{c['figura']} {c['nome']}: {', '.join(c['ossos'])}")
    for objeto in (sobretudo, paleto, camisa):
        cadeia = {o for c in dados for o in c['ossos']}
        n = sum(1 for p in pesos_atuais(objeto) if any(k in cadeia for k in p))
        ossos = {b.name for b in objeto.parent.data.bones if b.use_deform}
        mais = max(len([k for k in p if k in ossos]) for p in pesos_atuais(objeto))
        fracos = sum(1 for p in pesos_atuais(objeto) if abs(sum(w for k, w in p.items() if k in ossos) - 1) > 0.01)
        resumo.append(f'{objeto.name}: {fracos} vértices com soma de pesos de osso diferente de 1')
        resumo.append(f'{objeto.name}: {n} de {len(objeto.data.vertices)} vértices nas cadeias; até {mais} ossos por vértice')
    print('\n'.join(resumo))
    with open(os.path.join(SAIDA, 'resumo-esqueleto.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(resumo) + '\n')

    # Salva em repouso, antes das poses da prévia.
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(RAIZ, 'material', 'blender', 'b7-bonecos-etapa5.blend'))

    # Prévia: as poses de estresse (quadros 1 a 50) e o vento (quadro 60).
    cena = bpy.context.scene
    lods = [o for o in bpy.data.objects if o.name.endswith(('_LOD1', '_LOD2'))]
    for figura, esq in (('escolhido', esc_esq), ('clone', clo_esq)):
        stress_poses.run(armature=esq.name)
        for o in bpy.data.objects:
            if o.type == 'MESH':
                o.hide_render = o.parent != esq or o in lods
        centro = esq.matrix_world @ Vector((0, 0, 0.95))
        M.luzes_de_chuva(centro, 2.6)
        for quadro in (1, 10, 20, 30, 40, 50):
            cena.frame_set(quadro)
            M.camera(centro, (-0.35, -1, 0.15), 4.2, lente=50)
            M.renderizar(os.path.join(SAIDA, f'estresse-{figura}-{quadro:02d}.png'), 500, 760)
        # Vento: a partir do repouso.
        esq.animation_data.action = None
        for pb in esq.pose.bones:
            pb.matrix_basis = Matrix()
        cena.frame_set(1)
        bpy.context.view_layer.objects.active = esq
        bpy.ops.object.mode_set(mode='POSE')
        pose_de_vento(esq, figuras[figura])
        bpy.ops.object.mode_set(mode='OBJECT')
        for nome, direcao in (('frente', (-0.35, -1, 0.15)), ('lado', (1, -0.25, 0.1)), ('costas', (0.4, 1, 0.15))):
            M.camera(centro, direcao, 4.2, lente=50)
            M.renderizar(os.path.join(SAIDA, f'vento-{figura}-{nome}.png'), 500, 760)
        for pb in esq.pose.bones:
            pb.matrix_basis = Matrix()


if __name__ == '__main__':
    principal()
