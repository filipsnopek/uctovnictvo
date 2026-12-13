import { boot, getData, syncBar } from './boot.js';
import { $, S, buzz, errMsg } from './core.js';
import { toast } from './dialogs.js';
import { openEdit } from './form.js';
import { ic } from './icons.js';
import { askDelete, rowMenu } from './records.js';



export function initGestures() {
  (function(){
    var st=null,blockUntil=0,TH=84,lp=null,lpTouch=false;
    function reset(row,animate){
      if(!row)return;row.classList.remove('swp','sl','sr','hit');row.style.transform='';row.style.removeProperty('--sw');
    }
    document.addEventListener('pointerdown',function(e){
      if(e.pointerType!=='touch')return;
      var row=e.target.closest('.tx');if(!row||row.closest('#layer')||e.target.closest('button'))return;if(S.selOn&&row.closest('#lst'))return;
      st={row:row,x:e.clientX,y:e.clientY,id:e.pointerId,on:false,dx:0,hit:false};
      clearTimeout(lp);var rid=row.getAttribute('data-v');
      lp=setTimeout(function(){if(!st||st.on||st.row!==row)return;st=null;blockUntil=Date.now()+350;buzz(22);rowMenu(rid)},480);
    });
    document.addEventListener('contextmenu',function(e){if(e.target.closest&&e.target.closest('.tx')&&lpTouch)e.preventDefault()});
    document.addEventListener('pointerdown',function(e){lpTouch=e.pointerType==='touch'},true);
    document.addEventListener('pointermove',function(e){
      if(!st||e.pointerId!==st.id)return;
      var dx=e.clientX-st.x,dy=e.clientY-st.y;
      if(Math.abs(dx)>8||Math.abs(dy)>8)clearTimeout(lp);
      if(!st.on){
        if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){st=null;return}
        if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.4){st.on=true;st.row.classList.add('swp');try{st.row.setPointerCapture(e.pointerId)}catch(_){}}
        else return;
      }
      var d=Math.max(-190,Math.min(190,dx));st.dx=d;
      st.row.style.transform='translateX('+d+'px)';st.row.style.setProperty('--sw',Math.abs(d)+'px');
      st.row.classList.toggle('sl',d<0);st.row.classList.toggle('sr',d>0);
      var hit=Math.abs(d)>=TH;if(hit!==st.hit){st.hit=hit;st.row.classList.toggle('hit',hit);if(hit)buzz(12)}
    });
    function end(e,cancel){
      clearTimeout(lp);if(!st||e.pointerId!==st.id)return;var s0=st;st=null;
      if(!s0.on)return;
      blockUntil=Date.now()+400;
      var id=s0.row.getAttribute('data-v'),row=s0.row;
      if(!cancel&&s0.hit&&s0.dx<0){
        reset(row);askDelete(id);return;
      }
      reset(row);
      if(!cancel&&s0.hit&&s0.dx>0)openEdit(id);
    }
    document.addEventListener('pointerup',function(e){end(e,false)});
    document.addEventListener('pointercancel',function(e){end(e,true)});
    document.addEventListener('click',function(e){if(Date.now()<blockUntil){e.stopPropagation();e.preventDefault()}},true);
  
    /* obnovenie ťahom nadol */
    var y0=null,x0=0,pull=0,busy=false,ptr=null;
    function ptrEl(){if(!ptr){ptr=document.createElement('div');ptr.id='ptr';ptr.innerHTML=ic('refresh');document.body.appendChild(ptr)}return ptr}
    function canPull(t){return S.loaded&&$('#login').hidden&&!$('#layer .ov')&&window.scrollY<=0&&!t.closest('.csel,input,textarea,select,[data-grip]')}
    document.addEventListener('touchstart',function(e){
      if(busy||e.touches.length!==1||!canPull(e.target)){y0=null;return}
      y0=e.touches[0].clientY;x0=e.touches[0].clientX;pull=0;
    },{passive:true});
    document.addEventListener('touchmove',function(e){
      if(y0==null||busy)return;
      var dy=e.touches[0].clientY-y0,dx=e.touches[0].clientX-x0;
      if(dy<=0||Math.abs(dx)>dy||st&&st.on){pull=0;if(ptr)ptr.style.opacity=0;return}
      if(window.scrollY>0){y0=null;return}
      pull=Math.min(dy*.5,88);var p=ptrEl();
      p.style.opacity=Math.min(1,pull/50);p.style.transform='translate(-50%,'+(pull-44)+'px) rotate('+(pull*4)+'deg)';
      p.classList.toggle('rdy',pull>=64);
    },{passive:true});
    document.addEventListener('touchend',function(){
      if(y0==null)return;y0=null;var p=ptr;if(!p)return;
      if(pull>=64&&!busy){
        busy=true;buzz(10);p.classList.add('spin');p.style.opacity=1;p.style.transform='translate(-50%,28px)';
        syncBar(true);
        var done=function(){busy=false;syncBar(false);p.classList.remove('spin','rdy');p.style.opacity=0;p.style.transform='translate(-50%,-44px)'};
        getData().then(function(d){done();boot(d)}).catch(function(er){done();if(!(er&&er.auth))toast('Obnovenie sa nepodarilo. '+errMsg(er),{err:1})});
      }else{p.classList.remove('rdy');p.style.opacity=0;p.style.transform='translate(-50%,-44px)'}
      pull=0;
    },{passive:true});
    document.addEventListener('touchcancel',function(){y0=null;if(ptr&&!busy){ptr.style.opacity=0}},{passive:true});
  })();
}
