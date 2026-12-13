import { ACT } from './actions.js';
import { selUpdate } from './bulk.js';
import { $, $$, S, esc, isDesk } from './core.js';
import { ic } from './icons.js';

export function openModal(title,build,o){
  o=o||{};var el=document.createElement('div');el.className='ov'+(o.small?' center':'');
  el.innerHTML='<div class="modal" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="mh"><h3>'+esc(title)+'</h3><button class="ibtn" data-x="1" aria-label="Zavrieť">'+ic('close')+'</button></div><div class="mb"></div></div>';
  $('#layer').appendChild(el);document.body.style.overflow='hidden';
  var prev=document.activeElement;
  function close(){if(!el.parentNode)return;el.remove();if(o.onClose)o.onClose();if(!$('#layer .ov'))document.body.style.overflow='';if(prev&&prev.focus&&document.contains(prev))try{prev.focus()}catch(e){}}
  var t0=Date.now();el.addEventListener('mousedown',function(e){if(o.guard&&Date.now()-t0<o.guard)return;if(e.target===el)close()});
  $('[data-x]',el).onclick=close;
  build($('.mb',el),close);
  var f=$('input:not([type=checkbox]),button.btn',$('.mb',el));if(f&&!o.small&&isDesk())f.focus();
  return close;
}
export function confirmDlg(o){
  return new Promise(function(res){
    var done=false;
    openModal(o.title,function(root,close){
      root.innerHTML=(o.html||'<p>'+esc(o.text)+'</p>')+'<div class="acts"><button class="btn ghost" data-k="0">Zrušiť</button><button class="btn '+(o.danger?'dangerfill':'primary')+'" data-k="1">'+esc(o.ok)+'</button></div>';
      root.addEventListener('click',function(e){var b=e.target.closest('[data-k]');if(!b)return;done=true;close();res(b.getAttribute('data-k')==='1')});
      $('[data-k="1"]',root).focus();
    },{small:true,onClose:function(){if(!done)res(false)}});
  });
}
export var tt;
export function toast(msg,o){
  o=o||{};var el=document.createElement('div');el.className='toast'+(o.err?' err':'');
  el.innerHTML='<span>'+esc(msg)+'</span>'+(o.undo?'<button>Vrátiť späť</button>':'');
  var box=$('#toasts');box.innerHTML='';box.appendChild(el);clearTimeout(tt);
  var b=$('button',el);if(b)b.onclick=function(){el.remove();o.undo()};
  tt=setTimeout(function(){el.remove()},o.err?6000:5000);
}

export function initDialogs() {
  document.addEventListener('keydown',function(e){
    var tag=(e.target.tagName||'').toLowerCase(),typing=tag==='input'||tag==='select'||tag==='textarea';
    if(e.key==='Escape'){var o=$$('#layer .ov').pop();if(o){o.querySelector('[data-x]').click();return}}
    if(e.key==='Escape'&&S.selOn&&!$('#layer .ov')){S.selOn=false;S.sel={};selUpdate();return}
    if(typing||e.metaKey||e.ctrlKey||e.altKey||$('#layer .ov'))return;
    if(e.key==='n'||e.key==='N'){e.preventDefault();ACT.add()}
    if(e.key==='/'){var s=$('[data-f="q"]');if(s){e.preventDefault();s.focus()}}
    if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role=button][data-a]')){e.preventDefault();e.target.click()}
  });
}
