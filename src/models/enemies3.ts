// Inimigos do Mundo 3 (Pântano Químico): Sanguessuga Mecânica, Lançador de Ácido, Raiz Condutora, Guarda-Estufa,
// Vespa de Hélice, a MATRIARCA CORROSIVA e a NPC LÍRIA — rigs rígidos + clipes com animação real (GDD §9.4, §10.3).
import * as THREE from 'three';
import { PAL, mat, mesh, node, rbox, cyl, sph, tor, cone, rivets, clip, type ModelAsset, type Key, type V3, type Ease } from './kit';

export const LOCO_SPEED3: Record<string, { walk?: number; run?: number }> = {
  e11: { walk: 2.2, run: 5.6 }, e12: { walk: 1.4 }, e14: { walk: 1.4 }, e15: { walk: 3.2, run: 5.8 }, b03: { walk: 2.2 },
};

const k = (t: number, r: Key['r'], p?: Key['p'], e?: Ease): Key => ({ t, r, p, e });
type R3 = Record<string, V3>;
const TAU = Math.PI * 2;

const S = () => ({
  steel: mat('steel', PAL.steel, { rough: 0.4, metal: 0.85 }),
  steelDark: mat('steel_dark', PAL.steelDark, { rough: 0.5, metal: 0.8 }),
  dark: mat('e_dark', 0x23262b, { rough: 0.6, metal: 0.5 }),
  rubber: mat('rubber', PAL.rubber, { rough: 0.9, metal: 0.0 }),
  copper: mat('z_copper', PAL.copper, { rough: 0.35, metal: 0.9 }),
  hazard: mat('hazard', PAL.hazard, { rough: 0.55, metal: 0.2 }),
  amberGlow: mat('amber_glow', PAL.amber, { emissive: PAL.amber, ei: 2.0, rough: 0.3, metal: 0 }),
  redGlow: mat('red_glow', PAL.red, { emissive: PAL.red, ei: 2.4, rough: 0.3, metal: 0 }),
  cyan: mat('z_cyan', PAL.zCyan, { emissive: PAL.zCyan, ei: 2.2, rough: 0.3, metal: 0 }),
  // paleta do pântano: verde-ácido, lilás, âmbar e silhuetas negras
  acid: mat('sw_acid', 0x7dff3a, { emissive: 0x58e01a, ei: 2.4, rough: 0.3, metal: 0 }),
  acidDim: mat('sw_acid_dim', 0x2e5a1c, { emissive: 0x1e5a0e, ei: 0.7, rough: 0.4, metal: 0 }),
  glassGreen: mat('sw_glass', 0x3c8f45, { emissive: 0x1c6a28, ei: 0.8, rough: 0.12, metal: 0.1 }),
  lilac: mat('sw_lilac', 0x8a5fb8, { rough: 0.5, metal: 0.35 }),
  lilacGlow: mat('sw_lilac_glow', 0xc08aff, { emissive: 0xa064f0, ei: 2.2, rough: 0.3, metal: 0 }),
  moss: mat('sw_moss', 0x3f5a35, { rough: 0.8, metal: 0.25 }),
  mossDark: mat('sw_moss_dark', 0x26361f, { rough: 0.85, metal: 0.3 }),
  rustG: mat('sw_rustg', 0x6b5a2f, { rough: 0.85, metal: 0.45 }),
  bark: mat('sw_bark', 0x2b2622, { rough: 0.9, metal: 0.2 }),
  amber: mat('sw_amber', 0xd88a1c, { rough: 0.3, metal: 0.4 }),
  petal: mat('sw_petal', 0xb06ae0, { rough: 0.4, metal: 0.5 }),
  white: mat('sw_white', 0xd8dccf, { rough: 0.5, metal: 0.25 }),
  yellowGlow: mat('sw_yellow', 0xffe14a, { emissive: 0xffd21a, ei: 2.2, rough: 0.3, metal: 0 }),
});
type Mats = ReturnType<typeof S>;

/** ciclo senoidal: n quadros por período d, pose = f(fase 0..1) */
const cyc = (n: number, d: number, f: (ph: number) => R3, pf?: (ph: number) => Record<string, V3>): Key[] => Array.from({ length: n }, (_, i) => k((i / n) * d, f(i / n), pf?.(i / n), 'lin'));
const sn = (ph: number, off = 0) => Math.sin((ph + off) * TAU);

