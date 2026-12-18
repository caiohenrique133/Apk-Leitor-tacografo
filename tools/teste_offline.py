#!/usr/bin/env python3
"""Teste offline do Controle de Tacógrafo (Playwright + Chromium).

Uso: python3 tools/teste_offline.py <pasta a servir> [porta] [--atualizacao <pasta v2>] [--simular-cdn]
     python3 tools/teste_offline.py --apk android/app/src/main/assets/www
       (imita a app Android: SEM REDE desde o primeiro arranque; os pedidos a https://apk-leitor-tacografo.vercel.app/
        são respondidos com os ficheiros de assets/www, como faz o SiteLocal.java)

1. serve a pasta com http.server, abre a app com rede, cria um condutor e mete 20 dias de discos à mão;
2. espera que o service worker instale e controle a página;
3. corta a rede (context.set_offline(True)) e recarrega;
4. confirma: página abre, fontes locais carregadas, todas as abas sem erros, Excel (3 botões) gera .xlsx válidos;
5. (opcional) --atualizacao: troca os ficheiros servidos por outra versão, volta a ligar a rede e confirma
   que aparece o aviso «Nova versão» e que Atualizar carrega a versão nova.
Imprime um relatório em JSON e termina com código 1 se algo falhar.
"""
import json, os, shutil, subprocess, sys, tempfile, time, zipfile, io
from playwright.sync_api import sync_playwright

args = sys.argv[1:]
upd = None
# --simular-cdn: responde localmente aos pedidos ao jsDelivr e ao Google Fonts (para medir a versão antiga
# como se a internet desses servidores funcionasse; neste ambiente estão bloqueados)
SIMULA = '--simular-cdn' in args
if SIMULA: args.remove('--simular-cdn')
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ_REPO = os.path.dirname(AQUI)
if '--atualizacao' in args:
    i = args.index('--atualizacao'); upd = args[i + 1]; del args[i:i + 2]
APK = '--apk' in args
if APK: args.remove('--apk')
PASTA = os.path.abspath(args[0]); PORTA = int(args[1]) if len(args) > 1 else 8765
URL = 'https://apk-leitor-tacografo.vercel.app/' if APK else f'http://127.0.0.1:{PORTA}/'

# serve uma cópia (para o teste de atualização poder trocar os ficheiros)
SERV = tempfile.mkdtemp(prefix='tacografo-serv-')
shutil.copytree(PASTA, SERV, dirs_exist_ok=True)
class SemServidor:
    def terminate(self): pass
    def wait(self): pass
def servidor():
    if APK: return SemServidor()
    s = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORTA), '--bind', '127.0.0.1', '-d', SERV],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8); return s
srv = servidor()

R = {'pasta': PASTA, 'falhas': []}
def falha(m): R['falhas'].append(m); print('FALHA:', m, flush=True)

TABS = ['painel', 'registos', 'leitor', 'manual', 'jornada', 'lei84', 'descansos', 'destinos', 'extras', 'ferias',
        'alertas', 'fisc', 'exportar', 'conta']
FONTES = ['500 16px "Barlow Condensed"', '600 16px "Barlow Condensed"', '700 16px "Barlow Condensed"',
          '400 16px "IBM Plex Sans"', '500 16px "IBM Plex Sans"', '600 16px "IBM Plex Sans"', '700 16px "IBM Plex Sans"',
          '400 16px "IBM Plex Mono"', '500 16px "IBM Plex Mono"', '600 16px "IBM Plex Mono"']

def dias_teste():
    man = {}
    import datetime
    d0 = datetime.date(2026, 11, 2)
    for k in range(28):
        d = d0 + datetime.timedelta(days=k)
        if d.weekday() == 6: continue  # sábados ficam como dias extra
        man[d.isoformat()] = {'src': 'Disco', 'ini': '06:00', 'fim': '17:30', 'modo': 'tot', 'cond': '07:30', 'ot': '01:30', 'disp': '00:30', 'blocos': []}
    return man

