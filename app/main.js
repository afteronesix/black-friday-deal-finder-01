// TruePrice front end — renders the deal grid, the search and filters, the
// sort order and the per-deal detail view. No network calls: everything the
// page shows comes from data.js, which ships inside app/.

import { CHECKED_AT, CHECKED_NOTE, CATEGORIES, STORES, DEALS } from './data.js';

const grid = document.getElementById('grid');
const detail = document.getElementById('detail');
const hero = document.getElementById('hero');
const toolbar = document.getElementById('toolbar');
const countEl = document.getElementById('count');
const statsEl = document.getElementById('stats');
const qEl = document.getElementById('q');
const catEl = document.getElementById('cat');
const storeEl = document.getElementById('store');
const discEl = document.getElementById('disc');
const sortEl = document.getElementById('sort');
document.getElementById('updated').textContent = 'Last checked: ' + CHECKED_AT;

const money = (n) =>
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const pct = (d) => Math.round((1 - d.sale / d.usual) * 100);
const saved = (d) => d.usual - d.sale;
const VERDICT_LABEL = { real: '● REAL DEAL', strong: '● STRONG PRICE', routine: '● ROUTINE SALE' };

function fillSelect(el, values) {
  for (const v of values) {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = v === 'All' ? (el === catEl ? 'All categories' : 'All stores') : v;
    el.appendChild(o);
  }
}
fillSelect(catEl, CATEGORIES);
fillSelect(storeEl, STORES);

