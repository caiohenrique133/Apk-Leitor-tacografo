#!/usr/bin/env python3
"""Teste da fila da nuvem: alterações feitas sem rede são enviadas quando a rede volta.
Uso: python3 tools/teste_fila_nuvem.py <pasta a servir> [porta]
A nuvem (Supabase) é imitada com page.route; «sem rede» = context.set_offline(True) + a nuvem a falhar."""
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright

PASTA = os.path.abspath(sys.argv[1]); PORTA = int(sys.argv[2]) if len(sys.argv) > 2 else 8770
URL = f'http://127.0.0.1:{PORTA}/'
NUVEM = 'https://teste-fila.supabase.co'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORTA), '--bind', '127.0.0.1', '-d', PASTA],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
R = {'pedidos_nuvem': [], 'falhas': []}
estado = {'rede': True}
try:
    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-proxy-server'])
        ctx = br.new_context()
        def nuvem(route):
            rq = route.request
            if not estado['rede']: return route.abort('internetdisconnected')
            R['pedidos_nuvem'].append(rq.method + ' ' + rq.url.replace(NUVEM, ''))
            h = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*'}
            if rq.method == 'OPTIONS': return route.fulfill(status=204, headers=h)
            if '/rest/v1/dados' in rq.url and rq.method == 'GET': return route.fulfill(status=200, headers=h, json=[])
            if '/rest/v1/dados' in rq.url and rq.method == 'POST':
                R['enviado'] = json.loads(rq.post_data or '{}'); return route.fulfill(status=201, headers=h, body='')
            return route.fulfill(status=200, headers=h, json=[])
        ctx.route(NUVEM + '/**', nuvem)
        pg = ctx.new_page()
        pg.on('dialog', lambda d: d.accept())
        pg.goto(URL); pg.wait_for_selector('#boasNome')
        pg.fill('#boasNome', 'Teste Fila')
        with pg.expect_navigation(): pg.click('#boasF button[type=submit]')
        pg.evaluate("""n=>{const k='tacho_caio_v2';const s=JSON.parse(localStorage.getItem(k));
          s.nuvem={url:n,key:'chave',token:'tok',refresh:'',uid:'u1',email:'t@t.pt',ultima:0,auto:true,fich:false};
          localStorage.setItem(k,JSON.stringify(s))}""", NUVEM)
        # 1) sem rede ao abrir: não sincroniza; alteração fica em fila
        estado['rede'] = False; ctx.set_offline(True)
        pg.reload(); pg.wait_for_timeout(800)
        pg.evaluate("S.obs['2026-12-01']='alteração feita sem rede';save()")
        R['pend_sem_rede'] = pg.evaluate("S.nuvem.pend")
        R['pedidos_sem_rede'] = len(R['pedidos_nuvem'])
        # tentativa manual sem rede → mensagem de fila
        pg.evaluate("nvSincroniza()"); pg.wait_for_timeout(500)
        R['mensagem_sem_rede'] = pg.evaluate("NV.estado")
        R['pend_depois_tentativa'] = pg.evaluate("S.nuvem.pend")
        # 2) a rede volta → a fila corre sozinha
        estado['rede'] = True; ctx.set_offline(False)
        pg.wait_for_timeout(3500)
        R['pend_com_rede'] = pg.evaluate("S.nuvem.pend")
        R['mensagem_com_rede'] = pg.evaluate("NV.estado")
        R['obs_enviada'] = ((R.get('enviado') or {}).get('estado') or {}).get('obs', {}).get('2026-12-01')
        R['pend_guardado'] = pg.evaluate("JSON.parse(localStorage.getItem('tacho_caio_v2')).nuvem.pend")
        br.close()
finally:
    srv.terminate()
if not R['pend_sem_rede']: R['falhas'].append('alteração sem rede não ficou em fila')
if R['pedidos_sem_rede']: R['falhas'].append('houve pedidos à nuvem sem rede')
if R['obs_enviada'] != 'alteração feita sem rede': R['falhas'].append('a alteração não foi enviada quando a rede voltou')
if R['pend_com_rede'] or R['pend_guardado']: R['falhas'].append('a fila não ficou vazia depois de sincronizar')
print(json.dumps(R, ensure_ascii=False, indent=1))
print('RESULTADO:', 'OK' if not R['falhas'] else f"{len(R['falhas'])} FALHA(S)")
sys.exit(1 if R['falhas'] else 0)
