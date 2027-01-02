import * as T from './vendor/three.module.min.js';
const P = window.PRODUCT, root = document.documentElement, { gsap, ScrollTrigger } = window;
const W = 3.2, H = W * 1080 / 1600, N = P.parts.length, caps = [...document.querySelectorAll('.cap')], canvas = document.getElementById('gl');
const flat = () => root.classList.add('flat'); // readable, image-only version
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let gl = null;
if (!reduced && gsap) try { gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch { /* no WebGL on this device */ }
if (!gl) flat(); else start().catch(e => { console.error(e); flat(); ScrollTrigger.getAll().forEach(t => t.kill()); });

async function start() {
  gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 80), world = new T.Group(); scene.add(world);
  scene.add(new T.HemisphereLight('#fff', '#b58bc4', 2)); const key = new T.DirectionalLight('#fff', 2.4); key.position.set(-3, 5, 6); scene.add(key);

  const rounded = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const shape = rounded(W, H, .07), body = new T.ExtrudeGeometry(shape, { depth: .045, bevelEnabled: false, curveSegments: 8 }), face = new T.ShapeGeometry(shape, 8);
  { const p = face.attributes.position, u = face.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / W + .5, p.getY(i) / H + .5); }
  const paint = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const shadowTex = paint(256, 192, (x, w, h) => { x.filter = 'blur(16px)'; x.fillStyle = '#12061a'; x.fillRect(40, 40, w - 80, h - 80); });
  await document.fonts?.load?.('700 40px Rubik', 'אב').catch(() => {});
  const loader = new T.TextureLoader(), aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
  const text = (s, w, h, size, bg, fg) => paint(w, h, x => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.fillStyle = fg; x.font = `700 ${size}px Rubik, Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(s, w / 2, h / 2 + 2); });

  const sheets = await Promise.all(P.parts.map(async (p, i) => {
    const tex = await loader.loadAsync(p.img); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = aniso;
    const g = new T.Group(), mats = [], add = (geo, m, x = 0, y = 0, z = 0) => { m.transparent = true; mats.push([m, m.opacity]); const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    add(new T.PlaneGeometry(W * 1.34, H * 1.42), new T.MeshBasicMaterial({ map: shadowTex, opacity: .42, depthWrite: false }), .1, -.14, -.14);
    add(body, new T.MeshStandardMaterial({ color: '#e9dff0', roughness: .6 }), 0, 0, -.046);
    add(face, new T.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 0, .002);
    // The workbook's own sheet tab, as it sits under a sheet in Excel
    const tw = .5 + p.label.length * .045; add(new T.PlaneGeometry(tw, .2), new T.MeshBasicMaterial({ map: text(p.label, Math.round(tw * 320), 64, 36, '#ff8fa3', '#1a0f1f'), toneMapped: false, side: T.DoubleSide }), W / 2 - .18 - tw / 2 - i * .5, -H / 2 - .1, -.02);
    world.add(g);
    return { id: p.id, g, mats, s: { x: 0, y: 0, z: 0, rx: 0, ry: 0, o: 1 } };
  }));

  // Bars that rise out of the summary sheet. RTL: the first month is on the right.
  const sum = sheets.find(s => P.scenes.some(c => c.view === 'bars' && c.part === s.id)), bars = new T.Group(), max = Math.max(...P.bars.a, ...P.bars.b), grow = { v: 0 };
  sum.g.add(bars);
  const box = new T.BoxGeometry(1, 1, 1).translate(0, 0, .5), step = W * .9 / P.bars.labels.length;
  P.bars.labels.forEach((l, i) => {
    const x = W * .45 - step * (i + .5);
    [[P.bars.a, '#ff5f7d', .09], [P.bars.b, '#b79be0', -.11]].forEach(([d, c, dx]) => { const b = new T.Mesh(box, new T.MeshStandardMaterial({ color: c, roughness: .35 })); b.position.set(x + dx, -.1, .01); b.scale.set(.17, .17, Math.max(.03, d[i] / max * 1.5)); bars.add(b); });
    const t = new T.Mesh(new T.PlaneGeometry(step * .96, .2), new T.MeshBasicMaterial({ map: text(l, 220, 88, 50, '#1a0f1f', '#fff'), toneMapped: false })); t.position.set(x, -.38, .012); bars.add(t);
  });

  const pose = (sc, i, narrow) => {
    const c = i - (N - 1) / 2, k = narrow ? .55 : 1;
    if (sc.view === 'stack') return { x: c * .2 * k + (narrow ? .08 : .3), y: -c * .17, z: -i * .42 - (narrow ? .5 : .9), rx: .14, ry: narrow ? -.34 : .5, o: 1 };
    if (sc.view === 'explode') return { x: c * 4 / (N - 1) * (narrow ? .16 : .5) + (narrow ? .1 : .25), y: -c * 4 / (N - 1) * (narrow ? .62 : .3), z: -i * (narrow ? .7 : 1) - (narrow ? 2.2 : 1), rx: .16, ry: narrow ? -.5 : .82, o: 1 };
    const me = P.parts[i].id === sc.part;
    if (!me) return { x: c * 1.1 * k, y: -c * .5 + .3, z: -5 - i * .7, rx: .1, ry: .5, o: 0 };
    return sc.view === 'bars' ? { x: 0, y: -.25, z: -.3, rx: -.98, ry: 0, o: 1 } : { x: 0, y: 0, z: narrow ? 0 : .9, rx: .02, ry: narrow ? 0 : .13, o: 1 };
  };

  let tl, narrow, vis = true, active = 0; const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const mark = p => { const n = Math.round(p * (P.scenes.length - 1)); if (n !== active) { caps[active].classList.remove('on'); caps[active = n].classList.add('on'); } };
  const build = () => {
    tl?.scrollTrigger?.kill(); tl?.kill();
    sheets.forEach((s, i) => Object.assign(s.s, pose(P.scenes[0], i, narrow))); grow.v = 0;
    gsap.set(root, { '--bg': P.scenes[0].bg, '--fg': P.scenes[0].fg });
    tl = gsap.timeline({ defaults: { ease: 'power2.inOut', duration: .62 }, scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: .5, onUpdate: t => mark(t.progress) } });
    P.scenes.slice(1).forEach((sc, k) => {
      const at = k + .19;
      sheets.forEach((s, i) => tl.to(s.s, pose(sc, i, narrow), at));
      tl.to(grow, { v: sc.view === 'bars' ? 1 : 0 }, at);
      tl.to(root, { '--bg': sc.bg, duration: .08, ease: 'none' }, k + .46).set(root, { '--fg': sc.fg }, k + .5); // text colour flips at once, so it never fades into the background
    });
    tl.to({}, { duration: .001 }, P.scenes.length - 1);
  };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, (navigator.hardwareConcurrency || 4) < 4 ? 1.25 : 2)); gl.setSize(w, h, false);
    const was = narrow; narrow = w <= 760; cam.aspect = w / h;
    const tan = Math.tan(cam.fov * Math.PI / 360) * 2;
    cam.position.z = narrow ? Math.max(8, 3.5 / (tan * cam.aspect)) : Math.max(7.6, 3.5 / (tan * cam.aspect * .54));
    const vh = cam.position.z * tan, vw = vh * cam.aspect;
    world.position.set(narrow ? 0 : -vw * .2, narrow ? vh * .16 : 0, 0); // text sits on the right, or below on phones
    cam.updateProjectionMatrix(); if (was !== narrow) { build(); ScrollTrigger.refresh(); }
  };
  const sizeWatch = new ResizeObserver(size); sizeWatch.observe(canvas); size();
  const seen = new IntersectionObserver(e => { vis = e[0].isIntersecting; }); seen.observe(document.getElementById('stage'));
  if (matchMedia('(pointer:fine)').matches) addEventListener('pointermove', e => { ptr.tx = e.clientX / innerWidth - .5; ptr.ty = e.clientY / innerHeight - .5; }, { passive: true });
  gl.setAnimationLoop(t => {
    if (!vis || document.hidden) return;
    ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06; world.rotation.set(ptr.y * .12, ptr.x * .2, 0);
    sheets.forEach(({ g, mats, s }, i) => { g.visible = s.o > .01; g.position.set(s.x, s.y + Math.sin(t / 1400 + i * .7) * .025, s.z); g.rotation.set(s.rx, s.ry, 0); mats.forEach(([m, o]) => { m.opacity = o * s.o; }); });
    bars.visible = grow.v > .01; bars.scale.z = Math.max(.001, grow.v); bars.position.z = .004; gl.render(scene, cam);
  });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl.setAnimationLoop(null); tl.scrollTrigger.kill(); tl.kill(); flat(); });
  canvas.classList.add('on'); window.__ready = true;
}
