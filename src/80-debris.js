// ───────────────────────── Шаг 8. Летящие обломки ─────────────────────────
{
  const R = rng(66), S = col(0x5a3a28), P = col(0x54605c), W = col(0x8d8570), Y = col(0x9a4a22);
  const plate = new Kit(); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const v = (a, b) => V3((a - 2) * .62, .34 * sin(a * 1.1) + .2 * cos(b * 1.7 + a), (b - 1.5) * .7 + (a === 4 ? .3 * sin(b * 5) : 0)); plate.quad(v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j), P, 1); } for (let i = 0; i < 2; i++) plate.box(.1, .12, 2, -.6 + i * 1.2, .3, 0, S, 0);
  const beam = new Kit(); beam.box(.3, .05, 3.4, 0, .17, 0, S, 0); beam.box(.3, .05, 3.4, 0, -.17, 0, S, 0); beam.box(.05, .34, 3.4, 0, 0, 0, S, 0); beam.box(.5, .4, .06, .1, 0, 1.2, Y, 0, 0, .4);
  const drum = new Kit(); drum.cyl(.36, 1.05, 0, 0, 0, Y, 0, 0, 0, 0, 14); for (const y of [-.5, -.17, .17, .5]) drum.cyl(.385, .05, 0, y, 0, S, 0, 0, 0, 0, 14);
  const crate = new Kit(); for (let i = 0; i < 4; i++) { crate.box(1.1, .05, .24, 0, .5, -.42 + i * .28, W, 0); crate.box(1.1, .24, .05, 0, -.42 + i * .28, .52, W, 0); crate.box(.05, .24, 1.1, .52, -.42 + i * .28, 0, W, 0); } crate.box(1.1, .06, 1.1, 0, -.5, 0, W, 0, .1);
  const kinds = [[plate, lite ? 12 : 18], [beam, lite ? 10 : 15], [drum, 9], [crate, 9]], items = [];
  const meshes = kinds.map(([k, n]) => { const m = new THREE.InstancedMesh(k.build(), rustMat, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); for (let i = 0; i < n; i++) items.push({ m, i, p: V3(0, -999, 0), v: V3(), q: new THREE.Quaternion(), w: V3(), sc: m.instanceMatrix && kinds[0][0] === k ? .5 + R() * R() * 1.7 : .65 + R() * .6, drag: k === plate ? 1.5 : .55, on: false }); return m; });
  const spawn = (o, first) => { const ahead = first ? 20 + random() * 170 : 90 + random() * 110, s = hero.s + ahead, rx = roadX(s), side = random() < .82 ? -1 : 1, x = rx + side * (14 + random() * 42); o.p.set(x, hAt(x, s) + 1 + random() * 16, -s); o.v.set(-side * (11 + random() * 14), 2 + random() * 7, 4 + random() * 12); o.w.set(random() - .5, random() - .5, random() - .5).multiplyScalar(14); o.on = true; };
  // крупные куски, которые кружит вокруг воронки
  const NO = 110, orb = new THREE.InstancedMesh(plate.build(), rustMat, NO), od = Array.from({ length: NO }, () => ({ a: R() * 6.28, h: pow(R(), 1.3), k: .8 + R() * .9, s: 4 + R() * R() * 15, w: R() * 3 })); orb.frustumCulled = false; orb.castShadow = false; scene.add(orb);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V3(), sc = V3(), ax = V3(); let started = false;
  hooks.push({ reset() { started = false; }, shift(l) { for (const o of items) o.p.z += l; }, update(dt) {
    const on = f[8] > .01; for (const m of meshes) m.visible = on; orb.visible = on; if (!on) { started = false; return; } if (!started) { items.forEach(o => spawn(o, true)); started = true; }
    const gust = .75 + .45 * sin(T * .7) + .3 * sin(T * 1.9);
    for (const o of items) { const s = -o.p.z; if (s < hero.s - 26 || abs(o.p.x - roadX(s)) > 75) spawn(o); const zs = mod(-o.p.z, L), tight = zs > Z.canyon[0] - 5 && zs < Z.canyon[1] + 5 || zs > Z.hull[0] - 5 && zs < Z.hull[1] + 5;
      const g = hAt(o.p.x, -o.p.z), h = o.p.y - g, lift = o.drag * gust * (h < 9 ? 7.4 : 3) * (.75 + .5 * sin(T * 1.3 + o.i * 2.1)); o.v.x += (15 * gust - o.v.x) * o.drag * .5 * dt; o.v.z += (3 - o.v.z) * o.drag * .3 * dt; o.v.y += (lift - 9.8) * dt; o.p.addScaledVector(o.v, dt);
      const r = .45 * o.sc; if (o.p.y < g + r) { o.p.y = g + r; if (o.v.y < -4 && !tight && f[5] > .5) puff(o.p.x, g + .3, o.p.z, o.v.x * .3, 1.5, o.v.z * .3, 1.2 + o.sc * .6); o.v.y = abs(o.v.y) * (.3 + random() * .3) + (random() < .1 ? 4 * gust : 0); o.v.x *= .86; o.v.z *= .86; o.w.set(o.v.z * .5 + (random() - .5) * 4, (random() - .5) * 5, -o.v.x * .55); }
      // не залетать в машины и в камеру
      for (const c of [hero.mesh.position, lead.mesh.position, camera.position]) { const dx = o.p.x - c.x, dy = o.p.y - c.y, dz = o.p.z - c.z, d2 = dx * dx + dy * dy + dz * dz, R0 = (c === camera.position ? 6.5 : 3.6) + o.sc; if (d2 < R0 * R0) { const d = sqrt(d2) || 1; o.v.x += dx / d * 60 * dt; o.v.y += (abs(dy) / d * 40 + 30) * dt; o.p.x += dx / d * (R0 - d) * min(1, dt * 9); o.p.y += (R0 - d) * min(1, dt * 9); } }
      const wl = o.w.length(); if (wl > .01) { q.setFromAxisAngle(ax.copy(o.w).divideScalar(wl), wl * dt); o.q.premultiply(q).normalize(); } M.compose(o.p, o.q, sc.setScalar(tight ? 0 : o.sc * f[8])); o.m.setMatrixAt(o.i, M); }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
    od.forEach((o, i) => { const h = (o.h + T * .012 * o.k) % 1, y = 12 + h * 420, r = (60 + 62 * h + 210 * h * h * h) * o.k, a = o.a + T * (.95 - .45 * h) / o.k, hh = y / 470; p.set(STORM_C.x + 70 * sin(y * .0085 + T * .35) * (1 - .5 * hh) + cos(a) * r, y, STORM_C.z + sin(a) * r).add(camera.position); M.compose(p, q.setFromEuler(e.set(T * o.w, a, T * 1.3)), sc.setScalar(o.s * f[8] * min(1, h * 12, (1 - h) * 8))); orb.setMatrixAt(i, M); }); orb.instanceMatrix.needsUpdate = true;
  } });
}
