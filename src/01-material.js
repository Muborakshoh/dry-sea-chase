// ───────────────────────── Материалы: общий патч стандартного шейдера ─────────────────────────
// Каскады теней (см. шаг 3). Пока shadow.intensity = 0, карты теней не рисуются.
const NSTEP = 1 + LAST_STEP, f = Array(9).fill(0);        // f[i] — плавное включение шага i
const hooks = [];                      // шаги регистрируют здесь свои обновления
camera.updateMatrixWorld();
const CASC = 3, FAR = 300;
const csm = new THREE.CSM({ camera, parent: scene, cascades: CASC, maxFar: FAR, mode: 'custom', shadowMapSize: 1024, lightDirection: SUN.clone().negate(), lightIntensity: 3, lightNear: 1, lightFar: 900, lightMargin: 160, shadowBias: -.0004,
  customSplitsCallback: (n, near, far, out) => out.push(26 / far, 95 / far, 1) });
csm.lights.forEach((l, i) => { l.shadow.intensity = 0; l.shadow.autoUpdate = false; l.shadow.normalBias = [.03, .1, .3][i]; l.shadow.radius = [1.6, 1.3, 1][i]; if (i === 0 && !lite) l.shadow.mapSize.set(2048, 2048); });

const put = (src, key, add, before) => { if (!src.includes(key)) throw Error('chunk ' + key); return src.replace(key, before ? add + key : key + add); };
function patchVertex(sh, o) {
  sh.vertexShader = put(sh.vertexShader, '#include <common>', '\n' + GLSL + 'varying vec3 vW, vO;\n' + (o.vp || ''));
  sh.vertexShader = put(sh.vertexShader, '#include <begin_vertex>', '\nvO=position;\n' + (o.vm || '') + '\nvec4 wp_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp_=instanceMatrix*wp_;\n#endif\nvW=(modelMatrix*wp_).xyz;\n');
}
let matId = 0;
/* o: vp/vm — объявления и код вершин, fp — функции, color — правка diffuseColor, normal — мировая нормаль nW, rough, emit */
function makeMat(params, o) {
  const m = new THREE.MeshStandardMaterial(params); csm.setupMaterial(m);
  const base = m.onBeforeCompile, id = 'm' + matId++;
  m.onBeforeCompile = sh => {
    base(sh); Object.assign(sh.uniforms, U, o.uniforms); patchVertex(sh, o);
    let f = sh.fragmentShader;
    f = put(f, '#include <common>', '\n' + GLSL + ATM + 'varying vec3 vW, vO;\n' + (o.fp || ''));
    f = put(f, '#include <color_fragment>', '\n' + (o.color || ''));
    f = put(f, '#include <roughnessmap_fragment>', '\n' + (o.rough || ''));
    f = put(f, '#include <normal_fragment_maps>', '\n' + (o.normal ? 'vec3 nW=inverseTransformDirection(normal,viewMatrix);\n' + o.normal + '\nnormal=normalize((viewMatrix*vec4(nW,0.)).xyz);\n' : ''));
    f = put(f, '#include <emissivemap_fragment>', '\n' + (o.emit || ''));
    f = put(f, '#include <opaque_fragment>', `
      { vec3 nF=inverseTransformDirection(normal,viewMatrix); gl_FragColor.rgb+=diffuseColor.rgb*uFlash*vec3(.34,.38,.52)*(.2+max(dot(nF,uBolt),0.));
        vec3 d_=vW-uCam, T_, S_; float t_=length(d_); scatter(uCam,d_/t_,t_,T_,S_); gl_FragColor.rgb=gl_FragColor.rgb*T_+S_; }\n`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => id; return m;
}
function depthMat(o) { const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), id = 'd' + matId++; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, o.uniforms); patchVertex(sh, o); }; m.customProgramCacheKey = () => id; return m; }

// Сборщик геометрии: детали одного объекта складываются в один вызов отрисовки
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; }
  tri(a, b, c, color, m = 0) { const n = V3().crossVectors(V3().subVectors(b, a), V3().subVectors(c, a)).normalize(); for (const v of [a, b, c]) { this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(color.r, color.g, color.b); this.m.push(m); } }
  quad(a, b, c, d, color, m) { this.tri(a, b, c, color, m); this.tri(a, c, d, color, m); }
  geo(g, M, color, m = 0) { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(M); const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { this.p.push(p[i]); this.n.push(n[i]); } for (let i = 0; i < p.length / 3; i++) { this.c.push(color.r, color.g, color.b); this.m.push(m); } }
  box(w, h, d, x, y, z, color, m, rx = 0, ry = 0, rz = 0) { this.geo(new THREE.BoxGeometry(w, h, d), TRS(x, y, z, rx, ry, rz), color, m); }
  cyl(r, h, x, y, z, color, m, rx = 0, ry = 0, rz = 0, seg = 10, r2 = r) { this.geo(new THREE.CylinderGeometry(r2, r, h, seg), TRS(x, y, z, rx, ry, rz), color, m); }
  beam(a, b, w, h, color, m, up = V3(0, 0, 1)) { const d = V3().subVectors(b, a), l = d.length(), M = new THREE.Matrix4().lookAt(a, b, up); M.setPosition(V3().addVectors(a, b).multiplyScalar(.5)); this.geo(new THREE.BoxGeometry(w, h, l), M, color, m); }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3)); g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(this.m), 1)); g.computeBoundingSphere(); return g; }
}
function TRS(x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { return new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(s, s, s)); }

// объекты трассы: каждый кадр ставятся на ближайший к камере виток кольца
const placed = [];
function place(o, s, x, y, h = 0) { o.position.set(x, y, -s); placed.push({ o, s, y, h }); scene.add(o); o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); return o; }
function updatePlaced(camS) { const k = mix(.04, 1, DUNE); for (const p of placed) { const s = p.s + L * Math.round((camS + 430 - p.s) / L); p.o.position.z = -s; p.o.position.y = p.y + p.h * k; } }
