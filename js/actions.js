import { lock, run } from './api.js';
import { alEnroll, alVerify } from './applock.js';
import { dropCache, load, saveCache } from './boot.js';
import { openRestore, reloadBackups, toggleBackups } from './backup.js';
import { bulkCat, bulkDel, selUpdate, togSel } from './bulk.js';
import { cselCats } from './catpick.js';
import { openCat } from './cats.js';
import { $, S, errMsg, ls, reduced } from './core.js';
import { confirmDlg, toast } from './dialogs.js';
import { openAdd, openEdit } from './form.js';
import { drawList, renderList } from './list.js';
import { render } from './nav.js';
import { renderDash } from './overview.js';
import { shift } from './period.js';
import { openQuickItem, qSave } from './quick.js';
import { askDelete, dupNow } from './records.js';
import { openRule, saveRule } from './recurring.js';
import { renderSettings } from './settings.js';
import { renderStats } from './stats.js';

function applyTheme(){var t=ls('theme');if(t==='dark'||t==='light')document.documentElement.setAttribute('data-theme',t);else document.documentElement.removeAttribute('data-theme')}
export var ACT={
  add:function(){openAdd()},
  tab:function(el){S.from='';S.anim=true;S.tab=el.getAttribute('data-v');if(S.tab==='dash'&&S.mode!=='month')S.mode='month';S.limit=100;render();window.scrollTo(0,0)},
  pmode:function(el){S.anim=true;S.mode=el.getAttribute('data-v');S.limit=100;render()},
  pshift:function(el){S.anim=true;S.slide=+el.getAttribute('data-v');shift(+el.getAttribute('data-v'));S.limit=100;render()},
  bd:function(el){S.bd[el.getAttribute('data-k')]=el.getAttribute('data-v');S.bdOpen='';S.bdAll=false;var y=window.scrollY;if(S.tab==='stats')renderStats();else renderDash();window.scrollTo(0,y)},
  tbl:function(){S.tbl=!S.tbl;renderStats()},
  edit:function(el){if(S.selOn&&el.closest('#lst')){togSel(el.getAttribute('data-v'));return}openEdit(el.getAttribute('data-v'))},
  del:function(el){if(S.selOn&&el.closest('#lst'))return;askDelete(el.getAttribute('data-v'))},
  dup:function(el){if(S.selOn&&el.closest('#lst'))return;dupNow(el.getAttribute('data-v'))},
  selmode:function(){S.selOn=!S.selOn;if(!S.selOn)S.sel={};selUpdate()},
  selx:function(){S.selOn=false;S.sel={};selUpdate()},
  selall:function(){var ids=S.lastIds||[],all=ids.length&&ids.every(function(i){return S.sel[i]});S.sel={};if(!all)ids.forEach(function(i){S.sel[i]=1});selUpdate()},
  selcat:function(){bulkCat()},
  seldel:function(){bulkDel()},
  bopen:function(el){
    var k=el.getAttribute('data-k'),was=S.bdOpen===k,wrap=el.closest('.bwrap'),pn=wrap&&$('.bpanel',wrap);
    function apply(){S.bdOpen=was?'':k;var y=window.scrollY;renderStats();window.scrollTo(0,y);
      if(!was&&!reduced()){var np=$('.bwrap.open .bpanel');if(np&&np.animate){var h=np.offsetHeight;np.style.overflow='hidden';np.animate([{height:'0px',opacity:0},{height:h+'px',opacity:1}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=function(){np.style.overflow=''}}}}
    if(was&&pn&&pn.animate&&!reduced()){pn.style.overflow='hidden';wrap.classList.remove('open');pn.animate([{height:pn.offsetHeight+'px',opacity:1},{height:'0px',opacity:0}],{duration:200,easing:'ease-in'}).onfinish=apply}
    else apply()},
  ball:function(){S.bdAll=!S.bdAll;var y=window.scrollY;renderStats();window.scrollTo(0,y)},
  cclear:function(){S.chartCat='';renderStats()},
  bchart:function(el){S.chartCat=el.getAttribute('data-v');S.chartGrow=true;renderStats();var c=$('#yr');if(c)c.scrollIntoView({behavior:'smooth',block:'center'})},
  fitem:function(el){S.from=el.getAttribute('data-b')||'';S.flt={q:el.getAttribute('data-v'),type:el.getAttribute('data-t'),cats:[]};S.tab='list';S.limit=100;render();window.scrollTo(0,0)},
  fcat:function(el){S.from=el.getAttribute('data-b')||'';S.flt={q:'',type:el.getAttribute('data-t'),cats:[el.getAttribute('data-v')]};S.tab='list';S.limit=100;render();window.scrollTo(0,0)},
  ftype:function(el){S.flt.type=el.getAttribute('data-v');var ok=cselCats(S.flt.type).map(function(c){return c.name});S.flt.cats=S.flt.cats.filter(function(n){return ok.indexOf(n)>=0});S.limit=100;renderList()},
  ftoggle:function(el){S.fopen=!S.fopen;var p=$('.fpanel');if(p)p.classList.toggle('open',S.fopen);el.classList.toggle('on',S.fopen);el.setAttribute('aria-expanded',S.fopen?'true':'false')},
  clr:function(){S.flt={q:'',type:'',cats:[]};renderList()},
  more:function(){S.limit+=150;drawList()},
  rule:function(el){openRule(el.getAttribute('data-v'))},
  newrule:function(){openRule(null)},
  cat:function(el){openCat(el.getAttribute('data-t'),el.getAttribute('data-v'))},
  theme:function(el){ls('theme',el.getAttribute('data-v'));applyTheme();renderSettings()},
  aldelay:function(el){ls('aldelay',el.getAttribute('data-v'));render()},
  qtab:function(el){S.qt=el.getAttribute('data-v');var y=window.scrollY;render();window.scrollTo(0,y)},
  qnew:function(){openQuickItem(S.qt==='Príjem'?'Príjem':'Výdavok',-1)},
  qedit:function(el){if(Date.now()-(S.qdrag||0)<400)return;openQuickItem(S.qt==='Príjem'?'Príjem':'Výdavok',+el.getAttribute('data-i'))},
  qauto:function(){var t=S.qt==='Príjem'?'Príjem':'Výdavok';confirmDlg({title:'Obnoviť automatický výber?',text:'Tvoj vlastný zoznam sa zmaže a výber sa znova zloží sám z najčastejších položiek.',ok:'Obnoviť',danger:true}).then(function(ok){if(ok)qSave(t,[])})},
  newcat:function(){openCat(S.catTab,null)},
  cattab:function(el){S.catTab=el.getAttribute('data-v');var y=window.scrollY;render();window.scrollTo(0,y)},
  bkreload:function(){reloadBackups()},
  bkall:function(){toggleBackups()},
  bkrestore:function(el){openRestore(el.getAttribute('data-v'),el.getAttribute('data-t'))},
  none:function(){},
  retry:function(){load()},
  logout:function(){lock('')}
};

export function initActions() {
  document.addEventListener('click',function(e){
    var el=e.target.closest('[data-a]');if(!el)return;var a=el.getAttribute('data-a');
    if(a==='rtoggle'||a==='none')return;
    if(ACT[a])ACT[a](el,e);
  });
  document.addEventListener('change',function(e){
    var t=e.target;
    if(t.matches('[data-aldelay]')){ls('aldelay',t.value);return}
    if(t.matches('[data-qs]')){ls('quickstart',t.checked?'1':'0');if(t.checked)saveCache({records:S.recs,categories:S.cats,quick:S.quick,rules:S.rules,caps:S.caps||[],settings:{hideBig:S.hideBig?'1':'0'},today:S.today,title:document.title});else dropCache();toast(t.checked?'Rýchly štart zapnutý':'Rýchly štart vypnutý');return}
    if(t.matches('[data-al]')){
      t.disabled=true;
      if(t.checked)alEnroll().then(function(){toast('Zámok appky zapnutý');render()}).catch(function(er){t.checked=false;t.disabled=false;toast('Zámok sa nepodarilo zapnúť. '+(er&&er.name==='NotAllowedError'?'Overenie bolo zrušené.':'Skontroluj, že máš v telefóne nastavený zámok obrazovky.'),{err:1})});
      else alVerify().then(function(){ls('alcred','');toast('Zámok appky vypnutý');render()}).catch(function(){t.checked=true;t.disabled=false;toast('Na vypnutie zámku treba overenie.',{err:1})});
      return;
    }
    if(t.matches('[data-big]')){
      S.hideBig=t.checked;ls('hideBig',S.hideBig?'1':'0');
      run('saveSetting',{key:'hideBig',value:S.hideBig?'1':'0'}).catch(function(){toast('Nastavenie sa nepodarilo uložiť do tabuľky, platí zatiaľ len v tomto zariadení.',{err:1})});
      return}
    if(t.matches('[data-a="rtoggle"]')){
      var r=S.rules.filter(function(x){return x.id===t.getAttribute('data-v')})[0];if(!r)return;
      var want=t.checked;saveRule(Object.assign({},r,{active:want,start:undefined})).catch(function(er){t.checked=!want;toast(errMsg(er),{err:1})});return}
    if(t.matches('[data-f="ccat"]')){S.chartCat=t.value;renderStats();return}
  });
  document.addEventListener('input',function(e){if(e.target.matches('[data-f="q"]')){S.flt.q=e.target.value;S.limit=100;drawList()}});
}
