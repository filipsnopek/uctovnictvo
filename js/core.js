/* Domáce účtovníctvo – aplikácia (beží na GitHub Pages, dáta cez Apps Script API). */
export var MONTHS=['Január','Február','Marec','Apríl','Máj','Jún','Júl','August','September','Október','November','December'];
export var MONTHS_G=['januára','februára','marca','apríla','mája','júna','júla','augusta','septembra','októbra','novembra','decembra'];
export var MS=['Jan','Feb','Mar','Apr','Máj','Jún','Júl','Aug','Sep','Okt','Nov','Dec'];
export var WD=['Nedeľa','Pondelok','Utorok','Streda','Štvrtok','Piatok','Sobota'];
export var S={recs:[],cats:[],rules:[],today:'',tab:'dash',mode:'month',y:0,m:0,hideBig:false,loaded:false,
  addType:'Výdavok',flt:{q:'',type:'',cats:[]},limit:100,bd:{by:'item',type:'Výdavok'},tbl:false,sel:{},selOn:false,idx:null,chartCat:'',fopen:false};
export var $=function(s,r){return (r||document).querySelector(s)};
export var $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
export var eurF=new Intl.NumberFormat('sk-SK',{style:'currency',currency:'EUR'});
export var eur=function(v){return eurF.format(Math.abs(v||0))};
export var eurF0=new Intl.NumberFormat('sk-SK',{style:'currency',currency:'EUR',maximumFractionDigits:0});
export var eur0=function(v){return eurF0.format(Math.abs(v||0))};
export var sgn=function(v){return (v<0?'−':'+')+eur(v)};
export var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
export function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
export function buzz(n){try{if(navigator.vibrate)navigator.vibrate(n)}catch(e){}}
export function uid(){return 'r'+(window.crypto&&crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random()).replace(/-/g,'').slice(0,11)}
/** 1234.5 → „1 234,50“ (pevná medzera po tisícoch) */
export function fmtAmt(n){var t=(Math.round(n*100)/100).toFixed(2).split('.');return t[0].replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')+','+t[1]}
export function parseAmt(s){
  var t=String(s).replace(/[\s\u00a0]/g,''),c=t.lastIndexOf(','),d=t.lastIndexOf('.');
  if(c>=0&&d>=0)t=c>d?t.replace(/\./g,'').replace(',','.'):t.replace(/,/g,'');
  else if(c>=0)t=(t.match(/,/g)||[]).length>1?t.replace(/,/g,''):t.replace(',','.');
  var n=parseFloat(t);return isNaN(n)?0:Math.round(n*100)/100;
}
/** Zaokrúhli na centy (súčty desatinných čísel dávali napr. −0,00 € namiesto 0,00 €). */
export function r2(v){return Math.round(v*100)/100}
export function sortRecs(a){return a.slice().sort(function(x,y){return x.date<y.date?1:x.date>y.date?-1:(y.n||0)-(x.n||0)})}
export function errMsg(e){return (e&&e.message?e.message:String(e)).replace(/^Error:\s*/,'')}
export function nextN(){return S.recs.reduce(function(m,r){return Math.max(m,r.n||0)},0)+1}
/** ISO dátum (RRRR-MM-DD) → DD.MM.RRRR */
export function fmtDate(iso){var p=String(iso||'').slice(0,10).split('-');return p.length===3?p[2]+'.'+p[1]+'.'+p[0]:''}
export function fmtDMY(d,m,y){return (d<10?'0':'')+d+'.'+(m<10?'0':'')+m+'.'+y}
export function addDays(s,n){var p=s.split('-'),d=new Date(Date.UTC(+p[0],+p[1]-1,+p[2]+n));return d.toISOString().slice(0,10)}
export var mql=window.matchMedia('(min-width:1000px)');
export var isDesk=function(){return mql.matches};
export function cap(s){s=String(s||'').trim();return s?s.charAt(0).toLocaleUpperCase('sk')+s.slice(1):s}
export function base(d){return d.replace(/\s*\(.*$/,'').trim()}
export function reduced(){return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)}
