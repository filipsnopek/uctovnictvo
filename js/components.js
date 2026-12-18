import { MONTHS_G, S, WD, addDays, esc, eur } from './core.js';
import { catLabel, catMeta } from './data.js';
import { h, raw } from './html.js';
import { ic, tileH } from './icons.js';

export function emptyState(o){
  return h`<div class="empty${o.sm?' sm':''}"><div class="em-i">${raw(ic(o.icon||'inbox'))}</div><h3>${o.title}</h3><p>${o.text}</p><div class="btns">${raw(o.btns||'')}</div></div>`.toString();
}
export function dayLabel(d){
  if(d===S.today)return 'Dnes';if(d===addDays(S.today,-1))return 'Včera';
  var p=d.split('-'),w=new Date(Date.UTC(+p[0],+p[1]-1,+p[2])).getUTCDay();
  return WD[w]+' '+(+p[2])+'. '+MONTHS_G[+p[1]-1]+(p[0]!==S.today.slice(0,4)?' '+p[0]:'');
}
export function txRow(r){
  var m=catMeta(r.type,r.cat),inc=r.type==='Príjem',name=r.desc||r.cat,cl=catLabel(r.type,r.cat);
  var dupIc=raw(ic('copy')),edIc=raw(ic('edit')),delIc=raw(ic('trash'));
  return h`<div class="tx${S.flashId===r.id?' flash':''}${S.selOn&&S.sel[r.id]?' sel':''}" role="button" tabindex="0" data-a="edit" data-v="${r.id}" aria-label="Upraviť: ${name}">${raw(tileH(m.icon,m.hue))}<span class="tx-m">${name}${r.note?h`<span class="nt" title="${r.note}"> · ${r.note}</span>`:''}</span><span class="tx-s">${r.note?h`<span class="sn" style="display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:normal">${r.note}</span>`:''}<span class="sc" style="display:block">${cl}</span></span><span class="tx-c"><span class="pill">${cl}</span></span><span class="tx-a n${inc?' in':''}">${inc?'+':'−'}${raw(eur(r.amt))}</span><span class="tx-act"><button class="ibtn sm" data-a="dup" data-v="${r.id}" aria-label="Duplikovať" title="Duplikovať">${dupIc}</button><button class="ibtn sm" data-a="edit" data-v="${r.id}" aria-label="Upraviť">${edIc}</button><button class="ibtn sm" data-a="del" data-v="${r.id}" aria-label="Zmazať">${delIc}</button></span><i class="swr" aria-hidden="true">${edIc}</i><i class="swl" aria-hidden="true">${delIc}</i></div>`.toString();
}