// ======================= E11 — Sanguessuga Mecânica =======================
export function buildE11(): ModelAsset {
  const m = S(); const root = node('E11');
  const base = node('base', [0, 0.34, 0], root);
  const segs: THREE.Object3D[] = [];
  let prev: THREE.Object3D = base;
  for (let i = 0; i < 4; i++) {
    const sg = node(`seg${i}`, [0, 0, i === 0 ? 0 : -0.42], prev);
    const r = [0.26, 0.31, 0.29, 0.2][i];
    sg.add(mesh(sph(r, 14, 10), i % 2 ? m.mossDark : m.moss, [0, 0, 0], [0, 0, 0], undefined, [1, 0.82, 1.45]));
    sg.add(mesh(tor(r * 0.95, 0.025, 6, 18), m.rustG, [0, 0, 0], [0, Math.PI / 2, 0], undefined, [0.8, 1, 1.4]));
    sg.add(mesh(rbox(0.12, 0.03, 0.34, 0.01), m.acidDim, [0, r * 0.78, 0]));
    // pernas curtas em pares
    if (i < 3) for (const s of ['L', 'R'] as const) {
      const sx = s === 'L' ? 1 : -1;
      const leg = node(`leg${s}${i}`, [0.24 * sx, -0.05, 0], sg);
      leg.add(mesh(cyl(0.025, 0.02, 0.3, 6), m.steelDark, [0.08 * sx, -0.13, 0], [0, 0, 0.5 * sx]));
      leg.add(mesh(cone(0.03, 0.1, 6), m.copper, [0.16 * sx, -0.3, 0], [Math.PI, 0, 0]));
    }
    segs.push(sg); prev = sg;
  }
  // cabeça com boca circular (maw) cheia de lâminas e olhos verdes
  const head = node('headN', [0, 0.02, 0.4], segs[0]);
  head.add(mesh(sph(0.22, 14, 10), m.moss, [0, 0, 0], [0, 0, 0], undefined, [1.0, 0.8, 1.1]));
  const maw = node('maw', [0, -0.03, 0.2], head);
  maw.add(mesh(tor(0.13, 0.04, 8, 16), m.steelDark, [0, 0, 0]));
  const blades = node('mawBlades', [0, 0, 0], maw);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; blades.add(mesh(cone(0.025, 0.1, 5), m.steel, [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.0], [0, 0, 0], undefined)); blades.children[i].rotation.set(0, 0, a + Math.PI / 2); }
  maw.add(mesh(cyl(0.06, 0.06, 0.03, 10), m.redGlow, [0, 0, -0.02], [Math.PI / 2, 0, 0]));
  for (const sx of [1, -1]) {
    head.add(mesh(sph(0.045, 8, 6), m.acid, [0.1 * sx, 0.1, 0.14], [0, 0, 0], 'eye'));
    head.add(mesh(cyl(0.008, 0.008, 0.2, 5), m.steel, [0.12 * sx, 0.2, 0.0], [0, 0, 0.2 * sx]));
  }
  // cauda: ventosa com tanque de sangue/energia
  segs[3].add(mesh(cyl(0.12, 0.16, 0.14, 12), m.rustG, [0, 0, -0.36], [Math.PI / 2, 0, 0]));
  segs[3].add(mesh(sph(0.09, 10, 8), m.acid, [0, 0.12, -0.2]));
  const rest: R3 = { base: [0, 0, 0], seg0: [0, 0, 0], seg1: [0, 0, 0], seg2: [0, 0, 0], seg3: [0, 0, 0], headN: [0, 0, 0], maw: [0, 0, 0], mawBlades: [0, 0, 0] };
  const legsRest: R3 = {}; for (const s of ['L', 'R']) for (let i = 0; i < 3; i++) legsRest[`leg${s}${i}`] = [0, 0, 0];
  const P = (o: R3): R3 => ({ ...rest, ...legsRest, ...o });
  const spin = (ph: number, rev = 1): R3 => ({ mawBlades: [0, 0, ph * 360 * rev] });
  const scut = (d: number, amp: number, lamp: number): Key[] => cyc(10, d, (ph) => {
    const o: R3 = { ...spin(ph, 2), seg0: [0, sn(ph) * amp, 0], seg1: [0, sn(ph, -0.15) * amp, 0], seg2: [0, sn(ph, -0.3) * amp, 0], seg3: [0, sn(ph, -0.45) * amp, 0], headN: [sn(ph, 0.25) * 6, -sn(ph) * amp * 0.6, 0] };
    for (const s of ['L', 'R'] as const) for (let i = 0; i < 3; i++) o[`leg${s}${i}`] = [sn(ph, (s === 'L' ? 0 : 0.5) + i * 0.17) * lamp, 0, 0];
    return P(o);
  }, (ph) => ({ base: [0, Math.abs(sn(ph * 2)) * 0.03, 0] }));
  const clips = [
    clip(root, 'idle', 2.4, cyc(8, 2.4, (ph) => P({ ...spin(ph, 1), seg0: [sn(ph) * 3, 0, 0], seg2: [sn(ph, 0.2) * 4, 0, 0], headN: [sn(ph, 0.3) * 6, sn(ph * 2) * 8, 0], maw: [0, 0, 0] }), (ph) => ({ base: [0, sn(ph) * 0.015, 0] }))),
    clip(root, 'walk', 0.9, scut(0.9, 14, 40)),
    clip(root, 'run', 0.5, scut(0.5, 20, 55)),
    clip(root, 'alert', 0.7, [k(0, P({ headN: [0, 0, 0] })), k(0.3, P({ headN: [-28, 0, 0], seg0: [-22, 0, 0], seg1: [-10, 0, 0], mawBlades: [0, 0, 200] }), { base: [0, 0.08, 0] }), k(0.7, P({ headN: [-10, 0, 0], mawBlades: [0, 0, 360] }))], false),
    clip(root, 'windup', 0.55, [k(0, P({})), k(0.4, P({ headN: [-30, 0, 0], seg0: [-26, 0, 0], seg1: [-16, 0, 0], seg2: [-8, 0, 0], maw: [0, 0, 0], mawBlades: [0, 0, 420] }), { base: [0, 0.14, -0.1] }), k(0.55, P({ headN: [-34, 0, 0], seg0: [-30, 0, 0], seg1: [-18, 0, 0], mawBlades: [0, 0, 600] }), { base: [0, 0.16, -0.14] })], false),
    clip(root, 'attack', 0.3, [k(0, P({ headN: [-30, 0, 0], seg0: [-28, 0, 0], mawBlades: [0, 0, 0] }), { base: [0, 0.16, -0.14] }), k(0.08, P({ headN: [22, 0, 0], seg0: [14, 0, 0], seg1: [8, 0, 0], mawBlades: [0, 0, 400] }), { base: [0, -0.04, 0.34] }), k(0.3, P({ mawBlades: [0, 0, 900] }), { base: [0, 0, 0.1] })], false),
    clip(root, 'windup_l', 0.7, [k(0, P({})), k(0.55, P({ seg0: [-8, 0, 0], seg1: [10, 0, 0], seg2: [26, 0, 0], seg3: [30, 0, 0], headN: [-12, 0, 0] }), { base: [0, -0.1, -0.12] }), k(0.7, P({ seg1: [14, 0, 0], seg2: [32, 0, 0], seg3: [36, 0, 0], headN: [-14, 0, 0] }), { base: [0, -0.12, -0.14] })], false),
    clip(root, 'leap', 0.5, [k(0, P({ seg1: [14, 0, 0], seg2: [32, 0, 0] }), { base: [0, -0.12, -0.14] }), k(0.12, P({ headN: [18, 0, 0], seg0: [10, 0, 0], seg2: [-8, 0, 0], mawBlades: [0, 0, 500] }), { base: [0, 0.3, 0.1] }), k(0.5, P({ headN: [10, 0, 0], mawBlades: [0, 0, 1100] }), { base: [0, 0, 0] })], false),
    clip(root, 'recover', 0.6, [k(0, P({ headN: [10, 0, 0] }), { base: [0, -0.04, 0.08] }), k(0.6, P({}), { base: [0, 0, 0] })], false),
    clip(root, 'hit', 0.25, [k(0, P({})), k(0.06, P({ seg0: [0, 24, 0], seg1: [0, -22, 0], headN: [-14, 30, 10] })), k(0.25, P({}))], false),
    clip(root, 'stagger', 1.0, [k(0, P({})), k(0.2, P({ seg0: [0, 38, 0], seg1: [0, -40, 0], seg2: [0, 36, 0], headN: [30, 40, 20] }), { base: [0, -0.08, 0] }), k(0.7, P({ seg0: [0, -38, 0], seg1: [0, 40, 0], headN: [20, -30, -20] }), { base: [0, -0.1, 0] }), k(1.0, P({}))], false),
    clip(root, 'death', 1.2, [k(0, P({})), k(0.3, P({ seg0: [0, 44, 40], seg1: [0, -50, 50], headN: [40, 40, 60] }), { base: [0, -0.06, 0] }), k(1.2, P({ seg0: [0, 30, 150], seg1: [0, -30, 170], seg2: [0, 20, 160], seg3: [0, -20, 140], headN: [30, 0, 160], mawBlades: [0, 0, 300] }), { base: [0, -0.26, 0] })], false),
  ];
  return { scene: root, clips };
}

