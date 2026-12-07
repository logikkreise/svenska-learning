// Konto-Synchronisierung: speichert den Fortschritt pro Konto auf dem Server (nginx, siehe deploy/nginx-konten.conf).
// Synchronisiert werden: best-* (beste Ergebnisse), run-* (angefangene Tests), hours-per-week.
// Regeln beim Zusammenführen: best-* → das höhere Ergebnis gewinnt; alles andere → die neuere Änderung gewinnt
// (auch Löschungen, z. B. wenn ein Test auf einem anderen Gerät abgeschlossen wurde).
{
const SYNCED = /^(best-|run-)|^hours-per-week$/;
const K = { code: 'sync-code', konto: 'sync-konto', meta: 'sync-meta', last: 'sync-last' };
const URL_ = '/sync/state';
let LS = null;
try { LS = window.localStorage; } catch (e) {}

if (LS) {
const raw = { set: Storage.prototype.setItem, del: Storage.prototype.removeItem, get: Storage.prototype.getItem };
const rget = k => { try { return raw.get.call(LS, k); } catch (e) { return null; } };
const rset = (k, v) => { try { raw.set.call(LS, k, v); } catch (e) {} };
const rdel = k => { try { raw.del.call(LS, k); } catch (e) {} };
let meta = {}; try { meta = JSON.parse(rget(K.meta)) || {}; } catch (e) {}
const saveMeta = () => rset(K.meta, JSON.stringify(meta));
let applying = false, timer = null, busy = null;
const listeners = new Set();
const emit = (type, detail) => listeners.forEach(f => { try { f(type, detail); } catch (e) {} });

// Jede lokale Änderung an synchronisierten Werten bekommt einen Zeitstempel und wird bald hochgeladen
Storage.prototype.setItem = function (k, v) {
  raw.set.call(this, k, v);
  if (this === LS && !applying && SYNCED.test(k)) { meta[k] = { t: Date.now() }; saveMeta(); schedule(); }
};
Storage.prototype.removeItem = function (k) {
  const had = this === LS && raw.get.call(this, k) !== null;
  raw.del.call(this, k);
  if (had && !applying && SYNCED.test(k)) { meta[k] = { t: Date.now(), del: true }; saveMeta(); schedule(); }
};

function snapshot() {
  const out = {};
  for (let i = 0; i < LS.length; i++) {
    const k = LS.key(i);
    if (SYNCED.test(k)) out[k] = { v: rget(k), t: (meta[k] && !meta[k].del && meta[k].t) || 0 };
  }
  for (const [k, m] of Object.entries(meta)) if (m.del && !(k in out)) out[k] = { v: null, t: m.t, del: true };
  return out;
}

function merge(a, b) {
  const out = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k], y = b[k];
    if (!x || !y) { out[k] = x || y; continue; }
    if (k.startsWith('best-')) {
      const vals = [x, y].filter(e => !e.del && e.v != null).map(e => +e.v);
      out[k] = vals.length ? { v: String(Math.max(...vals)), t: Math.max(x.t, y.t) } : (x.t >= y.t ? x : y);
    } else out[k] = x.t >= y.t ? x : y;
  }
  return out;
}

function applyLocal(m) {
  let changed = false;
  applying = true;
  for (const [k, e] of Object.entries(m)) {
    const cur = rget(k);
    if (e.del) { if (cur !== null) { rdel(k); changed = true; } meta[k] = { t: e.t, del: true }; }
    else { if (cur !== e.v) { rset(k, e.v); changed = true; } meta[k] = { t: e.t }; }
  }
  applying = false; saveMeta();
  return changed;
}

async function request(method, body) {
  const code = rget(K.code);
  const r = await fetch(URL_, { method, cache: 'no-store', headers: { 'X-Svenska-Code': code || '', 'Content-Type': 'application/json' }, body });
  const isSync = r.headers.get('X-Svenska-Sync') === '1';
  if (!isSync) throw { kind: 'setup' };
  if (r.status === 403) throw { kind: 'code' };
  if (r.status === 429) throw { kind: 'limit' };
  return r;
}

