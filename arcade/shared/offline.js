// Keeps a copy of this page's files on the device, so it opens with no internet.
// A new version is fetched in the background and swapped in only before anyone has touched the screen;
// otherwise it waits for the next launch, so a game never changes in the middle of playing.
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', async () => {
  let touched = false, had = !!navigator.serviceWorker.controller; for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { touched = true; }, { once: true, capture: true });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !touched) location.reload(); had = true; });
  try {
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }), go = w => { if (w && !touched && navigator.serviceWorker.controller) w.postMessage('go'); };
    go(reg.waiting); reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') go(w); }); });
    if (navigator.serviceWorker.controller) reg.update().catch(() => {}); // ask now, because registering again does not look for a new version
    navigator.storage?.persist?.().catch(() => {});
  } catch (e) { console.warn('No offline copy this time:', e.message); }
});
