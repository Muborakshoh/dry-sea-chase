// ───────────────────────── Корабли: кладбище и остов, сквозь который едем ─────────────────────────
const rustO = {
  vp: 'attribute float aM; varying float vM; varying vec3 vNo;', vm: 'vM=aM; vNo=normal;', fp: 'varying float vM; varying vec3 vNo; float rst;',
  color: `{ vec3 a=abs(vNo); vec2 q=a.y>.7?vO.xz:(a.x>a.z?vO.zy:vO.xy); vec4 n=texture2D(uN,q/19.), m=texture2D(uN,q/4.3), st=texture2D(uN,vec2(q.x/5.,q.y/60.));
    if(vM>.5&&vM<1.5&&n.r*.62+m.a*.38>.655) discard;                   // коррозия проела обшивку
    rst=smoothstep(.36,.60,n.r*.55+st.a*.45+(vM>.5?.03:.0)-.02*a.y); vec3 rc=mix(vec3(.085,.036,.022),vec3(.36,.135,.05),smoothstep(.3,.75,m.r)); rc=mix(rc,vec3(.48,.24,.10),smoothstep(.62,.8,m.a)*.5);
    diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.5*st.r),rc,rst*.93);
    float pl=min(smoothstep(.0,.05,abs(fract(q.x/3.)-.5)),smoothstep(.0,.04,abs(fract(q.y/2.2)-.5))); diffuseColor.rgb*=mix(.62,1.,pl);
    if(!gl_FrontFacing) diffuseColor.rgb*=.55; }`,
  normal: `{ vec3 w=vNo; float sd=smoothstep(.55,.85,nW.y+(texture2D(uN,vW.xz/7.).r-.5)*.7); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.40,.22),sd*.85); vec4 b=texture2D(uN,vO.zy/2.6+vO.xx/3.); nW=normalize(nW+(b.rga-.5)*.22); }`,
  rough: `roughnessFactor=mix(.6,.93,rst);`
};
const rustMat = makeMat({ vertexColors: true, side: THREE.DoubleSide, metalness: .15 }, rustO);
const SHIP = [
  { len: 78, B: 7, D: 10, hull: 0x2b3f4d, low: 0x6d2318, house: 'aft', masts: 2 },
  { len: 34, B: 4.3, D: 6, hull: 0x9a9484, low: 0x2c4a4a, house: 'fore', masts: 1 },
  { len: 132, B: 11, D: 14, hull: 0x3a1f1a, low: 0x571d13, house: 'aft', masts: 3 },
  { len: 52, B: 5.5, D: 8, hull: 0x6f6a5c, low: 0x7a3a1c, house: 'mid', masts: 2 }];
