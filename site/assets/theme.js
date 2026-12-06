// Farbmodus: Automatisch (System) → Hell → Dunkel
{
const b = document.getElementById('theme'), root = document.documentElement;
const modes = [['auto', '◐ Auto', 'Farbmodus: automatisch (wie System)'], ['light', '☀ Hell', 'Farbmodus: hell'], ['dark', '☾ Dunkel', 'Farbmodus: dunkel']];
let cur = 'auto';
try { cur = localStorage.getItem('theme') || 'auto'; } catch (e) {}
function apply() {
  const m = modes.find(x => x[0] === cur) || modes[0];
  if (cur === 'auto') delete root.dataset.theme; else root.dataset.theme = cur;
  if (b) { b.textContent = m[1]; b.title = m[2] + ' · tippen zum Wechseln'; b.setAttribute('aria-label', m[2]); }
}
if (b) b.addEventListener('click', () => {
  cur = modes[(modes.findIndex(x => x[0] === cur) + 1) % modes.length][0];
  try { cur === 'auto' ? localStorage.removeItem('theme') : localStorage.setItem('theme', cur); } catch (e) {}
  apply();
});
apply();
}
