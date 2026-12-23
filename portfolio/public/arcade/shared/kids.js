// Who is playing. No real names live in this code: they arrive in the link (#kids=Ann,Bob,Cy&cake=6),
// stay on the device, and are put back in the address so "Add to Home Screen" keeps them.
// The part of a link after # is never sent to the web server.
(() => {
  const KEY = 'arcade-kids', link = new URLSearchParams(location.hash.slice(1)); let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* storage is off: the link still works */ }
  const clean = n => String(n).replace(/'/g, '’').replace(/[<>&"`\\]/g, '').trim().slice(0, 14);
  const put = (kids, cake) => { s = { kids: kids.slice(0, 3).map(clean), cake: /^\d{1,2}$/.test(cake) ? String(cake) : '' }; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* as above */ } };
  if (link.has('kids')) put(link.get('kids').split(','), link.get('cake') || '');
  const known = Array.isArray(s.kids) && s.kids.some(Boolean), kids = [0, 1, 2].map(i => (known && clean(s.kids[i] || '')) || 'Player ' + (i + 1));
  const hash = known ? '#kids=' + s.kids.map(encodeURIComponent).join(',') + (s.cake ? '&cake=' + s.cake : '') : '';
  if (hash && location.hash !== hash) try { history.replaceState(history.state, '', hash); } catch { /* an old link is fine */ }
  window.KIDS = kids; window.CAKE = s.cake || ''; window.ARCADE = { put, hash, known };
  addEventListener('DOMContentLoaded', () => { for (const e of document.querySelectorAll('[data-kid]')) e.textContent = kids[e.dataset.kid]; });
})();
