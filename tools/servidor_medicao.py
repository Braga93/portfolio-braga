"""Servidor local para a ferramenta de medição (tools/medicao).

- Serve a pasta do projeto, com suporte a Range, para o navegador poder pular
  para qualquer ponto de um vídeo de referência.
- Aceita POST /salvar?nome=arquivo.ext e grava o corpo em material/medicao/,
  que fica fora do Git. A página de medição e o ?debug do site usam isso para
  guardar quadros, folhas de conferência e resultados em JSON.
- Responde com CORS liberado para localhost, porque o site roda em outra porta.

Uso: python tools/servidor_medicao.py   (porta 8766)
"""

import http.server
import os
import re
import sys
from urllib.parse import parse_qs, urlparse

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SAIDA = os.path.join(RAIZ, 'material', 'medicao')
PORTA = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
NOME_VALIDO = re.compile(r'^[\w.\-]+$')


class Manipulador(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=RAIZ, **kwargs)

    def end_headers(self):
        origem = self.headers.get('Origin', '')
        if origem.startswith('http://localhost') or origem.startswith('http://127.0.0.1'):
            self.send_header('Access-Control-Allow-Origin', origem)
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_POST(self):
        url = urlparse(self.path)
        nome = parse_qs(url.query).get('nome', [''])[0]
        if url.path != '/salvar' or not NOME_VALIDO.match(nome):
            self.send_error(400, 'use POST /salvar?nome=arquivo.ext')
            return
        tamanho = int(self.headers.get('Content-Length', 0))
        os.makedirs(SAIDA, exist_ok=True)
        with open(os.path.join(SAIDA, nome), 'wb') as arquivo:
            arquivo.write(self.rfile.read(tamanho))
        self.send_response(200)
        self.send_header('Content-Type', 'text/plain')
        self.end_headers()
        self.wfile.write(f'material/medicao/{nome}'.encode())

    # Range, para pular em vídeos.
    def send_head(self):
        intervalo = self.headers.get('Range')
        caminho = self.translate_path(self.path)
        if not intervalo or not os.path.isfile(caminho):
            return super().send_head()
        achado = re.match(r'bytes=(\d*)-(\d*)', intervalo)
        tamanho = os.path.getsize(caminho)
        inicio = int(achado.group(1)) if achado.group(1) else max(0, tamanho - int(achado.group(2)))
        fim = int(achado.group(2)) if achado.group(1) and achado.group(2) else tamanho - 1
        fim = min(fim, tamanho - 1)
        arquivo = open(caminho, 'rb')
        arquivo.seek(inicio)
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(caminho))
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Range', f'bytes {inicio}-{fim}/{tamanho}')
        self.send_header('Content-Length', str(fim - inicio + 1))
        self.end_headers()
        self._restante = fim - inicio + 1
        return arquivo

    def copyfile(self, origem, destino):
        restante = getattr(self, '_restante', None)
        if restante is None:
            return super().copyfile(origem, destino)
        while restante > 0:
            bloco = origem.read(min(65536, restante))
            if not bloco:
                break
            try:
                destino.write(bloco)
            except (BrokenPipeError, ConnectionResetError):
                break
            restante -= len(bloco)

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    print(f'medição em http://127.0.0.1:{PORTA}/tools/medicao/  (salvando em {SAIDA})', flush=True)
    http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), Manipulador).serve_forever()
