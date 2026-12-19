// Extrai funções e constantes do index.html para testar em Node (sem navegador).
import fs from 'node:fs';
import vm from 'node:vm';

export function lerIndex(fich=new URL('../index.html',import.meta.url)){return fs.readFileSync(fich,'utf8')}

// devolve o texto de uma declaração de topo ("function nome(", "async function nome(", "const NOME=")
// Regra simples e previsível: as declarações de topo do index.html terminam numa linha só com "}" ou "];",
// ou, se forem de uma linha, no fim dessa linha.
export function extrai(src,inicio){
  const i=src.indexOf('\n'+inicio);
  if(i<0)throw new Error('não encontrei: '+inicio);
  const ini=i+1, fimLinha=src.indexOf('\n',ini);
  const linha=src.slice(ini,fimLinha);
  if(/;\s*(\/\/.*)?$/.test(linha)&&!/[{[]\s*$/.test(linha))return linha;
  const m=/\n(\}|\];)\n/g;m.lastIndex=ini;const r=m.exec(src);
  if(!r)throw new Error('não encontrei o fim de: '+inicio);
  return src.slice(ini,r.index+1+r[1].length);
}

// corre código num contexto isolado e devolve os valores pedidos
export function carrega(codigo,globais,nomes){
  const ctx=vm.createContext({...globais,Uint8Array,DataView,ArrayBuffer,Map,Set,Math,Object,Number,String,Promise,setTimeout,console});
  vm.runInContext(codigo+'\n;globalThis.__exp={'+nomes.join(',')+'};',ctx);
  return {ctx,...ctx.__exp};
}
