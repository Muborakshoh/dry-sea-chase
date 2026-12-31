// ───────────────────────── Основа: шум, рельеф, свет, общий GLSL ─────────────────────────
const L = 2560;                       // длина кольца трассы, м (s — путь вдоль трассы, z = -s)
const MX = 512, MZ = 2048, CELL = 1.25, MW = MX * CELL;
const { sin, cos, abs, min, max, floor, sqrt, exp, PI, atan2, pow, random } = Math;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const mod = (a, n) => ((a % n) + n) % n;
const win = (s, a, b, f) => smooth(a - f, a, s) * (1 - smooth(b, b + f, s));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const PERM = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256);
{ const r = rng(77), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = floor(r() * (i + 1));[p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; for (let i = 0; i < 256; i++) { const a = r() * PI * 2; GX[i] = cos(a); GY[i] = sin(a); } }
// градиентный шум, периодичный по v (и по u, если задан pu)
function pn(u, v, pv, pu = 0) {
  const iu = floor(u), iv = floor(v), fu = u - iu, fv = v - iv;
  const u0 = pu ? mod(iu, pu) : iu & 255, u1 = pu ? (u0 + 1) % pu : (iu + 1) & 255, v0 = mod(iv, pv), v1 = (v0 + 1) % pv;
  const a = PERM[PERM[u0] + (v0 & 255)], b = PERM[PERM[u1] + (v0 & 255)], c = PERM[PERM[u0] + (v1 & 255)], d = PERM[PERM[u1] + (v1 & 255)];
  const su = fu * fu * fu * (fu * (fu * 6 - 15) + 10), sv = fv * fv * fv * (fv * (fv * 6 - 15) + 10);
  const x0 = GX[a] * fu + GY[a] * fv, x1 = GX[b] * (fu - 1) + GY[b] * fv, x2 = GX[c] * fu + GY[c] * (fv - 1), x3 = GX[d] * (fu - 1) + GY[d] * (fv - 1);
  return 1.5 * mix(mix(x0, x1, su), mix(x2, x3, su), sv);
}
// fbm в координатах мира: cyc — число периодов на длину кольца
function fbm(x, s, cyc, oct) { let a = .5, r = 0, k = cyc / L; for (let i = 0; i < oct; i++) { r += a * pn(x * k + i * 17.3, s * k, cyc); a *= .5; k *= 2; cyc *= 2; } return r; }

// участки трассы
const Z = { canyon: [480, 860], hull: [1080, 1232], yard: [1250, 1800], rocks: [1830, 2230] };
const ARCH = [1900, 2025, 2150];
function roadX(s) {
  const a = s * 2 * PI / L;
  const straight = 1 - win(s, Z.hull[0] - 15, Z.hull[1] + 10, 90);
  return (14 * sin(3 * a + 1) + 8 * sin(7 * a) + 9 * sin(12 * a) * win(mod(s, L), Z.canyon[0], Z.canyon[1], 60)) * straight;
}

// ── Domain Warping: координаты дюн искажаются шумом, а сам шум — ещё одним шумом
const H = new Float32Array(MX * MZ), LOW = new Float32Array(MX * MZ);
function duneProfile(f) { const c = .71; if (f < c) { const t = f / c; return mix(t * t * (3 - 2 * t), t, .62); } const t = (f - c) / (1 - c); return 1 - mix(t * t * (3 - 2 * t), t, .45); }
function bakeTerrain() {
  // искажения гладкие, поэтому считаются на редкой сетке и интерполируются
  const st = 4, gx = MX / st + 1, gz = MZ / st + 1, F = 4, g = new Float32Array(gx * gz * F);
  for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) {
    const x = (i * st - MX / 2) * CELL, s = j * st * CELL, o = (j * gx + i) * F;
    const q1 = fbm(x, s, 10, 3), q2 = fbm(x + 731, s, 10, 3);
    const r1 = fbm(x + 90 * q1, s + 90 * q2, 20, 3), r2 = fbm(x + 90 * q2 + 311, s + 90 * q1, 14, 3);
    g[o] = q1; g[o + 1] = r1; g[o + 2] = r2; g[o + 3] = fbm(x + 1900, s, 6, 2);
  }
  for (let j = 0; j < MZ; j++) {
    const s = j * CELL, rx = roadX(s);
    const cn = win(s, Z.canyon[0] + 10, Z.canyon[1] - 10, 50), hl = win(s, Z.hull[0] - 4, Z.hull[1] + 4, 66), yd = win(s, Z.yard[0] + 40, Z.yard[1], 60), rk = win(s, Z.rocks[0], Z.rocks[1], 50);
    const onA = 3.9 * (1 - .92 * cn) * (1 - hl) * (1 - .62 * yd) * (1 - .8 * rk);
    const gj = j / st, j0 = floor(gj), fj = gj - j0;
    for (let i = 0; i < MX; i++) {
      const x = (i - MX / 2) * CELL, gi = i / st, i0 = floor(gi), fi = gi - i0;
      const o = (j0 * gx + i0) * F, G = k => mix(mix(g[o + k], g[o + F + k], fi), mix(g[o + gx * F + k], g[o + gx * F + F + k], fi), fj);
      const q = G(0), r = G(1), w = G(2), b = G(3), d = abs(x - rx);
      const ph = s * 34 / L + 1.25 * q + .7 * r + x * .0012;
      const crest = duneProfile(ph - floor(ph));
      const offA = (7 + 10 * clamp(.5 + 1.6 * w)) * (1 - .55 * hl) * (1 - .35 * yd);
      const k = smooth(5, 40, d), A = mix(onA * (.75 + .9 * clamp(.5 + 1.3 * r)), offA, k);
      let h = crest * A + 3.2 * r * (.25 + k) * (1 - hl) + 11 * smooth(90, 260, d) * clamp(.3 + 1.8 * b) + .25 * pn(x * 128 / L, s * 128 / L, 128) * (1 - .7 * hl);
      h *= 1 - hl * (1 - smooth(16, 60, d));
      h += cn * smooth(8, 17, d) * 2.2;                       // осыпь у стен ущелья
      h += hl * smooth(7, 13, d) * (1 - smooth(16, 40, d)) * 1.5;    // песок, наметённый к бортам
      for (const a of ARCH) { const u = (s - a + 5) / 7; h += .9 * exp(-u * u) * exp(-pow((x - rx) / 11, 2)); }
      const n = j * MX + i; H[n] = h; LOW[n] = clamp(1 - crest * 1.5 + .5 * w) * (1 - .5 * k * (1 - yd));
    }
  }
}
let DUNE = 0;                          // 0 — ровное дно, 1 — дюны
function hAt(x, s) {
  let u = x / MW + .5; const m = floor(u) & 1; u -= floor(u); if (m) u = 1 - u;
  const a = clamp(u * MX, 0, MX - 1.001), b = mod(s, L) / CELL, i = floor(a), j = floor(b) % MZ, fa = a - i, fb = b - floor(b), k = ((j + 1) % MZ) * MX + i, n = j * MX + i;
  return ((H[n] * (1 - fa) + H[n + 1] * fa) * (1 - fb) + (H[k] * (1 - fa) + H[k + 1] * fa) * fb) * mix(.04, 1, DUNE);
}
function terrainTexture() {
  const d = new Uint16Array(MX * MZ * 4), hf = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < MZ; j++) { const jp = ((j + 1) % MZ) * MX, jm = ((j + MZ - 1) % MZ) * MX;
    for (let i = 0; i < MX; i++) { const n = j * MX + i, o = n * 4, ip = min(i + 1, MX - 1), im = max(i - 1, 0);
      d[o] = hf(H[n]); d[o + 1] = hf((H[j * MX + ip] - H[j * MX + im]) / (CELL * (ip - im))); d[o + 2] = hf((H[jp + i] - H[jm + i]) / (2 * CELL)); d[o + 3] = hf(LOW[n]); } }
  const t = new THREE.DataTexture(d, MX, MZ, THREE.RGBAFormat, THREE.HalfFloatType);
  t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// бесшовная текстура шума: R — fbm, G — ячейки F1, B — трещины F2-F1, A — мелкий fbm