async function pull() {
  const r = await request('GET');
  const konto = r.headers.get('X-Svenska-Konto') || '';
  if (r.status === 404) return { konto, data: {} };
  if (!r.ok) throw { kind: 'server', status: r.status };
  const j = await r.json().catch(() => ({}));
  return { konto, data: (j && j.data) || {} };
}

// Holen → zusammenführen → lokal übernehmen → hochladen (falls nötig)
async function sync() {
  if (!rget(K.code)) return { changed: false };
  if (busy) return busy;
  clearTimeout(timer); timer = null;
  busy = (async () => {
    try {
      emit('start');
      const { konto, data } = await pull();
      if (konto) rset(K.konto, konto);
      const merged = merge(snapshot(), data);
      const changed = applyLocal(merged);
      if (JSON.stringify(merged) !== JSON.stringify(data)) {
        const r = await request('PUT', JSON.stringify({ v: 1, konto, updated: new Date().toISOString(), data: merged }));
        if (!r.ok) throw { kind: 'server', status: r.status };
      }
      rset(K.last, String(Date.now()));
      emit('done', { changed });
      return { changed };
    } catch (e) {
      const err = e && e.kind ? e : { kind: 'offline' };
      emit('error', err);
      return { changed: false, error: err };
    } finally { busy = null; }
  })();
  return busy;
}

function schedule() {
  if (!rget(K.code)) return;
  clearTimeout(timer);
  timer = setTimeout(sync, 1500);
}

async function login(code) {
  code = (code || '').trim();
  if (!code) return { ok: false, error: { kind: 'code' } };
  rset(K.code, code);
  try {
    const { konto } = await pull();
    if (!konto) throw { kind: 'code' };
    rset(K.konto, konto);
  } catch (e) {
    rdel(K.code); rdel(K.konto);
    return { ok: false, error: e && e.kind ? e : { kind: 'offline' } };
  }
  const res = await sync();
  emit('login');
  return { ok: !res.error, error: res.error, changed: res.changed };
}

function logout() { rdel(K.code); rdel(K.konto); rdel(K.last); emit('logout'); }

window.SvenskaSync = {
  login, logout, sync,
  state: () => ({ konto: rget(K.code) ? rget(K.konto) : null, last: +rget(K.last) || null }),
  on: f => listeners.add(f),
  message: err => ({ code: 'Dieser Zugangscode ist nicht bekannt.', limit: 'Zu viele Versuche. Bitte eine Minute warten.',
    setup: 'Konten sind auf dem Server noch nicht eingerichtet.', offline: 'Keine Verbindung zum Server. Dein Fortschritt bleibt auf diesem Gerät und wird später übertragen.',
    server: 'Der Server hat einen Fehler gemeldet. Bitte später erneut versuchen.' })[err && err.kind] || 'Unbekannter Fehler.'
};

// Navigation: Kontoname anzeigen
function navLabel() {
  const a = document.querySelector('.nav a[href="konto.html"]');
  const s = window.SvenskaSync.state();
  if (a) a.textContent = s.konto ? s.konto.charAt(0).toUpperCase() + s.konto.slice(1) : 'Konto';
}
listeners.add(t => { if (t === 'login' || t === 'logout' || t === 'done') navLabel(); });
document.addEventListener('DOMContentLoaded', navLabel);

// Beim Öffnen einer Seite und beim Zurückkehren zur Seite abgleichen
async function onOpen() {
  const res = await sync();
  if (!res.changed) return;
  if (window.__activeQuiz && window.startQuiz) window.startQuiz(window.__activeQuiz);   // Test mit neuem Stand neu aufbauen
  else if (!document.getElementById('konto-page')) {
    const flag = 'sync-reloaded:' + location.pathname;
    try { if (!sessionStorage.getItem(flag)) { sessionStorage.setItem(flag, '1'); location.reload(); } } catch (e) {}
  }
}
if (rget(K.code)) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onOpen); else onOpen();
}
document.addEventListener('visibilitychange', () => {
  if (!rget(K.code)) return;
  if (document.visibilityState === 'hidden' && timer) sync();          // ausstehende Änderungen sofort hochladen
  if (document.visibilityState === 'visible') onOpen();               // Änderungen vom anderen Gerät holen
});
}
}
