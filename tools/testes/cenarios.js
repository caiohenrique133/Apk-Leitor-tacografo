/* Cenários de teste do motor de cálculo. Cada cenário gera um .ddd sintético, corre parseDDD → rebuild e verifica
   o resultado esperado SEGUNDO A LEI (não segundo a implementação). */
(function(g){
  const DIA=[['00:00',0],['07:00',2],['07:15',3],['11:45',0],['12:30',3],['16:30',2],['17:00',0]]; // 8h30 condução, 14h descanso
  const PT=0x27,ES=0x0F,FR=0x11;
  // locais (símbolo do país) no início e no fim de cada dia de trabalho
  const locaisDe=(dias,paisDe)=>{const L=[];for(const d of dias){const ms=d.m.filter(x=>x[1]!==0);if(!ms.length)continue;
    const ini=d.m.find(x=>x[1]!==0)[0],fim=[...d.m].reverse().find(x=>x[1]===0&&x[0]>ini)?.[0]||'23:59';
    L.push({t:d.d+'T'+ini+':00Z',tipo:0,pais:paisDe(d.d,'ini')},{t:d.d+'T'+fim+':00Z',tipo:1,pais:paisDe(d.d,'fim')})}return L};
  const carrega=o=>{S.man={};S.aus=[];RAW=[parseDDD(mkDDD(o))];rebuild();return resumo()};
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
      [p.days.length===2,'atividades lidas',p.days.length]];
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
    const dias=mkDias('2026-10-05',35,(i,iso)=>{const w=Math.floor(i/7),dw=i%7;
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

  g.correrCenarios=function(filtro){
    const out=[];
    for(const c of C){if(filtro&&!c.nome.includes(filtro))continue;
      let checks;try{checks=c.fn().map(([ok,txt,obtido])=>({ok:!!ok,txt,obtido}))}catch(e){checks=[{ok:false,txt:'exceção: '+e.message+' '+(e.stack||'').split('\n')[1]}]}
      out.push({nome:c.nome,checks})}
    return out;
  };
})(window);