try:
    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-proxy-server'])
        ctx = br.new_context(accept_downloads=True, locale='pt-PT', timezone_id='Europe/Lisbon')
        if SIMULA:
            cors = {'Access-Control-Allow-Origin': '*'}
            def cdn(route):
                route.fulfill(status=200, headers=cors, content_type='application/javascript',
                              body=open(os.path.join(RAIZ_REPO, 'vendor/xlsx.bundle.js'), 'rb').read())
            def gcss(route):
                css = open(os.path.join(RAIZ_REPO, 'fonts/fonts.css')).read()
                import re
                css = re.sub(r'url\(([^)]+)\)', r'url(https://fonts.gstatic.com/s/local/\1)', css)
                route.fulfill(status=200, headers=cors, content_type='text/css', body=css)
            def gfont(route):
                fn = route.request.url.rsplit('/', 1)[1]
                route.fulfill(status=200, headers=cors, content_type='font/woff2', body=open(os.path.join(RAIZ_REPO, 'fonts', fn), 'rb').read())
            ctx.route('https://cdn.jsdelivr.net/**', cdn)
            ctx.route('https://fonts.googleapis.com/**', gcss)
            ctx.route('https://fonts.gstatic.com/**', gfont)
        if APK:
            # como o SiteLocal.servir(): só GET, só https://apk-leitor-tacografo.vercel.app, .apk e desconhecidos → rede (aqui: falha)
            import mimetypes
            MIME = {'.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json',
                    '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain'}
            R['apk_servidos'] = []
            def local(route):
                rq = route.request
                from urllib.parse import urlparse
                pth = urlparse(rq.url).path.lstrip('/') or 'index.html'
                if pth.endswith('/'): pth += 'index.html'
                f = os.path.join(PASTA, pth)
                if rq.method != 'GET' or '..' in pth or pth.endswith('.apk') or not os.path.isfile(f):
                    return route.abort('internetdisconnected')
                R['apk_servidos'].append(pth)
                ext = os.path.splitext(f)[1]
                h = {'Cache-Control': 'no-cache'}
                if pth == 'sw.js': h['Service-Worker-Allowed'] = '/'
                route.fulfill(status=200, headers=h, content_type=MIME.get(ext, 'application/octet-stream'), body=open(f, 'rb').read())
            ctx.route('https://apk-leitor-tacografo.vercel.app/**', local)
            ctx.set_offline(True)   # o telemóvel nunca teve rede
        pg = ctx.new_page()
        erros, rede_falhada = [], []
        pg.on('console', lambda m: erros.append('console.' + m.type + ': ' + m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: erros.append('pageerror: ' + str(e)))
        pg.on('requestfailed', lambda r: rede_falhada.append(r.url + ' · ' + (r.failure or '')))
        dialogos = []
        def dlg(d):
            dialogos.append(d.message); d.accept()
        pg.on('dialog', dlg)

        # ---------- 1) com rede ----------
        pg.goto(URL, wait_until='load', timeout=45000)
        pg.wait_for_selector('#boasNome', timeout=15000)
        pg.fill('#boasNome', 'Teste Offline')
        with pg.expect_navigation():
            pg.click('#boasF button[type=submit]')
        pg.wait_for_load_state('load')
        pg.evaluate("""m=>{const k='tacho_caio_v2';const s=JSON.parse(localStorage.getItem(k)||'{}');s.man=m;localStorage.setItem(k,JSON.stringify(s))}""", dias_teste())
        pg.reload(wait_until='load')
        # service worker instalado e a controlar a página
        PRONTO = "Promise.race([navigator.serviceWorker.ready.then(()=>true),new Promise(r=>setTimeout(()=>r(false),15000))])"
        R['sw_pronto'] = pg.evaluate(PRONTO)
        if not pg.evaluate("!!navigator.serviceWorker.controller"):
            pg.reload(wait_until='load'); R['sw_pronto'] = pg.evaluate(PRONTO)
        R['sw_registos'] = pg.evaluate("navigator.serviceWorker.getRegistrations().then(rs=>rs.map(r=>({ativo:!!r.active,aEspera:!!r.waiting,aInstalar:!!r.installing})))")
        if not R['sw_pronto']: falha('o service worker não ficou instalado (com rede)')
        R['sw_controla_online'] = pg.evaluate("!!navigator.serviceWorker.controller")
        pg.wait_for_timeout(1500)
        R['caches'] = pg.evaluate("""async()=>{const o={};for(const k of await caches.keys()){const c=await caches.open(k);o[k]=(await c.keys()).map(r=>r.url.replace(location.origin,''))}return o}""")
        R['erros_online'] = list(erros); R['rede_falhada_online'] = list(rede_falhada)
        erros.clear(); rede_falhada.clear(); dialogos.clear()

        # ---------- 2) sem rede ----------
        if SIMULA: ctx.unroute_all(behavior='ignoreErrors')   # sem rede, o «CDN simulado» também desaparece
        ctx.set_offline(True)
        srv.terminate(); srv.wait()   # e o servidor desligado: nada pode vir da rede
        pedidos_fora = []
        pg.on('request', lambda r: pedidos_fora.append(r.url) if not r.url.startswith(URL) and not r.url.startswith(('data:', 'blob:')) else None)
        try:
            pg.reload(wait_until='load', timeout=20000)
            R['abre_offline'] = True
        except Exception as e:
            R['abre_offline'] = False; falha('a página não abriu sem rede: ' + str(e)[:200])
        try:
            R['titulo_offline'] = pg.title()
            R['estado'] = pg.evaluate("(document.getElementById('estado')||{}).textContent")
            R['aviso_sem_rede_visivel'] = pg.evaluate("(()=>{const e=document.getElementById('redeEstado');return !!e&&!e.hidden})()")
            pg.evaluate("Promise.race([document.fonts.ready.then(()=>true),new Promise(r=>setTimeout(()=>r(false),8000))])")
            # força o uso de todos os pesos e espera que carreguem
            R['fontes'] = pg.evaluate("""async F=>{const o={};for(const f of F){try{await document.fonts.load(f,'Tacógrafo ÇÃÕ 0123')}catch(e){}o[f]=document.fonts.check(f,'Tacógrafo ÇÃÕ 0123')}return o}""", FONTES)
            R['fontes_carregadas'] = pg.evaluate("[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family+' '+f.weight).filter((v,i,a)=>a.indexOf(v)===i)")
            R['fonte_h1'] = pg.evaluate("getComputedStyle(document.querySelector('h1')).fontFamily")
            for f in FONTES:
                w, _, fam = f.split(' ', 2)
                if fam.strip('"') + ' ' + w not in R['fontes_carregadas']: falha('fonte não carregada offline: ' + f)

            # abas
            R['abas'] = {}
            for t in TABS:
                n0 = len(erros)
                pg.evaluate("t=>{const b=document.querySelector('#tabs button[data-t=\"'+t+'\"]');if(!b)throw new Error('sem aba '+t);b.click()}", t)
                pg.wait_for_timeout(250)
                txt = pg.evaluate("document.getElementById('main').innerText.length")
                novos = erros[n0:]
                R['abas'][t] = {'carateres': txt, 'erros': novos}
                if novos: falha(f'aba {t}: ' + ' | '.join(novos)[:300])
                if txt < 20: falha(f'aba {t} vazia')
            pg.screenshot(path='/tmp/teste_offline_conta.png', full_page=False)

            # Excel
            def excel(nome, prepara, botao):
                dialogos.clear()
                pg.evaluate(prepara)
                pg.wait_for_timeout(300)
                try:
                    with pg.expect_download(timeout=20000) as dl:
                        pg.click(botao)
                    d = dl.value
                    caminho = os.path.join(tempfile.gettempdir(), 'offline_' + d.suggested_filename)
                    d.save_as(caminho)
                    b = open(caminho, 'rb').read()
                    import openpyxl
                    wb = openpyxl.load_workbook(io.BytesIO(b))
                    R['excel'][nome] = {'ficheiro': d.suggested_filename, 'bytes': len(b), 'folhas': wb.sheetnames,
                                        'linhas_1a_folha': wb[wb.sheetnames[0]].max_row}
                except Exception as e:
                    R['excel'][nome] = {'erro': str(e)[:200], 'alertas': list(dialogos)}
                    falha(f'Excel {nome} falhou offline: ' + str(e)[:150] + ' ' + ' | '.join(dialogos))
            R['excel'] = {}
            excel('exportar_xlsx', "document.querySelector('#tabs button[data-t=\"exportar\"]').click()", '#exXlsx')
            excel('relatorio_jornada', "document.querySelector('#tabs button[data-t=\"exportar\"]').click();setTimeout(()=>document.getElementById('exRelJ').click(),50)", '#rjXlsx')
            excel('extras', "document.querySelector('#tabs button[data-t=\"extras\"]').click()", '#xXlsx')
        except Exception as e:
            falha('fase offline interrompida: ' + str(e)[:300])
        R['erros_offline'] = list(erros); R['rede_falhada_offline'] = rede_falhada
        R['pedidos_externos_offline'] = pedidos_fora
        R['alertas_offline'] = dialogos

        # ---------- 3) atualização (opcional) ----------
        if upd:
            # copy (não copy2): data de modificação nova, senão o http.server responde 304 a um sw.js mais antigo
            shutil.copytree(os.path.abspath(upd), SERV, dirs_exist_ok=True, copy_function=shutil.copy)
            cache_antes = pg.evaluate("caches.keys()")
            srv = servidor()
            ctx.set_offline(False)
            pg.evaluate("window.dispatchEvent(new Event('online'))")
            try:
                try:
                    pg.wait_for_selector('#novaVersao', timeout=10000); R['atualizacao_aviso_sem_recarregar'] = True
                except Exception:
                    # versão antiga sem código de aviso: o aviso aparece quando a app volta a abrir
                    R['atualizacao_aviso_sem_recarregar'] = False
                    pg.reload(wait_until='load'); pg.wait_for_selector('#novaVersao', timeout=20000)
                R['atualizacao_estado_antes'] = pg.evaluate("document.getElementById('estado').textContent")
                R['atualizacao_aviso'] = pg.evaluate("document.getElementById('novaVersao').innerText")
                with pg.expect_navigation(timeout=20000):
                    pg.click('#nvAtualizar')
                pg.wait_for_load_state('load')
                R['atualizacao_estado_depois'] = pg.evaluate("document.getElementById('estado').textContent")
                R['atualizacao_caches'] = {'antes': cache_antes, 'depois': pg.evaluate("caches.keys()")}
                R['atualizacao_dados_mantidos'] = pg.evaluate("Object.keys((JSON.parse(localStorage.getItem('tacho_caio_v2')||'{}').man)||{}).length")
            except Exception as e:
                try:
                    R['atualizacao_diag'] = pg.evaluate("""async()=>{const r=await navigator.serviceWorker.getRegistration();let u='';
                      try{await r.update();u='ok'}catch(e){u=String(e)}
                      return {estado:document.getElementById('estado').textContent,caches:await caches.keys(),onLine:navigator.onLine,update:u,ativo:r.active&&r.active.scriptURL,espera:!!r.waiting,instalando:!!r.installing,
                        sw:await fetch('sw.js',{cache:'no-store'}).then(x=>x.status+' '+x.headers.get('content-type')).catch(e=>String(e))}}""")
                except Exception as x:
                    R['atualizacao_diag'] = str(x)[:200]
                falha('atualização: ' + str(e)[:200])
        br.close()
finally:
    srv.terminate(); shutil.rmtree(SERV, ignore_errors=True)

print(json.dumps(R, ensure_ascii=False, indent=1))
print('RESULTADO:', 'OK' if not R['falhas'] else f"{len(R['falhas'])} FALHA(S)")
sys.exit(1 if R['falhas'] else 0)
