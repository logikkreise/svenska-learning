{
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

function status(m) {
  const sc = m.tests.map(t => get('best-' + t));
  const done = sc.every(s => s != null && s >= PASS);
  const started = sc.some(s => s != null);
  return { sc, st: done ? 'done' : started ? 'started' : m.links ? 'open' : 'planned' };
}
const label = { done: 'Geschafft', started: 'Begonnen', open: 'Bereit', planned: 'In Vorbereitung' };

function render() {
  const all = MODULES.map(m => ({ m, ...status(m) }));
  const hoursAll = MODULES.reduce((n, m) => n + m.hours, 0);
  const hoursDone = all.filter(x => x.st === 'done').reduce((n, x) => n + x.m.hours, 0);
  const pct = Math.round(hoursDone / hoursAll * 100);
  const perWeek = Math.max(1, +(get('hours-per-week') || 6));
  const weeks = Math.ceil((hoursAll - hoursDone) / perWeek);
  const next = all.find(x => x.st !== 'done' && x.m.links);

  document.getElementById('pct').textContent = pct + ' %';
  document.getElementById('hrs').textContent = `${hoursDone} von ${hoursAll} Kernstunden geschafft`;
  document.getElementById('weeks').textContent = weeks > 0 ? `Bei ${perWeek} Std./Woche noch etwa ${weeks} Wochen (≈ ${Math.round(weeks / 4.3)} Monate) bis B2.` : 'Ziel erreicht. Grattis!';
  document.getElementById('hpw').value = perWeek;
  document.getElementById('track').innerHTML = LEVELS.map(l => `<div class="lv"><b>${esc(l.name.split(' · ')[0])}</b><div class="dots">${all.filter(x => x.m.level === l.id).map(x => `<span class="dot ${x.st}${x.m.checkpoint ? ' cp' : ''}" title="${esc(x.m.title)}: ${label[x.st]}"></span>`).join('')}</div></div>`).join('');
  document.getElementById('next').innerHTML = next
    ? `<a class="next" href="${next.m.links[0][1]}"><small>Nächster Schritt</small><b>Modul ${esc(next.m.n)}: ${esc(next.m.title)}</b></a>`
    : '<p>Alle verfügbaren Module sind geschafft. Neue folgen.</p>';

  document.getElementById('levels').innerHTML = LEVELS.map(l => `
    <h2 id="${l.id}">${esc(l.name)}</h2><p class="sec-intro">${esc(l.desc)}</p>
    <div class="mods">${all.filter(x => x.m.level === l.id).map(({ m, sc, st }) => `
      <div class="mod ${st}${m.checkpoint ? ' cp' : ''}">
        <div class="num">${m.checkpoint ? '★' : esc(m.n)}</div>
        <div>
          <h3>${esc(m.title)}</h3>
          <p><b>Grammatik:</b> ${esc(m.grammar)} · <b>Thema:</b> ${esc(m.theme)} · ca. ${m.hours} Std.</p>
          <ul>${m.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul>
          ${m.links ? `<div class="links">${m.links.map(([t, h], i) => {
            const s = sc[i]; return `<a class="${i === 0 && m.links.length === 1 ? 'primary' : ''}" href="${h}">${esc(t)}${s != null && m.links.length > 1 ? ` · ${s} %` : ''}</a>`; }).join('')}</div>` : ''}
          ${m.links && m.links.length === 1 && sc[0] != null ? `<p style="margin-top:8px">Bestes Testergebnis: ${sc[0]} % (bestanden ab ${PASS} %)</p>` : ''}
        </div>
        <span class="badge ${st}">${label[st]}</span>
      </div>`).join('')}</div>`).join('');
}

document.getElementById('hpw').addEventListener('change', e => { set('hours-per-week', Math.max(1, Math.min(40, +e.target.value || 6))); render(); });

// Fortschritt sichern und übertragen
const io = document.getElementById('io'), msg = document.getElementById('iomsg');
document.getElementById('exp').addEventListener('click', async () => {
  const data = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('best-') || k === 'hours-per-week') data[k] = localStorage.getItem(k); } } catch (e) {}
  io.value = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
  try { await navigator.clipboard.writeText(io.value); msg.textContent = 'Code kopiert. Auf dem anderen Gerät hier einfügen und „Übernehmen“ tippen.'; }
  catch (e) { io.select(); msg.textContent = 'Code markiert. Kopiere ihn und füge ihn auf dem anderen Gerät ein.'; }
});
document.getElementById('imp').addEventListener('click', () => {
  try {
    const data = JSON.parse(decodeURIComponent(escape(atob(io.value.trim()))));
    let n = 0;
    for (const [k, v] of Object.entries(data)) {
      if (!(k.startsWith('best-') || k === 'hours-per-week')) continue;
      const old = +localStorage.getItem(k) || 0, nv = +v;
      if (k === 'hours-per-week' || nv > old) { localStorage.setItem(k, String(nv)); n++; }
    }
    msg.textContent = `${n} Einträge übernommen. Bessere Ergebnisse bleiben erhalten.`; render();
  } catch (e) { msg.textContent = 'Der Code ist ungültig. Bitte vollständig kopieren.'; }
});
render();
}
