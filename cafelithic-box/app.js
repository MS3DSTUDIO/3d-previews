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
      card: '#333637', foam: '#151515', foil: '#f3c56b', metal: '#e7c495', metalRough: .14, led: '#ffab3d',
      stone: { map: 'stone-granite', scale: 5.5, rough: .34, metal: 0, normal: 'stone-granite-n', nScale: .35 },
      band:  { map: 'stone-granite', scale: 5.5, rough: .34, metal: 0, normal: 'stone-granite-n', nScale: .35 },
      bg: { gy: .80, top: .27 }, key: '#fff0df', keyI: 2.2, env: .9, expo: 1.0, envRot: 1.9 },
    { id: 'balance', name: 'Balance', line: 'Master the Balance.',  sub: 'Gray stone · Silver',
      card: '#9f9f9e', foam: '#9f9f9e', foil: '#dfe1e4', metal: '#c2c4c7', metalRough: .26, led: '#dcebff',
      stone: { map: 'stone-gray', scale: 2.2, rough: .24, metal: 0, mirror: true },
      band:  { map: 'stone-gray', scale: 2.2, rough: .24, metal: 0, mirror: true },
      bg: { gy: .765, top: .24 }, key: '#f6f8ff', keyI: 2.3, env: 1.1, expo: 1.0, envRot: 1.9 },
    { id: 'wisdom',  name: 'Wisdom',  line: 'Wisdom Never Ages.',   sub: 'White stone · Gold',
      card: '#b6b1a8', foam: '#b6b1a8', foil: '#f0c35f', metal: '#e7c495', metalRough: .14, led: '#ffd27a',
      stone: { map: 'stone-white', scale: 3, rough: .22, metal: 0 },
      band:  { map: 'stone-white', scale: 3, rough: .22, metal: 0 },
      bg: { gy: .80, top: .27 }, key: '#fff6e8', keyI: 2.5, env: 1.2, expo: 1.02, envRot: 1.9 },
    { id: 'calm',    name: 'Calm',    line: 'Rule in Silence.',     sub: 'Green stone · Brass',
      card: '#4e684c', foam: '#4e684c', foil: '#e2b56a', metal: '#e7c495', metalRough: .14, led: '#9ce8a0',
      stone: { map: 'stone-green', scale: 3, rough: .22, metal: 0, mirror: true },
      band:  { map: 'stone-green-band', scale: 3.2, rough: .22, metal: 0, mirror: true },
      bg: { gy: .82, top: .29 }, key: '#f8faf2', keyI: 2.3, env: 1.1, expo: 1.0, envRot: 1.9 },
    { id: 'courage', name: 'Courage', line: 'Fearless by Nature.',  sub: 'Red stone · Gold',
      card: '#5e1918', foam: '#5e1918', foil: '#f0c35f', metal: '#e7c495', metalRough: .14, led: '#ff7a2e',
      stone: { map: 'stone-red', scale: 3, rough: .22, metal: 0 },
      band:  { map: 'stone-red-band', scale: 3, rough: .32, metal: 0 },
      bg: { gy: .81, top: .28 }, key: '#ffeedd', keyI: 2.2, env: .9, expo: 1.0, envRot: 1.9 },
  ],
  sfx: { open: 'sfx/open.mp3', foam: 'sfx/foam.mp3', reveal: 'sfx/reveal.mp3', close: 'sfx/close.mp3', sw: id => `sfx/switch-${id}.mp3` },
  volume: .8,
};

