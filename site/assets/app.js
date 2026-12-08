// Migverse — views, history, expanding specs, mobile paging.
const stage = document.querySelector('.stage');
const scenes = Object.fromEntries([...stage.querySelectorAll('[data-scene]')].map(s => [s.dataset.scene, s]));
const doors = Object.fromEntries([...scenes.hero.querySelectorAll('[data-to]')].map(b => [b.dataset.to, b]));
const fromHash = h => (h === '#work' ? 'work' : h === '#skills' ? 'skills' : 'hero');

function show(view, focus = true) {
  const prev = stage.dataset.view;
  if (prev === view) return;
  stage.dataset.view = view;
  for (const [name, el] of Object.entries(scenes)) {
    el.inert = name !== view;
    el.toggleAttribute('data-active', name === view);
  }
  for (const [name, b] of Object.entries(doors)) b.setAttribute('aria-expanded', String(name === view));
  if (view !== 'hero') scenes[view].scrollTop = 0;
  if (focus) (view === 'hero' ? doors[prev] : scenes[view].querySelector('h2'))?.focus({ preventScroll: true });
  dispatchEvent(new CustomEvent('migverse:view', { detail: view }));
}
function home() {
  if (history.state) history.back();
  else { history.replaceState(null, '', location.pathname + location.search); show('hero'); }
}
document.addEventListener('click', ev => {
  const to = ev.target.closest('[data-to]')?.dataset.to;
  if (to === 'work' || to === 'skills') { history.pushState(to, '', '#' + to); show(to); }
  else if (to === 'hero') home();
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && stage.dataset.view !== 'hero') home(); });
addEventListener('popstate', () => show(fromHash(location.hash)));
if (location.hash) show(fromHash(location.hash), false);

// Expanding spec rows (skills)
const spreads = [...document.querySelectorAll('.spread')];
function closeAll(sp) {
  for (const b of sp.querySelectorAll('.more[aria-expanded="true"]')) {
    b.setAttribute('aria-expanded', 'false');
    b.closest('.specs > div')?.classList.remove('open');
  }
}
document.addEventListener('click', ev => {
  const t = ev.target;
  const more = t.closest('.more');
  if (more) {
    const sp = more.closest('.spread'), row = more.closest('.specs > div');
    const was = more.getAttribute('aria-expanded') === 'true';
    closeAll(sp);
    if (!was) { more.setAttribute('aria-expanded', 'true'); row.classList.add('open'); }
    return;
  }
  const dot = t.closest('.pager button');
  if (dot) {
    const sp = dot.closest('.spread');
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    sp.scrollTo({ top: Number(dot.dataset.page) * (sp.scrollHeight - sp.clientHeight), behavior: smooth ? 'smooth' : 'auto' });
  }
  if (!t.closest('.detail')) spreads.forEach(closeAll);
});

// Mobile: the two panels slide sideways as the spread scrolls
const phone = matchMedia('(max-width: 760px) and (min-height: 481px)');
function pan(sp) {
  if (!phone.matches) return sp.style.removeProperty('--pan');
  const max = sp.scrollHeight - sp.clientHeight;
  sp.style.setProperty('--pan', String(max > 0 ? Math.min(1, Math.max(0, sp.scrollTop / max)) : 0));
}
for (const sp of spreads) {
  sp.addEventListener('scroll', () => pan(sp), { passive: true });
  new ResizeObserver(() => pan(sp)).observe(sp);
  new MutationObserver(() => { if (!sp.hasAttribute('data-active')) closeAll(sp); }).observe(sp, { attributes: true, attributeFilter: ['data-active'] });
}

// Mobile hero: open centred on the two portraits
const small = matchMedia('(max-width: 760px)');
const face = scenes.hero.querySelector('[data-face]'), coin = scenes.hero.querySelector('[data-coin]') || face;
let touched = false;
function centre() {
  if (touched || !small.matches) return;
  const h = scenes.hero, top = h.getBoundingClientRect().top - h.scrollTop;
  h.scrollTop = (coin.getBoundingClientRect().top + face.getBoundingClientRect().bottom) / 2 - top - h.clientHeight / 2;
}
for (const t of ['touchstart', 'wheel', 'keydown', 'pointerdown']) scenes.hero.addEventListener(t, () => (touched = true), { once: true, passive: true });
centre(); document.fonts.ready.then(centre); addEventListener('resize', centre);

// Copy buttons (e.g. a Discord handle): <button data-copy="name">
const toast = document.querySelector('.toast');
let toastT;
document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-copy]');
  if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); toast.textContent = 'Copied ' + b.dataset.copy; }
  catch { toast.textContent = b.dataset.copy; }
  toast.setAttribute('data-on', ''); clearTimeout(toastT); toastT = setTimeout(() => toast.removeAttribute('data-on'), 1800);
});
