# Grava o crédito (autor, licença, fonte, modificações) em asset.extras de
# um GLB. O exportador do Blender não leva os extras do arquivo original, e a
# licença CC BY pede o crédito e o aviso de modificação junto da obra.
#   python -I tools/glb_credito.py <arquivo.glb> <modificações>
import json
import struct
import sys

CAMINHO, MODIFICACOES = sys.argv[1], sys.argv[2]
CREDITO = {
    'author': 'alicewithalex (https://sketchfab.com/alicewithalex)',
    'license': 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)',
    'source': 'https://sketchfab.com/3d-models/low-poly-male-character-free-download-634469944b1f4778940da77b72deb439',
    'title': 'Low Poly Male Character [Free Download]',
}

d = open(CAMINHO, 'rb').read()
magia, versao, _ = struct.unpack('<4sII', d[:12])
assert magia == b'glTF' and versao == 2
n, tipo = struct.unpack('<I4s', d[12:20])
assert tipo == b'JSON'
js = json.loads(d[20:20 + n])
resto = d[20 + n:]
js.setdefault('asset', {}).setdefault('extras', {}).update(CREDITO)
js['asset']['extras']['modifications'] = MODIFICACOES
texto = json.dumps(js, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
texto += b' ' * ((4 - len(texto) % 4) % 4)
with open(CAMINHO, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(texto) + len(resto)))
    f.write(struct.pack('<I4s', len(texto), b'JSON') + texto)
    f.write(resto)
print('ok', CAMINHO, js['asset']['extras']['author'])
