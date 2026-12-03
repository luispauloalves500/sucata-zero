// Inimigos do Mundo 2 (Cidade Morta): Guarda Semáforo, Drone Vigia, Moto-Patrulha, Torreta Urbana,
// Perseguidor de Telhado e o chefe SENTINELA VIÁRIO — rigs rígidos + clipes (GDD §9.3, §10.2).
import * as THREE from 'three';
import { PAL, mat, mesh, node, rbox, cyl, sph, tor, cone, rivets, clip, gait, type ModelAsset, type Key, type V3, type Ease } from './kit';

export const LOCO_SPEED2: Record<string, { walk?: number; run?: number }> = {
  e06: { walk: 1.3 }, e08: { walk: 2.39, run: 4.78 }, e10: { walk: 2.0, run: 4.2 }, b02: { walk: 2.4 },
};

const k = (t: number, r: Key['r'], p?: Key['p'], e?: Ease): Key => ({ t, r, p, e });
type R3 = Record<string, V3>;

const E = () => ({
  steel: mat('steel', PAL.steel, { rough: 0.4, metal: 0.85 }),
  steelDark: mat('steel_dark', PAL.steelDark, { rough: 0.5, metal: 0.8 }),
  dark: mat('e_dark', 0x23262b, { rough: 0.6, metal: 0.5 }),
  hazard: mat('hazard', PAL.hazard, { rough: 0.55, metal: 0.2 }),
  rubber: mat('rubber', PAL.rubber, { rough: 0.9, metal: 0.0 }),
  copper: mat('z_copper', PAL.copper, { rough: 0.35, metal: 0.9 }),
  redGlow: mat('red_glow', PAL.red, { emissive: PAL.red, ei: 2.4, rough: 0.3, metal: 0 }),
  amberGlow: mat('amber_glow', PAL.amber, { emissive: PAL.amber, ei: 2.0, rough: 0.3, metal: 0 }),
  greenGlow: mat('green_glow', 0x40ff7a, { emissive: 0x40ff7a, ei: 2.0, rough: 0.3, metal: 0 }),
  redDim: mat('red_dim', 0x4a1612, { emissive: 0x4a0f0a, ei: 0.6, rough: 0.4, metal: 0 }),
  amberDim: mat('amber_dim', 0x4a360f, { emissive: 0x4a2f0a, ei: 0.6, rough: 0.4, metal: 0 }),
  greenDim: mat('green_dim', 0x123a1c, { emissive: 0x0a3a16, ei: 0.6, rough: 0.4, metal: 0 }),
  cyan: mat('z_cyan', PAL.zCyan, { emissive: PAL.zCyan, ei: 2.2, rough: 0.3, metal: 0 }),
  glass: mat('z_glass', 0x0b1418, { rough: 0.15, metal: 0.2 }),
  // paleta urbana: azul-petróleo, branco sujo e vermelho de sinalização
  navy: mat('city_navy', 0x2b3d52, { rough: 0.55, metal: 0.45 }),
  navy2: mat('city_navy2', 0x1e2b3a, { rough: 0.6, metal: 0.45 }),
  white: mat('city_white', 0xd5d3c8, { rough: 0.5, metal: 0.2 }),
  stopRed: mat('city_stopred', 0xa8281c, { rough: 0.5, metal: 0.3 }),
  signYellow: mat('city_yellow', 0xd9a21b, { rough: 0.5, metal: 0.3 }),
  concrete: mat('city_concrete', 0x77746c, { rough: 0.9, metal: 0.1 }),
  violet: mat('city_violet', 0x5b3b6e, { rough: 0.55, metal: 0.4 }),
});

type Mats = ReturnType<typeof E>;
interface LegDims { hipY: number; l1: number; l2: number; footH: number; hx: number; thighMat: THREE.Material; shinMat: THREE.Material; footMat: THREE.Material; w: number }
function addLegs(hips: THREE.Object3D, m: Mats, d: LegDims) {
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1;
    const th = node(`thigh${s}`, [d.hx * sx, -0.06, 0], hips);
    th.add(mesh(rbox(d.w, d.l1 * 0.86, d.w * 1.1, 0.04), d.thighMat, [0, -d.l1 * 0.47, 0]));
    const kn = node(`knee${s}`, [0, -d.l1, 0], th);
    kn.add(mesh(sph(d.w * 0.55, 10, 8), m.steel, [0, 0, 0]));
    kn.add(mesh(rbox(d.w * 0.85, d.l2 * 0.84, d.w, 0.03), d.shinMat, [0, -d.l2 * 0.5, 0]));
    const an = node(`ankle${s}`, [0, -d.l2, 0], kn);
    an.add(mesh(sph(0.05, 8, 6), m.steel, [0, 0, 0]));
    an.add(mesh(rbox(d.w * 1.15, 0.08, d.w * 2.0, 0.03), d.footMat, [0, -0.04, 0.04]));
    an.add(mesh(rbox(d.w * 0.9, 0.03, 0.05, 0.01), m.hazard, [0, 0.0, d.w * 1.1]));
  }
}
const restPose = (extra: R3 = {}): R3 => ({ shoulderL: [0, 0, 8], shoulderR: [-10, 0, -8], elbowL: [-25, 0, 0], elbowR: [-30, 0, 0], torso: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], thighL: [0, 0, 0], thighR: [0, 0, 0], kneeL: [0, 0, 0], kneeR: [0, 0, 0], ankleL: [0, 0, 0], ankleR: [0, 0, 0], hips: [0, 0, 0], ...extra });
const mkP = (rest: R3) => (o: R3) => { const r = { ...rest, ...o }; for (const s of ['L', 'R']) if (!o['ankle' + s]) r['ankle' + s] = [-(r['thigh' + s][0] + r['knee' + s][0]), 0, 0]; return r; };

