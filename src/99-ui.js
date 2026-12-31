// ───────────────────────── Управление ─────────────────────────
const $ = q => document.querySelector(q), stepsEl = $('#steps'), placesEl = $('#places');
const PLACES = [['Дюны', 90], ['Ущелье', 455], ['Остов', 1040], ['Кладбище', 1262], ['Скалы', 1835]];
stepsEl.innerHTML = STEPS.slice(0, NSTEP).map((n, i) => `<button id="st${i}" data-i="${i}" title="${n}"><b>${i}</b><span>${n}</span></button>`).join('');
placesEl.innerHTML = PLACES.map(([n, s], i) => `<button id="pl${i}" data-s="${s}">${n}</button>`).join('');
function setStep(i) { step = clamp(i, 0, NSTEP - 1); stepsEl.querySelectorAll('button').forEach((b, j) => { b.setAttribute('aria-pressed', j === step); b.classList.toggle('on', j <= step); if (j === step) stepsEl.scrollLeft = b.offsetLeft - (stepsEl.clientWidth - b.offsetWidth) / 2; }); }
stepsEl.onclick = e => { const b = e.target.closest('button'); if (b) setStep(+b.dataset.i); };
placesEl.onclick = e => { const b = e.target.closest('button'); if (b) goto(+b.dataset.s); };
const cv = renderer.domElement;
cv.onpointerdown = e => { drag = [e.clientX, e.clientY, orbitT, liftT]; try { cv.setPointerCapture(e.pointerId); } catch {} };
cv.onpointermove = e => { if (drag) { orbitT = drag[2] - (e.clientX - drag[0]) * .006; liftT = clamp(drag[3] + (e.clientY - drag[1]) * .004, -.35, 1.6); } };
cv.onpointerup = cv.onpointercancel = () => { drag = null; }; cv.ondblclick = () => { orbitT = liftT = 0; };
addEventListener('keydown', e => { if (e.key >= '0' && e.key <= '8') setStep(+e.key); else if (e.code === 'KeyH') document.body.classList.toggle('bare'); else if (e.code === 'Space' && e.target === document.body) { paused = !paused; e.preventDefault(); } });
let paused = false, last = 0, fpsT = 0, fpsN = 0; addEventListener('resize', size);
function loop(now) { requestAnimationFrame(loop); const ms = now - last; last = now; if (ms <= 0) return; govern(ms); fpsN++; fpsT += ms; if (fpsT > 700) { $('#fps').textContent = Math.round(1000 * fpsN / fpsT) + ' к/с'; fpsT = fpsN = 0; } if (!paused) update(min(ms / 1000, .05)); render(); }
setStep(NSTEP - 1); size(); goto(60);
window.chase = { goto, setStep, update, render, renderer, hero, lead, f, Q, U, size, camera, scene, look: (o, l) => { orbitT = orbit = o; liftT = lift = l; } };
if (!window.MANUAL) (async () => { update(.016); await renderer.compileAsync(scene, camera); render(); document.body.classList.add('ready'); last = performance.now(); requestAnimationFrame(loop); })();
