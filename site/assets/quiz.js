// Gemeinsame Quiz-Engine. Eine Seite setzt window.QUIZ = {id, title, sections:[{title, intro, items:[...]}]}
// und enthält <div id="quiz"></div>. Item-Typen: mc, build, input, cloze.
// startQuiz(Q) kann von einer Seite erneut aufgerufen werden (z. B. nach Themenwechsel).
// section.pick = n zieht bei jedem Durchgang n zufällige Aufgaben aus der Section.
window.startQuiz = function (Q) {
const root = document.getElementById('quiz');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sh = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const norm = s => s.toLowerCase().replace(/[.!?,]/g, '').replace(/\s+/g, ' ').trim();
const pts = it => it.type === 'cloze' ? it.answers.length : 1;
const fresh = () => Q.sections.map(s => s.pick && s.items.length > s.pick ? { ...s, items: sh(s.items).slice(0, s.pick) } : s);
let secs = fresh(), retry = false, total = 0, ok = 0, done = 0, wrong = new Set();

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

// good: Anzahl richtiger Punkte (true = 1), of: Anzahl beantworteter Punkte, it: Aufgabe (für „Fehler wiederholen“)
function mark(good, of = 1, it = null) { ok += +good; done += of; if (it && +good < of) wrong.add(it); upd(); }

function upd() {
  document.getElementById('sc').textContent = `${ok} richtig · ${done} von ${total} beantwortet`;
  document.getElementById('sb').style.width = (done / total * 100) + '%';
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

function render() {
  ok = 0; done = 0; wrong = new Set();
  total = secs.reduce((n, s) => n + s.items.reduce((m, it) => m + pts(it), 0), 0);
  let i = 0, items = [];
  root.innerHTML = `<div class="score"><span id="sc"></span><div class="bar"><span id="sb"></span></div></div>` +
    (retry ? '<div class="note"><b>Übungsrunde:</b> nur die Aufgaben, die vorher falsch waren.</div>' : '') +
    secs.map(s => `<h3>${s.title}</h3>${s.intro ? `<p class="sec-intro">${s.intro}</p>` : ''}` +
      s.items.map(it => { items.push(it); return R[it.type](it, ++i); }).join('')).join('') +
    `<div class="result" id="res"></div><button class="btn" id="again">${retry ? 'Zurück zum ganzen Test' : 'Prüfung neu starten'}</button>`;
  const qs = root.querySelectorAll('.q');
  qs.forEach((q, k) => bind(q, items[k]));
  document.getElementById('again').addEventListener('click', () => { secs = fresh(); retry = false; render(); root.scrollIntoView(); });
  upd();
}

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
      mark(good, 1, it);
    });
  } else if (it.type === 'build') {
    const line = q.querySelector('.line'), pool = q.querySelector('.pool'), [chk, rst] = q.querySelectorAll('.btn');
    let fin = false;
    q.addEventListener('click', ev => { const c = ev.target.closest('.chip'); if (!c || fin) return; (c.parentElement === pool ? line : pool).appendChild(c); });
    rst.addEventListener('click', () => { if (!fin) [...line.children].forEach(c => pool.appendChild(c)); });
    chk.addEventListener('click', () => {
      if (fin) return;
      if (pool.children.length) { exp.textContent = 'Benutze alle Wörter.'; exp.classList.add('on'); return; }
      const s = norm([...line.children].map(c => c.textContent).join(' '));
      const good = it.acc.map(norm).includes(s);
      fin = true; line.classList.add(good ? 'good' : 'bad'); chk.disabled = rst.disabled = true;
      exp.innerHTML = (good ? '<span class="ok">Richtig!</span> ' : '<span class="x" style="text-decoration:none;font-weight:600">Nicht ganz.</span> ') + esc(it.e);
      exp.classList.add('on'); mark(good, 1, it);
    });
  } else if (it.type === 'input') {
    const f = q.querySelector('form'), inp = f.querySelector('input'), b = f.querySelector('button');
    f.addEventListener('submit', ev => {
      ev.preventDefault(); if (inp.disabled || !inp.value.trim()) return;
      const good = it.acc.map(norm).includes(norm(inp.value));
      inp.disabled = b.disabled = true; inp.classList.add(good ? 'good' : 'bad');
      exp.innerHTML = (good ? '<span class="ok">Richtig!</span> ' : `Richtig wäre: <span class="sv">${esc(it.acc[0])}</span>. `) + (it.e || '');
      exp.classList.add('on'); mark(good, 1, it);
    });
  } else if (it.type === 'cloze') {
    const b = q.querySelector('.btn'), sels = [...q.querySelectorAll('select')];
    b.addEventListener('click', () => {
      if (sels.some(s => !s.value)) { exp.textContent = 'Fülle zuerst alle Lücken aus.'; exp.classList.add('on'); return; }
      let n = 0;
      sels.forEach((s, k) => { const good = s.value === it.answers[k]; n += good; s.classList.add(good ? 'good' : 'bad'); s.disabled = true; });
      b.disabled = true;
      exp.innerHTML = `${n} von ${sels.length} richtig. Lösung: ` + it.answers.map((a, k) => `(${k + 1}) <span class="sv">${esc(a)}</span>`).join(', ') + (it.e ? '. ' + it.e : '');
      exp.classList.add('on'); mark(n, sels.length, it);
    });
  }
}

render();
};
if (window.QUIZ) startQuiz(window.QUIZ);