// ======================= E06 — Guarda Semáforo =======================
export function buildE06(): ModelAsset {
  const m = E(); const root = node('E06');
  const hips = node('hips', [0, 1.04, 0], root);
  hips.add(mesh(rbox(0.46, 0.2, 0.32, 0.05), m.navy2, [0, 0, 0]));
  hips.add(mesh(rbox(0.5, 0.05, 0.36, 0.015), m.signYellow, [0, 0.09, 0]));
  const torso = node('torso', [0, 0.1, 0], hips);
  torso.add(mesh(rbox(0.56, 0.62, 0.36, 0.07), m.navy, [0, 0.34, 0]));
  // painel de semáforo no peito: vermelho aceso, âmbar e verde apagados
  torso.add(mesh(rbox(0.26, 0.5, 0.06, 0.03), m.dark, [0, 0.36, 0.19]));
  torso.add(mesh(cyl(0.065, 0.065, 0.04, 14), m.redGlow, [0, 0.5, 0.225], [Math.PI / 2, 0, 0], 'signalR'));
  torso.add(mesh(cyl(0.065, 0.065, 0.04, 14), m.amberDim, [0, 0.36, 0.225], [Math.PI / 2, 0, 0]));
  torso.add(mesh(cyl(0.065, 0.065, 0.04, 14), m.greenDim, [0, 0.22, 0.225], [Math.PI / 2, 0, 0]));
  torso.add(mesh(rbox(0.4, 0.4, 0.16, 0.03), m.steelDark, [0, 0.34, -0.25]));
  torso.add(mesh(cyl(0.035, 0.035, 0.34, 8), m.steel, [0.14, 0.78, -0.27]));
  torso.add(mesh(sph(0.04, 8, 6), m.redGlow, [0.14, 0.97, -0.27]));
  rivets(torso, m.steel, [-0.24, 0.1, 0.184], [0.24, 0.1, 0.184], 6, 0.012);
  const neck = node('neck', [0, 0.68, 0], torso);
  neck.add(mesh(cyl(0.06, 0.07, 0.1, 8), m.steelDark, [0, 0.03, 0]));
  const head = node('head', [0, 0.09, 0], neck);
  head.add(mesh(rbox(0.38, 0.2, 0.26, 0.07), m.navy2, [0, 0.07, 0]));
  head.add(mesh(rbox(0.3, 0.06, 0.03, 0.015), m.amberGlow, [0, 0.08, 0.135], [0, 0, 0], 'visor'));
  head.add(mesh(rbox(0.44, 0.05, 0.32, 0.02), m.white, [0, 0.19, 0.02]));
  head.add(mesh(rbox(0.46, 0.04, 0.2, 0.015), m.signYellow, [0, 0.19, 0.18]));
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1;
    const sh = node(`shoulder${s}`, [0.38 * sx, 0.6, 0], torso);
    sh.add(mesh(rbox(0.24, 0.14, 0.26, 0.05), m.signYellow, [0.03 * sx, 0.03, 0]));
    sh.add(mesh(rbox(0.12, 0.34, 0.12, 0.03), m.steelDark, [0, -0.18, 0]));
    const el = node(`elbow${s}`, [0, -0.38, 0], sh);
    el.add(mesh(rbox(0.14, 0.32, 0.14, 0.03), m.dark, [0, -0.16, 0]));
    el.add(mesh(sph(0.075, 10, 8), m.steel, [0, -0.34, 0]));
    if (s === 'R') {
      const baton = node('baton', [0, -0.36, 0.02], el); baton.rotation.x = Math.PI / 2;
      baton.add(mesh(cyl(0.028, 0.028, 0.8, 8), m.steelDark, [0, 0.32, 0]));
      baton.add(mesh(cyl(0.045, 0.045, 0.14, 8), m.signYellow, [0, 0, 0]));
      baton.add(mesh(cyl(0.04, 0.04, 0.14, 8), m.redGlow, [0, 0.72, 0], [0, 0, 0], 'batonTip'));
    } else {
      // placa de PARE como escudo (octógono vermelho)
      const sg = node('shield', [0.1, -0.5, 0.02], el); sg.rotation.x = 1.45;
      const oct = mesh(cyl(0.42, 0.42, 0.06, 8), m.stopRed, [0, 0, 0], [Math.PI / 2, Math.PI / 8, 0]);
      sg.add(oct);
      sg.add(mesh(cyl(0.36, 0.36, 0.065, 8), m.white, [0, 0, -0.002], [Math.PI / 2, Math.PI / 8, 0]));
      sg.add(mesh(cyl(0.32, 0.32, 0.07, 8), m.stopRed, [0, 0, -0.003], [Math.PI / 2, Math.PI / 8, 0]));
      sg.add(mesh(rbox(0.34, 0.08, 0.075, 0.015), m.white, [0, 0, 0.0]));
      sg.add(mesh(rbox(0.05, 0.4, 0.05, 0.01), m.steelDark, [-0.12, 0, -0.05]));
      rivets(sg, m.steel, [-0.28, -0.28, 0.036], [0.28, -0.28, 0.036], 4, 0.014);
    }
  }
  addLegs(hips, m, { hipY: 0.98, l1: 0.46, l2: 0.42, footH: 0.08, hx: 0.16, thighMat: m.navy, shinMat: m.dark, footMat: m.steelDark, w: 0.15 });
  const rest = restPose({ shoulderL: [-35, 0, 8], elbowL: [-50, 0, 0], shoulderR: [-10, 0, -8] });
  const P = mkP(rest);
  const G = { hipJointY: 0.98, l1: 0.46, l2: 0.42, footH: 0.08, hips: 'hips', legs: [{ thigh: 'thighL', knee: 'kneeL', ankle: 'ankleL' }, { thigh: 'thighR', knee: 'kneeR', ankle: 'ankleR' }] as [any, any], torso: 'torso', neck: 'neck', rest };
  const clips = [
    clip(root, 'idle', 2.6, [k(0, P({ thighL: [-5, 0, 0], kneeL: [8, 0, 0], thighR: [-4, 0, 0], kneeR: [7, 0, 0] }), { hips: [0, -0.01, 0] }), k(1.3, P({ torso: [3, 0, 0], neck: [0, 14, 0], thighL: [-7, 0, 0], kneeL: [12, 0, 0], thighR: [-5, 0, 0], kneeR: [10, 0, 0] }), { hips: [0, -0.025, 0] })]),
    gait(root, 'walk', { ...G, dur: 1.0, D: 1.3, duty: 0.62, fwd: 0.5, drop: -0.05, bob: 0.012, lift: 0.07, run: false, hipYaw: 4, hipRoll: 2, sway: 0.01, lean: 3, twist: 3,
      arms: [{ shoulder: 'shoulderL', elbow: 'elbowL' }, { shoulder: 'shoulderR', elbow: 'elbowR' }], armSwing: 8, elbowBase: -40, elbowSwing: 6 }),
    clip(root, 'alert', 1.0, [k(0, P({})), k(0.35, P({ neck: [-8, 28, 0], torso: [-3, 10, 0], shoulderL: [-70, 0, 10], elbowL: [-70, 0, 0] })), k(0.7, P({ neck: [-8, -28, 0], torso: [-3, -10, 0], shoulderL: [-70, 0, 10], elbowL: [-70, 0, 0] })), k(1.0, P({ shoulderL: [-65, 0, 8], elbowL: [-65, 0, 0] }))], false),
    // golpe de escudo: levanta a placa e empurra
    clip(root, 'windup', 0.75, [k(0, P({})), k(0.45, P({ shoulderR: [-170, 0, -20], elbowR: [-50, 0, 0], shoulderL: [-50, 0, 20], elbowL: [-90, 0, 0], torso: [-8, 22, 0], thighL: [-20, 0, 0], kneeL: [20, 0, 0], thighR: [16, 0, 0], kneeR: [12, 0, 0] }), { hips: [0, -0.04, 0] }), k(0.75, P({ shoulderR: [-176, 0, -20], elbowR: [-55, 0, 0], shoulderL: [-55, 0, 20], elbowL: [-95, 0, 0], torso: [-10, 24, 0], thighL: [-22, 0, 0], kneeL: [22, 0, 0], thighR: [18, 0, 0], kneeR: [14, 0, 0] }), { hips: [0, -0.05, 0] })], false),
    clip(root, 'attack', 0.35, [k(0, P({ shoulderR: [-176, 0, -20], elbowR: [-55, 0, 0], shoulderL: [-55, 0, 20], elbowL: [-95, 0, 0], torso: [-10, 24, 0], thighL: [-22, 0, 0], kneeL: [22, 0, 0] }), { hips: [0, -0.05, 0] }), k(0.1, P({ shoulderR: [-55, 0, 5], elbowR: [-8, 0, 0], shoulderL: [-100, 0, 0], elbowL: [-15, 0, 0], torso: [24, -22, 0], thighL: [-40, 0, 0], kneeL: [40, 0, 0], thighR: [26, 0, 0], kneeR: [10, 0, 0] }), { hips: [0, -0.1, 0.14] }), k(0.35, P({ shoulderR: [-40, 0, 0], shoulderL: [-90, 0, 0], elbowL: [-20, 0, 0], torso: [20, -14, 0], thighL: [-32, 0, 0], kneeL: [32, 0, 0] }), { hips: [0, -0.08, 0.1] })], false),
    // avanço de bloqueio: escudo à frente, corpo inclinado
    clip(root, 'advance', 0.5, [k(0, P({ shoulderL: [-95, 0, 4], elbowL: [-12, 0, 0], shoulderR: [-30, 0, -10], torso: [22, 0, 0], thighL: [-40, 0, 0], kneeL: [36, 0, 0], thighR: [34, 0, 0], kneeR: [48, 0, 0] })), k(0.25, P({ shoulderL: [-95, 0, 4], elbowL: [-12, 0, 0], shoulderR: [-30, 0, -10], torso: [22, 0, 0], thighR: [-40, 0, 0], kneeR: [36, 0, 0], thighL: [34, 0, 0], kneeL: [48, 0, 0] })), k(0.5, P({ shoulderL: [-95, 0, 4], elbowL: [-12, 0, 0], shoulderR: [-30, 0, -10], torso: [22, 0, 0], thighL: [-40, 0, 0], kneeL: [36, 0, 0], thighR: [34, 0, 0], kneeR: [48, 0, 0] }))]),
    clip(root, 'recover', 0.8, [k(0, P({ torso: [24, -12, 0], shoulderL: [-70, 0, 10] }), { hips: [0, -0.1, 0.05] }), k(0.8, P({}), { hips: [0, 0, 0] })], false),
    clip(root, 'hit', 0.3, [k(0, P({})), k(0.08, P({ torso: [-14, 8, 0], neck: [-14, 0, 0] }), { hips: [0, 0, -0.06] }), k(0.3, P({}), { hips: [0, 0, 0] })], false),
    clip(root, 'stagger', 1.5, [k(0, P({})), k(0.15, P({ torso: [-28, 14, 8], neck: [-26, 0, 0], shoulderL: [20, 0, 50], elbowL: [-30, 0, 0], thighL: [-26, 0, 0], kneeL: [46, 0, 0] }), { hips: [0, -0.12, -0.1] }), k(1.0, P({ torso: [30, 0, -8], neck: [18, 18, 0], shoulderL: [10, 0, 20] }), { hips: [0, -0.2, 0.05] }), k(1.5, P({}), { hips: [0, 0, 0] })], false),
    clip(root, 'death', 1.3, [k(0, P({})), k(0.25, P({ torso: [-26, 0, 0], neck: [-26, 0, 0] }), { hips: [0, 0, -0.1] }), k(0.8, P({ torso: [54, 24, 16], neck: [40, 0, 24], thighL: [-90, 0, 0], kneeL: [110, 0, 0], thighR: [-70, 0, 0], kneeR: [120, 0, 0], shoulderL: [20, 0, 60], shoulderR: [30, 0, -60] }), { hips: [0, -0.7, 0] }), k(1.3, P({ torso: [60, 24, 16], neck: [44, 0, 24], thighL: [-95, 0, 0], kneeL: [118, 0, 0], thighR: [-75, 0, 0], kneeR: [125, 0, 0], shoulderL: [20, 0, 60], shoulderR: [30, 0, -60] }), { hips: [0, -0.85, 0] })], false),
  ];
  return { scene: root, clips };
}

