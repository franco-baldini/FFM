// ffm-3d.js — vista 3D alla Mathematica: riquadro con tacche su tre spigoli,
// luci colorate predefinite di Mathematica (Lighting -> Automatic) legate all'osservatore,
// superficie con reticolo, mappa di livello sul fondo, punti, frecce, etichette.

import * as THREE from 'three';
import { OrbitControls } from '../vendor/three/OrbitControls.js';
import { drawRich, measureRich, niceTicks, fmtTick, FONTS } from './ffm-2d.js';
import { tr } from './ffm-ui.js';

// I calcoli della luce si fanno direttamente sui valori sRGB, come in Mathematica.
THREE.ColorManagement.enabled = false;

// Lighting -> Automatic: una luce ambiente rossastra e quattro direzionali colorate,
// in coordinate ImageScaled (fisse rispetto all'osservatore), centrate sull'immagine.
const MMA_LIGHTS = [
  [[0, 0.18, 0.5], [1.5, -0.5, 2]],
  [[0.18, 0.5, 0.18], [1.5, 1.5, 3]],
  [[0.5, 0.18, 0], [-0.5, 1.5, 2]],
  [[0, 0.18, 0.5], [-0.5, -0.5, 2]]
];

function truncate(pts, cut) {
  const out = [pts[0]];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = pts[i].distanceTo(pts[i - 1]);
    if (acc + d >= cut) {
      out.push(pts[i - 1].clone().lerp(pts[i], (cut - acc) / d));
      return out;
    }
    acc += d;
    out.push(pts[i]);
  }
  return out;
}
const plen = pts => pts.reduce((a, p, i) => a + (i ? p.distanceTo(pts[i - 1]) : 0), 0);

export class View3D {
  constructor(host, o) {
    this.o = Object.assign({ box: [1, 1, 0.6], viewPoint: [1.3, -2.4, 2], fov: 26, lighting: 'mathematica', fit: 1 }, o);
    this.range = this.o.range;
    this.host = host;
    host.classList.add('ffm-3d');
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.setClearColor(0xffffff, 1);
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    host.appendChild(r.domElement);
    this.ov = document.createElement('canvas');
    this.ov.className = 'ffm-overlay';
    host.appendChild(this.ov);
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(this.o.fov, 1, 0.05, 200);
    this.cam.up.set(0, 0, 1);
    this.scene.add(this.cam);
    this.rig = new THREE.Group();
    this.cam.add(this.rig);
    this.tgt = new THREE.Object3D();
    this.cam.add(this.tgt);
    this.B = this.o.box;
    this.Rb = Math.hypot(...this.B);
    this.ctrl = new OrbitControls(this.cam, r.domElement);
    const d0 = this.Rb / Math.sin(THREE.MathUtils.degToRad(this.o.fov) / 2) * this.o.fit;      // la distanza della vista iniziale
    Object.assign(this.ctrl, { enableDamping: true, dampingFactor: 0.12, enablePan: false, rotateSpeed: 0.75, zoomSpeed: 0.7, minDistance: this.Rb * 1.5, maxDistance: Math.max(this.Rb * 8, d0 * 2.2), autoRotateSpeed: 1.2 });
    this.ctrl.addEventListener('change', () => { this.dirty = true; });
    this.objs = {};
    this.labels = [];
    this.auto = false;
    this.setLighting(this.o.lighting);
    this.buildBox();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
    this.viewDefault();
    this.tick = this.tick.bind(this);
    requestAnimationFrame(this.tick);
  }

  // dati -> mondo: il riquadro occupa [-bx,bx] x [-by,by] x [-bz,bz]
  W(x, y, z) {
    const { x: X, y: Y, z: Z } = this.range, [bx, by, bz] = this.B;
    return new THREE.Vector3(
      ((x - X[0]) / (X[1] - X[0]) * 2 - 1) * bx,
      ((y - Y[0]) / (Y[1] - Y[0]) * 2 - 1) * by,
      ((z - Z[0]) / (Z[1] - Z[0]) * 2 - 1) * bz
    );
  }
  get scale() {
    const { x: X, y: Y, z: Z } = this.range, [bx, by, bz] = this.B;
    return [2 * bx / (X[1] - X[0]), 2 * by / (Y[1] - Y[0]), 2 * bz / (Z[1] - Z[0])];
  }