// Header stats: deals counted, stores covered, average discount, dollars saved.
const avgPct = Math.round(DEALS.reduce((s, d) => s + pct(d), 0) / DEALS.length);
const totalSaved = DEALS.reduce((s, d) => s + saved(d), 0);
statsEl.innerHTML = [
  [DEALS.length, 'real deals'],
  [new Set(DEALS.map((d) => d.store)).size, 'stores'],
  [avgPct + '%', 'average discount'],
  [money(totalSaved), 'total saved'],
]
  .map(([b, s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`)
  .join('');

function currentFilters() {
  return {
    q: qEl.value.trim().toLowerCase(),
    cat: catEl.value,
    store: storeEl.value,
    disc: Number(discEl.value),
    sort: sortEl.value,
  };
}

function applyFilters(list, f) {
  let out = list.filter((d) => {
    if (f.cat !== 'All' && d.category !== f.cat) return false;
    if (f.store !== 'All' && d.store !== f.store) return false;
    if (pct(d) < f.disc) return false;
    if (f.q && !(d.name + ' ' + d.store + ' ' + d.category).toLowerCase().includes(f.q)) return false;
    return true;
  });
  const by = {
    score: (a, b) => b.score - a.score,
    pct: (a, b) => pct(b) - pct(a),
    save: (a, b) => saved(b) - saved(a),
    price: (a, b) => a.sale - b.sale,
  };
  return out.sort(by[f.sort] || by.score);
}

function cardHTML(d) {
  const per = d.perMonth ? '<small>/mo</small>' : '';
  const also = d.alsoAt
    ? `<p class="also">Also at ${d.alsoAt.map((a) => `${a.store} ${money(a.price)}${d.perMonth ? '/mo' : ''}`).join(' &middot; ')}</p>`
    : '';
  return `
  <article class="card" data-id="${d.id}" tabindex="0" role="link" aria-label="${d.name}, ${money(d.sale)} at ${d.store}">
    <div class="topline"><span class="cat">${d.category}</span><span class="store">${d.store}</span></div>
    <h3>${d.name}</h3>
    <div class="prices">
      <span class="sale">${money(d.sale)}${per}</span>
      <span class="usual">${money(d.usual)}${per}</span>
      <span class="off">-${pct(d)}%</span>
      <span class="save">save ${money(saved(d))}${d.perMonth ? '/mo' : ''}</span>
    </div>
    <span class="verdict ${d.verdict}">${VERDICT_LABEL[d.verdict]}</span>
    <div class="scorebar" aria-hidden="true"><i style="width:${d.score}%"></i></div>
    <p class="scoreline">Deal score <b>${d.score}/100</b> &middot; ${d.verdict === 'real' ? 'new low or 40%+ off a real price' : d.verdict === 'strong' ? 'genuine saving, not a record low' : 'small or frequent discount'}</p>
    <p class="checked">Checked ${CHECKED_AT} &middot; Source: ${d.source}</p>
    ${also}
    <a class="link" href="${d.link}" target="_blank" rel="noopener">View at ${d.store} &rarr;</a>
  </article>`;
}

function renderGrid() {
  const f = currentFilters();
  const list = applyFilters(DEALS, f);
  countEl.innerHTML = list.length === DEALS.length
    ? `Showing <b>all ${DEALS.length} deals</b> &middot; sorted by ${sortEl.options[sortEl.selectedIndex].text.replace('Sort: ', '')}`
    : `Showing <b>${list.length} of ${DEALS.length} deals</b>`;
  grid.innerHTML = list.length
    ? list.map(cardHTML).join('')
    : '<p class="empty">No deals match that search. Try a different word, category or store.</p>';
}

function renderDetail(id) {
  const d = DEALS.find((x) => x.id === id);
  if (!d) { showGrid(); return; }
  const per = d.perMonth ? '/mo' : '';
  const also = d.alsoAt
    ? `<div class="facts"><div><span>Also at</span><b>${d.alsoAt.map((a) => `${a.store} — ${money(a.price)}${per}`).join(', ')}</b></div></div>`
    : '';
  hero.hidden = true;
  toolbar.hidden = true;
  countEl.hidden = true;
  grid.hidden = true;
  detail.hidden = false;
  detail.innerHTML = `
    <button class="back" id="back">&larr; All deals</button>
    <span class="verdict ${d.verdict}">${VERDICT_LABEL[d.verdict]}</span>
    <h2>${d.name}</h2>
    <p class="dmeta">${d.category} &middot; ${d.store} &middot; Deal score ${d.score}/100</p>
    <div class="big">
      <span class="sale">${money(d.sale)}${per}</span>
      <span class="usual">${money(d.usual)}${per}</span>
      <span class="off">-${pct(d)}%</span>
      <span class="save">you save ${money(saved(d))}${per}</span>
    </div>
    <div class="why"><b>Why this verdict</b>${d.why}</div>
    <div class="facts">
      <div><span>Checked</span><b>${CHECKED_AT}</b></div>
      <div><span>Source</span><b>${d.source}</b></div>
      <div><span>Usual price</span><b>${money(d.usual)}${per}</b></div>
      <div><span>Sale ends</span><b>Cyber Monday, 30 Nov</b></div>
    </div>
    ${also}
    <p class="checked">${CHECKED_NOTE}</p>
    <a class="cta" href="${d.link}" target="_blank" rel="noopener">View this deal at ${d.store} &rarr;</a>`;
  document.getElementById('back').addEventListener('click', () => { location.hash = '#/'; });
  window.scrollTo(0, 0);
}

function showGrid() {
  hero.hidden = false;
  toolbar.hidden = false;
  countEl.hidden = false;
  grid.hidden = false;
  detail.hidden = true;
  detail.innerHTML = '';
  renderGrid();
}

function route() {
  const m = location.hash.match(/^#\/deal\/([\w-]+)$/);
  if (m) { renderDetail(m[1]); return; }
  // A filtered view can be linked as #/?q=dyson or #/?cat=TVs&store=Amazon.
  const qm = location.hash.match(/^#\/\?(.*)$/);
  if (qm) {
    const params = new URLSearchParams(qm[1]);
    if (params.get('q')) qEl.value = params.get('q');
    if (params.get('cat') && CATEGORIES.includes(params.get('cat'))) catEl.value = params.get('cat');
    if (params.get('store') && STORES.includes(params.get('store'))) storeEl.value = params.get('store');
    if (params.get('disc')) discEl.value = params.get('disc');
  }
  showGrid();
}

for (const el of [qEl, catEl, storeEl, discEl, sortEl]) {
  el.addEventListener('input', () => { if (!detail.hidden) showGrid(); else renderGrid(); });
}
grid.addEventListener('click', (e) => {
  const link = e.target.closest('a');
  if (link) return; // let the store link open
  const card = e.target.closest('.card');
  if (card) location.hash = '#/deal/' + card.dataset.id;
});
grid.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.classList.contains('card')) {
    location.hash = '#/deal/' + e.target.dataset.id;
  }
});
window.addEventListener('hashchange', route);
route();
