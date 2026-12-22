// Testes do Agente de Cálculo (21/12/2026): contas da bissemanal, tempo de trabalho e descansos, segundo a lei
// (ver agentes/calculo/especificacao.md). Correr com:  node --test tests/
// Só dados SINTÉTICOS (condutor "TESTE").
import test from 'node:test';
import assert from 'node:assert/strict';
import {lerIndex} from './extrai.mjs';
import {corre} from './motor.mjs';

const SRC=lerIndex();
const min=(y,m,d,h=0,mi=0)=>Date.UTC(y,m-1,d,h,mi)/60000;   // minutos UTC desde 1970
const hm=m=>{m=Math.round(m);const s=m<0?'-':'';m=Math.abs(m);return s+Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
// lista de turnos [início (min UTC), [[duração, atividade], ...]] → plano contínuo com descanso entre turnos
function deTurnos(lista){
  const plano=[];let t=null;
  for(const [ini,segs] of lista){
    if(t!=null){if(ini<t)throw new Error('turnos sobrepostos');if(ini>t)plano.push([ini-t,0])}
    plano.push(...segs);t=ini+segs.reduce((a,[d])=>a+d,0);
  }
  return {t0:lista[0][0],plano};
}
const turno=n=>[[240,3],[45,0],[180,3],[n-465,2]];          // 7h condução + (n−465) outros trabalhos
const T_LEN=turno(540).length;

/* ---------- 1. Média de 48 h: período de referência de 4 meses (≈ 17 semanas de CALENDÁRIO) ---------- */
// Diretiva 2002/15/CE art. 4.º a) e DL 84/2026 (resumos): média de 48 h «num período de referência de quatro meses».
// 10 semanas de 60 h em março–maio, 20 semanas sem atividade, 5 semanas de 42h30 a partir de 28/09/2026.
// A média da última semana não pode ir buscar as semanas de 60 h de há mais de 4 meses.
test('Média 4 meses: só entram as semanas de calendário dos últimos 4 meses (17 semanas)', ()=>{
  const L60=[[60,2],[270,3],[45,0],[270,3],[45,0],[120,2]];  // 12 h de trabalho
  const L42=[[270,3],[45,0],[240,3]];                        // 8h30 de trabalho
  const lista=[];
  for(let w=0;w<10;w++)for(let d=0;d<5;d++)lista.push([min(2026,3,2,5)+(w*7+d)*1440,L60]);
  for(let w=0;w<5;w++)for(let d=0;d<5;d++)lista.push([min(2026,9,28,7)+(w*7+d)*1440,L42]);
  const {t0,plano}=deTurnos(lista);
  const r=corre(SRC,plano,t0);
  const ult=r.WEEKS[r.WEEKS.length-1];
  assert.equal(ult.k,'2026-10-26');
  assert.equal(hm(ult.trab),'42:30');
  assert.equal(hm(ult.m4),'42:30','a média da última semana usa só as 5 semanas recentes');
  const novas=r.infracoes.filter(x=>x.k==='m4'&&x.ini>=min(2026,9,28));
  assert.deepEqual(novas.map(x=>x.det),[],'sem infração da média nas semanas recentes');
  // controlo: nas semanas de 60 h a média continua acima de 48 h (infração verdadeira)
  assert.ok(r.infracoes.some(x=>x.k==='m4'&&x.ini<min(2026,6,1)));
});

/* ---------- 2. Margem até 90 h: duas semanas FIXAS seguidas (art. 6.º/3), não o período entre descansos de 45 h ---------- */
// semana 02/11: 6 turnos de 9 h de condução (54 h); descanso de 45 h sáb→seg; semana 09/11: 5 turnos de 9 h (45 h).
// Condução nas duas semanas fixas = 99 h → já passou as 90 h. O período «entre descansos ≥ 45 h» recomeça e só tem 45 h.
test('Margem até 90h e barra da bissemanal usam as duas semanas fixas (art. 6.º/3)', ()=>{
  const C9=[[270,3],[45,0],[270,3]];
  const lista=[];
  for(let d=0;d<6;d++)lista.push([min(2026,11,2,6)+d*1440,C9]);       // seg 02/11 a sáb 07/11 (acaba 15:45)
  for(let d=0;d<5;d++)lista.push([min(2026,11,9,12,45)+d*1440,C9]);   // seg 09/11 12:45 (depois de 45 h) a sex 13/11
  const {t0,plano}=deTurnos(lista);
  const r=corre(SRC,plano,t0,undefined,'lei84');
  const w=r.WEEKS[r.WEEKS.length-1];
  assert.equal(hm(w.cond2),'99:00','condução nas duas semanas fixas');
  assert.ok(r.infracoes.some(x=>x.k==='bis'),'a infração das 90 h já existia (motor de regras)');
  const kpi=nome=>{const m=r.html.match(new RegExp('<div class="kpi ([^"]*)"><span>'+nome+'</span><b>([^<]*)</b>'));return m&&{cls:m[1],val:m[2]}};
  assert.deepEqual(kpi('Margem até 90h'),{cls:'bad',val:'-9:00'},'a margem tem de ser 90h − 99h = −9h, não a do período entre descansos');
  const barra=r.html.match(/até às 90h de condução[^]*?<div class="bar ([^"]*)"><i style="width:([\d.]+)%"/);
  assert.ok(barra,'barra da bissemanal');
  assert.equal(barra[1],'bad');assert.equal(+barra[2],100);
});