// ======================= E07 — Drone Vigia =======================
export function buildE07(): ModelAsset {
  const m = E(); const root = node('E07');
  const body = node('body', [0, 2.3, 0], root);
  body.add(mesh(sph(0.26, 16, 10), m.white, [0, 0, 0], [0, 0, 0], undefined, [1, 0.62, 1]));
  body.add(mesh(rbox(0.4, 0.06, 0.4, 0.02), m.navy, [0, 0.0, 0]));
  body.add(mesh(cyl(0.16, 0.2, 0.12, 14), m.dark, [0, -0.15, 0]));
  body.add(mesh(cyl(0.07, 0.09, 0.06, 12), m.amberGlow, [0, -0.22, 0], [0, 0, 0], 'beamer'));
  body.add(mesh(sph(0.065, 10, 8), m.cyan, [0, 0.01, 0.24], [0, 0, 0], 'eye'));
  const siren = node('siren', [0, 0.2, -0.02], body);
  siren.add(mesh(cyl(0.08, 0.1, 0.05, 12), m.dark, [0, 0, 0]));
  siren.add(mesh(cyl(0.065, 0.065, 0.1, 12), m.redGlow, [0.0, 0.07, 0], [0, 0, 0], 'signalSiren'));
  siren.add(mesh(rbox(0.2, 0.025, 0.05, 0.008), m.white, [0, 0.07, 0]));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const x = Math.cos(a) * 0.4, z = Math.sin(a) * 0.4;
    body.add(mesh(rbox(0.38, 0.04, 0.06, 0.015), m.steelDark, [x / 2, 0.04, z / 2], [0, -a, 0]));
    body.add(mesh(cyl(0.05, 0.05, 0.08, 10), m.dark, [x, 0.06, z]));
    const rot = node(`rotor${i}`, [x, 0.12, z], body);
    rot.add(mesh(rbox(0.34, 0.01, 0.05, 0.004), m.steel, [0, 0, 0]));
    rot.add(mesh(rbox(0.05, 0.01, 0.34, 0.004), m.steel, [0, 0, 0]));
    rot.add(mesh(tor(0.19, 0.012, 4, 20), m.signYellow, [0, -0.01, 0], [Math.PI / 2, 0, 0]));
  }
  const rotA = (t: number): R3 => Object.fromEntries([0, 1, 2, 3].map((i) => [`rotor${i}`, [0, (i % 2 ? -1 : 1) * (t % 360), 0]])) as R3;
  const hov = (d: number, extra: R3 = {}, amp = 0.06, sirenSpin = 0): Key[] => [0, 1, 2, 3, 4].map((i) => k((i / 4) * d, { ...rotA(i * 90), body: [0, 0, 0], siren: [0, i * 90 * sirenSpin, 0], ...extra }, { body: [0, i === 2 ? amp : i % 2 ? amp * 0.5 : 0, 0] }));
  const clips = [
    clip(root, 'idle', 0.25, hov(0.25)),
    clip(root, 'walk', 0.25, hov(0.25, { body: [12, 0, 0] })),
    clip(root, 'alert', 0.5, hov(0.5, { body: [-10, 0, 0] }, 0.1, 4)),
    clip(root, 'windup', 0.25, hov(0.25, { body: [-8, 0, 0] }, 0.02, 2)),
    clip(root, 'attack', 0.25, hov(0.25, { body: [-4, 0, 0] }, 0.02)),
    clip(root, 'hit', 0.25, [k(0, { ...rotA(0), body: [0, 0, 0] }), k(0.06, { ...rotA(90), body: [-25, 0, 20] }), k(0.25, { ...rotA(180), body: [0, 0, 0] })], false),
    clip(root, 'stagger', 1.0, [k(0, { ...rotA(0), body: [0, 0, 0] }, { body: [0, 0, 0] }), k(0.5, { ...rotA(90), body: [20, 0, 40] }, { body: [0, -0.6, 0] }), k(1.0, { ...rotA(180), body: [0, 0, 0] }, { body: [0, 0, 0] })], false),
    clip(root, 'death', 1.0, [k(0, { ...rotA(0), body: [0, 0, 0] }, { body: [0, 0, 0] }), k(0.5, { ...rotA(100), body: [40, 0, 60] }, { body: [0, -1.2, 0] }), k(1.0, { ...rotA(120), body: [80, 0, 100] }, { body: [0, -2.1, 0] })], false),
  ];
  return { scene: root, clips };
}