/* ------------------------------------------------------------------- setup */
const $ = id => document.getElementById(id);
const panel = $('panel'), canvas = $('gl');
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
const foamBase = new THREE.Color('#151515');   // foam is coloured to match each machine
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
  M.band = std({}); M.stone = std({});
  M.metal = std({ metalness: 1 });
  M.title = std({ metalness: 1, roughness: .24, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 1.3 });
  M.label = std({ roughness: .55, polygonOffset: true, polygonOffsetFactor: -2 });
  M.window = glass(.13);
  const fn = grainNormal(256, 2600, 46); fn.repeat.set(5, 5);
  M.foam = std({ color: 0xe6e5e2, roughness: .7, normalMap: fn, normalScale: new THREE.Vector2(.9, .9) });
  M.tank = glass(.2);
  M.chrome02 = std({ color: 0xe9e9e9, metalness: 1, roughness: .06 });
  M.chrome10 = std({ color: 0xe6e6e6, metalness: 1, roughness: .13 });
  M.chrome20 = std({ color: 0xe2e2e2, metalness: 1, roughness: .24 });
  M.tray = std({ color: 0xc9c2b6, metalness: 1, roughness: .44 });
  M.black = std({ color: 0x0b0b0b, roughness: .42 });
  M.gloss = std({ color: 0x0d0d0d, roughness: .12 });
  M.rubber = std({ color: 0x101010, roughness: .6 });
  M.paint = std({ color: 0x15171a, roughness: .45 });
  M.led = std({ color: 0x111111, emissive: 0xffab3d, emissiveIntensity: 0, roughness: .4 });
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
    m.map = map; map.repeat.set(s.scale, s.scale); m.roughness = s.rough; m.metalness = s.metal;
    m.normalMap = n || null; if (n) { n.repeat.set(s.scale, s.scale); m.normalScale.set(s.nScale, s.nScale); } m.needsUpdate = true;
  };
  stoneSet(M.stone, o.stone, a.stone, a.sn); stoneSet(M.band, o.band, a.band, o.band.normal ? a.sn : null);
  M.metal.color.set(o.metal); M.metal.roughness = o.metalRough;
  M.led.emissive.set(o.led);
  key.color.set(o.key); key.intensity = o.keyI;
  scene.environmentIntensity = o.env; scene.environmentRotation.y = o.envRot;
  renderer.toneMappingExposure = o.expo;
  document.documentElement.style.setProperty('--accent', o.led);
  current = { o, assets: a }; fitCamera(); warm = 60;
  if (old) for (const t of [old.print, old.orm, old.title]) if (t && ![a.print, a.orm, a.title].includes(t)) t.dispose();
}

/* backgrounds: two stacked layers cross-fade */
let bgFront = 0; const bgs = [$('bgA'), $('bgB')];
function setBackground(id) {
  bgFront ^= 1; bgs[bgFront].style.backgroundImage = `url(${bgUrl(id)})`;
  bgs[bgFront].classList.add('on'); bgs[bgFront ^ 1].classList.remove('on');
}
function setTitle(o, instant) {
  const t = $('title'); const put = () => { $('tLine').textContent = o.line; $('tSub').textContent = `${o.name} · ${o.sub}`; $('tEyebrow').textContent = 'Cafélithic CL-26'; t.classList.remove('swap'); };
  if (instant) return put(); t.classList.add('swap'); setTimeout(put, 380);
}

/* --------------------------------------------------- camera ↔ backdrop match */
function fitCamera() {
  const cw = panel.clientWidth, ch = panel.clientHeight, ia = 16 / 9;
  renderer.setSize(cw, ch, false);
  const fullH = Math.max(ch, cw / ia), fullW = fullH * ia;
  camera.aspect = ia; camera.setViewOffset(fullW, fullH, (fullW - cw) * .5, (fullH - ch) * .86, cw, ch);
  const b = (current ? current.o : CONFIG.options[0]).bg, tanH = Math.tan(THREE.MathUtils.degToRad(CONFIG.fov / 2)), p = THREE.MathUtils.degToRad(CONFIG.pitch);
  const dO = p + Math.atan((2 * b.gy - 1) * tanH), dT = p - Math.atan((1 - 2 * b.top) * tanH);
  const L = .51 / (Math.tan(dO) - Math.tan(dT)), H = L * Math.tan(dO);
  camera.position.set(0, H, L); camera.rotation.set(-p, 0, 0); camera.updateProjectionMatrix();
  // keep the whole box inside narrow (phone) and very wide panels
  const groundY = b.gy * fullH - (fullH - ch) * .86, boxPx = (b.gy - b.top) * fullH;
  fitScale = clamp(Math.min(cw / (fullW * .46), (groundY - Math.max(84, ch * .12)) / boxPx), .45, 1);
}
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
  soundOn = !soundOn; e.currentTarget.setAttribute('aria-pressed', soundOn);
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
  M.led.emissiveIntensity = 1.7 * on;
  M.screen.emissiveIntensity = 1.25 * on;
  for (const [g, a] of [[lidG, lidA], [foamR, foamA], [foamL, foamA], [baseG, 1 - e4]]) g.traverse(o => { if (o.isMesh && o.userData.cast !== false) o.castShadow = a > .5; });
}
const cue = [[.02, 'open'], [1.9, 'foam'], [3.45, 'reveal']];
function toggleOpen() {
  if (switching) return;
  isOpen = !isOpen; openDir = isOpen ? 1 : -1;
  const b = $('openBtn'); b.setAttribute('aria-pressed', isOpen); $('openLabel').textContent = isOpen ? 'Close the box' : 'Open the box';
  if (!isOpen) play(CONFIG.sfx.close);
  hideHint();
}
$('openBtn').addEventListener('click', toggleOpen);