function noiseTexture() {
  const N = 256, d = new Uint8Array(N * N * 4), r = rng(5), C = 10, px = [], py = [];
  for (let i = 0; i < C * C; i++) { px.push(r()); py.push(r()); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N; let a = .5, f = 0, g = 0, p = 4; for (let k = 0; k < 5; k++) { f += a * pn(u * p, v * p, p, p); a *= .5; p *= 2; }
    a = .5; p = 16; for (let k = 0; k < 4; k++) { g += a * pn(u * p + 3 * 0, v * p, p, p); a *= .6; p *= 2; }
    const cx = floor(u * C), cy = floor(v * C); let f1 = 9, f2 = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const n = mod(cy + j, C) * C + mod(cx + i, C), dx = cx + i + px[n] - u * C, dy = cy + j + py[n] - v * C, q = sqrt(dx * dx + dy * dy); if (q < f1) { f2 = f1; f1 = q; } else if (q < f2) f2 = q; }
    const o = (y * N + x) * 4; d[o] = clamp(.5 + f * .8) * 255; d[o + 1] = clamp(f1) * 255; d[o + 2] = clamp((f2 - f1) * 2) * 255; d[o + 3] = clamp(.5 + g * .8) * 255;
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const col = h => new THREE.Color(h);
const SUN = V3(-.66, .47, -.60).normalize();
const lite = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 16 / 9, .4, 7000);
const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(hemi);

