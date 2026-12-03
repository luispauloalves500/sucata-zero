// Z-01: rig de nós rígidos com sockets e clipes de animação (exportado para public/assets/robots/z01.glb)
import * as THREE from 'three';
import { PAL, mat, mesh, node, rbox, cyl, sph, clip, gait, hose, type ModelAsset, type Key, type Ease, type GaitOpts } from './kit';

export const Z_SOCKETS = [
  'SOCKET_HIPS', 'SOCKET_TORSO', 'SOCKET_CORE', 'SOCKET_HEAD',
  'SOCKET_ARM_L_UPPER', 'SOCKET_ARM_L_FORE', 'SOCKET_ARM_R_UPPER', 'SOCKET_ARM_R_FORE',
  'SOCKET_LEG_L_THIGH', 'SOCKET_LEG_L_SHIN', 'SOCKET_LEG_R_THIGH', 'SOCKET_LEG_R_SHIN',
  'SOCKET_LEG_L_FOOT', 'SOCKET_LEG_R_FOOT',
] as const;

/** Medidas da perna (m) usadas pelo gerador de passada e pela calibração em runtime. */
export const Z_LEG = { hipJointY: 0.71, l1: 0.34, l2: 0.3, footH: 0.0725 };
/** Distância por ciclo de cada passada (fase dirigida pela distância em Robot.update). */
export const Z_GAIT = { walk: 0.95, run: 2.3, sprint: 3.3 };

export function buildZ01Rig(): THREE.Object3D {
  const dark = mat('z_joint', PAL.zJoint, { rough: 0.45, metal: 0.7 });
  const darker = mat('z_dark', PAL.zDark, { rough: 0.6, metal: 0.5 });
  const cyan = mat('z_cyan', PAL.zCyan, { emissive: PAL.zCyan, ei: 2.2, rough: 0.3, metal: 0 });
  const copper = mat('z_copper', PAL.copper, { rough: 0.35, metal: 0.9 });

  const root = node('Z01');
  const hips = node('hips', [0, 0.74, 0], root);
  node('SOCKET_HIPS', [0, 0, 0], hips);
  hips.add(mesh(sph(0.085, 12, 8), dark, [0, 0, 0]));
  const torso = node('torso', [0, 0.06, 0], hips);
  node('SOCKET_TORSO', [0, 0, 0], torso);
  // coluna/espinha mecânica visível entre quadril e peito
  torso.add(mesh(cyl(0.06, 0.07, 0.14, 10), darker, [0, 0.05, 0]));
  const core = node('core', [0, 0.27, 0.165], torso);
  node('SOCKET_CORE', [0, 0, 0], core);
  const neck = node('neck', [0, 0.5, 0], torso);
  neck.add(mesh(cyl(0.045, 0.06, 0.1, 10), dark, [0, 0.03, 0]));
  hose(neck, darker, [[0.05, -0.04, -0.04], [0.06, 0.04, -0.07], [0.03, 0.1, -0.05]], 0.012, 8);
  const head = node('head', [0, 0.07, 0], neck);
  node('SOCKET_HEAD', [0, 0, 0], head);

  for (const side of ['L', 'R'] as const) {
    const sx = side === 'L' ? 1 : -1;
    const sh = node(`shoulder${side}`, [0.29 * sx, 0.4, 0], torso);
    sh.add(mesh(sph(0.075, 12, 8), dark, [0, 0, 0]));
    node(`SOCKET_ARM_${side}_UPPER`, [0, 0, 0], sh);
    const el = node(`elbow${side}`, [0, -0.27, 0], sh);
    node(`SOCKET_ARM_${side}_FORE`, [0, 0, 0], el);
    const th = node(`thigh${side}`, [0.12 * sx, -0.03, 0], hips);
    th.add(mesh(sph(0.075, 12, 8), dark, [0, 0, 0]));
    node(`SOCKET_LEG_${side}_THIGH`, [0, 0, 0], th);
    const kn = node(`knee${side}`, [0, -0.34, 0], th);
    kn.add(mesh(sph(0.06, 10, 8), dark, [0, 0, 0]));
    node(`SOCKET_LEG_${side}_SHIN`, [0, 0, 0], kn);
    // tornozelo: o pé fica plano no chão durante o apoio (sem deslizar nem atravessar o piso)
    const an = node(`ankle${side}`, [0, -0.3, 0], kn);
    an.add(mesh(sph(0.045, 10, 8), dark, [0, 0, 0]));
    node(`SOCKET_LEG_${side}_FOOT`, [0, 0, 0], an);
  }
  // Toco do braço direito arrancado (visível enquanto não houver braço direito)
  const stub = node('STUB_R', [0, 0, 0], root.getObjectByName('shoulderR')!);
  stub.add(mesh(cyl(0.06, 0.05, 0.12, 10), mat('z_body2', PAL.zBody2, { rough: 0.6, metal: 0.25 }), [0, -0.07, 0]));
  stub.add(mesh(cyl(0.035, 0.03, 0.06, 8), darker, [0, -0.15, 0]));
  hose(stub, copper, [[0.01, -0.13, 0], [0.04, -0.2, 0.02], [0.02, -0.25, 0.05]], 0.008, 6);
  hose(stub, mat('z_wire_r', 0xc0392b, { rough: 0.5, metal: 0.1 }), [[-0.01, -0.13, 0], [-0.03, -0.19, -0.02], [-0.05, -0.22, 0.01]], 0.008, 6);
  stub.add(mesh(sph(0.012, 6, 4), cyan, [0.02, -0.25, 0.05], [0, 0, 0], 'stub_spark'));
  return root;
}

