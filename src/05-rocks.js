// ───────────────────────── Скалы, арки и ущелье ─────────────────────────
const rockMat = makeMat({ flatShading: false }, {
  fp: 'float sn;', color: `{ vec4 n=texture2D(uN,vW.xz/41.), a=texture2D(uN,vec2(vW.x+vW.z,vW.y*2.2)/17.), f=texture2D(uN,vec2(vW.x-vW.z,vW.y*3.)/4.2);
    float y=vO.y+(n.r-.5)*4.; float b=.5+.5*sin(y*1.9+sin(y*.7)*2.), b2=smoothstep(.35,.65,texture2D(uN,vec2(.37,y/38.)).r);
    vec3 c=mix(vec3(.22,.095,.055),vec3(.46,.22,.12),b2); c=mix(c,vec3(.58,.36,.21),b*b*.45); c*=.55+.75*a.r*f.a*1.6; diffuseColor.rgb=c; sn=0.; }`,
  normal: `{ float g0=nW.y; vec4 a=texture2D(uN,vec2(vW.x+vW.z,vW.y*1.6)/9.), b=texture2D(uN,vec2(vW.x-vW.z,vW.y*2.5)/3.); nW=normalize(nW+(vec3(a.r,a.a,a.g)-.5)*.9+(vec3(b.a,b.r,b.g)-.45)*.5); sn=smoothstep(.45,.8,g0*.75+nW.y*.3); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.43,.24),sn*.9); }`, rough: 'roughnessFactor=.94;'
});
function gridGeo(nu, nv, f) { const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; ix.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = sqrt(x * x + y * y + z * z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } return g; }
const n3 = (x, y, z) => pn(x + z * .71 + 40, y + z * .43 + 40, 256) + .5 * pn(x * 2.1 - z * 1.3 + 90, y * 2.1 + z * 1.7 + 90, 256);
const ledge = (y, q) => { const t = y / 3.4 + q, f = t - floor(t); return (mix(PERM[(floor(t) - 1) & 255], PERM[floor(t) & 255], smooth(0, .3, f)) / 255 - .5) * .24 + (smooth(0, .18, f) - smooth(.55, 1, f)) * .07; };
const butteG = [0, 1, 2, 3].map(k => { const Hh = [34, 26, 44, 20][k], R = [13, 16, 11, 9][k], ex = [1.25, 1, 1.1, 1.3][k];
  return gridGeo(64, 44, (u, v) => { const a = -u * PI * 2, vv = min(1, v / .9), y = -4 + (Hh + 4) * vv, c = cos(a), s = sin(a), nn = n3(c * 1.4 + k * 9, y / 13, s * 1.4), cr = abs(n3(c * 3 + k * 5, y / 30, s * 3)); let r = R * (1.12 - .34 * vv + .3 * pow(1 - vv, 4)) * (1 + .42 * nn + .55 * ledge(y, k * .37) - .22 * (1 - smooth(0, .55, cr))); if (v > .9) r *= max(0, 1 - (v - .9) / .1); return [c * r * ex, y + (v > .9 ? 1.2 * (v - .9) * 10 : 0) + nn * 1.6 * vv, s * r]; }); });
const archG = [0, 1, 2].map(k => gridGeo(40, 60, (u, v) => { const t = v * PI, a = -u * PI * 2, rx = 21, ry = 21, th = 5.6 + 5 * pow(abs(cos(t)), 1.6), cx = -cos(t) * rx, cy = sin(t) * ry - 3, nx = -cos(t), ny = sin(t); const nn = n3(cx / 9 + k * 7, cy / 9, cos(a) * .9 + sin(a) * .6); const r = th * (1 + .34 * nn + ledge(cy + sin(a) * th * ny, k * .3) * .9); const o = cos(a) * r, z = sin(a) * r * .92; return [cx + nx * o, cy + ny * o * .8, z]; }));
function addRock(g, s, side, yaw, sc = 1, y = 0) { const x = roadX(s) + side, m = new THREE.Mesh(g, rockMat); m.rotation.y = yaw; m.scale.setScalar(sc); return place(m, s, x, y, hAt1(x, s) - 2); }
ARCH.forEach((s, i) => { const m = new THREE.Mesh(archG[i], rockMat); place(m, s, roadX(s), 0); });
const FALLS = [];                      // откуда льётся песок (шаг 5)
ARCH.forEach((s, i) => FALLS.push({ s: s - 6.4, x: roadX(s) + [0, -1.5, 1][i], y: 20.5, w: [12, 9, 14][i] }));
{ const R = rng(31); for (let i = 0; i < 26; i++) { const s = 1815 + i * 17 + R() * 8, sd = i & 1 ? 1 : -1; if (ARCH.some(a => abs(a - s) < 14)) continue; addRock(butteG[i % 4], s, sd * (30 + R() * 26), R() * 6, .7 + R() * .6); if (R() < .5) addRock(butteG[(i + 2) % 4], s + 9, sd * (75 + R() * 60), R() * 6, 1 + R() * .9); }
  for (let i = 0; i < 9; i++) addRock(butteG[i % 4], 2300 + i * 95, (i & 1 ? 1 : -1) * (150 + R() * 140), R() * 6, 1 + R()); }
for (const [s, sd] of [[1962, 25], [2088, -25], [2205, 25]]) { addRock(butteG[0], s, sd * 1.35, 0, .82); FALLS.push({ s: s - 1, x: roadX(s) + sd * .78, y: 24, w: 5 }); }