// ======================= E08 — Moto-Patrulha =======================
export function buildE08(): ModelAsset {
  const m = E(); const root = node('E08');
  const body = node('body', [0, 0.38, 0], root);
  body.add(mesh(rbox(0.36, 0.2, 1.0, 0.07), m.navy, [0, 0.06, 0]));
  body.add(mesh(rbox(0.4, 0.05, 0.7, 0.02), m.white, [0, 0.17, -0.05]));
  body.add(mesh(rbox(0.3, 0.14, 0.34, 0.05), m.dark, [0, 0.0, 0.5]));
  body.add(mesh(sph(0.075, 10, 8), m.amberGlow, [0, 0.07, 0.68], [0, 0, 0], 'headlight'));
  body.add(mesh(rbox(0.3, 0.05, 0.04, 0.012), m.redGlow, [0, 0.12, -0.52]));
  body.add(mesh(cyl(0.025, 0.025, 0.5, 8), m.steel, [0.12, 0.2, 0.55], [0.5, 0, 0]));
  body.add(mesh(cyl(0.025, 0.025, 0.5, 8), m.steel, [-0.12, 0.2, 0.55], [0.5, 0, 0]));
  // escapamentos laterais
  for (const sx of [1, -1]) body.add(mesh(cyl(0.04, 0.05, 0.5, 8), m.steelDark, [0.26 * sx, 0.0, -0.3], [Math.PI / 2, 0, 0]));
  for (const [n, z] of [['wheelF', 0.68], ['wheelB', -0.62]] as const) {
    const w = node(n, [0, 0, z], body);
    w.add(mesh(cyl(0.38, 0.38, 0.17, 20), m.rubber, [0, 0, 0], [0, 0, Math.PI / 2]));
    w.add(mesh(cyl(0.24, 0.24, 0.19, 16), m.steel, [0, 0, 0], [0, 0, Math.PI / 2]));
    w.add(mesh(cyl(0.1, 0.1, 0.21, 10), m.signYellow, [0, 0, 0], [0, 0, Math.PI / 2]));
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; w.add(mesh(rbox(0.2, 0.22, 0.04, 0.01), m.dark, [0, Math.sin(a) * 0.17, Math.cos(a) * 0.17], [-a, 0, 0])); }
  }
  // piloto: tronco ereto, cabeça com visor, braços (o direito leva a lâmina)
  const torso = node('torso', [0, 0.4, -0.12], body);
  torso.add(mesh(rbox(0.38, 0.42, 0.26, 0.06), m.navy, [0, 0.26, 0]));
  torso.add(mesh(rbox(0.22, 0.08, 0.04, 0.015), m.redGlow, [0, 0.34, 0.14]));
  const neck = node('neck', [0, 0.5, 0], torso);
  const head = node('head', [0, 0.06, 0], neck);
  head.add(mesh(rbox(0.3, 0.2, 0.24, 0.07), m.white, [0, 0.07, 0]));
  head.add(mesh(rbox(0.24, 0.07, 0.03, 0.015), m.cyan, [0, 0.08, 0.125], [0, 0, 0], 'visor'));
  head.add(mesh(rbox(0.04, 0.12, 0.24, 0.01), m.stopRed, [0, 0.19, 0]));
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1;
    const sh = node(`shoulder${s}`, [0.26 * sx, 0.42, 0], torso);
    sh.add(mesh(rbox(0.16, 0.1, 0.18, 0.03), m.navy2, [0, 0.02, 0]));
    sh.add(mesh(rbox(0.09, 0.26, 0.09, 0.025), m.steelDark, [0, -0.13, 0]));
    const el = node(`elbow${s}`, [0, -0.28, 0], sh);
    el.add(mesh(rbox(0.1, 0.24, 0.1, 0.025), m.dark, [0, -0.12, 0]));
    el.add(mesh(sph(0.055, 8, 6), m.steel, [0, -0.26, 0]));
    if (s === 'R') {
      const blade = node('blade', [0, -0.27, 0.02], el); blade.rotation.x = Math.PI / 2;
      blade.add(mesh(rbox(0.05, 0.6, 0.012, 0.004), m.steel, [0, 0.3, 0]));
      blade.add(mesh(rbox(0.07, 0.07, 0.03, 0.01), m.signYellow, [0, 0.0, 0]));
      blade.add(mesh(rbox(0.016, 0.5, 0.016, 0.004), m.redGlow, [0, 0.32, 0.01], [0, 0, 0], 'batonTip'));
    }
  }
  const rest = { shoulderL: [-40, 0, 6], shoulderR: [-50, 0, -6], elbowL: [-40, 0, 0], elbowR: [-60, 0, 0], torso: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], body: [0, 0, 0], wheelF: [0, 0, 0], wheelB: [0, 0, 0] } as R3;
  const P = (o: R3) => ({ ...rest, ...o });
  const spin = (dur: number, extra: R3, bounce = 0.0): Key[] => [0, 1, 2, 3, 4].map((i) => k((i / 4) * dur, P({ ...extra, wheelF: [i * 90, 0, 0], wheelB: [i * 90, 0, 0] }), { body: [0, i % 2 ? bounce : 0, 0] }, 'lin'));
  const clips = [
    clip(root, 'idle', 2.0, [k(0, P({ torso: [0, 0, 0] }), { body: [0, 0, 0] }), k(1.0, P({ torso: [3, 8, 0], neck: [0, 10, 0] }), { body: [0, 0.012, 0] })]),
    clip(root, 'walk', 1.0, spin(1.0, { body: [0, 0, 0], torso: [6, 0, 0] }, 0.012)),
    clip(root, 'run', 0.5, spin(0.5, { body: [-4, 0, 0], torso: [18, 0, 0], neck: [-10, 0, 0], shoulderL: [-70, 0, 6], shoulderR: [-70, 0, -6] }, 0.02)),
    clip(root, 'alert', 0.8, [k(0, P({})), k(0.3, P({ neck: [-6, 34, 0], torso: [-2, 12, 0] })), k(0.6, P({ neck: [-6, -34, 0], torso: [-2, -12, 0] })), k(0.8, P({}))], false),
    // pré-carga: levanta a roda dianteira e gira a traseira (marca a faixa de investida)
    clip(root, 'windup', 0.85, [k(0, P({})), k(0.5, P({ body: [-14, 0, 0], torso: [14, 0, 0], shoulderL: [-80, 0, 6], shoulderR: [-80, 0, -6], wheelB: [360, 0, 0] }), { body: [0, 0.1, -0.05] }), k(0.85, P({ body: [-16, 0, 0], torso: [18, 0, 0], shoulderL: [-84, 0, 6], shoulderR: [-84, 0, -6], wheelB: [1080, 0, 0] }), { body: [0, 0.12, -0.08] })], false),
    clip(root, 'charge', 0.5, spin(0.5, { body: [-8, 0, 0], torso: [28, 0, 0], neck: [-16, 0, 0], shoulderL: [-85, 0, 6], shoulderR: [-85, 0, -6], elbowL: [-12, 0, 0], elbowR: [-12, 0, 0] }, 0.015)),
    clip(root, 'windup_s', 0.5, [k(0, P({})), k(0.35, P({ torso: [-6, -30, 0], shoulderR: [-160, 0, -30], elbowR: [-40, 0, 0], neck: [0, 18, 0] })), k(0.5, P({ torso: [-8, -34, 0], shoulderR: [-170, 0, -32], elbowR: [-46, 0, 0], neck: [0, 20, 0] }))], false),
    clip(root, 'swipe', 0.3, [k(0, P({ torso: [-8, -34, 0], shoulderR: [-170, 0, -32], elbowR: [-46, 0, 0] })), k(0.1, P({ torso: [10, 40, 0], shoulderR: [-70, 0, 20], elbowR: [-6, 0, 0], neck: [0, -20, 0] })), k(0.3, P({ torso: [6, 20, 0], shoulderR: [-60, 0, 10] }))], false),
    clip(root, 'recover', 1.5, [k(0, P({ torso: [20, 0, 0] }), { body: [0, 0, 0] }), k(1.5, P({}), { body: [0, 0, 0] })], false),
    clip(root, 'hit', 0.3, [k(0, P({})), k(0.08, P({ torso: [-20, 8, 0], neck: [-18, 0, 0], body: [-6, 0, 0] })), k(0.3, P({}))], false),
    clip(root, 'stagger', 1.4, [k(0, P({})), k(0.2, P({ body: [0, 0, 24], torso: [-20, 0, 0] }), { body: [0, 0.05, 0] }), k(1.0, P({ body: [0, 0, 30], torso: [30, 0, -10], neck: [20, 0, 0] }), { body: [0, 0.02, 0] }), k(1.4, P({}))], false),
    clip(root, 'death', 1.1, [k(0, P({})), k(0.3, P({ body: [0, 0, 40], torso: [-30, 0, 0] }), { body: [0, 0.0, 0] }), k(1.1, P({ body: [0, 0, 82], torso: [40, 0, 30], shoulderL: [20, 0, 50] }), { body: [0, -0.1, 0] })], false),
  ];
  return { scene: root, clips };
}