// ======================= E12 — Lançador de Ácido =======================
function bipedLegs(hips: THREE.Object3D, m: Mats, o: { hx: number; l1: number; l2: number; w: number; mat: THREE.Material; foot: THREE.Material }) {
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1;
    const th = node(`thigh${s}`, [o.hx * sx, -0.05, 0], hips);
    th.add(mesh(rbox(o.w, o.l1 * 0.9, o.w * 1.05, 0.04), o.mat, [0, -o.l1 * 0.47, 0]));
    const kn = node(`knee${s}`, [0, -o.l1, 0], th);
    kn.add(mesh(sph(o.w * 0.55, 10, 8), m.steel, [0, 0, 0]));
    kn.add(mesh(rbox(o.w * 0.85, o.l2 * 0.88, o.w, 0.03), m.steelDark, [0, -o.l2 * 0.5, 0]));
    const an = node(`ankle${s}`, [0, -o.l2, 0], kn);
    an.add(mesh(rbox(o.w * 1.2, 0.08, o.w * 2.1, 0.03), o.foot, [0, -0.04, 0.05]));
  }
}
const walkP = (ph: number, amp: number, kn: number, lean = 0): R3 => {
  const a = sn(ph), b = -a;
  return { thighL: [a * amp + lean, 0, 0], thighR: [b * amp + lean, 0, 0], kneeL: [Math.max(0, -Math.cos(ph * TAU)) * kn + 4, 0, 0], kneeR: [Math.max(0, Math.cos(ph * TAU)) * kn + 4, 0, 0], ankleL: [-(a * amp) * 0.4, 0, 0], ankleR: [-(b * amp) * 0.4, 0, 0] };
};
export function buildE12(): ModelAsset {
  const m = S(); const root = node('E12');
  const hips = node('hips', [0, 0.98, 0], root);
  hips.add(mesh(rbox(0.5, 0.22, 0.4, 0.06), m.mossDark, [0, 0, 0]));
  bipedLegs(hips, m, { hx: 0.18, l1: 0.5, l2: 0.46, w: 0.17, mat: m.moss, foot: m.rustG });
  const torso = node('torso', [0, 0.1, 0], hips);
  torso.add(mesh(rbox(0.62, 0.6, 0.46, 0.08), m.rustG, [0, 0.32, 0.0]));
  torso.add(mesh(rbox(0.66, 0.06, 0.5, 0.02), m.hazard, [0, 0.1, 0]));
  rivets(torso, m.steel, [-0.26, 0.5, 0.235], [0.26, 0.5, 0.235], 6, 0.013);
  // tanque de ácido nas costas: vidro verde com bolhas animadas
  const tank = node('tank', [0, 0.38, -0.36], torso);
  tank.add(mesh(cyl(0.3, 0.3, 0.7, 16), m.glassGreen, [0, 0.0, 0]));
  tank.add(mesh(tor(0.3, 0.025, 6, 20), m.steelDark, [0, 0.3, 0], [Math.PI / 2, 0, 0]));
  tank.add(mesh(tor(0.3, 0.025, 6, 20), m.steelDark, [0, -0.3, 0], [Math.PI / 2, 0, 0]));
  tank.add(mesh(cyl(0.12, 0.12, 0.06, 10), m.steelDark, [0, 0.38, 0]));
  const bub = node('bubbles', [0, 0, 0], tank);
  for (let i = 0; i < 5; i++) bub.add(mesh(sph(0.045 + (i % 3) * 0.012, 8, 6), m.acid, [Math.sin(i * 2.1) * 0.15, -0.25 + i * 0.12, Math.cos(i * 2.1) * 0.15]));
  tank.add(mesh(cyl(0.028, 0.028, 0.5, 6), m.copper, [0.25, 0.0, 0.2], [0.5, 0, 0.3]));
  const neck = node('neck', [0, 0.64, 0.04], torso);
  const head = node('head', [0, 0.06, 0], neck);
  head.add(mesh(rbox(0.3, 0.22, 0.28, 0.07), m.steelDark, [0, 0.07, 0]));
  head.add(mesh(rbox(0.22, 0.06, 0.03, 0.015), m.acid, [0, 0.08, 0.145], [0, 0, 0], 'visor'));
  head.add(mesh(cone(0.05, 0.16, 6), m.moss, [0, 0.24, -0.03], [0, 0, 0]));
  // braço esquerdo: garra; direito: morteiro
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1;
    const sh = node(`shoulder${s}`, [0.4 * sx, 0.54, 0.02], torso);
    sh.add(mesh(sph(0.11, 10, 8), m.steel, [0, 0, 0]));
    sh.add(mesh(rbox(0.12, 0.32, 0.13, 0.04), m.moss, [0, -0.17, 0]));
    const el = node(`elbow${s}`, [0, -0.34, 0], sh);
    el.add(mesh(sph(0.075, 8, 6), m.steel, [0, 0, 0]));
    if (s === 'R') {
      const barrel = node('barrel', [0, -0.05, 0.02], el);
      barrel.add(mesh(cyl(0.11, 0.13, 0.5, 12), m.steelDark, [0, -0.25, 0.1], [0.5, 0, 0]));
      barrel.add(mesh(tor(0.12, 0.022, 6, 14), m.copper, [0, -0.38, 0.25], [0.5 + Math.PI / 2, 0, 0]));
      barrel.add(mesh(cyl(0.07, 0.07, 0.03, 10), m.acid, [0, -0.46, 0.32], [0.5, 0, 0], 'beamer'));
    } else {
      el.add(mesh(rbox(0.1, 0.3, 0.11, 0.03), m.steelDark, [0, -0.17, 0]));
      el.add(mesh(rbox(0.16, 0.1, 0.1, 0.03), m.rustG, [0, -0.36, 0]));
      for (const dx of [-0.05, 0.05]) el.add(mesh(cone(0.025, 0.12, 5), m.steel, [dx, -0.46, 0], [Math.PI, 0, 0]));
    }
  }
  const rest: R3 = { torso: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], shoulderL: [0, 0, 6], shoulderR: [0, 0, -6], elbowL: [-24, 0, 0], elbowR: [-40, 0, 0], tank: [0, 0, 0], thighL: [0, 0, 0], thighR: [0, 0, 0], kneeL: [4, 0, 0], kneeR: [4, 0, 0], ankleL: [0, 0, 0], ankleR: [0, 0, 0], barrel: [0, 0, 0], bubbles: [0, 0, 0], hips: [0, 0, 0] };
  const P = (o: R3): R3 => ({ ...rest, ...o });
  const bubK = (ph: number): R3 => ({ bubbles: [0, ph * 120, sn(ph * 2) * 6] });
  const clips = [
    clip(root, 'idle', 2.6, cyc(8, 2.6, (ph) => P({ ...bubK(ph), torso: [sn(ph) * 1.5, sn(ph, 0.2) * 3, 0], head: [sn(ph, 0.3) * 4, sn(ph * 2) * 6, 0], tank: [sn(ph, 0.4) * 2, 0, 0] }), (ph) => ({ hips: [0, sn(ph) * 0.012, 0] }))),
    clip(root, 'walk', 1.5, cyc(12, 1.5, (ph) => P({ ...walkP(ph, 22, 30, 3), ...bubK(ph), torso: [3, sn(ph) * 5, 0], tank: [sn(ph * 2) * 3, 0, 0], shoulderR: [-sn(ph) * 14, 0, -6], shoulderL: [sn(ph) * 14, 0, 6] }), (ph) => ({ hips: [0, Math.abs(sn(ph)) * 0.05 - 0.02, 0] }))),
    clip(root, 'alert', 0.7, [k(0, P({})), k(0.3, P({ torso: [-8, 0, 0], head: [-14, 0, 0], shoulderR: [-80, 0, -10], elbowR: [-30, 0, 0] })), k(0.7, P({ torso: [-4, 0, 0], shoulderR: [-60, 0, -10] }))], false),
    // morteiro: tanque borbulha forte, canhão sobe, recua e cospe
    clip(root, 'windup', 1.25, [k(0, P({})), k(0.9, P({ torso: [-14, 0, 0], head: [-20, 0, 0], shoulderR: [-130, 0, -16], elbowR: [-6, 0, 0], tank: [0, 0, 0], bubbles: [0, 360, 10] }), { hips: [0, -0.06, 0] }), k(1.25, P({ torso: [-18, 0, 0], head: [-24, 0, 0], shoulderR: [-138, 0, -16], elbowR: [-4, 0, 0], tank: [6, 0, 0], bubbles: [0, 700, -10] }), { hips: [0, -0.08, 0] })], false),
    clip(root, 'attack', 0.9, [k(0, P({ torso: [-18, 0, 0], shoulderR: [-138, 0, -16] }), { hips: [0, -0.08, 0] }), k(0.1, P({ torso: [10, 0, 0], head: [8, 0, 0], shoulderR: [-100, 0, -10], elbowR: [-18, 0, 0], tank: [-8, 0, 0] }), { hips: [0, 0.02, -0.1] }), k(0.9, P({}), { hips: [0, 0, 0] })], false),
    clip(root, 'windup_s', 0.6, [k(0, P({})), k(0.5, P({ torso: [-10, 36, 0], shoulderL: [-100, 0, 30], elbowL: [-30, 0, 0] }))], false),
    clip(root, 'slap', 0.4, [k(0, P({ torso: [-10, 36, 0], shoulderL: [-100, 0, 30], elbowL: [-30, 0, 0] })), k(0.1, P({ torso: [10, -30, 0], shoulderL: [-40, 0, -20], elbowL: [-6, 0, 0] })), k(0.4, P({}))], false),
    clip(root, 'recover', 1.0, [k(0, P({ torso: [8, 0, 0], head: [8, 0, 0], shoulderR: [-70, 0, -10] })), k(1.0, P({}))], false),
    clip(root, 'hit', 0.25, [k(0, P({})), k(0.06, P({ torso: [-14, 8, 6], head: [-20, 10, 0], tank: [-8, 0, 0] })), k(0.25, P({}))], false),
    clip(root, 'stagger', 1.2, [k(0, P({})), k(0.2, P({ torso: [20, 14, 8], head: [26, 0, 0], shoulderL: [30, 0, 40], shoulderR: [30, 0, -40], tank: [-14, 0, 0] }), { hips: [0, -0.16, 0] }), k(0.8, P({ torso: [16, -10, 0], head: [20, 0, 0], tank: [-10, 0, 0], bubbles: [0, 400, 0] }), { hips: [0, -0.2, 0] }), k(1.2, P({}))], false),
    clip(root, 'death', 1.8, [k(0, P({})), k(0.5, P({ torso: [-24, 0, 0], head: [-30, 0, 0], thighL: [20, 0, 0], thighR: [20, 0, 0], kneeL: [50, 0, 0], kneeR: [50, 0, 0] }), { hips: [0, -0.3, 0] }), k(1.8, P({ torso: [64, 0, 0], head: [30, 0, 0], thighL: [70, 0, 0], thighR: [70, 0, 0], kneeL: [90, 0, 0], kneeR: [90, 0, 0], tank: [-40, 0, 0], shoulderL: [60, 0, 40], shoulderR: [60, 0, -40] }), { hips: [0, -0.62, 0.35] })], false),
  ];
  return { scene: root, clips };
}