/* --------------------------------------------------------- option switching */
let switching = false, spin = null;
async function select(id, first) {
  const o = CONFIG.options.find(x => x.id === id); if (!o || switching || (current && current.o.id === id)) return;
  switching = true; const btn = document.querySelector(`.opt[data-id="${id}"]`); btn && btn.classList.add('loading');
  let assets; try { assets = await optionAssets(o); } catch (e) { console.error(e); switching = false; btn && btn.classList.remove('loading'); return; }
  btn && btn.classList.remove('loading');
  document.querySelectorAll('.opt').forEach(b => b.setAttribute('aria-current', b.dataset.id === id));
  if (first) { applyOption(o, assets); setBackground(id); setTitle(o, true); switching = false; return; }
  play(CONFIG.sfx.sw(id)); setBackground(id); setTitle(o);
  spin = { t: 0, from: yaw, done: false, apply: () => applyOption(o, assets) };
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
canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; vel = 0; idle = false; touched = true; canvas.setPointerCapture(e.pointerId); canvas.classList.add('dragging'); hideHint(); });
canvas.addEventListener('pointermove', e => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; const d = dx * .0075; yaw += d; vel = d * 60; });
const drop = () => { dragging = false; canvas.classList.remove('dragging'); };
canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
canvas.addEventListener('dblclick', () => { spin = { t: 0, from: yaw, to: CONFIG.yaw + Math.round((yaw - CONFIG.yaw) / 6.2832) * 6.2832, done: true, apply() {} }; });
window.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') vel = -2.4; else if (e.key === 'ArrowRight') vel = 2.4;
  else if (e.key === ' ' || e.key === 'Enter') { if (document.activeElement === document.body) { e.preventDefault(); toggleOpen(); } }
  else if (/^[1-5]$/.test(e.key)) select(CONFIG.options[+e.key - 1].id);
});

/* --------------------------------------------------------------------- loop */
const STILL = new URLSearchParams(location.search).has('still');   // test mode: frames are drawn only on request
let last = performance.now(), lastSig = '', warm = 60;
function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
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
  } else if (!dragging) {
    yaw += vel * dt; vel *= Math.pow(.04, dt);
    if (idle && !touched) yaw = CONFIG.yaw + Math.sin(now / 2600) * .16;
  }
  const sig = yaw.toFixed(5) + openT.toFixed(4) + fitScale.toFixed(3) + (current ? current.o.id : '') + canvas.width + 'x' + canvas.height;
  if (sig !== lastSig || warm > 0) {          // draw only when something changed (saves battery)
    warm = sig !== lastSig ? 20 : warm - 1; lastSig = sig;
    stage.rotation.y = yaw; applyOpen(openT); renderer.render(scene, camera);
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
  const miscP = Promise.all([tex('label').then(t => { M.label.map = t; }), tex('dial').then(t => { M.screen.emissiveMap = t; })]);
  await Promise.all([loadModel(), envP, miscP]);
  await select(new URLSearchParams(location.search).get('c') || CONFIG.start, true);
  if (!current) await select(CONFIG.start, true);
  fitCamera(); applyOpen(0); renderer.compile(scene, camera);
  requestAnimationFrame(tick);
  requestAnimationFrame(() => setTimeout(() => $('intro').classList.add('out'), 350));
  // warm the cache for the other colourways and sounds after the first paint
  setTimeout(() => {
    for (const o of CONFIG.options) if (o.id !== current.o.id) { preloadImage(bgUrl(o.id)); preloadImage(`tex/${o.id}-print${SFX}.webp`); preloadImage(`tex/${o.id}-orm${SFX}.webp`); }
    for (const k of ['open', 'foam', 'reveal', 'close']) fetch(CONFIG.sfx[k]).catch(() => {});
  }, 1800);
  window.__viewer = { frame(dt = 0) { last = performance.now() - dt * 1000; tick(performance.now()); },
    select, toggleOpen, get state() { return { open: isOpen, openT, option: current && current.o.id, switching }; }, setOpenT(v) { openT = v; openDir = 0; }, setYaw(v) { yaw = v; touched = true; } };
}
boot().catch(e => { console.error(e); const p = document.querySelector('.intro p'); if (p) p.textContent = 'The 3D viewer could not start on this device.'; });
