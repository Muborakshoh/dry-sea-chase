// ───────────────────────── Шаг 5. GPU Particles ─────────────────────────
// Положения и скорости песчинок живут в текстурах и считаются шейдером: гравитация, ветер, удар о рельеф и о машины.
{
  const N = lite ? 160 : 288, NE = FALLS.length, count = N * N;
  const rt = () => new THREE.WebGLRenderTarget(N, N, { count: 2, type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  let A = rt(), B = rt(), init = true, live = false; const E = FALLS.map(() => new THREE.Vector4()), carM = [new THREE.Matrix4(), new THREE.Matrix4()], carI = [new THREE.Matrix4(), new THREE.Matrix4()], carV = [V3(), V3()], org = V3();
  // координаты хранятся относительно org — половинной точности тогда хватает
  const u = { ...U, tP: { value: null }, tV: { value: null }, uDt: { value: 0 }, uInit: { value: 1 }, uE: { value: E }, uOrg: { value: org }, uM: { value: carM }, uI: { value: carI }, uCV: { value: carV }, uFr: { value: 0 }, uPick: { value: new THREE.Vector4() }, uAmt: { value: 0 } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: GLSL + `layout(location=0) out vec4 oP; layout(location=1) out vec4 oV; uniform sampler2D tP,tV; uniform float uDt,uInit,uFr; uniform vec4 uE[${NE}]; uniform vec3 uOrg; uniform mat4 uM[2], uI[2]; uniform vec3 uCV[2]; uniform vec4 uPick;
      float h1(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
      void main(){ ivec2 c=ivec2(gl_FragCoord.xy); vec4 P=texelFetch(tP,c,0), V=texelFetch(tV,c,0); vec3 k=vec3(gl_FragCoord.xy,uFr); float r0=h1(k),r1=h1(k+17.),r2=h1(k+43.),r3=h1(k+71.);
        float id=h1(vec3(gl_FragCoord.xy,5.)); int e=int(uPick[int(id*4.)]);
        if(uInit>.5||P.w<=0.){ vec4 S=uE[e]; float a=(r0-.5); a=mix(a,sign(a)*.5*pow(abs(a)*2.,1.5),.5); a+=.022*sin(r0*61.)+.03*sin(r0*23.+1.);            // струи, а не ровная стена
          oV=vec4((r1-.5)*.5,-.4-r2*1.4,.7+r3*.9,r1); float t0=uInit>.5?h1(k+91.)*3.:r2*uDt; P=vec4(S.x+a*S.w,S.y,S.z+(r3-.5)*1.3+.5*sin(a*S.w*1.7),3.+r1*.9-t0); P.xyz+=oV.xyz*t0+vec3(0.,-4.9*t0*t0,0.); P.xyz-=uOrg; oP=P; return; }
        vec3 p=P.xyz+uOrg, v=V.xyz; v.y-=9.8*uDt; vec4 n=texture2D(uN,vec2(p.x+p.y*.4,p.z-p.y*.7)*.07+uT*.05); v.xz+=((n.rg-.5)*7.+vec2(1.2,.5))*uDt; v*=1.-.22*uDt; p+=v*uDt; float life=P.w-uDt;
        for(int i=0;i<2;i++){ vec3 q=(uI[i]*vec4(p,1.)).xyz-vec3(0.,.55,0.); vec3 b=vec3(1.45,1.35,3.5); vec3 s=q/b; float d=length(s);   // кузов — эллипсоид
          if(d<1.){ vec3 nn=normalize(s/b); vec3 wn=normalize(mat3(uM[i])*nn); p=(uM[i]*vec4(q/max(d,.05)+vec3(0.,.55,0.),1.)).xyz; vec3 rv=v-uCV[i]; rv-=1.35*min(dot(rv,wn),0.)*wn; v=mix(rv+uCV[i],uCV[i]*.55,.3)+wn*(1.+r0*3.)+(vec3(r1,r2,r3)-.5)*2.8; } }
        float g=ground(p); if(p.y<g+.03){ p.y=g+.03; if(v.y<-2.){ float a=r0*6.283; v=vec3(cos(a),0.,sin(a))*(.6+r1*2.6)+vec3(0.,r2*2.1,0.); } else { v.xz*=1.-3.*uDt; v.y=0.; } life-=uDt*1.6; }
        oP=vec4(p-uOrg,life); oV=vec4(v,V.w); }` })); quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.Camera();
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = count;
  const pts = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: GLSL + `uniform sampler2D tP,tV; uniform vec3 uOrg; uniform vec2 uRes; varying float vA; varying vec2 vU; varying float vK; varying vec3 vW;
      void main(){ ivec2 c=ivec2(gl_InstanceID%${N},gl_InstanceID/${N}); vec4 P=texelFetch(tP,c,0),V=texelFetch(tV,c,0); vec3 w=P.xyz+uOrg; vec4 a=viewMatrix*vec4(w,1.), b=viewMatrix*vec4(w-V.xyz*(.018+.03*V.w),1.);
        float dist=-a.z; vec2 dir=normalize((b.xy/b.z-a.xy/a.z)+vec2(1e-5,1e-5)); float px=2.*dist/(projectionMatrix[1][1]*uRes.y), r=.008+.014*V.w, wd=max(r,px*.7);
        vec4 q=mix(a,b,position.y); q.xy+=vec2(-dir.y,dir.x)*position.x*wd-dir*(1.-2.*position.y)*wd*sign(-1.);
        vA=(r/wd)*smoothstep(1.,3.5,dist)*smoothstep(0.,.5,P.w)*(1.-smoothstep(220.,330.,dist)); vU=position.xy; vK=V.w; vW=w; gl_Position=dist<.5?vec4(9.):projectionMatrix*q; }`,
    fragmentShader: GLSL + ATM + `uniform float uAmt; varying float vA; varying vec2 vU; varying float vK; varying vec3 vW; void main(){ float a=vA*(1.-vU.x*vU.x)*(1.-.8*abs(vU.y-.5))*uAmt*.75; vec3 d=vW-uCam; float t=length(d); vec3 T,S; scatter(uCam,d/t,t,T,S);
      vec3 c=mix(vec3(.42,.26,.145),vec3(.74,.52,.31),vK)*(uSunCol*.17*(.7+.5*max(dot(d/t,uSun),0.))+uAmb*.35+uFlash*vec3(.2,.22,.3)); gl_FragColor=vec4(c*T+S,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); pts.frustumCulled = false; pts.renderOrder = 30; scene.add(pts);
  // тонкая вуаль за песчинками: даёт струям тело на расстоянии; там, где проехала машина, в ней прореха
  const sheets = FALLS.map(F => { const top = F.y, m = new THREE.ShaderMaterial({ uniforms: { ...u, uC0: { value: V3() }, uC1: { value: V3() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec3 p=position; p.x*=1.+(1.-uv.y)*.12; p.z+=(1.-uv.y)*1.6; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: GLSL + ATM + `uniform float uAmt; uniform vec3 uC0,uC1; varying vec2 vU; varying vec3 vW; void main(){ float y=sqrt(max(1.-vU.y,0.)); float a=texture2D(uN,vec2(vU.x*${(F.w / 16).toFixed(2)}+.1*sin(vU.y*3.),y*.55-uT*.42)).r, b=texture2D(uN,vec2(vU.x*${(F.w / 5).toFixed(2)},y*1.1-uT*.8)).a;
      float al=smoothstep(.34,.78,a*.6+b*.4)*smoothstep(0.,.1,vU.x)*smoothstep(1.,.9,vU.x)*smoothstep(1.,.985,vU.y)*mix(.95,.45,y);
      vec3 q0=(vW-uC0)/vec3(2.3,1.,4.5), q1=(vW-uC1)/vec3(2.3,1.,4.5); float h0=smoothstep(.75,1.25,length(q0.xz)+max(0.,q0.y-2.2)*.9), h1=smoothstep(.75,1.25,length(q1.xz)+max(0.,q1.y-2.2)*.9);
      vec3 d=vW-uCam; float t=length(d); al*=h0*h1*uAmt*smoothstep(2.,9.,t)*.8; al*=smoothstep(0.,1.2,vW.y-ground(vW)); vec3 T,S; scatter(uCam,d/t,t,T,S);
      vec3 c=mix(vec3(.50,.31,.17),vec3(.82,.58,.35),b)*(uSunCol*.19*(.7+.6*pow(max(dot(d/t,uSun),0.),2.))+uAmb*.35+uFlash*vec3(.2,.22,.3)); gl_FragColor=vec4(c*T+S,al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const h = top + 1.5, gm = new THREE.PlaneGeometry(F.w * 1.05, h, 1, 8); gm.translate(0, h / 2 - 1.5, 0); const o = new THREE.Mesh(gm, m); o.renderOrder = 29; place(o, F.s, F.x, 0); o.castShadow = o.receiveShadow = false; m.uniforms.uC0.value = hero.mesh.position; m.uniforms.uC1.value = lead.mesh.position; return o; });
  let fr = 0, pa = 0;
  hooks.push({
    reset() { init = true; }, shift(l) { org.z += l; init = true; }, quality(k) { g.instanceCount = floor(count * clamp(k * 1.15, .45, 1)); },
    update(dt) {
      const cs = camS(), n = FALLS.map((F, i) => { const s = F.s + L * Math.round((cs + 430 - F.s) / L); E[i].set(F.x, F.y + hAt(F.x, s) * .0, -s, F.w); return [s - cs, i]; }).filter(a => a[0] > -25 && a[0] < 330).sort((a, b) => a[0] - b[0]).slice(0, 4);
      const was = live; live = f[5] > .001 && n.length > 0; pts.visible = live; sheets.forEach(o => { o.visible = f[5] > .001; }); u.uAmt.value = f[5]; if (!live) return;
      if (!was) init = true; const p = u.uPick.value; p.set(n[0][1], n[1 % n.length][1], n[2 % n.length][1], n[3 % n.length][1]); if (n[0][0] < 90) p.w = p.x; pa += dt * 26; while (pa > 1) { pa--; const F = E[n[floor(random() * min(3, n.length))][1]]; if (-F.z - cs < 170) { const x = F.x + (random() - .5) * F.w, z = F.z + 1.5 + random() * 2; puff(x, hAt(x, -z) + .5, z, (random() - .5) * 5, .8 + random() * 2.2, 1.5 + random() * 3, 3 + random() * 2.4); } }
      if (init) org.set(FALLS[0].x, 0, E[n[0][1]].z);
      [hero, lead].forEach((c, i) => { carM[i].copy(c.mesh.matrixWorld); carI[i].copy(c.mesh.matrixWorld).invert(); carV[i].set(c.vx, c.vy, -c.v); });
      u.uDt.value = min(dt, .04); u.uFr.value = ++fr % 997; u.uInit.value = init ? 1 : 0; u.tP.value = A.textures[0]; u.tV.value = A.textures[1]; renderer.setRenderTarget(B); renderer.render(qs, qc); renderer.setRenderTarget(null);[A, B] = [B, A]; u.tP.value = A.textures[0]; u.tV.value = A.textures[1]; init = false;
    }
  });
}
// ── Пыль из-под колёс: клубы, мягко гаснущие у земли
{
  const N = lite ? 260 : 420, aP = new Float32Array(N * 4).fill(-99), aV = new Float32Array(N * 4); let k = 0; const acc = [0, 0];
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N;
  const bP = new THREE.InstancedBufferAttribute(aP, 4), bV = new THREE.InstancedBufferAttribute(aV, 4); bP.setUsage(THREE.DynamicDrawUsage); bV.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', bP); g.setAttribute('aV', bV);
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, uNow: { value: 0 }, uAmt: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: GLSL + `attribute vec4 aP,aV; uniform float uNow; varying vec2 vU; varying float vA,vS; varying vec3 vW; void main(){ float a=(uNow-aP.w)/(1.1+aV.w*.55); vU=position.xy; vS=fract(aP.w*7.31+aP.x); float life=2.*(1.-exp(-a*1.1));
      vec3 c=aP.xyz+aV.xyz*life*.55+vec3(1.3,.35,-.2)*a*a; float sz=(.35+aV.w*1.35*sqrt(clamp(a,0.,1.))); vec4 v=viewMatrix*vec4(c,1.); float an=vS*6.28+a*(vS-.5)*1.5; v.xy+=mat2(cos(an),sin(an),-sin(an),cos(an))*position.xy*sz; vW=(vec4(v.xyz-viewMatrix[3].xyz,0.)*viewMatrix).xyz;
      vA=smoothstep(0.,.08,a)*pow(max(1.-a,0.),1.6)*smoothstep(2.5,8.,-v.z); gl_Position=(a<0.||a>1.)?vec4(9.):projectionMatrix*v; }`,
    fragmentShader: GLSL + ATM + `uniform float uAmt; varying vec2 vU; varying float vA,vS; varying vec3 vW; void main(){ float r=length(vU); if(r>1.) discard; vec4 n=texture2D(uN,vU*.16+vS*7.); float a=smoothstep(1.,.15,r+(n.r-.5)*1.1)*vA*uAmt*.62; a*=smoothstep(-.1,.9,vW.y-ground(vW)); if(a<.004) discard;
      vec3 d=vW-uCam; float t=length(d); vec3 T,S; scatter(uCam,d/t,t,T,S); float lit=.75+.4*n.a-.25*vU.x+.2*vU.y; vec3 c=vec3(.86,.60,.37)*(uSunCol*.2*lit*(.8+.8*pow(max(dot(d/t,uSun),0.),3.))*(1.-.6*uShade)+uAmb*.32+uFlash*vec3(.2,.22,.3)); gl_FragColor=vec4(c*T+S,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 25; scene.add(o); let now = 0;
  var puff = (x, y, z, vx, vy, vz, size) => { const i = (k = (k + 1) % N) * 4; aP.set([x, y, z, now], i); aV.set([vx, vy, vz, size], i); bP.needsUpdate = bV.needsUpdate = true; };
  hooks.push({ reset() { aP.fill(-99); bP.needsUpdate = true; }, shift(l) { for (let i = 2; i < N * 4; i += 4) aP[i] += l; bP.needsUpdate = true; },
    update(dt) { now += dt; m.uniforms.uNow.value = now; m.uniforms.uAmt.value = f[5]; o.visible = f[5] > .001; if (!o.visible) return;
      [hero, lead].forEach((c, i) => { if (c.on) { acc[i] += dt * (lite ? 26 : 42) * (c.v / 28); while (acc[i] > 1) { acc[i]--; const sd = random() < .5 ? -1 : 1, z = 2.2 - floor(random() * 3) * 1.6; const x = c.x + sd * TRK, s = c.s - z - random() * .8; puff(x, hAt(x, s) + .25, -s, sd * (1 + random() * 1.4) + c.vx * .3, 1 + random() * 1.5, -c.v * (.16 + random() * .16), 1.2 + random() * 1.5); } }
        if (c.slam > .05) for (let j = 0; j < 26 * c.slam + 8; j++) { const a = random() * 6.28, r = 1.2 + random(); const x = c.x + cos(a) * r, s = c.s + sin(a) * r * 1.8; puff(x, hAt(x, s) + .3, -s, cos(a) * (3 + 4 * random()), 1.5 + random() * 3.5 * c.slam, -sin(a) * 3 - c.v * .4, 1.6 + random() * 2); } }); } });
}
