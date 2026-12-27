# As poses paradas do gigante (docs/portfolio/pilulas/Plano das pílulas.md, PL3): abre o modelo de
# tools/gigante.py, põe cada pose nos ossos (tools/gigante_pose.py) e renderiza os passes que
# tools/gigante_folha.py junta.
#
# Rodar (sem interface):
#   D:/blender/blender.exe -b material/pilulas/modelo/gigante.blend --python-exit-code 1 -P tools/gigante_poses.py -- [saída]
# Escreve em material/pilulas/poses/ (fora do Git): por pose, a cabeça, as mãos e as pílulas em
# imagens separadas, com a profundidade, e poses.json com o que a composição precisa saber.
#
# As quatro poses: a cabeça baixa (a brasa dentro da lente, bem perto de quem olha), a cabeça
# erguida, as mãos fechadas e as mãos abertas. A mão aberta é a do modelo, como o Braga aprovou;
# a fechada é o punho de costas (gigante_pose.py conta por quê).

import json
import os
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
sys.path.insert(0, AQUI)
import gigante_pose as gp  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SAIDA = args[0] if args else os.path.join(RAIZ, 'material', 'pilulas', 'poses')
os.makedirs(SAIDA, exist_ok=True)

cena = bpy.context.scene
arm = bpy.data.objects['Gigante']
cam = bpy.data.objects['Camera']
cena.camera = cam
LX, LY = 1920, 1080
FPX = cam.data.lens / 36 * LX
POSES = {
    'lente': dict(titulo='A cabeça baixa', na_lente=True, maos=None, pilulas=False),
    'cabeca': dict(titulo='A cabeça erguida', na_lente=False, maos=None, pilulas=False),
    'fechadas': dict(titulo='As mãos fechadas', na_lente=False, maos='costas', pilulas=False),
    'oferta': dict(titulo='As mãos abertas', na_lente=False, maos='abertas', pilulas=True),
    # só para comparar com o punho de costas (estudo de 2026-12-20); sai quando o Braga escolher
    'punho': dict(titulo='O punho de palma para cima', na_lente=False, maos='punho', pilulas=False, estudo=True),
}

# --- as luzes e os passes ------------------------------------------------------------------------
mundo = bpy.data.worlds.new('vazio')
mundo.node_tree.nodes['Background'].inputs['Color'].default_value = (0, 0, 0, 1)
cena.world = mundo
cena.render.engine = 'BLENDER_EEVEE'
cena.render.film_transparent = True
cena.render.resolution_x, cena.render.resolution_y, cena.render.resolution_percentage = LX, LY, 100
cena.render.image_settings.file_format, cena.render.image_settings.color_mode = 'PNG', 'RGBA'
prof = bpy.data.materials.new('profundidade')
nt = prof.node_tree
nt.nodes.clear()
cd, mr, em, sai = (nt.nodes.new(n) for n in ('ShaderNodeCameraData', 'ShaderNodeMapRange', 'ShaderNodeEmission', 'ShaderNodeOutputMaterial'))
nt.links.new(cd.outputs['View Z Depth'], mr.inputs['Value'])
nt.links.new(mr.outputs['Result'], em.inputs['Color'])
nt.links.new(em.outputs['Emission'], sai.inputs['Surface'])
mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = 1.0, 0.0  # perto = claro


def luz(nome, tipo, onde, energia, tamanho):
    l = bpy.data.lights.new(nome, tipo)
    l.energy = energia
    if tipo == 'POINT':
        l.shadow_soft_size = tamanho
    else:
        l.size = tamanho
    o = bpy.data.objects.new(nome, l)
    o.location = onde
    cena.collection.objects.link(o)
    return o


def mirar(l, alvo):
    l.rotation_euler = (alvo - l.location).to_track_quat('-Z', 'Y').to_euler()


def renderizar(nome, perto, longe, com_profundidade=True):
    cena.view_settings.view_transform = 'Standard'
    cena.render.image_settings.color_depth = '8'
    bpy.context.view_layer.material_override = None
    cena.render.filepath = os.path.join(SAIDA, nome + '.png')
    bpy.ops.render.render(write_still=True)
    if not com_profundidade:
        return
    mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = perto, longe
    cena.view_settings.view_transform = 'Raw'
    cena.render.image_settings.color_depth = '16'
    bpy.context.view_layer.material_override = prof
    cena.render.filepath = os.path.join(SAIDA, nome + '-prof.png')
    bpy.ops.render.render(write_still=True)
    bpy.context.view_layer.material_override = None


def na_tela(v):
    q = world_to_camera_view(cena, cam, v)
    return [round(q.x * LX, 1), round((1 - q.y) * LY, 1)]