// ======================= E13 — Raiz Condutora =======================
export function buildE13(): ModelAsset {
  const m = S(); const root = node('E13');
  root.add(mesh(cyl(0.9, 1.1, 0.22, 10), m.bark, [0, 0.11, 0]));
  root.add(mesh(cyl(0.5, 0.7, 0.4, 10), m.mossDark, [0, 0.35, 0]));
  const bulb = node('bulb', [0, 0.62, 0], root);
  bulb.add(mesh(sph(0.34, 14, 10), m.moss, [0, 0.15, 0], [0, 0, 0], undefined, [1, 1.1, 1]));
  bulb.add(mesh(tor(0.3, 0.035, 6, 18), m.copper, [0, 0.0, 0], [Math.PI / 2, 0, 0]));
  bulb.add(mesh(sph(0.1, 10, 8), m.yellowGlow, [0, 0.2, 0.28], [0, 0, 0], 'eye'));
  bulb.add(mesh(cyl(0.05, 0.05, 0.4, 8), m.steelDark, [0, 0.52, 0]));
  bulb.add(mesh(sph(0.07, 8, 6), m.yellowGlow, [0, 0.74, 0], [0, 0, 0], 'lens'));
  const N = 6;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    const r0 = node(`root${i}`, [Math.sin(a) * 0.55, 0.3, Math.cos(a) * 0.55], root);
    r0.rotation.y = a;
    r0.add(mesh(cyl(0.09, 0.13, 0.7, 8), m.bark, [0, 0.0, 0.35], [Math.PI / 2 - 0.5, 0, 0]));
    const r1 = node(`rootB${i}`, [0, 0.15, 0.72], r0);
    r1.add(mesh(cyl(0.06, 0.09, 0.62, 8), m.bark, [0, -0.1, 0.28], [Math.PI / 2 + 0.2, 0, 0]));
    r1.add(mesh(sph(0.085, 8, 6), m.yellowGlow, [0, -0.2, 0.0], [0, 0, 0], i % 2 ? 'lens' : 'lens2'));
    r1.add(mesh(rbox(0.05, 0.02, 0.5, 0.008), m.copper, [0.07, -0.08, 0.28], [0.1, 0, 0]));
  }
  const rest: R3 = { bulb: [0, 0, 0] };
  for (let i = 0; i < N; i++) { rest[`root${i}`] = [0, 0, 0]; rest[`rootB${i}`] = [0, 0, 0]; }
  const P = (o: R3): R3 => ({ ...rest, ...o });
  const sway = (ph: number, amp: number, lift = 0): R3 => { const o: R3 = {}; for (let i = 0; i < N; i++) { o[`root${i}`] = [lift + sn(ph, i / N) * amp, 0, sn(ph, i * 0.31) * amp * 0.6]; o[`rootB${i}`] = [lift * 0.7 + sn(ph, i / N + 0.2) * amp * 1.4, 0, 0]; } return o; };
  const slam = (ang: number, b: number): R3 => { const o: R3 = {}; for (let i = 0; i < N; i++) { o[`root${i}`] = [ang, 0, 0]; o[`rootB${i}`] = [ang * 0.8 + b, 0, 0]; } return o; };
  const clips = [
    clip(root, 'idle', 3.2, cyc(8, 3.2, (ph) => P({ ...sway(ph, 4), bulb: [sn(ph) * 3, sn(ph, 0.3) * 8, 0] }))),
    clip(root, 'walk', 3.2, cyc(8, 3.2, (ph) => P({ ...sway(ph, 4), bulb: [sn(ph) * 3, sn(ph, 0.3) * 8, 0] }))),
    clip(root, 'alert', 0.7, [k(0, P({})), k(0.3, P({ ...slam(-24, -14), bulb: [-10, 0, 0] })), k(0.7, P({ ...slam(-10, -6), bulb: [-4, 0, 0] }))], false),
    // as raízes se erguem e o bulbo acende antes das erupções no chão
    clip(root, 'windup', 1.1, [k(0, P({})), k(0.8, P({ ...slam(-40, -30), bulb: [-14, 0, 0] }), { bulb: [0, 0.1, 0] }), k(1.1, P({ ...slam(-48, -36), bulb: [-18, 0, 0] }), { bulb: [0, 0.14, 0] })], false),
    clip(root, 'attack', 1.3, [k(0, P({ ...slam(-48, -36), bulb: [-18, 0, 0] })), k(0.1, P({ ...slam(32, 18), bulb: [12, 0, 0] })), k(0.5, P({ ...slam(-6, -4), bulb: [4, 0, 0] })), k(1.3, P({ ...slam(-4, -2) }))], false),
    clip(root, 'recover', 1.2, [k(0, P({ ...slam(10, 6), bulb: [8, 0, 0] })), k(1.2, P({}))], false),
    clip(root, 'hit', 0.25, [k(0, P({})), k(0.06, P({ ...slam(-16, 10), bulb: [-10, 14, 8] })), k(0.25, P({}))], false),
    clip(root, 'stagger', 1.2, [k(0, P({})), k(0.2, P({ ...slam(40, 30), bulb: [30, 0, 10] }), { bulb: [0, -0.1, 0] }), k(0.9, P({ ...slam(30, 24), bulb: [24, 0, -10] }), { bulb: [0, -0.14, 0] }), k(1.2, P({}))], false),
    clip(root, 'death', 1.6, [k(0, P({})), k(0.4, P({ ...slam(-30, -20), bulb: [-20, 0, 0] })), k(1.6, P({ ...slam(70, 60), bulb: [60, 0, 20] }), { bulb: [0, -0.5, 0] })], false),
  ];
  return { scene: root, clips };
}

