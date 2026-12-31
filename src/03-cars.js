// ───────────────────────── Вездеходы: модель и физика ─────────────────────────
// aM: 0 краска, 1 голый металл, 2 резина, 3 стекло, 4 задние огни, 5 фары
const WR = .64, AX = [-2.05, 0, 2.05], TRK = 1.32;
const carMat = makeMat({ vertexColors: true, roughness: .5, metalness: .1 }, {
  vp: 'attribute float aM; varying float vM; varying vec3 vNo;', vm: 'vM=aM; vNo=normal;', fp: 'varying float vM; varying vec3 vNo; float dirt;',
  color: `{ vec3 a=abs(vNo); vec2 q=a.y>.6?vO.xz:(a.x>a.z?vO.zy:vO.xy); vec4 n=texture2D(uN,q*.35), k=texture2D(uN,q*1.7);
    dirt=smoothstep(.35,.95,.55-vO.y*.45+(n.r-.5)*1.5+a.y*step(0.,vNo.y)*.25); if(vM<.5){ float ch=smoothstep(.66,.72,k.a*.6+n.r*.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.055,.035),ch); }
    if(vM<2.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.31,.17),dirt*(vM>1.5?.45:.62)); }`,
  rough: `roughnessFactor=vM>2.5?.12:(vM>1.5?.9:(vM>.5?.42:.38)); roughnessFactor=mix(roughnessFactor,.95,vM<2.5?dirt*.8:.0);`,
  emit: `if(vM>4.5) totalEmissiveRadiance+=vec3(1.,.86,.6)*5.; else if(vM>3.5) totalEmissiveRadiance+=vec3(.75,.004,.0)*.9; else if(vM>2.5){ vec3 r=reflect(normalize(vW-uCam),inverseTransformDirection(normal,viewMatrix)); totalEmissiveRadiance+=mix(vec3(.10,.07,.05),uAmb*.5+uSunCol*.12,smoothstep(-.1,.6,r.y)); }`
});
function wheelGeo() {
  const k = new Kit(), rub = col(0x17130f), rim = col(0x6b6255), h = PI / 2;
  k.cyl(WR - .06, .46, 0, 0, 0, rub, 2, 0, 0, h, 22); k.cyl(WR - .14, .54, 0, 0, 0, rub, 2, 0, 0, h, 22);
  k.cyl(.34, .56, 0, 0, 0, rim, 1, 0, 0, h, 12); k.cyl(.12, .64, 0, 0, 0, col(0x2a2622), 1, 0, 0, h, 8);
  for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; for (const s of [-1, 1]) { const b = a + (s > 0 ? PI / 18 : 0); k.box(.25, .11, .115, s * .13, cos(b) * (WR - .035), sin(b) * (WR - .035), rub, 2, b, s * .25, 0); } }
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; for (const s of [-1, 1]) k.box(.05, .1, .1, s * .285, cos(a) * .23, sin(a) * .23, col(0x1c1a18), 1, a); }
  return k.build();
}
function bodyGeo(paint, stripe, hero) {
  const k = new Kit(), P = col(paint), Q = col(stripe), D = col(0x1d1b19), I = col(0x4b4640), G = col(0x0b0f12), h = PI / 2;
  // корпус: профиль, выдавленный поперёк
  const sh = new THREE.Shape(); [[-3.1, .05], [-3.0, .52], [-1.75, .82], [-1.02, 1.5], [.55, 1.56], [.95, .98], [2.95, .9], [3.08, .25], [2.6, -.12], [-2.5, -.15]].forEach((p, i) => i ? sh.lineTo(-p[0], p[1]) : sh.moveTo(-p[0], p[1]));
  const e = new THREE.ExtrudeGeometry(sh, { depth: 1.78, bevelEnabled: true, bevelSize: .07, bevelThickness: .07, bevelSegments: 1 });
  k.geo(e, new THREE.Matrix4().makeRotationY(PI / 2).setPosition(-.89, 0, 0), P, 0);
  k.box(1.5, .3, 5.7, 0, -.22, 0, D, 1); k.box(.34, .06, 5.6, 0, .0, 0, D, 1);
  // стёкла
  k.box(1.62, .82, .04, 0, 1.18, -1.42, G, 3, -.82 + h * 0 - .0); for (const s of [-1, 1]) { k.box(.03, .42, .62, s * .975, 1.2, -.52, G, 3); k.box(.03, .42, .55, s * .975, 1.2, .16, G, 3); }
  k.box(1.5, .36, .04, 0, 1.3, .8, G, 3, .6);
  // полосы и люк
  k.box(.42, .02, 1.1, 0, .72, -2.35, Q, 0, .235); k.box(.42, .03, 1.5, 0, 1.63, -.25, Q, 0); for (const s of [-1, 1]) k.box(.02, .16, 3.6, s * .97, .55, .4, Q, 0);
  // крылья над колёсами
  for (const s of [-1, 1]) for (const z of AX) for (let i = -2; i <= 2; i++) { const a = i * .42; k.box(.56, .05, .36, s * TRK, -.42 + cos(a) * .88, z + sin(a) * .88, i % 2 ? P : P, 0, a); }
  for (const s of [-1, 1]) { k.box(.08, .1, 4.9, s * 1.02, .34, 0, D, 1); k.box(.3, .08, .9, s * 1.12, -.2, -1.02, I, 1); k.box(.3, .08, .9, s * 1.12, -.2, 1.02, I, 1); for (const z of AX) { k.beam(V3(s * .6, -.2, z), V3(s * 1.2, -.42, z), .12, .1, I, 1, V3(0, 1, 0)); k.beam(V3(s * .72, .3, z + .22), V3(s * 1.08, -.38, z + .08), .1, .1, col(0xc99a1c), 0); } }
  // дуги, багажник на крыше, фары
  for (const s of [-1, 1]) { k.beam(V3(s * .92, 1.6, .5), V3(s * .92, .95, 2.75), .08, .08, D, 1); k.beam(V3(s * .92, 1.6, -1), V3(s * .92, 1.62, .5), .07, .07, D, 1); k.beam(V3(s * .92, .95, 1.75), V3(s * .92, 1.34, 1.4), .06, .06, D, 1); }
  for (const z of [-.95, -.3, .4]) k.box(1.86, .05, .06, 0, 1.68, z, D, 1); k.box(1.5, .12, .14, 0, 1.76, -.98, D, 1);
  for (let i = 0; i < 5; i++) k.cyl(.1, .1, -.6 + i * .3, 1.78, -1.08, col(0xffffff), 5, h); for (const s of [-1, 1]) { k.cyl(.14, .08, s * .62, .36, -3.12, col(0xffffff), 5, h); }
  k.box(2.1, .16, .16, 0, .02, -3.3, D, 1); k.box(.1, .3, .3, .7, .05, -3.2, D, 1); k.box(.1, .3, .3, -.7, .05, -3.2, D, 1); k.cyl(.12, .7, 0, .16, -3.28, I, 1, 0, 0, h);
  // груз: ящики, канистры, свёрнутый тент
  const cr = col(hero ? 0x5a5a3c : 0x3c4a50); k.box(1.0, .5, .8, -.3, 1.2, 1.55, cr, 0); k.box(.6, .36, .7, .55, 1.12, 1.6, col(0x6d3b22), 0); k.box(.7, .3, .5, -.35, 1.58, 1.6, col(0x59503f), 0, 0, .3);
  k.cyl(.19, 1.7, 0, 1.12, 2.35, col(0x7a6a4c), 2, 0, 0, h, 10); for (const s of [-1, 1]) { k.box(.2, .5, .4, s * 1.06, .78, 1.02, col(0x8c2f1b), 0); k.cyl(.3, 1.1, s * .62, 1.08, .0 + 1.0 * 0 + 2.0 * 0 + 1.2 * 0 + 1.0 - 1.0 + 0, D, 1, h) }
  // корма: запаска, огни, выхлоп, бампер, брызговики
  k.cyl(.55, .3, 0, .55, 3.24, col(0x17130f), 2, h, 0, 0, 20); k.cyl(.3, .34, 0, .55, 3.25, I, 1, h, 0, 0, 12); k.cyl(.09, .4, 0, .55, 3.26, D, 1, h, 0, 0, 8);
  k.box(2.2, .16, .18, 0, -.02, 3.28, D, 1); for (const s of [-1, 1]) { k.box(.16, .34, .06, s * .82, .62, 3.12, col(0xff2010), 4); k.box(.24, .44, .05, s * .82, .62, 3.09, D, 1); k.box(.5, .42, .04, s * TRK, -.3, 3.05, D, 2); k.cyl(.075, 1.5, s * .78, 1.35, 1.02, I, 1, .12, 0, 0, 8); k.cyl(.09, .5, s * .78, 1.45, 1.03, D, 1, .12, 0, 0, 8); k.box(.1, .2, .16, s * .5, -.12, 3.4, col(0x8c2f1b), 0); }
  k.box(1.1, .05, .05, 0, 1.0, 3.06, Q, 0); k.cyl(.014, 2.3, -.85, 2.5, .55, D, 1, .16, 0, .05, 5); if (hero) { k.cyl(.014, 1.8, .85, 2.3, .55, D, 1, .2, 0, -.05, 5); k.box(.02, .22, .4, .82, 3.0, .92, Q, 0, .2); } else { k.cyl(.35, .16, .3, 1.8, .15, I, 1, 0, 0, 0, 14); k.box(.5, .3, .06, .3, 2.0, .15, D, 1, 0, .5); }
  return k.build();
}
const wheels = new THREE.InstancedMesh(wheelGeo(), carMat, 12); wheels.castShadow = wheels.receiveShadow = true; wheels.frustumCulled = false; wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(wheels);
class Car {
  constructor(i, paint, stripe, s) { this.i = i; this.mesh = new THREE.Mesh(bodyGeo(paint, stripe, i === 0), carMat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; scene.add(this.mesh); this.w = Array.from({ length: 6 }, () => ({ y: 0, c: 0, spin: 0 })); this.reset(s); }
  reset(s) { this.s = s; this.x = roadX(s); this.y = hAt(this.x, s) + 1.2; this.v = 26; this.vx = 0; this.vy = 0; this.p = 0; this.r = 0; this.wp = 0; this.wr = 0; this.yaw = 0; this.air = 0; this.steer = 0; this.slam = 0; this.spin = 0; this.w.forEach(w => { w.y = -.5; w.c = 1; }); }
  step(dt, vT, xT) {
    this.v += clamp((vT - this.v) * 1.2, -9, 7) * dt; const g = this.air > .05 ? .25 : 1;       // в воздухе руль почти не работает
    const vxT = (roadX(this.s + 9) - roadX(this.s)) / 9 * this.v; let ax = (vxT - this.vx) * 5 + (xT - this.x) * 5; ax = clamp(ax, -16, 16) * g; this.vx += ax * dt; this.x += this.vx * dt;
    const ds = sqrt(max(1, this.v * this.v - this.vx * this.vx)) * dt; this.s += ds;
    const yT = -atan2(this.vx, this.v) - clamp(ax * .012, -.14, .14); this.yaw += (yT - this.yaw) * min(1, dt * 7); this.steer += (clamp(-ax * .03, -.45, .45) - this.steer) * min(1, dt * 9);
    // шесть пружин с демпферами: подвеска только толкает, поэтому на гребне машина отрывается сама
    const cy = cos(this.yaw), sy = sin(this.yaw); let F = -11.5, Tp = 0, Tr = 0, on = 0;
    for (let i = 0; i < 6; i++) { const sd = i & 1 ? 1 : -1, az = AX[i >> 1], lx = sd * TRK, wx = this.x + lx * cy + az * sy, wz = this.s + lx * sy - az * cy; const gy = hAt(wx, wz) + WR;
      const ay = this.y + az * -sin(this.p) * 1 * -1 * -1 + lx * sin(this.r), w = this.w[i], c = gy - (ay - .78); // сжатие относительно полностью вытянутой подвески
      if (c > 0) { on++; const cv = clamp((c - w.c) / dt, -9, 9), f = max(0, c * 23 + cv * 1.55) * (c > .52 ? 1 + (c - .52) * 6 : 1); F += f / 6 * 2.05; Tp += -az * f * .155; Tr += lx * f * .23; w.c = c; w.y += (min(c, .62) - .78 - w.y) * min(1, dt * 40); }
      else { w.c = 0; w.y += (-.78 - w.y) * min(1, dt * 9); } }
    this.vy += F * dt; if (on) this.vy = min(this.vy, this.v * (hAt(this.x, this.s + 2) - hAt(this.x, this.s - 2)) / 4 + 4.2); this.y += this.vy * dt; this.wp += (Tp - this.wp * (on ? 3.2 : .5) - (on ? 0 : this.p * 2.6 + .22)) * dt; this.p += this.wp * dt; this.wr += (Tr - this.wr * (on ? 4 : 1) - this.r * 2 + ax * .05 * (on ? 1 : 0)) * dt; this.r += this.wr * dt;
    this.p = clamp(this.p, -.6, .6); this.r = clamp(this.r, -.4, .4);
    const gm = hAt(this.x, this.s) + .5; if (this.y < gm) { this.y = gm; if (this.vy < 0) this.vy *= -.1; }
    if (!on) this.air += dt; else { if (this.air > .22) this.slam = min(1, this.air * 1.4); this.air = 0; }
    this.spin -= this.v / WR * dt; this.on = on;
  }
  pose() { this.mesh.position.set(this.x, this.y, -this.s); this.mesh.rotation.set(this.p, this.yaw, this.r, 'YXZ'); this.mesh.updateMatrixWorld();
    for (let i = 0; i < 6; i++) { const sd = i & 1 ? 1 : -1; M1.compose(T1.set(sd * TRK, this.w[i].y, AX[i >> 1]), Q1.setFromEuler(E1.set(this.spin, i < 2 ? this.steer : i > 3 ? -this.steer * .5 : 0, 0, 'YXZ')), ONE); M1.premultiply(this.mesh.matrixWorld); wheels.setMatrixAt(this.i * 6 + i, M1); } wheels.instanceMatrix.needsUpdate = true; }
}
const M1 = new THREE.Matrix4(), T1 = V3(), Q1 = new THREE.Quaternion(), E1 = new THREE.Euler(), ONE = V3(1, 1, 1);
const hero = new Car(0, 0xb9ab8e, 0xc8431a, 60), lead = new Car(1, 0x27474a, 0xd0a02c, 98);