malhas = [o for o in bpy.data.objects if o.type == 'MESH']
do_rosto = [o for o in malhas if o.name.startswith(('Cabeca', 'Cabelo'))]
dos_oculos = [o for o in malhas if o.name.startswith('Oculos')]
das_maos = [o for o in malhas if o.name.startswith('Mao')]
das_pilulas = [o for o in malhas if o.name.startswith('Pilula')]
l_baixo, l_contorno = luz('de-baixo', 'AREA', (0, 0, 0), 7.5, 0.5), luz('contorno', 'AREA', (0, 0, 0), 5, 0.4)
l_brasa = luz('brasa', 'POINT', (0, 0, 0), 0.020, 0.006)
l_brasa.data.specular_factor = 0.3  # o reflexo dela na lente fica discreto: quem aparece é a própria brasa
l_frente = luz('frente', 'AREA', (0, -0.95, -0.30), 1.6, 0.6)
mirar(l_frente, Vector((0, -0.5, -0.5)))
l_reflexo = luz('reflexo', 'AREA', (0, -0.45, -0.05), 4.0, 0.9)
mirar(l_reflexo, Vector((0, -0.5, -0.5)))
l_pilulas = [luz('pilula-R', 'POINT', (0, 0, 0), 0.024, 0.012), luz('pilula-L', 'POINT', (0, 0, 0), 0.024, 0.012)]
todas = [l_baixo, l_contorno, l_brasa, l_frente, l_reflexo, *l_pilulas]


def passe(objetos, luzes, tapam=()):
    """Só "objetos" aparecem; os de "tapam" não aparecem, mas escondem o que fica atrás deles."""
    for o in malhas:
        o.hide_render = o not in objetos and o not in tapam
        o.is_holdout = o in tapam
    for l in todas:
        l.hide_render = l not in luzes


# O diagnóstico das mãos (material/pilulas/provas/diag_cena.py) importa este arquivo para usar a
# mesma câmera, as mesmas luzes e os mesmos passes; por isso as poses só rodam quando ele é chamado direto.
if __name__ == '__main__':
    relato = {}
    for nome, p in POSES.items():
        gp.zerar(arm)
        info = dict(titulo=p['titulo'], maos=bool(p['maos']), pilulas=p['pilulas'], estudo=p.get('estudo', False))
        if p['maos'] == 'costas':
            info['polegar'] = gp.maos_de_costas(arm)
        elif p['maos'] == 'punho':
            info['polegar'] = gp.punho(arm)
        if p['na_lente']:
            alvo, frente = gp.cabeca_na_lente(arm, cam)
        bpy.context.view_layer.update()
        centro = arm.matrix_world @ arm.pose.bones['cabeca'].matrix @ arm.data.bones['cabeca'].matrix_local.inverted() @ Vector((0, 0.055, 0.0575))
        dist = (cam.matrix_world.translation - centro).length
        info.update(cabeca_px=na_tela(centro), cabeca_alto_px=round(0.235 * FPX / dist, 1))
        if p['na_lente']:  # perto da câmera: só a brasa ilumina, logo adiante da lente; os óculos saem à parte
            brasa = alvo - frente * 0.045
            l_brasa.location = brasa
            info['brasa_px'] = na_tela(brasa)
            perto, longe = 0.04, 0.60
            passe(dos_oculos, [l_brasa], tapam=do_rosto)
            renderizar(f'{nome}-oculos', perto, longe)
            passe(do_rosto, [l_brasa])
        else:
            l_baixo.location, l_contorno.location = centro + Vector((0, -0.50, -0.60)), centro + Vector((0.45, 0.35, 0.45))
            mirar(l_baixo, centro)
            mirar(l_contorno, centro)
            perto, longe = 0.25, 1.35
            passe(do_rosto + dos_oculos, [l_baixo, l_contorno])
        info['perto'], info['longe'] = perto, longe
        renderizar(f'{nome}-cabeca', perto, longe)
        if p['maos']:
            onde = [arm.matrix_world @ arm.pose.bones[f'pilula.{s}'].head for s in ('R', 'L')]
            for l, q in zip(l_pilulas, onde):
                l.location = q
            info['pilulas_px'] = [na_tela(q) for q in onde]
            passe(das_maos, [l_frente, *l_pilulas] if p['pilulas'] else [l_frente])
            renderizar(f'{nome}-maos', perto, longe)
        if p['pilulas']:
            passe(das_pilulas, [l_reflexo])
            renderizar(f'{nome}-pilulas', perto, longe, com_profundidade=False)
        relato[nome] = info
    json.dump(relato, open(os.path.join(SAIDA, 'poses.json'), 'w'), indent=1)
    print('@@JSON@@', json.dumps(relato))
