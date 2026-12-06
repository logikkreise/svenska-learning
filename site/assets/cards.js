// Karteikarten: window.CARDS = [[schwedisch, deutsch], ...], Container #cards
{
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const box = document.getElementById('cards');
let cards = CARDS.slice(), svFirst = false;
box.innerHTML = `<div><button class="btn main" id="c-dir">Richtung: Deutsch → Schwedisch</button><button class="btn" id="c-mix">Mischen</button><button class="btn" id="c-close">Alle zudecken</button></div>
<p class="sec-intro" style="margin-top:10px">Tippe auf eine Karte zum Umdrehen. Zweimal tippen markiert sie als „kann ich“.</p><div class="deck" id="deck"></div>`;
const deck = box.querySelector('#deck');
function draw() {
  deck.innerHTML = cards.map(([sv, de], i) => {
    const [a, b] = svFirst ? [sv, de] : [de, sv];
    return `<button class="flash" data-i="${i}" data-a="${esc(a)}" data-b="${esc(b)}">${esc(a)}</button>`;
  }).join('');
}
deck.addEventListener('click', ev => {
  const c = ev.target.closest('.flash'); if (!c) return;
  if (!c.classList.contains('open')) { c.classList.add('open'); c.innerHTML = `${esc(c.dataset.a)}<small>${esc(c.dataset.b)}</small>`; }
  else if (!c.classList.contains('known')) c.classList.add('known');
  else { c.classList.remove('open', 'known'); c.textContent = c.dataset.a; }
});
box.querySelector('#c-dir').addEventListener('click', e => { svFirst = !svFirst; e.target.textContent = 'Richtung: ' + (svFirst ? 'Schwedisch → Deutsch' : 'Deutsch → Schwedisch'); draw(); });
box.querySelector('#c-mix').addEventListener('click', () => { cards = cards.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]); draw(); });
box.querySelector('#c-close').addEventListener('click', draw);
draw();
}
