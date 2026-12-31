// ───────────────────────── Камера, шаги, кадр ─────────────────────────
const STEPS = ['Ровный песок', 'Domain Warping', 'Voronoi Noise', 'Cascaded Shadow Maps', 'Atmospheric Scattering', 'GPU Particles', 'Raymarching', 'Молния', 'Обломки'];
let step = NSTEP - 1, T = 0, tick = 0, orbit = 0, lift = 0, orbitT = 0, liftT = 0, drag = null, shake = 0, fov = 58, snap = true;
const camP = V3(), look = V3(), camS = () => -camP.z;
const cSunA = col(0xfff3e0), cSunB = col(0xffb273), cAmbA = col(0xa9c4e6), cAmbB = col(0xa98a78), cGrA = col(0xa08664), cGrB = col(0x7a5038), tmpC = col(0);
function goto(s) { hero.reset(s); lead.reset(s + 36); snap = true; for (let i = 0; i < TRN; i++) { const x = roadX(i * CELL); trackData.set([x, 0, x, 0], i * 4); } for (const h of hooks) h.reset && h.reset(); }
function rebase() { for (const c of [hero, lead]) { c.s -= L; } camP.z += L; look.z += L; for (const h of hooks) h.shift && h.shift(L); }

function drive(dt) {
  const zs = mod(hero.s, L), inHull = win(zs, Z.hull[0] - 40, Z.hull[1], 30), inC = win(zs, Z.canyon[0], Z.canyon[1], 30);
  const wob = (1 - inHull) * (1 - .6 * inC), n = max(1, Math.ceil(dt / .009)), h = dt / n;
  const vT = 29 - 6 * inHull - 3 * inC, gap = 30 + 9 * sin(T * .23) - 6 * inHull;
  for (let i = 0; i < n; i++) {
    hero.step(h, vT + 1.5 * sin(T * .31), roadX(hero.s) + wob * 2.6 * sin(T * .47));
    lead.step(h, clamp(vT + (hero.s + gap - lead.s) * .7, 12, 42), roadX(lead.s) + wob * 3 * sin(T * .39 + 2) + .8);
  }
  for (const [c, o] of [[hero, 0], [lead, 2]]) { const a = floor(c.s / CELL), b = c.tl ?? a; for (let i = abs(a - b) > 40 ? a : b; i <= a; i++) { const k = mod(i, TRN) * 4; trackData[k + o] = c.x; trackData[k + o + 1] = c.on ? 1 : 0; const q = mod(i + 60, TRN) * 4; trackData[q + o + 1] = 0; } c.tl = a; }
  trackTex.needsUpdate = true; hero.pose(); lead.pose();
}
function chase(dt) {
  orbit += (orbitT - orbit) * min(1, dt * 6); lift += (liftT - lift) * min(1, dt * 6);
  const zs = mod(hero.s, L), tight = max(win(zs, Z.hull[0] - 10, Z.hull[1], 25), win(zs, Z.canyon[0], Z.canyon[1], 30) * .5), a = hero.yaw * .75 + orbit + .10 * sin(T * .19), D = 9.6 - tight * 1.2, Hc = 3.7 + 5 * lift;
  const tx = hero.x + sin(a) * D, ts = hero.s - cos(a) * D, gy = hAt(tx, ts), ty = max(gy + 1.35, hero.y + Hc - .6);
  if (snap) { camP.set(tx, ty, -ts); look.set(hero.x, hero.y + 1.2, -hero.s - 8); }
  camP.x += (tx - camP.x) * (1 - exp(-dt * 7)); camP.z += (-ts - camP.z) * (1 - exp(-dt * 26)); camP.y += (ty - camP.y) * (1 - exp(-dt * (ty > camP.y ? 5 : 3.2))); camP.y = max(camP.y, hAt(camP.x, -camP.z) + 1);
  const fx = hero.x + (roadX(hero.s + 14) - roadX(hero.s)) * .5 * cos(orbit) - sin(a) * 7, fz = -hero.s - cos(a) * 7; look.x += (fx - look.x) * (1 - exp(-dt * 6)); look.y += (hero.y + 1.25 + (gy - hero.y) * .1 - look.y) * (1 - exp(-dt * 8)); look.z = fz;
  if (hero.slam > .1) shake = max(shake, hero.slam); shake *= exp(-dt * 5); const q = calm ? 0 : shake * .16 + .012;
  camera.position.set(camP.x + sin(T * 47) * q * .6, camP.y + sin(T * 61 + 1) * q, camP.z); camera.up.set(sin(-hero.r * .25 - hero.vx * .002), 1, 0).normalize(); camera.lookAt(look);
  const fT = 58 + clamp(hero.v - 24, 0, 8) * .7 + (hero.air > .1 ? 5 : 0); fov += (fT - fov) * min(1, dt * 3); camera.fov = fov * (camera.aspect < 1 ? 1.25 : 1); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); snap = false;
}
const ease = [0, 1.6, 2.4, 1.2, 2, .8, 2.5, .5, .8];
function update(dt) {
  T += dt; tick++; for (let i = 1; i < 9; i++) f[i] = clamp(f[i] + (step >= i ? dt : -dt) / ease[i]);
  DUNE = f[1] * f[1] * (3 - 2 * f[1]); if (hero.s > L + 200) rebase();
  U.uT.value = T % 4096; U.uDune.value = DUNE; U.uVoro.value = f[2]; U.uAtmo.value = f[4]; U.uStorm.value = f[6];
  drive(dt); chase(dt); updatePlaced(camS()); U.uCam.value.copy(camera.position);
  const a = f[4], st = f[6]; U.uSunCol.value.copy(cSunA).lerp(cSunB, a).multiplyScalar(mix(3.4, 4.3, a)); U.uAmb.value.copy(cAmbA).lerp(cAmbB, a);
  { const s = mod(hero.s, L); U.uShade.value = f[4] * max(win(s, Z.canyon[0] + 20, Z.canyon[1] - 45, 60) * .75, win(s, Z.hull[0], Z.hull[1] - 20, 30) * .45); }
  for (const l of csm.lights) { l.color.copy(cSunA).lerp(cSunB, a); l.intensity = mix(3.5, 4.6, a); l.shadow.intensity = f[3]; }
  hemi.color.copy(cAmbA).lerp(cAmbB, a); hemi.groundColor.copy(cGrA).lerp(cGrB, a); hemi.intensity = mix(1.5, 1.35, a) * (1 - .22 * st);
  for (const h of hooks) h.update && h.update(dt);
  hero.slam = lead.slam = 0;
}
function render() {
  // ── Cascaded Shadow Maps: ближний каскад — каждый кадр, дальние — по очереди
  csm.updateFrustums(); csm.update(); csm.lights.forEach((l, i) => { l.shadow.needsUpdate = f[3] > 0 && (i === 0 || (i === 1 ? tick % 2 === 0 : tick % 4 === 1) || csm.dirty > 0); }); csm.dirty = max(0, (csm.dirty ?? 3) - 1);
  renderer.info.reset(); for (const h of hooks) h.pre && h.pre(); renderer.setRenderTarget(null); renderer.render(scene, camera);
}
// ── Качество подстраивается под видеокарту
const Q = { k: lite ? .8 : 1, ema: 16, t: 0, up: 0 };
function size() { const w = innerWidth, h = innerHeight, r = min(devicePixelRatio || 1, 1.75) * Q.k * min(1, sqrt(3.4e6 / (w * h * min(devicePixelRatio, 1.75) ** 2))); renderer.setPixelRatio(max(.4, r)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.getDrawingBufferSize(U.uRes.value); for (const h of hooks) h.size && h.size(U.uRes.value); csm.dirty = 3; }
function govern(ms) { if (ms > 1500) return; ms = min(ms, 120); Q.ema += (ms - Q.ema) * .06; Q.t += ms; if (Q.t < 900) return; Q.t = 0;
  if (Q.ema > 20.5 && Q.k > .42) { Q.k = max(.42, Q.k * .86); Q.up = 0; size(); } else if (Q.ema < 17.4 && Q.k < 1 && ++Q.up > 6) { Q.k = min(1, Q.k * 1.08); Q.up = 0; size(); } for (const h of hooks) h.quality && h.quality(Q.k); }