// ======================= E14 — Guarda-Estufa =======================
export function buildE14(): ModelAsset {
  const m = S(); const root = node('E14');
  const hips = node('hips', [0, 1.05, 0], root);
  hips.add(mesh(rbox(0.5, 0.2, 0.34, 0.05), m.mossDark, [0, 0, 0]));
  hips.add(mesh(rbox(0.54, 0.05, 0.38, 0.015), m.amber, [0, 0.1, 0]));
  bipedLegs(hips, m, { hx: 0.17, l1: 0.5, l2: 0.5, w: 0.16, mat: m.moss, foot: m.mossDark });
  const torso = node('torso', [0, 0.1, 0], hips);
  torso.add(mesh(rbox(0.66, 0.72, 0.42, 0.08), m.white, [0, 0.38, 0]));
  // cúpula de vidro no peito com a "floresta de luzes"
  torso.add(mesh(new THREE.SphereGeometry(0.24, 16, 10, 0, TAU, 0, Math.PI / 2), m.glassGreen, [0, 0.36, 0.2], [Math.PI / 2, 0, 0]));
  const forest = node('forest', [0, 0.36, 0.26], torso);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU, rr = 0.07 + (i % 3) * 0.04;
    const tr = node(`tree${i}`, [Math.cos(a) * rr, -0.12, Math.sin(a) * rr * 0.4], forest);
    tr.add(mesh(cyl(0.008, 0.01, 0.16, 5), m.bark, [0, 0.08, 0]));
    tr.add(mesh(sph(0.03, 6, 5), i % 2 ? m.acid : m.lilacGlow, [0, 0.17, 0], [0, 0, 0], 'lens' + i));
  }
  torso.add(mesh(rbox(0.5, 0.06, 0.45, 0.02), m.amber, [0, 0.72, 0]));
  // mochila-tanque de esporos com bocal
  torso.add(mesh(cyl(0.2, 0.2, 0.62, 12), m.mossDark, [0, 0.4, -0.34]));
  torso.add(mesh(sph(0.2, 12, 8), m.lilac, [0, 0.72, -0.34]));
  torso.add(mesh(cyl(0.05, 0.05, 0.3, 8), m.steelDark, [0.24, 0.62, -0.28], [0, 0, -0.5]));
  const neck = node('neck', [0, 0.78, 0], torso);
  const head = node('head', [0, 0.08, 0], neck);
  head.add(mesh(rbox(0.34, 0.24, 0.3, 0.08), m.white, [0, 0.07, 0]));
  head.add(mesh(rbox(0.26, 0.06, 0.03, 0.015), m.acid, [0, 0.08, 0.155], [0, 0, 0], 'visor'));
  head.add(mesh(new THREE.ConeGeometry(0.2, 0.14, 8), m.moss, [0, 0.24, 0], [0, 0, 0]));
  for (const sx of [1, -1]) head.add(mesh(cone(0.04, 0.2, 5), m.moss, [0.2 * sx, 0.2, -0.04], [0, 0, -0.9 * sx]));
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1;
    const sh = node(`shoulder${s}`, [0.44 * sx, 0.64, 0], torso);
    sh.add(mesh(sph(0.13, 10, 8), m.amber, [0, 0, 0]));
    sh.add(mesh(rbox(0.14, 0.34, 0.15, 0.04), m.moss, [0, -0.19, 0]));
    const el = node(`elbow${s}`, [0, -0.38, 0], sh);
    el.add(mesh(sph(0.08, 8, 6), m.steel, [0, 0, 0]));
    el.add(mesh(rbox(0.12, 0.34, 0.13, 0.035), m.mossDark, [0, -0.2, 0]));
    if (s === 'R') {
      // tesoura de poda gigante: duas lâminas articuladas
      const sh1 = node('shearA', [0, -0.42, 0.04], el); sh1.add(mesh(rbox(0.05, 0.5, 0.012, 0.004), m.steel, [0, -0.25, 0.0], [0, 0, 0.04])); sh1.add(mesh(rbox(0.06, 0.08, 0.025, 0.006), m.hazard, [0, -0.02, 0]));
      const sh2 = node('shearB', [0, -0.42, -0.04], el); sh2.add(mesh(rbox(0.05, 0.5, 0.012, 0.004), m.steel, [0, -0.25, 0.0], [0, 0, -0.04]));
    } else {
      el.add(mesh(cyl(0.07, 0.09, 0.2, 10), m.steelDark, [0, -0.46, 0.05], [0.3, 0, 0]));
      el.add(mesh(tor(0.075, 0.015, 6, 12), m.lilacGlow, [0, -0.56, 0.1], [0.3 + Math.PI / 2, 0, 0], 'lens_n'));
    }
  }
  const rest: R3 = { torso: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], shoulderL: [0, 0, 8], shoulderR: [-10, 0, -8], elbowL: [-28, 0, 0], elbowR: [-34, 0, 0], forest: [0, 0, 0], shearA: [0, 0, 8], shearB: [0, 0, -8], thighL: [0, 0, 0], thighR: [0, 0, 0], kneeL: [4, 0, 0], kneeR: [4, 0, 0], ankleL: [0, 0, 0], ankleR: [0, 0, 0], hips: [0, 0, 0] };
  const P = (o: R3): R3 => ({ ...rest, ...o });
  const snip = (ph: number) => (Math.abs(sn(ph * 2)) > 0.6 ? 18 : 6);
  const clips = [
    clip(root, 'idle', 3.0, cyc(8, 3.0, (ph) => P({ torso: [sn(ph) * 1.5, sn(ph, 0.2) * 4, 0], head: [sn(ph, 0.3) * 4, sn(ph) * 10, 0], forest: [0, ph * 360, 0], shearA: [0, 0, snip(ph)], shearB: [0, 0, -snip(ph)] }), (ph) => ({ hips: [0, sn(ph) * 0.012, 0] }))),
    clip(root, 'walk', 1.7, cyc(12, 1.7, (ph) => P({ ...walkP(ph, 20, 28, 2), torso: [2, sn(ph) * 5, 0], forest: [0, ph * 360, 0], shoulderL: [sn(ph) * 12, 0, 8], shoulderR: [-10 - sn(ph) * 12, 0, -8] }), (ph) => ({ hips: [0, Math.abs(sn(ph)) * 0.05 - 0.02, 0] }))),
    clip(root, 'alert', 0.7, [k(0, P({})), k(0.3, P({ torso: [-10, 0, 0], head: [-14, 0, 0], shoulderR: [-90, 0, -14], shearA: [0, 0, 24], shearB: [0, 0, -24] })), k(0.7, P({ shoulderR: [-70, 0, -10], shearA: [0, 0, 10], shearB: [0, 0, -10] }))], false),
    clip(root, 'windup', 0.65, [k(0, P({})), k(0.5, P({ torso: [-12, 28, 0], shoulderR: [-168, 0, -14], elbowR: [-10, 0, 0], shearA: [0, 0, 32], shearB: [0, 0, -32] }), { hips: [0, -0.04, 0] }), k(0.65, P({ torso: [-14, 32, 0], shoulderR: [-172, 0, -14], shearA: [0, 0, 36], shearB: [0, 0, -36] }), { hips: [0, -0.05, 0] })], false),
    clip(root, 'attack', 0.5, [k(0, P({ torso: [-14, 32, 0], shoulderR: [-172, 0, -14], shearA: [0, 0, 36], shearB: [0, 0, -36] })), k(0.1, P({ torso: [18, -30, 0], shoulderR: [-60, 0, 20], elbowR: [-6, 0, 0], shearA: [0, 0, 0], shearB: [0, 0, 0] }), { hips: [0, -0.02, 0.1] }), k(0.5, P({}))], false),
    clip(root, 'windup_m', 1.0, [k(0, P({})), k(0.7, P({ torso: [-8, 0, 0], head: [-12, 0, 0], shoulderL: [-110, 0, 20], shoulderR: [-110, 0, -20], forest: [0, 360, 0] })), k(1.0, P({ torso: [-10, 0, 0], head: [-14, 0, 0], shoulderL: [-120, 0, 24], shoulderR: [-120, 0, -24], forest: [0, 700, 0] }))], false),
    clip(root, 'mist', 2.0, cyc(8, 2.0, (ph) => P({ torso: [-8 + sn(ph) * 4, sn(ph * 2) * 8, 0], head: [-12, 0, 0], shoulderL: [-118 + sn(ph) * 8, 0, 24], shoulderR: [-118 - sn(ph) * 8, 0, -24], forest: [0, ph * 1080, 0] }))),
    clip(root, 'recover', 1.0, [k(0, P({ torso: [6, 0, 0], shoulderL: [-70, 0, 14], shoulderR: [-70, 0, -14] })), k(1.0, P({}))], false),
    clip(root, 'hit', 0.25, [k(0, P({})), k(0.06, P({ torso: [-12, 8, 6], head: [-18, 10, 0] })), k(0.25, P({}))], false),
    clip(root, 'stagger', 1.5, [k(0, P({})), k(0.25, P({ torso: [22, 10, 8], head: [28, 0, 0], shoulderL: [34, 0, 42], shoulderR: [24, 0, -34], forest: [0, 300, 0] }), { hips: [0, -0.18, 0] }), k(1.1, P({ torso: [16, -8, 0], head: [20, 0, 0], forest: [0, 900, 0] }), { hips: [0, -0.22, 0] }), k(1.5, P({}))], false),
    clip(root, 'death', 2.2, [k(0, P({})), k(0.6, P({ torso: [-20, 8, 0], head: [-26, 0, 0], thighL: [14, 0, 0], thighR: [14, 0, 0], kneeL: [48, 0, 0], kneeR: [48, 0, 0] }), { hips: [0, -0.34, 0] }), k(2.2, P({ torso: [62, 0, 0], head: [30, 0, 0], thighL: [70, 0, 0], thighR: [70, 0, 0], kneeL: [90, 0, 0], kneeR: [90, 0, 0], shoulderL: [60, 0, 40], shoulderR: [60, 0, -40], forest: [0, 80, 0] }), { hips: [0, -0.64, 0.4] })], false),
  ];
  return { scene: root, clips };
}

