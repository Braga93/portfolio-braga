# O corpo dele com a coluna solta (o refino da queda, 2026-12-23): as gravações "arco" (o laço)
# e "agarrado-pes" (a reação à boca) de tools/queda_e3_ele.py, com o peito e a bacia torcendo
# ao contrário um do outro. A física é a mesma (tools/ultima_luz_q3_queda.py); o que muda:
# - os corpos rígidos do peito, da barriga e do quadril seguem a parte da coluna em que estão;
# - a coluna e o corpo inteiro rolam devagar, por séries suaves que nunca param;
# - os braços e as pernas partem de uma pose mais assimétrica, com mais vento.
#
# Rodar (uns 2 minutos cada uma; não abre janela):
#   D:/blender/blender.exe -b --python tools/queda_corpo_solto.py -- solto
#   D:/blender/blender.exe -b --python tools/queda_corpo_solto.py -- solto-agarrado
# Grava em material/queda/corpo-solto (ou na pasta dita depois do nome). Dali para o site:
#   node tools/gerar_escolhido.mjs
#   node tools/gerar_escolhido.mjs material/queda/corpo-solto/escolhido-bruto-solto-agarrado.glb public/queda/escolhido-agarrado.glb --trecho=90,240 --so-movimento
import json
import math
import os
import random
import sys

sys.dont_write_bytecode = True
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ARGUMENTOS = sys.argv[sys.argv.index("--") + 1:]
NOME = ARGUMENTOS[0]
PASTA = os.path.abspath(ARGUMENTOS[1]) if len(ARGUMENTOS) > 1 else os.path.join(RAIZ, "material", "queda", "corpo-solto")
os.makedirs(PASTA, exist_ok=True)

# Cada osso da coluna: quanto torce, arqueia e entorta (graus), o atraso (quadros) e o sorteio.
COLUNA = {"chest": (6, 6, 4, 0, 21), "hips": (-7, -5, -4, 14, 21)}
PERIODOS = (3.6, 3.4, 4.4)  # segundos, na mesma ordem
TRONCO = ((5.2, 7), (4.3, 5), (6.1, 4))  # o corpo inteiro: (período, graus) em X, Y e Z
AMORTECE = {"pescoco": 0.75, "cabeca": 0.75}
SEGMENTOS = {"pescoco": 2.2, "cabeca": 2.6}
PERNAS = [
    ["thigh_fk.R", [1.0, -0.22, 0.5]], ["shin_fk.R", [1.0, -0.12, 0.3]],
    ["thigh_fk.L", [1.0, 0.28, 0.3]], ["shin_fk.L", [1.0, 0.18, 0.1]],
]
GRAVACOES = {
    "solto": {
        "base": "arco", "ar": {"vento": 1.7, "rajada": 2.6}, "acalma": None,
        "pose": [
            ["upper_arm_fk.R", [0.45, -0.75, 0.8]], ["forearm_fk.R", [0.3, -0.8, 0.9]],
            ["upper_arm_fk.L", [0.6, 0.72, 0.5]], ["forearm_fk.L", [0.45, 0.78, 0.66]],
        ],
    },
    "solto-agarrado": {
        # "acalma": de que quadro a que quadro a coluna se aquieta, e quanto sobra.
        "base": "agarrado-pes", "ar": {"vento": 1.7, "rajada": 3.0}, "acalma": (91, 200, 0.35),
        "pose": [
            ["upper_arm_fk.R", [0.42, -0.6, 1.0]], ["forearm_fk.R", [0.7, -0.55, 0.6]],
            ["upper_arm_fk.L", [0.6, 0.7, 0.6]], ["forearm_fk.L", [0.75, 0.6, 0.35]],
        ],
    },
}
GRAVACAO = GRAVACOES[NOME]


def trocar(fonte, de, para):
    if de not in fonte:
        raise SystemExit(f"tools/queda_e3_ele.py mudou, e isto não está mais lá: {de}")
    return fonte.replace(de, para)


# A gravação da E3, com os arquivos dela apontados para a pasta daqui.
CAMINHO = os.path.join(RAIZ, "tools", "queda_e3_ele.py")
with open(CAMINHO, encoding="utf-8") as arquivo:
    fonte = arquivo.read()
fonte = trocar(fonte, 'PASTA = os.path.join(RAIZ, "material", "queda", "e3-1-passagem")', f"PASTA = {PASTA!r}")
fonte = trocar(
    fonte,
    'Q["ARQUIVO"] = os.path.join(RAIZ, "material", "blender", f"ultima-luz-e3{_nome(variante)}.blend")',
    'Q["ARQUIVO"] = os.path.join(PASTA, f"corpo{_nome(variante)}.blend")',
)
E3 = {"__name__": "e3", "__file__": CAMINHO}
exec(compile(fonte, "queda_e3_ele.py", "exec"), E3)

import bpy  # noqa: E402
from mathutils import Matrix  # noqa: E402

