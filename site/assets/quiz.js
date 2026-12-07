// Gemeinsame Quiz-Engine. Eine Seite setzt window.QUIZ = {id, sections:[{title, intro, pick, items:[...]}]}
// und enthält <div id="quiz"></div>. Item-Typen: mc, build, input, cloze.
// startQuiz(Q) kann erneut aufgerufen werden (z. B. nach Themenwechsel).
// section.pick = n zieht bei jedem Durchgang n zufällige Aufgaben aus der Section.
// Jede Antwort wird sofort im Browser gespeichert (run-<id>) und beim nächsten Besuch wiederhergestellt.
window.startQuiz = function (Q) {
window.__activeQuiz = Q;
const root = document.getElementById('quiz');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sh = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const norm = s => s.toLowerCase().replace(/[.!?,]/g, '').replace(/\s+/g, ' ').trim();
const pts = it => it.type === 'cloze' ? it.answers.length : 1;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

// Jede Aufgabe bekommt einen festen Schlüssel „Abschnitt:Aufgabe“ aus der Originalreihenfolge
const keyOf = new Map(), byKey = new Map();
Q.sections.forEach((s, si) => s.items.forEach((it, ii) => { keyOf.set(it, si + ':' + ii); byKey.set(si + ':' + ii, it); }));
const sig = Q.sections.map(s => s.items.map(it => it.type[0]).join('')).join('|');
const RUN = 'run-' + Q.id;

const fresh = () => Q.sections.map((s, si) => ({ ...s, si, items: s.pick && s.items.length > s.pick ? sh(s.items).slice(0, s.pick) : s.items }));
let secs, retry = false, total = 0, ok = 0, done = 0, wrong = new Set(), answers = {}, replaying = false, secOf = new Map(), secDone = [], secTotal = [];

function save() {
  if (retry || replaying) return;
  if (done >= total) { store.del(RUN); return; }
  store.set(RUN, { sig, t: Date.now(), sel: secs.map(s => [s.si, s.items.map(it => keyOf.get(it).split(':')[1])]), ans: answers });
}

// good: Anzahl richtiger Punkte (true = 1), of: Anzahl beantworteter Punkte, it: Aufgabe, val: Antwort zum Speichern
function mark(good, of, it, val) {
  ok += +good; done += of;
  if (+good < of) wrong.add(it);
  const s = secOf.get(it); secDone[s] += of;
  answers[keyOf.get(it)] = val;
  upd(); save();
}

function upd() {
  document.getElementById('sc').textContent = `${ok} richtig · ${done} von ${total} beantwortet`;
  document.getElementById('sb').style.width = (done / total * 100) + '%';
  root.querySelectorAll('.secp').forEach(e => { const i = +e.dataset.s; e.textContent = secDone[i] >= secTotal[i] ? `✓ ${secTotal[i]}/${secTotal[i]}` : `${secDone[i]}/${secTotal[i]}`; e.classList.toggle('fin', secDone[i] >= secTotal[i]); });
  const r = document.getElementById('res');
  if (done < total) { r.classList.remove('on'); return; }
  const p = Math.round(ok / total * 100);
  const best = store.get('best-' + Q.id) || 0;
  if (!retry && p > best) store.set('best-' + Q.id, p);
  const verdict = retry ? (wrong.size ? 'Noch nicht alles. Gleich nochmal?' : 'Alle Fehler ausgebügelt. Bra!')
    : p >= 90 ? 'Utmärkt! Das sitzt.' : p >= 70 ? 'Bra jobbat! Schau dir die roten Antworten noch einmal an.' : 'Wiederhole die Lektion und versuch es erneut. Kommer tid, kommer språk.';
  r.innerHTML = `<b>${ok} / ${total}</b> <span>(${p} %)</span><p>${verdict}</p>` +
    (retry ? '<p>Übungsrunde: zählt nicht für das beste Ergebnis.</p>' : `<p>Bestes Ergebnis bisher: ${Math.max(p, best)} %</p>`) +
    (wrong.size ? `<button class="btn main" id="retry">Nur Fehler wiederholen (${wrong.size})</button>` : '');
  r.classList.add('on');
  const rb = document.getElementById('retry');
  if (rb) rb.addEventListener('click', () => {
    const w = wrong;
    secs = secs.map(s => ({ ...s, intro: '', items: s.items.filter(it => w.has(it)) })).filter(s => s.items.length);
    retry = true; render(); root.scrollIntoView();
  });
}

function mc(it, i) {
  const opts = it.o.map((o, j) => ({ o, j }));
  const list = it.fixed ? opts : sh(opts);
  const a = it.a ?? 0;
  return `<div class="q${it.compact ? ' compact' : ''}"><div>${it.compact ? '' : `<h4>Aufgabe ${i}</h4>`}<p>${it.q}</p></div><div class="opts" data-k="mc">${list.map(v => `<button data-c="${v.j === a ? 1 : 0}">${esc(v.o)}</button>`).join('')}</div><div class="exp">${it.e || ''}</div></div>`;
}
function build(it, i) {
  const txt = it.hint ? esc(it.hint) : it.pre ? esc(it.pre) + ' … (Nebensatz bilden)' : 'Bilde einen richtigen Satz.';
  return `<div class="q" data-k="build"><h4>Aufgabe ${i}</h4><p>${txt}</p><div class="line"></div><div class="pool">${sh(it.w).map(w => `<button class="chip">${esc(w)}</button>`).join('')}</div><button class="btn main">Prüfen</button><button class="btn">Zurücksetzen</button><div class="exp"></div></div>`;
}
function input(it, i) {
  return `<div class="q" data-k="input"><h4>Aufgabe ${i}</h4><p>${it.q}</p><form class="inp"><input autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(it.hint || '')}" aria-label="Antwort"><button class="btn main" style="margin:0">Prüfen</button></form><div class="exp"></div></div>`;
}
function cloze(it, i) {
  const bank = sh(it.bank);
  const sel = n => `<select aria-label="Lücke ${n}"><option value="">(${n}) …</option>${bank.map(w => `<option>${esc(w)}</option>`).join('')}</select>`;
  const txt = it.text.replace(/\((\d+)\)/g, (_, n) => sel(n));
  return `<div class="q" data-k="cloze"><h4>Lückentext · ${it.answers.length} Punkte</h4><div class="bank">${bank.map(w => `<span>${esc(w)}</span>`).join('')}</div><div class="story">${txt}</div><button class="btn main">Prüfen</button><div class="exp"></div></div>`;
}
const R = { mc, build, input, cloze };

function render(banner = '') {
  ok = 0; done = 0; wrong = new Set(); answers = {}; secOf = new Map();
  secDone = secs.map(() => 0);
  secTotal = secs.map(s => s.items.reduce((m, it) => m + pts(it), 0));
  total = secTotal.reduce((a, b) => a + b, 0);
  let i = 0; const items = [];
  root.innerHTML = `<div class="score"><span id="sc"></span><div class="bar"><span id="sb"></span></div></div>` +
    (retry ? '<div class="note"><b>Übungsrunde:</b> nur die Aufgaben, die vorher falsch waren.</div>' : banner) +
    secs.map((s, n) => `<h3>${s.title} <span class="secp" data-s="${n}"></span></h3>${s.intro ? `<p class="sec-intro">${s.intro}</p>` : ''}` +
      s.items.map(it => { items.push(it); secOf.set(it, n); return R[it.type](it, ++i); }).join('')).join('') +
    `<div class="result" id="res"></div><button class="btn" id="again">${retry ? 'Zurück zum ganzen Test' : 'Prüfung neu starten'}</button>`;
  const qs = [...root.querySelectorAll('.q')];
  qs.forEach((q, k) => bind(q, items[k]));
  document.getElementById('again').addEventListener('click', restart);
  const fr = document.getElementById('fresh');
  if (fr) fr.addEventListener('click', restart);
  upd();
  return qs.map((q, k) => [q, items[k]]);
}
function restart() { store.del(RUN); secs = fresh(); retry = false; render(); root.scrollIntoView(); }

function bind(q, it) {
  const exp = q.querySelector('.exp');
  if (it.type === 'mc') {
    const g = q.querySelector('.opts');
    g.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b || b.disabled) return;
      const good = b.dataset.c === '1';
      g.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.dataset.c === '1') x.classList.add('r'); });
      if (!good) b.classList.add('w');
      if (it.e) exp.classList.add('on');
      mark(good, 1, it, b.textContent);
    });
  } else if (it.type === 'build') {
    const line = q.querySelector('.line'), pool = q.querySelector('.pool'), [chk, rst] = q.querySelectorAll('.btn');
    let fin = false;
    q.addEventListener('click', ev => { const c = ev.target.closest('.chip'); if (!c || fin) return; (c.parentElement === pool ? line : pool).appendChild(c); });
    rst.addEventListener('click', () => { if (!fin) [...line.children].forEach(c => pool.appendChild(c)); });
    chk.addEventListener('click', () => {
      if (fin) return;
      if (pool.children.length) { exp.textContent = 'Benutze alle Wörter.'; exp.classList.add('on'); return; }
      const words = [...line.children].map(c => c.textContent);
      const good = it.acc.map(norm).includes(norm(words.join(' ')));
      fin = true; line.classList.add(good ? 'good' : 'bad'); chk.disabled = rst.disabled = true;
      exp.innerHTML = (good ? '<span class="ok">Richtig!</span> ' : '<span class="x" style="text-decoration:none;font-weight:600">Nicht ganz.</span> ') + esc(it.e);
      exp.classList.add('on'); mark(good, 1, it, words);
    });
  } else if (it.type === 'input') {
    const f = q.querySelector('form'), inp = f.querySelector('input'), b = f.querySelector('button');
    f.addEventListener('submit', ev => {
      ev.preventDefault(); if (inp.disabled || !inp.value.trim()) return;
      const good = it.acc.map(norm).includes(norm(inp.value));
      inp.disabled = b.disabled = true; inp.classList.add(good ? 'good' : 'bad');
      exp.innerHTML = (good ? '<span class="ok">Richtig!</span> ' : `Richtig wäre: <span class="sv">${esc(it.acc[0])}</span>. `) + (it.e || '');
      exp.classList.add('on'); mark(good, 1, it, inp.value);
    });
  } else if (it.type === 'cloze') {
    const b = q.querySelector('.btn'), sels = [...q.querySelectorAll('select')];
    b.addEventListener('click', () => {
      if (sels.some(s => !s.value)) { exp.textContent = 'Fülle zuerst alle Lücken aus.'; exp.classList.add('on'); return; }
      let n = 0;
      sels.forEach((s, k) => { const good = s.value === it.answers[k]; n += good; s.classList.add(good ? 'good' : 'bad'); s.disabled = true; });
      b.disabled = true;
      exp.innerHTML = `${n} von ${sels.length} richtig. Lösung: ` + it.answers.map((a, k) => `(${k + 1}) <span class="sv">${esc(a)}</span>`).join(', ') + (it.e ? '. ' + it.e : '');
      exp.classList.add('on'); mark(n, sels.length, it, sels.map(s => s.value));
    });
  }
}