// ======================= E15 — Vespa de Hélice =======================
export function buildE15(): ModelAsset {
  const m = S(); const root = node('E15');
  const body = node('body', [0, 2.1, 0], root);
  // tórax e cabeça
  body.add(mesh(sph(0.2, 14, 10), m.amber, [0, 0, 0.05], [0, 0, 0], undefined, [1, 0.85, 1.2]));
  body.add(mesh(sph(0.15, 12, 8), m.dark, [0, 0.02, 0.28]));
  for (const sx of [1, -1]) body.add(mesh(sph(0.06, 8, 6), m.yellowGlow, [0.09 * sx, 0.06, 0.38], [0, 0, 0], 'eye'));
  for (const sx of [1, -1]) body.add(mesh(cyl(0.006, 0.006, 0.22, 5), m.steel, [0.06 * sx, 0.18, 0.4], [0.9, 0, 0.2 * sx]));
  const abd = node('abdomen', [0, -0.02, -0.18], body);
  abd.add(mesh(sph(0.19, 14, 10), m.bark, [0, 0, -0.16], [0, 0, 0], undefined, [0.9, 0.85, 1.7]));
  for (let i = 0; i < 3; i++) abd.add(mesh(tor(0.17 - i * 0.025, 0.018, 6, 14), m.hazard, [0, 0, -0.1 - i * 0.14], [0, Math.PI / 2, 0]));
  const sting = node('sting', [0, -0.02, -0.52], abd);
  sting.add(mesh(cone(0.04, 0.22, 6), m.steel, [0, 0, -0.1], [-Math.PI / 2, 0, 0]));
  sting.add(mesh(sph(0.05, 8, 6), m.yellowGlow, [0, 0, -0.02], [0, 0, 0], 'beamer'));
  // 2 hélices laterais grandes com lâminas (cortam em mergulho) + 2 menores
  const H = (n: string, x: number, z: number, r: number) => {
    body.add(mesh(cyl(0.025, 0.025, 0.26, 6), m.steelDark, [x * 0.5, 0.05, z], [0, 0, Math.PI / 2]));
    const rot = node(n, [x, 0.12, z], body);
    rot.add(mesh(cyl(0.035, 0.04, 0.05, 8), m.copper, [0, 0, 0]));
    for (let i = 0; i < 3; i++) rot.add(mesh(rbox(r, 0.012, 0.075, 0.004), m.steel, [0, 0, 0], [0, (i * TAU) / 3, 0]));
    for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3; rot.add(mesh(rbox(0.03, 0.02, 0.05, 0.004), m.yellowGlow, [Math.sin(a) * r * 0.5, 0, Math.cos(a) * r * 0.5], [0, a, 0])); }
  };
  H('rotorL', 0.42, 0.05, 0.42); H('rotorR', -0.42, 0.05, 0.42); H('rotorL2', 0.3, -0.25, 0.28); H('rotorR2', -0.3, -0.25, 0.28);
  // patas-lâmina
  for (const sx of [1, -1]) for (let i = 0; i < 2; i++) body.add(mesh(rbox(0.02, 0.26, 0.02, 0.006), m.steel, [0.1 * sx, -0.18, 0.12 - i * 0.14], [0.3, 0, 0.35 * sx]));
  const rot = (ph: number, o = 1): R3 => ({ rotorL: [0, ph * 360 * o, 0], rotorR: [0, -ph * 360 * o, 0], rotorL2: [0, -ph * 360 * o * 1.3, 0], rotorR2: [0, ph * 360 * o * 1.3, 0] });
  const hov = (d: number, extra: R3 = {}, amp = 0.07, spin = 1, bodyP: V3 = [0, 0, 0]): Key[] => cyc(8, d, (ph) => ({ ...rot(ph, spin), abdomen: [sn(ph * 2) * 5, 0, 0], ...extra }), (ph) => ({ body: [bodyP[0], bodyP[1] + sn(ph) * amp, bodyP[2]] }));
  const clips = [
    clip(root, 'idle', 0.18, hov(0.18, { body: [4, 0, 0] }, 0.05, 1)),
    clip(root, 'walk', 0.18, hov(0.18, { body: [14, 0, 0] }, 0.05, 1)),
    clip(root, 'run', 0.18, hov(0.18, { body: [24, 0, 0] }, 0.04, 1)),
    clip(root, 'alert', 0.5, [0, 1, 2, 3, 4].map((i) => k(i * 0.125, { ...rot(i / 4, 1), body: [-14, 0, 0], abdomen: [10, 0, 0] }, { body: [0, i === 2 ? 0.2 : 0, 0] }))),
    // zumbido crescente: as hélices aceleram e a vespa se curva para o mergulho
    clip(root, 'windup', 0.7, [0, 1, 2, 3, 4, 5, 6].map((i) => k(i * (0.7 / 6), { ...rot(i * i * 0.18, 1.5), body: [-30 - i * 2, 0, 0], abdomen: [28 + i * 2, 0, 0] }, { body: [0, 0.12 + i * 0.03, -0.1] }, 'lin')), false),
    clip(root, 'dive', 0.55, [k(0, { ...rot(0, 2), body: [-40, 0, 0], abdomen: [36, 0, 0] }, { body: [0, 0.3, -0.1] }), k(0.12, { ...rot(0.4, 2), body: [58, 0, 0], abdomen: [-20, 0, 0] }, { body: [0, -1.2, 0.3] }), k(0.55, { ...rot(2, 2), body: [30, 0, 0], abdomen: [-10, 0, 0] }, { body: [0, -1.4, 0.4] })], false),
    clip(root, 'recover', 1.0, [k(0, { ...rot(0, 1), body: [30, 0, 0] }, { body: [0, -1.3, 0.3] }), k(1.0, { ...rot(2, 1), body: [4, 0, 0] }, { body: [0, 0, 0] })], false),
    clip(root, 'hit', 0.25, [k(0, { ...rot(0, 1), body: [0, 0, 0] }), k(0.06, { ...rot(0.3, 1), body: [-24, 0, 24] }), k(0.25, { ...rot(0.8, 1), body: [0, 0, 0] })], false),
    clip(root, 'stagger', 1.0, [k(0, { ...rot(0, 1), body: [0, 0, 0] }), k(0.4, { ...rot(0.5, 0.3), body: [28, 0, 50] }, { body: [0, -0.7, 0] }), k(1.0, { ...rot(1, 1), body: [0, 0, 0] })], false),
    clip(root, 'death', 1.0, [k(0, { ...rot(0, 1), body: [0, 0, 0] }), k(0.5, { ...rot(0.4, 0.3), body: [50, 0, 70] }, { body: [0, -1.1, 0] }), k(1.0, { ...rot(0.6, 0.1), body: [90, 0, 120] }, { body: [0, -2.0, 0] })], false),
  ];
  return { scene: root, clips };
}

