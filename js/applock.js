import { getSess, lock } from './api.js';
import { $, ls } from './core.js';
import { ic } from './icons.js';

export var AL={busy:false,at:0};
export function alOn(){return !!ls('alcred')}
export function alDelay(){var d=ls('aldelay');return d==null||d===''?60:+d}
export function alSupported(){return !!(window.PublicKeyCredential&&navigator.credentials&&window.isSecureContext&&window.crypto)}
export function alB64(buf){return btoa(String.fromCharCode.apply(null,new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
export function alUn(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
export function alRnd(n){var u=new Uint8Array(n);crypto.getRandomValues(u);return u}
export function alWrap(p){AL.busy=true;return p.then(function(x){AL.busy=false;AL.at=0;return x},function(e){AL.busy=false;throw e})}
export function alEnroll(){
  return alWrap(navigator.credentials.create({publicKey:{challenge:alRnd(32),rp:{name:'Domáce účtovníctvo'},user:{id:alRnd(16),name:'ucet',displayName:'Účtovníctvo'},
    pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
    authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000}}).then(function(c){ls('alcred',alB64(c.rawId))}));
}
export function alVerify(){
  return alWrap(navigator.credentials.get({publicKey:{challenge:alRnd(32),allowCredentials:[{type:'public-key',id:alUn(ls('alcred')),transports:['internal']}],userVerification:'required',timeout:60000}}));
}
export function alHide(){var e=document.getElementById('alscr');if(e)e.remove()}
export function alShow(){
  if(!alOn()||document.getElementById('alscr'))return;
  var el=document.createElement('div');el.id='alscr';el.className='alscr';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Appka je zamknutá');
  el.innerHTML='<div class="alin"><div class="alic">'+ic('lock')+'</div><h2>Appka je zamknutá</h2><p>Odomkni ju odtlačkom prsta alebo zámkou telefónu.</p><div class="err" id="alerr" role="alert"></div><button type="button" class="btn primary lg" id="algo">Odomknúť</button><button type="button" class="lnk act" id="alout">Odhlásiť sa</button></div>';
  document.body.appendChild(el);
  function go(){
    if(AL.busy)return;
    alVerify().then(function(){alHide()}).catch(function(er){var m=$('#alerr');if(m)m.textContent=er&&er.name==='NotAllowedError'?'Overenie sa nepodarilo alebo bolo zrušené.':'Odomknutie sa nepodarilo. Skús znova.'});
  }
  $('#algo').onclick=go;$('#alout').onclick=function(){lock('')};
  setTimeout(go,150);
}

export function initApplock() {
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){if(!AL.busy)AL.at=Date.now();return}
    if(AL.busy||!AL.at||!alOn()||!getSess())return;
    if((Date.now()-AL.at)/1000>=alDelay())alShow();
  });
}