function shipGeo(o, seed) {
  const k = new Kit(), R = rng(seed), H1 = col(o.hull), H2 = col(o.low), W = col(0xb8b09c), D = col(0x2a2520), G = col(0x0a0a0a), nu = 26, nv = 8, pts = [];
  const deckY = u => o.D * (1 + .32 * pow(clamp((u - .62) / .38), 2) + .08 * pow(clamp((.2 - u) / .2), 2));
  const half = u => o.B * (u > .68 ? sqrt(max(0, 1 - pow((u - .68) / .32, 2.1))) : u < .14 ? .72 + .28 * sin(u / .14 * PI / 2) : 1);
  const X = (u, v) => { const f = u > .6 ? (u - .6) / .4 : 0; return half(u) * mix(1, .35 + .65 * v, f) * pow(clamp(v * 1.02), mix(.17, .55, f + (u < .1 ? .3 : 0))); };
  for (let i = 0; i <= nu; i++) { const u = i / nu, row = []; for (let j = 0; j <= nv; j++) { const v = j / nv, rake = u > .8 ? (u - .8) * 5 * v * o.D * .42 : 0; row.push([X(u, v), v * deckY(u), -(u - .5) * o.len - rake]); } pts.push(row); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) for (const s of [-1, 1]) { const p = (a, b) => V3(s * pts[a][b][0], pts[a][b][1], pts[a][b][2]); const c = j < 3 ? H2 : H1, a = p(i, j), b = p(i + 1, j), d = p(i + 1, j + 1), e = p(i, j + 1); s > 0 ? k.quad(a, b, d, e, c, 1) : k.quad(a, e, d, b, c, 1); }
  for (let j = 0; j < nv; j++) { const a = pts[0][j], b = pts[0][j + 1]; k.quad(V3(-a[0], a[1], a[2]), V3(a[0], a[1], a[2]), V3(b[0], b[1], b[2]), V3(-b[0], b[1], b[2]), H1, 1); }
  for (let i = 0; i < nu; i++) { const a = pts[i][nv], b = pts[i + 1][nv], y = -.9; k.quad(V3(-a[0], a[1] + y, a[2]), V3(a[0], a[1] + y, a[2]), V3(b[0], b[1] + y, b[2]), V3(-b[0], b[1] + y, b[2]), D, 1); }
  const zu = u => -(u - .5) * o.len, hu = o.house === 'aft' ? .13 : o.house === 'fore' ? .66 : .45, dy = deckY(hu) - 1, hw = o.B * 1.55, hz = zu(hu), fl = o.D > 12 ? 5 : o.D > 7 ? 3 : 2;
  for (let f = 0; f < fl; f++) { const w = hw * (1 - f * .09), l = o.len * .13 * (1 - f * .13), y = dy + f * 2.7 + 1.35; k.box(w, 2.7, l, 0, y, hz, W, 0); k.box(w + .7, .14, l + 1, 0, y + 1.35, hz, D, 0); const nw = floor(w / 1.7); for (let i = 0; i < nw; i++) for (const s of [-1, 1]) if (R() > .12) k.box(.8, .8, .1, (i - (nw - 1) / 2) * 1.6, y + .3, hz + s * (l / 2 + .02), G, 2); for (const s of [-1, 1]) for (let i = 0; i < floor(l / 1.9); i++) k.box(.1, .8, .8, s * (w / 2 + .02), y + .3, hz + (i - l / 3.8 + .5) * 1.8, G, 2); }
  const ty = dy + fl * 2.7; k.cyl(o.B * .2, o.D * .38, 0, ty + o.D * .15, hz + o.len * .03, col(0x7c2a1a), 0, .08, 0, 0, 12, o.B * .17); k.cyl(o.B * .21, .8, 0, ty + o.D * .26, hz + o.len * .03, D, 0, .08, 0, 0, 12);
  k.cyl(.12, 6, 0, ty + 3, hz - o.len * .04, D, 0); k.box(2.6, .1, .1, 0, ty + 4.6, hz - o.len * .04, D, 0);
  for (let i = 0; i < o.masts; i++) { const u = o.house === 'aft' ? mix(.34, .82, i / max(1, o.masts - 1)) : o.house === 'fore' ? .2 : [.2, .75][i], y = deckY(u) - 1, z = zu(u), h = o.D * 1.25; k.cyl(.3, h, 0, y + h / 2, z, W, 0, R() * .1 - .05, 0, R() * .1 - .05, 7, .16); k.box(o.B * .9, .25, .25, 0, y + h * .7, z, W, 0); for (const s of [-1, 1]) if (R() > .25) k.beam(V3(s * .8, y + 1.2, z), V3(s * (1.5 + R() * 3), y + h * (.35 + R() * .5), z + (R() > .5 ? 1 : -1) * o.len * .11), .22, .22, col(0x9c7a30), 0, V3(0, 1, 0)); k.beam(V3(0, y + h * .95, z), V3(0, y, z - o.len * .1), .05, .05, D, 0, V3(1, 0, 0)); }
  for (let i = 0; i < 4; i++) { const u = .3 + i * .13; if (abs(u - hu) > .1) k.box(o.B * 1.1, 1, o.len * .085, 0, deckY(u) - .5, zu(u), col(0x5b4a35), 0, 0, 0, R() * .04); }
  for (let i = 2; i < nu - 1; i++) for (const s of [-1, 1]) if (R() > .35) { const a = pts[i][nv], b = pts[i + 1][nv]; k.box(.07, 1.1, .07, s * a[0], a[1] + .5, a[2], W, 0); if (R() > .3) k.beam(V3(s * a[0], a[1] + 1, a[2]), V3(s * b[0], b[1] + 1, b[2]), .06, .06, W, 0, V3(0, 1, 0)); }
  return k.build();
}
const shipG = SHIP.map((o, i) => shipGeo(o, 40 + i));
function addShip(t, s, side, yaw, roll, pitch = 0, bury = .22) { const m = new THREE.Mesh(shipG[t], rustMat), x = roadX(s) + side; m.rotation.set(pitch, yaw, roll, 'YXZ'); return place(m, s, x, -SHIP[t].D * bury, hAt1(x, s)); }
function hAt1(x, s) { const d = DUNE; DUNE = 1; const h = hAt(x, s); DUNE = d; return h; }
[[0, 1330, 34, .25, .22], [1, 1300, -24, -.5, -.32], [2, 1470, -62, .16, -.14], [3, 1395, 62, -.9, .3], [1, 1425, 20, 1.2, .42], [0, 1545, 48, 2.7, -.2], [3, 1540, -27, .5, .36, .1], [2, 1700, 88, -.42, .2], [1, 1625, -18, 2.2, -.4], [3, 1655, 27, -.2, -.28], [0, 1720, -52, .7, .3], [1, 1765, 24, .9, .22, -.12],
  // дальний план — его размывает атмосфера
  [2, 1400, 190, .5, .1], [0, 1520, -190, 1.1, .2], [2, 1640, -260, .2, -.1], [2, 1790, 250, 1.3, .12], [0, 1840, 170, .3, -.2], [2, 1950, -300, .9, .1], [2, 250, 210, .35, .12], [0, 330, -170, -.6, -.25], [3, 210, -95, .8, .3], [2, 420, -290, 1.2, .1], [0, 960, 120, .4, .2], [2, 1010, -200, -.3, -.12], [1, 925, -46, .9, .4], [3, 2340, 80, .5, -.25], [2, 2450, -210, .25, .1], [0, 2500, 160, -.8, .2]]
  .forEach(a => addShip(...a));

