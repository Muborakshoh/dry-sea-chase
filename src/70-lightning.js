// ───────────────────────── Шаг 7. Молния ─────────────────────────
// Ломаная строится делением отрезка пополам со случайным сдвигом; вспышка освещает бурю изнутри и всю сцену.
{
  const MAXS = 420, a0 = new Float32Array(MAXS * 12), a1 = new Float32Array(MAXS * 12), aW = new Float32Array(MAXS * 12), ix = [];
  for (let i = 0; i < MAXS; i++) { const b = i * 4; ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(), at = [a0, a1, aW].map((a, i) => { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(['position', 'aB', 'aW'][i], b); return b; }); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, uI: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    // position и aB — концы отрезка, aW: сторона, конец, толщина. Яркость — по расстоянию до отрезка в пикселях, стыки гладкие
    vertexShader: `attribute vec3 aB,aW; uniform vec3 uCam; uniform vec2 uRes; varying vec2 vP; flat varying vec2 vA,vB; varying float vI; void main(){ mat4 VP=projectionMatrix*viewMatrix; vec4 a=VP*vec4(position+uCam,1.), b=VP*vec4(aB+uCam,1.); if(a.w<1.||b.w<1.){ gl_Position=vec4(9.); return; }
      vec2 A=a.xy/a.w*uRes*.5, B=b.xy/b.w*uRes*.5, d=normalize(B-A+1e-4), n=vec2(-d.y,d.x); float r=uRes.y*.03; vec4 c=aW.y<.5?a:b; vec2 p=(aW.y<.5?A-d*r:B+d*r)+n*aW.x*r; vP=p; vA=A; vB=B; vI=aW.z; gl_Position=vec4(p/(uRes*.5)*c.w,c.z,c.w); }`,
    fragmentShader: `uniform float uI; uniform vec2 uRes; varying vec2 vP; flat varying vec2 vA,vB; varying float vI; void main(){ vec2 e=vB-vA,q=vP-vA; float x=length(q-e*clamp(dot(q,e)/max(dot(e,e),1e-3),0.,1.))/(uRes.y/720.); float w=.55+vI*.75;
      vec3 c=vec3(1.,.98,1.)*smoothstep(w+.8,w*.4,x)+vec3(.80,.74,.98)*exp(-x*x/(w*w*14.))*.95; gl_FragColor=vec4(c*min(uI*1.5,1.),1.); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 15; o.visible = false; scene.add(o);
  let n = 0; const seg = (a, b, w) => { if (n >= MAXS) return; for (let k = 0; k < 4; k++) { const i = (n * 4 + k) * 3; a0.set([a.x, a.y, a.z], i); a1.set([b.x, b.y, b.z], i); aW.set([k === 0 || k === 3 ? -1 : 1, k < 2 ? 0 : 1, w], i); } n++; };
  const path = (a, b, lev, amp, w, br) => { let p = [a, b]; for (let l = 0; l < lev; l++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const c = p[i - 1].clone().lerp(p[i], .5 + (random() - .5) * .2); c.x += (random() - .5) * amp; c.y += (random() - .5) * amp * .5; c.z += (random() - .5) * amp * .5; q.push(c, p[i]); } p = q; amp *= .54; }
    for (let i = 1; i < p.length; i++) { const t = i / p.length; seg(p[i - 1], p[i], w * (br ? 1 - .8 * t : 1 - .25 * t)); if (!br && t > .08 && t < .8 && random() < .13) { const l = (80 + random() * 170) * (1 - t * .5), e = p[i].clone().add(V3((random() - .5) * 2 * l, -l * (.5 + random() * .6), (random() - .5) * l)); path(p[i], e, 4, l * .3, w * .5, true); } } };
  let wait = 1.2, t = 9; const amps = [[0, 1], [.13, .7], [.27, .45]];
  function strike() { n = 0; const a = random() * 6.28, r = 90 + random() * 360, top = STORM_C.clone().add(V3(cos(a) * r - 60, 480, sin(a) * r * .6 + 90)), bot = V3(top.x + (random() - .5) * 340, -14, top.z + 60 + random() * 160);
    path(top, bot, 6, 210, 1.9 * (-bot.z / 1100), false); if (random() < .5) path(top, top.clone().add(V3((random() < .5 ? -1 : 1) * (300 + random() * 420), 70 * random() - 20, 160)), 6, 130, 1.3, true); g.setDrawRange(0, n * 6); at.forEach(b => { b.needsUpdate = true; });
    if (typeof storm_u !== 'undefined') storm_u.uFP.value.copy(top); U.uBolt.value.copy(top).normalize(); t = 0; wait = 4 + random() * 4.5; }
  hooks.push({ strike, reset() { wait = min(wait, 1.5); }, update(dt) {
    t += dt; if (f[7] > .5) { wait -= dt; if (wait < 0) strike(); } let k = 0; for (const [s, a] of amps) if (t > s) k = max(k, a * exp(-(t - s) * (calm ? 3 : 9))); if (calm) k *= .4;
    U.uFlash.value = k * f[7]; m.uniforms.uI.value = k * f[7] * 1.3; o.visible = k * f[7] > .015; } });
  window.strikeNow = strike;
}
