// The water: mirror reflections, see-through shallows with moving caustics, live ripples from everything that touches it, and glow at night.
import { T, U, GL_FOG, Pass, rng } from './util.js';
import { normalFrom, HMAP } from './land.js';

export function makeWater(renderer, q, hmap) {
  // tileable wave pattern from many small sines
  const r = rng(5), ws = []; for (let i = 0; i < 46; i++) { const k = 1 + Math.floor(Math.pow(r(), 1.6) * 15), a = r() * 6.283, x = Math.round(Math.cos(a) * k), y = Math.round(Math.sin(a) * k); if (x || y) ws.push([x * 6.2832, y * 6.2832, r() * 6.283, 1 / Math.pow(Math.hypot(x, y), 1.15)]); }
  const wn = normalFrom(256, (x, y) => { let s = 0; for (const w of ws) { const v = Math.sin(w[0] * x + w[1] * y + w[2]); s += w[3] * (1 - Math.abs(v)) * (w[3] > .2 ? 1 : .8); } return s * .085; }, 9);

  // ripple simulation in a window that follows the boat. r: height, g: last height, b: foam / glow, a: flattened grass
  const N = q.ripple, SPAN = U.uRipC.value.z, mk = () => new T.WebGLRenderTarget(N, N, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
  let A = mk(), B = mk(); const MAXS = 10, stamps = Array.from({ length: MAXS }, () => new T.Vector4()), foam = Array.from({ length: MAXS }, () => new T.Vector2());
  const sim = new Pass(/* glsl */`
    uniform sampler2D prev; uniform vec2 shift; uniform float px, span; uniform vec4 st[${MAXS}]; uniform vec2 sf[${MAXS}];
    void main(){
      vec2 p = uv + shift; vec4 c = textureLod(prev, p, 0.);
      if (any(greaterThan(abs(p-.5), vec2(.499)))) c = vec4(0.);
      float l = textureLod(prev, p-vec2(px,0.), 0.).r, r = textureLod(prev, p+vec2(px,0.), 0.).r, d = textureLod(prev, p-vec2(0.,px), 0.).r, u = textureLod(prev, p+vec2(0.,px), 0.).r;
      float h = c.r*2. - c.g + (l+r+d+u - 4.*c.r)*.30; h *= .986;
      float f = c.b*.982 + (textureLod(prev, p+vec2(px,px)*1.3, 0.).b - c.b)*.06, g = c.a*.9965;
      for (int i=0;i<${MAXS};i++) if (st[i].z > 0.) { float q = length((uv-st[i].xy)*span)/st[i].z; float k = exp(-q*q*2.2); h += st[i].w*k*(1.-q*q*.9); f = max(f, sf[i].x*smoothstep(1.25,.3,q)); g = max(g, sf[i].y*smoothstep(1.3,.5,q)); }
      float e = smoothstep(.5,.44,max(abs(uv.x-.5),abs(uv.y-.5)));
      o = vec4(clamp(h,-1.2,1.2)*e, c.r*.997*e, f*e, g*e);
    }`, { prev: { value: null }, shift: { value: new T.Vector2() }, px: { value: 1 / N }, span: { value: SPAN }, st: { value: stamps }, sf: { value: foam } });
  const queue = []; let acc = 0;

  const refl = new T.WebGLRenderTarget(q.refl, q.refl, { type: T.HalfFloatType, samples: q.reflMS });
  const u = Object.assign({ tR: { value: refl.texture }, wn: { value: wn }, hm: { value: hmap }, HM: { value: HMAP }, tm: { value: new T.Matrix4() }, uAmbC: { value: new T.Color() }, uNight: { value: 0 }, uRough: { value: 1 }, uDetail: { value: q.waterDetail } }, U);
  const mat = new T.ShaderMaterial({ uniforms: u, defines: q.waterDetail ? { DETAIL: 1 } : {},
    vertexShader: 'varying vec3 w; varying vec4 r; uniform mat4 tm; void main(){ vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; r = tm*p; gl_Position = projectionMatrix*viewMatrix*p; }',
    fragmentShader: /* glsl */`
    varying vec3 w; varying vec4 r; uniform sampler2D tR, wn, hm, uRip; uniform vec3 HM, uRipC, uSunDir, uSunCol, uAmbC; uniform float uTime, uNight, uRough;
    ${GL_FOG}
    float hA(vec2 p){ return texture2D(hm, (p-HM.xy)/HM.z+.5).r; }
    float h1(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
    vec2 nz(vec2 p){ return texture2D(wn, p).xy*2.-1.; }
    void main(){
      vec3 toC = cameraPosition - w; float dist = length(toC); vec3 V = toC/dist; vec2 p = w.xz; float t = uTime;
      float h0 = max(-hA(p), 0.);
      float sea = smoothstep(200., 330., p.x), calm = mix(1., .28, smoothstep(78., 118., p.y)) * mix(1.,1.7,sea);
      vec2 n = nz(p*.021 + t*vec2(.0035,.0022))*.55 + nz(p.yx*.057 + t*vec2(-.011,.006))*.55;
      #ifdef DETAIL
        n += nz(p*.19 + t*vec2(.021,-.017))*.42 + nz(p.yx*.53 - t*vec2(.03,.024))*.22*smoothstep(60.,8.,dist);
      #else
        n += nz(p*.23 + t*vec2(.021,-.017))*.5;
      #endif
      float gust = .55 + .75*vn(p*.02 + t*.03); n *= calm*gust*uRough*.30;
      vec2 ruv = (p-uRipC.xy)/uRipC.z+.5; float foam = 0., rip = 0.; vec2 rn = vec2(0.);
      if (all(lessThan(abs(ruv-.5), vec2(.49)))) { float e = 1./${N}.; vec4 c = texture2D(uRip, ruv); rn = vec2(texture2D(uRip, ruv+vec2(e,0.)).r - texture2D(uRip, ruv-vec2(e,0.)).r, texture2D(uRip, ruv+vec2(0.,e)).r - texture2D(uRip, ruv-vec2(0.,e)).r)*2.1; foam = c.b; rip = c.r; }
      n -= rn;
      float flat_ = 1./(1.+dist*.012); vec3 N = normalize(vec3(n.x*flat_, 1., n.y*flat_));
      float nv = max(dot(N,V), .02), fr = .02 + .98*pow(1.-nv, 5.); fr = min(fr*1.08, 1.);
      // mirror
      vec2 sc = r.xy/r.w; vec2 off = N.xz*vec2(.55,.9)*(1.-exp(-dist*.09)); sc += off; sc.y = clamp(sc.y,.002,.998); sc.x = clamp(sc.x,.002,.998);
      vec3 R = texture2D(tR, sc).rgb;
      // look down through the surface to the sand
      vec3 T = refract(-V, N, .75); float d0 = min(h0, 4.); vec2 bp = p + T.xz/max(-T.y,.35)*d0*.8; float d = max(-hA(bp), 0.);
      float path = d*(1. + 1./max(-T.y,.4))*.5;
      float gn = vn(bp*.11)*.6 + vn(bp*.45)*.4, grassy = smoothstep(.50,.62,gn)*smoothstep(.45,1.0,d)*smoothstep(100.,84.,bp.y);
      float rib = sin(bp.x*2.1 + bp.y*3.4 + vn(bp*.6)*5.)*.5+.5;
      vec3 sand = mix(vec3(.55,.46,.31), vec3(.80,.70,.50), rib*.45+vn(bp*3.)*.55);
      sand = mix(sand, vec3(.09,.10,.035)*(.5+vn(bp*vec2(5.,9.))*1.2), grassy*.9); sand = mix(sand, vec3(.085,.068,.035), smoothstep(90.,106.,bp.y)*.86);
      vec2 cu = bp*.30 + T.xz*.2 + vn(bp*.5)*.05; float ca = texture2D(wn, cu + t*vec2(.013,.010)).a, cb = texture2D(wn, cu.yx*1.13 - t*vec2(.012,.009)).a;
      float caus = pow(clamp(1.-abs(ca-cb)*4.2,0.,1.), 4.) * (1.-uNight*.8) * mix(1.,.35,smoothstep(84.,104.,bp.y)) * smoothstep(48.,10.,dist);
      float sunl = max(uSunDir.y,0.)*1.5+.12;
      vec3 bed = sand*(uSunCol*sunl*(.46 + caus*.95*exp(-d*.45)*smoothstep(.05,.4,d)) + uAmbC*.95)*.62;
      vec3 absorb = mix(vec3(.62,.155,.20), vec3(.55,.42,.75), smoothstep(84.,112.,p.y));
      vec3 body = mix(vec3(.020,.150,.125), vec3(.026,.034,.014), smoothstep(84.,112.,p.y)) * (uSunCol*sunl*.55 + uAmbC*.9);
      vec3 ex = exp(-absorb*path*1.35); vec3 below = bed*ex + body*(1.-ex);
      // light glowing through little wave tops facing the sun
      below += body*uSunCol*pow(max(dot(-V,uSunDir),0.),3.)*max(rip*2.+n.x*.6,0.)*1.2;
      vec3 c = mix(below, R, fr);
      // sun glitter
      vec3 N2 = normalize(vec3(n.x*1.25*flat_ + (nz(p*.9+t*.05).x)*.05, 1., n.y*1.25*flat_ + (nz(p*.9-t*.04).y)*.05)); vec3 H = normalize(V+uSunDir); float nh = max(dot(N2,H),0.);
      float shade = smoothstep(.12,.6, dot(R,vec3(.33))/max(dot(uSunCol,vec3(.16)),.02));
      c += uSunCol*(pow(nh, 900.)*9. + pow(nh, 140.)*.35)*shade*fr*3.;
      // foam and lapping edges; at night both become living blue light
      float lap = smoothstep(.16,.0,h0 + .05*sin(t*1.1 + vn(p*.3)*9.))*smoothstep(.0,.03,h0)*(1.-smoothstep(84.,96.,p.y));
      float surf = sea*0. ; { float sx = p.x - 214. - vn(vec2(p.y*.03,1.))*14.; float wv = fract(t*.055 + vn(vec2(p.y*.018,t*.02))*.8); float line = abs(sx - (46. - wv*52.)); surf = smoothstep(3.2,.0,line)*smoothstep(.0,.25,wv)*smoothstep(150.,190.,p.x)*step(p.y,250.); }
      float br = vn(p*3.1 + t*.3)*.55 + vn(p*7.3 - t*.4)*.45; float fo = clamp(foam*1.35,0.,1.); fo = smoothstep(1.-fo, 1.35-fo*.6, br+.22*fo); fo = max(max(fo, lap*step(.35,br)*.7), surf*step(.3,br)*.85);
      vec3 foamC = (uSunCol*(sunl*.9+.12) + uAmbC*1.25)*.62;
      c = mix(c, foamC, fo*mix(.88,.18,uNight));
      float bio = foam*foam*1.3 + abs(rip)*.9*smoothstep(.02,.18,abs(rip)) + lap*.25; bio *= .45+.9*vn(p*5.+t*.7); float sp = step(.985, h1(floor(p*9.)))*smoothstep(.02,.3,foam+abs(rip)*2.);
      c += uNight*(vec3(.02,.42,1.)*bio*1.25 + vec3(.25,.8,1.)*(bio*bio*.7 + sp*1.6));
      gl_FragColor = vec4(airlight(c, w, cameraPosition), 1.);
    }` });
  const g = new T.CircleGeometry(5200, 64); g.rotateX(-Math.PI / 2); const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.position.y = 0; mesh.renderOrder = 2;

  const cam = new T.PerspectiveCamera(), plane = new T.Plane(), v4 = new T.Vector4(), qv = new T.Vector4(), tgt = new T.Vector3(), rotM = new T.Matrix4(), look = new T.Vector3(); cam.layers.enable(2);
  return { mesh, u, refl,
    stamp(x, z, rad, h, fo = 0, flatG = 0) { if (queue.length < 60) queue.push([x, z, rad, h, fo, flatG]); },
    step(dt) { // fixed-rate ripples so slow machines behave the same
      acc = Math.min(acc + dt, .05); let first = true; const C = U.uRipC.value, tx = SPAN / N, nx = Math.round(U.uBoat.value.x / tx) * tx, nz = Math.round(U.uBoat.value.y / tx) * tx;
      while (acc >= 1 / 60) { acc -= 1 / 60;
        sim.u.shift.value.set(first ? (nx - C.x) / SPAN : 0, first ? (nz - C.y) / SPAN : 0); if (first) { C.x = nx; C.y = nz; } first = false;
        for (let i = 0; i < MAXS; i++) { const s = queue.shift(); if (s) { stamps[i].set((s[0] - C.x) / SPAN + .5, (s[1] - C.y) / SPAN + .5, s[2], s[3]); foam[i].set(s[4], s[5]); } else stamps[i].z = 0; }
        sim.u.prev.value = A.texture; sim.draw(renderer, B); [A, B] = [B, A]; }
      U.uRip.value = A.texture;
    },
    reflect(scene, camera) { // draw the world upside-down for the mirror
      const p = camera.position; cam.position.set(p.x, -p.y, p.z); rotM.extractRotation(camera.matrixWorld);
      look.set(0, 0, -1).applyMatrix4(rotM).add(p); tgt.set(look.x, -look.y, look.z); cam.up.set(0, 1, 0).applyMatrix4(rotM); cam.up.y *= -1; cam.lookAt(tgt); cam.near = camera.near; cam.far = camera.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix);
      u.tm.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      plane.setComponents(0, 1, 0, .03).applyMatrix4(cam.matrixWorldInverse); v4.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const m = cam.projectionMatrix, e = m.elements;
      qv.set((Math.sign(v4.x) + e[8]) / e[0], (Math.sign(v4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v4.multiplyScalar(2 / v4.dot(qv)); e[2] = v4.x; e[6] = v4.y; e[10] = v4.z + 1; e[14] = v4.w; cam.projectionMatrixInverse.copy(m).invert();
      const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; mesh.visible = false; renderer.setRenderTarget(refl); renderer.clear(); renderer.render(scene, cam); mesh.visible = true; renderer.shadowMap.autoUpdate = sh;
    } };
}