/* ---------- 3. Prazo da compensação: a contar da semana em que o semanal reduzido ACABA (art. 8.º/6 + 8.º/9, decisão do dono) ---------- */
// Semanal reduzido de 39 h de dom 08/11 15:00 a ter 10/11 06:00 (falta 6 h): começa na semana de 02/11, acaba na de 09/11.
// Decisão do dono: conta na semana em que acaba (09/11) → prazo: fim da 3.ª semana seguinte = dom 06/12/2026.
// A compensação (51 h = 45 h + 6 h de uma só vez) acaba a qua 02/12: está dentro do prazo.
function cenarioCompEntreSemanas(){
  const T=turno(540),lista=[];
  for(let d=0;d<7;d++)lista.push([min(2026,11,2,6)+d*1440,T]);         // seg 02/11 a dom 08/11 (acaba 15:00)
  for(let d=0;d<4;d++)lista.push([min(2026,11,10,6)+d*1440,T]);        // ter 10/11 a sex 13/11 (acaba 15:00)
  for(let d=0;d<5;d++)lista.push([min(2026,11,15,12)+d*1440,T]);       // 45 h → dom 15/11 12:00 … qui 19/11 (acaba 21:00)
  for(let d=0;d<5;d++)lista.push([min(2026,11,21,18)+d*1440,T]);       // 45 h → sáb 21/11 18:00 … qua 25/11 (acaba qui 03:00)
  for(let d=0;d<3;d++)lista.push([min(2026,11,28,0)+d*1440,T]);        // 45 h → sáb 28/11 00:00 … seg 30/11 (acaba 09:00)
  lista.push([min(2026,12,2,12),T]);                                   // 51 h → qua 02/12 12:00
  return deTurnos(lista);
}
test('Compensação: o prazo conta a partir da semana em que o semanal reduzido acaba', ()=>{
  const {t0,plano}=cenarioCompEntreSemanas();
  const r=corre(SRC,plano,t0);
  const red=r.RESTS.filter(x=>x.status==='SEMANAL REDUZIDO');
  assert.equal(red.length,1,JSON.stringify(r.RESTS.map(x=>x.status)));
  assert.equal(red[0].falta,6*60);
  assert.equal(red[0].comp,'COMPENSADO','a compensação de 02/12 está dentro do prazo (06/12)');
  assert.ok(!r.infracoes.some(x=>x.k==='comp'));
});
test('Compensação: sem a compensação, o prazo mostrado é 06/12/2026 (fim da 3.ª semana depois da semana de 09/11)', ()=>{
  const {t0,plano}=cenarioCompEntreSemanas();
  plano.splice(plano.length-T_LEN-1,1,[2700,0]);                       // o último descanso passa a ter 45 h certas
  const r=corre(SRC,plano,t0);
  const red=r.RESTS.find(x=>x.status==='SEMANAL REDUZIDO');
  assert.equal(red.comp,'COMPENSAR 6:00 ATÉ 06/12/2026');
});
/* ---------- 4. Provas de que as outras contas estão certas (decisões do dono) ---------- */
// semana de 02/11: 5 turnos com 7h condução + 3h outros trabalhos + 2h disponibilidade
const MIX=[[240,3],[45,0],[180,3],[180,2],[120,1]];
test('Tempo de trabalho semanal = condução + outros trabalhos (a disponibilidade não conta)', ()=>{
  const lista=[];for(let d=0;d<5;d++)lista.push([min(2026,11,2,6)+d*1440,MIX]);
  const {t0,plano}=deTurnos(lista);
  const w=corre(SRC,plano,t0).WEEKS[0];
  assert.equal(hm(w.cond),'35:00');assert.equal(hm(w.ot),'15:00');assert.equal(hm(w.disp),'10:00');
  assert.equal(hm(w.trab),'50:00');
});
test('Bissemanal atual = condução + outros trabalhos + disponibilidade das duas semanas fixas; as 90 h só contam condução', ()=>{
  const lista=[];for(let w=0;w<2;w++)for(let d=0;d<6;d++)lista.push([min(2026,11,2,6)+(w*7+d)*1440,MIX]);
  const {t0,plano}=deTurnos(lista);
  const r=corre(SRC,plano,t0);
  const w=r.WEEKS[1];
  assert.equal(w.k2,'2026-11-02');
  assert.equal(hm(w.cond2),'84:00');assert.equal(hm(w.tot2),'144:00','84 + 36 + 24');
  assert.ok(!r.infracoes.some(x=>x.k==='bis'),'84 h de condução: sem infração das 90 h, mesmo com 144 h no total');
});
test('Turno de domingo para segunda: as horas contam em cada semana (art. 4.º i)', ()=>{
  const {t0,plano}=deTurnos([[min(2026,11,8,20),[[180,3],[45,0],[120,3]]]]);   // dom 20:00 → seg 01:45
  const r=corre(SRC,plano,t0);
  const a=r.WEEKS.find(x=>x.k==='2026-11-02'),b=r.WEEKS.find(x=>x.k==='2026-11-09');
  assert.equal(hm(a.cond),'3:15');assert.equal(hm(b.cond),'1:45');
  assert.equal(hm(b.cond2),'5:00');
});
test('Descanso diário: 11 h regular, 9 h reduzido, 3 h + 9 h fracionado conta como regular (art. 4.º g, 8.º/2)', ()=>{
  const FR=[[240,3],[180,0],[180,3]];                                   // pausa de 3 h dentro do turno
  const {t0,plano}=deTurnos([[min(2026,11,2,6),turno(600)],[min(2026,11,2,6)+600+660,turno(600)],
    [min(2026,11,2,6)+2*600+660+540,FR],[min(2026,11,2,6)+2*600+660+540+600+540,turno(600)]]);
  const r=corre(SRC,plano,t0);
  assert.deepEqual(r.RESTS.map(x=>x.status),['DIÁRIO REGULAR','DIÁRIO REDUZIDO','DIÁRIO REGULAR']);
  assert.equal(r.RESTS[2].frac,true);
  assert.deepEqual(r.RESTS.map(x=>x.red),[0,1,1]);
});
test('Semanal começado depois de 6 períodos de 24 h (144 h) é infração; a 144 h certas não', ()=>{
  const T=turno(540);
  const mk=extra=>{const l=[[min(2026,11,2,6),T]];                     // semanal antes: começa no 1.º turno
    // semanal de 63 h que acaba seg 02/11 06:00 → o seguinte tem de começar até dom 08/11 06:00 (6 × 24 h)
    l.unshift([min(2026,10,30,15)-540,T]);
    for(let d=1;d<6;d++)l.push([min(2026,11,2,6)+d*1440,T]);           // ter a sáb (o de sáb acaba às 15:00)
    l.push([min(2026,11,8,6)+extra-540,T]);                             // o último turno acaba dom às 06:00 + extra
    l.push([min(2026,11,8,6)+extra+2700,T]);
    return deTurnos(l)};
  const ok=mk(0),mau=mk(1);
  assert.ok(!corre(SRC,ok.plano,ok.t0).infracoes.some(x=>x.k==='144'),'144 h certas');
  assert.ok(corre(SRC,mau.plano,mau.t0).infracoes.some(x=>x.k==='144'),'144 h + 1 min');
});
