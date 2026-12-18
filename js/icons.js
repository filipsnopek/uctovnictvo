import { GL } from './glyphs.js';

export var P={logout:'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',checks:'M4 5h16v14H4zM8 12.5l3 3 5-6',trendup:'M3 17l6-6 4 4 8-8M15 7h6v6',lock:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',pause:'M9 5v14M15 5v14',copy:'M9 9h10v10H9zM5 15V5h10',home:'M3 11l9-8 9 8M5 9.5V20h14V9.5M10 20v-6h4v6',plus:'M12 5v14M5 12h14',chart:'M5 20v-8M12 20V5M19 20v-12',list:'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
 gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
 chev:'M9 6l6 6-6 6',filter:'M3 5h18l-7 8v6l-4-2v-4L3 5z',grip:'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',bolt:'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
 eyeoff:'M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A9.8 9.8 0 0 1 12 5c5 0 8.5 4 9.5 7a13 13 0 0 1-2.6 3.8M6.1 6.1A13 13 0 0 0 2.5 12c1 3 4.5 7 9.5 7a9.6 9.6 0 0 0 4.1-.9',
 check:'M5 12.5l4.5 4.5L19 7.5',refresh:'M20 11a8 8 0 0 0-14.3-4.5M4 4v3.5h3.5M4 13a8 8 0 0 0 14.3 4.5M20 20v-3.5h-3.5',
 repeat:'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',edit:'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
 trash:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.5-4.5',
 close:'M6 6l12 12M18 6L6 18',up:'M12 19V5M5 12l7-7 7 7',down:'M12 5v14M19 12l-7 7-7-7',inbox:'M3 13l3-8h12l3 8M3 13v6h18v-6M3 13h5l1 3h6l1-3h5',tag:'M3 12V4h8l10 10-8 8L3 12zM7.5 8h.01',wifi:'M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01'};
