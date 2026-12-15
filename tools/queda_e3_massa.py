# A massa do primeiro clarão da queda (E3.3; o Braga a escolheu em 2026-12-15:
# "a A, muitos e longe"): doze clones inteiros, de vários tamanhos, caindo do
# alto e da esquerda. São o clone e as poses de mão de ultima_luz_q4_quadros.py,
# sem mudança nenhuma na aparência dele.
#
# Eles caem, não voam: a mão vai à frente e para baixo, e os pés ficam para o
# alto e para a esquerda. (Vindos de baixo, apontando para ele, pareciam voar
# para cima.) Nenhum corpo toca a borda da imagem: o site estica a borda da
# máscara, e um corpo cortado vira uma faixa preta até o fim da tela.
#
# Sai em material/queda/ultima-luz/q4/quadros/q4-0330-massa(-cores.png e .json);
# dali, tools/queda_tom_mascaras.py faz public/queda/massa.webp.
#
# Uso, sem janela: blender -b --factory-startup -P tools/queda_e3_massa.py
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.argv = ["blender"]  # as ferramentas carregadas leem os argumentos delas
Q4 = {"__file__": os.path.join(AQUI, "ultima_luz_q4_quadros.py"), "__name__": "q4"}
with open(Q4["__file__"], encoding="utf-8") as arq:
    exec(compile(arq.read(), Q4["__file__"], "exec"), Q4)

# Onde ele está na imagem (1920 x 1080), à direita da massa.
ELE = [1250, 290]
# (pose da mão, a palma na imagem, pixels por metro, para onde a mão aponta em
# graus, 0 à direita e 90 para baixo, e se o clone é espelhado)
MASSA = [
    ("garra", 860, 370, 165, 24, False),
    ("alcance", 750, 600, 125, 36, True),
    ("gancho", 670, 200, 92, 16, False),
    ("alcance", 585, 440, 84, 30, False),
    ("garra", 570, 730, 88, 44, True),
    ("gancho", 740, 840, 100, 50, False),
    ("alcance", 470, 290, 56, 22, True),
    ("garra", 450, 570, 52, 36, False),
    ("gancho", 560, 940, 60, 50, True),
    ("garra", 390, 420, 38, 28, False),
    ("alcance", 420, 820, 42, 46, False),
    ("garra", 495, 120, 44, 14, True),
]

Q4["preparar"]()
dados = Q4["quadro"](
    "0330-massa",
    [dict(unidade=u, ponto="palma", em=(x, y), rumo=r, px_m=pxm, espelho=e) for u, x, y, pxm, r, e in MASSA],
    ELE,
    0.0,
)
print("[massa]", len(dados["elementos"]), "clones em", dados["render"])
