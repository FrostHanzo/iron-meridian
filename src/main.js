// starts the game; build.py bundles this and everything it uses into game.js
import * as g from './js/game.js';
window.game = g;
const fail = e => { console.error(e); document.getElementById('lblurb').textContent = 'The game could not start: ' + (e && e.message || e) + '. A computer with WebGL turned on is needed.'; };
g.boot().catch(fail);
