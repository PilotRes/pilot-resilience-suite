// Signs a person of the Suite out after 15 minutes without use. The same file in the hub and in every module.
//
// Clerk's own inactivity limit only counts once every page of the Suite is closed: an open page renews the session by
// itself. This file measures real use (mouse, keyboard, touch) and ends the session for all pages together.
// The pages are on different addresses, so the time of the last use travels in the person's own Clerk profile
// (unsafeMetadata.pr_active: { <session id>: <time> }), written at most every two minutes and only while in use.
// A recording in progress counts as use, and so does whatever the page says in `hold` (an open incident).
export const LIMIT = 15 * 60e3;
export const WARN = 14 * 60e3;
const SHARE = 2 * 60e3;
const LOOK = 10e3;        // while the warning is on screen, how often to look at the other pages
const KEY = 'pr-last-use'; // pages on the same address also share it in the browser
const TEXTS = {
  en: { title: 'Are you still there?', body: 'For your security, the Suite signs you out after 15 minutes without use. It will happen in {n} min. {keep}', keep: 'What you typed and did not save is kept and will be back when you sign in again.', lose: 'Save what you have not saved yet.', stay: 'Stay signed in', bye: 'Signing out after 15 minutes without use…' },
  pt: { title: 'Você ainda está aí?', body: 'Por segurança, a Suite encerra a sua entrada após 15 minutos sem uso. Isso vai acontecer em {n} min. {keep}', keep: 'O que você digitou e não salvou fica guardado e volta quando você entrar de novo.', lose: 'Salve o que ainda não salvou.', stay: 'Continuar conectado', bye: 'Encerrando a entrada após 15 minutos sem uso…' },
  es: { title: '¿Sigue ahí?', body: 'Por seguridad, la Suite cierra su sesión tras 15 minutos sin uso. Ocurrirá en {n} min. {keep}', keep: 'Lo que escribió y no guardó se conserva y vuelve cuando inicie sesión de nuevo.', lose: 'Guarde lo que todavía no guardó.', stay: 'Seguir conectado', bye: 'Cerrando la sesión tras 15 minutos sin uso…' },
};

let page = null;          // what start() received
let last = Date.now();    // last use this page knows about
let shared = 0;           // last use this page wrote or read in the profile
let sentAt = 0; let lookedAt = 0; let sid = null; let leaving = false; let checking = false; let box = null; let pos = '';
const recorders = new Set();

/** True once this page is signing out for lack of use: the page must not send the person elsewhere meanwhile. */
export const isLeaving = () => leaving;
const session = () => { const s = page?.clerk()?.session; return s?.status === 'active' && !s.currentTask ? s : null; };
const texts = () => TEXTS[page.lang()] || TEXTS.en;

function local(t) {
  try { if (t) localStorage.setItem(KEY, String(t)); return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; }
}
function used() {
  const now = Date.now();
  if (leaving) return;
  // The first move after a long absence (a computer that was asleep) must not bring the session back.
  if (page && session() && now - last >= LIMIT) { tick(); return; }
  if (now - last > 5e3 || now - local() > 5e3) local(now);
  const back = now - last >= SHARE;
  last = now;
  hide();
  if (back) tick(); // tells the other pages at once: they may be about to end the session
}
function onUse(e) {
  if (!e.isTrusted || box?.open) return; // with the warning on screen, the answer is its button (or Esc)
  if (e.type === 'pointermove') { // browsers also report a move when only the page under a still mouse changed
    const p = `${e.screenX},${e.screenY}`; const moved = pos && p !== pos; pos = p;
    if (!moved) return;
  }
  used();
}

const stamps = (user) => { const m = user.unsafeMetadata?.pr_active; return m && typeof m === 'object' ? m : {}; };
/** Reads the last use on the other pages; they may be in use while this one is not. */
async function look(ses) {
  lookedAt = Date.now();
  const { user } = page.clerk();
  await user.reload();
  const t = Number(stamps(user)[ses.id]) || 0;
  if (t > last && t <= Date.now() + 60e3) last = t;
}
async function share(ses) {
  sentAt = Date.now();
  const { user } = page.clerk();
  await user.reload();
  const all = stamps(user);
  if (Number(all[ses.id]) >= last) { shared = last; return; }
  const t = last;
  const ended = Object.entries(all).filter(([, x]) => !(Date.now() - Number(x) < LIMIT)).map(([id]) => [id, null]);
  await user.updateMetadata({ unsafeMetadata: { pr_active: { ...Object.fromEntries(ended), [ses.id]: t } } }); // merges; null removes
  shared = t;
}