// ======================= B03 — MATRIARCA CORROSIVA =======================
export function buildB03(): ModelAsset {
  const m = S(); const root = node('B03');
  const base = node('base', [0, 1.5, 0], root);
  // tronco bulboso de metal e raiz
  base.add(mesh(sph(1.2, 18, 12), m.bark, [0, 0, 0], [0, 0, 0], undefined, [1.15, 0.9, 1.15]));
  base.add(mesh(tor(1.12, 0.1, 8, 24), m.rustG, [0, -0.3, 0], [Math.PI / 2, 0, 0]));
  base.add(mesh(tor(1.0, 0.07, 8, 24), m.copper, [0, 0.35, 0], [Math.PI / 2, 0, 0]));
  rivets(base, m.steel, [-0.8, 0.0, 0.95], [0.8, 0.0, 0.95], 7, 0.04);
  const stalk = node('stalk', [0, 0.8, 0.1], base);
  stalk.add(mesh(cyl(0.45, 0.7, 1.7, 14), m.mossDark, [0, 0.8, 0]));
  for (let i = 0; i < 5; i++) stalk.add(mesh(tor(0.52 - i * 0.02, 0.05, 6, 16), m.rustG, [0, 0.2 + i * 0.32, 0], [Math.PI / 2, 0, 0]));
  // flor metálica: anel de pétalas que abre, núcleo luminoso
  const flower = node('flower', [0, 1.75, 0], stalk);
  flower.add(mesh(sph(0.5, 14, 10), m.mossDark, [0, 0, 0], [0, 0, 0], undefined, [1, 0.8, 1]));
  const core = node('coreN', [0, 0.18, 0.1], flower);
  core.add(mesh(sph(0.34, 14, 10), m.lilacGlow, [0, 0, 0.0], [0, 0, 0], 'weakCore'));
  core.add(mesh(tor(0.38, 0.03, 6, 20), m.copper, [0, 0, 0], [Math.PI / 2, 0, 0]));
  const PET = 8;
  for (let i = 0; i < PET; i++) {
    const a = (i / PET) * TAU;
    const pv = node(`petal${i}`, [Math.sin(a) * 0.42, 0.1, Math.cos(a) * 0.42], flower);
    pv.rotation.y = a;
    pv.add(mesh(rbox(0.5, 0.05, 1.05, 0.02), i % 2 ? m.petal : m.lilac, [0, 0.0, 0.5], [-0.35, 0, 0]));
    pv.add(mesh(rbox(0.07, 0.06, 0.9, 0.02), m.acid, [0, 0.06, 0.52], [-0.35, 0, 0]));
    pv.add(mesh(cone(0.08, 0.2, 5), m.steel, [0, 0.0, 1.05], [Math.PI / 2 - 0.35, 0, 0]));
  }
  // tanques de ácido nas costas: pontos fracos (weakTank*) que brilham quando expostos
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1;
    const t = node(`tank${s}`, [1.05 * sx, 0.6, -0.5], base);
    t.add(mesh(cyl(0.42, 0.42, 1.2, 14), m.glassGreen, [0, 0, 0]));
    t.add(mesh(cyl(0.3, 0.3, 1.0, 12), m.acid, [0, 0, 0], [0, 0, 0], 'weakTank' + s));
    t.add(mesh(tor(0.42, 0.04, 6, 18), m.steelDark, [0, 0.55, 0], [Math.PI / 2, 0, 0]));
    t.add(mesh(tor(0.42, 0.04, 6, 18), m.steelDark, [0, -0.55, 0], [Math.PI / 2, 0, 0]));
    t.add(mesh(cyl(0.08, 0.08, 0.5, 8), m.copper, [-0.35 * sx, 0.7, 0.2], [0.8, 0, 0.5 * sx]));
  }
  // filtro de névoa (fase 2) na nuca
  const filter = node('filterN', [0, 2.1, -0.6], stalk);
  filter.add(mesh(cyl(0.3, 0.3, 0.3, 12), m.steelDark, [0, 0, 0], [Math.PI / 2, 0, 0]));
  filter.add(mesh(cyl(0.2, 0.2, 0.32, 12), m.lilacGlow, [0, 0, 0], [Math.PI / 2, 0, 0], 'weakFilter'));
  // 4 pernas-raiz articuladas
  const LEGS: [string, number, number][] = [['0', 1, 1], ['1', -1, 1], ['2', 1, -1], ['3', -1, -1]];
  for (const [id, sx, sz] of LEGS) {
    const hip = node(`legA${id}`, [sx * 0.9, -0.2, sz * 0.8], base);
    hip.rotation.y = Math.atan2(sx, sz);
    hip.add(mesh(sph(0.3, 10, 8), m.rustG, [0, 0, 0]));
    hip.add(mesh(cyl(0.2, 0.28, 1.3, 9), m.bark, [0, -0.55, 0.45], [0.7, 0, 0]));
    const kn = node(`legB${id}`, [0, -1.0, 0.95], hip);
    kn.add(mesh(sph(0.22, 9, 7), m.copper, [0, 0, 0]));
    kn.add(mesh(cyl(0.14, 0.2, 1.4, 9), m.bark, [0, -0.62, 0.15], [-0.12, 0, 0]));
    const ft = node(`legC${id}`, [0, -1.3, 0.25], kn);
    ft.add(mesh(cone(0.2, 0.4, 8), m.steelDark, [0, -0.1, 0.05], [Math.PI, 0, 0]));
    ft.add(mesh(rbox(0.4, 0.06, 0.5, 0.02), m.mossDark, [0, -0.28, 0.1]));
  }
  // raízes tubulares curtas ao redor (ataque de raiz)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    const rt = node(`tendril${i}`, [Math.sin(a) * 0.9, -0.5, Math.cos(a) * 0.9], base);
    rt.rotation.y = a;
    rt.add(mesh(cyl(0.07, 0.12, 1.1, 7), m.bark, [0, -0.2, 0.5], [Math.PI / 2 - 0.3, 0, 0]));
    rt.add(mesh(sph(0.1, 8, 6), m.acid, [0, -0.45, 1.0]));
  }
  const rest: R3 = { base: [0, 0, 0], stalk: [0, 0, 0], flower: [0, 0, 0], coreN: [0, 0, 0], filterN: [0, 0, 0], tankL: [0, 0, 0], tankR: [0, 0, 0] };
  for (let i = 0; i < PET; i++) rest[`petal${i}`] = [0, 0, 0];
  for (const [id] of LEGS) { rest[`legA${id}`] = [0, 0, 0]; rest[`legB${id}`] = [0, 0, 0]; rest[`legC${id}`] = [0, 0, 0]; }
  for (let i = 0; i < 5; i++) rest[`tendril${i}`] = [0, 0, 0];
  const P = (o: R3): R3 => ({ ...rest, ...o });
  const open = (a: number): R3 => { const o: R3 = {}; for (let i = 0; i < PET; i++) o[`petal${i}`] = [a, 0, 0]; return o; };
  const tend = (a: number): R3 => { const o: R3 = {}; for (let i = 0; i < 5; i++) o[`tendril${i}`] = [a, 0, 0]; return o; };
  const legPose = (ph: number, amp: number): R3 => { const o: R3 = {}; for (const [id, sx, sz] of LEGS) { const s = sn(ph, (sx * sz > 0 ? 0 : 0.5)); o[`legA${id}`] = [s * amp, 0, 0]; o[`legB${id}`] = [Math.max(0, s) * -amp * 1.4, 0, 0]; o[`legC${id}`] = [-s * amp * 0.5, 0, 0]; } return o; };
  const idleK = (d: number, amp: number, o: R3 = {}, bp = 0) => cyc(10, d, (ph) => P({ ...open(sn(ph) * 4 + 8), ...tend(sn(ph, 0.2) * 8), flower: [sn(ph, 0.2) * 3, sn(ph) * 5, 0], stalk: [sn(ph) * 1.5, 0, 0], ...o }), (ph) => ({ base: [0, sn(ph) * amp + bp, 0] }));
  const clips = [
    clip(root, 'idle', 3.4, idleK(3.4, 0.04)),
    clip(root, 'walk', 1.6, cyc(12, 1.6, (ph) => P({ ...legPose(ph, 22), ...open(6), ...tend(sn(ph) * 6), flower: [0, sn(ph) * 6, 0], stalk: [3, sn(ph) * 3, 0] }), (ph) => ({ base: [0, Math.abs(sn(ph * 2)) * 0.1, 0] }))),
    clip(root, 'intro', 3.0, [k(0, P({ ...open(-60), flower: [20, 0, 0], stalk: [18, 0, 0] }), { base: [0, -0.7, 0] }), k(1.4, P({ ...open(-20), flower: [10, 0, 0], stalk: [8, 0, 0] }), { base: [0, -0.2, 0] }), k(2.2, P({ ...open(40), flower: [-18, 0, 0], stalk: [-10, 0, 0], ...tend(20) }), { base: [0, 0.2, 0] }), k(3.0, P({ ...open(14), flower: [0, 0, 0] }), { base: [0, 0, 0] })], false),
    // fase 1: cospe ácido — flor se inclina, tanque borbulha
    clip(root, 'spit_w', 1.0, [k(0, P({ ...open(10) })), k(0.8, P({ ...open(46), flower: [-34, 0, 0], stalk: [-14, 0, 0], tankL: [0, 0, 6], tankR: [0, 0, -6] }), { base: [0, -0.15, 0] }), k(1.0, P({ ...open(52), flower: [-40, 0, 0], stalk: [-16, 0, 0] }), { base: [0, -0.18, 0] })], false),
    clip(root, 'spit', 0.7, [k(0, P({ ...open(52), flower: [-40, 0, 0], stalk: [-16, 0, 0] }), { base: [0, -0.18, 0] }), k(0.12, P({ ...open(-6), flower: [26, 0, 0], stalk: [12, 0, 0] }), { base: [0, 0.1, -0.2] }), k(0.7, P({ ...open(12) }), { base: [0, 0, 0] })], false),
    clip(root, 'roots_w', 1.1, [k(0, P({ ...open(10) })), k(0.9, P({ ...tend(-60), ...open(-10), stalk: [10, 0, 0], flower: [8, 0, 0] }), { base: [0, 0.3, 0] }), k(1.1, P({ ...tend(-66), ...open(-12), stalk: [12, 0, 0] }), { base: [0, 0.34, 0] })], false),
    clip(root, 'roots', 0.9, [k(0, P({ ...tend(-66), stalk: [12, 0, 0] }), { base: [0, 0.34, 0] }), k(0.1, P({ ...tend(40), stalk: [-8, 0, 0], flower: [-10, 0, 0] }), { base: [0, -0.1, 0] }), k(0.9, P({ ...tend(0), ...open(12) }), { base: [0, 0, 0] })], false),
    // fase 2: névoa de esporos — pétalas abrem de vez e a flor gira
    clip(root, 'spore_w', 1.0, [k(0, P({ ...open(10) })), k(0.85, P({ ...open(70), flower: [-12, 0, 0], stalk: [-6, 0, 0] }), { base: [0, 0.12, 0] })], false),
    clip(root, 'spore', 2.2, cyc(10, 2.2, (ph) => P({ ...open(72 + sn(ph) * 6), flower: [-12, ph * 720, 0], stalk: [-6, 0, 0], ...tend(sn(ph, 0.3) * 14) }), (ph) => ({ base: [0, 0.12 + sn(ph) * 0.06, 0] }))),
    // fase 3: salto entre plataformas
    clip(root, 'leap_w', 0.9, [k(0, P({ ...open(10) })), k(0.7, P({ ...legPose(0.25, 32), stalk: [14, 0, 0], flower: [16, 0, 0], ...open(-10) }), { base: [0, -0.6, -0.2] }), k(0.9, P({ ...legPose(0.25, 38), stalk: [18, 0, 0], ...open(-16) }), { base: [0, -0.72, -0.25] })], false),
    clip(root, 'leap', 0.8, [k(0, P({ ...legPose(0.25, 38), stalk: [18, 0, 0] }), { base: [0, -0.72, -0.25] }), k(0.2, P({ ...legPose(0.75, 20), stalk: [-12, 0, 0], ...open(50), flower: [-18, 0, 0] }), { base: [0, 0.4, 0.3] }), k(0.8, P({ ...legPose(0.5, 8), ...open(20) }), { base: [0, 0, 0] })], false),
    clip(root, 'land', 0.6, [k(0, P({ ...legPose(0.25, 30), stalk: [14, 0, 0], flower: [10, 0, 0] }), { base: [0, -0.6, 0] }), k(0.6, P({ ...open(14) }), { base: [0, 0, 0] })], false),
    // núcleo floral aberto depois do terceiro golpe (janela de dano)
    clip(root, 'stunned', 1.6, cyc(8, 1.6, (ph) => P({ ...open(84), flower: [-30, sn(ph) * 6, 0], stalk: [-10, 0, 0], coreN: [-10, 0, 0], ...tend(30) }), (ph) => ({ base: [0, -0.5 + sn(ph) * 0.03, 0] }))),
    clip(root, 'hit', 0.25, [k(0, P({ ...open(12) })), k(0.06, P({ ...open(30), flower: [-10, 8, 6] })), k(0.25, P({ ...open(12) }))], false),
    clip(root, 'death', 3.0, [k(0, P({ ...open(14) })), k(0.6, P({ ...open(60), flower: [-30, 20, 10], stalk: [-14, 0, 0] }), { base: [0, 0.1, 0] }), k(3.0, P({ ...open(-70), flower: [60, 40, 20], stalk: [40, 0, 6], ...tend(60), ...legPose(0.25, 30) }), { base: [0, -1.1, 0] })], false),
  ];
  return { scene: root, clips };
}