// ======================= E09 — Torreta Urbana =======================
export function buildE09(): ModelAsset {
  const m = E(); const root = node('E09');
  root.add(mesh(cyl(0.62, 0.7, 0.18, 6), m.concrete, [0, 0.09, 0]));
  root.add(mesh(cyl(0.42, 0.5, 0.2, 6), m.steelDark, [0, 0.28, 0]));
  root.add(mesh(rbox(0.5, 0.05, 0.5, 0.012), m.hazard, [0, 0.4, 0]));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; root.add(mesh(rbox(0.1, 0.5, 0.1, 0.02), m.navy2, [Math.sin(a) * 0.34, 0.5, Math.cos(a) * 0.34], [0, a, 0.0])); }
  const pivot = node('pivot', [0, 1.0, 0], root);
  pivot.add(mesh(cyl(0.2, 0.26, 0.5, 12), m.dark, [0, -0.2, 0]));
  const turret = node('turret', [0, 0.14, 0], pivot);
  turret.add(mesh(rbox(0.7, 0.5, 0.62, 0.1), m.navy, [0, 0.12, 0]));
  turret.add(mesh(rbox(0.74, 0.06, 0.66, 0.02), m.signYellow, [0, 0.4, 0]));
  turret.add(mesh(rbox(0.5, 0.2, 0.06, 0.02), m.dark, [0, 0.16, 0.31]));
  turret.add(mesh(sph(0.08, 10, 8), m.redGlow, [0, 0.17, 0.34], [0, 0, 0], 'eye'));
  turret.add(mesh(cyl(0.1, 0.12, 0.9, 12), m.steelDark, [0, 0.1, 0.7], [Math.PI / 2, 0, 0]));
  turret.add(mesh(tor(0.12, 0.025, 6, 16), m.copper, [0, 0.1, 0.55]));
  turret.add(mesh(tor(0.12, 0.025, 6, 16), m.copper, [0, 0.1, 0.9]));
  turret.add(mesh(cyl(0.07, 0.07, 0.05, 12), m.redGlow, [0, 0.1, 1.16], [Math.PI / 2, 0, 0], 'beamer'));
  turret.add(mesh(rbox(0.1, 0.35, 0.3, 0.02), m.steel, [0.38, 0.1, -0.1]));
  turret.add(mesh(rbox(0.1, 0.35, 0.3, 0.02), m.steel, [-0.38, 0.1, -0.1]));
  turret.add(mesh(cyl(0.012, 0.012, 0.5, 6), m.steel, [0.28, 0.65, -0.2]));
  turret.add(mesh(sph(0.03, 8, 6), m.amberGlow, [0.28, 0.9, -0.2]));
  const rest: R3 = { turret: [0, 0, 0], pivot: [0, 0, 0] };
  const T = (o: R3) => ({ ...rest, ...o });
  const idleKeys = [k(0, T({ turret: [0, -22, 0] })), k(1.8, T({ turret: [0, 22, 0] })), k(3.6, T({ turret: [0, -22, 0] }))];
  const clips = [
    clip(root, 'idle', 3.6, idleKeys),
    clip(root, 'walk', 3.6, idleKeys),
    clip(root, 'run', 3.6, idleKeys),
    clip(root, 'alert', 0.7, [k(0, T({ turret: [10, 0, 0] }), { pivot: [0, -0.15, 0] }), k(0.3, T({ turret: [-6, 14, 0] }), { pivot: [0, 0.05, 0] }), k(0.7, T({ turret: [0, 0, 0] }), { pivot: [0, 0, 0] })], false),
    // laser: recua e carrega (o raio marca o chão antes — ver telegraph)
    clip(root, 'windup', 1.15, [k(0, T({}), { pivot: [0, 0, 0] }), k(0.9, T({ turret: [-10, 0, 0] }), { pivot: [0, 0.1, 0], turret: [0, 0, -0.18] }), k(1.15, T({ turret: [-12, 0, 0] }), { pivot: [0, 0.12, 0], turret: [0, 0, -0.22] })], false),
    clip(root, 'attack', 0.5, [k(0, T({ turret: [-12, 0, 0] }), { turret: [0, 0, -0.22] }), k(0.08, T({ turret: [6, 0, 0] }), { turret: [0, 0, 0.1] }), k(0.5, T({}), { turret: [0, 0, 0] })], false),
    clip(root, 'hit', 0.25, [k(0, T({})), k(0.07, T({ turret: [-8, 12, 6] })), k(0.25, T({}))], false),
    clip(root, 'stagger', 1.2, [k(0, T({})), k(0.2, T({ turret: [-25, 30, 10] }), { pivot: [0, -0.1, 0] }), k(0.9, T({ turret: [20, -40, 14] }), { pivot: [0, -0.18, 0] }), k(1.2, T({}), { pivot: [0, 0, 0] })], false),
    clip(root, 'death', 1.2, [k(0, T({})), k(0.4, T({ turret: [30, 40, 20] }), { pivot: [0, -0.3, 0] }), k(1.2, T({ turret: [55, 70, 30] }), { pivot: [0, -0.7, 0] })], false),
  ];
  return { scene: root, clips };
}