const k = (t: number, r: Key['r'], p?: Key['p'], e?: Ease): Key => ({ t, r, p, e });
type R = Record<string, [number, number, number]>;

export function buildZ01Clips(root: THREE.Object3D): THREE.AnimationClip[] {
  const C: THREE.AnimationClip[] = [];
  // repouso: braços levemente abertos
  const rest: R = {
    shoulderL: [0, 0, 9], shoulderR: [0, 0, -9], elbowL: [-12, 0, 0], elbowR: [-12, 0, 0],
    thighL: [0, 0, 0], thighR: [0, 0, 0], kneeL: [0, 0, 0], kneeR: [0, 0, 0], ankleL: [0, 0, 0], ankleR: [0, 0, 0],
    torso: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], hips: [0, 0, 0], core: [0, 0, 0],
  };
  /** pose completa; o tornozelo compensa coxa+joelho para manter o pé plano (a menos que seja dado) */
  const P = (o: R): R => {
    const r = { ...rest, ...o };
    for (const s of ['L', 'R']) if (!o['ankle' + s]) r['ankle' + s] = [-(r['thigh' + s][0] + r['knee' + s][0]) - (r.hips[0] ?? 0), 0, 0];
    return r;
  };
  /** agachamento com pés no chão: dado o recuo do quadril (m), devolve coxa/joelho por IK simples */
  const crouch = (dy: number, fwdL = 0, fwdR = 0): R => {
    const out: R = {};
    const L1 = 0.34, L2 = 0.3, hy = 0.71 + dy - 0.0725;
    for (const [s, fz] of [['L', fwdL], ['R', fwdR]] as const) {
      const d = Math.min(Math.hypot(fz, hy), (L1 + L2) * 0.995);
      const a = Math.atan2(-fz, hy), b = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
      const kn = Math.PI - Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2));
      out['thigh' + s] = [(a - b) * 57.2958, 0, 0]; out['knee' + s] = [kn * 57.2958, 0, 0];
    }
    return out;
  };

  // ---------------- parado ----------------
  C.push(clip(root, 'idle', 2.8, [
    k(0, P({ ...crouch(-0.012, 0.04, -0.05) }), { hips: [0, -0.012, 0], torso: [0, 0, 0] }),
    k(1.4, P({ ...crouch(-0.024, 0.04, -0.05), torso: [3, 2, 0], shoulderL: [4, 0, 12], shoulderR: [4, 0, -12], neck: [-3, 5, 0], head: [0, 0, 2], elbowL: [-18, 0, 0], elbowR: [-18, 0, 0] }), { hips: [0, -0.024, 0], torso: [0, 0.008, 0] }),
  ]));
  C.push(clip(root, 'idle2', 3.4, [
    k(0, P({ ...crouch(-0.012, 0.04, -0.05) }), { hips: [0, -0.012, 0] }),
    k(0.7, P({ ...crouch(-0.02, 0.04, -0.05), neck: [6, 38, 0], head: [0, 12, 6], torso: [0, 12, 0] }), { hips: [0, -0.02, 0] }),
    k(1.1, P({ ...crouch(-0.02, 0.04, -0.05), neck: [6, 40, 0], head: [0, 14, 8], torso: [0, 12, 0] }), { hips: [0, -0.02, 0] }),
    k(1.8, P({ ...crouch(-0.02, 0.04, -0.05), neck: [8, -32, 0], head: [0, -10, -6], torso: [0, -9, 0] }), { hips: [0, -0.02, 0] }),
    k(2.5, P({ ...crouch(-0.03, 0.04, -0.05), neck: [-14, 0, 0], shoulderL: [-28, 0, 16], elbowL: [-40, 0, 0], torso: [-3, 0, 0] }), { hips: [0, -0.03, 0] }),
    k(3.4, P({ ...crouch(-0.012, 0.04, -0.05) }), { hips: [0, -0.012, 0] }),
  ], false));

  // ---------------- locomoção (IK, contato real) ----------------
  const base: Omit<GaitOpts, 'dur' | 'D' | 'duty' | 'fwd' | 'drop' | 'bob' | 'lift' | 'run'> = {
    ...Z_LEG, hips: 'hips', legs: [{ thigh: 'thighL', knee: 'kneeL', ankle: 'ankleL' }, { thigh: 'thighR', knee: 'kneeR', ankle: 'ankleR' }],
    torso: 'torso', neck: 'neck', arms: [{ shoulder: 'shoulderL', elbow: 'elbowL' }, { shoulder: 'shoulderR', elbow: 'elbowR' }], rest,
  };
  C.push(gait(root, 'walk', { ...base, dur: 0.62, D: Z_GAIT.walk, duty: 0.62, fwd: 0.48, drop: -0.06, bob: 0.012, lift: 0.07, run: false, hipYaw: 5, hipRoll: 3, sway: 0.012, lean: 4, twist: 5, armSwing: 20, elbowBase: -16, elbowSwing: 16 }));
  C.push(gait(root, 'run', { ...base, dur: 0.56, D: Z_GAIT.run, duty: 0.3, fwd: 0.42, drop: -0.11, bob: 0.028, lift: 0.17, run: true, hipYaw: 9, hipRoll: 2, sway: 0.008, lean: 13, twist: 11, armSwing: 44, elbowBase: -78, elbowSwing: 22 }));
  C.push(gait(root, 'sprint', { ...base, dur: 0.5, D: Z_GAIT.sprint, duty: 0.24, fwd: 0.42, drop: -0.14, bob: 0.035, lift: 0.22, run: true, hipYaw: 11, hipRoll: 2, sway: 0.006, lean: 22, twist: 13, armSwing: 62, elbowBase: -88, elbowSwing: 18,
    extra: (ph) => ({ r: { head: [-8, 0, 0], core: [0, 0, 0] }, p: {} }) }));

  // ---------------- ar ----------------
  // salto: impulso (agacha) -> estende tudo -> encolhe as pernas no ápice
  C.push(clip(root, 'jump', 0.42, [
    k(0, P({ ...crouch(-0.16, 0.06, -0.06), torso: [22, 0, 0], neck: [-14, 0, 0], shoulderL: [35, 0, 18], shoulderR: [35, 0, -18], elbowL: [-30, 0, 0], elbowR: [-30, 0, 0] }), { hips: [0, -0.16, 0] }),
    k(0.1, P({ thighL: [-30, 0, 0], kneeL: [12, 0, 0], thighR: [8, 0, 0], kneeR: [6, 0, 0], ankleL: [30, 0, 0], ankleR: [35, 0, 0], torso: [-6, 0, 0], neck: [-6, 0, 0], shoulderL: [-150, 0, 22], shoulderR: [-138, 0, -22], elbowL: [-18, 0, 0], elbowR: [-18, 0, 0] }), { hips: [0, 0.04, 0] }, 'out'),
    k(0.42, P({ thighL: [-62, 0, 0], kneeL: [88, 0, 0], thighR: [-28, 0, 0], kneeR: [72, 0, 0], ankleL: [10, 0, 0], ankleR: [18, 0, 0], torso: [8, 0, 0], neck: [-4, 0, 0], shoulderL: [-70, 0, 42], shoulderR: [-64, 0, -42], elbowL: [-44, 0, 0], elbowR: [-44, 0, 0] }), { hips: [0, 0.02, 0] }, 'io'),
  ], false));
  C.push(clip(root, 'fall', 0.9, [
    k(0, P({ thighL: [-34, 0, 0], kneeL: [56, 0, 0], thighR: [-8, 0, 0], kneeR: [34, 0, 0], ankleL: [14, 0, 0], ankleR: [20, 0, 0], shoulderL: [-34, 0, 58], shoulderR: [-30, 0, -58], elbowL: [-30, 0, 0], elbowR: [-30, 0, 0], torso: [6, 0, 0], neck: [6, 0, 0] })),
    k(0.45, P({ thighL: [-18, 0, 0], kneeL: [40, 0, 0], thighR: [-30, 0, 0], kneeR: [50, 0, 0], ankleL: [20, 0, 0], ankleR: [14, 0, 0], shoulderL: [-22, 0, 68], shoulderR: [-24, 0, -68], elbowL: [-20, 0, 0], elbowR: [-22, 0, 0], torso: [3, 0, 0], neck: [9, 0, 0] })),
  ]));
  // aterrissagem: impacto absorvido nos joelhos e recuperação
  C.push(clip(root, 'land', 0.36, [
    k(0, P({ ...crouch(-0.08, 0.1, -0.08), torso: [14, 0, 0], shoulderL: [-30, 0, 40], shoulderR: [-30, 0, -40] }), { hips: [0, -0.08, 0] }),
    k(0.07, P({ ...crouch(-0.22, 0.1, -0.1), torso: [30, 0, 0], neck: [-18, 0, 0], shoulderL: [-12, 0, 38], shoulderR: [-12, 0, -38], elbowL: [-34, 0, 0], elbowR: [-34, 0, 0] }), { hips: [0, -0.22, 0] }, 'out'),
    k(0.36, P({ ...crouch(-0.015, 0.04, -0.05) }), { hips: [0, -0.015, 0] }, 'io'),
  ], false));
  // esquiva: arranque baixo, giro de corpo e retomada (0,45 s)
  C.push(clip(root, 'dodge', 0.45, [
    k(0, P({ ...crouch(-0.12, 0.18, -0.12), torso: [26, 0, 0], shoulderL: [40, 0, 30], shoulderR: [40, 0, -30] }), { hips: [0, -0.12, 0] }),
    k(0.08, P({ ...crouch(-0.26, 0.26, -0.22), torso: [46, 0, 0], neck: [-28, 0, 0], shoulderL: [62, 0, 22], shoulderR: [62, 0, -22], elbowL: [-50, 0, 0], elbowR: [-50, 0, 0], hips: [12, 0, 0] }), { hips: [0, -0.27, 0.04] }, 'out'),
    k(0.26, P({ ...crouch(-0.24, -0.1, 0.24), torso: [40, 0, 0], neck: [-24, 0, 0], shoulderL: [48, 0, 26], shoulderR: [48, 0, -26], elbowL: [-60, 0, 0], elbowR: [-60, 0, 0], hips: [10, 0, 0] }), { hips: [0, -0.25, 0.03] }),
    k(0.45, P({ ...crouch(-0.04, 0.05, -0.05), torso: [8, 0, 0] }), { hips: [0, -0.04, 0] }, 'io'),
  ], false));

  // ---------------- defesa ----------------
  const guard: R = { ...crouch(-0.07, 0.12, -0.12), shoulderL: [-78, -12, -30], elbowL: [-84, 0, 0], shoulderR: [-34, 0, -22], elbowR: [-78, 0, 0], torso: [9, 16, 0], neck: [-6, -12, 0] };
  C.push(clip(root, 'block', 0.6, [
    k(0, P(guard), { hips: [0, -0.07, 0] }),
    k(0.3, P({ ...guard, ...crouch(-0.08, 0.12, -0.12), shoulderL: [-80, -12, -31], torso: [10, 16, 0] }), { hips: [0, -0.08, 0] }),
  ]));
  // aparar: escudo bate para fora com um giro curto (janela de 0,08 s) e volta à guarda
  C.push(clip(root, 'parry', 0.35, [
    k(0, P(guard), { hips: [0, -0.07, 0] }),
    k(0.06, P({ ...crouch(-0.1, 0.16, -0.14), shoulderL: [-100, 34, 34], elbowL: [-26, 0, 0], shoulderR: [-20, 0, -30], elbowR: [-60, 0, 0], torso: [4, -28, 0], neck: [-4, 18, 0] }), { hips: [0, -0.1, 0.02] }, 'out'),
    k(0.14, P({ ...crouch(-0.1, 0.16, -0.14), shoulderL: [-104, 38, 38], elbowL: [-22, 0, 0], shoulderR: [-20, 0, -30], elbowR: [-60, 0, 0], torso: [3, -31, 0], neck: [-4, 20, 0] }), { hips: [0, -0.1, 0.02] }),
    k(0.35, P({ ...crouch(-0.05, 0.08, -0.08), shoulderL: [-46, 0, 18], elbowL: [-44, 0, 0], torso: [3, -6, 0] }), { hips: [0, -0.05, 0] }, 'io'),
  ], false));

  // ---------------- golpes (duração = startup+ativo+recuperação; contato em `startup`) ----------------
  // Rebitador r1 (0,10/0,08/0,20): jab direito
  C.push(clip(root, 'atk1', 0.38, [
    k(0, P({ ...crouch(-0.05, 0.1, -0.1), shoulderR: [-26, 0, -18], elbowR: [-104, 0, 0], torso: [6, 18, 0], shoulderL: [-40, 0, 20], elbowL: [-70, 0, 0] }), { hips: [0, -0.05, 0] }),
    k(0.06, P({ ...crouch(-0.07, 0.12, -0.14), shoulderR: [-18, 0, -24], elbowR: [-122, 0, 0], torso: [8, 32, 0], neck: [0, -22, 0], shoulderL: [-50, 0, 18], elbowL: [-76, 0, 0] }), { hips: [0, -0.07, -0.02] }, 'out'),
    k(0.1, P({ ...crouch(-0.08, 0.26, -0.16), shoulderR: [-92, 0, 2], elbowR: [-4, 0, 0], torso: [12, -26, 0], neck: [-4, 18, 0], shoulderL: [14, 0, 28], elbowL: [-60, 0, 0], hips: [0, -10, 0] }), { hips: [0, -0.08, 0.07] }, 'in'),
    k(0.18, P({ ...crouch(-0.085, 0.27, -0.16), shoulderR: [-95, 0, 4], elbowR: [-2, 0, 0], torso: [13, -30, 0], neck: [-4, 20, 0], shoulderL: [18, 0, 28], elbowL: [-58, 0, 0], hips: [0, -12, 0] }), { hips: [0, -0.085, 0.08] }),
    k(0.38, P({ ...crouch(-0.05, 0.1, -0.08), shoulderR: [-36, 0, -14], elbowR: [-84, 0, 0], torso: [5, -6, 0], shoulderL: [-30, 0, 18], elbowL: [-60, 0, 0] }), { hips: [0, -0.05, 0.02] }, 'io'),
  ], false));
  // r2 (0,12/0,09/0,21): gancho esquerdo cruzado
  C.push(clip(root, 'atk2', 0.42, [
    k(0, P({ ...crouch(-0.05, 0.1, -0.08), shoulderL: [-30, 0, 30], elbowL: [-60, 0, 0], shoulderR: [-36, 0, -14], elbowR: [-84, 0, 0], torso: [5, -6, 0] }), { hips: [0, -0.05, 0.02] }),
    k(0.07, P({ ...crouch(-0.07, 0.06, -0.12), shoulderL: [-14, -10, 74], elbowL: [-56, 0, 0], torso: [6, -34, 0], neck: [0, 24, 0], shoulderR: [-44, 0, -20], elbowR: [-90, 0, 0] }), { hips: [0, -0.07, -0.01] }, 'out'),
    k(0.12, P({ ...crouch(-0.09, -0.12, 0.24), shoulderL: [-88, -64, -8], elbowL: [-24, 0, 0], torso: [10, 34, 0], neck: [-4, -22, 0], shoulderR: [-30, 0, -32], elbowR: [-62, 0, 0], hips: [0, 12, 0] }), { hips: [0, -0.09, 0.06] }, 'in'),
    k(0.21, P({ ...crouch(-0.095, -0.12, 0.25), shoulderL: [-86, -72, -12], elbowL: [-20, 0, 0], torso: [11, 40, 0], neck: [-4, -26, 0], shoulderR: [-28, 0, -34], elbowR: [-60, 0, 0], hips: [0, 14, 0] }), { hips: [0, -0.095, 0.07] }),
    k(0.42, P({ ...crouch(-0.05, 0.06, -0.06), shoulderL: [-32, 0, 16], elbowL: [-42, 0, 0], shoulderR: [-30, 0, -14], elbowR: [-70, 0, 0], torso: [4, 6, 0] }), { hips: [0, -0.05, 0.02] }, 'io'),
  ], false));
  // r3 (0,18/0,10/0,27): soco descendente com o corpo todo
  C.push(clip(root, 'atk3', 0.55, [
    k(0, P({ ...crouch(-0.05, 0.06, -0.06), shoulderR: [-30, 0, -14], elbowR: [-70, 0, 0], torso: [4, 6, 0] }), { hips: [0, -0.05, 0.02] }),
    k(0.12, P({ ...crouch(0.0, 0.08, -0.06), shoulderR: [-174, 0, -12], elbowR: [-64, 0, 0], shoulderL: [-50, 0, 34], elbowL: [-40, 0, 0], torso: [-16, 14, 0], neck: [-10, -8, 0] }), { hips: [0, 0.02, -0.03] }, 'out'),
    k(0.18, P({ ...crouch(-0.18, 0.34, -0.2), shoulderR: [-58, 0, 2], elbowR: [-8, 0, 0], torso: [36, -6, 0], neck: [-22, 0, 0], shoulderL: [22, 0, 40], elbowL: [-30, 0, 0] }), { hips: [0, -0.18, 0.1] }, 'in'),
    k(0.28, P({ ...crouch(-0.2, 0.35, -0.2), shoulderR: [-50, 0, 4], elbowR: [-6, 0, 0], torso: [40, -8, 0], neck: [-24, 0, 0], shoulderL: [26, 0, 42], elbowL: [-28, 0, 0] }), { hips: [0, -0.2, 0.11] }),
    k(0.55, P({ ...crouch(-0.04, 0.06, -0.06), shoulderR: [-28, 0, -14], elbowR: [-40, 0, 0], torso: [6, 0, 0] }), { hips: [0, -0.04, 0.02] }, 'io'),
  ], false));
  // Garra (sem braço direito): varredura com a esquerda (0,12/0,10/0,20)
  C.push(clip(root, 'claw', 0.42, [
    k(0, P({ ...crouch(-0.05, 0.08, -0.08), shoulderL: [-26, 0, 50], elbowL: [-60, 0, 0], torso: [4, -10, 0] }), { hips: [0, -0.05, 0] }),
    k(0.07, P({ ...crouch(-0.06, 0.06, -0.1), shoulderL: [-26, 10, 76], elbowL: [-64, 0, 0], torso: [4, -34, 0], neck: [0, 22, 0] }), { hips: [0, -0.06, -0.01] }, 'out'),
    k(0.12, P({ ...crouch(-0.08, -0.1, 0.2), shoulderL: [-84, -54, -6], elbowL: [-18, 0, 0], torso: [9, 30, 0], neck: [-2, -18, 0] }), { hips: [0, -0.08, 0.05] }, 'in'),
    k(0.22, P({ ...crouch(-0.085, -0.1, 0.2), shoulderL: [-80, -64, -10], elbowL: [-16, 0, 0], torso: [10, 36, 0], neck: [-2, -22, 0] }), { hips: [0, -0.085, 0.06] }),
    k(0.42, P({ ...crouch(-0.04, 0.05, -0.05), shoulderL: [-24, 0, 16], elbowL: [-36, 0, 0], torso: [3, 4, 0] }), { hips: [0, -0.04, 0] }, 'io'),
  ], false));
  // Golpe pesado do Rebitador (0,45/0,15/0,35): carga longa e visível, impacto no chão
  C.push(clip(root, 'heavy', 0.95, [
    k(0, P({ ...crouch(-0.04, 0.05, -0.05) }), { hips: [0, -0.04, 0] }),
    k(0.3, P({ ...crouch(-0.04, 0.1, -0.16), shoulderR: [-178, 0, -22], elbowR: [-74, 0, 0], shoulderL: [-34, 0, 46], elbowL: [-40, 0, 0], torso: [-18, 26, 0], neck: [10, -14, 0] }), { hips: [0, 0.0, -0.05] }, 'out'),
    k(0.42, P({ ...crouch(-0.02, 0.12, -0.18), shoulderR: [-188, 0, -24], elbowR: [-80, 0, 0], shoulderL: [-36, 0, 48], elbowL: [-42, 0, 0], torso: [-22, 28, 0], neck: [12, -16, 0] }), { hips: [0, 0.02, -0.06] }, 'io'),
    k(0.45, P({ ...crouch(-0.27, 0.38, -0.24), shoulderR: [-52, 0, 0], elbowR: [-4, 0, 0], shoulderL: [12, 0, 42], elbowL: [-24, 0, 0], torso: [44, -8, 0], neck: [-26, 0, 0] }), { hips: [0, -0.27, 0.13] }, 'in'),
    k(0.66, P({ ...crouch(-0.26, 0.38, -0.24), shoulderR: [-48, 0, 2], elbowR: [-8, 0, 0], shoulderL: [14, 0, 44], elbowL: [-24, 0, 0], torso: [40, -6, 0], neck: [-22, 0, 0] }), { hips: [0, -0.26, 0.12] }),
    k(0.95, P({ ...crouch(-0.04, 0.05, -0.05) }), { hips: [0, -0.04, 0] }, 'io'),
  ], false));
  // Martelo h1/h2/h3 (mais lentos, o peso puxa o corpo)
  C.push(clip(root, 'hatk1', 0.52, [
    k(0, P({ ...crouch(-0.06, 0.1, -0.1), shoulderR: [-30, 0, -20], elbowR: [-60, 0, 0], torso: [6, 10, 0] }), { hips: [0, -0.06, 0] }),
    k(0.11, P({ ...crouch(-0.08, 0.12, -0.16), shoulderR: [-40, 40, -70], elbowR: [-50, 0, 0], torso: [8, 48, 0], neck: [0, -30, 0], shoulderL: [-40, 0, 30], elbowL: [-60, 0, 0] }), { hips: [0, -0.08, -0.03] }, 'out'),
    k(0.16, P({ ...crouch(-0.12, 0.3, -0.18), shoulderR: [-84, -40, -6], elbowR: [-10, 0, 0], torso: [14, -32, 0], neck: [-6, 20, 0], shoulderL: [10, 0, 36], elbowL: [-50, 0, 0], hips: [0, -14, 0] }), { hips: [0, -0.12, 0.08] }, 'in'),
    k(0.28, P({ ...crouch(-0.13, 0.3, -0.18), shoulderR: [-76, -56, -2], elbowR: [-12, 0, 0], torso: [16, -42, 0], neck: [-6, 26, 0], shoulderL: [14, 0, 36], elbowL: [-50, 0, 0], hips: [0, -16, 0] }), { hips: [0, -0.13, 0.09] }),
    k(0.52, P({ ...crouch(-0.06, 0.1, -0.08), shoulderR: [-30, 0, -18], elbowR: [-50, 0, 0], torso: [6, -8, 0] }), { hips: [0, -0.06, 0.02] }, 'io'),
  ], false));
  C.push(clip(root, 'hatk2', 0.56, [
    k(0, P({ ...crouch(-0.06, 0.1, -0.08), shoulderR: [-30, 0, -18], elbowR: [-50, 0, 0], torso: [6, -8, 0] }), { hips: [0, -0.06, 0.02] }),
    k(0.12, P({ ...crouch(-0.08, -0.06, 0.12), shoulderR: [-70, -60, -10], elbowR: [-30, 0, 0], torso: [6, -50, 0], neck: [0, 30, 0], shoulderL: [-50, 0, 30], elbowL: [-60, 0, 0] }), { hips: [0, -0.08, 0] }, 'out'),
    k(0.18, P({ ...crouch(-0.12, -0.14, 0.3), shoulderR: [-84, 50, -40], elbowR: [-8, 0, 0], torso: [12, 36, 0], neck: [-4, -24, 0], shoulderL: [10, 0, 40], elbowL: [-40, 0, 0], hips: [0, 14, 0] }), { hips: [0, -0.12, 0.07] }, 'in'),
    k(0.3, P({ ...crouch(-0.13, -0.14, 0.3), shoulderR: [-78, 64, -46], elbowR: [-10, 0, 0], torso: [14, 46, 0], neck: [-4, -28, 0], shoulderL: [14, 0, 42], elbowL: [-40, 0, 0], hips: [0, 16, 0] }), { hips: [0, -0.13, 0.08] }),
    k(0.56, P({ ...crouch(-0.06, 0.06, -0.06), shoulderR: [-30, 0, -18], elbowR: [-50, 0, 0], torso: [5, 6, 0] }), { hips: [0, -0.06, 0.02] }, 'io'),
  ], false));
  C.push(clip(root, 'hatk3', 0.72, [
    k(0, P({ ...crouch(-0.06, 0.06, -0.06), shoulderR: [-30, 0, -18], elbowR: [-50, 0, 0], torso: [5, 6, 0] }), { hips: [0, -0.06, 0.02] }),
    k(0.2, P({ ...crouch(0.0, 0.1, -0.1), shoulderR: [-196, 0, -14], elbowR: [-40, 0, 0], shoulderL: [-170, 0, 20], elbowL: [-50, 0, 0], torso: [-22, 4, 0], neck: [12, 0, 0] }), { hips: [0, 0.03, -0.05] }, 'out'),
    k(0.26, P({ ...crouch(-0.26, 0.36, -0.26), shoulderR: [-46, 0, 0], elbowR: [-4, 0, 0], shoulderL: [-50, 0, 10], elbowL: [-20, 0, 0], torso: [48, 0, 0], neck: [-28, 0, 0] }), { hips: [0, -0.26, 0.14] }, 'in'),
    k(0.42, P({ ...crouch(-0.27, 0.36, -0.26), shoulderR: [-42, 0, 2], elbowR: [-6, 0, 0], shoulderL: [-46, 0, 12], elbowL: [-22, 0, 0], torso: [50, 0, 0], neck: [-28, 0, 0] }), { hips: [0, -0.27, 0.14] }),
    k(0.72, P({ ...crouch(-0.05, 0.06, -0.06), shoulderR: [-26, 0, -14], elbowR: [-40, 0, 0], torso: [6, 0, 0] }), { hips: [0, -0.05, 0.02] }, 'io'),
  ], false));
  C.push(clip(root, 'hheavy', 1.06, [
    k(0, P({ ...crouch(-0.04, 0.05, -0.05) }), { hips: [0, -0.04, 0] }),
    k(0.34, P({ ...crouch(-0.05, 0.12, -0.2), shoulderR: [-60, 70, -80], elbowR: [-30, 0, 0], shoulderL: [-60, 30, 40], elbowL: [-50, 0, 0], torso: [-6, 80, 0], neck: [0, -50, 0], hips: [0, 20, 0] }), { hips: [0, -0.02, -0.04] }, 'out'),
    k(0.48, P({ ...crouch(-0.03, 0.12, -0.22), shoulderR: [-64, 76, -84], elbowR: [-28, 0, 0], shoulderL: [-62, 30, 42], elbowL: [-50, 0, 0], torso: [-8, 88, 0], neck: [0, -54, 0], hips: [0, 24, 0] }), { hips: [0, 0.0, -0.05] }, 'io'),
    k(0.5, P({ ...crouch(-0.22, 0.34, -0.26), shoulderR: [-88, -50, -10], elbowR: [-4, 0, 0], shoulderL: [10, 0, 40], elbowL: [-30, 0, 0], torso: [24, -50, 0], neck: [-12, 30, 0], hips: [0, -20, 0] }), { hips: [0, -0.22, 0.12] }, 'in'),
    k(0.7, P({ ...crouch(-0.24, 0.34, -0.26), shoulderR: [-82, -70, -4], elbowR: [-6, 0, 0], shoulderL: [14, 0, 42], elbowL: [-30, 0, 0], torso: [26, -62, 0], neck: [-12, 36, 0], hips: [0, -24, 0] }), { hips: [0, -0.24, 0.12] }),
    k(1.06, P({ ...crouch(-0.04, 0.05, -0.05) }), { hips: [0, -0.04, 0] }, 'io'),
  ], false));
  // Canhão de Íons (P14): recuo do disparo
  C.push(clip(root, 'shoot', 0.5, [
    k(0, P({ ...crouch(-0.06, 0.14, -0.12), shoulderR: [-88, 0, -4], elbowR: [-6, 0, 0], torso: [4, -18, 0], neck: [0, 14, 0], shoulderL: [-30, 0, 30], elbowL: [-60, 0, 0] }), { hips: [0, -0.06, 0] }),
    k(0.12, P({ ...crouch(-0.07, 0.14, -0.12), shoulderR: [-90, 0, -4], elbowR: [-4, 0, 0], torso: [4, -20, 0], neck: [0, 16, 0], shoulderL: [-30, 0, 30], elbowL: [-60, 0, 0] }), { hips: [0, -0.07, 0] }),
    k(0.17, P({ ...crouch(-0.08, 0.1, -0.16), shoulderR: [-112, 0, -8], elbowR: [-30, 0, 0], torso: [-8, -14, 0], neck: [-6, 12, 0], shoulderL: [-24, 0, 34], elbowL: [-60, 0, 0] }), { hips: [0, -0.08, -0.05] }, 'out'),
    k(0.5, P({ ...crouch(-0.06, 0.12, -0.12), shoulderR: [-86, 0, -4], elbowR: [-8, 0, 0], torso: [4, -16, 0], neck: [0, 12, 0], shoulderL: [-30, 0, 30], elbowL: [-60, 0, 0] }), { hips: [0, -0.06, 0] }, 'io'),
  ], false));
  // Serra Circular (P13): estocada contínua com tremor
  C.push(clip(root, 'saw', 0.3, [
    k(0, P({ ...crouch(-0.1, 0.2, -0.16), shoulderR: [-86, -10, -2], elbowR: [-10, 0, 0], torso: [14, -20, 0], neck: [-6, 14, 0], shoulderL: [-40, 0, 30], elbowL: [-70, 0, 0] }), { hips: [0, -0.1, 0.05] }),
    k(0.15, P({ ...crouch(-0.11, 0.2, -0.16), shoulderR: [-90, -6, 0], elbowR: [-6, 0, 0], torso: [16, -22, 2], neck: [-6, 15, 0], shoulderL: [-42, 0, 30], elbowL: [-70, 0, 0] }), { hips: [0, -0.11, 0.06] }),
  ]));

  // ---------------- reações ----------------
  C.push(clip(root, 'hit', 0.4, [
    k(0, P({ ...crouch(-0.04, 0.05, -0.05) }), { hips: [0, -0.04, 0] }),
    k(0.05, P({ ...crouch(-0.1, 0.04, -0.2), torso: [-24, 10, 4], neck: [-24, 0, 0], head: [-6, 8, 0], shoulderL: [22, 0, 44], shoulderR: [22, 0, -44], elbowL: [-40, 0, 0], elbowR: [-40, 0, 0] }), { hips: [0, -0.1, -0.07] }, 'out'),
    k(0.4, P({ ...crouch(-0.04, 0.05, -0.05) }), { hips: [0, -0.04, 0] }, 'io'),
  ], false));
  C.push(clip(root, 'death', 1.5, [
    k(0, P({})),
    k(0.12, P({ torso: [-28, 6, 0], neck: [-30, 0, 0], shoulderL: [34, 0, 56], shoulderR: [34, 0, -56], elbowL: [-20, 0, 0], elbowR: [-20, 0, 0] }), { hips: [0, -0.03, -0.04] }, 'out'),
    k(0.55, P({ ...crouch(-0.3, 0.1, -0.05), torso: [36, 0, 8], neck: [24, 14, 0], shoulderL: [-10, 0, 30], shoulderR: [-10, 0, -24], elbowL: [-30, 0, 0], elbowR: [-24, 0, 0] }), { hips: [0, -0.3, 0] }, 'in'),
    k(0.85, P({ thighL: [-92, 0, 0], kneeL: [124, 0, 0], thighR: [-82, 0, 0], kneeR: [134, 0, 0], torso: [68, 0, 12], neck: [36, 22, 0], head: [0, 0, 12], shoulderL: [16, 0, 16], shoulderR: [-12, 0, -8], elbowL: [-4, 0, 0], elbowR: [-4, 0, 0] }), { hips: [0, -0.5, 0] }, 'in'),
    k(0.95, P({ thighL: [-94, 0, 0], kneeL: [128, 0, 0], thighR: [-84, 0, 0], kneeR: [138, 0, 0], torso: [64, 0, 13], neck: [32, 24, 0], head: [0, 0, 14], shoulderL: [18, 0, 12], shoulderR: [-14, 0, -6], elbowL: [0, 0, 0], elbowR: [0, 0, 0] }), { hips: [0, -0.49, 0] }, 'out'),
    k(1.5, P({ thighL: [-95, 0, 0], kneeL: [130, 0, 0], thighR: [-85, 0, 0], kneeR: [140, 0, 0], torso: [72, 0, 14], neck: [40, 25, 0], head: [0, 0, 15], shoulderL: [20, 0, 10], shoulderR: [-15, 0, -5], elbowL: [0, 0, 0], elbowR: [0, 0, 0] }), { hips: [0, -0.52, 0] }, 'io'),
  ], false));
  C.push(clip(root, 'getup', 1.0, [
    k(0, P({ torso: [72, 0, 14], neck: [40, 25, 0], thighL: [-95, 0, 0], kneeL: [130, 0, 0], thighR: [-85, 0, 0], kneeR: [140, 0, 0] }), { hips: [0, -0.52, 0] }),
    k(0.45, P({ ...crouch(-0.3, 0.16, -0.06), torso: [40, 0, 0], neck: [-10, 0, 0], shoulderL: [20, 0, 30], shoulderR: [20, 0, -30] }), { hips: [0, -0.3, 0] }, 'io'),
    k(0.75, P({ ...crouch(-0.08, 0.06, -0.06), torso: [6, 0, 0], neck: [-8, 0, 0], shoulderL: [-10, 0, 26], shoulderR: [-10, 0, -26] }), { hips: [0, -0.08, 0] }, 'io'),
    k(1.0, P({ ...crouch(-0.012, 0.04, -0.05) }), { hips: [0, -0.012, 0] }, 'io'),
  ], false));
  C.push(clip(root, 'interact', 0.9, [
    k(0, P({})),
    k(0.3, P({ ...crouch(-0.06, 0.12, -0.06), shoulderL: [-76, 0, 5], elbowL: [-30, 0, 0], torso: [14, 10, 0], neck: [12, 0, 0] }), { hips: [0, -0.06, 0] }, 'io'),
    k(0.45, P({ ...crouch(-0.07, 0.12, -0.06), shoulderL: [-82, 0, 4], elbowL: [-22, 0, 0], torso: [16, 10, 0], neck: [14, 0, 0] }), { hips: [0, -0.07, 0.01] }),
    k(0.6, P({ ...crouch(-0.06, 0.12, -0.06), shoulderL: [-72, 0, 5], elbowL: [-36, 0, 0], torso: [14, 10, 0], neck: [12, 0, 0] }), { hips: [0, -0.06, 0] }),
    k(0.9, P({})),
  ], false));
  C.push(clip(root, 'victory', 1.4, [
    k(0, P({})),
    k(0.3, P({ ...crouch(-0.1, 0.04, -0.04), shoulderR: [-30, 0, -20], elbowR: [-110, 0, 0], torso: [16, 0, 0] }), { hips: [0, -0.1, 0] }, 'out'),
    k(0.55, P({ shoulderR: [-172, 0, -15], elbowR: [-26, 0, 0], shoulderL: [0, 0, 35], torso: [-8, 0, 0], neck: [-15, 0, 0] }), { hips: [0, 0.03, 0] }, 'in'),
    k(0.9, P({ shoulderR: [-166, 0, -22], elbowR: [-40, 0, 0], shoulderL: [0, 0, 32], torso: [-6, 0, 0], neck: [-12, 0, 0] })),
    k(1.4, P({})),
  ], false));
  C.push(clip(root, 'pull', 0.8, [
    k(0, P({ shoulderL: [-85, 0, 0], elbowL: [-5, 0, 0], shoulderR: [-60, 0, -10], elbowR: [-40, 0, 0], torso: [-18, 0, 0], ...crouch(-0.1, 0.3, -0.12) }), { hips: [0, -0.1, -0.06] }),
    k(0.4, P({ shoulderL: [-75, 0, 0], elbowL: [-35, 0, 0], shoulderR: [-55, 0, -10], elbowR: [-60, 0, 0], torso: [-26, 0, 0], ...crouch(-0.14, 0.32, -0.14) }), { hips: [0, -0.14, -0.1] }),
  ]));
  // montagem de peça: o Z-01 olha para a peça nova, flexiona e testa o encaixe
  C.push(clip(root, 'equip', 1.2, [
    k(0, P({})),
    k(0.2, P({ ...crouch(-0.08, 0.06, -0.06), shoulderR: [-60, 0, -30], elbowR: [-90, 0, 0], shoulderL: [-40, 0, 30], elbowL: [-60, 0, 0], torso: [16, -10, 0], neck: [24, -20, 0] }), { hips: [0, -0.08, 0] }, 'io'),
    k(0.45, P({ ...crouch(-0.09, 0.06, -0.06), shoulderR: [-66, 0, -34], elbowR: [-96, 0, 0], shoulderL: [-42, 0, 30], elbowL: [-64, 0, 0], torso: [18, -14, 0], neck: [28, -24, 0] }), { hips: [0, -0.09, 0] }),
    k(0.65, P({ shoulderL: [-14, 0, 72], shoulderR: [-14, 0, -72], elbowL: [-96, 0, 0], elbowR: [-96, 0, 0], torso: [-12, 0, 0], neck: [-22, 0, 0] }), { hips: [0, 0.04, 0] }, 'in'),
    k(0.85, P({ shoulderL: [-10, 0, 70], shoulderR: [-10, 0, -70], elbowL: [-104, 0, 0], elbowR: [-104, 0, 0], torso: [-14, 0, 0], neck: [-26, 0, 0] }), { hips: [0, 0.05, 0] }),
    k(1.2, P({ ...crouch(-0.012, 0.04, -0.05) }), { hips: [0, -0.012, 0] }, 'io'),
  ], false));
  return C;
}

export function buildZ01(): ModelAsset {
  const scene = buildZ01Rig();
  return { scene, clips: buildZ01Clips(scene) };
}
