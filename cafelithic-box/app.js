/* Cafélithic box — interactive 3D unboxing viewer
   MS3DSTUDIO · three.js, no build step.  Settings are in CONFIG below. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/* ------------------------------------------------------------------ CONFIG */
const CONFIG = {
  website: '',                      // logo link. Leave '' until the website is live.
  start: 'power',
  yaw: -0.52,                       // starting turn of the box (radians)
  fov: 27, pitch: 10,               // virtual camera that matches the backdrops
  options: [
    { id: 'power',   name: 'Power',   line: 'Born to Rule.',        sub: 'Black stone · Brass',
      card: '#333637', foam: '#151515', foil: '#f3c56b', metal: '#e7c495', metalRough: .14, led: '#ffab3d', glow: .8,
      stone: { map: 'stone-granite', scale: 5.5, rough: .34, metal: 0, normal: 'stone-granite-n', nScale: .35 },
      band:  { map: 'stone-granite', scale: 5.5, rough: .34, metal: 0, normal: 'stone-granite-n', nScale: .35 },
      bg: { gy: .80, top: .27 }, key: '#fff0df', keyI: 2.2, env: 1.06, expo: 1.0, envRot: 1.9 },
    { id: 'balance', name: 'Balance', line: 'Master the Balance.',  sub: 'Gray stone · Silver',
      card: '#9f9f9e', foam: '#9f9f9e', foil: '#dfe1e4', metal: '#c2c4c7', metalRough: .26, led: '#62d4ff', glow: .7,
      stone: { map: 'stone-gray', scale: 2.2, rough: .24, metal: 0, mirror: true },
      band:  { map: 'stone-gray', scale: 2.2, rough: .24, metal: 0, mirror: true },
      bg: { gy: .765, top: .24 }, key: '#f6f8ff', keyI: 2.3, env: 1.30, expo: 1.0, envRot: 1.9 },
    { id: 'wisdom',  name: 'Wisdom',  line: 'Wisdom Never Ages.',   sub: 'White stone · Gold',
      card: '#b6b1a8', foam: '#b6b1a8', foil: '#f0c35f', metal: '#e7c495', metalRough: .14, led: '#ffd27a', glow: .42,
      stone: { map: 'stone-white', scale: 3, rough: .22, metal: 0 },
      band:  { map: 'stone-white', scale: 3, rough: .22, metal: 0 },
      bg: { gy: .80, top: .27 }, key: '#fff6e8', keyI: 2.5, env: 1.42, expo: 1.02, envRot: 1.9 },
    { id: 'calm',    name: 'Calm',    line: 'Rule in Silence.',     sub: 'Green stone · Brass',
      card: '#4e684c', foam: '#4e684c', foil: '#e2b56a', metal: '#e7c495', metalRough: .14, led: '#9ce8a0', glow: .62,
      stone: { map: 'stone-green', scale: 3, rough: .22, metal: 0, mirror: true },
      band:  { map: 'stone-green-band', scale: 3.2, rough: .22, metal: 0, mirror: true },
      bg: { gy: .82, top: .29 }, key: '#f8faf2', keyI: 2.3, env: 1.30, expo: 1.0, envRot: 1.9 },
    { id: 'courage', name: 'Courage', line: 'Fearless by Nature.',  sub: 'Red stone · Gold',
      card: '#5e1918', foam: '#5e1918', foil: '#f0c35f', metal: '#e7c495', metalRough: .14, led: '#ff7a2e', glow: .85,
      stone: { map: 'stone-red', scale: 3, rough: .22, metal: 0, gain: 2.3 },
      band:  { map: 'stone-red-band', scale: 3, rough: .32, metal: 0 },
      bg: { gy: .81, top: .28 }, key: '#ffeedd', keyI: 2.8, env: 1.47, expo: 1.05, envRot: 1.9 },
  ],
  drinks: [                         // dial screens, in order (tex/dial-1…5.webp)
    { name: 'Espresso', sub: 'Single shot' }, { name: 'Doppio', sub: 'Double shot' }, { name: 'Americano', sub: 'Long black' },
    { name: 'Cappuccino', sub: 'Foam crown' }, { name: 'Latte Macchiato', sub: 'Three layers' },
  ],
  cinematic: {                      // the 10-second cinematic view
    seconds: 10,
    // per colourway: the talking character (video on black, shown as a double exposure) and the lines of its poem
    cast: {
      power: { video: 'cine/power.mp4', lines: [[.4, 'I was stone before the kingdoms woke.'], [3.6, 'Fire gave me a crown.'], [5.9, 'Pour, and the morning kneels.'], [7.9, 'I was born to rule.']] },   // [second the line starts, text]
      balance: { video: 'cine/balance.mp4', lines: [[.8, 'I stand between the hurry and the hush.'], [3.5, 'Stone below, steam above.'], [5.8, 'One breath. One measured pour.'], [8.2, 'Master the balance.']], gain: .5, tone: 'grayscale(.85) sepia(.12) hue-rotate(165deg) contrast(1.3) brightness(.62)' },   // gain = film strength (pale statues need less), tone = CSS grade of the film
      wisdom: { video: 'cine/wisdom.mp4', lines: [[.5, 'I have watched a thousand mornings.'], [3.0, 'Each cup, a question answered.'], [5.5, 'Marble keeps what time forgets.'], [7.7, 'Wisdom never ages.']], gain: .5, tone: 'sepia(.5) saturate(1.15) contrast(1.3) brightness(.6)' },
      calm: { video: 'cine/calm.mp4', lines: [[.8, 'Strength needs no thunder.'], [2.7, 'Still as green stone, deep as the forest.'], [5.6, 'I pour without a word.'], [7.6, 'Rule in silence.']], gain: .9, tone: 'saturate(1.15) contrast(1.4) brightness(.8)' },
      courage: { video: 'cine/courage.mp4', lines: [[1.0, 'I was forged where the earth burns red.'], [3.1, 'No dawn has made me kneel.'], [5.2, 'Drink, and face the day.'], [7.1, 'Fearless by nature.']], gain: .62, tone: 'sepia(.35) saturate(1.35) contrast(1.2) brightness(.72)' },
    },
  },
  drinkEvery: 3.4,                  // seconds between drinks while the machine is on
  dialZoom: 2.7, dialYaw: -0.3,     // close-up on the dial
  sfx: { open: 'sfx/open.mp3', foam: 'sfx/foam.mp3', reveal: 'sfx/reveal.mp3', close: 'sfx/close.mp3', dial: 'sfx/dial.mp3', sw: id => `sfx/switch-${id}.mp3?v=3` },
  volume: .8,
};