// ── Voronoi Noise: клетки диаграммы Вороного становятся призмами. uVoro = 0 — гладкая стена, 1 — столбы
{
  const vo = { vp: 'attribute vec3 aS; attribute float aC; varying float vC;', vm: `{ float k=smoothstep(0.,1.,clamp(uVoro*1.7-aC*.7,0.,1.)); transformed=mix(aS,position,k); vC=aC; } vO=position;` };
  const m = makeMat({ flatShading: true, side: THREE.DoubleSide }, { ...vo, fp: 'varying float vC; float sn;',
    color: `{ vec4 n=texture2D(uN,vec2(vW.x+vW.z,vW.y*.35)/6.), a=texture2D(uN,vec2(vW.z-vW.x,vW.y)/27.); float j=abs(fract(vO.y*(.34+.2*vC)+vC*7.+n.r*.12)-.5);
      vec3 c=mix(vec3(.018,.017,.019),vec3(.075,.064,.058),a.r*.6+(vC-.3)*.9*uVoro); c*=.82+.36*n.a; c*=mix(1.,smoothstep(.0,.03,j)*.75+.25,uVoro); diffuseColor.rgb=c; sn=0.; }`,
    normal: `{ vec4 b=texture2D(uN,vec2(vW.x+vW.z,vW.y*.5)/3.4); sn=smoothstep(.75,.92,nW.y); nW=normalize(nW+(b.rga-.5)*.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.26,.15),sn*.75); }`, rough: 'roughnessFactor=.62+.3*sn;' });
  const dm = depthMat(vo), R = rng(12), C = 2.5, D0 = 9, ND = 15, [s0, s1] = Z.canyon, NS = Math.ceil((s1 - s0) / C), FL = 14.5;
  const env = s => smooth(0, 62, s - s0) * smooth(0, 62, s1 - s);
  for (const side of [-1, 1]) {
    const px = [], ps = []; for (let j = 0; j < NS; j++) for (let i = 0; i < ND; i++) { px.push(D0 + (i + .5 + (R() - .5) * .5) * C); ps.push(s0 + (j + (i & 1 ? .25 : .75) + (R() - .5) * .5) * C); }
    for (let ch = 0; ch < 4; ch++) { const P = [], A = [], Q = []; const mid = s0 + (ch + .5) * (s1 - s0) / 4;
      for (let j = floor(NS * ch / 4); j < floor(NS * (ch + 1) / 4); j++) for (let i = 0; i < ND; i++) {
        const c = j * ND + i, x = px[c], s = ps[c]; if (x < 11.6) continue;
        let poly = [[x - C * 1.5, s - C * 1.5], [x + C * 1.5, s - C * 1.5], [x + C * 1.5, s + C * 1.5], [x - C * 1.5, s + C * 1.5]];
        for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const jj = j + b, ii = i + a; if ((!a && !b) || jj < 0 || jj >= NS || ii < 0 || ii >= ND) continue; const o = jj * ND + ii, nx = px[o] - x, ns = ps[o] - s, mm = (px[o] + x) / 2 * nx + (ps[o] + s) / 2 * ns, out = [];   // отсечение серединным перпендикуляром
          for (let q = 0; q < poly.length; q++) { const e = poly[q], f = poly[(q + 1) % poly.length], de = e[0] * nx + e[1] * ns - mm, df = f[0] * nx + f[1] * ns - mm; if (de <= 0) out.push(e); if (de * df < 0) { const t = de / (de - df); out.push([e[0] + (f[0] - e[0]) * t, e[1] + (f[1] - e[1]) * t]); } } poly = out; }
        const h1 = R(), clump = clamp(.5 + 1.5 * pn(x / 14, s / 22, 256)), E = env(s), fall = 1 - smooth(33, 48, x);
        let top = x < FL ? .4 + pow(h1, 2.2) * 4.5 : (5 + 15 * clump * (.4 + .6 * h1) + 9 * h1 * h1 + smooth(FL, 22, x) * 14 + smooth(20, 30, x) * 9) * (.06 + .94 * E) * fall + 1; if (x < FL) top *= .4 + .6 * E;
        const sTop = x < FL - 1 ? -2 : 37 * E * fall + .2, drums = x < 24 ? 1 + floor(top / 11 + R() * 1.5) : 1, hs = R(); let y0 = -3;
        for (let d = 0; d < drums; d++) { const last = d === drums - 1, y1 = last ? top : mix(y0, top, (1 / (drums - d)) * (.6 + R() * .7)), sh = .95 - d * .03 - R() * .07, ox = d ? (R() - .5) * .3 : 0, oz = d ? (R() - .5) * .3 : 0, tx = (R() - .5) * .3, tz = (R() - .5) * .3;
          const vert = (e, y, t) => { const vx = x + (e[0] - x) * sh + ox, vs = s + (e[1] - s) * sh + oz, wx = roadX(vs) + side * vx, yy = t ? y + (e[0] - x) * tx + (e[1] - s) * tz : y; P.push(wx, yy, -(vs - mid)); const sx = max(e[0], FL); A.push(roadX(e[1]) + side * sx, y <= -3 ? -3 : min(1, (y + 3) / (top + 3)) * (sTop + 3) - 3, -(e[1] - mid)); Q.push(hs); };
          for (let q = 0; q < poly.length; q++) { const e = poly[q], f = poly[(q + 1) % poly.length]; vert(e, y0, d); vert(f, y0, d); vert(f, y1, 1); vert(e, y0, d); vert(f, y1, 1); vert(e, y1, 1); if (q > 0 && q < poly.length - 1) { vert(poly[0], y1, 1); vert(e, y1, 1); vert(f, y1, 1); } }
          y0 = y1; }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(A), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(Q), 1)); g.computeBoundingSphere();
      const o = new THREE.Mesh(g, m); o.customDepthMaterial = dm; place(o, mid, 0, 0); }
  }
}