bakeTerrain();
const TRN = 2048, trackData = new Float32Array(TRN * 4), trackTex = new THREE.DataTexture(trackData, TRN, 1, THREE.RGBAFormat, THREE.FloatType); trackTex.needsUpdate = true;
const U = {                            // общие uniform-ы всех материалов
  uH: { value: terrainTexture() }, uN: { value: noiseTexture() }, uTr: { value: trackTex }, uT: { value: 0 }, uShade: { value: 0 }, uDune: { value: 0 }, uVoro: { value: 0 }, uAtmo: { value: 0 }, uStorm: { value: 0 }, uFlash: { value: 0 },
  uSun: { value: SUN }, uSunCol: { value: col(0xffffff) }, uAmb: { value: col(0xffffff) }, uCam: { value: V3() }, uBolt: { value: V3(.4, .3, -.9) }, uRes: { value: new THREE.Vector2(1, 1) },
};
const GLSL = /* glsl */`
uniform sampler2D uH, uN, uTr; uniform float uShade, uT, uDune, uVoro, uAtmo, uStorm, uFlash; uniform vec3 uSun, uSunCol, uAmb, uCam, uBolt;
vec4 hTex(vec2 p, float lod){ float u=p.x/${MW}.+.5, m=mod(floor(u),2.); u=fract(u); if(m>.5)u=1.-u;
  vec4 h=textureLod(uH, vec2(u+${(.5 / MX).toFixed(7)}, p.y/${L}.+${(.5 / MZ).toFixed(7)}), lod); if(m>.5)h.y=-h.y; h.xyz*=mix(.04,1.,uDune); return h; }
float ground(vec3 w){ return hTex(vec2(w.x,-w.z),0.).x; }
float hg(float c,float g){ float g2=g*g; return (1.-g2)/pow(1.+g2-2.*g*c,1.5); }
`;
// ── Atmospheric Scattering: слой пыли с экспоненциальным спадом по высоте + рэлеевское небо
const ATM = /* glsl */`
const float HD=150.;
vec3 betaD(){ return mix(vec3(.00005,.000055,.00006), vec3(.0015,.00205,.0031), uAtmo); }
void scatter(vec3 ro, vec3 rd, float t, out vec3 T, out vec3 S){
  float k=rd.y/HD, e=exp(-max(ro.y,0.)/HD), x=k*t;
  float od=e*(abs(x)<1e-3 ? t : (1.-exp(-x))/k);
  T=exp(-betaD()*min(od,1e5));
  float c=dot(rd,uSun);
  float ph=.42+.16*c*c+.13*hg(c,.55)+.022*hg(c,.88);
  vec3 alb=mix(vec3(.62,.72,.85), vec3(1.,.665,.40), uAtmo);
  S=(1.-T)*(alb*uSunCol*ph*.23+uAmb*alb*.12)*mix(1.,.72,uStorm)*mix(1.,smoothstep(20.,420.,t),uShade)+(1.-T)*uFlash*vec3(.03,.034,.05);
}
vec3 skyBase(vec3 rd){ float y=max(rd.y,0.); vec3 b=vec3(.10,.23,.52); float c=dot(rd,uSun);
  vec3 s=(1.-exp(-b*1.1/(y+.12)))*(.55+.35*c*c)*mix(vec3(.75,.95,1.25),vec3(.62,.52,.44),uAtmo);
  return s+uSunCol*(smoothstep(.99955,.9998,c)*30.+.06*hg(c,.93)*.1); }
`;
