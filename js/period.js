import { MONTHS, S } from './core.js';
import { catMeta } from './data.js';
import { ic } from './icons.js';

export function inPeriod(r){
  if(S.mode==='all')return true;
  var p=S.mode==='month'?S.y+'-'+('0'+S.m).slice(-2):String(S.y);
  return r.date.indexOf(p)===0;
}
export function visible(r){return !(S.hideBig&&catMeta(r.type,r.cat).big)}
export function periodLabel(){return S.mode==='month'?MONTHS[S.m-1]+' '+S.y:S.mode==='year'?'Rok '+S.y:'Všetky záznamy'}
export function periodZa(){return S.mode==='month'?'za '+MONTHS[S.m-1].toLowerCase()+' '+S.y:S.mode==='year'?'za rok '+S.y:'za celé obdobie'}
export function shift(d){
  if(S.mode==='month'){S.m+=d;if(S.m<1){S.m=12;S.y--}if(S.m>12){S.m=1;S.y++}}
  else if(S.mode==='year')S.y+=d;
}
export function pnav(){
  return '<div class="pnav"><button class="ibtn bd" data-a="pshift" data-v="-1" aria-label="Predchádzajúce obdobie"'+(S.mode==='all'?' disabled':'')+'>'+ic('left')+'</button><span class="plab">'+periodLabel()+'</span><button class="ibtn bd" data-a="pshift" data-v="1" aria-label="Nasledujúce obdobie"'+(S.mode==='all'?' disabled':'')+'>'+ic('right')+'</button></div>';
}
export function periodBar(){
  return '<div class="pbar"><div class="seg" role="group" aria-label="Obdobie">'+[['month','Mesiac'],['year','Rok'],['all','Všetko']].map(function(x){return '<button data-a="pmode" data-v="'+x[0]+'" class="'+(S.mode===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div>'+pnav()+'</div>';
}
