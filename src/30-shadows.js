// Шаг 3. Cascaded Shadow Maps: сами каскады созданы в «Материалах», обновляются в render().
// Здесь — лучи в пыли между шпангоутами: они видны, когда включены и тени, и пыль.
{
  const p = [], q = [], R = rng(3), dir = SUN.clone().negate(), s0 = (Z.hull[0] + Z.hull[1]) / 2;
  for (let i = 3; i < 36; i++) { if (R() < .35) continue; const z = (i - 19) * 4 + 2, y = 9 + R() * 8, h = 2.2 + R() * 2.6, x = -12.4, len = (y + 1) / -dir.y;
    const A = [x, y - h / 2, z], B = [x, y + h / 2, z], C = [x + dir.x * len, B[1] + dir.y * len, z + dir.z * len], D = [x + dir.x * len, A[1] + dir.y * len, z + dir.z * len];
    p.push(...A, ...B, ...C, ...A, ...C, ...D); q.push(0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q), 2));
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, uK: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: GLSL + ATM + `varying vec2 vU; varying vec3 vW; uniform float uK; void main(){ float e=sin(vU.y*3.1416); float n=texture2D(uN,vec2(vU.x*.3-uT*.02,vU.y*.2+vW.z*.03)).r;
      float a=e*e*(.35+1.3*n*n*1.6)*smoothstep(0.,.05,vU.x)*smoothstep(1.,.55,vU.x)*smoothstep(3.,14.,length(vW-uCam)); gl_FragColor=vec4(uSunCol*vec3(1.,.72,.42)*a*uK*.04,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 20; place(o, s0, 0, 0); o.castShadow = false; hooks.push({ update() { m.uniforms.uK.value = f[3] * f[4]; o.visible = f[3] * f[4] > .01; } });
}
