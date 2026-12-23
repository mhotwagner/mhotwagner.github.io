// The camera's eye: HDR picture with smooth edges, glow, sunbeams through the trees, film-like colour.
import { T, U, Pass } from './util.js';
export function makePost(renderer, q) {
  let w = 0, h = 0, main, mips = [], rays, raysB; const HF = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  const L = 5, down = new Pass(/* glsl */`uniform sampler2D t; uniform vec2 px; uniform float first;
    vec3 g(vec2 d){ vec3 c = min(textureLod(t, uv+d*px, 0.).rgb, vec3(24.)); if (first>.5) { float l = max(c.r,max(c.g,c.b)); c *= smoothstep(.75,1.9,l)*.9 + .06; c /= 1.+l*.05; } return max(c, vec3(0.)); }
    void main(){ vec3 c = g(vec2(0.))*4. + g(vec2(-1.,-1.)) + g(vec2(1.,-1.)) + g(vec2(-1.,1.)) + g(vec2(1.,1.)); o = vec4(c/8., 1.); }`, { t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } });
  const up = new Pass(/* glsl */`uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c = vec3(0.);
    c += textureLod(t,uv+vec2(-2.,0.)*px,0.).rgb + textureLod(t,uv+vec2(2.,0.)*px,0.).rgb + textureLod(t,uv+vec2(0.,-2.)*px,0.).rgb + textureLod(t,uv+vec2(0.,2.)*px,0.).rgb;
    c += 2.*(textureLod(t,uv+vec2(-1.,1.)*px,0.).rgb + textureLod(t,uv+px,0.).rgb + textureLod(t,uv+vec2(1.,-1.)*px,0.).rgb + textureLod(t,uv-px,0.).rgb); o = vec4(c/12.*k, 1.); }`,
    { t: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } }, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation });
  const ray = new Pass(/* glsl */`uniform sampler2D t; uniform vec2 c; uniform float len, first, hz;
    void main(){ vec2 d = (c-uv)*len/12.; vec2 p = uv + d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)*first; vec3 s = vec3(0.); float w = 1.;
      for(int i=0;i<12;i++){ vec3 a = textureLod(t,p,0.).rgb; if(first>.5) a *= smoothstep(.55,.0,distance(p,c))*smoothstep(hz-.01,hz+.03,p.y); s += a*w; w *= .93; p += d; } o = vec4(s/8.3,1.); }`, { t: { value: null }, c: { value: new T.Vector2() }, len: { value: 1 }, first: { value: 1 }, hz: { value: 0 } });
  const fin = new Pass(/* glsl */`uniform sampler2D t, b, r; uniform float ex, rk, time, hit, asp; uniform vec3 tint;
    vec3 film(vec3 x){ // ACES-style curve in a wide gamut, so hot colours roll to white instead of clipping
      const mat3 A = mat3(.59719,.076,.0284, .35458,.90834,.13383, .04823,.01566,.83777), B = mat3(1.60475,-.10208,-.00327, -.53108,1.10813,-.07276, -.07367,-.00605,1.07602);
      x = A*x; x = (x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(B*x,0.,1.); }
    void main(){
      vec2 q = uv-.5; float v = dot(q*vec2(asp>1.?1.:asp,1.),q);
      vec3 c = textureLod(t, uv, 0.).rgb; c += textureLod(b, uv, 0.).rgb*.17 + textureLod(r, uv, 0.).rgb*rk;
      c *= ex*(1.-v*.62); c = film(c*1.32);
      float l = dot(c, vec3(.25,.65,.1)); c = mix(vec3(l), c, 1.10); c = mix(c, c*c*(3.-2.*c), .16); c += (1.-l)*(1.-l)*tint;
      c = mix(c, vec3(1.), hit);
      c = mix(c*12.92, 1.055*pow(max(c,vec3(.0031308)), vec3(1./2.4))-.055, step(.0031308,c));
      c += (fract(sin(dot(gl_FragCoord.xy+time*60.,vec2(12.9898,78.233)))*43758.5453)-.5)*.016; o = vec4(c,1.); }`,
    { t: { value: null }, b: { value: null }, r: { value: null }, ex: { value: 1 }, rk: { value: .3 }, time: { value: 0 }, hit: { value: 0 }, asp: { value: 1 }, tint: { value: new T.Vector3(.004, .006, .014) } });
  const p3 = new T.Vector3(), hzv = new T.Vector3(), clear = [];
  return { fin,
    size(W, H) { if (W === w && H === h) return; w = W; h = H; [main, rays, raysB, ...mips].forEach(x => x && x.dispose());
      main = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: q.ms, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); mips = []; let a = W, b = H; for (let i = 0; i < L; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); mips.push(new T.WebGLRenderTarget(a, b, HF)); }
      rays = new T.WebGLRenderTarget(mips[1].width, mips[1].height, HF); raysB = rays.clone(); },
    render(scene, cam, glowDir, k) {
      renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, cam);
      let src = main; for (let i = 0; i < L; i++) { down.u.t.value = src.texture; down.u.px.value.set(1 / src.width, 1 / src.height); down.u.first.value = i ? 0 : 1; down.draw(renderer, mips[i]); src = mips[i]; }
      p3.copy(cam.position).addScaledVector(glowDir, 500).project(cam); const on = p3.z < 1 && Math.abs(p3.x) < 1.7 && Math.abs(p3.y) < 1.7; const c = ray.u.c.value.set(p3.x * .5 + .5, p3.y * .5 + .5); hzv.copy(cam.position).addScaledVector(glowDir, 500).setY(cam.position.y).project(cam); ray.u.hz.value = hzv.y * .5 + .5;
      if (on) { ray.u.t.value = mips[1].texture; ray.u.len.value = .75; ray.u.first.value = 1; ray.draw(renderer, rays); ray.u.t.value = rays.texture; ray.u.len.value = .11; ray.u.first.value = 0; ray.draw(renderer, raysB); }
      const a = renderer.autoClear; renderer.autoClear = false; for (let i = L - 1; i > 0; i--) { up.u.t.value = mips[i].texture; up.u.px.value.set(1 / mips[i].width, 1 / mips[i].height); up.u.k.value = 1; up.draw(renderer, mips[i - 1]); } renderer.autoClear = a;
      fin.u.t.value = main.texture; fin.u.b.value = mips[0].texture; fin.u.r.value = raysB.texture; fin.u.rk.value = on ? k * Math.max(0, 1 - Math.max(0, Math.hypot(p3.x, p3.y) - .8)) : 0; fin.u.asp.value = w / h; fin.u.time.value = U.uTime.value % 10; fin.draw(renderer, null);
    } };
}
