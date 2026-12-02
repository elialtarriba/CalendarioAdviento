// (V24.2) ⭐ MARCADOR DE NAVIDAD — para TODOS (galletas, árboles y gnomos). No tiene nada que ver con el marcador 🍄 de los gnomos.
// · Cada vez que alguien ACABA un juego (los que elige la administradora): la 1.ª vez +2; las siguientes +1,
//   como mucho 5 veces al día por juego. Dulce Navidad cuenta al pasar los 5 niveles.
// · Cada persona guarda lo suyo en pts/{uid} { uid, name, fig, total, games:{id:{n,d,dn}}, hist:[{g,p,at}], at }.
// · Todos ven el top 5 (y su puesto); la administradora ve la clasificación entera.
// · El 1 de diciembre todo empieza de 0 (lo de antes era de prueba).
import { el, popup, toast, confetti } from './fx.js';
import { store } from './store.js';
import { chime } from './sound.js';
import { getLang } from './i18n.js';
import { S, figure } from './app.js';

const L = (es, ca, en) => ({ es, ca, en })[getLang()] ?? es;
const FIRST = 2, AGAIN = 1, MAX_DAY = 5, HIST = 120;
const FIG = { galleta: 'galleta.png', arbol: 'arbol.png', gnomo: 'gnomo.png' };
// juegos que pueden dar puntos (id → nombre). Los días se refieren a la casilla.
export const PGAMES = [
  ['d1', 1, () => L('Los gorros', 'Els barrets', 'The hats')],
  ['d2', 2, () => L('El duende de los regalos (Mediano o Difícil)', 'El follet dels regals (Mitjà o Difícil)', 'The present elf (Medium or Hard)')],
  ['d3', 3, () => L('Sudoku', 'Sudoku', 'Sudoku')],
  ['d4', 4, () => L('Los renos', 'Els rens', 'The reindeer')],
  ['d5', 5, () => L('Desafío de colores', 'Desafiament de colors', 'Colour challenge')],
  ['d6', 6, () => L('Las diferencias', 'Les diferències', 'Spot the difference')],
  ['d7', 7, () => L('Puzle del tren', 'Trencaclosques del tren', 'Train puzzle')],
  ['d8', 8, () => L('Decora el árbol', 'Decora l’arbre', 'Decorate the tree')],
  ['candy8', 8, () => L('Dulce Navidad', 'Dolç Nadal', 'Sweet Christmas')],
  ['d9', 9, () => L('Papá Noel dice', 'El Pare Noel diu', 'Santa says')],
  ['d10', 10, () => L('La oca de Navidad', 'L’oca de Nadal', 'The Christmas goose game')],
  ['d11', 11, () => L('El laberinto', 'El laberint', 'The maze')],
  ['d12', 12, () => L('El parchís de Navidad (en línea)', 'El parxís de Nadal (en línia)', 'Christmas ludo (online)')],
  ['c4', 1, () => L('El 4 en raya (1.ª partida)', 'El 4 en ratlla (1a partida)', 'Connect 4 (first game)')],
  ['d13', 13, () => L('El solitario de Navidad', 'El solitari de Nadal', 'Christmas solitaire')],
  ['d14', 14, () => L('Atrapa los regalos', 'Atrapa els regals', 'Catch the presents')],
  ['d15', 15, () => L('Ordena las bolas', 'Ordena les boles', 'Sort the baubles')],
  ['d16', 16, () => L('Los marcianitos de Navidad (100 puntos)', 'Els marcianets de Nadal (100 punts)', 'Christmas space invaders (100 points)')],
  ['d17', 17, () => L('Tres en raya', 'Tres en ratlla', 'Noughts and crosses')],
  ['d18', 18, () => L('Puzle de Papá Noel', 'Trencaclosques del Pare Noel', 'Santa puzzle')],
  ['d19', 19, () => L('Código secreto', 'Codi secret', 'Secret code')],
  ['d21', 21, () => L('Puzle deslizante', 'Trencaclosques lliscant', 'Sliding puzzle')],
  ['d22', 22, () => L('Sopa de letras', 'Sopa de lletres', 'Word search')],
  ['d23', 23, () => L('Crucigrama', 'Mots encreuats', 'Crossword')],
].map(([id, day, name]) => ({ id, day, name }));
export const pgName = id => PGAMES.find(g => g.id === id)?.name() || id;
// (V29.6) lo que pone en el historial: el juego, o el ajuste a mano de la administradora (con su motivo)
const hName = h => h.g === 'adm' ? '✋ ' + L('Mamá Noel', 'Mare Noel', 'Mrs Claus') + (h.why ? ': ' + h.why : '') : pgName(h.g);
export const pgOn = id => !!PGAMES.find(g => g.id === id) && !(S.config?.ptsOff || {})[id];

