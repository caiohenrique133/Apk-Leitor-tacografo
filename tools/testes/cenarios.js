/* Cenários de teste do motor de cálculo. Cada cenário gera um .ddd sintético, corre parseDDD → rebuild e verifica
   o resultado esperado SEGUNDO A LEI (não segundo a implementação). */
(function(g){
  const DIA=[['00:00',0],['07:00',2],['07:15',3],['11:45',0],['12:30',3],['16:30',2],['17:00',0]]; // 8h30 condução, 14h descanso
  const PT=0x27,ES=0x0F,FR=0x11;
  // locais (símbolo do país) no início e no fim de cada dia de trabalho
  const locaisDe=(dias,paisDe)=>{const L=[];for(const d of dias){const ms=d.m.filter(x=>x[1]!==0);if(!ms.length)continue;
    const ini=d.m.find(x=>x[1]!==0)[0],fim=[...d.m].reverse().find(x=>x[1]===0&&x[0]>ini)?.[0]||'23:59';
    L.push({t:d.d+'T'+ini+':00Z',tipo:0,pais:paisDe(d.d,'ini')},{t:d.d+'T'+fim+':00Z',tipo:1,pais:paisDe(d.d,'fim')})}return L};
  const carrega=o=>{S.man={};S.aus=[];S.trip={};RAW=[parseDDD(mkDDD(o))];rebuild();return resumo()};
  const tem=(R,k)=>R.inf.filter(x=>x.k===k);
  const C=[];
  const caso=(nome,fn)=>C.push({nome,fn});

  caso('semana normal sem infrações',()=>{
    const dias=mkDias('2026-11-02',7,(i)=>i<5?{m:DIA,km:600}:null);
    const R=carrega({dias,locais:locaisDe(dias,()=>PT)});
    return [[R.rows.length===5,'5 turnos',R.rows.length],[R.rows[0].cond==='8:30','condução 8:30 por dia',R.rows[0].cond],
      [R.inf.length===0,'nenhuma infração',R.inf]];
  });
  caso('pausa 15+30 (ordem certa) é válida',()=>{
    const m=[['00:00',0],['07:00',3],['11:00',0],['11:15',3],['11:45',0],['12:15',3],['15:00',0]];
    const R=carrega({dias:mkDias('2026-11-02',2,i=>i===0?{m}:null)});
    return [[!tem(R,'cont').length,'sem infração de condução contínua',tem(R,'cont')]];
  });
  caso('pausa 30+15 (ordem errada) não é válida',()=>{
    const m=[['00:00',0],['07:00',3],['09:00',0],['09:30',3],['12:00',0],['12:15',3],['13:15',0]];
    const R=carrega({dias:mkDias('2026-11-02',2,i=>i===0?{m}:null)});
    return [[tem(R,'cont').length===1,'1 infração de condução contínua',tem(R,'cont')]];
  });
  caso('descanso diário de 8h é infração',()=>{
    const dias=mkDias('2026-11-02',3,i=>i===0?{m:[['00:00',0],['07:00',3],['11:00',0],['11:45',3],['15:00',0]]}
      :i===1?{m:[['00:00',0],['01:00',0],['15:00',0]]}:null);
    // turno 1: 07:00–15:00; descanso até 23:00 (8h); turno 2: 23:00–03:00
    dias[0].m.push(['23:00',3]);dias[1].m=[['00:00',3],['03:00',0]];
    const R=carrega({dias});
    return [[R.rests[0]&&R.rests[0].status==='INSUFICIENTE','descanso insuficiente',R.rests[0]],[tem(R,'rep').length===1,'1 infração de repouso',tem(R,'rep')]];
  });
  caso('descanso fracionado 3h+9h conta como regular',()=>{
    const dias=mkDias('2026-11-02',3,i=>i===0?{m:[['00:00',0],['06:00',3],['10:00',0],['13:00',3],['17:00',2],['18:00',0]]}
      :i===1?{m:[['00:00',0],['03:00',3],['07:00',0]]}:null);
    const R=carrega({dias});
    return [[R.rests[0].status==='DIÁRIO REGULAR'&&R.rests[0].red===0,'regular fracionado, sem reduzido',R.rests[0]],[!tem(R,'rep').length,'sem infração de repouso',tem(R,'rep')]];
  });
  caso('3 extensões a 10h na mesma semana',()=>{
    const X=[['00:00',0],['06:00',3],['10:30',0],['11:15',3],['15:45',0],['16:30',3],['17:00',0]]; // 9h30
    const dias=mkDias('2026-11-02',7,i=>i<3?{m:X}:i<5?{m:DIA}:null);
    const R=carrega({dias});
    return [[tem(R,'ext').length===1,'1 infração de extensões',tem(R,'ext')],[R.weeks.find(w=>w.k==='2026-11-02').ext10===3,'3 extensões contadas',R.weeks]];
  });
  caso('turno de domingo para segunda repartido pelas semanas',()=>{
    const dias=mkDias('2026-11-01',2,i=>i===0?{m:[['00:00',0],['20:00',3],['23:00',0],['23:45',3]]}:{m:[['00:00',3],['02:00',0]]});
    const R=carrega({dias});
    const a=R.weeks.find(w=>w.k==='2026-10-26'),b=R.weeks.find(w=>w.k==='2026-11-02');
    return [[a&&a.cond==='3:15','semana 26/10: 3:15',a],[b&&b.cond==='2:00','semana 02/11: 2:00',b]];
  });
  caso('7 dias seguidos: semanal iniciado depois de 144h',()=>{
    const dias=mkDias('2026-10-26',21,(i,iso)=>(i>=5&&i<7)?null:(i>=14&&i<=20)?null:{m:DIA});
    const R=carrega({dias});
    return [[tem(R,'144').length===1,'1 infração das 144h',tem(R,'144')]];
  });
  caso('trabalho noturno > 10h: referência legal em vigor',()=>{
    const m=[['00:00',0],['02:00',2],['02:30',3],['07:00',0],['07:45',3],['12:15',0],['13:00',3],['14:00',0]]; // 10h30 de trabalho com condução às 02:30
    const R=carrega({dias:mkDias('2026-11-03',2,i=>i===0?{m}:null)});
    const n=infracoes().filter(x=>x.k==='noite');
    return [[n.length===1,'1 infração de trabalho noturno',n.map(x=>x.det)],[n.length&&!/237\/2007/.test(n[0].lb)&&/84\/2026/.test(n[0].lb),'cita o DL 84/2026 (o DL 237/2007 foi revogado)',n.map(x=>x.lb)]];
  });
  caso('tripulação múltipla: 9h de descanso dentro de 30h é legal',()=>{
    const cw={crew:true},co={crew:true,slot:1};
    const d0=[['00:00',0],['04:00',3,cw],['08:30',1,co],['13:00',3,cw],['17:30',1,co]];
    const d1=[['00:00',0],['09:00',2],['09:30',3],['12:00',0]];
    const dias=mkDias('2026-11-02',4,i=>i===1?{m:d0}:i===2?{m:d1}:null);
    const R=carrega({dias});
    return [[R.rows[0]&&R.rows[0].crew,'turno marcado como tripulação',R.rows[0]],
      [!tem(R,'rep').length,'sem infração de repouso (art. 8.º/5: 9h em 30h)',tem(R,'rep')],
      [!tem(R,'cont').length,'sem infração de condução contínua (pausa no veículo em movimento, art. 7.º)',tem(R,'cont')],
      [R.rests[0].red===0,'o descanso de 9h em tripulação não conta como reduzido',R.rests[0]]];
  });
  caso('condução fora de âmbito (OUT) não conta como condução',()=>{
    const m=[['00:00',0],['06:00',3],['11:00',0],['11:30',3],['18:30',0]];
    const R=carrega({dias:mkDias('2026-11-03',2,i=>i===0?{m}:null),cond:[{t:'2026-11-03T06:00:00Z',tipo:1},{t:'2026-11-03T18:30:00Z',tipo:2}]});
    return [[!tem(R,'cond').length,'sem infração de condução diária',tem(R,'cond')],[!tem(R,'cont').length,'sem infração de condução contínua',tem(R,'cont')],
      [R.rows[0].cond==='0:00'&&R.rows[0].ot==='12:00','12h passam a outros trabalhos',R.rows[0]]];
  });
  const quatroSemanas=(paisSab)=>{
    // S1 seg–sex (semanal regular), S2 e S3 seg–sáb (semanais reduzidos de 38h), S4–S6 seg–sex (regulares de 62h)
    const dias=mkDias('2026-10-05',40,(i)=>{const w=Math.floor(i/7),dw=i%7;
      if(dw<5)return {m:DIA};if(dw===5&&(w===1||w===2))return {m:DIA};return null});
    const loc=locaisDe(dias,(iso,q)=>q==='fim'&&(iso==='2026-10-17'||iso==='2026-10-24')?paisSab:PT);
    return carrega({dias,locais:loc});
  };
  caso('2 semanais reduzidos seguidos fora do país (transporte internacional) — art. 8.º/6',()=>{
    const R=quatroSemanas(ES);
    return [[!tem(R,'2sem').length&&!tem(R,'2red').length,'sem infração de repousos semanais',R.inf],[!tem(R,'comp').length,'compensações feitas',tem(R,'comp')]];
  });
  caso('2 semanais reduzidos seguidos em Portugal continuam a ser infração',()=>{
    const R=quatroSemanas(PT);
    return [[tem(R,'2red').length===1,'infração: 2 reduzidos seguidos',tem(R,'2red')]];
  });
  caso('mais de 6h de trabalho sem intervalo (DL 84/2026 / Diretiva 2002/15/CE art. 5.º)',()=>{
    const m=[['00:00',0],['06:00',2],['13:00',0],['13:30',2],['15:00',0]];
    const R=carrega({dias:mkDias('2026-11-03',2,i=>i===0?{m}:null)});
    return [[tem(R,'interv').length===1,'1 infração de intervalo',tem(R,'interv')]];
  });
  caso('intervalo de 30 min em 2×15 com 8h de trabalho é válido',()=>{
    const m=[['00:00',0],['06:00',2],['10:00',0],['10:15',3],['12:00',0],['12:15',2],['14:00',0]];
    const R=carrega({dias:mkDias('2026-11-03',2,i=>i===0?{m}:null)});
    return [[!tem(R,'interv').length,'sem infração de intervalo',tem(R,'interv')]];
  });
  caso('travessia de ferry: descanso interrompido 2 vezes (≤ 1h) não parte o descanso — art. 9.º',()=>{
    const d0=[['00:00',0],['06:00',3],['10:30',0],['11:15',3],['15:00',0],['18:00',3],['18:20',0]];
    const d1=[['00:00',0],['04:00',3],['04:20',0],['07:00',3],['10:00',0]];
    const R=carrega({dias:mkDias('2026-11-03',3,i=>i===0?{m:d0}:i===1?{m:d1}:null),cond:[{t:'2026-11-03T18:00:00Z',tipo:3}]});
    return [[R.rows.length===2&&R.rows[0].en==='15:00'&&R.rows[1].st==='07:00','2 turnos: 06:00–15:00 e 07:00–10:00 (embarque/desembarque ficam dentro do descanso)',R.rows],
      [R.rests[0]&&R.rests[0].status==='DIÁRIO REGULAR'&&R.rests[0].red===0,'descanso diário regular (15h20 sem as interrupções)',R.rests[0]],
      [!tem(R,'rep').length,'sem infração de repouso',tem(R,'rep')]];
  });
  caso('cartão G2: locais, fronteiras e cargas lidos do bloco 2.ª geração',()=>{
    const dias=mkDias('2026-11-03',2,i=>i===0?{m:DIA}:null);
    const p=parseDDD(mkDDD({dias,g2:{locais:[{t:'2026-11-03T07:00:00Z',tipo:0,pais:PT,lat:3928.5,lon:-832.1},{t:'2026-11-03T17:00:00Z',tipo:1,pais:ES,lat:4024.0,lon:-341.7}],
      fronteiras:[{t:'2026-11-03T12:00:00Z',de:PT,para:ES,lat:3905.2,lon:-702.3}],cargas:[{t:'2026-11-03T08:00:00Z',tipo:1,lat:3928.5,lon:-832.1}],
      gnss:[{t:'2026-11-03T10:00:00Z',lat:3910.0,lon:-800.0}],cond:[{t:'2026-11-03T06:00:00Z',tipo:1}]}}));
    RAW=[p];rebuild();
    return [[p.gen===2,'geração 2 detetada',p.gen],[p.places.length===2&&p.places[1].pais===ES,'2 locais G2',p.places],
      [p.fronteiras&&p.fronteiras.length===1&&p.fronteiras[0].para===ES&&Math.abs(p.fronteiras[0].lat-39.0867)<0.001,'1 passagem de fronteira com coordenadas',p.fronteiras],
      [p.cargas&&p.cargas.length===1&&p.cargas[0].tipo===1,'1 operação de carga',p.cargas],[p.gnss&&p.gnss.length===1,'1 posição GNSS (3h de condução)',p.gnss],
      [p.days.length===2,'atividades lidas',p.days.length],
      [(()=>{TAB='destinos';render();const h=document.querySelector('#main').innerHTML;return /Passagens de fronteira/.test(h)&&/P → <b>E<\/b>/.test(h)&&/Carga/.test(h)})(),'aba Destinos mostra fronteiras e cargas',null]];
  });
  caso('cartão G1: geração 1 (o 1.º byte de 0x0501 é o tipo de cartão, não a geração)',()=>{
    const p=parseDDD(mkDDD({dias:mkDias('2026-11-03',1,()=>({m:DIA}))}));
    return [[p.gen===1,'geração 1',p.gen]];
  });

  caso('sem tripulação: o mesmo turno de 20h com 9h de descanso é infração',()=>{
    const d0=[['00:00',0],['04:00',3],['08:30',1],['13:00',3],['17:30',1]];
    const d1=[['00:00',0],['09:00',2],['09:30',3],['12:00',0]];
    const R=carrega({dias:mkDias('2026-11-02',4,i=>i===1?{m:d0}:i===2?{m:d1}:null)});
    return [[!R.rows[0].crew,'turno sem tripulação',R.rows[0]],[tem(R,'rep').length===1,'infração de repouso (24h)',tem(R,'rep')],[tem(R,'cont').length===1,'infração de condução contínua (disponibilidade não é pausa)',tem(R,'cont')]];
  });
  caso('semanais alternados reduzido/regular não dão infração',()=>{
    // semanas pares: seg–sáb e reduzido de 38h; ímpares: seg–sex e regular de 62h
    const dias=mkDias('2026-10-05',40,(i)=>{const w=Math.floor(i/7),dw=i%7;if(dw<5)return {m:DIA};if(dw===5&&w%2===1)return {m:DIA};return null});
    const R=carrega({dias,locais:locaisDe(dias,()=>PT)});
    const red=R.rests.filter(r=>r.status==='SEMANAL REDUZIDO').length;
    return [[red>=2,'há semanais reduzidos',red],[!tem(R,'2red').length&&!tem(R,'2sem').length&&!tem(R,'comp').length,'sem infrações de repouso semanal',R.inf]];
  });
  caso('ferry com interrupção de mais de 1h: o descanso não se junta',()=>{
    const d0=[['00:00',0],['06:00',3],['10:30',0],['11:15',3],['15:00',0],['18:00',2],['19:10',0]];
    const d1=[['00:00',0],['04:00',2],['04:30',0],['07:00',3],['10:00',0]];
    const R=carrega({dias:mkDias('2026-11-03',3,i=>i===0?{m:d0}:i===1?{m:d1}:null),cond:[{t:'2026-11-03T18:00:00Z',tipo:3}]});
    return [[R.rows[0].en==='19:10','o turno fecha às 19:10 (70 min de interrupção)',R.rows]];
  });
  caso('ferry com uma interrupção de 50 min: legal (art. 9.º)',()=>{
    const d0=[['00:00',0],['06:00',3],['10:30',0],['11:15',3],['15:00',0],['18:00',2],['18:50',0]];
    const d1=[['00:00',0],['04:00',2],['04:30',0],['07:00',3],['10:00',0]];
    const R=carrega({dias:mkDias('2026-11-03',3,i=>i===0?{m:d0}:i===1?{m:d1}:null),cond:[{t:'2026-11-03T18:00:00Z',tipo:3}]});
    return [[R.rows[0].en==='15:00'&&R.rests[0].dur==='12:10'&&R.rests[0].status==='DIÁRIO REGULAR','turno fecha às 15:00, descanso 12:10 regular',[R.rows,R.rests[0]]]];
  });
  caso('OUT só afeta a condução dentro do período OUT',()=>{
    const m=[['00:00',0],['06:00',3],['10:00',0],['10:45',3],['15:00',0]];
    const R=carrega({dias:mkDias('2026-11-03',2,i=>i===0?{m}:null),cond:[{t:'2026-11-03T06:00:00Z',tipo:1},{t:'2026-11-03T08:00:00Z',tipo:2}]});
    return [[R.rows[0].cond==='6:15'&&R.rows[0].ot==='2:00','2h em OUT passam a outros trabalhos, 6:15 de condução',R.rows[0]]];
  });
  caso('semanal começa a tempo (≤ 144h) com dados a acabar a meio da semana',()=>{
    const dias=mkDias('2026-11-02',4,()=>({m:DIA}));
    const R=carrega({dias:mkDias('2026-10-26',5,()=>({m:DIA})).concat(mkDias('2026-10-31',2,()=>null),dias)});
    return [[!tem(R,'144').length,'sem infração das 144h',tem(R,'144')]];
  });

  caso('média de 4 meses só com as semanas dos últimos 4 meses (17 semanas de calendário)',()=>{
    const L60=[['00:00',0],['05:00',2],['06:00',3],['10:30',0],['11:15',3],['15:45',0],['16:30',2],['18:30',0]]; // 12h de trabalho
    const L40=[['00:00',0],['07:00',2],['07:30',3],['12:00',0],['12:45',3],['16:15',0]];                    // 8h30
    const a=mkDias('2026-03-02',70,(i)=>i%7<5?{m:L60}:null);   // 10 semanas de 60h
    const b=mkDias('2026-09-28',35,(i)=>i%7<5?{m:L40}:null);   // 5 semanas de 40h, 20 semanas depois
    const R=carrega({dias:a.concat(b)});
    const w=WEEKS[WEEKS.length-1];
    const novas=tem(R,'m4').filter(x=>x.ini>='2026-09-28');
    return [[Math.round(w.m4)===42*60+30,'média da última semana = 42:30 (só as 5 semanas recentes)',hm(w.m4)],[!novas.length,'sem infração da média nas semanas recentes',novas.map(x=>x.ini+' '+x.det)]];
  });
  caso('compensação de semanal reduzido tem de ser gozada de uma só vez',()=>{
    // semana 1: seg–sáb, reduzido de 38h (falta 7h); depois só descansos diários de 13–14h e semanais de 45h certos
    const D13=[['00:00',0],['07:00',2],['07:15',3],['11:45',0],['12:30',3],['16:30',2],['18:00',0]]; // 11h de turno → 13h de descanso
    // o reduzido (sáb 10/10 → seg 12/10) conta na semana em que acaba (12/10): prazo até dom 08/11 → os dados vão até 15/11
    const dias=mkDias('2026-10-05',42,(i,iso)=>{const w=Math.floor(i/7),dw=i%7;
      if(w===0)return dw<6?{m:DIA}:null;
      if(dw<5)return {m:D13};return null});
    // fins de semana de 45h exatos: sex 18:00 → dom 15:00 + turno curto ao domingo
    for(const d of dias){const dw=(new Date(d.d).getUTCDay());if(dw===0&&d.d>'2026-10-11')d.m=[['00:00',0],['15:00',2],['16:00',0]]}
    const R=carrega({dias});
    const r=R.rests.find(x=>x.status==='SEMANAL REDUZIDO');
    return [[r&&/COMPENSAR/.test(r.comp),'continua por compensar (2h+2h+… não é «de uma só vez»)',r],[tem(R,'comp').length===1,'1 infração de compensação',tem(R,'comp')]];
  });
  caso('compensação com o prazo ainda a decorrer não é infração',()=>{
    const dias=mkDias('2026-11-02',10,(i)=>i<6?{m:DIA}:i===6?null:{m:DIA});
    const R=carrega({dias});
    const r=R.rests.find(x=>x.status==='SEMANAL REDUZIDO');
    return [[!!r,'há um semanal reduzido',R.rests],[!tem(R,'comp').length,'sem infração (prazo até 29/11)',tem(R,'comp')]];
  });

  // leitura do cartão por APDU com um cartão simulado (G1 + G2): verifica a seleção das duas aplicações e o .ddd montado
  const cartaoSimulado=(buf,comG2)=>{
    const u=new Uint8Array(buf),fs={0:{},2:{}};let i=0;
    while(i+5<=u.length){const fid=u[i]<<8|u[i+1],app=u[i+2],n=u[i+3]<<8|u[i+4];if(app===0||app===2)fs[app][fid]=u.slice(i+5,i+5+n);i+=5+n}
    if(!comG2)fs[2]={};
    const log=[];let app=null,ef=null;
    const r=(d,sw)=>({dados:d||new Uint8Array(0),sw});
    const eq=(a,b)=>a.length===b.length&&a.every((x,k)=>x===b[k]);
    const fake=async c=>{c=[...c];log.push(c.slice(0,4).map(x=>x.toString(16).padStart(2,'0')).join(''));
      if(c[1]===0xA4&&c[2]===0x04){const aid=c.slice(5,11);
        if(eq(aid,[0xFF,0x54,0x41,0x43,0x48,0x4F])){app=0;return r(null,0x9000)}
        if(eq(aid,[0xFF,0x53,0x4D,0x52,0x44,0x54])&&Object.keys(fs[2]).length){app=2;return r(null,0x9000)}
        return r(null,0x6A82)}
      if(c[1]===0xA4&&c[2]===0x02){const fid=c[5]<<8|c[6];if(app!=null&&fs[app][fid]){ef=fs[app][fid];return r(null,0x9000)}ef=null;return r(null,0x6A82)}
      if(c[1]===0xB0){if(!ef)return r(null,0x6986);const off=(c[2]&0x7F)<<8|c[3],le=c[4]||256;
        if(off>=ef.length)return r(null,0x6B00);const d=ef.slice(off,off+le);return r(d,d.length<le?0x6282:0x9000)}
      if(c[0]===0x80&&c[1]===0x2A)return r(null,0x9000);
      if(c[1]===0x2A&&c[2]===0x9E)return r(new Uint8Array(c[4]===0?64:128).fill(7),0x9000);
      return r(null,0x6D00)};
    return {fake,log};
  };
  const tags=ab=>{const u=new Uint8Array(ab),t=[];let i=0;while(i+5<=u.length){t.push((u[i]<<8|u[i+1]).toString(16).padStart(4,'0')+'.'+u[i+2]);i+=5+(u[i+3]<<8|u[i+4])}return t};
  const leCartao=async(buf,comG2)=>{
    const sim=cartaoSimulado(buf,comG2);
    apdu=sim.fake;ccidLigaCartao=async()=>new Uint8Array([0x3B,0x02,0x14,0x50]);ccidParametros=async()=>{};
    RAW=[];RD.log=[];await rdLerCartao();
    return {sim,ddd:RD.ddd,log:RD.log.map(l=>l.t)};
  };
  caso('leitor: cartão G2 simulado — lê a aplicação G1 e a G2 (AID FF 53 4D 52 44 54)',async()=>{
    const dias=mkDias('2026-11-03',2,i=>i===0?{m:DIA}:null);
    const buf=mkDDD({dias,locais:[{t:'2026-11-03T07:00:00Z',tipo:0,pais:PT}],g2:{locais:[{t:'2026-11-03T07:00:00Z',tipo:0,pais:PT,lat:3928.5,lon:-832.1}],
      fronteiras:[{t:'2026-11-03T12:00:00Z',de:PT,para:ES,lat:4200.0,lon:-850.0}],cargas:[{t:'2026-11-03T08:00:00Z',tipo:2}]}});
    const L=await leCartao(buf,true);
    const t=L.ddd?tags(L.ddd.buffer.slice(L.ddd.byteOffset,L.ddd.byteOffset+L.ddd.byteLength)):[];
    const p=L.ddd?parseDDD(L.ddd.buffer.slice(L.ddd.byteOffset,L.ddd.byteOffset+L.ddd.byteLength)):{};
    return [[L.sim.log.includes('00a4040c'),'SELECT por AID enviado',L.sim.log.slice(0,3)],
      [t.includes('0504.0')&&t.includes('0504.1'),'atividades G1 + assinatura (apêndices 00/01)',t],
      [t.includes('0528.2')&&t.includes('0528.3')&&t.includes('0529.2'),'fronteiras e cargas G2 + assinatura (apêndices 02/03)',t],
      [p.gen===2&&p.fronteiras.length===1&&p.cargas.length===1&&p.days.length===2,'o .ddd montado lê-se como G2',{gen:p.gen,fr:p.fronteiras,cg:p.cargas,dias:(p.days||[]).length}],
      [ROWS.length===1,'atividades carregadas na app',ROWS.length],[!L.log.some(x=>/Falhou/.test(x)),'sem erros no registo',L.log.slice(-4)]];
  });
  caso('leitor: cartão G1 simulado continua a funcionar (sem aplicação G2)',async()=>{
    const dias=mkDias('2026-11-03',2,i=>i===0?{m:DIA}:null);
    const L=await leCartao(mkDDD({dias,g2:{}}),false);
    const t=L.ddd?tags(L.ddd.buffer.slice(L.ddd.byteOffset,L.ddd.byteOffset+L.ddd.byteLength)):[];
    return [[t.length&&t.every(x=>/\.[01]$/.test(x)),'só blocos G1',t],[ROWS.length===1,'atividades carregadas',ROWS.length],[!L.log.some(x=>/Falhou/.test(x)),'sem erros',L.log.slice(-3)]];
  });

  // dias a partir de uma sequência de [duração em minutos, atividade] que começa em t0 (ISO UTC); termina em descanso
  const porDias=(t0,seq)=>{let t=Date.parse(t0);const ev=[];for(const [d,a] of seq){ev.push([t,a]);t+=d*60000}ev.push([t,0]);
    const D=new Map(),dia=x=>new Date(x).toISOString().slice(0,10);
    for(const [x,a] of ev){const k=dia(x);if(!D.has(k))D.set(k,[]);D.get(k).push([Math.round((x-Date.parse(k+'T00:00:00Z'))/60000),a])}
    const ini=dia(ev[0][0]),fim=dia(ev[ev.length-1][0]),out=[];
    for(let x=Date.parse(ini+'T00:00:00Z');x<=Date.parse(fim+'T00:00:00Z')+86400000;x+=86400000){const k=dia(x);const m=D.get(k)||[];
      if(k===ini&&(!m.length||m[0][0]!==0))m.unshift([0,0]);out.push({d:k,km:0,m})}
    return out};
  const turno=n=>[[240,3],[45,0],[180,3],[n-465,2]];
  caso('descanso de menos de 9h não conta como «reduzido» (art. 4.º g e 8.º/4)',()=>{
    const R=carrega({dias:porDias('2026-11-02T06:00:00Z',[...turno(780),[600,0],...turno(780),[600,0],...turno(780),[480,0],...turno(780),[600,0],...turno(780)])});
    return [[R.rests.map(x=>x.status).join()==='DIÁRIO REDUZIDO,DIÁRIO REDUZIDO,INSUFICIENTE,DIÁRIO REDUZIDO','reduzido, reduzido, insuficiente, reduzido',R.rests.map(x=>x.status)],
      [R.rests.map(x=>x.red).join()==='1,2,2,3','contagem de reduzidos 1,2,2,3',R.rests.map(x=>x.red)],
      [!tem(R,'red').length,'sem infração «mais de 3 reduzidos»',tem(R,'red')],[tem(R,'rep').length>=1,'o descanso de 8h continua a ser infração',tem(R,'rep')]];
  });
  caso('semanal entre duas semanas conta na semana que for preciso (art. 8.º/9, decisão do dono de 22/12/2026)',()=>{
    const seq=[];const d=(n,x)=>{for(let i=0;i<n;i++){seq.push(...turno(540));if(i<n-1)seq.push([900,0])}seq.push([x,0])};
    d(5,3780);d(3,2880);d(8,3240);d(5,3780);seq.push(...turno(540));
    // semanais: 30/10→02/11, 04/11→06/11, 14/11→16/11 (começa na semana de 09/11, acaba na de 16/11), 20/11→23/11
    const R=carrega({dias:porDias('2026-10-26T06:00:00Z',seq)});
    const p=tem(R,'2sem');
    return [[p.length===0,'o semanal de 14/11→16/11 pode contar na semana de 09/11: sem infração',p]];
  });

  caso('2 semanais em 2 semanas: só reduzidos continua a ser infração mesmo com escolha da semana',()=>{
    const seq=[];const d=(n,x)=>{for(let i=0;i<n;i++){seq.push(...turno(540));if(i<n-1)seq.push([900,0])}seq.push([x,0])};
    d(5,2160);d(5,2160);d(5,2160);d(5,2160);d(5,2160);seq.push(...turno(540));   // só semanais de 36h
    const R=carrega({dias:porDias('2026-10-26T06:00:00Z',seq)});
    return [[tem(R,'2sem').length>=1,'pares sem semanal regular continuam a dar infração',tem(R,'2sem')]];
  });

  // Agente de Cálculo (21/12/2026): turnos em horas absolutas (UTC) → sequência para porDias
  const deTurnos=lista=>{const seq=[];let t=null;
    for(const [ini,segs] of lista){const a=Date.parse(ini)/60000;if(t!=null&&a>t)seq.push([a-t,0]);seq.push(...segs);t=a+segs.reduce((x,[d])=>x+d,0)}
    return porDias(lista[0][0],seq)};
  const somaDias=(iso,n,h)=>new Date(Date.parse(iso+'T'+h+':00Z')+n*86400000).toISOString().slice(0,16)+':00Z';
  caso('bissemanal atual recomeça do zero em cada bloco de 2 semanas (blocos a partir de 28/12/2026, decisão do dono)',()=>{
    // 3 semanas de 5 dias com 8h30 de condução + 30 min de outros trabalhos por dia (DIA): 45h de trabalho por semana
    const dias=mkDias('2026-12-28',21,(i)=>i%7<5?{m:DIA}:null);
    carrega({dias});
    const w=k=>WEEKS.find(x=>x.k===k),T=x=>x.cond+x.ot+x.disp,a=w('2026-12-28'),b=w('2027-01-04'),c=w('2027-01-11');
    return [[a&&a.kB==='2026-12-28'&&a.kBEnd==='2027-01-10','1.º bloco: 28/12–10/01',a&&[a.kB,a.kBEnd]],
      [b&&b.kB==='2026-12-28'&&b.totB===T(a)+T(b)&&T(b)>0,'2.ª semana soma as duas do bloco',b&&[hm(b.totB),hm(T(a)),hm(T(b))]],
      [c&&c.kB==='2027-01-11'&&c.kBEnd==='2027-01-24'&&c.totB===T(c)&&c.condB===c.cond,'novo bloco a 11/01 começa do zero',c&&[c.kB,hm(c.totB),hm(T(c))]],
      [c&&c.cond2===b.cond+c.cond,'limite das 90h continua a somar quaisquer 2 semanas seguidas',c&&hm(c.cond2)]];
  });
  caso('margem até 90h usa as duas semanas fixas (art. 6.º/3), não o período entre descansos de 45h',()=>{
    const C9=[[270,3],[45,0],[270,3]],lista=[];
    for(let d=0;d<6;d++)lista.push([somaDias('2026-11-02',d,'06:00'),C9]);   // 54h na semana de 02/11
    for(let d=0;d<5;d++)lista.push([somaDias('2026-11-09',d,'12:45'),C9]);   // 45h de descanso; 45h na semana de 09/11
    const R=carrega({dias:deTurnos(lista)});
    const h=lei84(),m=h.match(/<div class="kpi ([^"]*)"><span>Margem até 90h<\/span><b>([^<]*)<\/b>/);
    const b=h.match(/até às 90h de condução[^]*?<div class="bar ([^"]*)"><i style="width:([\d.]+)%"/);
    return [[R.weeks[R.weeks.length-1].cond2==='99:00','condução nas duas semanas fixas: 99:00',R.weeks],
      [m&&m[2]==='-9:00'&&m[1]==='bad','Margem até 90h = −9:00 (vermelho)',m&&[m[1],m[2]]],
      [b&&b[1]==='bad'&&+b[2]===100,'barra das 90h cheia e vermelha',b&&[b[1],b[2]]]];
  });
  caso('compensação: o prazo conta a partir da semana em que o semanal reduzido acaba (art. 8.º/9, decisão do dono)',()=>{
    const T=turno(540),lista=[];
    for(let d=0;d<7;d++)lista.push([somaDias('2026-11-02',d,'06:00'),T]);   // seg 02/11 a dom 08/11 (acaba 15:00)
    for(let d=0;d<4;d++)lista.push([somaDias('2026-11-10',d,'06:00'),T]);   // reduzido de 39h até ter 10/11 06:00 (falta 6h)
    for(let d=0;d<5;d++)lista.push([somaDias('2026-11-15',d,'12:00'),T]);   // semanais de 45h certas
    for(let d=0;d<5;d++)lista.push([somaDias('2026-11-21',d,'18:00'),T]);
    for(let d=0;d<3;d++)lista.push([somaDias('2026-11-28',d,'00:00'),T]);
    lista.push(['2026-12-02T12:00:00Z',T]);                                   // 51h = 45h + 6h, acaba qua 02/12 (prazo: dom 06/12)
    const R=carrega({dias:deTurnos(lista)});
    const r=R.rests.filter(x=>x.status==='SEMANAL REDUZIDO');
    return [[r.length===1,'1 semanal reduzido',R.rests.map(x=>x.status)],[r[0]&&r[0].comp==='COMPENSADO','compensado dentro do prazo (06/12)',r[0]],
      [!tem(R,'comp').length,'sem infração de compensação',tem(R,'comp')]];
  });

  caso('jurídico: ecrã de privacidade, termos e licenças e aviso «não é documento oficial» no Dossier',()=>{
    const dias=mkDias('2026-11-02',3,i=>i<2?{m:DIA}:null);carrega({dias});
    TAB='legal';render();const h=document.getElementById('sec').innerHTML;
    TAB='fisc';render();const f=document.getElementById('sec').innerHTML;
    TAB='painel';render();const pn=document.getElementById('sec').innerHTML;
    return [[/Política de privacidade/.test(h)&&/Termos de utilização/.test(h)&&/Licenças de terceiros/.test(h),'ecrã com as 3 secções',h.length],
      [!/Google Fonts|jsDelivr/.test(h),'não cita serviços que a beta já não usa',(h.match(/Google Fonts|jsDelivr/g)||[])],
      [/Transferências › Tacografo/.test(h),'avisa das cópias na pasta Transferências (Android)',''],
      [/não é um documento oficial/.test(f),'Dossier (Fiscalização) abre com o aviso',f.slice(0,200)],
      [!/não é um documento oficial/.test(pn),'o aviso não aparece nas outras abas',''],
      [!!document.getElementById('lgLink'),'ligação no rodapé','']];
  });

  caso('rodapé mostra a versão da app (a mesma da barra lateral)',()=>{
    const v=document.getElementById('appVersao'),lat=(document.getElementById('estado').textContent.match(/^v(.+?) · /)||[])[1];
    return [[v&&/^\d+\.\d+( beta)?$/.test(v.textContent),'rodapé: Versão X.Y',v&&v.textContent],[v&&v.textContent===lat,'igual à barra lateral',lat],
      [v&&document.querySelector('footer').textContent.includes('Versão '+v.textContent),'texto visível no rodapé',document.querySelector('footer').textContent]];
  });

  caso('disco escrito à mão não apaga o cartão: o cartão prevalece e fica um aviso (Reg. 165/2014, art. 32.º e 34.º)',()=>{
    // segunda 02/11: cartão com condução 06:00–10:00 e pausa 10:00–10:45; às 10:45 o cartão sai (atividade desconhecida)
    // até terça 06:00. Disco de segunda: condução 09:00–13:00 e outros trabalhos 13:00–14:00 (09:00–10:45 choca com o cartão)
    const fora={ins:false,known:false};
    const dias=[{d:'2026-11-02',m:[['00:00',0],['06:00',3],['10:00',0],['10:45',0,fora]]},
      {d:'2026-11-03',m:[['00:00',0,fora],['06:00',3],['08:00',0]]}];
    S.man={};S.aus=[];RAW=[parseDDD(mkDDD({dias}))];
    S.man['2026-11-02']={src:'Disco',ini:'09:00',fim:'14:00',modo:'blk',blocos:[{a:3,ini:'09:00',fim:'13:00'},{a:2,ini:'13:00',fim:'14:00'}]};
    rebuild();const R=resumo();
    const d=R.rows.find(x=>x.iso==='2026-11-02')||{};
    const txt='Este registo manual sobrepõe-se ao cartão em 09:00–10:45; foi ignorado nessa parte.';
    const doDisco=SEGS.filter(s=>s.t0>=Date.UTC(2026,10,2,6)/60000&&s.t1<=Date.UTC(2026,10,2,14)/60000);
    const marcas=doDisco.every(s=>s.t1<=Date.UTC(2026,10,2,10,45)/60000?!s.man:s.man===true);
    MDRAFT.d='2026-11-02';TAB='manual';render();const aba=document.getElementById('sec').innerHTML;
    TAB='alertas';render();const al=document.getElementById('sec').innerHTML;
    S.man={};MDRAFT=novoDraft();rebuild();
    return [[d.cond==='6:15','condução 4:00 do cartão + 2:15 do disco (10:45–13:00)',d],[d.ot==='1:00','outros trabalhos do disco',d.ot],
      [marcas,'horas do disco marcadas (man), as do cartão não',doDisco],
      [tem(R,'sobrep').length===1&&tem(R,'sobrep')[0].g==='LEVE'&&tem(R,'sobrep')[0].det===txt,'aviso LEVE nas infrações',tem(R,'sobrep')],
      [aba.includes(txt),'aviso na aba Discos',''],[al.includes(txt),'aviso nos alertas','']];
  });

  caso('dupla declarada pelo condutor: 9h em 30h (art. 8.º/5), anulável, e nunca com menos de 9h',()=>{
    const conf=window.confirm;window.confirm=()=>true;INF.per='tudo';
    // turnos de 15:01 e 15:46 com repousos de 10:44 e 10:14: nas 24h só cabem 8:59 e 8:14; nas 30h cabem inteiros
    const m0=[['00:00',0],['05:51',3],['10:00',0],['10:45',3],['14:00',0],['14:45',2],['20:52',0]];
    const m1=[['00:00',0],['07:36',3],['11:00',0],['11:45',3],['15:00',0],['15:45',2],['23:22',0]];
    const m2=[['00:00',0],['09:36',2],['12:00',0]];
    const dias=mkDias('2026-11-02',6,i=>i===1?{m:m0}:i===2?{m:m1}:i===3?{m:m2}:null);
    const R=carrega({dias}),antes=tem(R,'rep');
    TAB='fisc';render();
    const clica=()=>{const b=document.querySelector('[data-dupla]');if(b)b.click();return !!b};
    const c1=clica(),c2=clica(),R2=resumo(),h=document.getElementById('sec').innerHTML;
    const junto=nvJunta({trip:{},perfil:{}},{trip:{...S.trip}},false).trip;
    document.querySelector('[data-dupla-x]')?.click();const R3=resumo();
    // repouso real de 8h: a dupla não resolve e o botão nem aparece
    const d8=mkDias('2026-11-02',4,i=>i===1?{m:[['00:00',0],['06:00',3],['10:00',0],['11:00',2],['22:00',0]]}:i===2?{m:[['00:00',0],['06:00',2],['09:00',0]]}:null);
    const R4=carrega({dias:d8});TAB='fisc';render();const bt=document.querySelector('[data-dupla]');
    S.trip={[ROWS[0].st]:true};rebuild();const R5=resumo();
    S.trip={};window.confirm=conf;INF.per='56';rebuild();
    return [[antes.length===2&&antes.some(x=>x.det.includes('8:59/10:44'))&&antes.some(x=>x.det.includes('8:14/10:14')),'antes: 2 infrações (8:59/10:44 e 8:14/10:14)',antes],
      [c1&&c2&&!tem(R2,'rep').length,'declarados os 2 turnos: sem infração de repouso',tem(R2,'rep')],
      [R2.rests[0].red===0&&R2.rests[0].dentro==='10:44','repouso inteiro dentro das 30h, não conta como reduzido',R2.rests[0]],
      [h.includes('declarada por ti')&&h.includes('não mostra um 2.º cartão'),'fica à vista que é declarada e que o cartão não a confirma',''],
      [Object.keys(junto).length===2,'a declaração segue no backup e na nuvem',junto],
      [tem(R3,'rep').length===1,'anular devolve a infração',tem(R3,'rep')],
      [tem(R4,'rep').length===1&&!bt,'8h de repouso: infração, sem botão',tem(R4,'rep')],[tem(R5,'rep').length===1,'8h de repouso: infração mesmo em dupla',tem(R5,'rep')]];
  });

  g.correrCenarios=async function(filtro){
    const out=[];
    for(const c of C){if(filtro&&!c.nome.includes(filtro))continue;
      let checks;try{checks=(await c.fn()).map(([ok,txt,obtido])=>({ok:!!ok,txt,obtido}))}catch(e){checks=[{ok:false,txt:'exceção: '+e.message+' '+(e.stack||'').split('\n')[1]}]}
      out.push({nome:c.nome,checks})}
    return out;
  };
})(window);
