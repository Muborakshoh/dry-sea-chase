// ───────────────────────── Песок: вложенные сетки вокруг камеры ─────────────────────────
{
  const N = 96, LV = 7, S0 = .8, p = [], ix = [];
  for (let l = 0; l < LV; l++) { const b = p.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) p.push(i - N / 2, l, j - N / 2);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { if (l && max(abs(i + .5 - N / 2), abs(j + .5 - N / 2)) < N / 4 - 2) continue; const a = b + j * (N + 1) + i; ix.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix);
  const n = new Float32Array(p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  const m = makeMat({ roughness: .95, metalness: 0 }, {
    vm: `float sp=${S0}*exp2(position.y); vec2 c0=floor(uCam.xz/(sp*2.)+.5)*sp*2.; vec2 xz=c0+position.xz*sp;
      transformed=vec3(xz.x, hTex(vec2(xz.x,-xz.y), max(0.,position.y-.7)).x, xz.y); vO=transformed;`,
    fp: `vec4 track(float s){ float t=s/${CELL}; float i=floor(t), f=t-i; ivec2 a=ivec2(int(mod(i,${TRN}.)),0), b=ivec2(int(mod(i+1.,${TRN}.)),0); return mix(texelFetch(uTr,a,0),texelFetch(uTr,b,0),f); }
      vec3 nSand; float wetK;`,
    color: `{ vec2 P=vec2(vW.x,-vW.z); float ds=length(vW-uCam); vec4 h=hTex(P,0.); vec4 n1=texture2D(uN,P/210.), n2=texture2D(uN,P/23.), n3=texture2D(uN,P/3.1);
      nSand=vec3(-h.y,1.,h.z);
      // рябь: искажённые волны поперёк ветра, гаснут с расстоянием
      float w1=dot(P,vec2(.22,1.))*2.9+n2.r*9., w2=dot(P,vec2(-.35,1.))*14.+n2.r*14.+n3.r*5.;
      float f1=exp(-ds/110.), f2=exp(-ds/22.);
      float salt=smoothstep(.55,.85,h.w+(n1.r-.5)*1.1)*smoothstep(.55,.2,length(h.yz)); float sand=1.-salt;
      vec2 rp=vec2(.22,1.)*cos(w1)*.13*f1*sand+vec2(-.35,1.)*cos(w2)*.20*f2*sand; nSand.x-=rp.x; nSand.z+=rp.y;
      nSand.xz+=(n3.rg-.5)*.16*f1;
      vec3 c=mix(vec3(.60,.375,.20),vec3(.74,.50,.29),smoothstep(.3,.7,n1.r)); c*=.86+.28*n2.a; c*=1.+.10*sin(w1)*f1*sand;
      // солончак с трещинами — бывшее морское дно
      float ck=smoothstep(.02,.16,texture2D(uN,P/19.).b+(n3.r-.5)*.1), fk=exp(-ds/90.);
      vec3 sc=vec3(.66,.58,.48)*(.8+.4*n2.r); sc*=mix(1.,mix(.35,1.,ck),fk); c=mix(c,sc,salt*.85); wetK=salt;
      // колеи обеих машин
      vec4 tr=track(P.y); for(int i=0;i<2;i++){ float x=(i==0?tr.x:tr.z), a=(i==0?tr.y:tr.w); float q=abs(abs(P.x-x)-1.32)/.34; float k=a*(1.-smoothstep(.75,1.1,q))*exp(-ds/160.);
        c*=1.-.36*k; nSand.z+=k*cos(P.y*16.+abs(P.x-x)*7.)*.34*f2; nSand.x+=sign(P.x-x)*sign(abs(P.x-x)-1.32)*a*(smoothstep(.6,1.,q)-smoothstep(1.,1.5,q))*.5*exp(-ds/50.); }
      // позёмка: полосы песка, гонимые ветром
      float dr=texture2D(uN,vec2(P.x*.012-uT*.11,P.y*.05+n1.r*.4)).r*texture2D(uN,vec2(P.x*.03-uT*.3,P.y*.11)).a; c=mix(c,vec3(.86,.60,.36),smoothstep(.27,.44,dr)*.5*uAtmo);
      diffuseColor.rgb=c; }`,
    normal: `nW=normalize(nSand);`, rough: `roughnessFactor=mix(.96,.7,wetK);`
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.renderOrder = 5; scene.add(mesh);
}
// небо рисуется последним из непрозрачных, чтобы не закрашивать закрытые пиксели
U.uStormTex = { value: null };
{
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }`,
    fragmentShader: GLSL + ATM + `varying vec3 vD; uniform sampler2D uStormTex; uniform vec2 uRes;
      void main(){ vec3 rd=normalize(vD), T, S; vec3 b=skyBase(rd); vec3 ro=vec3(0.,uCam.y,0.); vec3 rs=vec3(rd.x,max(rd.y,.0),rd.z);
        scatter(ro,rs,2e5,T,S); vec3 c=b*T+S;
        #ifdef STORM
        vec4 st=texture2D(uStormTex,gl_FragCoord.xy/uRes)*uStorm; if(st.a>.001){ vec3 T2,S2; scatter(ro,rs,430.,T2,S2); c=c*(1.-st.a)+st.rgb*T2+S2*st.a; }
        #endif
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }` });
  var sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), m); sky.frustumCulled = false; sky.renderOrder = 9; scene.add(sky);
}