const decStartMs = () => Date.UTC(S.config?.year || new Date().getFullYear(), 11, 1, -1);
// (V25.1) el marcador se cierra el 24 de diciembre a las 23:59 (hora de España): después ya no se suman puntos
export const ptsEndMs = () => Date.UTC(S.config?.year || new Date().getFullYear(), 11, 24, 22, 59);
export const ptsClosed = () => Date.now() >= ptsEndMs();
const madridDay = (t = Date.now()) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
const ok = x => x && !x.__denied;
// lo de antes del 1 de diciembre no cuenta a partir de ese día
const fresh = d => ok(d) && !(Date.now() >= decStartMs() && (d.at || 0) < decStartMs()) ? d : null;
const myName = () => (S.profile?.who || S.profile?.name || '—').trim();
// (V29.8) en diciembre, cada juego solo suma el día de SU casilla (los días pasados se pueden jugar, pero ya no suman)
const gameDay = id => PGAMES.find(g => g.id === id)?.day || 0;
const inDec = () => madridDay().startsWith(`${S.config?.year || new Date().getFullYear()}-12-`);
const dayOk = id => !inDec() || +madridDay().slice(8, 10) === gameDay(id);
const pastMsg = () => toast('📅 ' + L('Este juego es de un día que ya ha pasado: puedes jugar, pero ya no suma puntos.', 'Aquest joc és d’un dia que ja ha passat: pots jugar, però ja no suma punts.', 'This game is from a day that has passed: you can play, but it no longer scores.'), 4500);
// (V29.8) máximo de puntos al día por persona (lo pone la administradora; 10 si no ha puesto nada)
export const dayCap = () => { const v = +(S.config?.ptsDayMax); return v > 0 ? v : 10; };
const earnedToday = d => { const t = madridDay(); return (d?.hist || []).filter(h => h.g !== 'adm' && h.p > 0 && madridDay(h.at) === t).reduce((a, h) => a + h.p, 0); };
const capMsg = () => toast('🛑 ' + L(`Hoy ya has sumado el máximo de ${dayCap()} puntos. ¡Puedes seguir jugando, y mañana más!`, `Avui ja has sumat el màxim de ${dayCap()} punts. Pots continuar jugant, i demà més!`, `You've reached today's maximum of ${dayCap()} points. Keep playing, more tomorrow!`), 4500);

let MINE = null;
async function loadMine() {
  if (!S.user) return null;
  const d = fresh(await store.gDoc('pts', S.user.uid).catch(() => null));
  MINE = d || { uid: S.user.uid, total: 0, games: {}, hist: [], at: 0 };
  return MINE;
}
export async function loadAllPts() {
  const all = (await store.gList('pts').catch(() => [])).map(fresh).filter(Boolean).filter(d => (d.total || 0) > 0);
  all.sort((a, b) => (b.total || 0) - (a.total || 0) || (a.at || 0) - (b.at || 0));
  return all;
}

