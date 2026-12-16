/* MS3DSTUDIO turntable viewer
   Reads ./turntable.json next to the page. No dependencies.
   URL options: ?frame=0  start frame · ?autoplay=0  start paused · ?edit  hotspot editor */
(async function () {
  'use strict';
  const BASE = (document.currentScript && document.currentScript.src || '').replace(/turntable\.js.*$/, '');
  const qs = new URLSearchParams(location.search);
  const EDIT = qs.has('edit');
  const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mod = (a, n) => ((a % n) + n) % n;

  let cfg;
  try { cfg = await (await fetch('turntable.json', { cache: 'no-cache' })).json(); }
  catch (e) { document.body.textContent = 'turntable.json could not be loaded.'; return; }

  /* brand assets (optional): inline SVG icon / wordmark, pattern tile, texture */
  const brand = cfg.brand || {};
  let svgN = 0;
  const inlineSvg = (t) => { if (!t) return ''; const n = ++svgN; return t.replace(/<\?xml[^>]*>/, '').replace(/id="lg"/g, `id="lg${n}"`).replace(/url\(#lg\)/g, `url(#lg${n})`); };
  const getText = (u) => (u ? fetch(u).then((r) => (r.ok ? r.text() : '')).catch(() => '') : Promise.resolve(''));
  const [iconTxt, wordTxt] = await Promise.all([getText(brand.icon), getText(brand.wordmark)]);
  const root = document.documentElement.style;
  const abs = (u) => new URL(u, location.href).href;
  if (brand.pattern) { root.setProperty('--key', `url("${abs(brand.pattern)}")`); document.body.classList.add('framed'); }
  if (brand.texture) root.setProperty('--tex', `url("${abs(brand.texture)}")`);

  const N = cfg.frames.count;
  const pad = cfg.frames.pad || 3;
  const start0 = cfg.frames.start || 0;
  const smallScreen = Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio || 1, 2) < 1700;
  const pattern = (smallScreen && cfg.frames.mobile) ? cfg.frames.mobile : cfg.frames.pattern;
  const src = (i) => pattern.replace('{n}', String(i + start0).padStart(pad, '0'));
  const fps = cfg.fps || 24;
  const VID = cfg.video || null;                 // video mode: one 60 fps MP4 instead of an image sequence
  const K = VID ? (VID.frames ? VID.frames / N : (VID.perFrame || 4)) : 1;   // may be fractional (e.g. 599 video frames over 150 drag frames)       // video frames per turntable frame (hotspots stay in turntable frames)
  const vfps = VID ? (VID.fps || 60) : fps;
  const VN = Math.round(N * K);                              // frames in the video
  const dir = cfg.direction === -1 ? -1 : 1;
  const dragDir = cfg.dragDirection === -1 ? -1 : 1;
  const stills = cfg.stills || [];
  const stillIdx = Object.fromEntries(stills.map((s, i) => [s.id, i]));
  let hotspots = cfg.hotspots || [];
  if (EDIT) { try { const saved = localStorage.getItem('tt-hs:' + location.pathname); if (saved) hotspots = JSON.parse(saved); } catch (e) {} }

  document.title = cfg.title ? cfg.title + ' · 360°' : document.title;

  /* ---------------- DOM ---------------- */
  const ICON = {
    play: '<svg class="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>',
    pause: '<svg class="i-pause" viewBox="0 0 24 24"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M15.4 5 8.4 12l7 7 1.4-1.4L11.2 12l5.6-5.6z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="m8.6 5-1.4 1.4 5.6 5.6-5.6 5.6L8.6 19l7-7z"/></svg>',
    fs: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5v2H6v3zm11-5h5v5h-2V6h-3zM4 15h2v3h3v2H4zm14 0h2v5h-5v-2h3z"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><path d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/></svg>'
  };
  const stage = $('<div class="tt-stage"><div class="tt-cam"><canvas></canvas><div class="tt-hs-layer"></div></div></div>');
  const cam = stage.querySelector('.tt-cam');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const hsLayer = stage.querySelector('.tt-hs-layer');
  document.body.append(stage);

  if (cfg.title) {
    document.body.append($(`<div class="tt-title">${iconTxt ? `<span class="tt-ic">${inlineSvg(iconTxt)}</span>` : ''}<div>
      <h1>${cfg.title}${cfg.titleSuffix ? ` <em>${cfg.titleSuffix}</em>` : ''}</h1>${cfg.subtitle ? `<p>${cfg.subtitle}</p>` : ''}</div></div>`));
  }
  if (brand.pattern) {
    document.body.append($('<div class="tt-frame" aria-hidden="true"><i class="t"></i><i class="b"></i><i class="l"></i><i class="r"></i></div>'));
  }
  const logoHref = cfg.logo && cfg.logo.href;
  const logoTag = logoHref ? `a class="tt-logo" href="${logoHref}" target="_blank" rel="noopener"` : 'div class="tt-logo"';
  const bar = $(`<div class="tt-bar">
      <div class="tt-ctrl">
        <button class="tt-btn tt-play" aria-label="Play / pause">${ICON.play}${ICON.pause}</button>
        ${stills.length ? `<button class="tt-btn tt-gal" aria-label="All renders">${ICON.grid}</button>` : ''}
        <div class="tt-slider" role="slider" aria-label="Rotate" aria-valuemin="0" aria-valuemax="359" tabindex="0">
          <div class="tt-track"><div class="tt-load"></div><div class="tt-fill"></div></div>
          <div class="tt-ticks"></div><div class="tt-knob${iconTxt ? ' lithic' : ''}">${iconTxt ? inlineSvg(iconTxt) : ''}</div>
        </div>
        <span class="tt-deg">0°</span>
      </div>
      ${cfg.logo && cfg.logo.src ? `<${logoTag} aria-label="${(cfg.logo && cfg.logo.alt) || 'Logo'}"><img src="${cfg.logo.src}" alt="${(cfg.logo && cfg.logo.alt) || ''}"></${logoTag.split(' ')[0]}>` : ''}
    </div>`);
  document.body.append(bar);
  const playBtn = bar.querySelector('.tt-play');
  const slider = bar.querySelector('.tt-slider');
  const fill = bar.querySelector('.tt-fill');
  const loadBar = bar.querySelector('.tt-load');
  const knob = bar.querySelector('.tt-knob');
  const ticks = bar.querySelector('.tt-ticks');
  const degEl = bar.querySelector('.tt-deg');
  const knobRing = knob.querySelector('.ring');

  const canFs = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  if (canFs) {
    const fsBtn = $(`<button class="tt-btn tt-fs" aria-label="Full screen">${ICON.fs}</button>`);
    fsBtn.onclick = () => {
      const d = document, el = d.documentElement;
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    };
    document.body.append(fsBtn);
  }

  const useIntro = !!(cfg.intro && iconTxt);
  const loader = useIntro ? null : $(`<div class="tt-loader"><div>${cfg.logo && cfg.logo.src ? `<img src="${cfg.logo.src}" alt="">` : ''}<div class="bar"><b></b></div><small>Loading 360°</small></div></div>`);
  let intro = null;
  if (useIntro) {
    const tag = cfg.intro.tagline || '';
    const dust = Array.from({ length: 34 }, () => `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--d:${(7 + Math.random() * 9).toFixed(1)}s;--s:${(2 + Math.random() * 5).toFixed(1)}px;--o:${(.25 + Math.random() * .6).toFixed(2)};--dl:-${(Math.random() * 14).toFixed(1)}s;--w:${(Math.random() * 60 - 30).toFixed(0)}px"></i>`).join('');
    intro = $(`<div class="tt-intro"><div class="ti-dust">${dust}</div>
      <div class="ti-center">
        <div class="ti-lock"><div class="ti-icon">${inlineSvg(iconTxt)}<span class="ti-shine"></span></div>${wordTxt ? `<div class="ti-word">${inlineSvg(wordTxt)}</div>` : ''}</div>
        <div class="ti-rule"><i></i><b></b><i></i></div>
        <div class="ti-tag">${(() => { let k = 0; return tag.split(' ').map((w) => `<span class="w">${[...w].map((c) => `<span style="--i:${k++}">${c}</span>`).join('')}</span>`).join(' '); })()}</div>
        <div class="ti-prog"><b></b></div>
      </div></div>`);
    if (brand.icon) intro.querySelector('.ti-shine').style.setProperty('--mask', `url("${abs(brand.icon)}")`);
    document.body.append(intro);
  } else document.body.append(loader);
  const introStart = performance.now();
  const hint = $(`<div class="tt-hint">${cfg.hint || 'Drag to rotate'}</div>`);
  document.body.append(hint);

  /* ---------------- frames ---------------- */
  const imgs = new Array(N).fill(null);
  let loaded = 0;
  let readyResolve; const ready = new Promise((r) => (readyResolve = r));
  let allResolve; const allLoaded = new Promise((r) => (allResolve = r));
  function progress(p) {
    const w = (100 * p) + '%'; loadBar.style.width = w;
    if (loader) loader.querySelector('.bar b').style.width = w;
    if (intro) intro.querySelector('.ti-prog b').style.width = w;
  }
  let vid = null, vReady = false, vLive = false, fromVideo = false, poster = null;
  if (VID) {
    vid = document.createElement('video');
    vid.className = 'tt-vsrc'; vid.muted = vid.defaultMuted = true; vid.playsInline = true; vid.loop = true; vid.preload = 'auto';
    vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('aria-hidden', 'true');
    stage.append(vid);
    if (VID.poster) { const im = new Image(); im.src = VID.poster; im.decode().then(() => { poster = im; draw(true); }, () => {}); }
    const phone = (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 600) || Math.max(innerWidth, innerHeight) * (devicePixelRatio || 1) < 1100;
    const url = (phone && VID.mobile) ? VID.mobile : VID.src;
    (async () => {
      let srcUrl = url;
      try {               // download the whole file first, so every seek is local and instant
        const r = await fetch(url); if (!r.ok) throw new Error(r.status);
        const total = +r.headers.get('content-length') || 0;
        let blob;
        if (r.body && total) {
          const rd = r.body.getReader(), parts = []; let got = 0;
          for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; progress(Math.min(1, got / total)); }
          blob = new Blob(parts, { type: 'video/mp4' });
        } else blob = await r.blob();
        srcUrl = URL.createObjectURL(blob);
      } catch (e) { /* stream it instead */ }
      vid.src = srcUrl;
      await new Promise((res) => { if (vid.readyState >= 2) res(); else { vid.addEventListener('loadeddata', res, { once: true }); vid.addEventListener('error', res, { once: true }); } });
      if (vid.videoWidth) {
        vid.currentTime = vTime(pos);
        await new Promise((res) => { vid.addEventListener('seeked', res, { once: true }); setTimeout(res, 1500); });
        shownV = vIndex(pos); vReady = true;
      }
      progress(1); draw(true); readyResolve(); allResolve();
    })();
  }
  function loadOrder() {           // coarse ring of frames first (for scrubbing), then in playback order
    const seen = new Uint8Array(N), out = [];
    const sf = mod(parseInt(qs.get('frame') || cfg.startFrame || 0, 10) || 0, N);
    for (let step = 1 << Math.ceil(Math.log2(N)); step >= 8; step >>= 1)
      for (let i = 0; i < N; i += step) if (!seen[i]) { seen[i] = 1; out.push(i); }
    for (let k = 0; k < N; k++) { const i = mod(sf + dir * k, N); if (!seen[i]) { seen[i] = 1; out.push(i); } }
    return out;
  }
  const order = (VID && !cfg.frames.pattern) ? [] : loadOrder();
  const firstPass = Math.min(N, Math.max(8, Math.ceil(N / 4)));
  const pump = function () {
    let next = 0, active = 0;
    const kick = () => {
      while (active < 6 && next < order.length) {
        const i = order[next++]; active++;
        const im = new Image(); im.decoding = 'async'; im.src = src(i);
        const done = () => {
          active--; loaded++;
          if (im.naturalWidth) imgs[i] = im;
          if (!VID) {
            loadBar.style.width = (100 * loaded / N) + '%';
            const lp = (100 * Math.min(1, loaded / firstPass)) + '%';
            if (loader) loader.querySelector('.bar b').style.width = lp;
            if (intro) intro.querySelector('.ti-prog b').style.width = lp;
          }
          if (loaded === firstPass) readyResolve();
          if (loaded === N) allResolve();
          if (i === frame || loaded === 1) draw(true);
          kick();
        };
        (im.decode ? im.decode() : Promise.resolve()).then(done, () => { im.onload = done; im.onerror = done; if (im.complete) done(); });
      }
    };
    kick();
  };
  if (!VID) pump(); else if (cfg.frames.pattern) allLoaded.then(pump);   // video plays; rendered frames answer drag and slider instantly

  /* ---------------- drawing ---------------- */
  let W = 0, H = 0, dpr = 1, rect = { x: 0, y: 0, w: 1, h: 1 };
  let pos = 0;           // float frame position
  let frame = -1;        // drawn frame
  const startFrame = mod(parseInt(qs.get('frame') || cfg.startFrame || 0, 10) || 0, N);
  pos = startFrame;

  function nearestLoaded(f) {
    if (imgs[f]) return imgs[f];
    for (let d = 1; d < N; d++) { const a = imgs[mod(f + d, N)] || imgs[mod(f - d, N)]; if (a) return a; }
    return null;
  }
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    draw(true);
  }
  function fitRect(iw, ih) {
    const fit = cfg.fit || 'contain';
    let s = fit === 'cover' ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih);
    if (fit !== 'cover' && W / H < 0.9) s = Math.min(Math.max(W / iw, H / ih), s * (cfg.portraitZoom || 1.7));
    else if (fit !== 'cover') { const c = Math.max(W / iw, H / ih); if (c / s < 1.07) s = c; }  // near 16:9: fill, no thin bars
    const w = iw * s, h = ih * s;
    return { x: (W - w) / 2, y: (H - h) / 2 + (cfg.offsetY || 0) * H, w, h };
  }
  let bgSampled = false;
  function sampleBg(im) {
    if (bgSampled || cfg.background) return; bgSampled = true;
    try {
      const c = document.createElement('canvas'); c.width = c.height = 8;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0, im.naturalWidth, Math.max(1, im.naturalHeight * 0.02), 0, 0, 8, 8);
      const d = x.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4; setBg(`rgb(${r / n | 0},${g / n | 0},${b / n | 0})`, (0.3 * r + 0.59 * g + 0.11 * b) / n < 110);
    } catch (e) {}
  }
  function setBg(c, dark) {
    document.documentElement.style.setProperty('--bg', c);
    document.body.classList.toggle('dark-bg', !!dark);
  }
  if (cfg.background) setBg(cfg.background, cfg.darkBackground);

  const bgc = document.createElement('canvas'); bgc.width = 48; bgc.height = 27; const bgx = bgc.getContext('2d');
  let drawnPos = -1;
  function draw(force) {
    const fl = Math.floor(pos), t = pos - fl, f0 = mod(fl, N), f1 = mod(fl + 1, N);
    if (!force && Math.abs(pos - drawnPos) < 0.002) return;
    drawnPos = pos; frame = mod(Math.round(pos), N);
    let a = null, b = null, blend = false, im = null, iw = 0, ih = 0;
    fromVideo = false;
    if (VID && vReady && vid.readyState >= 2 && (vLive || !imgs[frame])) { im = vid; iw = vid.videoWidth; ih = vid.videoHeight; fromVideo = true; }
    else if (VID && !imgs[frame] && !nearestLoaded(frame)) { if (poster) { im = poster; iw = poster.naturalWidth; ih = poster.naturalHeight; } }
    else {
      a = imgs[f0]; b = imgs[f1];
      blend = a && b && cfg.blend === true && t > 0.004;
      im = blend || (a && t < .5) ? a : (b && t >= .5 ? b : nearestLoaded(frame));
      if (im) { iw = im.naturalWidth; ih = im.naturalHeight; }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (im && iw) {
      const bgSrc = VID ? (poster || imgs[frame]) : im; if (bgSrc) sampleBg(bgSrc);
      rect = fitRect(iw, ih);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingQuality = 'high';
      if (cfg.backdrop !== false && (rect.w < W - 1 || rect.h < H - 1)) {
        bgx.drawImage(im, 0, 0, 48, 27);
        const k = Math.max(W / 48, H / 27);
        ctx.drawImage(bgc, (W - 48 * k) / 2, (H - 27 * k) / 2, 48 * k, 27 * k);
        ctx.fillStyle = 'rgba(12,9,7,.28)'; ctx.fillRect(0, 0, W, H);
      }
      ctx.drawImage(im, rect.x, rect.y, rect.w, rect.h);
      if (blend) { ctx.globalAlpha = t; ctx.drawImage(b, rect.x, rect.y, rect.w, rect.h); ctx.globalAlpha = 1; }
    }
    const p = mod(pos, N) / N;
    fill.style.width = (p * 100) + '%';
    knob.style.left = (p * 100) + '%';
    const deg = Math.round(p * 360) % 360;
    degEl.textContent = deg + '°';
    if (knobRing) knobRing.style.transform = `rotate(${p * 360}deg)`;
    slider.setAttribute('aria-valuenow', deg);
    placeHotspots();
  }

  /* ---------------- hotspots ---------------- */
  function hsAt(h, f) {
    if (h.track) { const p = h.track[f]; return p ? p : null; }
    const k = h.keys; if (!k || !k.length) return null;
    let prev = null, next = null;
    for (const key of k) if (key[0] <= f) prev = key;
    if (!prev) prev = k[k.length - 1];
    for (const key of k) if (key[0] > f) { next = key; break; }
    if (!next) next = k[0];
    if (prev[0] === f) return prev[1] == null ? null : [prev[1], prev[2]];
    if (prev[1] == null || next[1] == null) return null;
    if (k.length === 1) return [prev[1], prev[2]];
    const span = mod(next[0] - prev[0], N) || N, t = mod(f - prev[0], N) / span;
    return [prev[1] + (next[1] - prev[1]) * t, prev[2] + (next[2] - prev[2]) * t];
  }
  let hsEls = [];
  function buildHotspots() {
    hsLayer.innerHTML = '';
    hsEls = hotspots.map((h, i) => {
      const s = stills[stillIdx[h.still]];
      const label = h.label || (s && s.caption) || '';
      const b = $(`<button class="tt-hs off" aria-label="${label || 'Open render'}"><i></i>${label ? `<span>${label}</span>` : ''}</button>`);
      b.addEventListener('click', (e) => { e.stopPropagation(); if (EDIT) { selectHs(i); return; } if (s) openFromDot(i, b); });
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      hsLayer.append(b); return b;
    });
    placeHotspots();
  }
  function placeHotspots() {
    if (frame < 0) return;
    const P = fromVideo && shownV >= 0 ? posFromVFrame(shownV) : pos;
    const fl = Math.floor(P), t = P - fl, f0 = mod(fl, N), f1 = mod(fl + 1, N);
    hotspots.forEach((h, i) => {
      const el = hsEls[i]; if (!el) return;
      const p0 = hsAt(h, f0), p1 = hsAt(h, f1);
      const p = (cfg.blend === true || VID) ? (p0 && p1 ? [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t] : (t < .5 ? p0 : p1)) : hsAt(h, frame);
      if (!p) { el.classList.add('off'); return; }
      el.classList.remove('off');
      el.style.transform = `translate(${rect.x + p[0] * rect.w}px,${rect.y + p[1] * rect.h}px)`;
    });
  }

  /* ---------------- playback ---------------- */
  let playing = false, last = 0, vel = 0, dragging = false, acc = 0, touched = false;
  function setPlaying(v) {
    playing = v; playBtn.classList.toggle('on', v); document.body.classList.toggle('playing', v);
    if (VID && vReady) {
      if (v) {
        seekWant = -1;
        const go = () => { if (!playing) return; const pr = vid.play(); if (pr && pr.catch) pr.catch(() => { if (playing) setPlaying(false); }); };
        const k = vKey(pos);
        if (!seeking && shownV === k) go();
        else { seeking = true; vid.currentTime = (k + 0.5) / vfps; vid.addEventListener('seeked', go, { once: true }); }
      } else {
        vid.pause();
        if (vLive && shownV >= 0) pos = posFromVFrame(shownV);
        vLive = false;
      }
    }
  }

  /* ---------------- video ---------------- */
  function vIndex(p) { return mod(Math.round((dir > 0 ? p : N - p) * K), VN); }
  function vTime(p) { return (vIndex(p) + 0.5) / vfps; }
  function vKey(p) { return Math.round(mod(Math.round(dir > 0 ? p : N - p), N) * K); }   // rendered frames are keyframes: seeking there decodes one frame
  function posFromVFrame(k) { const p = k / K; return mod(dir > 0 ? p : N - p, N); }
  let seeking = false, seekWant = -1, shownV = -1;
  function seekTo(p) {                 // one seek in flight at a time; the latest target wins
    if (!vReady) return;
    const k = vKey(p); seekWant = k;
    if (seeking || k === shownV) return;
    seeking = true; vid.currentTime = (k + 0.5) / vfps;
  }
  function vSettle() {
    return new Promise((res) => {
      if (!VID || !vReady || imgs[mod(Math.round(pos), N)]) return res();
      seekTo(pos); setTimeout(res, 900);
      const chk = () => { if (!seeking && shownV === vKey(pos)) res(); else requestAnimationFrame(chk); }; chk();
    });
  }
  const hasRVFC = !!vid && 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  if (vid) {
    vid.addEventListener('seeked', () => {
      seeking = false; shownV = mod(Math.floor(vid.currentTime * vfps + 1e-4), VN);
      draw(true);
      if (!playing && seekWant >= 0 && seekWant !== shownV) seekTo(posFromVFrame(seekWant));
    });
    if (hasRVFC) {
      const onFrame = (now, meta) => {        // draw exactly when the video presents a new frame
        shownV = mod(Math.round(meta.mediaTime * vfps), VN);
        if (playing && !vid.paused) { vLive = true; if (!dragging) pos = posFromVFrame(shownV); }
        draw(true);
        vid.requestVideoFrameCallback(onFrame);
      };
      vid.requestVideoFrameCallback(onFrame);
    }
  }
  playBtn.onclick = () => { touched = true; setPlaying(!playing); };
  function tick(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    if (VID) {
      if (playing && !dragging) {
        if (!hasRVFC && vReady && !vid.paused) { vLive = true; shownV = mod(Math.floor(vid.currentTime * vfps), VN); pos = posFromVFrame(shownV); }
      } else if (!dragging && Math.abs(vel) > 0.05) { pos += vel * dt; vel *= Math.pow(0.04, dt); }
      else if (!dragging && !sliding && !busy) {   // come to rest on a rendered frame, not an in-between one
        const d = Math.round(pos) - pos; if (Math.abs(d) > 0.001) pos += d * Math.min(1, dt * 14); else pos = Math.round(pos);
      }
      pos = mod(pos, N);
      if (!playing && !imgs[mod(Math.round(pos), N)]) seekTo(pos);   // frame image not in yet: seek the video instead
      draw(false);
      requestAnimationFrame(tick);
      return;
    }
    if (playing && !dragging) {
      // whole-frame steps on a steady clock; hold if the next frame hasn't loaded yet
      if (cfg.blend === true) { const need = dir > 0 ? mod(Math.floor(pos) + 1, N) : mod(Math.ceil(pos) - 1, N); if (imgs[need]) pos += dir * fps * dt; }
      else {
        pos = Math.round(pos); acc += dt * fps;
        while (acc >= 1) { const nxt = mod(pos + dir, N); if (!imgs[nxt]) { acc = 0; break; } pos = nxt; acc -= 1; }
      }
    } else if (!dragging && Math.abs(vel) > 0.05) { pos += vel * dt; vel *= Math.pow(0.04, dt); }
    else if (!dragging && !sliding && !busy) {   // settle on a whole frame when idle (no blended still)
      const d = Math.round(pos) - pos; if (Math.abs(d) > 0.001) pos += d * Math.min(1, dt * 14); else pos = Math.round(pos);
    }
    pos = mod(pos, N);
    draw(false);
    requestAnimationFrame(tick);
  }

  /* drag to rotate */
  let dragX = 0, dragPos = 0, lastX = 0, lastT = 0, moved = 0;
  const perPx = () => N / Math.max(320, W * (cfg.dragTurn || 0.9));
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true; touched = true; moved = 0; dragX = lastX = e.clientX; dragPos = pos; lastT = performance.now(); vel = 0;
    stage.classList.add('dragging'); stage.setPointerCapture(e.pointerId); hideHint();
  });
  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragX; moved = Math.max(moved, Math.abs(dx));
    if (moved > 4 && playing) setPlaying(false);
    pos = mod(dragPos + dragDir * dx * perPx(), N);
    const now = performance.now(), dtm = Math.max(1, now - lastT);
    vel = (dragDir * (e.clientX - lastX) * perPx()) / (dtm / 1000) * 0.6; lastX = e.clientX; lastT = now;
  });
  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false; stage.classList.remove('dragging');
    if (performance.now() - lastT > 80) vel = 0;
    vel = clamp(vel, -N * 1.5, N * 1.5);
    if (EDIT && moved <= 4) editClick(e);
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  /* slider */
  let sliding = false;
  const slideTo = (e) => { const r = slider.getBoundingClientRect(); pos = clamp((e.clientX - r.left) / r.width, 0, 0.9999) * N; vel = 0; };
  slider.addEventListener('pointerdown', (e) => { sliding = true; touched = true; slider.classList.add('active'); slider.setPointerCapture(e.pointerId); setPlaying(false); hideHint(); slideTo(e); });
  slider.addEventListener('pointermove', (e) => { if (sliding) slideTo(e); });
  const endSlide = () => { sliding = false; slider.classList.remove('active'); };
  slider.addEventListener('pointerup', endSlide); slider.addEventListener('pointercancel', endSlide);
  slider.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { setPlaying(false); pos = mod(Math.round(pos) + (e.key === 'ArrowRight' ? 1 : -1), N); e.preventDefault(); }
  });

  /* hint */
  let hintTimer;
  function showHint() { hint.classList.add('show'); hintTimer = setTimeout(hideHint, 2600); }
  function hideHint() { hint.classList.remove('show'); clearTimeout(hintTimer); }

  /* ---------------- lightbox ---------------- */
  const lb = $(`<div class="tt-lb" role="dialog" aria-modal="true">
      <figure><img alt=""><div class="tt-pano"><div></div></div><button class="tt-btn close" aria-label="Close">${ICON.close}</button>
      <button class="tt-btn prev" aria-label="Previous">${ICON.prev}</button><button class="tt-btn next" aria-label="Next">${ICON.next}</button></figure>
      <figcaption><div class="tt-cap"><b></b><span></span></div><div class="tt-thumbs"></div></figcaption>
      <div class="tt-portal" aria-hidden="true">${iconTxt ? inlineSvg(iconTxt) : ''}</div></div>`);
  document.body.append(lb);
  const portal = lb.querySelector('.tt-portal');
  const lbImg = lb.querySelector('img');
  const panoWrap = lb.querySelector('.tt-pano');
  let panoEl = panoWrap.firstChild;
  const thumbs = lb.querySelector('.tt-thumbs');
  thumbs.innerHTML = stills.map((s, i) => `<button data-i="${i}" aria-label="${s.caption || ''}"><img src="${s.thumb || s.src}" alt="">${s.pano ? '<em>360°</em>' : ''}</button>`).join('');
  thumbs.querySelectorAll('button').forEach((b) => (b.onclick = () => showLb(+b.dataset.i)));
  let lbI = 0, wasPlaying = false, panoViewer = null, panoLib = null;
  function loadPannellum() {
    if (panoLib) return panoLib;
    panoLib = new Promise((res, rej) => {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = BASE + 'vendor/pannellum.css';
      const js = document.createElement('script'); js.src = BASE + 'vendor/pannellum.js';
      js.onload = res; js.onerror = rej; document.head.append(css, js);
    });
    return panoLib;
  }
  function killPano() {
    if (panoViewer) { try { panoViewer.destroy(); } catch (e) {} panoViewer = null; }
    panoWrap.innerHTML = '<div></div>'; panoEl = panoWrap.firstChild; lb.classList.remove('is-pano');
  }
  function showLb(i) {
    const switching = lb.classList.contains('open') && !opening && mod(i, stills.length) !== lbI;
    lbI = mod(i, stills.length); const s = stills[lbI];
    killPano();
    if (switching) ringBloom();
    lbImg.classList.remove('ready');
    if (s.pano) {
      lb.classList.add('is-pano');
      const url = (smallScreen && s.panoMobile) ? s.panoMobile : s.src;
      loadPannellum().then(() => {
        if (stills[lbI] !== s) return;
        panoViewer = window.pannellum.viewer(panoEl, { type: 'equirectangular', panorama: url, autoLoad: true, autoRotate: -2,
          hfov: s.hfov || 100, pitch: s.pitch || 0, yaw: s.yaw || 0, minHfov: 50, maxHfov: 120, showFullscreenCtrl: false, compass: false,
          haov: 360, vaov: 180, vOffset: s.vOffset || 0, maxPitch: s.maxPitch != null ? s.maxPitch : 90, minPitch: s.minPitch != null ? s.minPitch : -90 });
        if (qs.has('debug')) window.__pano = panoViewer;
      }).catch(() => { lb.classList.remove('is-pano'); lbImg.src = s.src; lbImg.classList.add('ready'); });
    } else {
      const im = new Image(); im.src = s.src;
      im.onload = () => { if (stills[lbI] !== s) return; lbImg.src = s.src; lbImg.alt = s.caption || ''; requestAnimationFrame(() => lbImg.classList.add('ready')); };
    }
    lb.querySelector('.tt-cap b').textContent = s.caption || '';
    lb.querySelector('.tt-cap span').textContent = `${lbI + 1} / ${stills.length}`;
    thumbs.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === lbI));
    const on = thumbs.children[lbI]; if (on) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    [lbI + 1, lbI - 1].forEach((j) => { const t = stills[mod(j, stills.length)]; if (!t.pano) { const p = new Image(); p.src = t.src; } });
  }
  /* ---- Lithic portal transition ---- */
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches || qs.has('notransition');
  const eio = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const eout = (x) => 1 - Math.pow(1 - x, 3);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const anim = (dur, fn, ease = eio) => new Promise((res) => {
    const t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / dur); fn(ease(k), k); if (k < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });
  let opening = false, busy = false, portalPt = null, camZoomed = false;
  const heroCache = new Map();
  function heroFrame(h) {          // middle of the longest run of frames where the dot is visible
    if (heroCache.has(h)) return heroCache.get(h);
    const vis = Array.from({ length: N }, (_, f) => !!hsAt(h, f));
    let best = null, bestLen = 0;
    if (!vis.every(Boolean)) {
      for (let f = 0; f < N; f++) {
        if (!vis[f] || vis[mod(f - 1, N)]) continue;
        let len = 0; while (len < N && vis[mod(f + len, N)]) len++;
        if (len > bestLen) { bestLen = len; best = mod(f + Math.floor(len / 2), N); }
      }
    }
    heroCache.set(h, best); return best;
  }
  function ringAt(x, y, r, rot, op) {
    const size = (2 * r) / 0.885;
    portal.style.transform = `translate(${x - size / 2}px,${y - size / 2}px) rotate(${rot}deg)`;
    portal.style.width = portal.style.height = size + 'px';
    portal.style.opacity = op;
  }
  function lbLocal(pt) { const r = lb.getBoundingClientRect(); return { x: pt.x - r.left, y: pt.y - r.top, w: r.width, h: r.height }; }
  function preload(i) {
    const s = stills[i]; if (!s || s.pano) return Promise.resolve();
    return new Promise((res) => { const im = new Image(); im.onload = im.onerror = res; im.src = s.src; });
  }
  async function portalOpen(i, pt) {
    opening = true;
    const p = lbLocal(pt);
    const Rmax = Math.hypot(Math.max(p.x, p.w - p.x), Math.max(p.y, p.h - p.y)) * 1.04;
    lb.classList.add('open', 'portal');
    lb.style.clipPath = `circle(0px at ${p.x}px ${p.y}px)`;
    lb.classList.add('zoomin');
    showLb(i);
    requestAnimationFrame(() => requestAnimationFrame(() => lb.classList.remove('zoomin')));
    await anim(1050, (k) => {
      const r = 4 + Rmax * k;
      lb.style.clipPath = `circle(${r}px at ${p.x}px ${p.y}px)`;
      ringAt(p.x, p.y, r, -80 * (1 - k), k < .7 ? 1 : 1 - (k - .7) / .3);
    }, (x) => 1 - Math.pow(1 - x, 2.4));
    lb.style.clipPath = ''; portal.style.opacity = 0;
    opening = false;
    lb.querySelector('.close').focus({ preventScroll: true });
  }
  async function portalClose() {
    const pt = portalPt || { x: innerWidth / 2, y: innerHeight / 2 };
    const p = lbLocal(pt);
    const Rmax = Math.hypot(Math.max(p.x, p.w - p.x), Math.max(p.y, p.h - p.y)) * 1.04;
    lb.classList.add('portal');
    await anim(800, (k) => {
      const r = 2 + Rmax * (1 - k);
      lb.style.clipPath = `circle(${r}px at ${p.x}px ${p.y}px)`;
      ringAt(p.x, p.y, r, 80 * k, k < .15 ? k / .15 : k > .85 ? (1 - k) / .15 : 1);
    }, (x) => Math.pow(x, 1.8));
    lb.style.clipPath = `circle(0px at ${p.x}px ${p.y}px)`; portal.style.opacity = 0;
    lb.classList.remove('open', 'portal');           // fades out while still clipped to nothing
    await wait(420);
    lb.style.clipPath = ''; killPano();
  }
  function zoomCam(pt, s, ms) {
    const r = cam.getBoundingClientRect();
    if (s > 1) cam.style.transformOrigin = `${pt.x - r.left}px ${pt.y - r.top}px`;
    cam.style.transition = `transform ${ms}ms cubic-bezier(.65,0,.25,1), filter ${ms}ms`;
    cam.style.transform = s > 1 ? `scale(${s})` : '';
    cam.style.filter = s > 1 ? 'brightness(.8) saturate(1.1)' : '';
    camZoomed = s > 1;
  }
  function ringBloom() {
    if (REDUCED || !iconTxt) return;
    const r0 = lb.getBoundingClientRect();
    const cx = r0.width / 2, cy = r0.height * .45, Rm = Math.hypot(cx, cy) * 1.1;
    anim(900, (k) => ringAt(cx, cy, 40 + Rm * k, -40 * (1 - k), k < .1 ? k / .1 : 1 - k), eout);
  }
  async function openFromDot(hi, el) {
    if (busy) return; busy = true;
    wasPlaying = playing; setPlaying(false); hideHint(); vel = 0;
    const h = hotspots[hi], si = stillIdx[h.still];
    if (REDUCED) { portalPt = null; showLb(si); lb.classList.add('open'); busy = false; return; }
    const ready = preload(si);
    const target = heroFrame(h);
    if (target != null) {
      let d = mod(target - pos, N); if (d > N / 2) d -= N;
      if (Math.abs(d) > 0.6) { const p0 = pos; await anim(Math.min(1000, 280 + Math.abs(d) / N * 2600), (k) => { pos = mod(p0 + d * k, N); }); }
      pos = target; draw(true);
      await vSettle();
    }
    const br = el.getBoundingClientRect();
    portalPt = { x: br.left + br.width / 2, y: br.top + br.height / 2 };
    zoomCam(portalPt, 1.5, 900);
    await Promise.race([Promise.all([ready, wait(380)]), wait(1600)]);
    await portalOpen(si, portalPt);
    busy = false;
  }
  async function openLb(i, fromEl) {
    if (busy) return; busy = true;
    wasPlaying = playing; setPlaying(false); hideHint();
    if (REDUCED || !fromEl) { portalPt = null; showLb(i); lb.classList.add('open'); busy = false; return; }
    const br = fromEl.getBoundingClientRect();
    portalPt = { x: br.left + br.width / 2, y: br.top + br.height / 2 };
    await Promise.race([preload(i), wait(900)]);
    await portalOpen(i, portalPt);
    busy = false;
  }
  async function closeLb() {
    if (busy || !lb.classList.contains('open')) return; busy = true;
    if (REDUCED) { lb.classList.remove('open'); killPano(); }
    else {
      await portalClose();
      if (camZoomed) { zoomCam(portalPt, 1, 800); await wait(820); }
    }
    busy = false;
    if (wasPlaying) setPlaying(true);
  }
  lb.querySelector('.close').onclick = closeLb;
  lb.querySelector('.prev').onclick = () => showLb(lbI - 1);
  lb.querySelector('.next').onclick = () => showLb(lbI + 1);
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target.tagName === 'FIGURE') closeLb(); });
  let sx = null;
  lbImg.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  lbImg.addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) showLb(lbI + (dx < 0 ? 1 : -1)); sx = null; });
  if (stills.length < 2) { lb.querySelector('.prev').hidden = true; lb.querySelector('.next').hidden = true; thumbs.hidden = true; }
  const galBtn = bar.querySelector('.tt-gal'); if (galBtn) galBtn.onclick = () => openLb(0, galBtn);

  document.addEventListener('keydown', (e) => {
    if (lb.classList.contains('open')) {
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowRight') showLb(lbI + 1);
      if (e.key === 'ArrowLeft') showLb(lbI - 1);
      return;
    }
    if (e.target === slider) return;
    if (e.key === ' ' && !EDIT) { setPlaying(!playing); e.preventDefault(); }
    if (EDIT) editKey(e);
  });

  /* ---------------- edit mode ---------------- */
  let selHs = 0, panel;
  function persist() { try { localStorage.setItem('tt-hs:' + location.pathname, JSON.stringify(hotspots)); } catch (e) {} }
  function selectHs(i) { selHs = i; renderPanel(); }
  function setKey(f, x, y) {
    const h = hotspots[selHs]; if (!h) return;
    delete h.track; h.keys = (h.keys || []).filter((k) => k[0] !== f);
    h.keys.push(x == null ? [f, null] : [f, +x.toFixed(4), +y.toFixed(4)]);
    h.keys.sort((a, b) => a[0] - b[0]); persist(); renderPanel(); placeHotspots();
  }
  function editClick(e) {
    const r = stage.getBoundingClientRect();
    const x = (e.clientX - r.left - rect.x) / rect.w, y = (e.clientY - r.top - rect.y) / rect.h;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    setKey(frame, x, y);
  }
  function editKey(e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { pos = mod(frame + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 5 : 1), N); e.preventDefault(); }
    if (e.key === 'h' || e.key === 'H') setKey(frame, null);
    if (e.key === 'Delete' || e.key === 'Backspace') { const h = hotspots[selHs]; if (h && h.keys) { h.keys = h.keys.filter((k) => k[0] !== frame); persist(); renderPanel(); placeHotspots(); } }
  }
  function renderPanel() {
    if (!panel) return;
    hsEls.forEach((el, i) => el.classList.toggle('sel', i === selHs));
    const opts = stills.map((s) => `<option value="${s.id}">${s.caption || s.id}</option>`).join('');
    panel.innerHTML = `<h3>Hotspot editor</h3>
      <div>Frame <b>${frame}</b> / ${N - 1}</div>
      <ul>${hotspots.map((h, i) => `<li data-i="${i}" class="${i === selHs ? 'sel' : ''}"><span>${i + 1}. ${h.label || (stills[stillIdx[h.still]] || {}).caption || h.still}</span><small>${h.track ? 'track' : (h.keys || []).length + ' keys'}</small></li>`).join('')}</ul>
      <div class="row"><select>${opts}</select><button data-a="add">+ Add dot</button></div>
      <div class="row"><button data-a="del">Delete dot</button><button data-a="clear">Clear keys</button></div>
      <div class="row"><button data-a="copy">Copy JSON</button><button data-a="dl">Download turntable.json</button></div>
      <p style="opacity:.75">Click the image to place the selected dot on this frame. Move a few frames and click again — it slides between keys.<br>
      <kbd>H</kbd> hide from this frame (behind the booth) · <kbd>Del</kbd> remove key · <kbd>←</kbd><kbd>→</kbd> step (<kbd>Shift</kbd> ×5)</p>`;
    panel.querySelectorAll('li').forEach((li) => (li.onclick = () => selectHs(+li.dataset.i)));
    panel.querySelector('[data-a=add]').onclick = () => { hotspots.push({ still: panel.querySelector('select').value, keys: [] }); selHs = hotspots.length - 1; buildHotspots(); persist(); renderPanel(); };
    panel.querySelector('[data-a=del]').onclick = () => { hotspots.splice(selHs, 1); selHs = Math.max(0, selHs - 1); buildHotspots(); persist(); renderPanel(); };
    panel.querySelector('[data-a=clear]').onclick = () => { const h = hotspots[selHs]; if (h) { h.keys = []; delete h.track; persist(); renderPanel(); placeHotspots(); } };
    const json = () => JSON.stringify({ ...cfg, hotspots }, null, 1);
    panel.querySelector('[data-a=copy]').onclick = () => navigator.clipboard.writeText(JSON.stringify(hotspots));
    panel.querySelector('[data-a=dl]').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json()], { type: 'application/json' })); a.download = 'turntable.json'; a.click(); };
    const h = hotspots[selHs];
    ticks.innerHTML = h && h.keys ? h.keys.map((k) => `<b style="left:${100 * k[0] / N}%;${k[1] == null ? 'background:#888' : ''}"></b>`).join('') : '';
  }
  if (EDIT) {
    document.body.classList.add('editing');
    panel = $('<div class="tt-edit"></div>'); document.body.append(panel);
    let lastF = -1; setInterval(() => { if (frame !== lastF) { lastF = frame; renderPanel(); } }, 150);
  }

  /* ---------------- go ---------------- */
  addEventListener('resize', resize);
  resize();
  buildHotspots();
  requestAnimationFrame(tick);
  await ready;
  draw(true);
  if (intro) {
    const minT = (cfg.intro.minTime || 3.8) * 1000;
    const wait = Math.max(0, minT - (performance.now() - introStart));
    if (!qs.has('nointro')) await new Promise((r) => setTimeout(r, wait));
    intro.classList.add('out');
    setTimeout(() => intro.remove(), 1400);
  } else loader.classList.add('done');
  if (qs.has('debug')) window.__tt = { get pos() { return pos; }, get shownV() { return shownV; }, get playing() { return playing; }, get seeking() { return seeking; }, get fromVideo() { return fromVideo; }, get frame() { return frame; }, get imgsLoaded() { return imgs.filter(Boolean).length; }, vid, setPlaying };
  const auto = !EDIT && qs.get('autoplay') !== '0' && cfg.autoplay !== false;
  if (!EDIT) setTimeout(showHint, 900);
  // start turning only once every frame is in, so the first turn is as smooth as the rest
  if (auto) allLoaded.then(() => { if (!touched && !busy && !lb.classList.contains('open')) setPlaying(true); });
})();
