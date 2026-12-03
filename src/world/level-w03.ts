// Mundo 3 — Pântano Químico: canal de comportas, Estufa de LÍRIA, Raízes de Metal, Jardim Contaminado e o Coração Ácido (GDD §8.4).
// Mesma cena/física dos outros mundos, deslocado em X (W3_OFF). Perigos ambientais vêm de `zones` (ver world/hazards.ts).
import * as THREE from 'three';
import type { Physics } from '../engine/physics';
import { LevelBuilder, NavGrid, boxGeo } from './builder';
import { Gate } from './dynamic';
import { rng } from '../core/math';
import type { Zone } from './hazards';
import type { Level, Interactable, InteractKind, Trigger, SpawnDef, Sector, TerminalDef } from './level-w01';

export const W3_OFF = 2000;
const X = (x: number) => x + W3_OFF;

function cv(w: number, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; }
function T(c: HTMLCanvasElement, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
function noise(ctx: CanvasRenderingContext2D, w: number, h: number, a: number, seed: number) {
  const id = ctx.getImageData(0, 0, w, h); const r = rng(seed);
  for (let i = 0; i < id.data.length; i += 4) { const n = (r() - 0.5) * a; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; }
  ctx.putImageData(id, 0, 0);
}

function makeTex() {
  const R = rng(301);
  // lama escura com poças brilhantes
  const [mc, m] = cv(512); m.fillStyle = '#2b2d1c'; m.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) { m.fillStyle = `rgba(${40 + R() * 40},${44 + R() * 36},${18 + R() * 16},0.35)`; m.beginPath(); m.arc(R() * 512, R() * 512, 6 + R() * 38, 0, 7); m.fill(); }
  for (let i = 0; i < 26; i++) { m.fillStyle = 'rgba(120,200,70,0.12)'; m.beginPath(); m.ellipse(R() * 512, R() * 512, 6 + R() * 20, 3 + R() * 9, R() * 3, 0, 7); m.fill(); }
  noise(m, 512, 512, 26, 302);
  const mud = T(mc);
  // concreto coberto de musgo, com escorrimento de ferrugem
  const [cc, c] = cv(256); c.fillStyle = '#50584a'; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(0,0,0,${0.05 + R() * 0.09})`; c.fillRect(R() * 256, 0, 4 + R() * 24, 256); }
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(${60 + R() * 40},${110 + R() * 70},${40 + R() * 30},${0.2 + R() * 0.3})`; c.beginPath(); c.arc(R() * 256, R() * 256, 4 + R() * 18, 0, 7); c.fill(); }
  for (let i = 0; i < 14; i++) { const x = R() * 256; const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(150,80,30,0.55)'); g.addColorStop(1, 'rgba(150,80,30,0)'); c.fillStyle = g; c.fillRect(x, R() * 80, 3 + R() * 4, 90 + R() * 150); }
  c.strokeStyle = 'rgba(15,20,12,0.7)'; c.lineWidth = 2; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(0, i * 64); c.lineTo(256, i * 64); c.stroke(); }
  noise(c, 256, 256, 26, 303);
  const moss = T(cc);
  // piso de passarela (grade escura com faixas)
  const [dc, d] = cv(256); d.fillStyle = '#23282a'; d.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) { d.fillStyle = i % 2 ? '#2d3437' : '#1c2123'; d.fillRect(0, i * 16, 256, 14); }
  d.strokeStyle = 'rgba(200,170,40,0.5)'; d.lineWidth = 4; d.strokeRect(2, 2, 252, 252);
  noise(d, 256, 256, 24, 304);
  const deck = T(dc);
  // ácido: caustics verdes
  const [ac, a] = cv(256); a.fillStyle = '#2f7a1c'; a.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { const x = R() * 256, y = R() * 256, rr = 8 + R() * 26; const g = a.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(190,255,90,0.55)'); g.addColorStop(1, 'rgba(190,255,90,0)'); a.fillStyle = g; a.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 40; i++) { a.fillStyle = 'rgba(10,50,5,0.25)'; a.beginPath(); a.arc(R() * 256, R() * 256, 4 + R() * 12, 0, 7); a.fill(); }
  const acid = T(ac);
  // lajes secas (pátios)
  const [sc, s] = cv(256); s.fillStyle = '#6b6f62'; s.fillRect(0, 0, 256, 256);
  s.strokeStyle = 'rgba(25,30,22,0.75)'; s.lineWidth = 3; for (let i = 0; i <= 4; i++) { s.beginPath(); s.moveTo(i * 64, 0); s.lineTo(i * 64, 256); s.stroke(); s.beginPath(); s.moveTo(0, i * 64); s.lineTo(256, i * 64); s.stroke(); }
  for (let i = 0; i < 40; i++) { s.fillStyle = `rgba(90,150,60,${0.1 + R() * 0.2})`; s.beginPath(); s.arc(R() * 256, R() * 256, 3 + R() * 10, 0, 7); s.fill(); }
  noise(s, 256, 256, 26, 305);
  const slab = T(sc);
  // vidro da estufa (emissivo suave com estrutura)
  const [gc, g2] = cv(128); g2.fillStyle = '#1b3a2a'; g2.fillRect(0, 0, 128, 128); g2.strokeStyle = '#8bc9a0'; g2.lineWidth = 5; g2.strokeRect(2, 2, 124, 124); g2.lineWidth = 2; g2.beginPath(); g2.moveTo(64, 0); g2.lineTo(64, 128); g2.moveTo(0, 64); g2.lineTo(128, 64); g2.stroke();
  const glass = T(gc);
  // céu: crepúsculo tóxico
  const [kc, k] = cv(16, 256); const gr = k.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#07130f'); gr.addColorStop(0.4, '#17382a'); gr.addColorStop(0.58, '#4f7a3a'); gr.addColorStop(0.7, '#b9b95a'); gr.addColorStop(1, '#17210f');
  k.fillStyle = gr; k.fillRect(0, 0, 16, 256);
  const sky = T(kc); sky.wrapS = sky.wrapT = THREE.ClampToEdgeWrapping;
  return { mud, moss, deck, acid, slab, glass, sky };
}