// ---- ¡juego acabado! (lo llaman las casillas y Dulce Navidad)
export async function awardGame(id) {
  if (!S.user || !pgOn(id)) return 0;
  if (ptsClosed()) { toast('🏁 ' + L('El Marcador de Navidad ya está cerrado (24 de diciembre a las 23:59).', 'El Marcador de Nadal ja està tancat (24 de desembre a les 23:59).', 'The Christmas scoreboard is closed (24 December at 23:59).'), 4000); return 0; }
  if (!dayOk(id)) { pastMsg(); return 0; }
  const d = await loadMine(); if (!d) return 0;
  const room = dayCap() - earnedToday(d);
  if (room <= 0) { capMsg(); return 0; }
  const g = { n: 0, d: '', dn: 0, ...(d.games?.[id] || {}) }, today = madridDay();
  let p;
  if (!g.n) p = FIRST;
  else {
    if (g.d !== today) { g.d = today; g.dn = 0; }
    if (g.dn >= MAX_DAY) { toast('⭐ ' + L(`Hoy ya has sumado ${MAX_DAY} veces con este juego. ¡Mañana más!`, `Avui ja has sumat ${MAX_DAY} cops amb aquest joc. Demà més!`, `You've already scored ${MAX_DAY} times with this game today. More tomorrow!`), 4000); return 0; }
    g.dn++; p = AGAIN;
  }
  p = Math.min(p, room); // (V29.8) sin pasar del máximo del día
  g.n++;
  const now = Date.now();
  const next = { uid: S.user.uid, name: myName(), fig: figure(), total: (d.total || 0) + p, games: { ...(d.games || {}), [id]: g },
    hist: [{ g: id, p, at: now }, ...(d.hist || [])].slice(0, HIST), at: now };
  try { await store.gPut('pts', S.user.uid, next); MINE = next; } catch (e) { console.warn(e); return 0; }
  celebrate(id, p, next.total);
  paintPtsBars();
  return p;
}
// (V28) solo la primera vez (el 4 en raya): +2 y ya está
export async function awardOnce(id) {
  if (!S.user || !pgOn(id)) return 0;
  const d = await loadMine(); if (!d || d.games?.[id]?.n) return 0;
  return awardGame(id);
}
// (V26.3) cuántos puntos daría ahora acabar este juego (para explicarlo en pantalla): { on, p, left }
export async function nextAward(id) {
  if (!S.user || !pgOn(id) || ptsClosed() || !dayOk(id)) return { on: false, p: 0, left: 0 };
  const d = await loadMine(); const g = { n: 0, d: '', dn: 0, ...(d?.games?.[id] || {}) };
  const room = Math.max(0, dayCap() - earnedToday(d));
  if (!g.n) return { on: true, p: Math.min(FIRST, room), left: MAX_DAY };
  const used = g.d === madridDay() ? g.dn : 0;
  return { on: true, p: used >= MAX_DAY ? 0 : Math.min(AGAIN, room), left: Math.max(0, MAX_DAY - used) };
}
// (V25.3) perder (la oca contra la máquina): −1, como mucho una vez al día por juego; nunca por debajo de 0
export async function penaltyGame(id) {
  if (!S.user || !pgOn(id) || ptsClosed() || !dayOk(id)) return 0;
  const d = await loadMine(); if (!d) return 0;
  const g = { n: 0, d: '', dn: 0, ...(d.games?.[id] || {}) }, today = madridDay();
  if (g.pd === today || !(d.total > 0)) return 0;
  g.pd = today;
  const now = Date.now();
  const next = { uid: S.user.uid, name: myName(), fig: figure(), total: d.total - 1, games: { ...(d.games || {}), [id]: g },
    hist: [{ g: id, p: -1, at: now }, ...(d.hist || [])].slice(0, HIST), at: now };
  try { await store.gPut('pts', S.user.uid, next); MINE = next; paintPtsBars(); return 1; } catch (e) { console.warn(e); return 0; }
}
// (V26) parchís en línea: puntos según el puesto (con 4 jugadores: 4, 3, 2 y 1). Cuenta como mucho 5 partidas al día.
export async function awardPlace(id, p) {
  if (!S.user || !pgOn(id) || !(p > 0)) return 0;
  if (ptsClosed()) { toast('🏁 ' + L('El Marcador de Navidad ya está cerrado (24 de diciembre a las 23:59).', 'El Marcador de Nadal ja està tancat (24 de desembre a les 23:59).', 'The Christmas scoreboard is closed (24 December at 23:59).'), 4000); return 0; }
  if (!dayOk(id)) { pastMsg(); return 0; }
  const d = await loadMine(); if (!d) return 0;
  const room = dayCap() - earnedToday(d);
  if (room <= 0) { capMsg(); return 0; }
  const g = { n: 0, d: '', dn: 0, ...(d.games?.[id] || {}) }, today = madridDay();
  if (g.d !== today) { g.d = today; g.dn = 0; }
  if (g.dn >= MAX_DAY) { toast('⭐ ' + L(`Hoy ya has sumado ${MAX_DAY} veces con este juego. ¡Mañana más!`, `Avui ja has sumat ${MAX_DAY} cops amb aquest joc. Demà més!`, `You've already scored ${MAX_DAY} times with this game today. More tomorrow!`), 4000); return 0; }
  g.dn++; g.n++; p = Math.min(4, Math.round(p), room);
  const now = Date.now();
  const next = { uid: S.user.uid, name: myName(), fig: figure(), total: (d.total || 0) + p, games: { ...(d.games || {}), [id]: g },
    hist: [{ g: id, p, at: now }, ...(d.hist || [])].slice(0, HIST), at: now };
  try { await store.gPut('pts', S.user.uid, next); MINE = next; } catch (e) { console.warn(e); return 0; }
  celebrate(id, p, next.total); paintPtsBars();
  return p;
}
// (V26) abandonar una partida en línea (o no acabarla): −1 cada vez; nunca por debajo de 0
export async function penaltyAbandon(id) {
  if (!S.user || !pgOn(id) || ptsClosed() || !dayOk(id)) return 0;
  const d = await loadMine(); if (!d || !(d.total > 0)) return 0;
  const now = Date.now();
  const next = { uid: S.user.uid, name: myName(), fig: figure(), total: d.total - 1, games: { ...(d.games || {}) },
    hist: [{ g: id, p: -1, at: now }, ...(d.hist || [])].slice(0, HIST), at: now };
  try { await store.gPut('pts', S.user.uid, next); MINE = next; paintPtsBars(); return 1; } catch (e) { console.warn(e); return 0; }
}
function celebrate(id, p, total) {
  try { chime(); } catch {}
  const b = el('div', { class: 'pt-pop' }, el('div', { class: 'pt-pop-star' }, '⭐'), el('b', {}, '+' + p),
    el('span', {}, L('Marcador de Navidad', 'Marcador de Nadal', 'Christmas scoreboard')), el('small', {}, `${pgName(id)} · ${total} ${L('puntos', 'punts', 'points')}`));
  document.body.append(b); setTimeout(() => b.classList.add('out'), 2600); setTimeout(() => b.remove(), 3200);
}