Q = E3["Q"]
E3["VARIANTES"][NOME] = {**E3["VARIANTES"][GRAVACAO["base"]], "pose": GRAVACAO["pose"] + PERNAS}
Q["AR"].update(GRAVACAO["ar"])
Q["AMORTECE_GIRO"].update(AMORTECE)
Q["SEGMENTOS"] = [(*s[:5], SEGMENTOS.get(s[0], s[5]), s[6]) for s in Q["SEGMENTOS"]]
FIM, FPS = Q["FIM"], Q["FPS"]


def suave(u):
    return u * u * u * (u * (6 * u - 15) + 10)


def calma(f):
    if not GRAVACAO["acalma"]:
        return 1
    de, ate, sobra = GRAVACAO["acalma"]
    return 1 - (1 - sobra) * suave(min(max((f - de) / (ate - de), 0), 1))


def serie(semente, periodo, graus, hz, zeta):
    """Uma oscilação sem repetição visível: pontos sorteados de sinais alternados, ligados com suavidade."""
    sorteio = random.Random(semente)
    pontos = [sorteio.uniform(-1, 1) for _ in range(int(FIM / FPS / periodo) + 4)]
    pontos = [abs(x) * 0.6 + 0.4 if i % 2 else -abs(x) * 0.6 - 0.4 for i, x in enumerate(pontos)]
    entrada = []
    for f in range(FIM):
        t = f / FPS / periodo
        i = int(t)
        u = suave(t - i)
        entrada.append(pontos[i] * (1 - u) + pontos[i + 1] * u)
    saida = Q["_centrar"](Q["_resposta"](entrada, hz, zeta))
    maior = max(abs(x) for x in saida)
    chega = Q["ENTRADA"] * 2
    return [graus * x / maior * calma(f) * min(1, f / chega) ** 2 * (3 - 2 * min(1, f / chega)) for f, x in enumerate(saida)]


def giro(series, i):
    return (
        Matrix.Rotation(math.radians(series[0][i]), 3, "X")
        @ Matrix.Rotation(math.radians(series[1][i]), 3, "Y")
        @ Matrix.Rotation(math.radians(series[2][i]), 3, "Z")
    )


montar_da_v7 = Q["montar"]


def montar(ele):
    objetos = montar_da_v7(ele)

    def pendurar(nome, osso):
        o = bpy.data.objects[nome]
        lugar = o.matrix_world.copy()
        o.parent, o.parent_type, o.parent_bone = ele, "BONE", osso
        o.matrix_parent_inverse = Matrix()
        bpy.context.view_layer.update()
        o.matrix_world = lugar
        bpy.context.view_layer.update()

    pendurar("rd-tronco", "spine_fk.003")
    pendurar("rd-col-peito", "spine_fk.003")
    pendurar("rd-col-barriga", "spine_fk.001")
    pendurar("rd-col-quadril", "spine_fk")
    for lado in "RL":
        bpy.data.objects[f"rd-junta-coxa.{lado}"].rigid_body_constraint.object1 = bpy.data.objects["rd-col-quadril"]
    mundo = ele.matrix_world.to_3x3()
    for nome, (torce, arqueia, entorta, atraso, semente) in COLUNA.items():
        osso = ele.pose.bones[nome]
        base = osso.matrix.to_3x3().normalized()
        series = [serie(semente + i, PERIODOS[i], graus, 0.45, 0.6) for i, graus in enumerate((torce, arqueia, entorta))]
        if osso.rotation_mode != "QUATERNION":
            osso.rotation_mode = "QUATERNION"
        parado = osso.rotation_quaternion.copy()
        local = mundo @ base
        for f in range(1, FIM + 1):
            osso.rotation_quaternion = parado @ (local.transposed() @ giro(series, max(0, f - 1 - atraso)) @ local).to_quaternion()
            osso.keyframe_insert("rotation_quaternion", frame=f)
    bpy.context.scene.frame_set(1)
    return objetos


def animar_tronco(ele):
    """O corpo inteiro rola devagar em volta do quadril; os membros sentem pela junta."""
    parado = ele.matrix_world.to_quaternion()
    ele.rotation_mode = "QUATERNION"
    ele.rotation_quaternion = parado
    series = [serie(51 + i, periodo, graus, 0.35, 0.7) for i, (periodo, graus) in enumerate(TRONCO)]
    for f in range(1, FIM + 1):
        ele.rotation_quaternion = giro(series, f - 1).to_quaternion() @ parado
        ele.keyframe_insert("rotation_quaternion", frame=f)
    bpy.context.scene.frame_set(1)


Q["montar"] = montar
Q["animar_tronco"] = animar_tronco
relatorio = E3["gravar"](NOME)
print("RELATORIO", json.dumps({k: relatorio[k] for k in ("serenidade", "tranco_rel", "abas", "penetracao_mm", "nascem_dentro_mm", "segundos")}, ensure_ascii=False))
