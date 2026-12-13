"""Q4 refeita, base de contexto: capturas do site nas batidas das mãos, em
1920 × 1080 como as da Q1, com a câmera assentada (anda até o ponto em passos
curtos, para o caminho amortecido da câmera alcançar a rolagem).
Uso: python3 capturar_contexto.py prefixo 0.45 0.65 ...
"""
import json
import sys
import time
from playwright.sync_api import sync_playwright

PREFIXO = sys.argv[1]
PONTOS = [float(p) for p in sys.argv[2:]]
URL = 'http://127.0.0.1:4321/?debug&webgl'
OPCOES = json.dumps({'queda': {'escolhido': '3d', 'tamanho': '3'}})

with sync_playwright() as p:
    nav = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pagina = nav.new_page(viewport={'width': 1920, 'height': 1080})
    pagina.add_init_script(f"localStorage.setItem('debug-opcoes', {json.dumps(OPCOES)})")
    pagina.goto(URL, wait_until='load', timeout=180000)
    pagina.wait_for_function('() => window.__medicao && typeof window.__medicao.capturar === "function"', timeout=240000)
    time.sleep(25)
    atual = PONTOS[0] - 0.05
    for ponto in PONTOS:
        while atual < ponto - 1e-6:
            atual = min(ponto, atual + 0.01)
            pagina.evaluate(f'() => __medicao.irPara(3, {atual})')
            time.sleep(0.6)
        time.sleep(8)
        nome = f'{PREFIXO}-{round(ponto * 1000):04d}.png'
        r = pagina.evaluate(f"() => __medicao.capturar('{nome}', {{ largura: 1920, altura: 1080, parado: true, instante: 100 }})")
        print(nome, r, flush=True)
    nav.close()