export function ic(n){return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+P[n]+'"/></svg>'}
export var CI={
 cart:{e:['🛒'],g:'food',d:'<path d="M3 4h2.2l2.3 11h10.3l1.9-7.5H6"/><circle cx="9.5" cy="19.2" r="1.3"/><circle cx="16.8" cy="19.2" r="1.3"/>'},
 grocery:{e:['🧺'],g:'food',d:''},
 produce:{e:['🥕'],g:'food',d:''},
 dining:{e:['🍽️', '🍽'],g:'food',d:'<path d="M6 3v6a2 2 0 0 0 4 0V3M8 11v10M17 21V3c-2.4 1.4-3.5 4-3.5 7.2V14H17"/>'},
 coffee:{e:['☕'],g:'food',d:'<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9zM16 10h1.6a2.4 2.4 0 0 1 0 4.8H16M7.5 3v2.5M11 3v2.5"/>'},
 takeaway:{e:['🥡'],g:'food',d:''},
 fastfood:{e:['🍔'],g:'food',d:''},
 car:{e:['🚗'],g:'move',d:'<path d="M5 17H3.5v-5L5.6 7h12.8l2.1 5v5H19M5 12h14M9.2 17h5.6"/><circle cx="7.2" cy="17" r="2"/><circle cx="16.8" cy="17" r="2"/>'},
 fuel:{e:['⛽'],g:'move',d:'<path d="M4 21V5.5A2.5 2.5 0 0 1 6.5 3h5A2.5 2.5 0 0 1 14 5.5V21M3 21h12M14 9.5h2.3a1.7 1.7 0 0 1 1.7 1.7v4.1a1.5 1.5 0 0 0 3 0V8.5L18.5 6M6.5 8h5"/>'},
 ev:{e:['🔌'],g:'move',d:''},
 parking:{e:['🅿️'],g:'move',d:''},
 highway:{e:['🛣️'],g:'move',d:''},
 traffic:{e:['🚦'],g:'move',d:''},
 carwash:{e:['🧽'],g:'move',d:''},
 bus:{e:['🚌'],g:'move',d:'<path d="M5.5 3h13A1.5 1.5 0 0 1 20 4.5V17a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17V4.5A1.5 1.5 0 0 1 5.5 3zM4 11h16M7 18.5V21M17 18.5V21M7.5 14.8h.01M16.5 14.8h.01"/>'},
 train:{e:['🚆'],g:'move',d:''},
 taxi:{e:['🚕'],g:'move',d:''},
 bike:{e:['🚲'],g:'move',d:''},
 scooter:{e:['🛵'],g:'move',d:''},
 plane:{e:['✈️', '✈'],g:'move',d:'<path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>'},
 home:{e:['🏠'],g:'home',d:'<path d="M3 11.5L12 4l9 7.5M5.5 10v10.5h13V10M10 20.5v-6h4v6"/>'},
 sofa:{e:['🛋️'],g:'home',d:''},
 tool:{e:['🔧'],g:'home',d:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9l-3.8 3.8z"/>'},
 hammer:{e:['🔨'],g:'home',d:''},
 cleaning:{e:['🧹'],g:'home',d:''},
 trash:{e:['🗑️'],g:'home',d:''},
 tap:{e:['🚰'],g:'home',d:''},
 gas:{e:['🔥'],g:'home',d:''},
 energy:{e:['⚡'],g:'home',d:''},
 ac:{e:['❄️'],g:'home',d:''},
 bulb:{e:['💡'],g:'home',d:'<path d="M9.5 17.5h5M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>'},
 wifi:{e:['📶'],g:'home',d:'<path d="M2.5 9a15 15 0 0 1 19 0M5.5 12.5a10.5 10.5 0 0 1 13 0M8.6 16a6 6 0 0 1 6.8 0M12 19.5h.01"/>'},
 phone:{e:['📱'],g:'home',d:'<path d="M7.5 2.5h9a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1zM11 18h2"/>'},
 box:{e:['📦'],g:'other',d:'<path d="M21 8l-9-5-9 5v8l9 5 9-5V8zM3.3 7.7L12 12.6l8.7-4.9M12 12.6V21.5"/>'},
 shopbag:{e:['🛍️'],g:'other',d:''},
 handbag:{e:['👜'],g:'other',d:''},
 tag:{e:['🏷️', '🏷'],g:'other',d:'<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4zM7.5 7.5h.01"/>'},
 gift:{e:['🎁'],g:'other',d:'<path d="M20 11.5V21H4v-9.5M2.5 7.5h19v4h-19zM12 21V7.5M12 7.5H8a2.3 2.3 0 0 1 0-4.6C10.8 2.9 12 7.5 12 7.5zM12 7.5h4a2.3 2.3 0 0 0 0-4.6C13.2 2.9 12 7.5 12 7.5z"/>'},
 shirt:{e:['👕'],g:'other',d:'<path d="M8.5 3L3 5.6l1.6 4.2 3-.9V20h8.8V8.9l3 .9L21 5.6 15.5 3a3.6 3.6 0 0 1-7 0z"/>'},
 hanger:{e:['🧥'],g:'other',d:''},
 sneaker:{e:['👟'],g:'other',d:''},
 glasses:{e:['👓'],g:'other',d:''},
 ring:{e:['💍'],g:'other',d:''},
 lipstick:{e:['💄'],g:'other',d:''},
 perfume:{e:['🌸'],g:'other',d:''},
 spray:{e:['🧴'],g:'other',d:''},
 pill:{e:['💊'],g:'health',d:'<path d="M10.5 20.5l10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7zM8.5 8.5l7 7"/>'},
 heart:{e:['❤️', '💗'],g:'health',d:'<path d="M12 20.5s-8-4.8-8-11A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5c0 6.2-8 11-8 11z"/>'},
 stethoscope:{e:['🩺'],g:'health',d:''},
 firstaid:{e:['🚑'],g:'health',d:''},
 bandage:{e:['🩹'],g:'health',d:''},
 tooth:{e:['🦷'],g:'health',d:''},
 hair:{e:['💇'],g:'health',d:'<circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><path d="M20 4.5L8.2 15.6M20 19.5L8.2 8.4M12.5 12L9 12"/>'},
 hairdryer:{e:['💨'],g:'health',d:''},
 sunscreen:{e:['🌞'],g:'health',d:''},
 dumbbell:{e:['🏋️'],g:'health',d:''},
 running:{e:['🏃'],g:'health',d:''},
 ticket:{e:['🎟️', '🎟', '🎫'],g:'fun',d:'<path d="M3 9.2a2.8 2.8 0 0 0 0 5.6V18a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3.2a2.8 2.8 0 0 1 0-5.6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v3.2zM14.5 5v2M14.5 11v2M14.5 17v2"/>'},
 video:{e:['🎬'],g:'fun',d:''},
 gamepad:{e:['🎮'],g:'fun',d:''},
 headphones:{e:['🎧'],g:'fun',d:''},
 music:{e:['🎵'],g:'fun',d:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'},
 ball:{e:['⚽'],g:'fun',d:'<circle cx="12" cy="12" r="9"/><path d="M12 7.8l3.7 2.7-1.4 4.3H9.7l-1.4-4.3zM12 3v4.8M15.7 10.5L20.4 9M14.3 14.8l2.8 3.9M9.7 14.8l-2.8 3.9M8.3 10.5L3.6 9"/>'},
 book:{e:['📚', '📖'],g:'fun',d:'<path d="M4 19.5V5a2 2 0 0 1 2-2h13.5v14H6a2 2 0 0 0-2 2zM4 19.5A2 2 0 0 0 6 21.5h13.5V17M8.5 7.5h6"/>'},
 grad:{e:['🎓'],g:'fun',d:'<path d="M2 9l10-5 10 5-10 5zM6 11.2V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.8M22 9v6"/>'},
 baby:{e:['👶'],g:'health',d:'<circle cx="12" cy="12" r="9"/><path d="M9 14.5c.8 1 1.8 1.5 3 1.5s2.2-.5 3-1.5M9.2 10.5h.01M14.8 10.5h.01M12 3c-.2 1.6.8 2.6 2.2 2.8"/>'},
 paw:{e:['🐾'],g:'health',d:'<circle cx="5.5" cy="11" r="1.8"/><circle cx="9.5" cy="6" r="1.8"/><circle cx="14.5" cy="6" r="1.8"/><circle cx="18.5" cy="11" r="1.8"/><path d="M12 12c-3 0-6 3.2-6 5.6 0 1.8 1.6 2.4 3 2.4 1.2 0 2-.5 3-.5s1.8.5 3 .5c1.4 0 3-.6 3-2.4 0-2.4-3-5.6-6-5.6z"/>'},
 users:{e:['👨‍👩‍👧', '👪'],g:'health',d:'<circle cx="9" cy="8" r="3.2"/><path d="M2.8 20v-1.2a5 5 0 0 1 5-5h2.4a5 5 0 0 1 5 5V20M16 4.9a3.2 3.2 0 0 1 0 6.2M18.5 14.2a5 5 0 0 1 2.7 4.6V20"/>'},
 shield:{e:['🛡️', '🛡'],g:'other',d:'<path d="M12 21.5s8-3.8 8-9.7V5.2L12 2.5 4 5.2v6.6c0 5.9 8 9.7 8 9.7zM8.7 12l2.3 2.3 4.3-4.6"/>'},
 pin:{e:['📌'],g:'other',d:'<path d="M12 16.5V22M8.5 3h7l-1 6.2 3 3.3v1.5h-11v-1.5l3-3.3z"/>'},
 work:{e:['💼'],g:'money',d:'<path d="M3.5 8h17v12h-17zM8.5 8V5.5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1V8M3.5 13.5h17M11 13.5h2"/>'},
 coins:{e:['💰', '💵'],g:'money',d:'<circle cx="12" cy="12" r="9"/><path d="M14.7 9.2c-.4-1-1.4-1.6-2.7-1.6-1.5 0-2.6.8-2.6 2 0 2.9 5.2 1.4 5.2 4.1 0 1.2-1.1 2.1-2.6 2.1-1.2 0-2.3-.6-2.7-1.7M12 6v1.6M12 16.4V18"/>'},
 dollar:{e:['💲'],g:'money',d:''},
 euro:{e:['💶', '€'],g:'money',d:'<circle cx="12" cy="12" r="9"/><path d="M15.5 9a4 4 0 1 0 0 6M7.5 11h6M7.5 13.2h6"/>'},
 card:{e:['💳'],g:'money',d:''},
 safe:{e:['🔐'],g:'money',d:''},
 receipt:{e:['🧾'],g:'money',d:''},
 trend:{e:['📈'],g:'money',d:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'},
 trenddown:{e:['📉'],g:'money',d:'<path d="M3 7l6 6 4-4 8 8M15 17h6v-6"/>'},
 repeat:{e:['🔁', '🔄'],g:'money',d:'<path d="M17 3l3.5 3.5L17 10M3.5 11V9.5A3 3 0 0 1 6.5 6.5h14M7 21l-3.5-3.5L7 14M20.5 13v1.5a3 3 0 0 1-3 3h-14"/>'},
 back:{e:['↩️', '↩'],g:'money',d:'<path d="M9 14L4 9l5-5M4 9h9.5a6 6 0 0 1 0 12H10"/>'}
};
export var E2K={};
export function iconKey(v){return CI[v]?v:(E2K[v]||E2K[String(v||'').replace(/\uFE0F/g,'')]||null)}
function glyphSvg(k,vb){var g=GL[k];return '<svg class="ci" viewBox="'+vb+'" aria-hidden="true">'+(g?'<path d="'+g.d+'" fill="currentColor" fill-rule="evenodd" stroke="none"/>':CI[k].d)+'</svg>'}
/** Samotný symbol (bez dlaždice), napr. v čipoch. */
export function catIc(v){var k=iconKey(v)||'pin';return glyphSvg(k,GL[k]?'4 4 16 16':'0 0 24 24')}
/** Symbol na celú dlaždicu (viewBox celého kruhu) a jej farba. */
export function tileGlyph(k){return glyphSvg(k,'0 0 24 24')}
export function tileHue(k){var g=GL[k];return g?'--h:'+g.c:''}
/** Farebná dlaždica s ikonou kategórie. */
export function tileH(v,hue){var k=iconKey(v),kk=k||'pin',g=GL[kk],hk=hue?(iconKey(hue)||kk):kk,hg=GL[hk];return '<span class="tile hue-'+(CI[hk]?CI[hk].g:'other')+'"'+(hg?' style="--h:'+hg.c+'"':'')+'>'+glyphSvg(kk,'0 0 24 24')+'</span>'}
export function iconTxt(v){var k=iconKey(v);return k?CI[k].e[0]:(v||'📌')}

export function initIcons() {
  Object.keys(CI).forEach(function(k){CI[k].e.forEach(function(e){E2K[e]=k})});
}
