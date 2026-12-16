import { getSess } from './api.js';
import { alDelay, alOn, alSupported } from './applock.js';
import { cacheOn } from './boot.js';
import { $, S, esc, ls } from './core.js';
import { ic } from './icons.js';
import { avatar } from './nav.js';
import { backupHtml, loadBackups } from './backup.js';

export function renderSettings(){
  var se=getSess(),nr=S.rules.filter(function(r){return r.active}).length,nc=S.cats.length;
  function row(tab,icon,t,sub){return '<div class="rl" role="button" tabindex="0" data-a="tab" data-v="'+tab+'"><span class="tile">'+ic(icon)+'</span><span class="rm">'+t+'</span><span class="rs">'+sub+'</span><span class="ra go">'+ic('chev')+'</span></div>'}
  $('#app').innerHTML='<div class="head"><div><h1>Nastavenia</h1></div></div>'+
   '<div class="tbl" style="margin-top:16px">'+row('rec','repeat','Pravidelné platby',nr?nr+' aktívnych':'Žiadne')+row('cat','tag','Kategórie',nc+' kategórií')+row('quick','bolt','Rýchly výber','Tlačidlá pri pridávaní záznamu')+'</div>'+
   '<h2 class="sech">Zobrazenie čísel</h2><div class="tbl"><div class="acc qs"><div class="qst"><b>Bez investícií a veľkých nákupov</b><span>Skryje z Prehľadu a Grafov výdavky v kategóriách označených „Mimo bežných výdavkov“. Platí na všetkých tvojich zariadeniach.</span></div><label class="switch"><input type="checkbox" data-big="1" aria-label="Bez investícií a veľkých nákupov"'+(S.hideBig?' checked':'')+'></label></div></div>'+
   '<h2 class="sech">Rýchly štart</h2><div class="tbl"><div class="acc qs"><div class="qst"><b>Otvoriť okamžite</b><span>Zapamätá si posledné údaje v tomto zariadení a ukáže ich hneď, kým sa načíta aktuálny stav. Po odhlásení sa vymažú.</span></div><label class="switch"><input type="checkbox" data-qs="1" aria-label="Rýchly štart"'+(cacheOn()?' checked':'')+'></label></div></div>'+
   '<h2 class="sech">Zabezpečenie</h2><div class="tbl"><div class="acc qs"><div class="qst"><b>Zámok appky</b><span>'+(alSupported()?'Pri otvorení vypýta odtlačok alebo zámku telefónu. Chráni pred tým, aby ti niekto otvoril appku na odomknutom telefóne.':'Tento prehliadač zámok nepodporuje.')+'</span></div><label class="switch"><input type="checkbox" data-al="1" aria-label="Zámok appky"'+(alOn()?' checked':'')+(alSupported()?'':' disabled')+'></label></div>'+
   (alOn()?'<div class="acc qs"><div class="qst"><b>Zamknúť</b><span>Po akej dobe mimo appky sa má zamknúť.</span></div><select class="inp" data-aldelay="1" aria-label="Zamknúť po">'+[['0','Hneď'],['60','Po 1 minúte'],['300','Po 5 minútach']].map(function(x){return '<option value="'+x[0]+'"'+(String(alDelay())===x[0]?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select></div>':'')+'</div>'+
   '<h2 class="sech">Vzhľad</h2><div class="seg" role="group" aria-label="Vzhľad">'+[['','Podľa systému'],['light','Svetlý'],['dark','Tmavý']].map(function(x){return '<button data-a="theme" data-v="'+x[0]+'" class="'+((ls('theme')||'')===x[0]?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div>'+
   backupHtml()+
   (se?'<h2 class="sech">Účet</h2><div class="tbl"><div class="acc"><div class="acc-w">'+avatar(se)+'<div><b>'+esc(se.name||se.email)+'</b><span>'+esc(se.email)+'</span></div></div><button class="btn ghost" data-a="logout">Odhlásiť sa</button></div></div>':'');
  loadBackups();
}
