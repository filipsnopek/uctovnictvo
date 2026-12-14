/* Bezpečné skladanie HTML: hodnoty vložené do šablóny sa predvolene escapujú,
   hotové kúsky HTML treba výslovne označiť cez raw(). Výsledok sa dá spájať ako obyčajný text. */
import { esc } from './core.js';

function Safe(s){this.html=s}
Safe.prototype.toString=function(){return this.html};

/** Označí text ako hotové HTML (ikony, výsledky iných šablón), ktoré sa už neescapuje. */
export function raw(s){return new Safe(s==null?'':String(s))}

function part(v){
  if(v instanceof Safe)return v.html;
  if(Array.isArray(v))return v.map(part).join('');
  if(v===false||v==null)return '';
  return esc(v);
}

/** Šablóna: h`<b>${text}</b>${raw(ikona)}`. Polia sa spoja, false/null/undefined sa vynechajú. */
export function h(strings){
  var out=strings[0];
  for(var i=1;i<arguments.length;i++)out+=part(arguments[i])+strings[i];
  return new Safe(out);
}