// ---- botón con el nombre de cada uno (en la portada)
const bars = new Set();
export function ptsBar() {
  const b = el('button', { type: 'button', class: 'pt-bar no-delay', onclick: () => openPoints() });
  bars.add(b); paintBar(b);
  if (!MINE) loadMine().then(() => paintPtsBars()).catch(() => {});
  return b;
}
function paintBar(b) {
  b.replaceChildren(el('span', { class: 'pt-bar-star' }, '⭐'),
    el('span', { class: 'pt-bar-txt' }, el('small', {}, L('Marcador de Navidad', 'Marcador de Nadal', 'Christmas scoreboard')), el('b', { class: 'pt-name' }, myName())),
    el('span', { class: 'pt-bar-num' }, el('b', {}, String(MINE?.total || 0)), el('small', {}, L('puntos', 'punts', 'points'))));
}
export function paintPtsBars() { bars.forEach(b => { if (!b.isConnected) bars.delete(b); else paintBar(b); }); }

// ---- el marcador: mi tarjeta, el top 5 y mi historial
const when = t => new Date(t).toLocaleString(getLang() === 'en' ? 'en-GB' : getLang() === 'ca' ? 'ca-ES' : 'es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const MEDAL = ['🥇', '🥈', '🥉'];
export async function openPoints() {
  const [me, all] = await Promise.all([loadMine(), loadAllPts()]);
  paintPtsBars();
  // (V29.7) empatados = mismo puesto, sin saltar números (1, 1, 1, 2, 2, 3…); se ven todos los que están dentro de los 5 primeros puestos y, al desplegar, hasta el 10.º
  const place = d => 1 + new Set(all.map(x => x.total || 0).filter(t => t > (d.total || 0))).size;
  const meD = all.find(d => d.uid === S.user?.uid);
  const pos = meD ? place(meD) : 0;
  const row = d => { const k = place(d); return el('div', { class: 'pt-row' + (k <= 3 ? ' p' + k : '') + (d.uid === S.user?.uid ? ' me' : '') },
    el('span', { class: 'pt-medal' }, MEDAL[k - 1] || String(k)), el('img', { src: FIG[d.fig] || FIG.galleta, alt: '' }),
    el('b', { class: 'pt-name' }, d.name || '—'), el('span', { class: 'pt-num' }, String(d.total || 0))); };
  const first = all.filter(d => place(d) <= 5), more = all.filter(d => place(d) > 5 && place(d) <= 10);
  const top = [...first, ...more];
  const moreBox = el('div', { class: 'pt-list pt-more', style: 'display:none' }, ...more.map(row));
  const lbl = (o) => o ? '▲ ' + L('Ver solo los 5 primeros puestos', 'Veure només els 5 primers llocs', 'Show only the top 5 places') : '▼ ' + L('Ver hasta el 10.º puesto', 'Veure fins al 10è lloc', 'Show up to 10th place');
  const moreBtn = more.length ? el('button', { type: 'button', class: 'btn btn-ghost pt-more-btn no-delay', onclick: () => {
    const open = moreBox.style.display === 'none'; moreBox.style.display = open ? '' : 'none'; moreBtn.textContent = lbl(open);
  } }, lbl(false)) : null;
  const cheer = all.some(d => place(d) > 10) ? el('p', { class: 'pt-cheer' }, '💪 ' + L('¡Los que faltan se tienen que esforzar más! 😉', 'Els que falten s’han d’esforçar més! 😉', 'Everyone else needs to try harder! 😉')) : null;
  const podium = top.length ? el('div', { class: 'pt-list' }, ...first.map(row))
    : el('p', { class: 'pt-empty' }, L('Todavía nadie tiene puntos. ¡Sé el primero!', 'Encara ningú no té punts. Sigues el primer!', 'Nobody has points yet. Be the first!'));
  const mine = pos > 10 ? el('div', { class: 'pt-list pt-mine' }, el('small', {}, '…'), row(meD)) : null;
  const hist = (me?.hist || []);
  const box = el('div', { class: 'pt-box' },
    el('div', { class: 'pt-head' }, el('div', { class: 'pt-head-star' }, '⭐'),
      el('h2', {}, L('Marcador de Navidad', 'Marcador de Nadal', 'Christmas scoreboard')),
      ptsClosed() ? el('p', { class: 'pt-closed' }, '🏁 ' + L('¡Cerrado! Clasificación final', 'Tancat! Classificació final', 'Closed! Final ranking')) : null,
      el('p', { class: 'pt-rule' }, L('Acaba juegos y suma: la 1.ª vez ', 'Acaba jocs i suma: la 1a vegada ', 'Finish games and score: 1st time '), el('b', {}, '+2'),
        L(' · cada vez más ', ' · cada cop més ', ' · each time after '), el('b', {}, '+1'), L(` (hasta ${MAX_DAY} al día por juego) · solo el día de su casilla · máximo ${dayCap()} puntos al día · hasta el 24 de diciembre a las 23:59`, ` (fins a ${MAX_DAY} al dia per joc) · només el dia de la seva casella · màxim ${dayCap()} punts al dia · fins al 24 de desembre a les 23:59`, ` (up to ${MAX_DAY} a day per game) · only on its own day · max ${dayCap()} points a day · until 24 December at 23:59`))),
    el('div', { class: 'pt-me' }, el('img', { src: FIG[figure()] || FIG.galleta, alt: '' }),
      el('div', {}, el('b', { class: 'pt-name' }, myName()), el('small', {}, pos ? L(`Vas ${pos}.º`, `Vas ${pos}è`, `You are #${pos}`) : L('Aún sin puntos', 'Encara sense punts', 'No points yet'))),
      el('div', { class: 'pt-me-num' }, el('b', {}, String(me?.total || 0)), el('small', {}, L('puntos', 'punts', 'points')))),
    el('h3', {}, '🏆 ' + (more.length ? L('Los 10 primeros', 'Els 10 primers', 'Top 10') : L('Los 5 primeros', 'Els 5 primers', 'Top 5'))), podium, moreBox, moreBtn, mine, cheer,
    el('h3', {}, '📜 ' + L('Mi historial', 'El meu historial', 'My history')),
    hist.length ? el('div', { class: 'pt-hist' }, ...hist.map(h => el('div', { class: 'pt-hrow' }, el('b', { class: h.p < 0 ? 'neg' : '' }, (h.p > 0 ? '+' : '') + h.p), el('span', {}, hName(h)), el('small', {}, when(h.at)))))
      : el('p', { class: 'pt-empty' }, L('Aquí verás cada punto que ganes.', 'Aquí veuràs cada punt que guanyis.', 'Every point you win will show here.')),
    figure() === 'gnomo' ? el('p', { class: 'pt-note' }, '🍄 ' + L('Este no es el marcador de los gnomos: ese es el de la seta, abajo a la izquierda.', 'Aquest no és el marcador dels gnoms: aquest és el del bolet, a baix a l’esquerra.', 'This is not the gnome scoreboard: that one is the mushroom, bottom left.')) : null);
  if (pos === 1 && (me?.total || 0) > 0) setTimeout(() => { try { confetti(120); } catch {} }, 400);
  popup(box, { cls: 'pt-pop-wrap', outside: true, buttons: [{ label: '🎄 OK', value: true }] });
}

// ---- Configuración (administradora)
export async function pointsAdmin(root) {
  const put = (...k) => root.replaceChildren(...k.filter(Boolean));
  put(el('p', { class: 'muted' }, '❄ Cargando…'));
  const all = await loadAllPts();
  const off = { ...(S.config?.ptsOff || {}) };
  const checks = PGAMES.map(g => { const c = el('input', { type: 'checkbox' }); c.checked = !off[g.id]; return { g, c, node: el('label', { class: 'pt-adm-game' }, c, el('span', {}, `${g.name()}`, el('small', {}, ` · ${L('día', 'dia', 'day')} ${g.day}`))) }; });
  const capIn = el('input', { type: 'number', min: 1, max: 50, value: dayCap(), class: 'pt-cap-in', style: 'width:80px;font-size:20px;padding:6px 8px;border:2px solid #e2b64f;border-radius:10px;text-align:center;margin-left:8px' });
  const save = el('button', { class: 'btn no-delay', onclick: async () => {
    const o = {}; checks.forEach(({ g, c }) => { if (!c.checked) o[g.id] = true; });
    const cap = Math.max(1, Math.min(50, Math.round(+capIn.value || 10)));
    try { await store.saveConfig({ ptsOff: o, ptsDayMax: cap }); S.config.ptsOff = o; S.config.ptsDayMax = cap; capIn.value = cap; toast('💾 Guardado'); } catch (e) { toast('⚠️ ' + (e.code || e.message), 6000); }
  } }, '💾 Guardar juegos');
  // (V29.6) ficha de cada persona: d'on surten els punts (historial) i botons per sumar o treure punts d'un en un
  const hist = async d => {
    let cur = { ...d, hist: [...(d.hist || [])] }, changed = false;
    const num = el('b', { class: 'pt-adj-num' }, String(cur.total || 0));
    const why = el('input', { type: 'text', class: 'pt-adj-why', maxlength: 60, placeholder: 'Motivo (opcional): p. ej. «Ha hecho bien la actividad»' });
    const list = el('div', { class: 'pt-hist' });
    const paintList = () => list.replaceChildren(...(cur.hist.length ? cur.hist.map(h => el('div', { class: 'pt-hrow' }, el('b', { class: h.p < 0 ? 'neg' : '' }, (h.p > 0 ? '+' : '') + h.p), el('span', {}, hName(h)), el('small', {}, when(h.at))))
      : [el('p', { class: 'pt-empty' }, 'Todavía sin puntos.')]));
    // por juego: cuántas veces lo ha acabado y cuántos puntos le ha dado
    const sumBox = el('div', { class: 'pt-adj-sum' });
    const paintSum = () => {
      const by = {}; cur.hist.forEach(h => { const k = h.g === 'adm' ? 'adm' : h.g; (by[k] = by[k] || { p: 0, n: 0 }); by[k].p += h.p; by[k].n++; });
      const rows = Object.entries(by).sort((a, b) => b[1].p - a[1].p);
      sumBox.replaceChildren(...(rows.length ? rows.map(([k, v]) => el('div', { class: 'pt-adj-srow' }, el('span', {}, k === 'adm' ? '✋ Ajustes de Mamá Noel' : pgName(k)), el('small', {}, `${v.n} ${v.n === 1 ? 'vez' : 'veces'}`), el('b', {}, (v.p > 0 ? '+' : '') + v.p))) : []));
    };
    const adjust = async p => {
      if (p < 0 && !(cur.total > 0)) { toast('Ya está a 0 puntos.'); return; }
      const now = Date.now();
      const h = { g: 'adm', p, at: now, ...(why.value.trim() ? { why: why.value.trim().slice(0, 60) } : {}) };
      const next = { uid: cur.uid || d.uid || d.id, name: cur.name || '—', fig: cur.fig || 'galleta', total: Math.max(0, (cur.total || 0) + p),
        games: cur.games || {}, hist: [h, ...cur.hist].slice(0, HIST), at: now };
      try { await store.gPut('pts', next.uid, next); cur = next; changed = true; num.textContent = String(next.total); paintList(); paintSum(); toast((p > 0 ? '+1' : '−1') + ' · ' + (cur.name || '')); }
      catch (e) { toast('⚠️ ' + (e.code || e.message), 6000); }
    };
    paintList(); paintSum();
    await popup(el('div', { class: 'pt-box pt-adj' },
      el('h2', {}, el('span', { class: 'pt-name' }, d.name || '—')),
      el('div', { class: 'pt-adj-row' },
        el('button', { type: 'button', class: 'btn pt-adj-btn minus no-delay', onclick: () => adjust(-1) }, '−1'),
        el('div', { class: 'pt-adj-tot' }, num, el('small', {}, 'puntos')),
        el('button', { type: 'button', class: 'btn pt-adj-btn plus no-delay', onclick: () => adjust(1) }, '+1')),
      why,
      el('h3', {}, '🎮 De dónde salen sus puntos'), sumBox,
      el('h3', {}, '📜 Todo su historial'), list),
    { cls: 'small', outside: true, buttons: [{ label: 'OK', value: true }] });
    if (changed) pointsAdmin(root);
  };
  const placeA = d => 1 + new Set(all.map(x => x.total || 0).filter(t => t > (d.total || 0))).size; // (V29.7) empatados, mismo puesto
  const ranking = all.length ? el('div', { class: 'pt-list' }, ...all.map(d => { const k = placeA(d); return el('div', { class: 'pt-row' + (k <= 3 ? ' p' + k : '') },
    el('span', { class: 'pt-medal' }, MEDAL[k - 1] || String(k)), el('img', { src: FIG[d.fig] || FIG.galleta, alt: '' }),
    el('b', { class: 'pt-name' }, d.name || '—'), el('span', { class: 'pt-num' }, String(d.total || 0)),
    el('button', { class: 'btn btn-ghost small-btn no-delay', title: 'Ver de dónde salen sus puntos y sumar o quitar', onclick: () => hist(d) }, '📜 ±'),
    el('button', { class: 'ed-del no-delay', title: 'Poner a 0', onclick: async () => {
      if (!await popup(`<h2>🗑️</h2><p>¿Poner a 0 los puntos de ${String(d.name || '').replace(/[<&>]/g, '')}? Se borra también su historial.</p>`, { cls: 'small', buttons: [{ label: 'No', value: false, cls: 'btn-ghost' }, { label: 'Sí', value: true }] })) return;
      try { await store.gDel('pts', d.uid || d.id); pointsAdmin(root); } catch (e) { toast('⚠️ ' + (e.code || e.message), 6000); }
    } }, '✕')); }))
    : el('p', { class: 'muted' }, 'Todavía nadie tiene puntos.');
  put(el('p', { class: 'muted' }, `Para TODOS (galletas, árboles y gnomos). Cada vez que alguien acaba uno de estos juegos: la primera vez +${FIRST}; las siguientes +${AGAIN}, como mucho ${MAX_DAY} veces al día por juego. Dulce Navidad cuenta al pasar los 5 niveles. Todos ven los 5 primeros y su puesto. El 1 de diciembre empieza de 0 y se cierra el 24 de diciembre a las 23:59. (No tiene nada que ver con el marcador 🍄 de los gnomos.)`),
    el('div', { class: 'card pt-cap' }, el('label', {}, el('b', {}, '🛑 Máximo de puntos al día por persona '), capIn),
      el('small', { class: 'muted' }, 'Cuando llegan al máximo pueden seguir jugando, pero ese día ya no suman. Y en diciembre cada juego solo suma el día de su casilla (los días pasados se pueden jugar, pero no suman). Se guarda con «Guardar juegos».')),
    el('h3', {}, '🎮 Juegos que dan puntos'), el('div', { class: 'pt-adm-games' }, ...checks.map(x => x.node)), save,
    el('h3', {}, '🏆 Clasificación completa'), ranking);
}