  viewFrom(vp) {
    this.ctrl._sphericalDelta?.set(0, 0, 0);          // la rotazione che il trascinamento aveva lasciato in corso si spegne qui
    const v = new THREE.Vector3(...vp).normalize();
    const d = this.Rb / Math.sin(THREE.MathUtils.degToRad(this.o.fov) / 2) * this.o.fit;
    this.ctrl.target.set(...(this.o.center || [0, 0, 0]));       // center: il punto guardato, se non è il centro del riquadro
    this.cam.position.copy(v.multiplyScalar(d)).add(this.ctrl.target);
    this.ctrl.update();
    this.dirty = true;
  }
  viewDefault(dur = 0) { if (dur) this.flyTo(this.o.viewPoint, dur); else this.viewFrom(this.o.viewPoint); }
  flyTo(vp, dur = 900) {
    this.ctrl._sphericalDelta?.set(0, 0, 0);
    const d = this.cam.position.distanceTo(this.ctrl.target);
    this.fly = { from: this.cam.position.clone().sub(this.ctrl.target).normalize(), to: new THREE.Vector3(...vp).normalize(), d, t0: performance.now(), dur };
  }
  // azimut dell'osservatore attorno all'asse verticale (radianti)
  camAz() { return Math.atan2(this.cam.position.y - this.ctrl.target.y, this.cam.position.x - this.ctrl.target.x); }
  viewTop() { this.viewFrom([0, -0.02, 1]); }

  setLighting(mode) {
    this.rig.clear();
    const P = Math.PI;
    if (mode === 'mathematica') {
      // resa delle Demonstrations recenti: superficie color pesca, luci neutre leggermente calde
      this.rig.add(new THREE.AmbientLight(new THREE.Color(1, 0.98, 0.95), P * 0.40));
      const k = new THREE.DirectionalLight(new THREE.Color(1, 0.98, 0.94), P * 0.56);
      k.position.set(-0.9, 1.3, 2);
      k.target = this.tgt;
      const f = new THREE.DirectionalLight(new THREE.Color(0.94, 0.96, 1), P * 0.24);
      f.position.set(1.6, -0.2, 1.2);
      f.target = this.tgt;
      this.rig.add(k, f);
    } else if (mode === 'classic') {
      this.rig.add(new THREE.AmbientLight(new THREE.Color(0.4, 0.2, 0.2), P));
      for (const [c, p] of MMA_LIGHTS) {
        const L = new THREE.DirectionalLight(new THREE.Color(...c), P);
        L.position.set(...p);
        L.target = this.tgt;
        this.rig.add(L);
      }
    } else {
      this.rig.add(new THREE.AmbientLight(0xffffff, P * 0.44));
      const a = new THREE.DirectionalLight(0xffffff, P * 0.6);
      a.position.set(-0.6, 1.2, 2);
      a.target = this.tgt;
      const b = new THREE.DirectionalLight(0xffffff, P * 0.2);
      b.position.set(1.4, -0.4, 1.6);
      b.target = this.tgt;
      this.rig.add(a, b);
    }
    this.lighting = mode;
    this.dirty = true;
  }

