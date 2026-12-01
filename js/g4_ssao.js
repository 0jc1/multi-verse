/* APEVERSE G4 - js/g4_ssao.js : screen-space ambient occlusion for High / Ultra (Three.js r128 post chain of js/gfx.js).
   Scalable-AO style: the scene depth (a DepthTexture on the composer's first target) is turned back into view-space positions; a
   normal comes from screen derivatives; 10 (High) / 16 (Ultra) taps on a rotated spiral whose radius is ~0.7 m in world space
   estimate how enclosed each pixel is. Window reveals, eaves, gutters, the gap under a parked car, a doorway: all get their soft
   contact darkening. Faded with distance (the far city stays clean), skipped for the sky. Cost on Iris Xe: a few ms at 1536x864.
   Medium keeps the cheap baked contact AO of g4_core.js instead. AV.g4ssao = { on, taps } */
'use strict';
(function (AV) {
const G4 = AV.g4, X = AV.gfx; if (!G4 || !X || !AV.R || !AV.R.capabilities.isWebGL2 || !THREE.ShaderPass || !THREE.DepthTexture) return;
const S = AV.g4ssao = { on: false, taps: 0 };
const want = () => { const g = G4.preset(); return G4.on && AV.W && G4.WORLDS[AV.W.id] && (g === 'High' || g === 'Ultra') };
const shader = taps => ({
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uProjInv: { value: new THREE.Matrix4() }, uProj: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2(1, 1) }, uRadius: { value: .75 }, uK: { value: 1.25 }, uFade: { value: new THREE.Vector2(35, 80) }, uOn: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform mat4 uProjInv; uniform mat4 uProj; uniform vec2 uRes; uniform float uRadius, uK, uOn; uniform vec2 uFade; varying vec2 vUv;
    vec3 vpos(vec2 uv) { float d = texture2D(tDepth, uv).x; vec4 c = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return c.xyz / c.w; }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() { vec4 col = texture2D(tDiffuse, vUv); float d = texture2D(tDepth, vUv).x; if (uOn < .5 || d >= .99999) { gl_FragColor = col; return; }
      vec3 P = vpos(vUv); float dist = -P.z; float fade = 1.0 - smoothstep(uFade.x, uFade.y, dist); if (fade <= 0.0) { gl_FragColor = col; return; }
      vec3 N = normalize(cross(dFdx(P), dFdy(P)));
      vec4 pr = uProj * vec4(uRadius, 0.0, P.z, 1.0); float rpx = abs(pr.x / pr.w) * .5;   /* world radius -> uv radius at this depth */
      rpx = clamp(rpx, 2.0 / uRes.x, .12);
      float a0 = hash(gl_FragCoord.xy) * 6.2831, ao = 0.0;
      for (int i = 0; i < ${taps}; i++) { float t = (float(i) + .5) / ${taps}.0, ang = a0 + float(i) * 2.39996; vec2 o = vec2(cos(ang), sin(ang)) * rpx * t * vec2(uRes.y / uRes.x, 1.0);
        vec3 Q = vpos(vUv + o) - P; float qq = dot(Q, Q); ao += max(0.0, dot(Q, N) - .015 * dist) / (qq + .02) * (1.0 - smoothstep(uRadius * uRadius * 2.0, uRadius * uRadius * 6.0, qq)); }
      ao = clamp(1.0 - uK * ao / ${taps}.0, 0.0, 1.0); ao = mix(1.0, ao, fade);
      gl_FragColor = vec4(col.rgb * (.35 + .65 * ao), col.a); }` });
X.preBloom = X.preBloom || [];
X.preBloom.push((C, rt, w, h, q) => { if (!want()) { S.on = false; return null } const taps = G4.preset() === 'Ultra' ? 16 : 10;
  /* master 4.0 fix (black frame every 2nd frame on High): the composer ping-pongs renderTarget1 / renderTarget2, so the scene lands in
     either one. BOTH need their own depth texture, and the pass samples the depth of the buffer it reads this frame (sampling the
     target it is writing to was a feedback loop = a black frame). */
  const dt = () => { const d = new THREE.DepthTexture(w, h); d.type = THREE.UnsignedIntType; return d };
  rt.depthTexture = dt(); rt.depthBuffer = true; if (C.renderTarget2) { C.renderTarget2.depthTexture = dt(); C.renderTarget2.depthBuffer = true }
  const p = new THREE.ShaderPass(shader(taps)); p.material.extensions = { derivatives: true }; p.uniforms.tDepth.value = rt.depthTexture; p.uniforms.uRes.value.set(w, h);
  const ss = p.setSize ? p.setSize.bind(p) : null; p.setSize = (a, b) => { p.uniforms.uRes.value.set(a, b); if (ss) ss(a, b) };
  const cam = AV.cam; const r0 = p.render.bind(p); p.render = function (ren, wb, rb) { if (rb && rb.depthTexture) p.uniforms.tDepth.value = rb.depthTexture; p.uniforms.uProj.value.copy(cam.projectionMatrix); p.uniforms.uProjInv.value.copy(cam.projectionMatrixInverse); return r0.apply(this, arguments) };
  S.on = true; S.taps = taps; return p });
/* rebuild the post chain when the preset or the world changes (High <-> Ultra share gfx.js's quality index, so force it) */
let last = ''; const sync = () => { const k = G4.preset() + '|' + (AV.W && AV.W.id); if (k === last) return; last = k; try { if (X.active) X.debug().rebuild() } catch (e) { } };
{ const pe = AV.onWorldEnter; AV.onWorldEnter = function (W) { if (pe) pe(W); setTimeout(sync, 50) } }
{ const pq = AV.applyQuality; AV.applyQuality = function () { pq.apply(this, arguments); setTimeout(sync, 50) } }
})(window.AV);
