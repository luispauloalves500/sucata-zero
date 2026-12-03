// Folha de poses: renderiza cada personagem em poses-chave de seus clipes (antes/depois de animação).
// Uso: npx vite (raiz do projeto) e abrir /tools/posesheet/?rows=z01,e01,...
import * as THREE from 'three';
import { Assets } from '../../src/engine/assets';
import { Robot } from '../../src/player/robot';
import { makeEnvironment } from '../../src/engine/env';

type Cell = { clip: string; t: number | 'end' | 'contact'; label?: string };
const Z: Cell[] = [
  { clip: 'idle', t: 0.6 }, { clip: 'walk', t: 0 }, { clip: 'walk', t: 0.16 }, { clip: 'run', t: 0 }, { clip: 'run', t: 0.12 }, { clip: 'sprint', t: 0.06 },
  { clip: 'jump', t: 0.1 }, { clip: 'fall', t: 0.2 }, { clip: 'land', t: 0.07 }, { clip: 'dodge', t: 0.08 }, { clip: 'block', t: 0.1 }, { clip: 'parry', t: 0.08 },
  { clip: 'atk1', t: 0.06, label: 'atk1 antecip.' }, { clip: 'atk1', t: 0.1, label: 'atk1 contato' }, { clip: 'atk2', t: 0.12, label: 'atk2 contato' }, { clip: 'atk3', t: 0.18, label: 'atk3 contato' },
  { clip: 'heavy', t: 0.42, label: 'pesado antecip.' }, { clip: 'heavy', t: 0.46, label: 'pesado contato' }, { clip: 'hatk3', t: 0.27, label: 'martelo 3' }, { clip: 'shoot', t: 0.17 }, { clip: 'hit', t: 0.05 }, { clip: 'death', t: 'end' }, { clip: 'equip', t: 0.7 },
];
const ENEMY: Cell[] = [
  { clip: 'idle', t: 0.5 }, { clip: 'walk', t: 0.25 }, { clip: 'run', t: 0.2 }, { clip: 'alert', t: 0.3 }, { clip: 'windup', t: 'end' }, { clip: 'attack', t: 'contact' },
  { clip: 'hit', t: 0.08 }, { clip: 'stagger', t: 0.3 }, { clip: 'death', t: 'end' },
];
const BOSS: Cell[] = [
  { clip: 'idle', t: 0.5 }, { clip: 'walk', t: 0.4 }, { clip: 'intro', t: 'contact' }, { clip: 'stomp_w', t: 'end' }, { clip: 'stomp', t: 'contact' }, { clip: 'swing_w', t: 'end' }, { clip: 'charge_w', t: 'end' }, { clip: 'charge', t: 0.2 }, { clip: 'stunned', t: 0.3 }, { clip: 'death', t: 'end' },
];
const q = new URLSearchParams(location.search);
const rows = (q.get('rows') ?? 'z01,e01,e02,e03,e04,e05,b01').split(',');
const CW = +(q.get('cw') ?? 150), CH = +(q.get('ch') ?? 190);
const YAW = +(q.get('yaw') ?? 0.65);
const ONLY = q.get('clips')?.split(',') ?? null;
const canvas = document.getElementById('c') as HTMLCanvasElement;
const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
r.shadowMap.enabled = false;
const assets = new Assets();
await assets.loadAll(() => {});
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x22262c);
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a2c22, 1.2));
const sun = new THREE.DirectionalLight(0xffeedd, 2.4); sun.position.set(3, 6, 5); scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
try { scene.environment = makeEnvironment(r, new THREE.Texture()); } catch {}
const cols = ONLY ? ONLY.length : Math.max(...rows.map((id) => (id === 'z01' ? Z : id.startsWith('b') ? BOSS : ENEMY).length));
r.setSize(CW * cols + 110, CH * rows.length, false); canvas.style.width = `${CW * cols + 110}px`; canvas.style.height = `${CH * rows.length}px`;
r.setScissorTest(true);
const grid = document.getElementById('grid')!;
const cam = new THREE.PerspectiveCamera(30, CW / CH, 0.1, 200);
const contactOf = (c: THREE.AnimationClip) => {
  // instante de maior velocidade angular (golpe) — aproximação pela maior variação entre amostras
  let best = 0, bt = c.duration * 0.4; const n = 40; let prev: number[] | null = null;
  const vals = (t: number) => c.tracks.filter((tr) => tr.name.endsWith('.quaternion')).flatMap((tr) => { const i = tr.createInterpolant(); return Array.from(i.evaluate(t) as Float32Array); });
  for (let i = 0; i <= n; i++) { const t = (c.duration * i) / n; const v = vals(t); if (prev) { let d = 0; for (let k = 0; k < v.length; k++) d += Math.abs(v[k] - prev[k]); if (d > best) { best = d; bt = t; } } prev = v; }
  return bt;
};
rows.forEach((id, ri) => {
  const cells = ONLY ? ONLY.map((x) => { const [clip, t] = x.split(':'); return { clip, t: t === 'end' ? 'end' as const : t === 'contact' ? 'contact' as const : +t } as Cell; }) : id === 'z01' ? Z : id.startsWith('b') ? BOSS : ENEMY;
  const lab = document.createElement('div'); lab.className = 'row'; lab.textContent = id.toUpperCase(); lab.style.left = '8px'; lab.style.top = `${ri * CH + CH / 2 - 8}px`; grid.appendChild(lab);
  cells.forEach((cell, ci) => {
    let root: THREE.Object3D; let clips: THREE.AnimationClip[];
    if (id === 'z01') { const rb = new Robot(assets); rb.setLoadout({ head: 'P02', armL: 'P06', armR: 'P11', legs: 'P17', body: 'P23', core: 'P27', ...Object.fromEntries((q.get('lo') ?? '').split(',').filter(Boolean).map((x) => x.split(':'))) }); rb.mixer.stopAllAction(); root = rb.root; clips = assets.get('z01').clips; }
    else { const inst = assets.instance(id); root = inst.root; clips = inst.clips; }
    const c = clips.find((x) => x.name === cell.clip);
    const L = document.createElement('div'); L.className = 'lab'; L.style.left = `${110 + ci * CW + 6}px`; L.style.top = `${ri * CH + 4}px`;
    L.textContent = (cell.label ?? cell.clip) + (c ? '' : ' (—)'); grid.appendChild(L);
    if (!c) return;
    const mixer = new THREE.AnimationMixer(root);
    const t = cell.t === 'end' ? c.duration : cell.t === 'contact' ? contactOf(c) : Math.min(c.duration, cell.t);
    const a = mixer.clipAction(c); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play(); mixer.setTime(Math.max(0.0001, t - 1e-4));
    root.rotation.y = YAW;
    scene.add(root); root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root); const size = box.getSize(new THREE.Vector3()); const ctr = box.getCenter(new THREE.Vector3());
    const h = Math.max(size.y, size.x * 0.8, 0.6) * 1.25;
    const dist = h / 2 / Math.tan((cam.fov * Math.PI) / 360) * 1.05;
    cam.position.set(ctr.x + 0.15 * dist, ctr.y + h * 0.12, ctr.z + dist); cam.lookAt(ctr.x, Math.max(h * 0.4, ctr.y), ctr.z); cam.updateProjectionMatrix();
    const x = 110 + ci * CW, y = (rows.length - 1 - ri) * CH;
    r.setViewport(x, y, CW, CH); r.setScissor(x, y, CW, CH);
    r.render(scene, cam);
    scene.remove(root);
  });
});
(window as any).__size = [CW * cols + 110, CH * rows.length];
(window as any).__done = true;