// ======================= E10 — Perseguidor de Telhado =======================
export function buildE10(): ModelAsset {
  const m = E(); const root = node('E10');
  const hips = node('hips', [0, 0.82, 0], root);
  hips.add(mesh(rbox(0.3, 0.16, 0.22, 0.05), m.dark, [0, 0, 0]));
  const torso = node('torso', [0, 0.08, 0], hips);
  torso.add(mesh(rbox(0.36, 0.42, 0.24, 0.06), m.violet, [0, 0.24, 0]));
  torso.add(mesh(rbox(0.2, 0.1, 0.04, 0.015), m.redGlow, [0, 0.32, 0.13]));
  torso.add(mesh(rbox(0.26, 0.3, 0.12, 0.03), m.steelDark, [0, 0.26, -0.17]));
  torso.add(mesh(cone(0.05, 0.28, 6), m.steel, [0.1, 0.5, -0.2], [-0.4, 0, 0]));
  torso.add(mesh(cone(0.05, 0.28, 6), m.steel, [-0.1, 0.5, -0.2], [-0.4, 0, 0]));
  const neck = node('neck', [0, 0.46, 0.02], torso);
  const head = node('head', [0, 0.05, 0.02], neck);
  head.add(mesh(rbox(0.28, 0.14, 0.2, 0.05), m.dark, [0, 0.04, 0.03]));
  head.add(mesh(rbox(0.24, 0.04, 0.02, 0.01), m.redGlow, [0, 0.06, 0.135], [0, 0, 0], 'eye'));
  head.add(mesh(cone(0.04, 0.16, 6), m.steel, [0.1, 0.16, -0.04], [-0.5, 0, 0.2]));
  head.add(mesh(cone(0.04, 0.16, 6), m.steel, [-0.1, 0.16, -0.04], [-0.5, 0, -0.2]));
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1;
    const sh = node(`shoulder${s}`, [0.25 * sx, 0.42, 0], torso);
    sh.add(mesh(rbox(0.14, 0.1, 0.16, 0.03), m.violet, [0.02 * sx, 0.02, 0]));
    sh.add(mesh(rbox(0.08, 0.34, 0.08, 0.02), m.steelDark, [0, -0.17, 0]));
    const el = node(`elbow${s}`, [0, -0.36, 0], sh);
    el.add(mesh(rbox(0.09, 0.3, 0.09, 0.02), m.dark, [0, -0.15, 0]));
    // lâminas
    for (let i = 0; i < 3; i++) el.add(mesh(cone(0.022, 0.3, 4), m.steel, [(i - 1) * 0.04, -0.4, 0.02], [0, 0, 0]).rotateX(Math.PI));
    el.add(mesh(sph(0.05, 8, 6), m.steel, [0, -0.3, 0]));
  }
  addLegs(hips, m, { hipY: 0.74, l1: 0.36, l2: 0.34, footH: 0.06, hx: 0.11, thighMat: m.violet, shinMat: m.dark, footMat: m.steelDark, w: 0.11 });
  const rest = restPose({ shoulderL: [-30, 0, 10], shoulderR: [-30, 0, -10], elbowL: [-50, 0, 0], elbowR: [-50, 0, 0], torso: [14, 0, 0], neck: [-14, 0, 0], thighL: [-12, 0, 0], kneeL: [22, 0, 0], thighR: [-12, 0, 0], kneeR: [22, 0, 0] });
  const P = mkP(rest);
  const G = { hipJointY: 0.74, l1: 0.36, l2: 0.34, footH: 0.06, hips: 'hips', legs: [{ thigh: 'thighL', knee: 'kneeL', ankle: 'ankleL' }, { thigh: 'thighR', knee: 'kneeR', ankle: 'ankleR' }] as [any, any], torso: 'torso', neck: 'neck', rest };
  const clips = [
    clip(root, 'idle', 1.8, [k(0, P({}), { hips: [0, -0.04, 0] }), k(0.9, P({ torso: [18, 6, 0], neck: [-18, 14, 0], shoulderL: [-36, 0, 12], shoulderR: [-26, 0, -12] }), { hips: [0, -0.07, 0] })]),
    gait(root, 'walk', { ...G, dur: 0.72, D: 1.44, duty: 0.6, fwd: 0.5, drop: -0.1, bob: 0.015, lift: 0.1, run: false, hipYaw: 8, hipRoll: 3, sway: 0.01, lean: 14, twist: 8,
      arms: [{ shoulder: 'shoulderL', elbow: 'elbowL' }, { shoulder: 'shoulderR', elbow: 'elbowR' }], armSwing: 18, elbowBase: -50, elbowSwing: 10 }),
    gait(root, 'run', { ...G, dur: 0.46, D: 1.93, duty: 0.34, fwd: 0.42, drop: -0.2, bob: 0.04, lift: 0.22, run: true, hipYaw: 10, hipRoll: 3, lean: 26, twist: 12,
      arms: [{ shoulder: 'shoulderL', elbow: 'elbowL' }, { shoulder: 'shoulderR', elbow: 'elbowR' }], armSwing: 44, elbowBase: -70, elbowSwing: 22 }),
    clip(root, 'alert', 0.8, [k(0, P({})), k(0.25, P({ neck: [-16, 34, 0], torso: [18, 12, 0], shoulderL: [-50, 0, 40], shoulderR: [-50, 0, -40] })), k(0.55, P({ neck: [-16, -34, 0], torso: [18, -12, 0], shoulderL: [-50, 0, 40], shoulderR: [-50, 0, -40] })), k(0.8, P({}))], false),
    // salto: agacha e enrola
    clip(root, 'windup', 0.65, [k(0, P({})), k(0.45, P({ torso: [40, 0, 0], neck: [-30, 0, 0], thighL: [-70, 0, 0], kneeL: [100, 0, 0], thighR: [-70, 0, 0], kneeR: [100, 0, 0], shoulderL: [30, 0, 30], shoulderR: [30, 0, -30], elbowL: [-60, 0, 0], elbowR: [-60, 0, 0] }), { hips: [0, -0.3, 0] }), k(0.65, P({ torso: [44, 0, 0], neck: [-32, 0, 0], thighL: [-76, 0, 0], kneeL: [108, 0, 0], thighR: [-76, 0, 0], kneeR: [108, 0, 0], shoulderL: [34, 0, 34], shoulderR: [34, 0, -34], elbowL: [-60, 0, 0], elbowR: [-60, 0, 0] }), { hips: [0, -0.34, 0] })], false),
    clip(root, 'leap', 0.5, [k(0, P({ torso: [44, 0, 0], thighL: [-76, 0, 0], kneeL: [108, 0, 0], thighR: [-76, 0, 0], kneeR: [108, 0, 0] }), { hips: [0, -0.34, 0] }), k(0.15, P({ torso: [20, 0, 0], neck: [-24, 0, 0], thighL: [-40, 0, 0], kneeL: [40, 0, 0], thighR: [10, 0, 0], kneeR: [30, 0, 0], shoulderL: [-150, 0, 20], shoulderR: [-150, 0, -20], elbowL: [-10, 0, 0], elbowR: [-10, 0, 0] }), { hips: [0, 0, 0] }), k(0.5, P({ torso: [34, 0, 0], thighL: [-60, 0, 0], kneeL: [70, 0, 0], thighR: [-30, 0, 0], kneeR: [50, 0, 0], shoulderL: [-120, 0, 10], shoulderR: [-120, 0, -10] }), { hips: [0, -0.05, 0] })], false),
    clip(root, 'windup_c', 0.4, [k(0, P({})), k(0.3, P({ shoulderR: [-150, 0, -40], elbowR: [-40, 0, 0], torso: [10, 30, 0], shoulderL: [-30, 0, 20] })), k(0.4, P({ shoulderR: [-155, 0, -42], elbowR: [-44, 0, 0], torso: [10, 34, 0] }))], false),
    clip(root, 'claw', 0.3, [k(0, P({ shoulderR: [-155, 0, -42], elbowR: [-44, 0, 0], torso: [10, 34, 0] })), k(0.1, P({ shoulderR: [-60, 0, 30], elbowR: [-6, 0, 0], torso: [30, -30, 0], shoulderL: [-100, 0, -10] }), { hips: [0, -0.1, 0.1] }), k(0.3, P({ torso: [22, -10, 0] }))], false),
    clip(root, 'recover', 0.9, [k(0, P({ torso: [34, -10, 0] }), { hips: [0, -0.22, 0.05] }), k(0.9, P({}), { hips: [0, 0, 0] })], false),
    clip(root, 'hit', 0.3, [k(0, P({})), k(0.08, P({ torso: [-6, 10, 0], neck: [-24, 0, 0] }), { hips: [0, 0, -0.06] }), k(0.3, P({}))], false),
    clip(root, 'stagger', 1.3, [k(0, P({})), k(0.15, P({ torso: [-20, 14, 8], neck: [-30, 0, 0], shoulderL: [20, 0, 50], shoulderR: [30, 0, -50] }), { hips: [0, -0.1, -0.08] }), k(0.8, P({ torso: [40, 0, -8], neck: [10, 20, 0] }), { hips: [0, -0.24, 0.04] }), k(1.3, P({}), { hips: [0, 0, 0] })], false),
    clip(root, 'death', 1.0, [k(0, P({})), k(0.25, P({ torso: [-24, 0, 0], neck: [-26, 0, 0] }), { hips: [0, 0, -0.1] }), k(0.9, P({ torso: [56, 20, 20], neck: [40, 0, 26], thighL: [-90, 0, 0], kneeL: [110, 0, 0], thighR: [-70, 0, 0], kneeR: [120, 0, 0], shoulderL: [20, 0, 60], shoulderR: [30, 0, -60] }), { hips: [0, -0.6, 0] })], false),
  ];
  return { scene: root, clips };
}

