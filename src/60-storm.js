// ───────────────────────── Шаг 6. Raymarching: объёмная буря с воронкой ─────────────────────────
// Луч из камеры идёт через облако шагами, плотность берётся из 3D-шума. Считается в малом буфере и накапливается между кадрами.
const STORM_C = V3(470, 0, -1500);     // центр воронки относительно камеры
{
  const N = 48, d = new Uint8Array(N ** 3 * 2), r = rng(21);
  const lat = p => { const a = new Float32Array(p ** 3); for (let i = 0; i < a.length; i++) a[i] = r(); return (x, y, z) => { x *= p; y *= p; z *= p; const i = floor(x), j = floor(y), k = floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const g = (a1, b, c) => a[((c % p) * p + b % p) * p + a1 % p]; return mix(mix(mix(g(i, j, k), g(i + 1, j, k), u), mix(g(i, j + 1, k), g(i + 1, j + 1, k), u), v), mix(mix(g(i, j, k + 1), g(i + 1, j, k + 1), u), mix(g(i, j + 1, k + 1), g(i + 1, j + 1, k + 1), u), v), w); }; };
  const o = [4, 8, 16, 24].map(lat), C = 6, cx = Array.from({ length: C ** 3 * 3 }, r);
  const worley = (x, y, z) => { x *= C; y *= C; z *= C; const i = floor(x), j = floor(y), k = floor(z); let m = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const n = ((mod(k + c, C) * C + mod(j + b, C)) * C + mod(i + a, C)) * 3, dx = i + a + cx[n] - x, dy = j + b + cx[n + 1] - y, dz = k + c + cx[n + 2] - z, q = dx * dx + dy * dy + dz * dz; if (q < m) m = q; } return sqrt(m); };
  for (let k = 0, n = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, z = k / N, w = 1 - worley(x, y, z), p = o[0](x, y, z) * .5 + o[1](x, y, z) * .28 + o[2](x, y, z) * .14 + o[3](x, y, z) * .08; d[n++] = clamp((p * .65 + w * .45 - .18) * 1.25) * 255; d[n++] = clamp(o[1](x, y, z) * .4 + o[2](x, y, z) * .35 + o[3](x, y, z) * .25) * 255; }
  const t3 = new THREE.Data3DTexture(d, N, N, N); t3.format = THREE.RGFormat; t3.minFilter = t3.magFilter = THREE.LinearFilter; t3.wrapS = t3.wrapT = t3.wrapR = THREE.RepeatWrapping; t3.unpackAlignment = 1; t3.needsUpdate = true;

  const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); let A = rt(), B = rt(), hist = 0, fr = 0, scale = .5;
  const u = { ...U, tN: { value: t3 }, tH: { value: null }, uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uMix: { value: 1 }, uFr: { value: 0 }, uC: { value: STORM_C }, uFP: { value: V3(430, 520, -1300) }, uSz: { value: new THREE.Vector2() } };
  var storm_u = u;                     // молния задаёт отсюда точку вспышки
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending, defines: { STEPS: lite ? 34 : 52 },
    vertexShader: 'out vec2 vU; void main(){ vU=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: GLSL + `precision highp sampler3D; in vec2 vU; layout(location=0) out vec4 o; uniform sampler3D tN; uniform sampler2D tH; uniform mat4 uInv,uPrev; uniform float uMix,uFr; uniform vec3 uC,uFP; uniform vec2 uSz;
      vec2 rot(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(c*p.x-s*p.y,s*p.x+c*p.y); }
      float dens(vec3 p, bool fine){
        vec3 q=p-uC; float r=length(q.xz); if(r>2150.) return 0.; float lr=log(max(r,30.));
        // наковальня: диск облаков, опущенный к центру, со спиральными рукавами
        float yb=640.-210.*exp(-r*r/110000.)+26.*sin(r*.011), yt=yb+400.*smoothstep(2150.,800.,r)+50.; float D=0.;
        if(p.y>yb-60.&&p.y<yt+20.){ vec2 s=rot(q.xz,lr*1.9+uT*.035); vec2 n=texture(tN,vec3(s.x,p.y*1.5,s.y)/760.).rg; float a=n.r; if(fine) a=a*.72+.28*texture(tN,vec3(s.x,p.y-uT*8.,s.y)/190.).g;
          float edge=smoothstep(yb-60.,yb+70.,p.y)*smoothstep(yt+20.,yt-90.,p.y)*smoothstep(2150.,1300.,r); D=smoothstep(.38,.70,a+edge*.42-.30)*edge*.0150; }
        // воронка: сужается к земле, гнётся и вращается
        if(p.y<yb+70.){ float h=clamp(p.y/470.,0.,1.3); vec2 cc=vec2(70.*sin(p.y*.0085+uT*.35),40.*cos(p.y*.011+uT*.27))*(1.-.5*h); vec2 w=q.xz-cc; float rr=length(w), R=30.+190.*h*h*h+58.*h; 
          if(rr<R*1.7){ vec2 s=rot(w,uT*1.5-p.y*.013+40./(rr+20.)); float n=texture(tN,vec3(s.x,p.y*.55-uT*26.,s.y)/150.).r; float b=smoothstep(1.25,.55,rr/R+(n-.5)*1.1); D=max(D,b*.040); } }
        // юбка пыли у земли и стена пыли по фронту
        float hs=130.*exp(-r*r/130000.)+18.; if(p.y<hs*2.4&&r<900.){ vec2 s=rot(q.xz,uT*.5*exp(-r/300.)+lr); float n=texture(tN,vec3(s.x,p.y*1.3-uT*9.,s.y)/230.).r; D+=smoothstep(.35,.75,n+.35-p.y/(hs*2.2))*exp(-r/330.)*.03; }
        return D; }
      void main(){ vec4 a=uInv*vec4(vU,1.,1.); vec3 rd=normalize(a.xyz); o=vec4(0.);
        if(rd.y>-.03&&rd.y<.93){ float ys=1./max(abs(rd.y),1e-4); 
          // цилиндр радиуса 1750 вокруг воронки, высота 0…800
          vec2 oc=-uC.xz; float A0=dot(rd.xz,rd.xz), Bq=dot(oc,rd.xz), Cq=dot(oc,oc)-2150.*2150., dq=Bq*Bq-A0*Cq; 
          if(dq>0.){ dq=sqrt(dq); float t0=max(0.,(-Bq-dq)/A0), t1=(-Bq+dq)/A0; t1=min(t1,rd.y>0.?1100.*ys:12.*ys); t0=max(t0,260.);
            if(t1>t0){ float st=(t1-t0)/float(STEPS); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFr*.61803); float t=t0+st*j, Tr=1.; vec3 C=vec3(0.); float cs=dot(rd,uSun); float ph=.55+.35*hg(cs,.55)+.05*hg(cs,.85);
              for(int i=0;i<STEPS;i++){ vec3 p=rd*t; p.y+=6.; float D=dens(p,true); if(D>1e-5){ float sh=dens(p+uSun*70.,false)*85.+dens(p+uSun*210.,false)*170.; float lt=exp(-sh*.75)+.22*exp(-sh*.16); float hh=clamp(p.y/800.,0.,1.);
                  vec3 alb=mix(vec3(.62,.37,.21),vec3(.34,.27,.25),smoothstep(.0,.6,hh)); vec3 L=uSunCol*lt*ph*.23+mix(vec3(.175,.095,.05),vec3(.075,.058,.058),smoothstep(0.,.8,hh)); float df=length(p-uFP); L+=uFlash*vec3(1.1,1.2,1.7)*(exp(-df/170.)*2.+exp(-df/420.)*.3);
                  float e=exp(-D*st); C+=Tr*(1.-e)*L*alb; Tr*=e; if(Tr<.015) break; } t+=st; }
              float al=1.-Tr; al*=smoothstep(-.03,.0,rd.y); o=vec4(C*smoothstep(-.03,.0,rd.y),al); } } }
        vec4 pc=uPrev*vec4(rd,1.); vec2 pu=pc.xy/pc.w*.5+.5; float m=uMix; if(pc.w<=0.||any(lessThan(pu,vec2(0.)))||any(greaterThan(pu,vec2(1.)))) m=1.; o=mix(texture(tH,pu),o,m); }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
  sky.material.defines.STORM = 1; const R1 = new THREE.Matrix4(), VP = new THREE.Matrix4();
  U.uStormTex.value = A.texture; let W = 0, HH = 0, lastFlash = 0;
  const resize = () => { const w = max(64, Math.round(W * scale)), h = max(36, Math.round(HH * scale)); A.setSize(w, h); B.setSize(w, h); hist = 0; };
  hooks.push({ size(v) { W = v.x; HH = v.y; scale = min(.5, sqrt((lite ? 60000 : 150000) * Q.k * Q.k / (W * HH))); resize(); }, reset() { hist = 0; },
    pre() { if (f[6] < .002) return;
      R1.extractRotation(camera.matrixWorldInverse); VP.multiplyMatrices(camera.projectionMatrix, R1); u.uInv.value.copy(VP).invert(); const fl = U.uFlash.value; u.uMix.value = hist < 1 ? 1 : abs(fl - lastFlash) > .04 ? .6 : .13; lastFlash = fl; u.uFr.value = fr = (fr + 1) % 64; u.tH.value = A.texture;
      renderer.setRenderTarget(B); renderer.render(qs, qc); [A, B] = [B, A]; U.uStormTex.value = A.texture; u.uPrev.value.copy(VP); hist++; } });
}