// ======================= LÍRIA — máquina botânica (NPC) =======================
export function buildLiria(): ModelAsset {
  const m = S(); const root = node('LIRIA');
  const hips = node('hips', [0, 0.92, 0], root);
  hips.add(mesh(rbox(0.4, 0.2, 0.28, 0.06), m.mossDark, [0, 0, 0]));
  // saia de folhas-placa
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const lf = node(`skirt${i}`, [Math.sin(a) * 0.17, -0.02, Math.cos(a) * 0.14], hips); lf.rotation.y = a; lf.add(mesh(rbox(0.12, 0.34, 0.015, 0.006), i % 2 ? m.moss : m.lilac, [0, -0.17, 0.05], [0.28, 0, 0])); }
  bipedLegs(hips, m, { hx: 0.12, l1: 0.42, l2: 0.42, w: 0.1, mat: m.mossDark, foot: m.rustG });
  const torso = node('torso', [0, 0.1, 0], hips);
  torso.add(mesh(rbox(0.42, 0.5, 0.28, 0.07), m.white, [0, 0.28, 0]));
  torso.add(mesh(rbox(0.3, 0.3, 0.04, 0.02), m.glassGreen, [0, 0.3, 0.145]));
  torso.add(mesh(sph(0.05, 8, 6), m.acid, [0, 0.3, 0.17], [0, 0, 0], 'lens_core'));
  torso.add(mesh(rbox(0.46, 0.05, 0.3, 0.015), m.amber, [0, 0.54, 0]));
  const neck = node('neck', [0, 0.58, 0], torso);
  const head = node('head', [0, 0.07, 0], neck);
  head.add(mesh(rbox(0.26, 0.22, 0.24, 0.07), m.white, [0, 0.07, 0]));
  head.add(mesh(rbox(0.2, 0.05, 0.03, 0.014), m.acid, [0, 0.08, 0.125], [0, 0, 0], 'visor'));
  // coroa de folhas e cabo-cabelo de vinhas que balançam
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; const lf = node(`leaf${i}`, [Math.sin(a) * 0.1, 0.2, Math.cos(a) * 0.1], head); lf.rotation.y = a; lf.add(mesh(rbox(0.07, 0.2, 0.012, 0.005), i % 2 ? m.acid : m.moss, [0, 0.1, 0.04], [0.5, 0, 0])); }
  for (let i = 0; i < 3; i++) { const v = node(`vine${i}`, [(i - 1) * 0.07, 0.08, -0.12], head); v.add(mesh(cyl(0.012, 0.016, 0.42, 5), m.moss, [0, -0.2, -0.04], [-0.2, 0, 0])); v.add(mesh(sph(0.026, 6, 5), m.lilacGlow, [0, -0.42, -0.08])); }
  for (const s of ['L', 'R'] as const) {
    const sx = s === 'L' ? 1 : -1;
    const sh = node(`shoulder${s}`, [0.27 * sx, 0.5, 0], torso);
    sh.add(mesh(sph(0.08, 8, 6), m.amber, [0, 0, 0]));
    sh.add(mesh(rbox(0.08, 0.28, 0.09, 0.03), m.moss, [0, -0.15, 0]));
    const el = node(`elbow${s}`, [0, -0.3, 0], sh);
    el.add(mesh(sph(0.05, 8, 6), m.steel, [0, 0, 0]));
    el.add(mesh(rbox(0.07, 0.28, 0.08, 0.025), m.mossDark, [0, -0.16, 0]));
    el.add(mesh(sph(0.055, 8, 6), m.white, [0, -0.34, 0]));
    if (s === 'R') { el.add(mesh(cyl(0.05, 0.07, 0.16, 10), m.steelDark, [0, -0.42, 0.04], [0.3, 0, 0])); el.add(mesh(sph(0.04, 8, 6), m.acid, [0, -0.52, 0.08], [0, 0, 0], 'lens_can')); }
  }
  const rest: R3 = { torso: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], shoulderL: [0, 0, 6], shoulderR: [0, 0, -6], elbowL: [-18, 0, 0], elbowR: [-22, 0, 0], thighL: [0, 0, 0], thighR: [0, 0, 0], kneeL: [3, 0, 0], kneeR: [3, 0, 0], ankleL: [0, 0, 0], ankleR: [0, 0, 0], hips: [0, 0, 0] };
  for (let i = 0; i < 9; i++) rest[`skirt${i}`] = [0, 0, 0];
  for (let i = 0; i < 6; i++) rest[`leaf${i}`] = [0, 0, 0];
  for (let i = 0; i < 3; i++) rest[`vine${i}`] = [0, 0, 0];
  const P = (o: R3): R3 => ({ ...rest, ...o });
  const sw = (ph: number, a: number): R3 => { const o: R3 = {}; for (let i = 0; i < 9; i++) o[`skirt${i}`] = [sn(ph, i / 9) * a, 0, 0]; for (let i = 0; i < 6; i++) o[`leaf${i}`] = [sn(ph, i / 6) * a * 1.5, 0, 0]; for (let i = 0; i < 3; i++) o[`vine${i}`] = [sn(ph, i * 0.2) * a * 3, 0, sn(ph, i * 0.2 + 0.25) * a * 2]; return o; };
  const clips = [
    clip(root, 'idle', 3.2, cyc(8, 3.2, (ph) => P({ ...sw(ph, 4), torso: [sn(ph) * 1.2, sn(ph, 0.2) * 2.5, 0], head: [sn(ph, 0.3) * 3, sn(ph) * 7, 0], shoulderR: [-sn(ph) * 3, 0, -6] }), (ph) => ({ hips: [0, sn(ph) * 0.01, 0] }))),
    clip(root, 'talk', 2.4, cyc(8, 2.4, (ph) => P({ ...sw(ph, 5), torso: [-2, sn(ph) * 4, 0], head: [sn(ph * 2) * 5, sn(ph) * 12, 0], shoulderR: [-50 + sn(ph * 2) * 18, 0, -16], elbowR: [-40 + sn(ph * 2) * 14, 0, 0], shoulderL: [-20 - sn(ph * 2, 0.3) * 8, 0, 14] }))),
    clip(root, 'walk', 1.5, cyc(12, 1.5, (ph) => P({ ...walkP(ph, 18, 26, 2), ...sw(ph, 8), torso: [2, sn(ph) * 4, 0], shoulderL: [sn(ph) * 14, 0, 6], shoulderR: [-sn(ph) * 14, 0, -6] }), (ph) => ({ hips: [0, Math.abs(sn(ph)) * 0.04 - 0.015, 0] }))),
  ];
  return { scene: root, clips };
}

export const MODEL_BUILDERS3: Record<string, () => ModelAsset> = { e11: buildE11, e12: buildE12, e13: buildE13, e14: buildE14, e15: buildE15, b03: buildB03, liria: buildLiria };