// Остов: шпангоуты через 4 м, стрингеры, рваная обшивка, палубные бимсы
{
  const k = new Kit(), R = rng(9), n = 38, hz = i => (i - n / 2) * 4, S = col(0x54382a), S2 = col(0x3b2a22), PL = col(0x4a4b48), PR = col(0x6b2a1b);
  const sec = h => 9.4 + 3.4 * smooth(-2, 6, h) - 1.1 * smooth(12, 20, h), hs = [-2, 1, 4, 7, 10, 13, 16, 19.5];
  for (let i = 0; i <= n; i++) { const e = min(i, n - i), top = e < 3 ? 3 + e * 2 : 7;                // к торцам корпус разорван
    for (const s of [-1, 1]) { const cut = min(top, R() < .1 ? 5 : 7); for (let j = 0; j < cut; j++) k.beam(V3(s * sec(hs[j]), hs[j], hz(i)), V3(s * sec(hs[j + 1]), hs[j + 1] + .08, hz(i)), .9, .32, S, 0); if (cut === 7) k.box(1.5, 1.3, .2, s * (sec(19) - .8), 18.4, hz(i), S, 0, 0, 0, s * .6); }
    if (e > 2) { const q = R(), w = sec(19.5); if (q < .62) k.box(2 * w, .62, .3, 0, 19.4, hz(i), S, 0); else if (q < .85) { const s = R() < .5 ? -1 : 1, l = w * (.5 + R() * .6); k.beam(V3(s * w, 19.4, hz(i)), V3(s * (w - l), 19.4 - l * (.15 + R() * .7), hz(i) + R() * 2 - 1), .3, .55, S, 0, V3(0, 1, 0)); } } }
  for (const s of [-1, 1]) for (const h of [2.6, 8.5, 14.5, 18.9]) k.beam(V3(s * (sec(h) - .25), h, hz(1)), V3(s * (sec(h) - .25), h, hz(n - 1)), .5, .26, S2, 0, V3(0, 1, 0));
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (let j = 0; j < 7; j++) { const e = min(i, n - 1 - i); let p = s < 0 ? [.04, .3, .5, .72, .8, .8, .74][j] : [.02, .06, .14, .24, .38, .5, .5][j]; if (e < 5) p += (5 - e) * .13 * (j / 3); if (R() < p) continue;
    const a = V3(s * (sec(hs[j]) + .46), hs[j], hz(i)), b = V3(s * (sec(hs[j]) + .46), hs[j], hz(i + 1)), c = V3(s * (sec(hs[j + 1]) + .46), hs[j + 1], hz(i + 1)), d = V3(s * (sec(hs[j + 1]) + .46), hs[j + 1], hz(i)); if (R() < .12) { c.x += s * (.6 + R() * 1.4); d.x += s * R(); } k.quad(a, b, c, d, j < 3 ? PR : PL, 1); }
  for (let i = 3; i < n - 3; i++) { for (let j = 0; j < 4; j++) if (R() < .24) { const w = sec(19.5) / 2; k.box(w, .1, 4, (j - 1.5) * w, 19.75, hz(i) + 2, PL, 1); } for (const s of [-1, 1]) { if (R() < .55) k.box(2.6, .14, 4, s * (sec(9) - 1.2), 9.1, hz(i) + 2, PL, 1); if (R() < .5) k.box(.1, 9.6, .1, s * (sec(9) - 2.4), 14.2, hz(i), S2, 0); } }
  for (const [z, w, h] of [[-26, 13, 9.5], [30, 14, 10.5]]) { const sh = new THREE.Shape(), ho = new THREE.Path(); for (let i = 0; i <= 8; i++) { const y = -2 + i * 2.6; i ? sh.lineTo(sec(y), y) : sh.moveTo(sec(y), y); } for (let i = 8; i >= 0; i--) { const y = -2 + i * 2.6; sh.lineTo(-sec(y), y); }
    for (let i = 0; i <= 18; i++) { const a = i / 18 * PI * 2, q = 1 + (R() - .5) * .28, x = cos(a) * w * .56 * q, y = max(-1.5, 3.6 + sin(a) * h * .72 * q); i ? ho.lineTo(x, y) : ho.moveTo(x, y); } sh.holes.push(ho); k.geo(new THREE.ShapeGeometry(sh), TRS(0, 0, z), PL, 0); }
  for (let i = 0; i < 16; i++) { const z = hz(4 + floor(R() * 30)), x = (R() - .5) * 18, l = 3 + R() * 7; k.box(.07, l, .07, x, 19.2 - l / 2, z, S2, 0, R() * .12, 0, R() * .16 - .08); }
  for (let i = 0; i < 26; i++) { const s = R() < .5 ? -1 : 1; k.box(.4 + R() * 2.4, .16, 1 + R() * 3, s * (8.6 + R() * 2.4), .6 + R() * .8, (R() - .5) * 140, R() < .5 ? PL : S, 0, R() * .7, R() * 3, R() * .8); }
  const m = new THREE.Mesh(k.build(), rustMat), s = (Z.hull[0] + Z.hull[1]) / 2; place(m, s, 0, 0);
  // оторванный нос рядом с выходом
  const b = new THREE.Mesh(shipG[2], rustMat); b.rotation.set(-.1, 2.75, .5, 'YXZ'); b.scale.setScalar(.72); place(b, 1262, -78, -4);
}
