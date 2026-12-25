// Renderer, lights, camera, background and the image passes.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { N8AOPass } from 'n8ao';
import { studio } from './materials.js';

export function makeView(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .95; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 5, 900);
  const pm = new THREE.PMREMGenerator(r), envDay = pm.fromEquirectangular(studio()).texture, envNight = pm.fromEquirectangular(studio([.02, .025, .035], .035)).texture;
  scene.environment = envDay; scene.environmentIntensity = 1;
  const key = new THREE.DirectionalLight('#fff1df', 1.5); key.position.set(-48, 62, 72); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.radius = 5; key.shadow.normalBias = .035; key.shadow.bias = -.0002;
  Object.assign(key.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 10, far: 220 }); scene.add(key, key.target);
  const back = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: { a: { value: new THREE.Color('#d9a088') }, b: { value: new THREE.Color('#8f4a3c') }, res: { value: new THREE.Vector2(1, 1) }, c: { value: new THREE.Vector2(.5, .56) } }, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 a,b;uniform vec2 res,c;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec2 u=gl_FragCoord.xy/res;u-=c;u.x*=res.x/res.y;float d=smoothstep(.05,1.05,length(u*vec2(.85,1.)));gl_FragColor=vec4(mix(a,b,d)+(h(gl_FragCoord.xy)-.5)/200.,1.);}` }));
  back.renderOrder = -10; back.frustumCulled = false; scene.add(back);
  const comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })), ao = new N8AOPass(scene, cam, 4, 4);
  Object.assign(ao.configuration, { aoRadius: 2.2, distanceFalloff: 1, intensity: 3.2, gammaCorrection: false, halfRes: true, transparencyAware: false, color: new THREE.Color('#1a0d08') }); ao.setQualityMode('Medium'); ao.beautyRenderTarget.samples = 4;
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .07, .35, 2.4);
  comp.addPass(ao); comp.addPass(bloom); comp.addPass(new OutputPass());
  const v = { r, scene, cam, key, back, comp, ao, bloom, envDay, envNight, scale: 1, w: 0, h: 0 };
  v.resize = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, pr = Math.min(devicePixelRatio || 1, 2) * v.scale; v.w = w; v.h = h; r.setPixelRatio(pr); r.setSize(w, h, false); comp.setPixelRatio(pr); comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); back.material.uniforms.res.value.set(w * pr, h * pr); };
  v.render = () => comp.render();
  return v;
}
