// Keeps the game keys for the game. Browser add-ons such as Vimium use plain letters as shortcuts (D scrolls down half a page)
// and take them before the page hears anything, so W, A and S work and D does nothing. They leave the keys alone while a text
// field is focused, so on a computer (or once a keyboard is used) this keeps one tiny invisible field focused. It is read-only, so no on-screen keyboard or accent menu opens.
(() => {
  const pad = Object.assign(document.createElement('input'), { readOnly: true, tabIndex: -1, id: 'game-keys', autocomplete: 'off', blur() {} }); let on = false;
  pad.setAttribute('contenteditable', 'true'); pad.setAttribute('inputmode', 'none'); pad.setAttribute('aria-label', 'Game keys');
  pad.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;margin:0;padding:0;border:0;outline:0;opacity:0;pointer-events:none;caret-color:transparent;display:block!important;visibility:visible!important';
  const typing = a => a && a !== pad && (/^(TEXTAREA|SELECT)$/.test(a.tagName) || a.tagName === 'INPUT' && !/^(button|checkbox|color|file|image|radio|range|reset|submit)$/.test(a.type) || a.isContentEditable), idle = a => !a || a === document.body || a === document.documentElement;
  const take = clicked => { const a = document.activeElement; if (!on || !document.body || a === pad || typing(a) || !idle(a) && !(clicked && a.contains(clicked))) return; if (!pad.isConnected) document.body.append(pad); pad.focus({ preventScroll: true }); };
  const start = () => { on = true; take(); };
  addEventListener('keydown', start, true); addEventListener('keyup', start, true); addEventListener('focus', () => take());
  addEventListener('click', e => { const t = e.target; if (e.detail) setTimeout(() => take(t)); }, true); // a button clicked with the mouse gives the keys back; one reached with Tab keeps them
  addEventListener('focusout', () => { if (on) requestAnimationFrame(() => take()); });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start) : start();
})();
