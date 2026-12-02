# Clone: veste o modelo "Low Poly Male Character" (alicewithalex, Sketchfab,
# CC BY 4.0) de preto pintando o corpo por região.
#
# Edita o GLB direto (sem passar pelo exportador do Blender): os vértices, o
# rig, os pesos, a hierarquia e a escala ficam idênticos ao original. Só
# mudam os materiais e a lista de triângulos do corpo, que é dividida em uma
# primitiva por região. Cada vértice é da região do osso que mais pesa nele;
# a face fica na região dos seus vértices (face mista fica com o pano):
#   cabeça, pescoço, mãos e dedos -> pele cinza
#   quadril e pernas              -> calça preta
#   pés e dedos dos pés           -> sapato preto (um pouco mais brilhante)
#   o resto (tronco e braços)     -> camisa preta
# A cueca vira calça; o cabelo fica preto.
#
#   python -I tools/clone_agente_pintar.py <entrada.glb> <saída.glb>
# O GLB de entrada não é alterado.

import json
import struct
import sys
from collections import defaultdict

ENTRADA, SAIDA = sys.argv[1], sys.argv[2]

CORES = {  # cor linear, aspereza
    'clone-pele-cinza': ((0.20, 0.20, 0.20), 0.75),
    'clone-camisa': ((0.012, 0.012, 0.013), 0.80),
    'clone-calca': ((0.016, 0.016, 0.017), 0.85),
    'clone-sapato': ((0.008, 0.008, 0.008), 0.35),
    'clone-cabelo': ((0.010, 0.010, 0.010), 0.70),
}
COMP = {5120: ('b', 1), 5121: ('B', 1), 5122: ('h', 2), 5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}
NCOMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def regiao_do_osso(nome):
    base = nome.split('_')[0].split('.')[0]
    if base in ('Head', 'Neck', 'Palm') or (base[:1] == 'f' and base[1:2].isdigit()):
        return 'clone-pele-cinza'
    if base in ('Foot', 'Toe'):
        return 'clone-sapato'
    if base in ('Pelvis', 'UpLeg', 'LowLeg'):
        return 'clone-calca'
    return 'clone-camisa'


def ler_glb(caminho):
    d = open(caminho, 'rb').read()
    magia, versao, _ = struct.unpack('<4sII', d[:12])
    assert magia == b'glTF' and versao == 2
    pos, js, binario = 12, None, b''
    while pos < len(d):
        n, tipo = struct.unpack('<I4s', d[pos:pos + 8])
        bloco = d[pos + 8:pos + 8 + n]
        if tipo == b'JSON':
            js = json.loads(bloco)
        elif tipo == b'BIN\x00':
            binario = bloco
        pos += 8 + n
    return js, bytearray(binario)


def ler_acessor(js, binario, i):
    a = js['accessors'][i]
    bv = js['bufferViews'][a['bufferView']]
    fmt, tam = COMP[a['componentType']]
    nc = NCOMP[a['type']]
    passo = bv.get('byteStride') or tam * nc
    ini = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    out = []
    for k in range(a['count']):
        o = ini + k * passo
        v = struct.unpack_from('<' + fmt * nc, binario, o)
        if a.get('normalized') and fmt in 'BH':
            v = tuple(x / (255.0 if fmt == 'B' else 65535.0) for x in v)
        out.append(v if nc > 1 else v[0])
    return out


def gravar_glb(caminho, js, binario):
    while len(binario) % 4:
        binario.append(0)
    js['buffers'][0]['byteLength'] = len(binario)
    texto = json.dumps(js, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    texto += b' ' * ((4 - len(texto) % 4) % 4)
    total = 12 + 8 + len(texto) + 8 + len(binario)
    with open(caminho, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, total))
        f.write(struct.pack('<I4s', len(texto), b'JSON') + texto)
        f.write(struct.pack('<I4s', len(binario), b'BIN\x00') + bytes(binario))