/* ------------------------------------------------------------------- setup */
const $ = id => document.getElementById(id);
const panel = $('panel'), canvas = $('gl'), bgs = [$('bgA'), $('bgB')];
const small = Math.min(window.innerWidth, window.innerHeight) < 720 || (navigator.deviceMemory && navigator.deviceMemory <= 4);
const SFX = small ? '-m' : '';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CONFIG.fov, 16 / 9, .05, 20);
const stage = new THREE.Group(); scene.add(stage);
const boxG = new THREE.Group(), baseG = new THREE.Group(), lidG = new THREE.Group(), packG = new THREE.Group(),
      foamR = new THREE.Group(), foamL = new THREE.Group(), machineG = new THREE.Group();
packG.add(foamR, foamL, machineG); boxG.add(baseG, lidG, packG); stage.add(boxG);

const key = new THREE.DirectionalLight(0xffffff, 2.4);
key.position.set(-1.5, 2.3, 1.7); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 7; key.shadow.blurSamples = 18; key.shadow.bias = -.0004;
Object.assign(key.shadow.camera, { left: -1.1, right: 1.1, top: 1.1, bottom: -1.1, near: .5, far: 6 });
scene.add(key, key.target);
const fill = new THREE.DirectionalLight(0xffffff, .5); fill.position.set(1.8, 1.2, 1.2); scene.add(fill);

const catcher = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: .36 }));
catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true; scene.add(catcher);

/* soft contact shadow that hugs the footprint */
function contactTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); g.filter = 'blur(18px)'; g.fillStyle = '#000';
  g.beginPath(); g.roundRect(48, 48, 160, 160, 10); g.fill();
  const t = new THREE.CanvasTexture(c); return t;
}
const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({ map: contactTexture(), transparent: true, depthWrite: false, opacity: .62, color: 0x000000 }));
contact.rotation.x = -Math.PI / 2; contact.position.y = .0015; contact.renderOrder = -1; stage.add(contact);

/* ----------------------------------------------------------------- loading */
const manager = new THREE.LoadingManager();
manager.onProgress = (_u, n, total) => { $('bar').style.width = Math.round(n / total * 100) + '%'; };
const texLoader = new THREE.TextureLoader(manager);
const texCache = new Map();
function tex(name, { srgb = true, repeat = false, mirror = false, keep = true } = {}) {
  const url = `tex/${name}.webp`;
  if (texCache.has(url)) return texCache.get(url);
  const p = new Promise((res, rej) => texLoader.load(url, t => {
    t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (repeat) t.wrapS = t.wrapT = mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); res(t);
  }, undefined, rej));
  if (keep) texCache.set(url, p);
  return p;
}
const preloadImage = url => new Promise(res => { const i = new Image(); i.onload = i.onerror = () => res(url); i.src = url; });
const bgUrl = id => `bg/${id}${SFX}.webp`;