// Gespeicherte Antwort erneut „eingeben“, damit Bewertung und Anzeige genau wie beim ersten Mal entstehen
function replay(q, it, v) {
  if (it.type === 'mc') { const b = [...q.querySelectorAll('.opts button')].find(x => x.textContent === v); if (b) b.click(); }
  else if (it.type === 'input') { const f = q.querySelector('form'); q.querySelector('input').value = v; f.dispatchEvent(new Event('submit', { cancelable: true })); }
  else if (it.type === 'cloze') { q.querySelectorAll('select').forEach((s, k) => { s.value = v[k] || ''; }); q.querySelector('.btn').click(); }
  else if (it.type === 'build') {
    const pool = q.querySelector('.pool');
    v.forEach(w => { const c = [...pool.children].find(x => x.textContent === w); if (c) c.click(); });
    q.querySelector('.btn.main').click();
  }
}

// Start: gespeicherten Durchgang fortsetzen, wenn er zu diesem Test passt
const run = store.get(RUN);
let restored = false;
if (run && run.sig === sig && Array.isArray(run.sel) && run.ans && Object.keys(run.ans).length) {
  try {
    secs = run.sel.map(([si, iis]) => ({ ...Q.sections[si], si, items: iis.map(ii => byKey.get(si + ':' + ii)) }));
    if (secs.some(s => !s.items || s.items.some(x => !x))) throw 0;
    const n = Object.keys(run.ans).length;
    const pairs = render(`<div class="note" id="resume"><b>Fortgesetzt:</b> Deine bisherigen Antworten sind wieder da (${n} Aufgaben). <button class="btn" id="fresh" style="margin:6px 0 0">Von vorn beginnen</button></div>`);
    replaying = true;
    for (const [q, it] of pairs) { const v = run.ans[keyOf.get(it)]; if (v !== undefined) replay(q, it, v); }
    replaying = false; restored = true;   // kein save(): Wiederherstellen ist keine neue Änderung
    const next = pairs.find(([q, it]) => run.ans[keyOf.get(it)] === undefined);
    if (next && location.hash !== '#quiz') setTimeout(() => next[0].scrollIntoView({ block: 'center' }), 50);
  } catch (e) { replaying = false; store.del(RUN); }
}
if (!restored) { secs = fresh(); render(); }
};
if (window.QUIZ) startQuiz(window.QUIZ);