function show(minutes) {
  if (!box) {
    box = document.createElement('dialog');
    box.id = 'idleBox';
    box.setAttribute('role', 'alertdialog');
    box.setAttribute('aria-labelledby', 'idleTitle'); box.setAttribute('aria-describedby', 'idleText');
    box.style.cssText = 'max-width:26rem;padding:1.5rem;border:0;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.35);background:#fff;color:#14322f;font:inherit';
    box.innerHTML = '<h2 id="idleTitle" style="margin:0 0 .5rem;font-size:1.2rem;color:inherit"></h2><p id="idleText" style="margin:0 0 1rem;line-height:1.5"></p><button type="button" id="idleStay" style="font:inherit;font-weight:600;padding:.65rem 1.1rem;border:0;border-radius:8px;background:#0F7F72;color:#fff;cursor:pointer"></button>';
    box.querySelector('button').onclick = used;
    box.addEventListener('cancel', (e) => { e.preventDefault(); used(); });
    document.body.append(box);
  }
  const x = texts();
  box.querySelector('h2').textContent = x.title;
  const p = box.querySelector('p'); const text = x.body.replace('{n}', minutes).replace('{keep}', page.save ? x.keep : x.lose);
  if (p.textContent !== text) p.textContent = text;
  box.querySelector('button').textContent = x.stay;
  if (!box.open) box.showModal();
}
const hide = () => { if (leaving || !box?.open) return; if (box.querySelector('button').hidden) uncover(); else box.close(); };
// Covers the page, so nothing of the company stays readable while the session ends or while the network is down.
function cover() {
  if (!box) show(0);
  box.querySelector('button').hidden = true;
  box.querySelector('h2').textContent = '';
  box.querySelector('p').textContent = texts().bye;
  box.style.cssText += ';position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;border-radius:0;box-sizing:border-box';
  if (!box.open) box.showModal();
}
function uncover() { box?.close(); box?.remove(); box = null; }

async function leave() {
  leaving = true;
  cover();
  if (page.save) await Promise.race([page.save(), new Promise((ok) => setTimeout(ok, 4e3))]); // a slow network must not keep the session open
  try {
    if (page.clerk().session) await page.clerk().signOut(() => {}); // with a callback, Clerk does not navigate by itself
  } catch (err) { console.error('Sign-out:', err?.message); leaving = false; return; } // tick() tries again; the page stays covered
  let to = page.loginUrl();
  try { const u = new URL(to, location.href); u.searchParams.set('idle', '1'); to = u.href; } catch { to = '/'; }
  location.replace(to);
}

async function tick() {
  if (!page || leaving || checking) return;
  const ses = session();
  if (!ses) {
    if (page.clerk()?.session !== null) return;
    // Another page has just ended the session for lack of use: this one must not stay on screen either.
    if (sid && Date.now() - last >= WARN) { await leave(); return; }
    sid = null; hide(); return;
  }
  if (ses.id !== sid) { sid = ses.id; last = Date.now(); shared = 0; sentAt = 0; } // someone has just signed in
  last = Math.max(last, Math.min(local(), Date.now()));
  let idle = Date.now() - last;
  if (idle < LIMIT && ([...recorders].some((r) => r.state === 'recording') || page.hold?.())) { last = Date.now(); idle = 0; }
  if (idle < WARN) {
    hide();
    if (last > shared && Date.now() - sentAt >= SHARE) share(ses).catch((err) => console.error('Last use:', err?.message));
    return;
  }
  checking = true;
  try {
    if (idle >= LIMIT || Date.now() - lookedAt >= LOOK) await look(ses);
  } catch (err) { console.error('Last use:', err?.message); if (idle >= LIMIT) { cover(); return; } } finally { checking = false; }
  idle = Date.now() - last;
  if (idle >= LIMIT) await leave();
  else if (box?.querySelector('button').hidden) uncover();
  else if (idle >= WARN) { page.save?.(); show(Math.max(1, Math.ceil((LIMIT - idle) / 60e3))); }
  else hide();
}

/**
 * clerk: () => the loaded Clerk, or null. lang: () => 'en' | 'pt' | 'es'. loginUrl: () => the Suite's sign-in page, with
 * the way back. hold: () => true while the page must not sign out by itself. save: async () => keeps what was typed and
 * not saved (draft.js), called with the warning and again before signing out.
 */
export function startIdle(options) {
  if (page) return;
  page = options;
  last = Date.now();
  setInterval(tick, 5e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  tick();
}

for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']) window.addEventListener(type, onUse, { capture: true, passive: true });
// Registered before the page's own: "leave without saving?" must not hold the page once the session is over.
window.addEventListener('beforeunload', (e) => { if (leaving) e.stopImmediatePropagation(); }, { capture: true });
if (window.MediaRecorder) {
  const begin = MediaRecorder.prototype.start;
  MediaRecorder.prototype.start = function start(...a) { recorders.add(this); this.addEventListener('stop', () => recorders.delete(this)); return begin.apply(this, a); };
}
