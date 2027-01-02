// Two free uses per tool, counted only in this browser.
const FREE = 2;
const freeUses = key => {
  let n = 0;
  try { n = +localStorage.getItem('uses-' + key) || 0; } catch { }
  return { left: () => Math.max(0, FREE - n), spend() { n++; try { localStorage.setItem('uses-' + key, n); } catch { } } };
};
// Calculator: the opening example is free, each new set of numbers costs one use.
const freeCalc = (key, ids, draw, ended) => {
  const $ = i => document.getElementById(i), form = $('calc'), use = freeUses(key), out = document.querySelector('#calc-sec output');
  const now = () => ids.map(i => $(i).value).join('|');
  const btn = Object.assign(document.createElement('button'), { className: 'btn', textContent: 'לחשב' });
  const left = Object.assign(document.createElement('p'), { className: 'left' }); left.setAttribute('role', 'status');
  form.append(btn, left);
  let last = now();
  const show = () => {
    const l = use.left();
    left.textContent = l > 1 ? 'שני חישובים בחינם.' : l ? 'נשאר חישוב אחד בחינם.' : 'השתמשתם בשני החישובים בחינם. ' + ended;
    btn.hidden = !l; ids.forEach(i => { $(i).disabled = !l; });
  };
  form.addEventListener('input', () => out.classList.toggle('old', now() != last));
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!use.left() || now() == last) return;
    out.classList.remove('old');
    if (draw() === false) { last = ''; return; }
    last = now(); use.spend(); show();
  });
  draw(); show();
};
