import { $, S, base, esc, sortRecs } from './core.js';

export function catMeta(type,name){
  for(var i=0;i<S.cats.length;i++){var c=S.cats[i];if(c.type===type&&c.name===name)return c}
  return {type:type,name:name,icon:'pin',big:false};
}
export function fallbackCat(t){return t==='Príjem'?'Ostatné príjmy':'Ostatné'}
export function catsOf(type){
  var cnt={};S.recs.forEach(function(r){if(r.type===type)cnt[r.cat]=(cnt[r.cat]||0)+1});
  return S.cats.filter(function(c){return c.type===type}).sort(function(a,b){return (cnt[b.name]||0)-(cnt[a.name]||0)});
}
export function buildIdx(){
  var idx={V:{},P:{}},full={V:{},P:{}};
  sortRecs(S.recs).forEach(function(r){
    var t=r.type==='Príjem'?'P':'V',b=base(r.desc);if(!b)return;
    var k=b.toLowerCase(),o=idx[t][k]||(idx[t][k]={name:b,n:0,cats:{},amts:[]});
    o.n++;o.cats[r.cat]=(o.cats[r.cat]||0)+1;if(o.amts.length<3)o.amts.push(r.amt);
    var f=r.desc.trim();if(f)full[t][f]=(full[t][f]||0)+1;
  });
  S.idx=idx;
  ['V','P'].forEach(function(t){
    var arr=Object.keys(full[t]).sort(function(a,b){return full[t][b]-full[t][a]}).slice(0,400);
    $('#dl'+t).innerHTML=arr.map(function(x){return '<option value="'+esc(x)+'">'}).join('');
  });
}
export function suggest(type,text){
  var o=S.idx[type==='Príjem'?'P':'V'][base(text).toLowerCase()];if(!o)return null;
  var best=null,bn=0;for(var c in o.cats)if(o.cats[c]>bn){best=c;bn=o.cats[c]}
  var fixed=o.amts.length>=3&&o.amts[0]===o.amts[1]&&o.amts[1]===o.amts[2]?o.amts[0]:null;
  return {cat:best,amt:fixed};
}
export function autoQuick(type){
  var o=S.idx[type==='Príjem'?'P':'V'];
  return Object.keys(o).map(function(k){return o[k]}).sort(function(a,b){return b.n-a.n}).slice(0,10).map(function(x){
    var s=suggest(type,x.name);return {name:x.name,cat:s&&s.cat||'',amt:s&&s.amt!=null?s.amt:null}});
}
export function topQuick(type){
  var mine=(S.quick||{})[type];
  return mine&&mine.length?mine:autoQuick(type);
}
export function hasMyQuick(type){var m=(S.quick||{})[type];return !!(m&&m.length)}
