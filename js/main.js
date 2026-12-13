import { getSess, showLogin } from './api.js';
import { alOn, alShow } from './applock.js';
import { load } from './boot.js';
import { initIcons } from './icons.js';
import { initCatpick } from './catpick.js';
import { initDialogs } from './dialogs.js';
import { initNav } from './nav.js';
import { initStats } from './stats.js';
import { initQuick } from './quick.js';
import { initActions } from './actions.js';
import { initGestures } from './gestures.js';
import { initApplock } from './applock.js';

initIcons();
initCatpick();
initDialogs();
initNav();
initStats();
initQuick();
initActions();
initGestures();
initApplock();

if(alOn()&&getSess())alShow();
if(getSess())load();else showLogin();
