// Kontrol sentuh: sisi kiri = tuas jalan/setir (dorong penuh = lari), sisi kanan = melihat.
export const isTouch = matchMedia('(pointer: coarse)').matches;
export function initTouch(el, keys, look) {
  if (!isTouch) return;
  document.documentElement.classList.add('touch');
  const base = document.querySelector('#stick'), nub = base.firstElementChild, R = 52; let mv = null, lk = null;
  const set = (x, y) => { const l = Math.hypot(x, y); keys.KeyD = x > .35; keys.KeyA = x < -.35; keys.KeyW = y < -.35; keys.KeyS = y > .35; keys.ShiftLeft = l > .97 && y < -.5; };
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return; e.preventDefault(); el.setPointerCapture?.(e.pointerId);
    if (e.clientX < innerWidth * .45 && !mv) { mv = { id: e.pointerId, x: e.clientX, y: e.clientY }; base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px'; base.classList.add('on'); }
    else if (!lk) lk = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  el.addEventListener('pointermove', (e) => {
    if (mv?.id === e.pointerId) { let x = (e.clientX - mv.x) / R, y = (e.clientY - mv.y) / R; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; nub.style.transform = `translate(${x * R}px,${y * R}px)`; set(x, y); }
    else if (lk?.id === e.pointerId) { look((e.clientX - lk.x) * 2.2, (e.clientY - lk.y) * 2.2); lk.x = e.clientX; lk.y = e.clientY; }
  });
  const end = (e) => { if (mv?.id === e.pointerId) { mv = null; set(0, 0); nub.style.transform = ''; base.classList.remove('on'); } else if (lk?.id === e.pointerId) lk = null; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