/* --------------------------------------------------------------- materials */
const M = {};
const foilU = { value: new THREE.Color('#f3c56b') };
const foamBase = new THREE.Color('#151515'), ledColor = new THREE.Color('#ffab3d'), ledOff = new THREE.Color(0x141414);   // foam is coloured to match each machine
function printMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, envMapIntensity: 1.1, specularIntensity: .22 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uFoil = foilU;
    sh.fragmentShader = sh.fragmentShader
      .replace('uniform float opacity;', 'uniform float opacity;\nuniform vec3 uFoil;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_METALNESSMAP
          float foilMask = texture2D( metalnessMap, vMetalnessMapUv ).b;
          diffuseColor.rgb = mix( diffuseColor.rgb, uFoil, smoothstep( .3, .7, foilMask ) );
        #endif`);
  };
  return m;
}
function grainNormal(size, dots, strength) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, size, size);
  for (let i = 0; i < dots; i++) {
    const x = Math.random() * size, y = Math.random() * size, r = 1 + Math.random() * 2.2, a = Math.random() * 6.283;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${128 + Math.cos(a) * strength | 0},${128 + Math.sin(a) * strength | 0},255,.9)`); gr.addColorStop(1, 'rgba(128,128,255,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
}
function buildMaterials() {
  const std = o => new THREE.MeshStandardMaterial(o);
  const glass = (opacity) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, metalness: 0, transparent: true, opacity, envMapIntensity: 1.7, side: THREE.DoubleSide, depthWrite: false, specularIntensity: 1 });
  M.printBase = printMaterial(); M.printLid = printMaterial();
  const card = o => new THREE.MeshPhysicalMaterial({ roughness: .8, specularIntensity: .22, ...o });
  M.cardBase = card({}); M.cardLid = card({ side: THREE.DoubleSide });
  const stone = () => new THREE.MeshPhysicalMaterial({ specularIntensity: .16, envMapIntensity: .8 });   // polished stone without mirror-white glare at grazing angles
  M.band = stone(); M.stone = stone();
  M.metal = std({ metalness: 1 });
  M.title = std({ metalness: 1, roughness: .24, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 1.3 });
  M.label = std({ roughness: .55, polygonOffset: true, polygonOffsetFactor: -2 });
  M.window = glass(.13);
  const fn = grainNormal(256, 2600, 46); fn.repeat.set(5, 5);
  M.foam = new THREE.MeshPhysicalMaterial({ color: 0xe6e5e2, roughness: .7, specularIntensity: .3, normalMap: fn, normalScale: new THREE.Vector2(.9, .9) });
  M.tank = glass(.2);
  M.chrome02 = std({ color: 0xe9e9e9, metalness: 1, roughness: .06 });
  M.chrome10 = std({ color: 0xe6e6e6, metalness: 1, roughness: .13 });
  M.chrome20 = std({ color: 0xe2e2e2, metalness: 1, roughness: .24 });
  M.tray = std({ color: 0xc9c2b6, metalness: 1, roughness: .44 });
  M.black = std({ color: 0x0b0b0b, roughness: .42 });
  M.gloss = std({ color: 0x0d0d0d, roughness: .12 });
  M.rubber = std({ color: 0x101010, roughness: .6 });
  M.paint = std({ color: 0x15171a, roughness: .45 });
  M.led = new THREE.MeshBasicMaterial({ color: 0x141414, toneMapped: false });   // light strip: shows the exact LED colour
  M.screen = std({ color: 0x050505, roughness: .2, emissive: 0xffffff, emissiveIntensity: 0 });
  M.glow = std({ color: 0x030303, roughness: .25 });
}
const pickMaterial = (node, matName) => {
  const n = matName.replace(/^X_/, '');
  const lid = node.startsWith('B_Lid'), base = node.startsWith('B_Base') || node.startsWith('B_Band');
  if (n === 'BoxPrint') return lid ? M.printLid : M.printBase;
  if (n === 'CardInner') return lid ? M.cardLid : M.cardBase;
  if (n === 'Stone') return base ? M.band : M.stone;
  if (n === 'Metal') return M.metal;
  if (n === 'TitleFoil') return M.title;
  if (n === 'Label') return M.label;
  if (n === 'Window') return M.window;
  if (n === 'Foam') return M.foam;
  if (n === 'TankPlastic') return M.tank;
  if (n === 'BlackPlastic') return M.black;
  if (n === 'GlossBlack') return M.gloss;
  if (n === 'Rubber') return M.rubber;
  if (n === 'BodyPaint') return M.paint;
  if (n === 'DialScreen') return M.screen;
  if (n === 'ScreenGlow') return M.glow;
  if (n === 'LED') return node === 'M_LED' ? M.led : M.chrome20;
  if (n === 'Chrome02') return M.chrome02;
  if (n === 'Chrome10') return node === 'M_Drip-Tray' ? M.tray : M.chrome10;
  if (n === 'Chrome20') return M.chrome20;
  if (n.startsWith('Plain_')) { const v = parseInt(n.split('_')[1], 10); return v < 5 ? M.gloss : v < 20 ? M.paint : null; }
  return null;
};

async function loadModel() {
  const gltf = await new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).loadAsync('model/cafelithic-box.glb');
  const tops = [...gltf.scene.children];
  for (const node of tops) {
    const name = node.name;
    node.traverse(o => {
      if (!o.isMesh) return;
      const m = pickMaterial(name, o.material.name || '');
      if (m) o.material = m;
      o.castShadow = !/^B_(Window|Title|Label)/.test(name); o.receiveShadow = false;
    });
    const g = name.startsWith('M_') ? machineG : name === 'B_FoamR' ? foamR : name === 'B_FoamL' ? foamL
      : (name.startsWith('B_Lid') || name === 'B_Window') ? lidG : baseG;
    g.add(node);
  }
}

/* ------------------------------------------------------------ option state */
let current = null;
async function optionAssets(o) {
  const [print, orm, title, stone, band, sn] = await Promise.all([
    tex(`${o.id}-print${SFX}`, { keep: false }), tex(`${o.id}-orm${SFX}`, { srgb: false, keep: false }), tex(`${o.id}-title`, { srgb: false, keep: false }),
    tex(o.stone.map, { repeat: true, mirror: o.stone.mirror }), tex(o.band.map, { repeat: true, mirror: o.band.mirror }),
    o.stone.normal ? tex(o.stone.normal, { srgb: false, repeat: true }) : null,
    preloadImage(bgUrl(o.id)),
  ]);
  return { print, orm, title, stone, band, sn };
}
function applyOption(o, a) {
  const old = current && current.assets;
  for (const m of [M.printBase, M.printLid]) { m.map = a.print; m.roughnessMap = a.orm; m.metalnessMap = a.orm; m.needsUpdate = true; }
  foilU.value.set(o.foil);
  M.cardBase.color.set(o.card); M.cardLid.color.set(o.card); foamBase.set(o.foam);
  M.title.color.set(o.foil); M.title.alphaMap = a.title; M.title.needsUpdate = true;
  const stoneSet = (m, s, map, n) => {
    m.map = map; map.repeat.set(s.scale, s.scale); m.roughness = s.rough; m.metalness = s.metal; m.color.setScalar(s.gain || 1);
    m.normalMap = n || null; if (n) { n.repeat.set(s.scale, s.scale); m.normalScale.set(s.nScale, s.nScale); } m.needsUpdate = true;
  };
  stoneSet(M.stone, o.stone, a.stone, a.sn); stoneSet(M.band, o.band, a.band, o.band.normal ? a.sn : null);
  M.metal.color.set(o.metal); M.metal.roughness = o.metalRough;
  ledColor.set(o.led);
  { const h = {}; ledColor.getHSL(h, THREE.SRGBColorSpace); glow.tint.setHSL(h.h, Math.max(h.s, .9), Math.min(h.l, .54), THREE.SRGBColorSpace); glow.gain = o.glow ?? .7; }   // the halo keeps its colour instead of washing to white
  key.color.set(o.key); key.intensity = o.keyI;
  scene.environmentIntensity = o.env; scene.environmentRotation.y = o.envRot;
  renderer.toneMappingExposure = o.expo;
  document.documentElement.style.setProperty('--accent', o.led);
  current = { o, assets: a }; fitCamera(); warm = 60; setTimeout(loadFilm, 1500);
  if (old) for (const t of [old.print, old.orm, old.title]) if (t && ![a.print, a.orm, a.title].includes(t)) t.dispose();
}

/* backgrounds: two stacked layers cross-fade */
let bgFront = 0;
function setBackground(id) {
  bgFront ^= 1; bgs[bgFront].style.backgroundImage = `url(${bgUrl(id)})`;
  bgs[bgFront].classList.add('on'); bgs[bgFront ^ 1].classList.remove('on');
}
function setTitle(o, instant) {
  const t = $('title'); const put = () => { $('tLine').textContent = o.line; $('tSub').textContent = `${o.name} · ${o.sub}`; $('tEyebrow').textContent = 'Cafélithic CL-26'; t.classList.remove('swap'); };
  if (instant) return put(); t.classList.add('swap'); setTimeout(put, 380);
}

/* --------------------------------------------------- camera ↔ backdrop match */
const view = { cw: 1, ch: 1, fullW: 1, fullH: 1, x0: 0, y0: 0, css: '' };
const projCam = new THREE.PerspectiveCamera(CONFIG.fov, 16 / 9, .05, 20);     // same camera without the crop, for projecting points
function fitCamera() {
  const cw = panel.clientWidth, ch = panel.clientHeight, ia = 16 / 9;
  renderer.setSize(cw, ch, false);
  const fullH = Math.max(ch, cw / ia), fullW = fullH * ia;
  Object.assign(view, { cw, ch, fullW, fullH, x0: (fullW - cw) * .5, y0: (fullH - ch) * .86 });
  const b = (current ? current.o : CONFIG.options[0]).bg, tanH = Math.tan(THREE.MathUtils.degToRad(CONFIG.fov / 2)), p = THREE.MathUtils.degToRad(CONFIG.pitch);
  const dO = p + Math.atan((2 * b.gy - 1) * tanH), dT = p - Math.atan((1 - 2 * b.top) * tanH);
  const L = .51 / (Math.tan(dO) - Math.tan(dT)), H = L * Math.tan(dO);
  camera.aspect = ia; camera.position.set(0, H, L); camera.rotation.set(-p, 0, 0);
  projCam.position.copy(camera.position); projCam.rotation.copy(camera.rotation); projCam.updateProjectionMatrix(); projCam.updateMatrixWorld();
  // keep the whole box inside narrow (phone) and very wide panels
  const groundY = b.gy * fullH - (fullH - ch) * .86, boxPx = (b.gy - b.top) * fullH;
  fitScale = clamp(Math.min(cw / (fullW * .46), (groundY - Math.max(84, ch * .12)) / boxPx), .45, 1);
  applyView();
}
/* crop of the virtual 16:9 frame shown in the panel; the photo and the 3D zoom together so they stay registered */
const _v = new THREE.Vector3();
function applyView() {
  const { cw, ch, fullW, fullH, x0, y0 } = view, k = ease(zoomT), z = cineView ? cineView.z : 1 + (zoomMax() - 1) * k;
  let x = (x0 + cw / 2) * z - cw / 2, y = (y0 + ch / 2) * z - ch / 2;
  if (cineView) {
    machineG.localToWorld(_v.copy(cineView.p)).project(projCam);
    const px = (_v.x * .5 + .5) * fullW, py = (1 - (_v.y * .5 + .5)) * fullH, m = cineView.mix;
    x = THREE.MathUtils.lerp(x, px * z - cw * cineView.cx, m); y = THREE.MathUtils.lerp(y, py * z - ch * .5, m);
  } else if (k > 0 && dial.pivot.parent) {
    dial.pivot.getWorldPosition(_v).project(projCam);
    const px = (_v.x * .5 + .5) * fullW, py = (1 - (_v.y * .5 + .5)) * fullH;
    x = THREE.MathUtils.lerp(x, px * z - cw * .5, k); y = THREE.MathUtils.lerp(y, py * z - ch * (ch < 560 ? .36 : cw < 720 ? .4 : .45), k);
  }
  const FW = fullW * z, FH = fullH * z; x = clamp(x, 0, FW - cw); y = clamp(y, 0, FH - ch);
  camera.setViewOffset(FW, FH, x, y, cw, ch); camera.updateProjectionMatrix();
  const css = `${FW.toFixed(1)}px ${FH.toFixed(1)}px|${(-x).toFixed(1)}px ${(-y).toFixed(1)}px`;
  if (css !== view.css) { view.css = css; const [size, pos] = css.split('|'); for (const el of bgs) { el.style.backgroundSize = size; el.style.backgroundPosition = pos; } }
}
const zoomMax = () => view.ch < 560 ? Math.min(CONFIG.dialZoom, 2.0) : small ? Math.min(CONFIG.dialZoom, 2.2) : CONFIG.dialZoom;
let zoomT = 0, focus = false, cineView = null;
let fitScale = 1;
new ResizeObserver(() => { fitCamera(); warm = 30; }).observe(panel);

/* ------------------------------------------------------------------- sound */
let soundOn = true; const players = {};
function play(url, vol = 1) {
  if (!soundOn || !url) return;
  try {
    const a = players[url] || (players[url] = Object.assign(new Audio(url), { preload: 'auto' }));
    a.currentTime = 0; a.volume = CONFIG.volume * vol; a.play().catch(() => {});
  } catch (e) { /* sound is optional */ }
}
$('sndBtn').addEventListener('click', e => {
  soundOn = !soundOn; $('cineVid').muted = !soundOn; e.currentTarget.setAttribute('aria-pressed', soundOn);
  if (!soundOn) for (const k in players) players[k].pause();
});

/* ------------------------------------------------------- open / close story */
const T_OPEN = 4.3; let openT = 0, openDir = 0, isOpen = false;
const fade = (mats, a) => { for (const m of mats) { const base = m.userData.baseOpacity ?? (m.userData.baseOpacity = m.opacity); m.opacity = base * a; m.transparent = base < 1 || a < 1 || m === M.title; } };
function applyOpen(t) {
  // 1 lid lifts off
  const e1 = ease(seg(t, 0, 1.5)), lidA = 1 - seg(t, .95, 1.5);
  lidG.position.y = .8 * e1; lidG.rotation.y = .28 * e1; lidG.visible = lidA > .01; fade([M.printLid, M.cardLid, M.window], lidA);
  // 2 the foam pack and machine rise out of the base
  const e2 = ease(seg(t, 1.1, 2.0));
  // 3 foam halves part and clear
  const e3 = ease(seg(t, 1.9, 2.9)), foamA = 1 - seg(t, 2.3, 2.9);
  foamR.position.x = .5 * e3; foamL.position.x = -.5 * e3; foamR.visible = foamL.visible = foamA > .01; fade([M.foam], foamA);
  M.foam.color.copy(foamBase).multiplyScalar(THREE.MathUtils.lerp(.3, 1, ease(seg(t, .15, 1.3))));   // boxed-in foam sits in shadow
  // 4 base clears
  const e4 = seg(t, 2.2, 3.0); baseG.position.y = -.035 * ease(e4); baseG.visible = e4 < .99; fade([M.printBase, M.cardBase, M.band, M.label, M.title], 1 - e4);
  // 5 machine settles on the surface and wakes up
  const e5 = ease(seg(t, 2.8, 3.6));
  packG.position.y = .17 * e2 - (.17 + .0225) * e5;
  const hero = ease(seg(t, 2.8, 3.8));
  stage.scale.setScalar(fitScale * (1 + .2 * hero));
  contact.scale.set(THREE.MathUtils.lerp(.60, .30, hero), THREE.MathUtils.lerp(.70, .56, hero), 1);
  const on = seg(t, 3.5, 4.2);
  M.led.color.copy(ledOff).lerp(ledColor, on);
  glow.color.copy(glow.tint).convertLinearToSRGB().multiplyScalar(on * glow.gain);        // added in display space glow.light.color.copy(glow.tint); glow.light.intensity = .5 * on * glow.gain;
  glow.scale.value = stage.scale.x; for (const g of glow.meshes) g.visible = on > .01;
  M.screen.emissiveIntensity = 1.3 * on * dial.k;
  for (const [g, a] of [[lidG, lidA], [foamR, foamA], [foamL, foamA], [baseG, 1 - e4]]) g.traverse(o => { if (o.isMesh && o.userData.cast !== false) o.castShadow = a > .5; });
}
const cue = [[.02, 'open'], [1.9, 'foam'], [3.45, 'reveal']];

/* ------------------------------------------------------------ LED glow */
const glow = { color: new THREE.Color(0, 0, 0), tint: new THREE.Color('#ffab3d'), gain: .8, scale: { value: 1 }, meshes: [], light: new THREE.PointLight(0xffffff, 0, .6, 2) };
function setupGlow() {
  const led = machineG.getObjectByName('M_LED'); if (!led) return;
  scene.updateMatrixWorld(true);
  const c = new THREE.Box3().setFromObject(led).getCenter(new THREE.Vector3());
  glow.light.position.set(c.x, c.y + .02, c.z + .11); machineG.add(glow.light);
  // soft halo: ~100 camera-facing gaussian quads spaced evenly round the strip, drawn additively (smooth, no banding)
  const bins = new Map(), v = new THREE.Vector3();
  led.traverse(o => {
    if (!o.isMesh) return; const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      machineG.worldToLocal(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
      const k = Math.round(Math.atan2(v.z - c.z, v.x - c.x) / (Math.PI * 2) * 104), e = bins.get(k) || bins.set(k, [0, 0, 0, 0]).get(k);
      e[0] += v.x; e[1] += v.y; e[2] += v.z; e[3]++;
    }
  });
  const centers = [], corners = [], index = []; let n = 0;
  for (const e of bins.values()) {
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { centers.push(e[0] / e[3], e[1] / e[3], e[2] / e[3]); corners.push(x, y); }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(centers, 3)); geo.setAttribute('corner', new THREE.Float32BufferAttribute(corners, 2)); geo.setIndex(index);
  for (const [size, alpha] of [[.05, .036], [.017, .08]]) {          // wide soft bloom + a tighter hot core
    const m = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: glow.color }, uSize: { value: size }, uAlpha: { value: alpha }, uScale: glow.scale },
      vertexShader: 'attribute vec2 corner; uniform float uSize; uniform float uScale; varying vec2 vC; void main(){ vC = corner; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); mv.xy += corner * uSize * uScale; mv.z += .03 * uScale; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uColor; uniform float uAlpha; varying vec2 vC; void main(){ float d = dot( vC, vC ); float a = exp( -d * 4.5 ) * ( 1.0 - smoothstep( .7, 1.0, d ) ) * uAlpha; gl_FragColor = vec4( uColor * a, 0.0 ); }',
      // add light only and leave the canvas alpha alone, so the glow also falls on the photo behind
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      transparent: true, depthWrite: false, toneMapped: false,
    });
    const g = new THREE.Mesh(geo, m); g.renderOrder = 6; g.frustumCulled = false; machineG.add(g); glow.meshes.push(g);
  }
}

/* ---------------------------------------------------------------- the dial */
const dial = { pivot: new THREE.Group(), idx: 0, turns: 0, anim: null, k: 1, tex: [], hit: [], lastStep: 0 };
function setupDial() {
  const ring = machineG.getObjectByName('M_Retopo_Curve'), body = machineG.getObjectByName('M_Cylinder_4');
  if (!ring || !body) return;
  scene.updateMatrixWorld(true);
  dial.pivot.position.copy(new THREE.Box3().setFromObject(ring).getCenter(new THREE.Vector3()));
  machineG.add(dial.pivot); dial.pivot.updateMatrixWorld(true);
  const turning = [ring]; body.traverse(o => { if (o.isMesh) { dial.hit.push(o); if (o.material === M.metal) turning.push(o); } });
  ring.traverse(o => { if (o.isMesh) dial.hit.push(o); });
  for (const o of turning) dial.pivot.attach(o);          // the brass ring and bezel turn around the dial axis
}
function showDrink() {
  const d = CONFIG.drinks[dial.idx];
  $('dName').textContent = d.name; $('dSub').textContent = `${String(dial.idx + 1).padStart(2, '0')} · ${d.sub}`;
}
function stepDrink(dir = 1, user = false) {
  if (dial.anim || openT < T_OPEN - .01 || !dial.tex.length) return;
  dial.anim = { t: 0, dir, to: (dial.idx + dir + CONFIG.drinks.length) % CONFIG.drinks.length, swapped: false };
  dial.lastStep = performance.now(); if (user || focus) play(CONFIG.sfx.dial, .9);
}
function tickDial(dt, now) {
  if (openT >= T_OPEN && !cine.on && !dial.anim && now - dial.lastStep > CONFIG.drinkEvery * 1000) stepDrink(1);
  if (openT < T_OPEN) dial.lastStep = now;
  const a = dial.anim; if (!a) return;
  a.t = Math.min(1, a.t + dt / .62);
  const c1 = 1.70158, c3 = c1 + 1, back = 1 + c3 * Math.pow(a.t - 1, 3) + c1 * Math.pow(a.t - 1, 2);   // ease-out with a small overshoot
  dial.pivot.rotation.z = -(dial.turns + a.dir * back) * (Math.PI * 2 / CONFIG.drinks.length);
  dial.k = Math.abs(Math.cos(Math.PI * Math.min(1, a.t * 1.25)));                                      // screen dips to black, then lights the next drink
  if (!a.swapped && a.t >= .4) { a.swapped = true; dial.idx = a.to; M.screen.emissiveMap = dial.tex[dial.idx]; showDrink(); }
  if (a.t >= 1) { dial.turns += a.dir; dial.k = 1; dial.anim = null; }
}
function setFocus(on) {
  if (on === focus || (on && cine.on) || (on && openT < T_OPEN - .01)) return;
  focus = on; panel.classList.toggle('focus', on); hideHint();
  if (on) { idle = false; touched = true; vel = 0; spin = { t: 0, from: yaw, to: CONFIG.dialYaw + Math.round((yaw - CONFIG.dialYaw) / 6.2832) * 6.2832, done: true, apply() {} }; dial.lastStep = performance.now(); }
}
const _n = new THREE.Vector3(), _q = new THREE.Quaternion();
function placeHotspot() {
  const hs = $('dialHs'); let show = false;
  if (dial.pivot.parent && openT >= T_OPEN - .05 && !focus && zoomT < .05) {
    dial.pivot.getWorldPosition(_v); _n.set(0, 0, 1).applyQuaternion(dial.pivot.parent.getWorldQuaternion(_q));
    show = _n.dot(camera.position.clone().sub(_v).normalize()) > .35;
    if (show) { _v.project(camera); hs.style.transform = `translate(${((_v.x * .5 + .5) * view.cw).toFixed(1)}px, ${((1 - (_v.y * .5 + .5)) * view.ch).toFixed(1)}px)`; }
  }
  hs.classList.toggle('on', show);
}
/* ------------------------------------------------------------ cinematic view */
const PT = { dial: [.002, .35, .115], ledL: [-.07, .392, .09], ledR: [.075, .392, .09], trayHi: [.002, .17, .085], tray: [0, .1, .1], body: [0, .235, 0] };
const SHOTS = [   // t0, t1, point from → to (machine space), zoom from → to, yaw from → to
  { t0: 0,   t1: 2.6, a: PT.dial,  b: PT.dial, z: [3.7, 3.05], yaw: [-.1, -.36] },
  { t0: 2.6, t1: 5.0, a: PT.ledL,  b: PT.ledR, z: [3.2, 3.2],  yaw: [-.78, -.56] },
  { t0: 5.0, t1: 7.4, a: PT.trayHi, b: PT.tray, z: [2.5, 2.15], yaw: [.62, .34], cx: .44, film: .38 },   // the drip tray, with the film held back
  { t0: 7.4, t1: 10,  a: PT.body,  b: PT.body, z: [2.0, 1.0],  yaw: [-.16, CONFIG.yaw], out: true },
];
const cine = { on: false, t: 0, phase: '', cast: null, line: -1, p: new THREE.Vector3(), shot: -1, film: .74 };
const cineVid = $('cineVid');
function loadFilm() {                 // fetch this colourway's film ahead of time, so the cinematic starts at once
  const c = current && CONFIG.cinematic.cast[current.o.id];
  if (!c || cine.on || cineVid.dataset.film === c.video) return;
  cineVid.dataset.film = c.video; cineVid.preload = 'auto'; cineVid.src = c.video; cineVid.style.filter = c.tone || ''; cineVid.load();
}
function startCinematic() {
  if (cine.on || switching || !current) return;
  setFocus(false); hideHint(); idle = false; touched = true; vel = 0; spin = null;
  Object.assign(cine, { on: true, t: -0.45, phase: 'in', cast: CONFIG.cinematic.cast[current.o.id] || null, line: -1, shot: -1 });
  panel.classList.add('cinema'); panel.classList.toggle('has-cast', !!cine.cast);
  for (const k in players) players[k].pause();
  cine.wait = 0;
  if (cine.cast) { cine.on = false; loadFilm(); cine.on = true; cineVid.pause(); cineVid.muted = !soundOn; cineVid.volume = CONFIG.volume; try { cineVid.currentTime = 0; } catch (e) { /* not loaded yet */ } }
  $('cineCap').textContent = '';
}
function endCinematic() {
  if (!cine.on) return;
  cine.on = false; cineView = null; panel.classList.remove('cinema', 'playing'); $('cineFade').style.opacity = 0;
  try { cineVid.pause(); } catch (e) { /* not loaded */ }
  yaw = CONFIG.yaw; warm = 40;
}
function tickCinematic(dt) {
  if (!cine.on) return;
  const D = CONFIG.cinematic.seconds, fadeEl = $('cineFade');
  const filmOn = cine.phase === 'run' && cine.cast && !cineVid.paused && cineVid.readyState > 1;
  cine.t = filmOn ? Math.max(cine.t, cineVid.currentTime) : cine.t + dt;      // the film's clock leads, so shots and speech stay together on slow devices
  const t = cine.t;
  if (t < 0) { fadeEl.style.opacity = clamp(1 + t / .45 + .25); return; }                    // dip to black, then the machine is out of its box
  if (cine.phase === 'in' && cine.cast && cineVid.readyState < 3 && cine.wait < 12) {         // slow connection: hold on black until the film can play
    cine.wait += dt; cine.t = -.001; fadeEl.style.opacity = 1;
    if (cine.wait > .8 && cine.line !== -2) { cine.line = -2; const cap = $('cineCap'); cap.textContent = 'Loading the film…'; cap.classList.add('in'); }
    return;
  }
  if (cine.phase === 'in') {
    if (cine.line === -2) { cine.line = -1; $('cineCap').classList.remove('in'); }
    cine.phase = 'run'; openT = T_OPEN; openDir = 0; isOpen = true; $('openBtn').setAttribute('aria-pressed', true); $('openLabel').textContent = 'Close the box';
    panel.classList.add('playing');
    if (cine.cast) cineVid.play().catch(() => {}); else play(CONFIG.sfx.sw(current.o.id));
  }
  if (t >= D + .5) return endCinematic();
  const i = Math.max(0, SHOTS.findIndex(s => t < s.t1)), s = SHOTS[t >= D ? SHOTS.length - 1 : i], u = clamp((t - s.t0) / (s.t1 - s.t0)), e = s.out ? ease(u) : u * (2 - u) * .55 + u * .45;
  if (i !== cine.shot) { cine.shot = i; if (i === 0 || i === 2) stepDrink(1); }
  yaw = THREE.MathUtils.lerp(s.yaw[0], s.yaw[1], e);
  cine.p.set(THREE.MathUtils.lerp(s.a[0], s.b[0], e), THREE.MathUtils.lerp(s.a[1], s.b[1], e), THREE.MathUtils.lerp(s.a[2], s.b[2], e));
  cineView = { p: cine.p, z: THREE.MathUtils.lerp(s.z[0], s.z[1], e), cx: cine.cast ? THREE.MathUtils.lerp(s.cx || .36, .5, s.out ? e : 0) : .5, mix: s.out ? 1 - e * e : 1, local: true };
  // short dips to black on the cuts, and at both ends
  let f = Math.max(0, 1 - t / .35, (t - (D - .15)) / .5);
  for (const c of SHOTS.slice(1)) f = Math.max(f, 1 - Math.abs(t - c.t0) / .14);
  fadeEl.style.opacity = clamp(f);
  if (cine.cast) {
    const L = cine.cast.lines, vt = cineVid.readyState > 1 && !cineVid.paused ? cineVid.currentTime : t;   // follow the film's own clock
    let show = -1; for (let j = 0; j < L.length; j++) if (vt >= L[j][0]) show = j; if (vt > D - .55) show = -1;
    if (show !== cine.line) { cine.line = show; const cap = $('cineCap'); cap.classList.remove('in'); if (show >= 0) setTimeout(() => { cap.textContent = L[show][1]; cap.classList.add('in'); }, 140); }
    cine.film += ((s.film || .74) - cine.film) * Math.min(1, dt * 5);                       // ease between each shot's film strength
    cineVid.style.opacity = clamp(Math.min(t / 1.2, (D - .15 - t) / .9)) * cine.film * (cine.cast.gain ?? 1);
  }
}
$('cineBtn').addEventListener('click', startCinematic);
$('cineSkip').addEventListener('click', endCinematic);

$('dialHs').addEventListener('click', () => setFocus(true));
$('dPrev').addEventListener('click', () => stepDrink(-1, true));
$('dNext').addEventListener('click', () => stepDrink(1, true));
$('dClose').addEventListener('click', () => setFocus(false));
function toggleOpen() {
  if (switching || cine.on) return;
  isOpen = !isOpen; openDir = isOpen ? 1 : -1; if (!isOpen) setFocus(false);
  const b = $('openBtn'); b.setAttribute('aria-pressed', isOpen); $('openLabel').textContent = isOpen ? 'Close the box' : 'Open the box';
  if (!isOpen) play(CONFIG.sfx.close);
  hideHint();
}
$('openBtn').addEventListener('click', toggleOpen);

/* --------------------------------------------------------- option switching */
let switching = false, spin = null;
async function select(id, first) {
  const o = CONFIG.options.find(x => x.id === id); if (!o || switching || cine.on || (current && current.o.id === id)) return;
  switching = true; const btn = document.querySelector(`.opt[data-id="${id}"]`); btn && btn.classList.add('loading');
  let assets; try { assets = await optionAssets(o); } catch (e) { console.error(e); switching = false; btn && btn.classList.remove('loading'); return; }
  btn && btn.classList.remove('loading');
  document.querySelectorAll('.opt').forEach(b => b.setAttribute('aria-current', b.dataset.id === id));
  if (first) { applyOption(o, assets); setBackground(id); setTitle(o, true); switching = false; return; }
  play(CONFIG.sfx.sw(id)); setBackground(id); setTitle(o);
  if (focus) { applyOption(o, assets); switching = false; }
  else spin = { t: 0, from: yaw, done: false, apply: () => applyOption(o, assets) };
  hideHint();
}
function buildOptions() {
  const nav = $('options');
  for (const o of CONFIG.options) {
    const b = document.createElement('button'); b.className = 'opt'; b.type = 'button'; b.dataset.id = o.id;
    b.style.backgroundImage = `url(tex/swatch-${o.id}.webp)`; b.setAttribute('aria-label', `${o.name} — ${o.line}`);
    b.innerHTML = `<span>${o.name}</span>`; b.addEventListener('click', () => select(o.id)); nav.appendChild(b);
  }
}

/* -------------------------------------------------------------- interaction */
let yaw = CONFIG.yaw, vel = 0, dragging = false, lastX = 0, idle = !reduced, touched = false;
const hideHint = () => { $('hint').classList.add('gone'); };
let downX = 0, downY = 0;
canvas.addEventListener('pointerdown', e => { if (cine.on) return; dragging = true; lastX = downX = e.clientX; downY = e.clientY; vel = 0; idle = false; touched = true; canvas.setPointerCapture(e.pointerId); canvas.classList.add('dragging'); hideHint(); });
canvas.addEventListener('pointermove', e => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; const d = dx * .0075; yaw += d; vel = d * 60; });
const drop = () => { dragging = false; canvas.classList.remove('dragging'); };
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
canvas.addEventListener('pointerup', e => {
  drop();
  if (cine.on || Math.hypot(e.clientX - downX, e.clientY - downY) > 6 || openT < T_OPEN - .01 || !dial.hit.length) return;   // a tap, not a drag
  const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (ray.intersectObjects(dial.hit, false).length) { if (focus) stepDrink(1, true); else setFocus(true); }
});
canvas.addEventListener('pointercancel', drop);
canvas.addEventListener('dblclick', () => { spin = { t: 0, from: yaw, to: CONFIG.yaw + Math.round((yaw - CONFIG.yaw) / 6.2832) * 6.2832, done: true, apply() {} }; });
window.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') vel = -2.4; else if (e.key === 'ArrowRight') vel = 2.4;
  else if (e.key === ' ' || e.key === 'Enter') { if (document.activeElement === document.body) { e.preventDefault(); toggleOpen(); } }
  else if (/^[1-5]$/.test(e.key)) select(CONFIG.options[+e.key - 1].id);
  else if (e.key === 'Escape') { if (cine.on) endCinematic(); else setFocus(false); }
  else if (e.key.toLowerCase() === 'c') startCinematic();
  else if (e.key.toLowerCase() === 'd') { if (focus) stepDrink(1, true); else setFocus(true); }
});

/* --------------------------------------------------------------------- loop */
const STILL = new URLSearchParams(location.search).has('still');   // test mode: frames are drawn only on request
let last = performance.now(), lastSig = '', warm = 60;
function tick(now) {
  const rdt = Math.min(.3, Math.max(0, (now - last) / 1000)), dt = Math.min(.05, rdt); last = now;
  if (openDir) {
    const before = openT; openT = clamp(openT + dt * openDir * (openDir > 0 ? 1 : 1.7), 0, T_OPEN);
    if (openDir > 0) for (const [at, name] of cue) if (before < at && openT >= at) play(CONFIG.sfx[name]);
    if (openT === 0 || openT === T_OPEN) openDir = 0;
  }
  if (spin) {
    spin.t += dt / (spin.to === undefined ? 1.05 : .7); const p = clamp(spin.t);
    yaw = spin.to === undefined ? spin.from + 6.2832 * ease(p) : THREE.MathUtils.lerp(spin.from, spin.to, ease(p));
    if (!spin.done && p >= .5) { spin.apply(); spin.done = true; }
    if (p >= 1) { if (spin.to === undefined) yaw = spin.from; spin = null; switching = false; vel = 0; }
  } else if (!dragging && !cine.on) {
    yaw += vel * dt; vel *= Math.pow(.04, dt);
    if (idle && !touched) yaw = CONFIG.yaw + Math.sin(now / 2600) * .16;
  }
  tickCinematic(rdt); tickDial(dt, now);
  if (focus && openT < T_OPEN - .01) setFocus(false);
  zoomT = clamp(zoomT + dt / (focus ? 1.1 : .8) * (focus ? 1 : -1));
  const sig = (cine.on ? cine.t.toFixed(3) : '') + yaw.toFixed(5) + openT.toFixed(4) + fitScale.toFixed(3) + zoomT.toFixed(4) + dial.pivot.rotation.z.toFixed(4) + dial.k.toFixed(3) + (current ? current.o.id : '') + canvas.width + 'x' + canvas.height;
  if (sig !== lastSig || warm > 0) {          // draw only when something changed (saves battery)
    warm = sig !== lastSig ? 20 : warm - 1; lastSig = sig;
    stage.rotation.y = yaw; applyOpen(openT); stage.updateMatrixWorld(true); applyView(); placeHotspot();
    renderer.render(scene, camera);
  }
  if (!STILL) requestAnimationFrame(tick);
}

/* --------------------------------------------------------------------- boot */
async function boot() {
  buildMaterials(); buildOptions();
  const link = $('logoLink'); if (CONFIG.website) { link.href = CONFIG.website; link.target = '_blank'; link.rel = 'noopener'; } else link.title = 'Website coming soon';
  const envP = new RGBELoader(manager).loadAsync('env/studio.hdr').then(hdr => {
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(hdr).texture; hdr.dispose(); pm.dispose();
  });
  const miscP = Promise.all([tex('label').then(t => { M.label.map = t; }),
    Promise.all(CONFIG.drinks.map((_d, i) => tex(`dial-${i + 1}`))).then(ts => { dial.tex = ts; M.screen.emissiveMap = ts[0]; })]);
  await Promise.all([loadModel(), envP, miscP]);
  setupDial(); setupGlow(); showDrink();
  await select(new URLSearchParams(location.search).get('c') || CONFIG.start, true);
  if (!current) await select(CONFIG.start, true);
  fitCamera(); applyOpen(0); renderer.compile(scene, camera);
  requestAnimationFrame(tick);
  requestAnimationFrame(() => setTimeout(() => $('intro').classList.add('out'), 350));
  // warm the cache for the other colourways and sounds after the first paint
  setTimeout(() => {
    for (const o of CONFIG.options) if (o.id !== current.o.id) { preloadImage(bgUrl(o.id)); preloadImage(`tex/${o.id}-print${SFX}.webp`); preloadImage(`tex/${o.id}-orm${SFX}.webp`); }
    for (const k of ['open', 'foam', 'reveal', 'close', 'dial']) fetch(CONFIG.sfx[k]).catch(() => {});
  }, 1800);
  if (STILL) window.__dbg = { M, scene, machineG, camera, view, get cineView() { return cineView; } };
  window.__viewer = { frame(dt = 0) { last = performance.now() - dt * 1000; tick(performance.now()); },
    select, toggleOpen, setFocus, stepDrink, startCinematic, endCinematic, setCineT(v) { cine.t = v; }, get cine() { return { on: cine.on, t: cine.t, shot: cine.shot }; }, get state() { return { open: isOpen, openT, option: current && current.o.id, switching, focus, zoomT, drink: dial.idx }; }, setZoomT(v) { zoomT = v; }, setOpenT(v) { openT = v; openDir = 0; }, setYaw(v) { yaw = v; touched = true; } };
}
boot().catch(e => { console.error(e); const p = document.querySelector('.intro p'); if (p) p.textContent = 'The 3D viewer could not start on this device.'; });