// ======================= B02 — SENTINELA VIÁRIO =======================
export function buildB02(): ModelAsset {
  const m = E(); const root = node('B02');
  const base = node('base', [0, 0, 0], root);
  // chassi sobre duas esteiras/rodas largas
  base.add(mesh(rbox(2.6, 0.7, 2.8, 0.2), m.navy2, [0, 1.0, 0]));
  base.add(mesh(rbox(2.7, 0.14, 2.9, 0.05), m.signYellow, [0, 1.38, 0]));
  base.add(mesh(rbox(1.6, 0.4, 0.14, 0.04), m.dark, [0, 1.05, 1.44]));
  base.add(mesh(sph(0.16, 10, 8), m.amberGlow, [0.5, 1.05, 1.52], [0, 0, 0], 'headlight'));
  base.add(mesh(sph(0.16, 10, 8), m.amberGlow, [-0.5, 1.05, 1.52], [0, 0, 0], 'headlight'));
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1;
    base.add(mesh(rbox(0.7, 1.1, 3.2, 0.25), m.rubber, [1.55 * sx, 0.75, 0]));
    const w = node(`wheel${s}`, [1.55 * sx, 0.75, 0], base);
    w.add(mesh(cyl(0.75, 0.75, 0.8, 22), m.rubber, [0, 0, 0], [0, 0, Math.PI / 2]));
    w.add(mesh(cyl(0.48, 0.48, 0.84, 18), m.steel, [0, 0, 0], [0, 0, Math.PI / 2]));
    w.add(mesh(cyl(0.2, 0.2, 0.9, 12), m.signYellow, [0, 0, 0], [0, 0, Math.PI / 2], 'weakAxle'));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; w.add(mesh(rbox(0.82, 0.3, 0.14, 0.03), m.dark, [0, Math.sin(a) * 0.55, Math.cos(a) * 0.55], [-a, 0, 0])); }
  }
  const torso = node('torso', [0, 1.5, 0], root);
  torso.add(mesh(rbox(1.5, 1.9, 1.3, 0.2), m.navy, [0, 1.0, 0]));
  torso.add(mesh(rbox(1.2, 0.2, 1.34, 0.05), m.hazard, [0, 0.2, 0]));
  torso.add(mesh(rbox(0.9, 1.2, 0.14, 0.04), m.dark, [0, 1.15, 0.68]));
  torso.add(mesh(rbox(1.0, 1.0, 0.5, 0.1), m.steelDark, [0, 1.1, -0.85]));
  torso.add(mesh(cyl(0.07, 0.07, 1.4, 8), m.steel, [0.5, 2.5, -0.9]));
  torso.add(mesh(sph(0.1, 8, 6), m.redGlow, [0.5, 3.2, -0.9]));
  rivets(torso, m.steel, [-0.6, 0.35, 0.69], [0.6, 0.35, 0.69], 7, 0.03);
  const head = node('head', [0, 2.1, 0.05], torso);
  head.add(mesh(rbox(1.15, 1.5, 0.9, 0.18), m.dark, [0, 0.7, 0]));
  head.add(mesh(rbox(1.25, 0.12, 1.0, 0.04), m.signYellow, [0, 1.5, 0]));
  head.add(mesh(rbox(1.25, 0.12, 1.0, 0.04), m.signYellow, [0, -0.04, 0]));
  // três lâmpadas de semáforo; o jogo apaga/acende por fase
  for (const [n, y, on, off] of [['signalR', 1.1, m.redGlow, m.redDim], ['signalA', 0.7, m.amberGlow, m.amberDim], ['signalG', 0.3, m.greenGlow, m.greenDim]] as const) {
    head.add(mesh(cyl(0.2, 0.2, 0.1, 18), n === 'signalR' ? on : off, [0, y, 0.48], [Math.PI / 2, 0, 0], n));
    head.add(mesh(tor(0.22, 0.04, 6, 20), m.dark, [0, y, 0.5]));
    head.add(mesh(rbox(0.5, 0.08, 0.3, 0.02), m.dark, [0, y + 0.22, 0.58]));
  }
  head.add(mesh(sph(0.1, 8, 6), m.cyan, [0, 1.4, 0.47], [0, 0, 0], 'eye'));
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1;
    const sh = node(`shoulder${s}`, [0.95 * sx, 1.8, 0], torso);
    sh.add(mesh(rbox(0.5, 0.4, 0.55, 0.1), m.signYellow, [0.05 * sx, 0.05, 0]));
    sh.add(mesh(rbox(0.3, 0.9, 0.3, 0.07), m.steelDark, [0, -0.5, 0]));
    const el = node(`elbow${s}`, [0, -1.0, 0], sh);
    el.add(mesh(sph(0.22, 10, 8), m.steel, [0, 0, 0]));
    el.add(mesh(rbox(0.34, 0.9, 0.34, 0.08), m.dark, [0, -0.5, 0]));
    // braço de cancela listrado (vermelho/branco)
    const bar = node(`bar${s}`, [0, -1.0, 0.1], el);
    for (let i = 0; i < 6; i++) bar.add(mesh(rbox(0.22, 0.22, 0.5, 0.03), i % 2 ? m.white : m.stopRed, [0, 0, 0.25 + i * 0.5]));
    bar.add(mesh(sph(0.14, 8, 6), m.redGlow, [0, 0.0, 3.3]));
  }
  const rest: R3 = { torso: [0, 0, 0], head: [0, 0, 0], shoulderL: [-4, 0, 6], shoulderR: [-4, 0, -6], elbowL: [-30, 0, 0], elbowR: [-30, 0, 0], barL: [-34, 0, 0], barR: [-34, 0, 0], wheelL: [0, 0, 0], wheelR: [0, 0, 0], base: [0, 0, 0] };
  const P = (o: R3) => ({ ...rest, ...o });
  const roll = (dur: number, mult: number, extra: R3, bob = 0.03): Key[] => [0, 1, 2, 3, 4].map((i) => k((i / 4) * dur, P({ ...extra, wheelL: [i * 90 * mult, 0, 0], wheelR: [i * 90 * mult, 0, 0] }), { base: [0, i % 2 ? bob : 0, 0] }, 'lin'));
  const clips = [
    clip(root, 'idle', 3.0, [k(0, P({ head: [0, -8, 0] }), { base: [0, 0, 0] }), k(1.5, P({ head: [0, 10, 0], torso: [2, 0, 0], barL: [-28, 0, 0] }), { base: [0, 0.02, 0] })]),
    clip(root, 'walk', 1.0, roll(1.0, 1, { torso: [3, 0, 0] })),
    clip(root, 'intro', 3.0, [k(0, P({ head: [-30, 0, 0], torso: [-6, 0, 0], shoulderL: [-4, 0, 6], shoulderR: [-4, 0, -6] })), k(1.2, P({ head: [-30, 0, 0] })), k(1.8, P({ head: [8, 0, 0], torso: [10, 0, 0], shoulderL: [-100, 0, 30], shoulderR: [-100, 0, -30], barL: [-10, 0, 0], barR: [-10, 0, 0] }), { base: [0, 0.1, 0] }), k(3.0, P({ head: [0, 0, 0] }))], false),
    clip(root, 'bash_w', 0.9, [k(0, P({})), k(0.65, P({ torso: [-6, 28, 0], shoulderR: [-170, 0, -20], elbowR: [-20, 0, 0], barR: [-10, 0, 0], head: [0, -20, 0] })), k(0.9, P({ torso: [-8, 32, 0], shoulderR: [-176, 0, -22], elbowR: [-22, 0, 0], barR: [-10, 0, 0], head: [0, -22, 0] }))], false),
    clip(root, 'bash', 0.4, [k(0, P({ torso: [-8, 32, 0], shoulderR: [-176, 0, -22], elbowR: [-22, 0, 0], barR: [-10, 0, 0] })), k(0.12, P({ torso: [14, -36, 0], shoulderR: [-60, 0, 30], elbowR: [-4, 0, 0], barR: [-6, 0, 0] })), k(0.4, P({ torso: [8, -18, 0], shoulderR: [-60, 0, 18], barR: [-20, 0, 0] }))], false),
    clip(root, 'charge_w', 1.2, [k(0, P({})), k(0.9, P({ torso: [-12, 0, 0], shoulderL: [-70, 0, 20], shoulderR: [-70, 0, -20], barL: [-6, 0, 0], barR: [-6, 0, 0], wheelL: [360, 0, 0], wheelR: [360, 0, 0] }), { base: [0, 0.0, -0.3] }), k(1.2, P({ torso: [-14, 0, 0], shoulderL: [-72, 0, 20], shoulderR: [-72, 0, -20], barL: [-6, 0, 0], barR: [-6, 0, 0], wheelL: [1080, 0, 0], wheelR: [1080, 0, 0] }), { base: [0, 0.0, -0.4] })], false),
    clip(root, 'charge', 0.3, roll(0.3, 1, { torso: [16, 0, 0], shoulderL: [-80, 0, 14], shoulderR: [-80, 0, -14], barL: [-4, 0, 0], barR: [-4, 0, 0], head: [10, 0, 0] }, 0.04)),
    clip(root, 'volley_w', 0.8, [k(0, P({})), k(0.55, P({ head: [-14, 0, 0], torso: [-10, 0, 0], shoulderL: [-110, 0, 20], shoulderR: [-110, 0, -20], barL: [-40, 0, 0], barR: [-40, 0, 0] })), k(0.8, P({ head: [-16, 0, 0], torso: [-12, 0, 0], shoulderL: [-114, 0, 22], shoulderR: [-114, 0, -22], barL: [-44, 0, 0], barR: [-44, 0, 0] }))], false),
    clip(root, 'volley', 0.6, [k(0, P({ head: [-16, 0, 0], shoulderL: [-114, 0, 22], shoulderR: [-114, 0, -22] })), k(0.12, P({ head: [10, 0, 0], torso: [8, 0, 0], shoulderL: [-96, 0, 14], shoulderR: [-96, 0, -14] })), k(0.6, P({ head: [0, 0, 0], shoulderL: [-90, 0, 12], shoulderR: [-90, 0, -12] }))], false),
    clip(root, 'siren_w', 1.0, [k(0, P({})), k(0.7, P({ torso: [-14, 0, 0], head: [-18, 0, 0], shoulderL: [-170, 0, 40], shoulderR: [-170, 0, -40], barL: [-6, 0, 0], barR: [-6, 0, 0] }), { base: [0, 0.12, 0] }), k(1.0, P({ torso: [-16, 0, 0], head: [-20, 0, 0], shoulderL: [-176, 0, 44], shoulderR: [-176, 0, -44], barL: [-6, 0, 0], barR: [-6, 0, 0] }), { base: [0, 0.15, 0] })], false),
    clip(root, 'siren', 0.9, [k(0, P({ torso: [-16, 0, 0], head: [-20, 0, 0], shoulderL: [-176, 0, 44], shoulderR: [-176, 0, -44] }), { base: [0, 0.15, 0] }), k(0.15, P({ torso: [18, 0, 0], head: [12, 0, 0], shoulderL: [-40, 0, 30], shoulderR: [-40, 0, -30], barL: [-30, 0, 0], barR: [-30, 0, 0] }), { base: [0, -0.1, 0] }), k(0.9, P({ torso: [8, 0, 0], shoulderL: [-30, 0, 20], shoulderR: [-30, 0, -20] }), { base: [0, 0, 0] })], false),
    clip(root, 'stunned', 1.6, [k(0, P({ torso: [26, 0, 6], head: [30, 0, 10], shoulderL: [30, 0, 40], shoulderR: [20, 0, -30], barL: [-60, 0, 0], barR: [-70, 0, 0] }), { base: [0, -0.15, 0] }), k(0.8, P({ torso: [30, 0, -6], head: [34, 12, -10], shoulderL: [24, 0, 34], shoulderR: [26, 0, -36], barL: [-62, 0, 0], barR: [-66, 0, 0] }), { base: [0, -0.18, 0] })]),
    clip(root, 'death', 2.4, [k(0, P({})), k(0.6, P({ torso: [-20, 8, 0], head: [-30, 0, 0], shoulderL: [-100, 0, 40], shoulderR: [-100, 0, -40] }), { base: [0, 0.1, 0] }), k(1.6, P({ torso: [50, 0, 12], head: [60, 0, 16], shoulderL: [30, 0, 50], shoulderR: [40, 0, -50], barL: [-80, 0, 0], barR: [-70, 0, 0] }), { base: [0, -0.35, 0] }), k(2.4, P({ torso: [64, 0, 14], head: [70, 0, 18], shoulderL: [30, 0, 52], shoulderR: [40, 0, -52], barL: [-84, 0, 0], barR: [-74, 0, 0] }), { base: [0, -0.5, 0] })], false),
  ];
  return { scene: root, clips };
}

export const MODEL_BUILDERS2: Record<string, () => ModelAsset> = { e06: buildE06, e07: buildE07, e08: buildE08, e09: buildE09, e10: buildE10, b02: buildB02 };
