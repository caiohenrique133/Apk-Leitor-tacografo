// Corre o cálculo de turnos, descansos, semanas e infrações do index.html em Node, com dados SINTÉTICOS.
// Uso: const R=corre(SRC,[[min,act],...]) — atividades: 0 descanso, 1 disponibilidade, 2 outros trabalhos, 3 condução.
import vm from 'node:vm';

const DECL=['const ACTN=','const DIAS=','const REST_TH=','const pad=','const hm=','const dISO=','const dPT=','const clk=',
  'function tzOff(','const L=','const U=','function carve(','function manualSegs(','const isoMais=',
  'function ausDiasDe(','function ausMapa(','function ausNaSemana(','function rebuild(','function maiorPausa(',
  'function condContinua(','function paresSemanais(','function buildAlerts(','const GRAU=','function fimDescanso(',
  'function trabJanela(','const segSoma=','const NOITE_LEGAL=','function ptOff(','function segNoturno(',
  'function infNovas(','function infracoes('];
const OPC=['const LIM=','const REGRA_LB=','function motorRegras(','function kpi(','function lei84(','function manSobTexto(']; // só existem depois de juntar as regras num motor

// texto de uma declaração de topo: da linha onde começa até à próxima declaração de topo
// (linha que começa por function/async function/const/let/var, comentário ou </script>)
function extraiLinha(src,inicio){
  const i=src.indexOf('\n'+inicio);if(i<0)throw new Error('não encontrei: '+inicio);
  const re=/\n(?=(?:async function |function |const |let |var |\/\*|\/\/|<\/script>))/g;re.lastIndex=i+1;
  const m=re.exec(src);return src.slice(i+1,m?m.index:undefined);
}
export function preparaMotor(src){
  const partes=DECL.map(d=>extraiLinha(src,d));
  for(const d of OPC){try{partes.push(extraiLinha(src,d))}catch(e){}}
  return `let RAW=[],S={espera:{},obs:{},extra:{},km:{},man:{},bisLim:45*60,aus:[]},IDENT=null,DL=null,VEHS=[],CTRLS=[],EVTS=[],
SEGS=[],MANSOB=[],PLACES=[],ULTREG=0,UNK=[],REINT=[],SHIFTS=[],ROWS=[],RESTS=[],BIPER=[],DIAS_TRAB=new Set(),WEEKS=[],MONTHS={};
const render=()=>{};const C=()=>({});const parseHM=()=>0;
${partes.join('\n')}
globalThis.__corre=(raw,ecra)=>{RAW=raw;rebuild();return {ROWS,RESTS,WEEKS,BIPER,alertas:buildAlerts(),infracoes:infracoes(),
  html:ecra&&typeof globalThis[ecra]==='function'?globalThis[ecra]():null}};`;
}

// plano: lista de [duração em minutos, atividade] a partir de t0 (minutos UTC desde 1970)
export function rawDe(plano,t0,dl){
  const ch=[];let t=t0;
  for(const [d,a] of plano){ch.push({t,a,ins:true,kn:true});t+=d}
  ch.push({t,a:0,ins:true,kn:true});
  return [{days:[{ts:t0*60,dist:0,ch}],vehicles:[],controls:[],events:[],faults:[],places:[],dl}];
}

export function corre(src,plano,t0,dl,ecra){ // dl: data da última descarga (segundos), opcional; ecra: ex. 'lei84' devolve o HTML desse ecrã
  const ctx=vm.createContext({console});
  vm.runInContext(preparaMotor(src),ctx);
  return JSON.parse(JSON.stringify(ctx.__corre(rawDe(plano,t0,dl),ecra)));
}
