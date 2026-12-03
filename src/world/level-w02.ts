// Mundo 2 — Cidade Morta: avenida vazia, estação abandonada, telhados, arquivo e o cruzamento do SENTINELA (GDD §8.3).
// Construído na mesma cena/física que o Mundo 1, deslocado em X (W2_OFF) para não haver sobreposição.
import * as THREE from 'three';
import type { Physics } from '../engine/physics';
import { LevelBuilder, NavGrid, boxGeo } from './builder';
import { Gate, Conveyor, Column } from './dynamic';
import { rng } from '../core/math';
import type { Level, Interactable, InteractKind, Trigger, SpawnDef, Sector, TerminalDef } from './level-w01';

export const W2_OFF = 1000;
const X = (x: number) => x + W2_OFF;

function cv(w: number, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; }
function T(c: HTMLCanvasElement, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
function noise(ctx: CanvasRenderingContext2D, w: number, h: number, a: number, seed: number) {
  const id = ctx.getImageData(0, 0, w, h); const r = rng(seed);
  for (let i = 0; i < id.data.length; i += 4) { const n = (r() - 0.5) * a; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; }
  ctx.putImageData(id, 0, 0);
}

function makeTex() {
  // asfalto escuro com rachaduras e manchas
  const [ac, a] = cv(512); a.fillStyle = '#3a3d42'; a.fillRect(0, 0, 512, 512);
  const R = rng(81);
  for (let i = 0; i < 70; i++) { a.fillStyle = `rgba(${R() > 0.5 ? 20 : 90},${R() > 0.5 ? 22 : 92},${R() > 0.5 ? 26 : 96},0.18)`; a.beginPath(); a.arc(R() * 512, R() * 512, 8 + R() * 40, 0, 7); a.fill(); }
  a.strokeStyle = 'rgba(15,15,18,0.7)'; a.lineWidth = 1.6;
  for (let k = 0; k < 7; k++) { a.beginPath(); let x = R() * 512, y = R() * 512; a.moveTo(x, y); for (let i = 0; i < 9; i++) { x += (R() - 0.5) * 60; y += (R() - 0.5) * 60; a.lineTo(x, y); } a.stroke(); }
  noise(a, 512, 512, 30, 82);
  const asphalt = T(ac);
  // calçada de lajes
  const [sc, s] = cv(256); s.fillStyle = '#7c7a74'; s.fillRect(0, 0, 256, 256);
  s.strokeStyle = 'rgba(30,28,26,0.7)'; s.lineWidth = 3; for (let i = 0; i <= 4; i++) { s.beginPath(); s.moveTo(i * 64, 0); s.lineTo(i * 64, 256); s.stroke(); s.beginPath(); s.moveTo(0, i * 64); s.lineTo(256, i * 64); s.stroke(); }
  noise(s, 256, 256, 28, 83);
  const slab = T(sc);
  // fachadas: parede + janelas; mapa emissivo com janelas acesas âmbar
  const facades: { map: THREE.Texture; em: THREE.Texture }[] = [];
  const wallCols = ['#59616b', '#6b5f55', '#4d5963', '#5f6670'];
  for (let v = 0; v < 4; v++) {
    const [fc, f] = cv(256); const [ec, e] = cv(256);
    f.fillStyle = wallCols[v]; f.fillRect(0, 0, 256, 256); e.fillStyle = '#000'; e.fillRect(0, 0, 256, 256);
    const rr = rng(90 + v);
    for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(0,0,0,${0.04 + rr() * 0.08})`; f.fillRect(rr() * 256, 0, 6 + rr() * 30, 256); }
    for (let cx = 0; cx < 3; cx++) for (let cy = 0; cy < 3; cy++) {
      const x = 14 + cx * 80, y = 18 + cy * 80;
      f.fillStyle = '#10161c'; f.fillRect(x, y, 52, 60); f.fillStyle = 'rgba(160,190,210,0.12)'; f.fillRect(x + 3, y + 3, 20, 54);
      f.fillStyle = 'rgba(210,205,195,0.5)'; f.fillRect(x - 3, y + 60, 58, 5);
      if (rr() < 0.2) { e.fillStyle = rr() > 0.4 ? '#ffb04a' : '#7fe8ff'; e.fillRect(x + 2, y + 2, 48, 56); f.fillStyle = 'rgba(0,0,0,0.0)'; }
    }
    noise(f, 256, 256, 22, 100 + v);
    facades.push({ map: T(fc), em: T(ec) });
  }
  // faixas e marcas de rua (alpha)
  const [lc, l] = cv(64, 128); l.fillStyle = '#e8e4d0'; l.fillRect(0, 0, 64, 128); noise(l, 64, 128, 40, 110);
  const paint = T(lc);
  // setas do trilho magnético
  const [mc, m] = cv(128); m.fillStyle = '#0d1a22'; m.fillRect(0, 0, 128, 128); m.strokeStyle = '#39f0ff'; m.lineWidth = 8; m.lineJoin = 'round';
  for (let i = 0; i < 2; i++) { m.beginPath(); m.moveTo(24, 20 + i * 64); m.lineTo(64, 56 + i * 64 - 20); m.lineTo(104, 20 + i * 64); m.stroke(); }
  const mag = T(mc);
  // céu de crepúsculo
  const [kc, k] = cv(16, 256); const g = k.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#0b1624'); g.addColorStop(0.45, '#233a4c'); g.addColorStop(0.62, '#7a6a5e'); g.addColorStop(0.72, '#c9824a'); g.addColorStop(1, '#2a1c18');
  k.fillStyle = g; k.fillRect(0, 0, 16, 256);
  const sky = T(kc); sky.wrapS = sky.wrapT = THREE.ClampToEdgeWrapping;
  return { asphalt, slab, facades, paint, mag, sky };
}

export function buildW02(scene: THREE.Scene, physics: Physics, quality: { propDensity: number; shadows: boolean; shadowSize: number; drawDistance: number }): Level {
  const before = new Set(scene.children);
  const tx = makeTex();
  const M = (name: string, o: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; return m; };
  const mats = {
    asphalt: M('asphalt', { map: tx.asphalt, roughness: 0.95, metalness: 0.05 }),
    slab: M('w2slab', { map: tx.slab, roughness: 0.9, metalness: 0.05 }),
    concrete: M('w2concrete', { map: tx.slab, roughness: 0.92, metalness: 0.02, color: 0xb0aca4 }),
    paint: M('w2paint', { map: tx.paint, roughness: 0.8, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 }),
    yellowLine: M('w2yellow', { color: 0xd9a21b, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }),
    facades: tx.facades.map((f, i) => M('facade' + i, { map: f.map, emissiveMap: f.em, emissive: 0xffffff, emissiveIntensity: 1.3, roughness: 0.85, metalness: 0.1 })),
    roof: M('w2roof', { color: 0x3b3f44, roughness: 0.95, metalness: 0.1 }),
    steel: M('w2steel', { color: 0x6f767e, roughness: 0.42, metalness: 0.85 }),
    dark: M('w2dark', { color: 0x2a2d31, roughness: 0.6, metalness: 0.6 }),
    rubber: M('w2rubber', { color: 0x1c1d1f, roughness: 0.95, metalness: 0 }),
    hazard: M('w2hazard', { color: 0xd9a21b, roughness: 0.6, metalness: 0.2 }),
    amber: M('w2amber', { color: 0xffa62b, emissive: 0xffa62b, emissiveIntensity: 2.2, roughness: 0.3 }),
    teal: M('w2teal', { color: 0x39f0ff, emissive: 0x39f0ff, emissiveIntensity: 2.4, roughness: 0.3 }),
    red: M('w2red', { color: 0xff3b2f, emissive: 0xff3b2f, emissiveIntensity: 2.4, roughness: 0.3 }),
    green: M('w2green', { color: 0x40ff7a, emissive: 0x40ff7a, emissiveIntensity: 2.0, roughness: 0.3 }),
    glass: M('w2glass', { color: 0x10202a, roughness: 0.1, metalness: 0.5, emissive: 0x0a3040, emissiveIntensity: 0.6 }),
    bluePaint: M('w2blue', { color: 0x2f4f66, roughness: 0.65, metalness: 0.35 }),
    car: [0x7a2a24, 0x2c4b63, 0x6b6f73, 0x8b7a3a, 0x3d5a45].map((c, i) => M('car' + i, { color: c, roughness: 0.55, metalness: 0.45 })),
    train: M('w2train', { color: 0x9a9890, roughness: 0.5, metalness: 0.5 }),
    trainStripe: M('w2trainstripe', { color: 0xd9a21b, roughness: 0.5, metalness: 0.3 }),
    mag: M('w2mag', { map: tx.mag, emissiveMap: tx.mag, emissive: 0xffffff, emissiveIntensity: 1.2, roughness: 0.5 }),
    violet: M('w2violet', { color: 0x5b3b6e, roughness: 0.6, metalness: 0.4 }),
  };
  const B = new LevelBuilder(physics);
  const R = rng(2020);
  const interactables: Interactable[] = [];
  const triggers: Trigger[] = [];
  const markers = new Map<string, THREE.Vector3>();
  const animated: Level['animated'] = [];
  const lights: THREE.PointLight[] = [];
  const props = new THREE.Group(); scene.add(props);
  const terminals: TerminalDef[] = [];
  const gates = new Map<string, Gate>();

  // ---------------- céu, névoa, luz ----------------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 24, 12), new THREE.MeshBasicMaterial({ map: tx.sky, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10; sky.name = 'sky2'; scene.add(sky);
  animated.push({ obj: sky, fn: (o) => { const cam = (scene as any).userData.camPos as THREE.Vector3 | undefined; if (cam) o.position.set(cam.x, 0, cam.z); } });
  const moon = new THREE.Mesh(new THREE.CircleGeometry(12, 32), new THREE.MeshBasicMaterial({ color: 0xcfe0ff, fog: false, transparent: true, opacity: 0.85 }));
  moon.position.set(120, 150, 240); moon.lookAt(0, 0, 0); sky.add(moon);
  const hemi = new THREE.HemisphereLight(0x7f9bc0, 0x3a2d28, 0.75); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xaec4ff, 1.9);
  sun.castShadow = quality.shadows; sun.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);
  const sc = sun.shadow.camera; sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 150;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; sun.position.set(X(-20), 45, 30);
  scene.add(sun); scene.add(sun.target);

  // ---------------- chão ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 760), mats.asphalt);
  ground.rotation.x = -Math.PI / 2; ground.position.set(X(0), 0, 270); ground.receiveShadow = true;
  (mats.asphalt.map as THREE.Texture).repeat.set(240 / 6, 760 / 6);
  scene.add(ground);
  physics.addGround(X(0), 270, 240, 760);

  // ---------------- primitivas ----------------
  const bx = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material, o: { rotY?: number; collide?: boolean; nav?: boolean; uv?: number; shadow?: boolean } = {}) => B.box(X(x), y, z, w, h, d, mat, o);
  const gx = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rotY = 0, rotX = 0, shadow = true) => B.addGeo(geo, mat, { x: X(x), y, z }, rotY, rotX, 1, shadow);
  /** prédio: caixa com fachada e topo; base de x0..x1, z0..z1, altura h */
  const building = (x0: number, x1: number, z0: number, z1: number, h: number, v = 0) => {
    const w = x1 - x0, d = z1 - z0;
    bx((x0 + x1) / 2, h / 2, (z0 + z1) / 2, w, h, d, mats.facades[v % 4], { uv: 1 / 7 });
    gx(boxGeo(w + 0.5, 0.35, d + 0.5, 1), mats.dark, (x0 + x1) / 2, h + 0.17, (z0 + z1) / 2);
    // caixas de ar-condicionado no topo
    const n = Math.floor((w * d) / 120);
    for (let i = 0; i < n; i++) gx(boxGeo(1.4 + R(), 0.9, 1.2 + R(), 1), mats.steel, x0 + 2 + R() * (w - 4), h + 0.8, z0 + 2 + R() * (d - 4), R() * 3);
  };
  const barrier = (x: number, z: number, rotY = 0) => { bx(x, 0.45, z, 2.4, 0.9, 0.6, mats.concrete, { rotY, uv: 0.5 }); gx(boxGeo(2.42, 0.12, 0.62, 1), mats.hazard, x, 0.9, z, rotY, 0, false); };
  const car = (x: number, z: number, rotY: number, ci = Math.floor(R() * 5)) => {
    const c = mats.car[ci % mats.car.length];
    B.box(X(x), 0.55, z, 1.9, 0.7, 4.3, c, { rotY, nav: true });
    const co = Math.cos(rotY), si = Math.sin(rotY);
    gx(boxGeo(1.6, 0.6, 2.2, 1), mats.glass, x + si * -0.2, 1.2, z + co * -0.2, rotY);
    B.colliders.push(physics.addBox(X(x), 1.2, z, 0.8, 0.3, 1.1, rotY));
    for (const dz of [-1.4, 1.4]) for (const dxx of [-0.95, 0.95]) gx(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 10), mats.rubber, x + co * dxx + si * dz, 0.36, z - si * dxx + co * dz, rotY, 0, false);
    gx(boxGeo(0.3, 0.12, 0.05, 1), mats.red, x + si * -2.18, 0.7, z + co * -2.18, rotY, 0, false);
  };
  const lampSpots: THREE.Vector3[] = [];
  const lamp = (x: number, z: number, real = false, side = 1) => {
    const arm = side * 1.2;
    gx(new THREE.CylinderGeometry(0.1, 0.13, 7, 8), mats.dark, x, 3.5, z);
    gx(boxGeo(1.5, 0.12, 0.2, 1), mats.dark, x + arm * 0.5, 6.95, z);
    gx(boxGeo(0.7, 0.12, 0.4, 1), mats.amber, x + arm, 6.85, z, 0, 0, false);
    B.colliders.push(physics.addCylinder(X(x), 3.5, z, 3.5, 0.15)); B.addObstacle(X(x), 3.5, z, 0.3, 7, 0.3);
    if (real && lights.length < 9) { const l = new THREE.PointLight(0xffb060, 11, 17, 2); l.position.set(X(x + arm), 6.2, z); scene.add(l); lights.push(l); }
    lampSpots.push(new THREE.Vector3(X(x + arm), 6.5, z));
  };
  const trafficLight = (x: number, z: number, rotY = 0) => {
    gx(new THREE.CylinderGeometry(0.1, 0.12, 6, 8), mats.dark, x, 3, z);
    gx(boxGeo(0.5, 1.5, 0.4, 1), mats.dark, x, 6.1, z, rotY);
    const s = Math.sin(rotY), c = Math.cos(rotY);
    gx(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 10), mats.red, x + s * 0.22, 6.6, z + c * 0.22, rotY, Math.PI / 2, false);
    B.colliders.push(physics.addCylinder(X(x), 3, z, 3, 0.14));
  };
  const crate = (x: number, z: number, w: number, h: number, d: number, y0 = 0, mat: THREE.Material = mats.dark) => { bx(x, y0 + h / 2, z, w, h, d, mat, { uv: 0.6 }); };
  const wallZ = (x: number, z0: number, z1: number, h = 12, v = 1) => building(x - 1, x + 1, z0, z1, h, v);
  const wallX = (x0: number, x1: number, z: number, h = 12, v = 2) => building(x0, x1, z - 1, z + 1, h, v);
  /** rampa entre dois pontos (x0,z0,y0) -> (x1,z1,y1) com largura w; sobe/desce em qualquer direção horizontal */
  const ramp = (x0: number, z0: number, y0: number, x1: number, z1: number, y1: number, w: number, mat: THREE.Material = mats.steel) => {
    const dx = x1 - x0, dz = z1 - z0, dy = y1 - y0, Lh = Math.hypot(dx, dz), L = Math.hypot(Lh, dy), ang = Math.atan2(dy, Lh), yaw = Math.atan2(dx, dz);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, cy = (y0 + y1) / 2 - 0.12 * Math.cos(ang);
    gx(boxGeo(w, 0.25, L, 0.5), mat, cx, cy, cz, yaw, -ang);
    B.colliders.push(physics.addRamp(X(cx), cy, cz, w / 2, 0.125, L / 2, yaw, -ang));
    const sx = Math.cos(yaw), sz = -Math.sin(yaw);
    for (const sgn of [-1, 1]) gx(boxGeo(0.1, 1.0, L, 1), mats.hazard, cx + sx * sgn * (w / 2 - 0.05), cy + 0.62, cz + sz * sgn * (w / 2 - 0.05), yaw, -ang, false);
  };
  const platform = (x0: number, x1: number, z0: number, z1: number, top: number, v = 0) => building(x0, x1, z0, z1, top, v);
  /** verga: caixa suspensa (vão livre abaixo de y0) */
  const lintel = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, v = 0) => bx((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, mats.facades[v % 4], { uv: 1 / 7 });

  const interact = (id: string, kind: InteractKind, x: number, y: number, z: number, label: string, obj?: THREE.Object3D, data?: any, hidden = false) => {
    const it: Interactable = { id, kind, pos: new THREE.Vector3(X(x), y, z), label, obj, used: false, radius: 2.4, data, hidden };
    interactables.push(it); markers.set(id, it.pos); return it;
  };
  const trigger = (id: string, x: number, y: number, z: number, w: number, h: number, d: number) => { triggers.push({ id, box: { minX: X(x) - w / 2, maxX: X(x) + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2 }, inside: false }); markers.set(id, new THREE.Vector3(X(x), y, z)); };
  const addGate = (id: string, x: number, z: number, w: number, h: number, rotY = 0) => { const g = new Gate(id, physics, X(x), z, w, h, { door: mats.steel, frame: mats.dark, light: mats.red }, rotY); scene.add(g.group); gates.set(id, g); return g; };

  const terminalObj = (x: number, z: number, rotY: number, bench: boolean) => {
    const g = new THREE.Group(); g.position.set(X(x), 0, z); g.rotation.y = rotY;
    const base = new THREE.Mesh(boxGeo(1.0, 1.1, 0.7, 1), mats.bluePaint); base.position.y = 0.55; g.add(base);
    const scr = new THREE.Mesh(boxGeo(0.8, 0.55, 0.08, 1), mats.glass); scr.position.set(0, 1.45, 0.05); scr.rotation.x = -0.25; g.add(scr);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.04), mats.teal); led.position.set(0, 1.12, 0.36); g.add(led);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), mats.dark); ant.position.set(0.4, 2.0, -0.2); g.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mats.teal); tip.position.set(0.4, 2.6, -0.2); g.add(tip);
    if (bench) {
      const t = new THREE.Mesh(boxGeo(2.6, 0.12, 1.1, 1), mats.steel); t.position.set(-2.0, 0.95, 0); g.add(t);
      for (const dx of [-3.1, -0.9]) { const l = new THREE.Mesh(boxGeo(0.12, 0.9, 1.0, 1), mats.dark); l.position.set(dx, 0.45, 0); g.add(l); }
      const arm = new THREE.Mesh(boxGeo(0.15, 2.4, 0.15, 1), mats.hazard); arm.position.set(-2.0, 2.1, -0.5); g.add(arm);
      const arm2 = new THREE.Mesh(boxGeo(1.4, 0.15, 0.15, 1), mats.hazard); arm2.position.set(-1.4, 3.25, -0.5); g.add(arm2);
      physics.addBox(X(x) - 2 * Math.cos(rotY), 0.5, z + 2 * Math.sin(rotY), 1.3, 0.5, 0.55, rotY);
    }
    physics.addBox(X(x), 0.55, z, 0.5, 0.55, 0.35, rotY);
    B.addObstacle(X(x), 0.55, z, 1.2, 1.1, 1.2);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    props.add(g);
    animated.push({ obj: tip, fn: (o, t) => { (o as THREE.Mesh).scale.setScalar(1 + Math.sin(t * 4) * 0.25); } });
    return g;
  };
  const addTerminal = (id: string, name: string, x: number, z: number, rotY: number, workshop: TerminalDef['workshop'], sector: string, bench = false) => {
    const obj = terminalObj(x, z, rotY, bench);
    const fx = Math.sin(rotY), fz = Math.cos(rotY);
    terminals.push({ id, name, pos: new THREE.Vector3(X(x), 0, z), respawn: new THREE.Vector3(X(x) + fx * 2.2, 0.1, z + fz * 2.2), workshop, sector });
    interact(id, 'terminal', x, 1.0, z, workshop === 'none' ? 'Terminal' : workshop === 'field' ? 'Bancada de campo' : 'Oficina', obj).radius = 2.8;
  };
  const crateObj = (x: number, z: number, rotY: number, hidden: boolean) => {
    const g = new THREE.Group(); g.position.set(X(x), 0, z); g.rotation.y = rotY;
    const b = new THREE.Mesh(boxGeo(1.3, 0.7, 0.8, 1), mats.violet); b.position.y = 0.35; g.add(b);
    const lid = new THREE.Mesh(boxGeo(1.34, 0.12, 0.84, 1), mats.dark); lid.position.set(0, 0.76, 0); lid.name = 'lid'; g.add(lid);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.02), mats.teal); strip.position.set(0, 0.5, 0.41); strip.name = 'strip'; g.add(strip);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    physics.addBox(X(x), 0.4, z, 0.65, 0.4, 0.4, rotY);
    g.visible = !hidden; props.add(g); return g;
  };
  const memoryObj = (x: number, y: number, z: number) => {
    const g = new THREE.Group(); g.position.set(X(x), y, z);
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.teal); m.position.y = 1.0; g.add(m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.02, 6, 24), mats.teal); ring.position.y = 1.0; ring.rotation.x = Math.PI / 2; g.add(ring);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.3, 10), mats.dark); base.position.y = 0.15; g.add(base);
    props.add(g);
    animated.push({ obj: g, fn: (o, t) => { o.children[0].rotation.y = t * 1.5; o.children[0].position.y = 1.0 + Math.sin(t * 2) * 0.08; o.children[1].rotation.z = t; } });
    return g;
  };
  /** objeto de interação genérico: caixa de painel com LED (nome ‘led’ muda de cor ao usar) */
  const panelObj = (x: number, y: number, z: number, rotY: number, color: THREE.MeshStandardMaterial, hidden = false, tall = false) => {
    const g = new THREE.Group(); g.position.set(X(x), y, z); g.rotation.y = rotY;
    const b = new THREE.Mesh(boxGeo(0.9, tall ? 1.8 : 1.3, 0.5, 1), mats.dark); b.position.y = tall ? 0.9 : 0.65; g.add(b);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.04), color.clone()); led.name = 'led'; led.position.set(0, tall ? 1.4 : 1.0, 0.27); g.add(led);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 10), mats.hazard); knob.position.set(0, tall ? 0.9 : 0.5, 0.28); knob.rotation.x = Math.PI / 2; g.add(knob);
    physics.addBox(X(x), y + 0.65, z, 0.45, tall ? 0.9 : 0.65, 0.25, rotY);
    B.addObstacle(X(x), y + 0.65, z, 1.0, 1.3, 0.6, rotY);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    g.visible = !hidden; props.add(g); return g;
  };
  const beaconObj = (x: number, y: number, z: number) => { // transmissor oculto: visível só com o ECHO
    const g = new THREE.Group(); g.position.set(X(x), y, z);
    const m1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.6, 8), mats.dark); m1.position.y = 0.8; g.add(m1);
    const m2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.teal.clone()); m2.position.y = 1.7; m2.name = 'led'; g.add(m2);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 6, 24), mats.teal.clone()); ring.position.y = 1.7; ring.rotation.x = Math.PI / 2; g.add(ring);
    g.visible = false; props.add(g);
    animated.push({ obj: g, fn: (o, t) => { o.children[2].scale.setScalar(1 + (Math.sin(t * 3) * 0.5 + 0.5) * 0.7); } });
    return g;
  };

  // =====================================================================
  // SETOR A — Avenida Vazia (2-1)
  // =====================================================================
  // limites laterais e fundo
  // parede oeste com dois becos (z 40..48 caixa lacrada, z 53..60 transmissor) e parede leste contínua
  building(-60, -14, -16, 40, 20, 0); building(-60, -24, 40, 48, 20, 0); building(-60, -14, 48, 53, 20, 0); building(-60, -24, 53, 60, 20, 0); building(-60, -14, 60, 90, 20, 0);
  building(14, 60, -16, 90, 20, 1);
  building(-60, 60, -30, -16, 16, 2);
  // fachadas variadas na avenida (face interna alternada)
  for (let i = 0; i < 6; i++) { const z = 4 + i * 14; const wx = -24 - R() * 6, wz = z + 9 + R() * 3, wh = 22 + R() * 8; if (i < 2 || i > 4) building(wx, -14, z, wz, wh, i); building(14, 24 + R() * 6, z + 3, z + 11 + R() * 3, 20 + R() * 10, i + 1); }
  // faixas de pintura (centro amarelo duplo + tracejado) e calçadas
  for (let z = -10; z < 86; z += 4) { gx(boxGeo(0.25, 0.03, 2.2, 1), mats.paint, -4, 0.04, z, 0, 0, false); gx(boxGeo(0.25, 0.03, 2.2, 1), mats.paint, 4, 0.04, z, 0, 0, false); }
  gx(boxGeo(0.15, 0.03, 96, 1), mats.yellowLine, -0.2, 0.045, 38, 0, 0, false); gx(boxGeo(0.15, 0.03, 96, 1), mats.yellowLine, 0.2, 0.045, 38, 0, 0, false);
  for (const s of [-1, 1]) gx(boxGeo(2.6, 0.18, 100, 0.3), mats.slab, s * 12.8, 0.09, 38, 0, 0, false);
  for (const z of [22, 66]) for (let i = -5; i <= 5; i++) gx(boxGeo(0.7, 0.03, 3.4, 1), mats.paint, i * 1.1, 0.045, z, 0, 0, false);
  // postes
  for (let z = 0; z < 86; z += 16) { lamp(-11.5, z + 4, z === 16 || z === 64, 1); lamp(11.5, z + 12, z === 32 || z === 80, -1); }
  trafficLight(-9, 48, 0); trafficLight(9, 56, Math.PI);
  // carros abandonados (cobertura)
  const cars: [number, number, number][] = [[-7, 8, 0.1], [6, 14, -0.15], [-9, 24, 1.5], [2, 29, 0.4], [8, 38, Math.PI], [-6, 36, 0.05], [-3, 42, -0.3], [10, 46, 0.1], [-10, 62, Math.PI / 2 + 0.2], [5, 72, 0.2], [-8, 80, -0.1], [9, 8, 0.0]];
  for (const [x, z, r] of cars) car(x, z, r);
  // bloqueio de trânsito em z=52: barreiras com uma abertura central
  for (const x of [-10.5, -7.5, -4.5]) barrier(x, 52, 0.05); for (const x of [4.5, 7.5, 10.5]) barrier(x, 52, -0.05);
  bx(-6, 1.6, 54.5, 2.6, 3.2, 7, mats.car[2], { rotY: 0.1 }); // caminhão tombado à esquerda
  crate(8.5, 50, 1.6, 1.2, 1.6); crate(-2.8, 49.8, 1.0, 0.8, 1.0, 0, mats.hazard);
  // beco com caixa oculta (ECHO) à esquerda
  const cacheA = crateObj(-20.5, 45, 0.5, true);
  interact('cache_p13', 'cache', -20.5, 0, 45, 'Abrir caixa lacrada', cacheA, { scrap: 120, alloy: 1, itemId: 'P13' }, true).radius = 2.2;
  // terminais
  addTerminal('term_w2a', 'Cidade Morta — Acesso Norte', -8, -4, Math.PI / 2, 'full', 'A', true);
  addTerminal('term_transit', 'Terminal de Trânsito', 9, 76, -Math.PI / 2, 'full', 'A', true);
  markers.set('term_transit_bench', markers.get('term_transit')!);
  // memória 6 e sinal 1
  const mem6 = memoryObj(-9.8, 0, 10); interact('mem_m6', 'memory', -9.8, 0, 10, 'Ler diário', mem6, { memory: 'm6' });
  const sig1 = beaconObj(-20.5, 0, 56.5); interact('sig_1', 'ep2', -20.5, 0, 56.5, 'Sintonizar transmissor', sig1, { type: 'signal' }, true).radius = 2.6;
  trigger('r_block', 0, 1.5, 44, 26, 3, 3);
  trigger('r_arrive', 0, 1.5, 4, 26, 3, 4);

  // =====================================================================
  // SETOR B — Estação Abandonada (2-2)
  // =====================================================================
  // transição: pórtico da estação em z 86..96
  building(-60, -22, 86, 210, 18, 2); building(22, 60, 86, 210, 18, 3);
  building(-22, -6, 86, 94, 14, 1); building(6, 22, 86, 94, 14, 3); lintel(-6, 6, 86, 94, 5, 14, 0); // pórtico: vão de 12 × 5 m
  // piso da estação (lajes)
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(44, 110), mats.slab); hall.rotation.x = -Math.PI / 2; hall.position.set(X(0), 0.03, 150); hall.receiveShadow = true;
  (mats.slab.map as THREE.Texture).repeat.set(1, 1); scene.add(hall);
  hall.material = mats.slab.clone(); ((hall.material as THREE.MeshStandardMaterial).map = tx.slab.clone())!.repeat.set(44 / 5, 110 / 5); (hall.material as THREE.MeshStandardMaterial).map!.needsUpdate = true;
  // pilares e teto de vigas
  for (let z = 98; z < 200; z += 14) for (const x of [-16, 16]) { bx(x, 6, z, 1.4, 12, 1.4, mats.concrete, { uv: 0.4 }); gx(boxGeo(1.8, 0.4, 1.8, 1), mats.hazard, x, 0.2, z); }
  for (let z = 98; z < 200; z += 14) gx(boxGeo(36, 0.8, 1.2, 1), mats.dark, 0, 12.4, z);
  // lâmpadas fluorescentes de plataforma (piscando)
  for (let z = 104; z < 200; z += 28) { gx(boxGeo(5, 0.1, 0.4, 1), mats.teal, 0, 11.7, z, 0, 0, false); }
  { const l = new THREE.PointLight(0x7fe8ff, 12, 22, 2); l.position.set(X(0), 9, 112); scene.add(l); lights.push(l); const l2 = new THREE.PointLight(0x7fe8ff, 12, 22, 2); l2.position.set(X(0), 9, 150); scene.add(l2); lights.push(l2); const l3 = new THREE.PointLight(0xffb060, 10, 22, 2); l3.position.set(X(0), 9, 186); scene.add(l3); lights.push(l3); }
  animated.push({ obj: lights[lights.length - 2], fn: (o, t) => { (o as THREE.PointLight).intensity = 12 * (Math.sin(t * 17) > 0.8 ? 0.35 : 1); } });
  // fileiras de bancos e quiosques (cobertura)
  for (const z of [104, 124, 160]) for (const x of [-9, 9]) { crate(x, z, 2.8, 0.6, 0.8, 0, mats.steel); crate(x, z + 1.2, 2.8, 0.9, 0.2, 0.6, mats.dark); }
  bx(-12, 1.5, 132, 5, 3, 3, mats.bluePaint, { uv: 0.4 }); bx(12, 1.5, 114, 5, 3, 3, mats.bluePaint, { uv: 0.4 });
  // sala esquerda do disjuntor A (z 104..118)
  building(-22, -17.5, 100, 120, 6, 1); // parede interna da sala (fachada)
  const brkA = panelObj(-20.4, 0, 110, Math.PI / 2, mats.red, false, true);
  interact('brk_a', 'ep2', -20.4, 1.0, 110, 'Ligar disjuntor', brkA, { type: 'breaker' });
  // sala temporizada do disjuntor B (x 12..22, z 132..146), porta em (12,139)
  building(12, 22, 130, 132, 8, 2); building(12, 22, 146, 148, 8, 2); building(21, 22, 132, 146, 8, 3);
  addGate('door_t', 12, 139, 6, 3.4, Math.PI / 2);
  const brkB = panelObj(20.2, 0, 139, -Math.PI / 2, mats.red, false, true);
  interact('brk_b', 'ep2', 20.2, 1.0, 139, 'Ligar disjuntor', brkB, { type: 'breaker' });
  const btn = panelObj(7, 0, 128, Math.PI, mats.amber, false, false);
  interact('btn_t', 'ep2', 7, 1.0, 128, 'Acionar porta temporizada', btn, { type: 'button' });
  markers.set('door_t', new THREE.Vector3(X(12), 1, 139));
  // trilhos magnéticos: dois lances (a favor / contra)
  const magTex = (u: number) => { const t = tx.mag.clone(); t.needsUpdate = true; t.repeat.set(2, u); return t; };
  const convs: Conveyor[] = [];
  const addRail = (id: string, x0: number, x1: number, z0: number, z1: number, spd: number) => {
    const dir = Math.sign(spd);
    const t = magTex((z1 - z0) / 4); const m = mats.mag.clone(); m.map = t; m.emissiveMap = t;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(X((x0 + x1) / 2), 0.06, (z0 + z1) / 2); scene.add(mesh);
    const c = new Conveyor(id, X(x0), X(x1), z0, z1, 0, new THREE.Vector3(0, 0, spd), t); convs.push(c);
    animated.push({ obj: mesh, fn: (_o, tm) => { t.offset.y = -dir * tm * 0.9; } });
    for (const x of [x0, x1]) gx(boxGeo(0.3, 0.14, z1 - z0, 1), mats.steel, x, 0.07, (z0 + z1) / 2, 0, 0, false);
  };
  addRail('rail1', -3, 3, 150, 168, 3.5);      // a favor (empurra para o norte)
  addRail('rail2', -3, 3, 172, 186, -2.6);     // contra (empurra para o sul)
  gx(boxGeo(6, 0.06, 4, 1), mats.concrete, 0, 0.03, 170, 0, 0, false); // ilha entre os trilhos
  const brkC = panelObj(0, 0, 169.8, 0, mats.red, false, true);
  interact('brk_c', 'ep2', 0, 1.0, 169.8, 'Ligar disjuntor', brkC, { type: 'breaker' });
  // lados dos trilhos: cercas altas para o jogador não contornar
  for (const x of [-5, 5]) bx(x, 1.0, 171, 0.4, 2.0, 44, mats.steel, { uv: 0.5, nav: false });
  // comando do trem e o trem
  const trainCtl = panelObj(0, 0, 196.4, Math.PI, mats.green, false, true);
  interact('train_ctrl', 'ep2', 0, 1.0, 196.4, 'Religar trem de manutenção', trainCtl, { type: 'train' });
  const trainG = new THREE.Group(); trainG.position.set(X(13), 0, 178);
  const trainLamps: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(boxGeo(4, 3.6, 9, 0.4), mats.train); b.position.set(0, 2.4, i * 10); trainG.add(b);
    const st = new THREE.Mesh(boxGeo(4.05, 0.5, 9.05, 1), mats.trainStripe); st.position.set(0, 1.6, i * 10); trainG.add(st);
    const wn = new THREE.Mesh(boxGeo(4.1, 1.0, 7.5, 1), mats.glass); wn.position.set(0, 3.2, i * 10); trainG.add(wn);
    for (const dz of [-3, 3]) for (const dx of [-1.4, 1.4]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12), mats.dark); w.rotation.z = Math.PI / 2; w.position.set(dx, 0.5, i * 10 + dz); trainG.add(w); }
    const lm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 0.1), mats.red.clone()); lm.position.set(0, 2.9, i * 10 - 4.55); trainG.add(lm); trainLamps.push(lm.material as THREE.MeshStandardMaterial);
    B.colliders.push(physics.addBox(X(13), 2.4, 178 + i * 10, 2.0, 1.8, 4.6)); B.addObstacle(X(13), 2.4, 178 + i * 10, 4, 3.6, 9);
  }
  trainG.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  trainG.name = 'train'; scene.add(trainG); markers.set('train', new THREE.Vector3(X(13), 2, 190));
  const trainGlow = new THREE.PointLight(0xff5040, 0, 14, 2); trainGlow.position.set(X(13), 3.5, 190); scene.add(trainGlow);
  animated.push({ obj: trainG, fn: (o, t) => { const on = !!o.userData.on; for (const m of trainLamps) { const c = on ? 0x40ff7a : 0xff3b2f; m.color.setHex(c); m.emissive.setHex(c); m.emissiveIntensity = on ? 2.6 : 1.2 + Math.sin(t * 2) * 0.6; } trainGlow.intensity = on ? 7 : 0; trainGlow.color.setHex(on ? 0x40ff7a : 0xff5040); } });
  // cache e transmissor 2
  const sig2 = beaconObj(19.5, 0, 102); interact('sig_2', 'ep2', 19.5, 0, 102, 'Sintonizar transmissor', sig2, { type: 'signal' }, true).radius = 2.6;
  addTerminal('term_station', 'Estação — Plataforma 2', -10, 96.5, Math.PI / 2, 'field', 'B');
  trigger('r_station', 0, 1.5, 98, 40, 3, 3);

  // =====================================================================
  // SETOR C — Túnel e Telhados de Vigia (2-3)
  // =====================================================================
  building(-22, -10, 208, 212, 14, 2); building(10, 22, 208, 212, 14, 3);
  // túnel z 198..224: o trem fica parado dentro; abre depois (ver ep2). Paredes e teto
  bx(-8, 5, 211, 4, 10, 28, mats.concrete, { uv: 0.4 }); bx(8, 5, 211, 4, 10, 28, mats.concrete, { uv: 0.4 }); bx(0, 8.5, 211, 12, 3, 28, mats.concrete, { uv: 0.4 });
  addGate('gate_tunnel', 0, 199, 12, 5.0); // fecha o túnel até religar o trem
  for (let z = 202; z < 224; z += 7) gx(boxGeo(5, 0.15, 0.4, 1), mats.amber, 0, 6.9, z, 0, 0, false);
  { const l = new THREE.PointLight(0xffa040, 9, 18, 2); l.position.set(X(0), 6, 212); scene.add(l); lights.push(l); }
  addRail('rail3', -2.5, 2.5, 202, 226, 3);
  trigger('r_tunnel', 0, 1.5, 224, 12, 3, 3);
  // pátio de entrada dos telhados: z 224..238, escada de serviço
  building(-60, -34, 210, 380, 26, 0); building(34, 60, 210, 380, 26, 1);
  building(-34, -10, 224, 232, 12, 3); building(10, 34, 224, 232, 12, 2); // fachadas laterais do pátio
  crate(2, 233, 3, 1.2, 1.6, 0, mats.hazard); crate(6, 229, 2, 1.0, 2, 0, mats.steel);
  addTerminal('term_yard', 'Pátio dos Telhados', 5, 238, -Math.PI / 2, 'field', 'C');
  // telhados: [x0,x1,z0,z1,top] — vãos de 2,2 m e desníveis de até 0,5 m (salto do Z-01: 1,25 m)
  const roofs: [number, number, number, number, number][] = [
    [-12, 0, 248, 264, 8.0], [-6, 8, 266.2, 280, 8.4], [2, 16, 282.2, 296, 8.0], [-6, 10, 298.2, 308, 8.5], [-10, 2, 310.2, 322, 8.9], [-12, 4, 324.2, 342, 9.3],
  ];
  roofs.forEach((r, i) => { platform(r[0], r[1], r[2], r[3], r[4], i); });
  const cover = (x: number, z: number, top: number, w = 2.4, d = 1.2) => { bx(x, top + 0.6, z, w, 1.2, d, mats.steel, { uv: 0.5 }); };
  cover(-6, 254, 8.0); cover(1, 273, 8.4); cover(11, 290, 8.0); cover(2, 303, 8.5, 3, 1.2); cover(-5, 316, 8.9); cover(-4, 332, 9.3, 3, 1.4); cover(-9, 336, 9.3, 1.4, 3);
  // acesso: lance A (pátio -> patamar), patamar, lance B (patamar -> telhado 1)
  ramp(-6, 226, 0, -6, 234, 4.2, 4.4);
  bx(-6, 2.1, 236, 6, 4.2, 4, mats.concrete, { uv: 0.4 });
  ramp(-6, 238, 4.2, -6, 248, 8.0, 4.4);
  for (const x of [-8.6, -3.4]) { gx(boxGeo(0.2, 4.2, 0.2, 1), mats.hazard, x, 2.1, 238.1); }
  // descida do último telhado até a praça do arquivo
  ramp(-4, 342, 9.3, -4, 364, 0, 5.2);
  trigger('r_roof1', -6, 8.6, 254, 10, 3, 6);
  trigger('r_roof_top', -4, 9.8, 332, 14, 3, 4);
  trigger('r_roof_exit', -4, 1.5, 366, 12, 3, 3);
  // módulo de rastreio e transmissor 3
  const trk = panelObj(-4, 9.3, 337.5, Math.PI, mats.teal, false, true);
  interact('track_module', 'ep2', -4, 10.3, 337.5, 'Recuperar módulo de rastreio', trk, { type: 'module' }).radius = 2.6;
  const sig3 = beaconObj(11, 8.0, 290); interact('sig_3', 'ep2', 11, 9.0, 290, 'Sintonizar transmissor', sig3, { type: 'signal' }, true).radius = 2.6;
  // antena alta de fundo na R6
  gx(new THREE.CylinderGeometry(0.15, 0.3, 14, 8), mats.dark, -9, 16.3, 340); gx(boxGeo(3, 0.12, 0.12, 1), mats.dark, -9, 21, 340);
  gx(new THREE.SphereGeometry(0.3, 8, 6), mats.red, -9, 23.6, 340, 0, 0, false);

  // =====================================================================
  // SETOR D — Arquivo da Cidade (2-4)
  // =====================================================================
  // praça: z 352..394, edifício do arquivo ao fundo (z 396..444)
  building(-60, -30, 352, 460, 24, 3); building(30, 60, 352, 460, 24, 2);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(60, 44), mats.slab.clone()); plaza.rotation.x = -Math.PI / 2; plaza.position.set(X(0), 0.04, 374); plaza.receiveShadow = true;
  { const mm = plaza.material as THREE.MeshStandardMaterial; mm.map = tx.slab.clone(); mm.map.repeat.set(12, 9); mm.map.needsUpdate = true; mm.color.set(0xb8b4ac); } scene.add(plaza);
  // fonte seca central
  bx(0, 0.4, 372, 7, 0.8, 7, mats.concrete, { uv: 0.4 }); gx(new THREE.CylinderGeometry(0.5, 0.7, 2.4, 10), mats.steel, 0, 1.8, 372);
  for (const x of [-14, 14]) for (const z of [364, 380]) { crate(x, z, 3, 0.5, 0.9, 0, mats.steel); lamp(x < 0 ? x + 2 : x - 2, z + 4, z === 364 && x < 0, x < 0 ? 1 : -1); }
  // fachada do arquivo (z 394..398) com vão de entrada de 8 m; hall interno
  building(-30, -4, 394, 398, 16, 1); building(4, 30, 394, 398, 16, 1); lintel(-4, 4, 394, 398, 4.2, 16, 1); // vão de 8 × 4,2 m
  building(-30, 30, 440, 446, 16, 0); building(-30, -26, 398, 440, 16, 0); building(26, 30, 398, 440, 16, 0);
  const hall2 = new THREE.Mesh(new THREE.PlaneGeometry(52, 42), mats.slab.clone()); hall2.rotation.x = -Math.PI / 2; hall2.position.set(X(0), 0.04, 419); hall2.receiveShadow = true;
  { const mm = hall2.material as THREE.MeshStandardMaterial; mm.map = tx.slab.clone(); mm.map.repeat.set(10, 8); mm.map.needsUpdate = true; mm.color.set(0x9aa4ae); } scene.add(hall2);
  // estantes de arquivo (corredores) e luzes
  for (const x of [-20, -12, 12, 20]) for (const z of [408, 424]) { bx(x, 2.2, z, 1.2, 4.4, 8, mats.dark, { uv: 0.4 }); gx(boxGeo(1.25, 0.08, 7.6, 1), mats.teal, x, 3.4, z, 0, 0, false); }
  { const l = new THREE.PointLight(0x7fe8ff, 14, 26, 2); l.position.set(X(0), 8, 410); scene.add(l); lights.push(l); const l2 = new THREE.PointLight(0x7fe8ff, 14, 26, 2); l2.position.set(X(0), 8, 432); scene.add(l2); lights.push(l2); }
  // terminal-mestre (servidor) no centro: pilar iluminado
  bx(0, 1.2, 424, 3.4, 2.4, 2, mats.bluePaint, { uv: 0.4 }); gx(boxGeo(2.6, 1.2, 0.12, 1), mats.teal, 0, 1.6, 422.9, 0, 0, false);
  const srv = new THREE.Group(); srv.position.set(X(0), 0, 420.6); props.add(srv);
  interact('archive_term', 'ep2', 0, 1.0, 421.4, 'Acessar arquivo da cidade', undefined, { type: 'archive' }).radius = 2.8;
  const upBar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 0.05), mats.green.clone()); upBar.name = 'upBar'; upBar.position.set(X(0), 2.4, 422.9); upBar.scale.x = 0.001; scene.add(upBar);
  markers.set('upload_bar', upBar.position.clone());
  // sala leste com o registro de evacuação; sala oeste com a caixa oculta
  const shelters = memoryObj(0, 0, 436); interact('rec_shelters', 'ep2', 0, 0, 436, 'Ouvir registro da evacuação', shelters, { type: 'shelters' }).radius = 2.6;
  const cacheD = crateObj(-22.5, 412, Math.PI / 2, true);
  interact('cache_p14', 'cache', -22.5, 0, 412, 'Abrir caixa lacrada', cacheD, { scrap: 160, alloy: 2, cells: 1, itemId: 'P14' }, true).radius = 2.2;
  // antena velha (Rádio Vale Verde) no canto da praça
  const oldAnt = new THREE.Group(); oldAnt.position.set(X(-24), 0, 384);
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 9, 8), mats.dark); m.position.y = 4.5; oldAnt.add(m); for (let i = 0; i < 4; i++) { const a = new THREE.Mesh(boxGeo(2.4 - i * 0.4, 0.08, 0.08, 1), mats.steel); a.position.y = 3 + i * 1.4; oldAnt.add(a); } const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mats.amber.clone()); l.name = 'led'; l.position.y = 9.1; oldAnt.add(l); const base = new THREE.Mesh(boxGeo(1.4, 1.1, 1.0, 1), mats.bluePaint); base.position.y = 0.55; oldAnt.add(base); props.add(oldAnt); physics.addBox(X(-24), 0.55, 384, 0.7, 0.55, 0.5); B.addObstacle(X(-24), 0.55, 384, 1.4, 1.1, 1.0); }
  interact('old_antenna', 'ep2', -24, 1.0, 384, 'Sintonizar antena velha', oldAnt, { type: 'antenna' }, false).radius = 2.6;
  addTerminal('term_w2d', 'Praça do Arquivo', 10, 366, -Math.PI / 2, 'full', 'D', true);
  trigger('r_archive', 0, 1.5, 392, 14, 3, 3);

  // =====================================================================
  // SETOR E — Cruzamento do Sentinela (2-5) — arena circular
  // =====================================================================
  const bc = new THREE.Vector3(X(0), 0, 512), AR = 21;
  building(-60, 60, 600, 620, 18, 2);
  building(-60, -26, 446, 600, 22, 1); building(26, 60, 446, 600, 22, 0);
  // corredor de acesso 460..488, portão sul em z=489
  building(-26, -6, 446, 492, 14, 3); building(6, 26, 446, 492, 14, 2);
  addGate('gate_sentinel', 0, 489.5, 12, 5.2);
  addTerminal('term_arena2', 'Cruzamento — Oficina de Trânsito', -3, 472, 0, 'full', 'E', true);
  markers.set('term_arena2', markers.get('term_arena2')!);
  // asfalto marcado: cruzamento com faixas e anel de proteção
  const ring = new THREE.Mesh(new THREE.RingGeometry(AR - 1.2, AR - 0.5, 64), mats.yellowLine); ring.rotation.x = -Math.PI / 2; ring.position.set(bc.x, 0.05, bc.z); scene.add(ring);
  for (let i = -4; i <= 4; i++) { gx(boxGeo(0.8, 0.03, 4, 1), mats.paint, i * 1.4, 0.045, 489, 0, 0, false); }
  gx(boxGeo(0.3, 0.03, 70, 1), mats.yellowLine, 0, 0.045, 512, 0, 0, false); gx(boxGeo(70, 0.03, 0.3, 1), mats.yellowLine, 0, 0.045, 512, 0, 0, false);
  // paredes em anel (concreto) com saída norte
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2; const dx = Math.sin(a), dz = Math.cos(a);
    if (Math.abs(a - Math.PI) < 0.3) continue;     // entrada sul
    if (a < 0.26 || a > Math.PI * 2 - 0.26) continue; // saída norte
    const x = dx * (AR + 1.6), z = bc.z + dz * (AR + 1.6);
    B.box(bc.x + dx * (AR + 1.6), 4.0, z, 5.4, 8, 2.4, mats.concrete, { rotY: a, uv: 0.3 });
  }
  addGate('gate_exit', 0, 538.4, 12, 5.0);
  // pilares de viaduto (quebram com a investida do chefe)
  const columns: Column[] = [];
  for (const [i, ang] of [45, 135, 225, 315].entries()) {
    const a = (ang * Math.PI) / 180;
    const c = new Column('pil' + i, physics, bc.x + Math.cos(a) * 11, bc.z + Math.sin(a) * 11, { body: mats.concrete, band: mats.hazard });
    scene.add(c.mesh); columns.push(c);
  }
  // viaduto à frente (saída para o pântano): pista que desce
  ramp(0, 540, 0, 0, 566, -0.001, 12, mats.concrete);
  for (let z = 542; z < 566; z += 6) lamp(-7, z, z === 548, 1);
  trigger('r_arena25', 0, 1.5, 492, 14, 3, 3);
  trigger('r_swamp', 0, 1.5, 556, 14, 3, 4);
  trigger('r_w3', 0, 1.5, 584, 14, 3, 4);
  markers.set('boss', new THREE.Vector3(bc.x, 0, bc.z));

  // luzes dos postes e ambientação final
  B.finish(scene);

  // ---------------- navegação ----------------
  const nav = new NavGrid(X(-50), -20, X(50), 580, 1);
  nav.build(B.obstacles);
  for (const g of gates.values()) nav.markBox(g.x - g.w / 2 - (g.rotY ? 0.6 : 0), g.z - (g.rotY ? g.w / 2 : 0.6), g.x + g.w / 2 + (g.rotY ? 0.6 : 0), g.z + (g.rotY ? g.w / 2 : 0.6), 1);
  for (const c of columns) nav.markBox(c.x - 1.7, c.z - 1.7, c.x + 1.7, c.z + 1.7, 1);
  nav.markBox(X(-3), 196, X(3), 230, 1); // trem

  // ---------------- spawns ----------------
  const sp = (id: string, def: string, x: number, z: number, sector: string, o: Partial<SpawnDef> & { patrol?: [number, number][] } = {}): SpawnDef => ({ id, def, x: X(x), z, sector, ...o, patrol: o.patrol?.map(([px, pz]) => [X(px), pz] as [number, number]), bounds: o.bounds ? [X(o.bounds[0]), o.bounds[1], X(o.bounds[2]), o.bounds[3]] : undefined });
  const roofB = (i: number): [number, number, number, number] => [roofs[i][0] + 0.8, roofs[i][2] + 0.8, roofs[i][1] - 0.8, roofs[i][3] - 0.8];
  const spawns: SpawnDef[] = [
    sp('a_e07a', 'E07', -4, 18, 'A', { patrol: [[-6, 16], [6, 26]] }),
    sp('a_e07b', 'E07', 4, 36, 'A', { patrol: [[8, 32], [-8, 40]] }),
    sp('a_e08a', 'E08', 6, 30, 'A'),
    sp('guard_q', 'E06', 0, 58, 'A', { questTag: 'guard_q' }),
    sp('a_e06b', 'E06', -6, 70, 'A', { patrol: [[-8, 66], [-8, 80]] }),
    sp('a_e08b', 'E08', 8, 78, 'A'),
    sp('b_e06a', 'E06', 0, 106, 'B'),
    sp('b_e09a', 'E09', -18.5, 124, 'B'),
    sp('b_e09b', 'E09', 18.5, 154, 'B'),
    sp('b_e07a', 'E07', -6, 126, 'B', { patrol: [[-10, 120], [10, 134]] }),
    sp('b_e07b', 'E07', 6, 156, 'B', { patrol: [[10, 146], [-10, 162]], noCall: true }),
    sp('b_e08a', 'E08', -8, 140, 'B'),
    sp('t1', 'E08', -8, 184, 'B', { group: 'ambush_train' }), sp('t2', 'E08', 8, 184, 'B', { group: 'ambush_train' }),
    sp('t3', 'E07', 0, 182, 'B', { group: 'ambush_train', noCall: true }), sp('t4', 'E06', 0, 178, 'B', { group: 'ambush_train' }),
    sp('c_e08', 'E08', 0, 220, 'C'),
    sp('c_e10a', 'E10', -6, 256, 'C', { y: 8.0, bounds: roofB(0) }),
    sp('c_e10b', 'E10', 8, 289, 'C', { y: 8.0, bounds: roofB(2) }),
    sp('c_e07a', 'E07', 0, 303, 'C', { y: 8.5, bounds: [-8, 284, 12, 322], noCall: true }),
    sp('c_e10c', 'E10', -4, 314, 'C', { y: 8.9, bounds: roofB(4) }),
    sp('c_e10d', 'E10', -2, 319, 'C', { y: 8.9, bounds: roofB(4) }),
    sp('c_e09', 'E09', 0, 340, 'C', { y: 9.3 }),
    sp('c_e06', 'E06', -2, 236, 'C'),
    sp('d_e06a', 'E06', -10, 366, 'D', { patrol: [[-12, 362], [-12, 384]] }),
    sp('d_e10a', 'E10', 12, 376, 'D'),
    sp('d_e07a', 'E07', 0, 380, 'D', { patrol: [[-10, 372], [10, 386]], noCall: true }),
    sp('d_e08a', 'E08', 14, 360, 'D'),
    ...[['w1', 'E08', -16, 402], ['w1', 'E07', 16, 402], ['w2', 'E06', -18, 432], ['w2', 'E10', 18, 432], ['w2', 'E07', 0, 402], ['w3', 'E08', -20, 430], ['w3', 'E08', 20, 430], ['w3', 'E06', 0, 404], ['w3', 'E10', 0, 436]].map(([g, d, x, z], i) => sp('up_' + g + '_' + i, d as string, x as number, z as number, 'D', { group: 'upload_' + g, noCall: true })),
    sp('e_e09a', 'E09', -4.4, 468, 'E', {}), sp('e_e09b', 'E09', 4.4, 478, 'E', {}),
    sp('e_e07a', 'E07', 0, 466, 'E', { patrol: [[-14, 464], [14, 480]], noCall: true }),
  ];
  const sectors: Sector[] = [
    { id: 'A', name: 'Avenida Vazia', minZ: -40, maxZ: 86, music: 'exploration' },
    { id: 'B', name: 'Estação Abandonada', minZ: 86, maxZ: 198, music: 'exploration' },
    { id: 'C', name: 'Telhados de Vigia', minZ: 198, maxZ: 352, music: 'exploration' },
    { id: 'D', name: 'Arquivo da Cidade', minZ: 352, maxZ: 446, music: 'hub' },
    { id: 'E', name: 'Cruzamento do Sentinela', minZ: 446, maxZ: 620, music: 'exploration' },
  ];
  const cage = new THREE.Group(); // compatibilidade com o Mundo 1 (não usado)
  scene.add(cage); cage.visible = false;
  const objects = scene.children.filter((c) => !before.has(c));
  return {
    builder: B, nav, tex: undefined as any, gates, plates: new Map(), conveyors: convs, presses: [], columns,
    interactables, triggers, spawns, sectors, terminals, markers, mats: mats as any, animated, lights, sun, hemi,
    cage, anchorDoors: [], bossCenter: bc, arenaRadius: AR, dressing: undefined as any,
    title: 'Cidade Morta', objects, fog: { color: 0x1d2a36, near: 28, far: Math.max(110, quality.drawDistance * 0.9) }, spawnPoint: new THREE.Vector3(X(0), 0.5, -8),
  };
}
