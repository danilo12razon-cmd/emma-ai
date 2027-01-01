{
const P = window.PRODUCT, $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
document.querySelectorAll('[data-t]').forEach(e => { e.textContent = P[e.dataset.t]; });
const img = id => P.parts.find(p => p.id === id);
$('caps').innerHTML = P.scenes.map((s, i) => {
  const t = i ? 'h2' : 'h1', m = img(s.part) || (i === 0 && P.parts[1]);
  return `<article class="cap${i ? '' : ' on'}"><${t}>${esc(s.h)}</${t}><p>${esc(s.p)}</p>${s.buy ? `<a class="btn" data-buy>לקנייה, ${esc(P.price)}</a>` : ''}${m && s.view !== 'bars' ? `<img loading="lazy" src="${esc(m.img)}" alt="${esc(m.alt)}">` : ''}</article>`;
}).join('');
document.querySelectorAll('[data-buy]').forEach(a => { a.href = P.buyUrl; });
const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
$('fits').innerHTML = li(P.fits); $('limits').innerHTML = li(P.limits);
$('specs').innerHTML = P.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
$('qs').innerHTML = P.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');

// Close-up viewer
$('tabs').innerHTML = P.parts.map((p, i) => `<button role="tab" id="tab-${i}" aria-controls="view">${esc(p.label)}</button>`).join('');
const tabs = [...$('tabs').children];
const pick = i => {
  tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
  $('big').src = P.parts[i].img; $('big').alt = P.parts[i].alt; $('view').setAttribute('aria-labelledby', 'tab-' + i); $('view').scrollTo(0, 0);
};
tabs.forEach((b, i) => {
  b.addEventListener('click', () => pick(i));
  b.addEventListener('keydown', e => {
    const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (d) { const n = (i + d + tabs.length) % tabs.length; pick(n); tabs[n].focus(); }
  });
});
pick(1);

// Hourly rate calculator
const f = n => Math.ceil(n - 1e-9).toLocaleString('he-IL'), ids = ['net', 'costs', 'hours', 'tax'];
const draw = () => {
  const [n, c, h, t] = ids.map(i => +$(i).value);
  if (n < 0 || c < 0 || !(h > 0) || t < 0 || t > 90) { $('rate').textContent = '–'; $('why').textContent = 'צריך לפחות שעה אחת, סכומים חיוביים ואחוז הפרשה עד 90.'; return; }
  const need = n / (1 - t / 100) + c;
  $('rate').textContent = f(need / h) + ' ₪'; $('why').textContent = `כדי להגיע ליעד צריך להכניס ${Math.round(need).toLocaleString('he-IL')} ₪ בחודש, ב-${h} שעות עבודה בתשלום.`;
};
$('calc').addEventListener('input', draw); $('calc').addEventListener('submit', e => e.preventDefault()); draw();
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ v: ids.map(i => $(i).value) }));
hot?.ready?.(d => { if (d?.v) { ids.forEach((i, k) => { $(i).value = d.v[k]; }); draw(); } });
}
