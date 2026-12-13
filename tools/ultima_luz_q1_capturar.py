"""A última luz, Q1: capturas limpas da queda de hoje, pelo __medicao do ?debug.

Antes: DERIVA = 0 em src/render/cidade/cidade.js, numa cópia local (nunca no
repositório), para os blocos ficarem onde o Blender os põe (tools/ultima_luz_q1_cena.py).
E: npm run dev e python tools/servidor_medicao.py. Saem em material/medicao/.

Roda o site do dev em 127.0.0.1:4321 num Chrome sem placa de vídeo, em ?webgl,
e grava pelo tools/servidor_medicao.py (material/medicao/).
Uso: python3 capturar.py 0.45 0.65 0.85
"""
import sys
import time
from playwright.sync_api import sync_playwright

PONTOS = [float(p) for p in sys.argv[1:]] or [0.45, 0.65, 0.85]
URL = 'http://127.0.0.1:4321/?debug&webgl'

with sync_playwright() as p:
    nav = p.chromium.launch(
                args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    )
    pagina = nav.new_page(viewport={'width': 1920, 'height': 1080})
    erros = []
    pagina.on('console', lambda m: erros.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    pagina.on('pageerror', lambda e: erros.append(f'pageerror: {e}'))
    pagina.goto(URL, wait_until='load', timeout=120000)
    pagina.wait_for_function('() => window.__medicao && typeof window.__medicao.capturar === "function"', timeout=180000)
    time.sleep(20)  # o preloader e os shaders
    for ponto in PONTOS:
        nome = f'q1-fundo-{round(ponto * 100):03d}.png'
        t0 = time.time()
        pagina.evaluate(f'() => __medicao.irPara(3, {ponto})')
        time.sleep(4)
        r = pagina.evaluate(
            f"() => __medicao.capturar('{nome}', {{ largura: 1920, altura: 1080, parado: true, instante: 100 }})"
        )
        print(nome, r, f'{time.time() - t0:.1f}s', flush=True)
    print('\n'.join(erros[:30]))
    nav.close()