def principal():
    js, binario = ler_glb(ENTRADA)
    assert len(js['buffers']) == 1
    # materiais novos (os antigos ficam no fim, sem uso, e saem abaixo)
    mats = {}
    for nome, (cor, aspereza) in CORES.items():
        mats[nome] = len(js['materials'])
        js['materials'].append({'name': nome, 'doubleSided': True, 'pbrMetallicRoughness': {
            'baseColorFactor': [*cor, 1.0], 'metallicFactor': 0.0, 'roughnessFactor': aspereza}})
    nomes_antigos = {i: m.get('name') for i, m in enumerate(js['materials'])}
    juntas = js['skins'][0]['joints']
    regiao_junta = [regiao_do_osso(js['nodes'][n].get('name', '')) for n in juntas]
    for malha in js['meshes']:
        novas = []
        for prim in malha['primitives']:
            antigo = nomes_antigos.get(prim.get('material'))
            if antigo == 'Hair_Color':
                prim['material'] = mats['clone-cabelo']
                novas.append(prim)
                print('CABELO', malha.get('name'))
                continue
            if antigo == 'Material.002':
                prim['material'] = mats['clone-calca']
                novas.append(prim)
                print('CUECA->CALCA', malha.get('name'))
                continue
            # o corpo: separa os triângulos por região
            at = prim['attributes']
            jj = ler_acessor(js, binario, at['JOINTS_0'])
            ww = ler_acessor(js, binario, at['WEIGHTS_0'])
            if 'indices' in prim:
                idx = ler_acessor(js, binario, prim['indices'])
            else:
                idx = list(range(len(jj)))
            assert prim.get('mode', 4) == 4 and len(idx) % 3 == 0
            # região de cada vértice: a do osso que mais pesa nele
            reg_v = []
            for v in range(len(jj)):
                soma = defaultdict(float)
                for j, w in zip(jj[v], ww[v]):
                    if w > 0:
                        soma[regiao_junta[j]] += w
                reg_v.append(max(soma, key=soma.get) if soma else 'clone-camisa')
            # face com os três vértices na mesma região fica nela; face mista
            # fica com o pano de maior prioridade. Assim as bordas (gola,
            # punhos, cintura, tornozelos) seguem arestas, sem serrilhado.
            prioridade = ['clone-camisa', 'clone-calca', 'clone-sapato', 'clone-pele-cinza']
            por_regiao = defaultdict(list)
            for t in range(0, len(idx), 3):
                regs = {reg_v[v] for v in idx[t:t + 3]}
                reg = min(regs, key=prioridade.index)
                por_regiao[reg].extend(idx[t:t + 3])
            for reg, lista in por_regiao.items():
                while len(binario) % 4:
                    binario.append(0)
                ini = len(binario)
                binario += struct.pack('<%dI' % len(lista), *lista)
                js['bufferViews'].append({'buffer': 0, 'byteOffset': ini, 'byteLength': len(lista) * 4,
                                          'target': 34963})
                js['accessors'].append({'bufferView': len(js['bufferViews']) - 1, 'componentType': 5125,
                                        'count': len(lista), 'type': 'SCALAR',
                                        'min': [min(lista)], 'max': [max(lista)]})
                nova = {k: v for k, v in prim.items() if k not in ('indices', 'material')}
                nova['indices'] = len(js['accessors']) - 1
                nova['material'] = mats[reg]
                novas.append(nova)
            print('CORPO', malha.get('name'), {r: len(l) // 3 for r, l in por_regiao.items()})
        malha['primitives'] = novas
    # tira os materiais antigos que ficaram sem uso e renumera
    usados = sorted({p['material'] for m in js['meshes'] for p in m['primitives']})
    novo_indice = {velho: novo for novo, velho in enumerate(usados)}
    js['materials'] = [js['materials'][i] for i in usados]
    for m in js['meshes']:
        for p in m['primitives']:
            p['material'] = novo_indice[p['material']]
    # crédito e aviso de modificação (CC BY 4.0 pede os dois)
    extras = js['asset'].setdefault('extras', {})
    extras['modifications'] = ('Cores alteradas para o portfólio do Braga: roupa preta pintada por região '
                               '(camisa, calça, sapato), pele cinza, cabelo preto. Geometria e rig sem alteração.')
    gravar_glb(SAIDA, js, binario)
    print('SALVO', SAIDA, 'materiais', [m['name'] for m in js['materials']])


principal()
