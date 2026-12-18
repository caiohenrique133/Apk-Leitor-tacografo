#!/usr/bin/env python3
"""Testes de regressão do motor de cálculo (index.html) no Chromium headless.
Uso: python3 tools/testes/correr.py [filtro]
Serve a raiz do repositório, cria uma conta de teste, carrega gerador.js e cenarios.js e corre cada cenário:
cada um gera um .ddd sintético, chama parseDDD → RAW → rebuild() e verifica o resultado. No fim percorre todas as abas."""
import http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

RAIZ = os.environ.get('RAIZ') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
AQUI = os.path.dirname(os.path.abspath(__file__))
filtro = sys.argv[1] if len(sys.argv) > 1 else ''

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=RAIZ, **k)
    def log_message(self, *a): pass

srv = socketserver.TCPServer(('127.0.0.1', 0), H)
porta = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

erros = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith(f'http://127.0.0.1:{porta}') else r.continue_())
    url = f'http://127.0.0.1:{porta}/index.html'
    pg.goto(url)
    pg.evaluate("localStorage.clear();localStorage.setItem('tacho_perfis',JSON.stringify({lista:[{id:'p0',nome:'T'}],ativo:'p0'}))")
    pg.goto(url)
    pg.add_script_tag(path=os.path.join(AQUI, 'gerador.js'))
    pg.add_script_tag(path=os.path.join(AQUI, 'cenarios.js'))
    res = pg.evaluate("filtro=>correrCenarios(filtro)", filtro)
    falhas = 0
    for r in res:
        ok = all(c['ok'] for c in r['checks'])
        falhas += 0 if ok else 1
        print(('PASSA ' if ok else 'FALHA ') + r['nome'])
        for c in r['checks']:
            print(('   ok  ' if c['ok'] else '   XX  ') + c['txt'] + ('' if c['ok'] else '  → obtido: ' + json.dumps(c.get('obtido'), ensure_ascii=False)))
        if os.environ.get('VERBOSO'): print(json.dumps(r.get('resumo'), ensure_ascii=False, indent=1))
    # todas as abas com os dados do último cenário
    abas = pg.evaluate("""()=>{const e=[];TABS.forEach(t=>{try{TAB=t[0];nav();render()}catch(x){e.push(t[0]+': '+x.message)}});return {n:TABS.length,e}}""")
    print(f"Abas percorridas: {abas['n']}, erros: {abas['e'] or 'nenhum'}")
    if erros: print('Erros de página:', erros)
    b.close()
srv.shutdown()
sys.exit(1 if falhas or erros or abas['e'] else 0)