export function buildW03(scene: THREE.Scene, physics: Physics, quality: { propDensity: number; shadows: boolean; shadowSize: number; drawDistance: number }): Level {
  const before = new Set(scene.children);
  const tx = makeTex();
  const M = (name: string, o: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; return m; };
  const mats = {
    mud: M('w3mud', { map: tx.mud, roughness: 0.6, metalness: 0.15 }),
    moss: M('w3moss', { map: tx.moss, roughness: 0.95, metalness: 0.02 }),
    deck: M('w3deck', { map: tx.deck, roughness: 0.55, metalness: 0.5 }),
    slab: M('w3slab', { map: tx.slab, roughness: 0.9, metalness: 0.05 }),
    acid: M('w3acid', { map: tx.acid, color: 0xb6ff6a, emissive: 0x2d8a12, emissiveMap: tx.acid, emissiveIntensity: 1.1, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.88, polygonOffset: true, polygonOffsetFactor: -2 }),
    mudPool: M('w3mudpool', { color: 0x3a2f1a, roughness: 0.25, metalness: 0.3, transparent: true, opacity: 0.92, polygonOffset: true, polygonOffsetFactor: -2 }),
    steel: M('w3steel', { color: 0x6c7468, roughness: 0.45, metalness: 0.8 }),
    dark: M('w3dark', { color: 0x252a24, roughness: 0.6, metalness: 0.6 }),
    copper: M('w3copper', { color: 0xb2693a, roughness: 0.4, metalness: 0.85 }),
    hazard: M('w3hazard', { color: 0xd9b21b, roughness: 0.6, metalness: 0.2 }),
    rust: M('w3rust', { color: 0x7a4a2c, roughness: 0.9, metalness: 0.4 }),
    amber: M('w3amber', { color: 0xffa62b, emissive: 0xffa62b, emissiveIntensity: 2.2, roughness: 0.3 }),
    teal: M('w3teal', { color: 0x39f0ff, emissive: 0x39f0ff, emissiveIntensity: 2.4, roughness: 0.3 }),
    red: M('w3red', { color: 0xff3b2f, emissive: 0xff3b2f, emissiveIntensity: 2.4, roughness: 0.3 }),
    green: M('w3green', { color: 0x6dff4a, emissive: 0x6dff4a, emissiveIntensity: 2.2, roughness: 0.3 }),
    blueL: M('w3blue', { color: 0x3a8cff, emissive: 0x3a8cff, emissiveIntensity: 2.4, roughness: 0.3 }),
    yellowL: M('w3yellow', { color: 0xffe03a, emissive: 0xffe03a, emissiveIntensity: 2.2, roughness: 0.3 }),
    spore: M('w3spore', { color: 0xc27bff, emissive: 0xa45bff, emissiveIntensity: 1.8, roughness: 0.4 }),
    lime: M('w3lime', { color: 0xb6ff7a, emissive: 0x7dd83a, emissiveIntensity: 1.7, roughness: 0.4 }),
    glassPane: M('w3glass', { map: tx.glass, color: 0xa6ffcb, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.32, emissive: 0x1d5a3a, emissiveIntensity: 0.6, depthWrite: false, side: THREE.DoubleSide }),
    glass: M('w3screen', { color: 0x10241a, roughness: 0.1, metalness: 0.5, emissive: 0x0a4030, emissiveIntensity: 0.7 }),
    bluePaint: M('w3bluepaint', { color: 0x2f5a52, roughness: 0.65, metalness: 0.35 }),
    bark: M('w3bark', { color: 0x2d3a2a, roughness: 0.85, metalness: 0.3 }),
    leaf: M('w3leaf', { color: 0x2f6a2a, roughness: 0.75, metalness: 0.1, emissive: 0x103a10, emissiveIntensity: 0.5 }),
    nest: M('w3nest', { color: 0xc8b055, roughness: 0.8, metalness: 0.2, emissive: 0x4a3a08, emissiveIntensity: 0.6 }),
  };
  const B = new LevelBuilder(physics);
  const R = rng(3030);
  const interactables: Interactable[] = [];
  const triggers: Trigger[] = [];
  const markers = new Map<string, THREE.Vector3>();
  const animated: Level['animated'] = [];
  const lights: THREE.PointLight[] = [];
  const props = new THREE.Group(); scene.add(props);
  const terminals: TerminalDef[] = [];
  const gates = new Map<string, Gate>();
  const zones: Zone[] = [];
  const ext: Record<string, any> = { pumps: {}, valves: {}, nests: {}, sprays: [], rotors: [] };

  // ---------------- céu, névoa, luz ----------------
  const sky = new THREE.Mesh(new THREE.SphereGeometry(380, 24, 12), new THREE.MeshBasicMaterial({ map: tx.sky, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10; sky.name = 'sky3'; scene.add(sky);
  animated.push({ obj: sky, fn: (o) => { const cam = (scene as any).userData.camPos as THREE.Vector3 | undefined; if (cam) o.position.set(cam.x, 0, cam.z); } });
  const sun3 = new THREE.Mesh(new THREE.CircleGeometry(16, 32), new THREE.MeshBasicMaterial({ color: 0xe9f59a, fog: false, transparent: true, opacity: 0.55 }));
  sun3.position.set(-110, 70, 250); sun3.lookAt(0, 0, 0); sky.add(sun3);
  const hemi = new THREE.HemisphereLight(0x8fd0a0, 0x2c3a1c, 0.85); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xd6f2a0, 1.6);
  sun.castShadow = quality.shadows; sun.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);
  const sc = sun.shadow.camera; sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 150;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; sun.position.set(X(-20), 45, 30);
  scene.add(sun); scene.add(sun.target);

  // ---------------- chão ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 760), mats.mud);
  ground.rotation.x = -Math.PI / 2; ground.position.set(X(0), 0, 330); ground.receiveShadow = true;
  (mats.mud.map as THREE.Texture).repeat.set(240 / 8, 760 / 8);
  scene.add(ground);
  physics.addGround(X(0), 330, 240, 760);
  mats.acid.map!.repeat.set(1, 1);

  // ---------------- primitivas ----------------
  const bx = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material, o: { rotY?: number; collide?: boolean; nav?: boolean; uv?: number; shadow?: boolean } = {}) => B.box(X(x), y, z, w, h, d, mat, o);
  const gx = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rotY = 0, rotX = 0, shadow = true) => B.addGeo(geo, mat, { x: X(x), y, z }, rotY, rotX, 1, shadow);
  /** bloco coberto de musgo (parede/margem) */
  const block = (x0: number, x1: number, z0: number, z1: number, h: number, mat: THREE.Material = mats.moss, y0 = 0) => {
    const w = x1 - x0, d = z1 - z0;
    bx((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2, w, h, d, mat, { uv: 1 / 6 });
    if (h > 3) gx(boxGeo(w + 0.4, 0.3, d + 0.4, 1), mats.dark, (x0 + x1) / 2, y0 + h + 0.15, (z0 + z1) / 2);
  };
  /** passarela/plataforma: topo em `top`, com faixas de borda */
  const deckAt = (x0: number, x1: number, z0: number, z1: number, top: number, mat: THREE.Material = mats.deck) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    bx(cx, top / 2, cz, w, top, d, mat, { uv: 1 / 3 });
    for (const sg of [-1, 1]) {
      gx(boxGeo(w + 0.1, 0.1, 0.22, 1), mats.hazard, cx, top + 0.02, cz + sg * (d / 2 - 0.11), 0, 0, false);
      gx(boxGeo(0.22, 0.1, d - 0.2, 1), mats.hazard, cx + sg * (w / 2 - 0.11), top + 0.02, cz, 0, 0, false);
    }
    if (top > 0.5) gx(boxGeo(w + 0.3, 0.2, d + 0.3, 1), mats.dark, cx, top - 0.4, cz, 0, 0, false);
  };
  /** laje seca no chão (apenas visual) */
  const padAt = (x0: number, x1: number, z0: number, z1: number) => {
    const w = x1 - x0, d = z1 - z0; const geo = new THREE.PlaneGeometry(w, d); const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * d / 4);
    const m = new THREE.Mesh(geo, mats.slab); m.rotation.x = -Math.PI / 2; m.position.set(X((x0 + x1) / 2), 0.025, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m);
  };
  /** ponte plana inclinada no plano (não rampa): segmento de largura w entre dois pontos, no topo `top` */
  const bridge = (x0: number, z0: number, x1: number, z1: number, w: number, top: number) => {
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
    bx((x0 + x1) / 2, top - 0.125, (z0 + z1) / 2, w, 0.25, L, mats.deck, { rotY: yaw, uv: 1 / 3 });
    const sx = Math.cos(yaw), sz = -Math.sin(yaw);
    for (const sg of [-1, 1]) gx(boxGeo(0.1, 0.3, L, 1), mats.hazard, (x0 + x1) / 2 + sx * sg * (w / 2 - 0.05), top + 0.12, (z0 + z1) / 2 + sz * sg * (w / 2 - 0.05), yaw, 0, false);
  };
  const ramp = (x0: number, z0: number, y0: number, x1: number, z1: number, y1: number, w: number, mat: THREE.Material = mats.deck) => {
    const dx = x1 - x0, dz = z1 - z0, dy = y1 - y0, Lh = Math.hypot(dx, dz), L = Math.hypot(Lh, dy), ang = Math.atan2(dy, Lh), yaw = Math.atan2(dx, dz);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, cy = (y0 + y1) / 2 - 0.12 * Math.cos(ang);
    gx(boxGeo(w, 0.25, L, 0.5), mat, cx, cy, cz, yaw, -ang);
    B.colliders.push(physics.addRamp(X(cx), cy, cz, w / 2, 0.125, L / 2, yaw, -ang));
    const sx = Math.cos(yaw), sz = -Math.sin(yaw);
    for (const sgn of [-1, 1]) gx(boxGeo(0.1, 0.9, L, 1), mats.hazard, cx + sx * sgn * (w / 2 - 0.05), cy + 0.55, cz + sz * sgn * (w / 2 - 0.05), yaw, -ang, false);
  };
  const lamps: THREE.Vector3[] = [];
  const addLight = (x: number, y: number, z: number, color = 0x9dff7a, I = 14, dist = 20) => { if (lights.length >= 9) return; const l = new THREE.PointLight(color, I, dist, 2); l.position.set(X(x), y, z); scene.add(l); lights.push(l); return l; };
  const tree = (x: number, z: number, y0 = 0, s = 1) => {
    const h = (6 + R() * 5) * s;
    gx(new THREE.CylinderGeometry(0.32 * s, 0.55 * s, h, 8), mats.bark, x, y0 + h / 2, z, 0, 0, false);
    for (let k = 0; k < 3; k++) gx(new THREE.TorusGeometry(0.46 * s, 0.07, 6, 12), mats.copper, x, y0 + 1.2 + k * (h / 3.4), z, 0, Math.PI / 2, false);
    for (let k = 0; k < 4; k++) {
      const a = R() * 6.28, r = (1.2 + R() * 1.6) * s;
      gx(new THREE.IcosahedronGeometry((1.2 + R() * 0.9) * s, 0), mats.leaf, x + Math.cos(a) * r, y0 + h - 0.3 + R() * 1.4, z + Math.sin(a) * r, R() * 3, 0, false);
    }
    for (let k = 0; k < 3; k++) gx(new THREE.SphereGeometry(0.26 * s, 8, 6), R() > 0.5 ? mats.spore : mats.lime, x + (R() - 0.5) * 3 * s, y0 + h - 1.2 + R() * 1.6, z + (R() - 0.5) * 3 * s, 0, 0, false);
  };
  const shroom = (x: number, z: number, y0 = 0, s = 1) => {
    gx(new THREE.CylinderGeometry(0.08 * s, 0.12 * s, 0.7 * s, 6), mats.steel, x, y0 + 0.35 * s, z, 0, 0, false);
    gx(new THREE.SphereGeometry(0.4 * s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), R() > 0.5 ? mats.spore : mats.lime, x, y0 + 0.7 * s, z, 0, 0, false);
  };
  const barrel = (x: number, z: number, y0 = 0) => { gx(new THREE.CylinderGeometry(0.4, 0.4, 1.0, 10), mats.hazard, x, y0 + 0.5, z); gx(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 10), mats.dark, x, y0 + 0.62, z, 0, 0, false); B.colliders.push(physics.addCylinder(X(x), y0 + 0.5, z, 0.5, 0.42)); B.addObstacle(X(x), y0 + 0.5, z, 0.9, 1.0, 0.9); };
  const pipeRun = (x0: number, z0: number, x1: number, z1: number, y: number, r = 0.22) => {
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
    gx(new THREE.CylinderGeometry(r, r, L, 8), mats.rust, (x0 + x1) / 2, y, (z0 + z1) / 2, yaw, Math.PI / 2, false);
  };

  const interact = (id: string, kind: InteractKind, x: number, y: number, z: number, label: string, obj?: THREE.Object3D, data?: any, hidden = false) => {
    const it: Interactable = { id, kind, pos: new THREE.Vector3(X(x), y, z), label, obj, used: false, radius: 2.4, data, hidden };
    interactables.push(it); markers.set(id, it.pos); return it;
  };
  const trigger = (id: string, x: number, y: number, z: number, w: number, h: number, d: number) => { triggers.push({ id, box: { minX: X(x) - w / 2, maxX: X(x) + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2 }, inside: false }); markers.set(id, new THREE.Vector3(X(x), y, z)); };
  const addGate = (id: string, x: number, z: number, w: number, h: number, rotY = 0) => { const g = new Gate(id, physics, X(x), z, w, h, { door: mats.steel, frame: mats.dark, light: mats.red }, rotY); scene.add(g.group); gates.set(id, g); return g; };
  const addZone = (z: Zone) => { zones.push({ ...z, x: X(z.x) }); return zones[zones.length - 1]; };
  const acidPool = (id: string, x0: number, x1: number, z0: number, z1: number, rate = 11, y = 0, enabled = true) => {
    const w = x1 - x0, d = z1 - z0;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.acid);
    m.rotation.x = -Math.PI / 2; m.position.set(X((x0 + x1) / 2), y + 0.1, (z0 + z1) / 2); m.name = 'acid:' + id; scene.add(m);
    const z = addZone({ id, kind: 'acid', x: (x0 + x1) / 2, z: (z0 + z1) / 2, w, d, y, rate, enabled, ttl: Infinity, mesh: m });
    m.visible = enabled; return z;
  };
  const mudPool = (id: string, x0: number, x1: number, z0: number, z1: number) => {
    const w = x1 - x0, d = z1 - z0;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.mudPool);
    m.rotation.x = -Math.PI / 2; m.position.set(X((x0 + x1) / 2), 0.07, (z0 + z1) / 2); scene.add(m);
    return addZone({ id, kind: 'mud', x: (x0 + x1) / 2, z: (z0 + z1) / 2, w, d, y: 0, rate: 0, enabled: true, ttl: Infinity, mesh: m });
  };

  // ---------- objetos de interação ----------
  const terminalObj = (x: number, z: number, rotY: number, bench: boolean) => {
    const g = new THREE.Group(); g.position.set(X(x), 0, z); g.rotation.y = rotY;
    const base = new THREE.Mesh(boxGeo(1.0, 1.1, 0.7, 1), mats.bluePaint); base.position.y = 0.55; g.add(base);
    const scr = new THREE.Mesh(boxGeo(0.8, 0.55, 0.08, 1), mats.glass); scr.position.set(0, 1.45, 0.05); scr.rotation.x = -0.25; g.add(scr);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.04), mats.lime); led.position.set(0, 1.12, 0.36); g.add(led);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), mats.dark); ant.position.set(0.4, 2.0, -0.2); g.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mats.lime); tip.position.set(0.4, 2.6, -0.2); g.add(tip);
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
  const crateObj = (x: number, y0: number, z: number, rotY: number, hidden: boolean) => {
    const g = new THREE.Group(); g.position.set(X(x), y0, z); g.rotation.y = rotY;
    const b = new THREE.Mesh(boxGeo(1.3, 0.7, 0.8, 1), mats.bluePaint); b.position.y = 0.35; g.add(b);
    const lid = new THREE.Mesh(boxGeo(1.34, 0.12, 0.84, 1), mats.dark); lid.position.set(0, 0.76, 0); lid.name = 'lid'; g.add(lid);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.02), mats.lime); strip.position.set(0, 0.5, 0.41); strip.name = 'strip'; g.add(strip);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    physics.addBox(X(x), y0 + 0.4, z, 0.65, 0.4, 0.4, rotY);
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
  const panelObj = (x: number, y: number, z: number, rotY: number, color: THREE.MeshStandardMaterial, tall = false) => {
    const g = new THREE.Group(); g.position.set(X(x), y, z); g.rotation.y = rotY;
    const b = new THREE.Mesh(boxGeo(0.9, tall ? 1.8 : 1.3, 0.5, 1), mats.dark); b.position.y = tall ? 0.9 : 0.65; g.add(b);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.04), color.clone()); led.name = 'led'; led.position.set(0, tall ? 1.4 : 1.0, 0.27); g.add(led);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 10), mats.hazard); knob.position.set(0, tall ? 0.9 : 0.5, 0.28); knob.rotation.x = Math.PI / 2; g.add(knob);
    physics.addBox(X(x), y + 0.65, z, 0.45, tall ? 0.9 : 0.65, 0.25, rotY);
    B.addObstacle(X(x), y + 0.65, z, 1.0, 1.3, 0.6, rotY);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    props.add(g); return g;
  };
  /** válvula de roda: a roda (‘wheel’) gira quando acionada (userData.spin) */
  const valveObj = (x: number, z: number, rotY: number, mat: THREE.MeshStandardMaterial) => {
    const g = new THREE.Group(); g.position.set(X(x), 0, z); g.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.5, 10), mats.dark); post.position.y = 0.75; g.add(post);
    const wheel = new THREE.Group(); wheel.name = 'wheel'; wheel.position.set(0, 1.35, 0.28);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 20), mat.clone()); rim.name = 'led'; wheel.add(rim);
    for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(boxGeo(0.84, 0.07, 0.07, 1), mats.steel); sp.rotation.z = (i * Math.PI) / 3; wheel.add(sp); }
    g.add(wheel);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat.clone()); cap.name = 'lamp'; cap.position.y = 1.7; g.add(cap);
    physics.addCylinder(X(x), 0.75, z, 0.75, 0.35); B.addObstacle(X(x), 0.75, z, 0.9, 1.5, 0.9);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    props.add(g);
    animated.push({ obj: wheel, fn: (o, t) => { const s = o.userData.spinT as number | undefined; if (s !== undefined && s > 0) { o.rotation.z += 0.12; o.userData.spinT = s - 1 / 60; } } });
    return g;
  };
  const pumpObj = (x: number, z: number, y0 = 0) => {
    const g = new THREE.Group(); g.position.set(X(x), y0, z);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 1.8, 14), mats.steel); tank.position.y = 0.9; g.add(tank);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.2, 14), mats.hazard); band.position.y = 1.4; g.add(band);
    const rotor = new THREE.Group(); rotor.name = 'rotor'; rotor.position.y = 2.1;
    for (let i = 0; i < 4; i++) { const bl = new THREE.Mesh(boxGeo(1.5, 0.07, 0.3, 1), mats.copper); bl.rotation.y = (i * Math.PI) / 2; bl.position.set(0, 0, 0); rotor.add(bl); }
    g.add(rotor);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 8), mats.dark); hub.position.y = 1.95; g.add(hub);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mats.red.clone()); lamp.name = 'lamp'; lamp.position.set(0, 1.1, 1.0); g.add(lamp);
    physics.addCylinder(X(x), y0 + 1, z, 1, 1.0); B.addObstacle(X(x), y0 + 1, z, 2, 2, 2);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    props.add(g);
    animated.push({ obj: rotor, fn: (o, t) => { const sp = g.userData.speed as number | undefined; const cur = (o.userData.cur as number | undefined) ?? 0; const to = sp ?? 0; const n = cur + (to - cur) * 0.04; o.userData.cur = n; o.rotation.y += n * 0.016; } });
    return g;
  };
  const sprayObj = (x: number, y: number, z: number, dirX: number) => {
    const g = new THREE.Group(); g.position.set(X(x), y, z);
    const jets: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1 + (i % 3) * 0.04, 6, 5), mats.lime); jets.push(m); g.add(m); }
    props.add(g);
    animated.push({ obj: g, fn: (o, t) => { if (!o.visible) return; jets.forEach((m, i) => { const k = ((t * 0.9 + i / jets.length) % 1); m.position.set(dirX * k * 2.4, 0.5 * Math.sin(k * 3.1) + 1.0 - k * k * 2.2, 0); m.scale.setScalar(1 - k * 0.6); }); } });
    ext.sprays.push(g);
    return g;
  };
  const leakObj = (id: string, x: number, y: number, z: number, rotY: number) => {
    const g = new THREE.Group(); g.position.set(X(x), y, z); g.rotation.y = rotY;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.6, 10), mats.rust); pipe.position.y = 0.8; g.add(pipe);
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.14, 12), mats.dark); flange.position.y = 1.0; g.add(flange);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mats.lime.clone()); led.name = 'led'; led.position.set(0, 1.3, 0.3); g.add(led);
    const drops: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), mats.lime); drops.push(m); g.add(m); }
    physics.addCylinder(X(x), y + 0.8, z, 0.8, 0.3);
    props.add(g);
    animated.push({ obj: g, fn: (o, t) => { const on = !(o.userData.sealed as boolean); drops.forEach((m, i) => { m.visible = on; const k = ((t * 1.2 + i / drops.length) % 1); m.position.set(0.35 + k * 0.5, 1.1 - k * k * 1.1, 0); }); } });
    ext['leak:' + id] = g; return g;
  };
  const nestObj = (id: string, x: number, y0: number, z: number) => {
    const g = new THREE.Group(); g.position.set(X(x), y0, z); g.name = 'nest:' + id;
    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 1), mats.nest); body.position.y = 1.9; body.scale.set(1, 1.25, 1); g.add(body);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28; const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 6), mats.amber); cell.position.set(Math.cos(a) * 1.0, 1.4 + (i % 3) * 0.55, Math.sin(a) * 1.0); cell.lookAt(cell.position.clone().multiplyScalar(2).add(new THREE.Vector3(0, 1.9, 0))); g.add(cell); }
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 1.2, 7), mats.bark); stalk.position.y = 0.6; g.add(stalk);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    scene.add(g);
    animated.push({ obj: body, fn: (o, t) => { const k = 1 + Math.sin(t * 3 + x) * 0.04; o.scale.set(k, 1.25 / k, k); } });
    ext.nests[id] = g; return g;
  };

  // =====================================================================
  // LIMITES GERAIS
  // =====================================================================
  block(-60, -48, -16, 700, 18); block(48, 60, -16, 700, 18);
  block(-60, 60, -30, -16, 16); block(-60, 60, 690, 704, 18);
  const wallsDecor = () => {
    // faixas de “árvores” fora do caminho e cogumelos luminosos
    for (let z = -6; z < 690; z += 11) for (const sx of [-1, 1]) { tree(sx * (50 + R() * 5), z + R() * 8, 18, 1.4); }
  };
  wallsDecor();

  // =====================================================================
  // SETOR A — Zona de Vazamento (3-1): comportas temporizadas
  // =====================================================================
  padAt(-30, 30, -16, 22); // pátio seco de chegada (marcação de laje)
  addTerminal('term_w3a', 'Posto de Vazamento', -8, -4, 0.3, 'full', 'A', true);
  const locker = new THREE.Group(); locker.position.set(X(8), 0, 14); locker.rotation.y = Math.PI;
  { const b = new THREE.Mesh(boxGeo(1.2, 2.2, 0.7, 1), mats.hazard); b.position.y = 1.1; locker.add(b); const door = new THREE.Mesh(boxGeo(0.5, 1.6, 0.04, 1), mats.dark); door.position.set(-0.28, 1.2, 0.37); locker.add(door); const door2 = door.clone(); door2.position.x = 0.28; locker.add(door2); const led = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.04), mats.amber.clone()); led.name = 'led'; led.position.set(0, 2.05, 0.37); locker.add(led); locker.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; }); props.add(locker); physics.addBox(X(8), 1.1, 14, 0.6, 1.1, 0.35, Math.PI); B.addObstacle(X(8), 1.1, 14, 1.2, 2.2, 0.7); }
  interact('suit_locker', 'ep3', 8, 1.0, 14, 'Vestir traje provisório', locker, { type: 'suit' });
  for (const [x, z] of [[-18, 6], [-16, 9], [22, 4], [-24, -2]]) barrel(x, z);
  for (const [x, z] of [[-28, 14], [26, 16], [-12, 18], [14, 20]]) shroom(x, z, 0, 1.4);
  for (let i = 0; i < 6; i++) tree(-44 + R() * 8, 0 + i * 3.5, 0, 1.1), tree(40 + R() * 6, 0 + i * 3.5, 0, 1.1);
  addLight(0, 6, 6, 0xa6ff8a, 16, 24);
  const leak1 = leakObj('leak_1', -34, 0, 10, 1.2); interact('leak_1', 'ep3', -34, 1.0, 10, 'Selar vazamento', leak1, { type: 'leak', leak: 'leak_1' });
  // margens do canal
  block(-48, -9, 24, 94, 6); block(9, 48, 24, 94, 6);
  for (let z = 30; z < 92; z += 9) { tree(-14 - R() * 26, z + R() * 4, 6, 1.1); tree(14 + R() * 26, z + R() * 4, 6, 1.1); }
  // arcada de entrada e grades
  for (const sx of [-1, 1]) { gx(boxGeo(1.2, 8, 1.2, 1), mats.dark, sx * 9.8, 4, 24); }
  gx(boxGeo(21, 0.9, 1.2, 1), mats.hazard, 0, 8.0, 24);
  // canal e comportas
  const GZ = [46, 70, 94];
  GZ.forEach((z, i) => { const g = addGate('lock_' + (i + 1), 0, z, 18, 5.0); markers.set('lock_' + (i + 1), new THREE.Vector3(X(0), 1, z)); });
  acidPool('canal1', -9, 9, 24, 46, 11); acidPool('canal2', -9, 9, 46, 70, 11); acidPool('canal3', -9, 9, 70, 94, 11);
  // passarelas de descanso (seguras)
  for (const [z0, z1] of [[26.5, 44], [48.5, 68], [72.5, 92]]) { deckAt(-9, -6.2, z0, z1, 0.85); deckAt(6.2, 9, z0, z1, 0.85); }
  // rampinhas de acesso às passarelas
  for (const z of [26.5, 48.5, 72.5]) ramp(-7.6, z - 3.6, 0, -7.6, z, 0.85, 2.4);
  // canos e vazamentos ao longo do canal
  for (let z = 30; z < 92; z += 10) { pipeRun(-9.6, z, -9.6, z + 8, 4.6, 0.3); pipeRun(9.6, z, 9.6, z + 8, 4.2, 0.3); }
  for (const z of [34, 58, 82]) sprayObj(-9.2, 4.2, z, 1);
  addLight(0, 6, 36, 0x8cff5a, 14, 22); 
  // sala de controle (seca)
  block(-48, -20, 94, 124, 14); block(20, 48, 94, 124, 14);
  padAt(-20, 20, 94.5, 124);
  const vm = valveObj(0, 116, Math.PI, mats.red);
  interact('valve_main', 'ep3', 0, 1.2, 116, 'Fechar a válvula-mestra', vm, { type: 'valvemain' });
  sprayObj(0, 2.0, 118.5, 0);
  { const o = ext.sprays[ext.sprays.length - 1] as THREE.Group; ext.mainSpray = o; }
  const m10 = memoryObj(-13, 0, 106); interact('mem_m10', 'memory', -13, 0, 106, 'Registro: ordem de contenção', m10, { memory: 'm10' });
  trigger('r_locks_end', 0, 1.5, 102, 16, 3, 3);
  addLight(0, 6, 108, 0xa6ffcf, 14, 24);
  for (const [x, z] of [[-16, 100], [16, 100], [-16, 120], [16, 120]]) barrel(x, z);
  // portal para a estufa
  block(-34, -9, 120, 126, 14); block(9, 34, 120, 126, 14);

  // =====================================================================
  // SETOR B — Estufa de LÍRIA (3-2)
  // =====================================================================
  block(-48, -34, 124, 262, 14); block(34, 48, 124, 262, 14);
  for (const sx of [-1, 1]) {
    for (let z = 128; z < 258; z += 10) { bx(sx * 33.8, 5, z + 5, 0.3, 10, 9.4, mats.glassPane, { collide: false }); gx(boxGeo(0.5, 10, 0.4, 1), mats.steel, sx * 33.7, 5, z, 0, 0, false); }
    gx(boxGeo(0.7, 0.6, 134, 1), mats.steel, sx * 33.7, 10.2, 193, 0, 0, false);
  }
  for (let z = 130; z < 260; z += 18) gx(new THREE.TorusGeometry(34, 0.35, 6, 24, Math.PI), mats.steel, 0, 0, z, Math.PI / 2, 0, false);
  // piso: canteiros decorativos nas laterais
  for (const sx of [-1, 1]) for (let z = 134; z < 252; z += 24) { bx(sx * 20, 0.3, z, 4, 0.6, 14, mats.slab, { uv: 1 / 3 }); for (let k = 0; k < 4; k++) { shroom(sx * (19 + R() * 2), z + (R() - 0.5) * 12, 0.6, 1.4); } }
  const liriaPlinth = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.3, 14), mats.slab); liriaPlinth.position.set(X(0), 0.15, 176); props.add(liriaPlinth);
  markers.set('liria', new THREE.Vector3(X(0), 0, 176));
  interact('liria', 'ep3', 0, 1.0, 176, 'Falar com LÍRIA', undefined, { type: 'liria' }).radius = 3.2;
  addTerminal('term_gh', 'Bancada da Estufa', -12, 132, 0.2, 'full', 'B', true);
  // monólito de irrigação com 4 lâmpadas (mostram a sequência)
  { const g = new THREE.Group(); g.position.set(X(0), 0, 188);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 7, 12), mats.dark); col.position.y = 3.5; g.add(col);
    const lampMats = [mats.blueL, mats.red, mats.green, mats.yellowL];
    lampMats.forEach((lm, i) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), lm.clone()); l.name = 'seq' + i; l.position.set(Math.cos(i * 1.5708) * 0.95, 5.6, Math.sin(i * 1.5708) * 0.95); g.add(l); });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 24), mats.copper); ring.position.y = 6.6; ring.rotation.x = Math.PI / 2; g.add(ring);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; }); props.add(g);
    physics.addCylinder(X(0), 3.5, 188, 3.5, 1.2); B.addObstacle(X(0), 3.5, 188, 2.4, 7, 2.4);
    animated.push({ obj: ring, fn: (o, t) => { o.rotation.z = t * 0.6; } });
    ext.monolith = g; markers.set('monolith', new THREE.Vector3(X(0), 0, 188)); }
  // válvulas nos quatro cantos do pátio
  const V = [['valve_b', -15, 172, mats.blueL], ['valve_r', 15, 172, mats.red], ['valve_g', -15, 200, mats.green], ['valve_y', 15, 200, mats.yellowL]] as const;
  for (const [id, x, z, m] of V) { const o = valveObj(x, z, x < 0 ? Math.PI / 2 : -Math.PI / 2, m); interact(id, 'ep3', x, 1.2, z, 'Girar válvula', o, { type: 'valve' }); ext.valves[id] = o; }
  const m9 = memoryObj(5, 0, 168); interact('mem_m9', 'memory', 5, 0, 168, 'Caderno de LÍRIA', m9, { memory: 'm9' });
  // canais ácidos com bombas
  acidPool('ch_a', -32, -21, 134, 176, 9); acidPool('ch_b', 21, 32, 182, 224, 9); acidPool('ch_c', -32, -21, 214, 256, 9);
  for (const [id, x, z] of [['pump_a', -26.5, 154], ['pump_b', 26.5, 203], ['pump_c', -26.5, 235]] as const) {
    bx(x, 0.5, z, 4, 1.0, 4, mats.slab, { uv: 1 / 3 });
    const o = pumpObj(x, z, 1.0); interact(id, 'ep3', x, 2.0, z, 'Religar bomba', o, { type: 'pump' }).radius = 3.4; ext.pumps[id] = o;
    const sx = Math.sign(x); bridge(sx * 6, z, x - sx * 2, z, 2.6, 0.9); ramp(sx * 2.6, z, 0, sx * 6, z, 0.9, 2.6);
  }
  // viveiro mecânico (S06)
  { const pad = new THREE.Group(); pad.position.set(X(26), 0, 140);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.5, 14), mats.slab); base.position.y = 0.25; pad.add(base);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 5), mats.lime); st.position.set(Math.cos(a) * 1.8, 0.8, Math.sin(a) * 1.8); pad.add(st); const bud = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mats.spore); bud.position.set(Math.cos(a) * 1.8, 1.15, Math.sin(a) * 1.8); bud.name = 'bud'; pad.add(bud); }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.7, 10), mats.bluePaint); core.position.y = 1.35; pad.add(core);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), mats.lime.clone()); orb.name = 'led'; orb.position.y = 2.5; pad.add(orb);
    props.add(pad); physics.addCylinder(X(26), 1, 140, 1, 0.9); B.addObstacle(X(26), 1, 140, 2, 2, 2);
    animated.push({ obj: orb, fn: (o, t) => { o.position.y = 2.5 + Math.sin(t * 2) * 0.12; } });
    interact('nursery_ctrl', 'ep3', 26, 1.2, 140, 'Ativar controlador do viveiro', pad, { type: 'nursery' }).radius = 3.0; }
  const leak2 = leakObj('leak_2', 31, 0, 244, -1.4); interact('leak_2', 'ep3', 31, 1.0, 244, 'Selar vazamento', leak2, { type: 'leak', leak: 'leak_2' });
  trigger('r_greenhouse', 0, 1.5, 130, 18, 3, 4);
  for (const [x, z] of [[-18, 140], [18, 160], [-18, 190], [18, 222], [-10, 246], [10, 250]]) tree(x, z, 0, 0.9);
  for (const z of [140, 176, 214]) addLight(0, 8, z, z === 176 ? 0xc27bff : 0x9dff7a, 16, 30);
  // saída para a lagoa
  block(-34, -9, 256, 264, 14); block(9, 34, 256, 264, 14);
  gx(boxGeo(20, 1.0, 1.2, 1), mats.hazard, 0, 7.5, 258);

  // =====================================================================
  // SETOR C — Raízes de Metal (3-3): lagoa ácida e ninhos
  // =====================================================================
  padAt(-30, 30, 264, 274);
  acidPool('lagoa', -45, 45, 274, 412, 12);
  const P: [number, number, number, number][] = [
    [-5, 5, 274, 286], [-14, -2, 284, 296], [-24, -11, 294, 308], [-14, -1, 306, 320], [-5, 11, 318, 332], [5, 19, 330, 346],
    [-6, 8, 344, 358], [-20, -3, 356, 372], [-26, -12, 370, 386], [-18, 0, 384, 398], [-6, 6, 396, 410],
  ];
  P.forEach(([x0, x1, z0, z1]) => deckAt(x0, x1, z0, z1, 0.9));
  ramp(0, 267, 0, 0, 274, 0.9, 6); ramp(0, 410, 0.9, 0, 417, 0, 6);
  padAt(-30, 30, 412, 424);
  // torres dos ninhos
  const tower = (nid: string, x0: number, x1: number, z0: number, z1: number, rx: number, rz: number, tx0: number, tz: number) => {
    deckAt(x0, x1, z0, z1, 4.5);
    ramp(rx, rz, 0.9, tx0, tz, 4.5, 4);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    nestObj(nid, cx, 4.5, cz);
  };
  tower('nest_a', -46, -40, 296, 306, -24, 301, -40, 301);
  tower('nest_b', 35, 45, 332, 344, 19, 338, 35, 338);
  tower('nest_c', -46, -40, 372, 384, -26, 378, -40, 378);
  markers.set('nest_a', new THREE.Vector3(X(-43), 4.5, 301)); markers.set('nest_b', new THREE.Vector3(X(40), 4.5, 338)); markers.set('nest_c', new THREE.Vector3(X(-43), 4.5, 378));
  const leak3 = leakObj('leak_3', -43, 4.5, 297.5, 0.4); interact('leak_3', 'ep3', -43, 5.5, 297.5, 'Selar vazamento', leak3, { type: 'leak', leak: 'leak_3' });
  // vegetação da lagoa (troncos emersos, copas)
  for (let z = 290; z < 410; z += 12) for (const sx of [-1, 1]) { const x = sx * (30 + R() * 12); if (Math.abs(x) > 30) tree(x, z + R() * 6, 0, 1.2); }
  for (const z of [296, 340, 380]) addLight(z === 340 ? 12 : -14, 6, z, 0x9dff7a, 14, 26);
  trigger('r_roots', 0, 1.5, 268, 16, 3, 3);
  trigger('r_roots_exit', 0, 1.5, 418, 16, 3, 3);

  // =====================================================================
  // SETOR D — Jardim Contaminado (3-4): lama x passarelas
  // =====================================================================
  addTerminal('term_garden', 'Bancada do Jardim', 0, 430, 0, 'full', 'D', true);
  mudPool('lama', -15, 15, 440, 516);
  acidPool('lago_w', -36, -17, 440, 516, 10); acidPool('lago_e', 17, 36, 440, 516, 10);
  deckAt(-26, -20, 436, 520, 0.9); deckAt(20, 26, 436, 520, 0.9);
  ramp(-23, 430, 0, -23, 436, 0.9, 4); ramp(23, 430, 0, 23, 436, 0.9, 4);
  // pontes às margens (oeste: catalisador; leste: caixa escondida)
  bridge(-26, 478, -38, 478, 3, 0.9); deckAt(-44, -36, 468, 488, 0.9);
  bridge(26, 478, 38, 478, 3, 0.9); deckAt(36, 46, 468, 512, 0.9);
  // plataforma de esporos (nuvem) na ilha do catalisador
  addZone({ id: 'spore_w', kind: 'spore', x: -40, z: 478, r: 7.5, y: 0.9, rate: 9, enabled: true, ttl: Infinity });
  { const m = new THREE.Mesh(new THREE.SphereGeometry(7.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xb6ff7a, transparent: true, opacity: 0.16, depthWrite: false })); m.position.set(X(-40), 0.9, 478); m.name = 'spore_w'; scene.add(m); animated.push({ obj: m, fn: (o, t) => { o.scale.setScalar(1 + Math.sin(t * 1.6) * 0.05); } }); ext.sporeMesh = m; }
  // catalisador
  { const g = new THREE.Group(); g.position.set(X(-42), 0.9, 478);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.4, 12), mats.dark); base.position.y = 0.2; g.add(base);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.3, 14), new THREE.MeshStandardMaterial({ color: 0xc27bff, emissive: 0xa45bff, emissiveIntensity: 1.8, transparent: true, opacity: 0.75, roughness: 0.1 })); cap.name = 'cap'; cap.position.y = 1.1; g.add(cap);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.spore); core.name = 'core'; core.position.y = 1.1; g.add(core);
    props.add(g); physics.addCylinder(X(-42), 1.8, 478, 0.9, 0.7); B.addObstacle(X(-42), 1.5, 478, 1.4, 1.8, 1.4);
    animated.push({ obj: core, fn: (o, t) => { o.rotation.y = t * 2; o.position.y = 1.1 + Math.sin(t * 2.5) * 0.12; } });
    interact('catalyst_pod', 'ep3', -42, 1.9, 478, 'Coletar catalisador', g, { type: 'catalyst' }); addLight(-41, 3.2, 478, 0xc27bff, 16, 18); }
  // caixa escondida (ECHO) e vazamento na margem leste
  const cache = crateObj(41, 0.9, 480, 0.5, true);
  interact('cache_p13b', 'cache', 41, 1.4, 480, 'Caixa lacrada', cache, { scrap: 120, alloy: 1, cells: 1 }, true);
  const leak4 = leakObj('leak_4', 41, 0.9, 505, 3.1); interact('leak_4', 'ep3', 41, 1.9, 505, 'Selar vazamento', leak4, { type: 'leak', leak: 'leak_4' });
  // purificador
  padAt(-16, 16, 520, 540);
  { const g = new THREE.Group(); g.position.set(X(0), 0, 530);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 5, 14), mats.steel); col.position.y = 2.5; g.add(col);
    const tankm = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 2.6, 14), new THREE.MeshStandardMaterial({ color: 0x7dff6a, emissive: 0x3aa820, emissiveIntensity: 0.4, transparent: true, opacity: 0.55, roughness: 0.1 })); tankm.name = 'tank'; tankm.position.y = 3.4; g.add(tankm);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.14, 8, 24), mats.copper); ring.name = 'ring'; ring.position.y = 5.0; ring.rotation.x = Math.PI / 2; g.add(ring);
    const lampP = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mats.red.clone()); lampP.name = 'lamp'; lampP.position.set(0, 1.3, 1.5); g.add(lampP);
    g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; }); props.add(g);
    physics.addCylinder(X(0), 2.5, 530, 2.5, 1.6); B.addObstacle(X(0), 2.5, 530, 3.2, 5, 3.2);
    animated.push({ obj: ring, fn: (o, t) => { o.rotation.z = t * (g.userData.on ? 2.2 : 0.4); } });
    ext.purifier = g; interact('purifier', 'ep3', 0, 1.5, 533.2, 'Inserir catalisador', g, { type: 'purifier' }).radius = 3.0; }
  trigger('r_garden', 0, 1.5, 424, 16, 3, 3);
  for (const z of [452, 484, 508]) { tree(-44, z, 0, 1.2); tree(44, z - 6, 0, 1.2); }
  addLight(0, 7, 478, 0xa6ff8a, 14, 30);

  // =====================================================================
  // SETOR E — Coração Ácido (3-5): arena do chefe e torre
  // =====================================================================
  block(-48, -7, 540, 548, 14); block(7, 48, 540, 548, 14);
  addGate('gate_arena3', 0, 544, 14, 5.2); addGate('gate_exit3', 0, 628, 14, 5.2);
  padAt(-16, 16, 548, 568);
  addTerminal('term_arena3', 'Estação do Coração', -6, 554, 0.3, 'full', 'E', true);
  block(-48, -36, 548, 690, 14); block(36, 48, 548, 690, 14);
  block(-36, -7, 628, 640, 14); block(7, 36, 628, 640, 14);
  const bc = new THREE.Vector3(X(0), 0, 598); const AR = 26;
  acidPool('arena', -26, 26, 572, 626, 13);
  // plataformas da arena
  deckAt(-6, 6, 568, 580, 0.9); deckAt(-19, -9, 593, 603, 0.9); deckAt(9, 19, 593, 603, 0.9); deckAt(-5, 5, 613, 626, 0.9);
  bridge(-3, 580, -12, 593, 3.2, 0.9); bridge(3, 580, 12, 593, 3.2, 0.9); bridge(-11, 603, -3, 614, 3.2, 0.9); bridge(11, 603, 3, 614, 3.2, 0.9);
  ramp(0, 566, 0, 0, 570, 0.9, 6);
  // flores-coração decorativas
  for (const [x, z, s] of [[-30, 580, 2], [30, 590, 2.2], [-32, 612, 1.8], [32, 615, 2]] as const) { tree(x, z, 0, s); }
  addLight(0, 9, 598, 0xc27bff, 22, 40);
  trigger('r_arena35', 0, 1.5, 556, 16, 3, 4);
  markers.set('boss', new THREE.Vector3(bc.x, 0, bc.z));
  // área da torre
  padAt(-18, 18, 640, 690);
  { // console da torre
    const o = panelObj(0, 0, 646, 0, mats.amber, true); interact('tower_console', 'ep3', 0, 1.2, 646, 'Ativar propulsores da torre', o, { type: 'tower' }); }
  deckAt(-6, 6, 656, 666, 2.2); deckAt(-6, 6, 666, 676, 4.4);
  // hélice da torre (gira ao ativar)
  { const g = new THREE.Group(); g.position.set(X(0), 9.4, 686);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 9, 8), mats.steel); mast.position.y = -4.5; g.add(mast);
    const rot = new THREE.Group(); rot.name = 'rotor';
    for (let i = 0; i < 4; i++) { const bl = new THREE.Mesh(boxGeo(6, 0.12, 0.8, 1), mats.copper); bl.rotation.y = (i * Math.PI) / 2; bl.position.set(Math.cos(i * 1.5708) * 3, 0, -Math.sin(i * 1.5708) * 3); bl.rotation.y = (i * Math.PI) / 2; rot.add(bl); }
    g.add(rot); props.add(g); B.addObstacle(X(0), 4, 686, 1, 8, 1);
    animated.push({ obj: rot, fn: (o, t) => { const s = (g.userData.speed as number | undefined) ?? 0.4; o.rotation.y += s * 0.016; } });
    ext.towerRotor = g; }
  bx(0, 0.5, 686, 3, 1.0, 3, mats.dark, { collide: false });
  { const c = crateObj(0, 4.4, 673, 0, false); interact('cache_sky', 'cache', 0, 5.0, 673, 'Caixa do topo', c, { scrap: 200, cells: 2 }); }
  trigger('r_tower_top', 0, 4.4 + 1.6, 671, 10, 3, 8);
  trigger('nursery_done_unused', 0, -50, 0, 1, 1, 1);
  addLight(0, 11, 650, 0xffe08a, 18, 36);
  for (const [x, z] of [[-14, 650], [14, 650], [-14, 680], [14, 680]]) barrel(x, z);

  // luzes e ambientação final
  B.finish(scene);

  // ---------------- navegação ----------------
  const nav = new NavGrid(X(-50), -20, X(50), 700, 1);
  nav.build(B.obstacles);
  for (const g of gates.values()) nav.markBox(g.x - g.w / 2 - 0.6, g.z - 0.6, g.x + g.w / 2 + 0.6, g.z + 0.6, 1);

  // ---------------- spawns ----------------
  const sp = (id: string, def: string, x: number, z: number, sector: string, o: Partial<SpawnDef> & { patrol?: [number, number][] } = {}): SpawnDef => ({ id, def, x: X(x), z, sector, ...o, patrol: o.patrol?.map(([px, pz]) => [X(px), pz] as [number, number]), bounds: o.bounds ? [X(o.bounds[0]), o.bounds[1], X(o.bounds[2]), o.bounds[3]] as [number, number, number, number] : undefined });
  const spawns: SpawnDef[] = [
    sp('a_e11a', 'E11', -14, 10, 'A', { patrol: [[-14, 8], [-4, 16]] }),
    sp('a_e11b', 'E11', 18, 8, 'A', { patrol: [[18, 6], [10, 16]] }),
    sp('a_e12a', 'E12', -10, 108, 'A'), sp('a_e11c', 'E11', 12, 104, 'A', { patrol: [[10, 102], [14, 112]] }),
    sp('b_e11a', 'E11', -10, 150, 'B', { patrol: [[-10, 144], [-4, 158]] }), sp('b_e11b', 'E11', 10, 232, 'B', { patrol: [[10, 226], [4, 240]] }),
    sp('b_e12a', 'E12', 12, 236, 'B'), sp('b_e14a', 'E14', 0, 220, 'B'), sp('b_e13a', 'E13', -16, 214, 'B'),
    sp('b_e15a', 'E15', -6, 244, 'B'), sp('b_e15b', 'E15', 8, 248, 'B'),
    ...[['nur_w1', 'E15', 22, 131, 0], ['nur_w1', 'E15', 30, 131, 1], ['nur_w2', 'E15', 20, 158, 2], ['nur_w2', 'E15', 28, 160, 3], ['nur_w2', 'E11', 32, 150, 4], ['nur_w3', 'E15', 18, 131, 5], ['nur_w3', 'E15', 32, 132, 6], ['nur_w3', 'E15', 24, 160, 7], ['nur_w3', 'E11', 14, 146, 8]].map(([g, d, x, z, i]) => sp('up_' + g + '_' + i, d as string, x as number, z as number, 'B', { group: g as string, noCall: true })),
    sp('c_e11a', 'E11', 0, 280, 'C', { y: 0.9, bounds: [-4, 276, 4, 285] }),
    sp('c_e13a', 'E13', 9, 324, 'C', { y: 0.9 }), sp('c_e13b', 'E13', -16, 366, 'C', { y: 0.9 }), sp('c_e13c', 'E13', -4, 392, 'C', { y: 0.9 }),
    sp('c_e12a', 'E12', 40, 334, 'C', { y: 4.5, bounds: [36, 333, 44, 343] }), sp('c_e12b', 'E12', -43, 376, 'C', { y: 4.5, bounds: [-45, 373, -41, 383] }),
    sp('c_e11b', 'E11', 12, 338, 'C', { y: 0.9, bounds: [6, 331, 18, 345] }), sp('c_e11c', 'E11', -12, 390, 'C', { y: 0.9, bounds: [-17, 385, -1, 397] }),
    sp('c_e15a', 'E15', -8, 330, 'C'), sp('c_e15b', 'E15', 4, 380, 'C'),
    sp('d_e14a', 'E14', 0, 470, 'D'), sp('d_e14b', 'E14', -4, 500, 'D'),
    sp('d_e11a', 'E11', 8, 450, 'D', { patrol: [[8, 446], [-8, 460]] }), sp('d_e11b', 'E11', -8, 490, 'D', { patrol: [[-8, 484], [8, 500]] }),
    sp('d_e12a', 'E12', -23, 450, 'D', { y: 0.9, bounds: [-25.5, 440, -20.5, 458] }), sp('d_e12b', 'E12', 23, 510, 'D', { y: 0.9, bounds: [20.5, 500, 25.5, 516] }),
    sp('d_e13a', 'E13', 23, 470, 'D', { y: 0.9 }), sp('d_e13b', 'E13', -23, 500, 'D', { y: 0.9 }),
    sp('d_e15a', 'E15', 0, 460, 'D'), sp('d_e15b', 'E15', 0, 510, 'D'),
  ];
  const sectors: Sector[] = [
    { id: 'A', name: 'Zona de Vazamento', minZ: -40, maxZ: 124, music: 'swamp' },
    { id: 'B', name: 'Estufa de LÍRIA', minZ: 124, maxZ: 262, music: 'greenhouse' },
    { id: 'C', name: 'Raízes de Metal', minZ: 262, maxZ: 420, music: 'swamp' },
    { id: 'D', name: 'Jardim Contaminado', minZ: 420, maxZ: 543, music: 'swamp' },
    { id: 'E', name: 'Coração Ácido', minZ: 543, maxZ: 720, music: 'swamp' },
  ];
  // animação do ácido (corrente suave) e pulso das luzes
  animated.push({ obj: ground, fn: (_o, t) => { const m = mats.acid.map!; m.offset.set(t * 0.015, t * 0.02); (mats.acid.emissiveMap as THREE.Texture).offset.copy(m.offset); } });
  const cage = new THREE.Group(); scene.add(cage); cage.visible = false;
  const objects = scene.children.filter((c) => !before.has(c));
  ext.sky = sky;
  return {
    builder: B, nav, tex: undefined as any, gates, plates: new Map(), conveyors: [], presses: [], columns: [],
    interactables, triggers, spawns, sectors, terminals, markers, mats: mats as any, animated, lights, sun, hemi,
    cage, anchorDoors: [], bossCenter: bc, arenaRadius: AR, dressing: undefined as any,
    title: 'Pântano Químico', objects, fog: { color: 0x25402a, near: 22, far: Math.max(95, quality.drawDistance * 0.8) }, spawnPoint: new THREE.Vector3(X(0), 0.5, -8), zones, ext,
  };
}