  buildBox() {
    const [bx, by, bz] = this.B, pts = [];
    const c = (sx, sy, sz) => [sx * bx, sy * by, sz * bz];
    for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
      pts.push(...c(-1, s1, s2), ...c(1, s1, s2));
      pts.push(...c(s1, -1, s2), ...c(s1, 1, s2));
      pts.push(...c(s1, s2, -1), ...c(s1, s2, 1));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.box = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9c9c9c }));
    this.scene.add(this.box);
  }

  // superficie z = f(x, y) su un dominio polare r <= rOf(theta); reticolo di cerchi e raggi
  polarSurface(id, s) {
    const nr = s.nr || 64, nt = s.nt || 160, N = (nr + 1) * (nt + 1);
    let o = this.objs[id];
    if (!o) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      const idx = [];
      for (let i = 0; i < nr; i++) for (let j = 0; j < nt; j++) {
        const a = i * (nt + 1) + j, b = a + 1, c = a + nt + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
      g.setIndex(idx);
      const m = new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, shininess: 24, specular: new THREE.Color(0.2, 0.2, 0.2), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
      const mesh = new THREE.Mesh(g, m);
      const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x262626, transparent: true, opacity: 0.42 }));
      const grp = new THREE.Group();
      grp.add(mesh, lines);
      this.scene.add(grp);
      o = this.objs[id] = { grp, mesh, lines };
    }
    const G = o.mesh.geometry, pos = G.attributes.position.array, nor = G.attributes.normal.array, col = G.attributes.color.array;
    const [sx, sy, sz] = this.scale, h = 1e-4;
    for (let j = 0; j <= nt; j++) {
      const th = 2 * Math.PI * j / nt, R = s.rOf(th), cs = Math.cos(th), sn = Math.sin(th);
      for (let i = 0; i <= nr; i++) {
        const r = R * i / nr, x = r * cs, y = r * sn, z = s.f(x, y), k = i * (nt + 1) + j, w = this.W(x, y, z);
        pos[3 * k] = w.x; pos[3 * k + 1] = w.y; pos[3 * k + 2] = w.z;
        const fx = (s.f(x + h, y) - s.f(x - h, y)) / (2 * h), fy = (s.f(x, y + h) - s.f(x, y - h)) / (2 * h);
        let nx = -fx * sz / sx, ny = -fy * sz / sy, nz = 1;
        const L = Math.hypot(nx, ny, nz);
        nor[3 * k] = nx / L; nor[3 * k + 1] = ny / L; nor[3 * k + 2] = nz / L;
        const c = s.colorBy ? s.colorBy(z, x, y) : s.color;
        col[3 * k] = c[0]; col[3 * k + 1] = c[1]; col[3 * k + 2] = c[2];
      }
    }
    G.attributes.position.needsUpdate = true;
    G.attributes.normal.needsUpdate = true;
    G.attributes.color.needsUpdate = true;
    G.computeBoundingSphere();
    const rings = s.rings ?? 10, spokes = s.spokes ?? 24, L = [];
    const P = k => [pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]];
    for (let q = 1; q <= rings; q++) {
      const i = Math.round(q * nr / rings);
      for (let j = 0; j < nt; j++) L.push(...P(i * (nt + 1) + j), ...P(i * (nt + 1) + j + 1));
    }
    for (let q = 0; q < spokes; q++) {
      const j = Math.round(q * nt / spokes);
      for (let i = 0; i < nr; i++) L.push(...P(i * (nt + 1) + j), ...P((i + 1) * (nt + 1) + j));
    }
    o.lines.geometry.dispose();
    o.lines.geometry = new THREE.BufferGeometry();
    o.lines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(L, 3));
    o.lines.visible = s.mesh !== false;
    this.dirty = true;
  }

  // superficie z = f(x, y) su un dominio rettangolare; reticolo di linee a x e a y costanti.
  // fill: false disegna il solo reticolo (un piano di riferimento); opacity < 1 la rende trasparente.
  gridSurface(id, s) {
    const nx = s.nx || 96, ny = s.ny || 80, N = (nx + 1) * (ny + 1);
    let o = this.objs[id];
    if (!o || o.nx !== nx || o.ny !== ny) {
      if (o) { this.scene.remove(o.grp); o.mesh.geometry.dispose(); o.lines.geometry.dispose(); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      const idx = [];
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const a = i * (ny + 1) + j, b = a + 1, c = a + ny + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
      g.setIndex(idx);
      const m = new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, shininess: 24, specular: new THREE.Color(0.2, 0.2, 0.2), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
      const mesh = new THREE.Mesh(g, m);
      const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x262626, transparent: true, opacity: 0.42 }));
      const grp = new THREE.Group();
      grp.add(mesh, lines);
      this.scene.add(grp);
      o = this.objs[id] = { grp, mesh, lines, nx, ny, zs: new Float32Array(N) };
    }
    const G = o.mesh.geometry, pos = G.attributes.position.array, nor = G.attributes.normal.array, col = G.attributes.color.array, zs = o.zs;
    const [x0, x1] = s.x, [y0, y1] = s.y, dx = (x1 - x0) / nx, dy = (y1 - y0) / ny;
    const [sx, sy, sz] = this.scale;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const x = x0 + i * dx, y = y0 + j * dy, z = s.f(x, y), k = i * (ny + 1) + j, w = this.W(x, y, z);
      zs[k] = z;
      pos[3 * k] = w.x; pos[3 * k + 1] = w.y; pos[3 * k + 2] = w.z;
      const c = s.colorBy ? s.colorBy(z, x, y) : s.color;
      col[3 * k] = c[0]; col[3 * k + 1] = c[1]; col[3 * k + 2] = c[2];
    }
    // normali dalle differenze sulla griglia
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const k = i * (ny + 1) + j, ia = Math.max(0, i - 1), ib = Math.min(nx, i + 1), ja = Math.max(0, j - 1), jb = Math.min(ny, j + 1);
      const fx = (zs[ib * (ny + 1) + j] - zs[ia * (ny + 1) + j]) / ((ib - ia) * dx), fy = (zs[i * (ny + 1) + jb] - zs[i * (ny + 1) + ja]) / ((jb - ja) * dy);
      const nx_ = -fx * sz / sx, ny_ = -fy * sz / sy, L = Math.hypot(nx_, ny_, 1);
      nor[3 * k] = nx_ / L; nor[3 * k + 1] = ny_ / L; nor[3 * k + 2] = 1 / L;
    }
    G.attributes.position.needsUpdate = true;
    G.attributes.normal.needsUpdate = true;
    G.attributes.color.needsUpdate = true;
    G.computeBoundingSphere();
    const opacity = s.opacity ?? 1, mat = o.mesh.material;
    if (mat.transparent !== (opacity < 1)) { mat.transparent = opacity < 1; mat.depthWrite = opacity >= 1; mat.needsUpdate = true; }
    mat.opacity = opacity;
    o.mesh.visible = s.fill !== false;
    const mX = s.meshX ?? 20, mY = s.meshY ?? 20, L = [];
    const P = k => [pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]];
    for (let q = 0; q <= mX; q++) {
      const i = Math.round(q * nx / mX);
      for (let j = 0; j < ny; j++) L.push(...P(i * (ny + 1) + j), ...P(i * (ny + 1) + j + 1));
    }
    for (let q = 0; q <= mY; q++) {
      const j = Math.round(q * ny / mY);
      for (let i = 0; i < nx; i++) L.push(...P(i * (ny + 1) + j), ...P((i + 1) * (ny + 1) + j));
    }
    o.lines.geometry.dispose();
    o.lines.geometry = new THREE.BufferGeometry();
    o.lines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(L, 3));
    o.lines.material.color.set(s.lineColor ?? 0x262626);
    o.lines.material.opacity = s.lineOpacity ?? 0.42;
    o.lines.visible = s.mesh !== false;
    this.dirty = true;
  }

  // mappa di livello a fasce sul fondo del riquadro, come la ContourPlot proiettata nelle Demonstrations
  floorMap(id, s) {
    const res = s.res || 360;
    let o = this.objs[id];
    if (!o) {
      const c = document.createElement('canvas');
      c.width = c.height = res;
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = 4;
      const [bx, by, bz] = this.B;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * bx, 2 * by), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      m.position.z = -bz + 0.002;
      m.renderOrder = -1;
      this.scene.add(m);
      o = this.objs[id] = { m, c, tex };
    }
    const { x: X, y: Y } = this.range, ctx = o.c.getContext('2d'), img = ctx.createImageData(res, res), d = img.data;
    const B = s.bands || 12, band = new Int16Array(res * res);
    for (let py = 0; py < res; py++) for (let px = 0; px < res; px++) {
      const x = X[0] + (px + 0.5) / res * (X[1] - X[0]), y = Y[1] - (py + 0.5) / res * (Y[1] - Y[0]), k = py * res + px;
      if (s.inside && !s.inside(x, y)) { band[k] = -1; continue; }
      const t = (s.f(x, y) - s.lo) / (s.hi - s.lo);
      band[k] = Math.max(0, Math.min(B - 1, Math.floor(t * B)));
    }
    for (let k = 0; k < res * res; k++) {
      const b = band[k], i = 4 * k;
      if (b < 0) { d[i + 3] = 0; continue; }
      const c = s.cmap((b + 0.5) / B);
      const px = k % res;
      const edge = (px < res - 1 && band[k + 1] >= 0 && band[k + 1] !== b) || (k + res < res * res && band[k + res] >= 0 && band[k + res] !== b);
      const sh = edge ? 0.74 : 1;
      d[i] = c[0] * 255 * sh; d[i + 1] = c[1] * 255 * sh; d[i + 2] = c[2] * 255 * sh; d[i + 3] = s.alpha ?? 240;
    }
    ctx.putImageData(img, 0, 0);
    o.tex.needsUpdate = true;
    o.m.visible = s.show !== false;
    this.dirty = true;
  }

  mat(color, glow = 0.35) {
    const c = new THREE.Color(color);
    return new THREE.MeshPhongMaterial({ color: c, emissive: c.clone().multiplyScalar(glow), shininess: 60, specular: new THREE.Color(0.3, 0.3, 0.3) });
  }

  // ghost: opacità di un'immagine tenue della sfera che resta visibile quando una superficie la nasconde
  sphere(id, p, { r = 0.035, color = '#c62828', lift = true, glow = 0.35, opacity = 1, ghost = 0, ghostOrder = 20 } = {}) {
    let o = this.objs[id];
    if (!o) {
      o = this.objs[id] = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), this.mat(color, glow));
      this.scene.add(o);
    }
    o.material.color.set(color);
    o.material.emissive.set(color).multiplyScalar(glow);
    if (o.material.transparent !== (opacity < 1)) { o.material.transparent = opacity < 1; o.material.needsUpdate = true; }
    o.material.opacity = opacity;
    if (ghost > 0 && !o.userData.ghost) {
      const gm = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false }));
      o.add(gm);
      o.userData.ghost = gm;
    }
    if (o.userData.ghost) {
      o.userData.ghost.renderOrder = ghostOrder;
      o.userData.ghost.material.color.set(color);
      o.userData.ghost.material.opacity = ghost * opacity;
      o.userData.ghost.visible = ghost * opacity > 0.01;
    }
    o.scale.setScalar(r);
    const w = this.W(...p);
    if (lift) w.z += r * 0.8;
    o.position.copy(w);
    o.visible = opacity > 0.01;
    this.dirty = true;
    return o;
  }

  // gruppo di sferette (punti equivalenti, tracce): pts in coordinate dei dati; opacity: numero o elenco, una per punto
  dots(id, pts, { r = 0.016, color = '#c62828', opacity = 1, lift = true, glow = 0.3 } = {}) {
    let o = this.objs[id];
    if (!o) {
      o = this.objs[id] = new THREE.Group();
      o.userData.geo = new THREE.SphereGeometry(1, 16, 10);
      this.scene.add(o);
    }
    while (o.children.length < pts.length) {
      const m = this.mat(color, glow);
      m.transparent = true;
      o.add(new THREE.Mesh(o.userData.geo, m));
    }
    o.children.forEach((c, i) => {
      const a = i < pts.length ? (Array.isArray(opacity) ? opacity[i] : opacity) : 0;
      c.visible = a > 0.01;
      if (!c.visible) return;
      c.material.color.set(color);
      c.material.emissive.set(color).multiplyScalar(glow);
      c.material.opacity = a;
      c.scale.setScalar(r);
      const w = this.W(...pts[i]);
      if (lift) w.z += r * 0.8;
      c.position.copy(w);
    });
    o.visible = true;
    this.dirty = true;
    return o;
  }

  // ruota un oggetto attorno all'asse verticale: vale per riquadri con x e y simmetrici e in ugual scala
  spin(id, a) {
    const o = this.objs[id];
    if (!o) return;
    (o.grp || o).rotation.z = a;
    this.dirty = true;
  }

  // tubo lungo una sequenza di punti (dati); head: lunghezza della punta di freccia (mondo); flat: senza ombreggiatura;
  // ghost: opacità di un'immagine tenue del tubo che resta visibile dove una superficie lo nasconde; opacity: opacità del tubo
  path(id, pts, { r = 0.012, color = '#d4a017', head = 0, lift = 0, glow = 0.35, flat = false, ghost = 0, opacity = 1 } = {}) {
    const old = this.objs[id];
    if (old) { this.scene.remove(old); old.traverse(c => c.geometry?.dispose()); }
    const grp = new THREE.Group();
    const v = pts.map(p => { const w = this.W(...p); w.z += lift; return w; });
    if (v.length >= 2) {
      const m = flat ? new THREE.MeshBasicMaterial({ color }) : this.mat(color, glow);     // flat: tinta piena, come una linea disegnata
      if (opacity < 1) { m.transparent = true; m.opacity = opacity; }
      const total = plen(v);
      const body = head ? truncate(v, Math.max(0.0001, total - head * 0.9)) : v;
      if (body.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(body);
        grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(16, body.length * 3), r, 12, false), m));
      }
      if (head) {
        const tip = v[v.length - 1];
        const base = truncate(v, Math.max(0, total - head)).pop();
        const dir = tip.clone().sub(base).normalize();
        const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 2.8, head, 18), m);
        cone.position.copy(base.clone().add(dir.clone().multiplyScalar(head / 2)));
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        grp.add(cone);
      }
      if (ghost > 0) {
        const gmat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: ghost * opacity, depthTest: false, depthWrite: false });
        for (const c of [...grp.children]) {
          const gm = new THREE.Mesh(c.geometry, gmat);
          gm.position.copy(c.position);
          gm.quaternion.copy(c.quaternion);
          gm.renderOrder = 19;
          grp.add(gm);
        }
      }
    }
    grp.visible = opacity > 0.01;
    grp.userData.opacity = opacity;
    grp.userData.ghost = ghost;
    this.scene.add(grp);
    this.objs[id] = grp;
    this.dirty = true;
    return grp;
  }

  // cambia l'opacità di un tubo già costruito, senza rifarne la geometria
  fade(id, a) {
    const o = this.objs[id];
    if (!o || !o.isGroup || o.userData.opacity === a) return;
    o.userData.opacity = a;
    o.visible = a > 0.01;
    o.traverse(c => {
      if (!c.material) return;
      const g = c.material.depthTest === false;                       // l'immagine tenue
      c.material.transparent = g || a < 1;
      c.material.opacity = g ? (o.userData.ghost || 0) * a : a;
      c.material.needsUpdate = true;
    });
    this.dirty = true;
  }

  show(id, v) {
    const o = this.objs[id];
    if (!o) return;
    const t = o.grp || o.m || o;
    if (t.visible !== v) { t.visible = v; this.dirty = true; }
  }

  project(w) {
    const v = w.clone().project(this.cam);
    return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z];
  }

  drawAxes(ctx) {
    const [bx, by, bz] = this.B, rg = this.range, ax = this.o.axes || {};
    const P = (a, b, c) => this.project(new THREE.Vector3(a, b, c));
    const C = P(0, 0, 0);
    const pick = (cands, key) => cands.reduce((a, b) => (key(b) > key(a) ? b : a));
    const xe = pick([-1, 1].map(s => ({ s, M: P(0, s * by, -bz) })), e => e.M[1]);
    const ye = pick([-1, 1].map(s => ({ s, M: P(s * bx, 0, -bz) })), e => e.M[1]);
    const ze = pick([[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => ({ a, b, M: P(a * bx, b * by, 0) })), e => -e.M[0]);
    const out = (M, horiz) => {
      let dx = M[0] - C[0], dy = horiz ? 0 : M[1] - C[1];
      if (horiz) dx = Math.sign(dx) || -1;
      const L = Math.hypot(dx, dy) || 1;
      return [dx / L, dy / L];
    };
    const axis = (key, edgePt, M, dir, label, n) => {
      const R = rg[key], t = niceTicks(Math.min(R[0], R[1]), Math.max(R[0], R[1]), n);     // l'intervallo può essere rovesciato
      const e0 = this.project(edgePt(-1)), e1 = this.project(edgePt(1));
      const showNums = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) > 17 * t.vals.length;
      ctx.strokeStyle = '#5a5a5a';
      ctx.lineWidth = 1;
      ctx.fillStyle = '#404040';
      ctx.font = `400 11.5px ${FONTS.sans}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const v of t.vals) {
        const u = (v - R[0]) / (R[1] - R[0]) * 2 - 1;
        const p = this.project(edgePt(u));
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(p[0] + dir[0] * 5, p[1] + dir[1] * 5);
        ctx.stroke();
        if (showNums) ctx.fillText(fmtTick(v, t), p[0] + dir[0] * 15, p[1] + dir[1] * 13);
      }
      if (label) drawRich(ctx, tr(label), M[0] + dir[0] * 36, M[1] + dir[1] * 32, { align: 'center', mid: true, size: 13, msize: 16, color: '#222' });
    };
    axis('x', u => new THREE.Vector3(u * bx, xe.s * by, -bz), xe.M, out(xe.M), ax.x, 5);
    axis('y', u => new THREE.Vector3(ye.s * bx, u * by, -bz), ye.M, out(ye.M), ax.y, 5);
    axis('z', u => new THREE.Vector3(ze.a * bx, ze.b * by, u * bz), ze.M, out(ze.M, true), ax.z, 4);
  }

  drawOverlay(ctx, scale, clear) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (clear) ctx.clearRect(0, 0, this.w, this.h);
    if (this.under) this.under(ctx, this);            // disegni della figura sotto gli assi e le scritte
    this.drawAxes(ctx);
    for (const L of this.labels) {
      if ((typeof L.show === 'function' ? L.show(this) : L.show) === false) continue;     // show: valore o funzione della vista
      const pp = typeof L.p === 'function' ? L.p(this) : L.p;
      const [x, y, z] = this.project(this.W(...pp));
      if (z > 1) continue;
      let dx = L.dx || 0, dy = L.dy || 0, align = L.align || 'left';
      if (L.away) {
        const a = this.project(this.W(...(typeof L.away === 'function' ? L.away(this) : L.away)));
        let ux = x - a[0], uy = y - a[1];
        const n = Math.hypot(ux, uy);
        if (n < 2) { ux = 0.7; uy = -0.7; } else { ux /= n; uy /= n; }
        const dist = L.dist || 15;
        dx = ux * dist;
        dy = uy * dist * 0.8;
        align = ux < -0.38 ? 'right' : ux > 0.38 ? 'left' : 'center';
      }
      const o = { mid: true, size: L.size || (this.w < 520 ? 11.5 : 12.5), color: L.color || '#333', halo: 4, italic: L.italic, weight: L.weight };
      const txt = tr(L.text), tw = measureRich(ctx, txt, o);
      let x0 = x + dx - (align === 'center' ? tw / 2 : align === 'right' ? tw : 0);
      x0 = Math.max(4, Math.min(this.w - 4 - tw, x0));
      drawRich(ctx, txt, x0, y + dy, { ...o, align: 'left' });
    }
    if (this.over) this.over(ctx, this);              // disegni della figura sopra le scritte
  }

  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.w = w;
    this.h = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.ov.width = Math.round(w * this.dpr);
    this.ov.height = Math.round(h * this.dpr);
    this.octx = this.ov.getContext('2d');
    const a = w / h, k = 1 + 96 / w;
    const t = Math.tan(THREE.MathUtils.degToRad(this.o.fov) / 2) * k;
    this.cam.aspect = a;
    this.cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(a >= 1 ? t : t / a));
    this.cam.updateProjectionMatrix();
    this.dirty = true;
  }

  tick() {
    requestAnimationFrame(this.tick);
    if (this.fly) {
      const f = this.fly, u = Math.min(1, (performance.now() - f.t0) / f.dur), e = u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2;
      const dir = f.from.clone().lerp(f.to, e).normalize();
      this.cam.position.copy(this.ctrl.target).add(dir.multiplyScalar(f.d));
      this.dirty = true;
      if (u >= 1) this.fly = null;
    }
    this.ctrl.autoRotate = this.auto;
    const moved = this.ctrl.update();
    if (this.dirty || moved || this.auto) {
      this.renderer.render(this.scene, this.cam);
      if (this.octx) this.drawOverlay(this.octx, this.dpr, true);
      this.dirty = false;
    }
  }

  exportPNG(scale = 3) {
    const { w, h } = this, prev = this.dpr;
    this.renderer.setPixelRatio(scale);
    this.renderer.setSize(w, h, false);
    this.renderer.render(this.scene, this.cam);
    const out = document.createElement('canvas');
    out.width = Math.round(w * scale);
    out.height = Math.round(h * scale);
    const ctx = out.getContext('2d');
    ctx.drawImage(this.renderer.domElement, 0, 0, out.width, out.height);
    this.drawOverlay(ctx, scale, false);
    this.renderer.setPixelRatio(prev);
    this.renderer.setSize(w, h, false);
    this.dirty = true;
    return out;
  }
}
