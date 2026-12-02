# O banco de gestos (fase 0.5 do plano da massa, aba "Coreografia dos clones").
#
# Um gesto é um clipe autoral com três tempos marcados (antecipação, golpe,
# sobra) e regras de uso; a agenda distribui gestos pelos clones com retiming
# e espelhamento, e o relatório conta quantos clones fazem o mesmo gesto no
# mesmo tempo (o que, junto com os olhos, mede o "robótico"). Python puro:
# sem bpy, para rodar aqui e nos testes.

import math
import random
from dataclasses import dataclass, field


@dataclass
class Gesto:
    nome: str                    # nome da action no Blender
    quadros: int                 # duração do clipe na escala 1
    antecipa: int                # quadro em que a antecipação termina (começa o golpe)
    golpe: int                   # quadro do golpe (a mão chega)
    sobra: int                   # quadro em que a sobra assenta
    lado: str = 'r'              # 'r', 'l' ou '-' (sem lado)
    espelho: str | None = None   # a action espelhada, se houver
    retiming: tuple = (0.85, 1.25)  # escala de tempo permitida (mais rápido, mais lento)
    peso: float = 1.0            # quão dramático (1 = normal)
    usa_tronco: bool = True      # se o gesto move tronco e cabeça (não só o braço)


@dataclass
class Uso:
    clone: int
    gesto: Gesto
    inicio: float
    escala: float = 1.0
    espelhado: bool = False

    @property
    def fim(self):
        return self.inicio + self.gesto.quadros * self.escala

    def fase(self, f):
        """Em que tempo do gesto o clone está no quadro f: 'antes', 'antecipa',
        'golpe', 'sobra', 'depois'."""
        t = (f - self.inicio) / self.escala
        if t < 0:
            return 'antes'
        if t < self.gesto.antecipa:
            return 'antecipa'
        if t < self.gesto.golpe:
            return 'golpe'
        if t < self.gesto.sobra:
            return 'sobra'
        if t < self.gesto.quadros:
            return 'assenta'
        return 'depois'


@dataclass
class Agenda:
    usos: list = field(default_factory=list)
    semente: int = 7

    def __post_init__(self):
        self.rnd = random.Random(self.semente)

    def ocupado(self, clone, inicio, fim):
        return any(u.clone == clone and u.inicio < fim and inicio < u.fim for u in self.usos)

    def agendar(self, clone, gesto, inicio, escala=None, espelhado=None):
        """Agenda um gesto com retiming sorteado na faixa do gesto; espelha
        se o gesto tem espelho e o sorteio (ou o pedido) mandar."""
        escala = escala if escala is not None else self.rnd.uniform(*gesto.retiming)
        if espelhado is None:
            espelhado = bool(gesto.espelho) and self.rnd.random() < 0.5
        u = Uso(clone, gesto, inicio, escala, espelhado)
        if self.ocupado(clone, u.inicio, u.fim):
            return None
        self.usos.append(u)
        return u

    def no_quadro(self, f):
        return [u for u in self.usos if u.inicio <= f < u.fim]


def relatorio_repeticao(usos, de, ate, janela=3, passo=1):
    """Para cada quadro, quantos clones estão no MESMO gesto e na MESMA fase
    (começados a menos de 'janela' quadros uns dos outros, na mesma escala de
    tempo arredondada). Devolve (por_quadro, resumo), onde por_quadro é uma
    lista de (quadro, ativos, maior grupo igual, gesto do grupo) e resumo tem
    o máximo, a média e a fração de quadros com grupos de 3 ou mais."""
    por_quadro = []
    for f in range(de, ate + 1, passo):
        ativos = [u for u in usos if u.inicio <= f < u.fim]
        grupos = {}
        for u in ativos:
            chave = (u.gesto.nome, u.espelhado, round(u.escala, 1), int(u.inicio // janela))
            grupos.setdefault(chave, []).append(u)
        maior = max(grupos.values(), key=len, default=[])
        por_quadro.append((f, len(ativos), len(maior), maior[0].gesto.nome if maior else None))
    maximos = [m for _, _, m, _ in por_quadro]
    resumo = {
        'maior grupo igual': max(maximos, default=0),
        'media do maior grupo': sum(maximos) / max(1, len(maximos)),
        'quadros com 3+ iguais': sum(m >= 3 for m in maximos) / max(1, len(maximos)),
        'gestos distintos usados': len({u.gesto.nome for u in usos}),
        'usos': len(usos),
    }
    return por_quadro, resumo


def variedade_de_tempo(usos):
    """Quão variado é o ritmo: desvio-padrão relativo dos intervalos entre
    inícios de gestos do mesmo clone (0 = metrônomo)."""
    por_clone = {}
    for u in sorted(usos, key=lambda u: u.inicio):
        por_clone.setdefault(u.clone, []).append(u.inicio)
    cvs = []
    for inicios in por_clone.values():
        d = [b - a for a, b in zip(inicios, inicios[1:])]
        if len(d) >= 2:
            m = sum(d) / len(d)
            s = math.sqrt(sum((x - m) ** 2 for x in d) / len(d))
            cvs.append(s / m if m else 0.0)
    return sum(cvs) / len(cvs) if cvs else 0.0
