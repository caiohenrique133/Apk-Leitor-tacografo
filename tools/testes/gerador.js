/* Gerador de ficheiros .ddd sintéticos para testes (formato do Anexo IC, Apêndice 7: FID(2) apêndice(1) tamanho(2) dados).
   Uso no browser: const buf=mkDDD({dias:[...], locais:[...], cond:[...], g2:{...}}); RAW=[parseDDD(buf)]; rebuild();
   dias: [{d:'2026-11-02', km:300, m:[[minuto,atividade,{ins,crew,slot}],...]}]  atividade: 0 descanso 1 disp 2 trabalho 3 condução
   Um dia sem mudança às 00:00 herda a atividade do dia anterior (como no cartão). */
(function(g){
  const enc=s=>new TextEncoder().encode(s);
  function blk(fid,app,dados){const b=new Uint8Array(5+dados.length);b[0]=fid>>8;b[1]=fid&255;b[2]=app;b[3]=dados.length>>8;b[4]=dados.length&255;b.set(dados,5);return b}
  function cat(list){const n=list.reduce((s,x)=>s+x.length,0),o=new Uint8Array(n);let p=0;for(const x of list){o.set(x,p);p+=x.length}return o}
  const u16=v=>[(v>>8)&255,v&255], u32=v=>[(v>>>24)&255,(v>>16)&255,(v>>8)&255,v&255], u24=v=>[(v>>16)&255,(v>>8)&255,v&255];
  const ts=iso=>Math.floor(Date.parse(iso+'T00:00:00Z')/1000);
  const pm=s=>{const [h,m]=String(s).split(':').map(Number);return h*60+(m||0)};
  // atividades: aceita [[ 'hh:mm', act ], ...]
  function regDia(dia,prev){
    const ch=[];
    for(const x of dia.m){const t=typeof x[0]==='string'?pm(x[0]):x[0],o=x[2]||{};
      const ins=o.ins!==false,crew=!!o.crew,known=o.known!==false;
      let v=(o.slot?1:0)<<15;
      if(ins)v|=(crew?1:0)<<14;else v|=(1<<13)|((known?1:0)<<14);
      v|=(x[1]&3)<<11;v|=t&0x7FF;ch.push(...u16(v))}
    const len=12+ch.length;
    return new Uint8Array([...u16(prev),...u16(len),...u32(ts(dia.d)),0,1,...u16(dia.km||0),...ch]);
  }
  function ef0504(dias){
    const recs=[];let prev=0;
    for(const d of dias){const r=regDia(d,prev);recs.push(r);prev=r.length}
    const data=cat(recs),pOld=0,pNew=data.length-recs[recs.length-1].length;
    return new Uint8Array([...u16(pOld),...u16(pNew),...data]);
  }
  function ef0520(){ // identificação: 65 bytes do cartão + titular
    const b=new Uint8Array(143);b[0]=0x27;b.set(enc('P00000012345670 '),1);
    b[65]=1;b.set(enc('TESTE'),66);b[101]=1;b.set(enc('CONDUTOR'),102);return b}
  // locais G1: ponteiro(1) + registos de 10 bytes: hora(4) tipo(1) país(1) região(1) odómetro(3)
  function ef0506g1(locais){const n=Math.max(locais.length,1);const b=[locais.length-1&255];
    for(const p of locais)b.push(...u32(Math.floor(Date.parse(p.t)/1000)),p.tipo,p.pais,0,...u24(p.odo||0));
    return new Uint8Array(b)}
  // condições específicas G1: 56 registos de 5 bytes, sem ponteiro: hora(4) tipo(1)  1 OUT início, 2 OUT fim, 3 ferry/comboio
  function ef0522g1(cs){const b=new Uint8Array(56*5);cs.forEach((c,i)=>{b.set([...u32(Math.floor(Date.parse(c.t)/1000)),c.tipo],i*5)});return b}
  // G2: ponteiro(2) + registos
  function ef0522g2(cs){const b=[...u16(Math.max(cs.length-1,0))];for(const c of cs)b.push(...u32(Math.floor(Date.parse(c.t)/1000)),c.tipo);return new Uint8Array(b)}
  const geo=v=>{v=Math.round(v*10);if(v<0)v+=0x1000000;return u24(v)};
  const gnss=(t,lat,lon,acc)=>[...u32(Math.floor(Date.parse(t)/1000)),acc||10,...geo(lat),...geo(lon)];
  function ef0506g2(locais){const b=[...u16(Math.max(locais.length-1,0))];
    for(const p of locais)b.push(...u32(Math.floor(Date.parse(p.t)/1000)),p.tipo,p.pais,0,...u24(p.odo||0),...gnss(p.t,p.lat||0,p.lon||0));
    return new Uint8Array(b)}
  function ef0528(fr){const b=[...u16(Math.max(fr.length-1,0))];
    for(const f of fr)b.push(f.de,f.para,...gnss(f.t,f.lat||0,f.lon||0),0,...u24(f.odo||0));return new Uint8Array(b)}
  function ef0529(op){const b=[...u16(Math.max(op.length-1,0))];
    for(const o of op)b.push(...u32(Math.floor(Date.parse(o.t)/1000)),o.tipo,...gnss(o.t,o.lat||0,o.lon||0),0,...u24(o.odo||0));return new Uint8Array(b)}
  function ef0524(gp){const b=[...u16(Math.max(gp.length-1,0))];
    for(const x of gp)b.push(...u32(Math.floor(Date.parse(x.t)/1000)),...gnss(x.t,x.lat||0,x.lon||0),...u24(x.odo||0));return new Uint8Array(b)}
  g.mkDDD=function(o){
    const parts=[];
    const app1=new Uint8Array([1,0,0,12,6,...u16(13776),...u16(84),112]);
    parts.push(blk(0x0501,0,app1),blk(0x0520,0,ef0520()));
    if(o.descarga)parts.push(blk(0x050E,0,new Uint8Array(u32(Math.floor(Date.parse(o.descarga)/1000)))));
    if(!o.soG2&&o.dias&&o.dias.length)parts.push(blk(0x0504,0,ef0504(o.dias)));
    if(o.locais)parts.push(blk(0x0506,0,ef0506g1(o.locais)));
    if(o.cond)parts.push(blk(0x0522,0,ef0522g1(o.cond)));
    if(o.g2){
      const app2=new Uint8Array([1,1,0,12,6,...u16(13776),...u16(200),...u16(112),...u16(336),...u16(112),...u16(200)]);
      parts.push(blk(0x0501,2,app2),blk(0x0520,2,ef0520()));
      if(o.dias&&o.dias.length)parts.push(blk(0x0504,2,ef0504(o.dias)));
      if(o.g2.locais)parts.push(blk(0x0506,2,ef0506g2(o.g2.locais)));
      if(o.g2.cond)parts.push(blk(0x0522,2,ef0522g2(o.g2.cond)));
      if(o.g2.gnss)parts.push(blk(0x0524,2,ef0524(o.g2.gnss)));
      if(o.g2.fronteiras)parts.push(blk(0x0528,2,ef0528(o.g2.fronteiras)));
      if(o.g2.cargas)parts.push(blk(0x0529,2,ef0529(o.g2.cargas)));
    }
    const all=cat(parts);return all.buffer.slice(all.byteOffset,all.byteOffset+all.byteLength);
  };
  // dias seguidos a partir de uma data (iso), com o mesmo padrão; padrao(i,iso) devolve {m,km} ou null (dia de descanso: 00:00 descanso)
  g.mkDias=function(ini,n,padrao){const out=[];const t0=Date.parse(ini+'T00:00:00Z');
    for(let i=0;i<n;i++){const iso=new Date(t0+i*86400000).toISOString().slice(0,10);const p=padrao(i,iso)||{m:[['00:00',0]]};out.push({d:iso,km:p.km||0,m:p.m})}
    return out};
  // resumo do estado da app depois de rebuild()
  g.resumo=function(){
    const inf=infracoes().map(x=>({k:x.k,g:x.g,tit:x.tit,det:x.det,ini:new Date(x.ini*60000).toISOString().slice(0,16)}));
    return {rows:ROWS.map(r=>({iso:r.iso,st:clk(r.stl),en:clk(r.enl),cond:hm(r.cond),ot:hm(r.ot),jorn:hm(r.jornada),km:r.km,crew:!!r.crew})),
      rests:RESTS.map(r=>({iso:r.iso,dur:hm(r.dur),dentro:hm(r.dentro),status:r.status,red:r.red,comp:r.comp||''})),
      weeks:WEEKS.map(w=>({k:w.k,cond:hm(w.cond),trab:hm(w.trab),cond2:hm(w.cond2),ext10:w.ext10})),inf};
  };
})(window);
