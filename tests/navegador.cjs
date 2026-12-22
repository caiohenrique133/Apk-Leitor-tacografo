// Teste de fumo no Chromium (Playwright). Uso: python3 -m http.server 8123 & NODE_PATH=$(npm root -g) node tests/navegador.cjs ; depois parar o servidor.
// Outra porta: PORT=8200 node tests/navegador.cjs (com o servidor nessa porta). Padrão: 8123.
const {chromium}=require('playwright');
const PORT=process.env.PORT||8123;
(async()=>{
  const b=await chromium.launch();const pg=await b.newPage();const erros=[];
  pg.on('console',m=>{if(m.type()==='error')erros.push('console: '+m.text())});
  pg.on('requestfailed',q=>console.log('pedido falhado (rede do ambiente):',q.url().slice(0,60)));pg.on('pageerror',e=>erros.push('pageerror: '+e.message));
  // recursos externos (Google Fonts, CDN) não estão acessíveis neste ambiente: responde vazio para não sujar a consola
  await pg.route(u=>!/^http:\/\/localhost/.test(u.href),r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await pg.addInitScript(()=>localStorage.setItem('tacho_perfis',JSON.stringify({lista:[{id:'p0',nome:'T'}],ativo:'p0'})));
  await pg.goto('http://localhost:'+PORT+'/index.html',{waitUntil:'load'});
  await pg.reload({waitUntil:'load'});await pg.waitForTimeout(1500);
  const n=await pg.evaluate(()=>{TABS.forEach(t=>{TAB=t[0];nav();render()});return TABS.length});
  // parseDDD no navegador com um bloco G2 sintético mínimo (só appendix 02/03 desconhecidos)
  const r=await pg.evaluate(()=>{const u=new Uint8Array([0x05,0x23,0x02,0x00,0x02,0xFF,0xFF,0x05,0x23,0x03,0x00,0x00]);const p=parseDDD(u.buffer);return {gen:p.gen,ign:p.g2.ignorados,AID_G2:AID_G2.map(x=>x.toString(16)).join(' ')}});
  // com dados SINTÉTICOS (3 semanas a acabar hoje, com infrações): percorre outra vez todos os separadores
  const d=await pg.evaluate(()=>{
    const t0=(Math.floor(Date.now()/86400000)-20)*1440+360,ch=[];let t=t0;
    const passo=(m,a)=>{ch.push({t,a,ins:true,kn:true});t+=m};
    for(let i=0;i<20;i++){passo(300,3);passo(45,0);passo(330,3);passo(105,2);passo(i%7===5?1800:(i%3?600:480),0)}
    ch.push({t,a:0,ins:true,kn:true});
    RAW=[{days:[{ts:t0*60,dist:0,ch}],vehicles:[],controls:[],events:[],faults:[],places:[]}];rebuild();
    TABS.forEach(x=>{TAB=x[0];nav();render()});
    const inf=infracoes(),al=buildAlerts().length,tipos=[...new Set(inf.map(x=>x.k))].sort().join(',');
    // disco escrito à mão por cima do 1.º turno do cartão (06:00–11:00 condução): o cartão prevalece e há aviso
    const dia=dISO(new Date(t0*60000));
    S.man[dia]={src:'Disco',ini:'07:00',fim:'09:00',modo:'tot',cond:'1:00',ot:'1:00',disp:'0:00'};rebuild();
    const r1=ROWS.find(r=>r.iso===dia),txt=manSobTexto(dia);
    MDRAFT.d=dia;TAB='manual';nav();render();const naAba=document.body.innerHTML.includes(txt);
    TAB='alertas';nav();render();const nosAlertas=document.body.innerHTML.includes('sobreposto ao cartão');
    delete S.man[dia];MDRAFT=novoDraft();
    RAW=[];rebuild();
    return {turnos:20,infracoes:inf.length,tipos,alertas:al,disco:{cond:hm(r1.cond),aviso:txt,naAba,nosAlertas}};
  });
  await pg.waitForTimeout(500);
  console.log('separadores percorridos:',n,'| parseDDD G2 no navegador:',JSON.stringify(r));
  console.log('com dados sintéticos:',JSON.stringify(d));
  console.log('erros:',erros.length?erros.join('\n'):'nenhum');
  await b.close();process.exit(erros.length?1:0);
})();
