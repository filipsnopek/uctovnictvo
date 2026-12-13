import { MONTHS_G, S, WD, addDays, esc, eur } from './core.js';
import { catMeta } from './data.js';
import { ic, tileH } from './icons.js';

export function emptyState(o){
  return '<div class="empty'+(o.sm?' sm':'')+'"><div class="em-i">'+ic(o.icon||'inbox')+'</div><h3>'+esc(o.title)+'</h3><p>'+esc(o.text)+'</p><div class="btns">'+(o.btns||'')+'</div></div>';
}
export function dayLabel(d){
  if(d===S.today)return 'Dnes';if(d===addDays(S.today,-1))return 'Včera';
  var p=d.split('-'),w=new Date(Date.UTC(+p[0],+p[1]-1,+p[2])).getUTCDay();
  return WD[w]+' '+(+p[2])+'. '+MONTHS_G[+p[1]-1]+(p[0]!==S.today.slice(0,4)?' '+p[0]:'');
}
export function txRow(r){
  var m=catMeta(r.type,r.cat),inc=r.type==='Príjem',name=r.desc||r.cat;
  return '<div class="tx'+(S.flashId===r.id?' flash':'')+(S.selOn&&S.sel[r.id]?' sel':'')+'" role="button" tabindex="0" data-a="edit" data-v="'+esc(r.id)+'" aria-label="Upraviť: '+esc(name)+'">'+
   ''+tileH(m.icon)+'<span class="tx-m">'+esc(name)+(r.note?'<span class="nt" title="'+esc(r.note)+'"> · '+esc(r.note)+'</span>':'')+'</span><span class="tx-s">'+(r.note?'<span class="sn" style="display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:normal">'+esc(r.note)+'</span>':'')+'<span class="sc" style="display:block">'+esc(r.cat)+'</span></span>'+
   '<span class="tx-c"><span class="pill">'+esc(r.cat)+'</span></span>'+
   '<span class="tx-a n'+(inc?' in':'')+'">'+(inc?'+':'−')+eur(r.amt)+'</span>'+
   '<span class="tx-act"><button class="ibtn sm" data-a="dup" data-v="'+esc(r.id)+'" aria-label="Duplikovať" title="Duplikovať">'+ic('copy')+'</button><button class="ibtn sm" data-a="edit" data-v="'+esc(r.id)+'" aria-label="Upraviť">'+ic('edit')+'</button><button class="ibtn sm" data-a="del" data-v="'+esc(r.id)+'" aria-label="Zmazať">'+ic('trash')+'</button></span>'+
   '<i class="swr" aria-hidden="true">'+ic('edit')+'</i><i class="swl" aria-hidden="true">'+ic('trash')+'</i></div>';
}
