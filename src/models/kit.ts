// Kit de modelagem procedural compartilhado entre o gerador de GLB (tools/build-models.ts)
// e o fallback em runtime. 1 unidade = 1 metro, Y para cima, frente = +Z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];

const matCache = new Map<string, THREE.MeshStandardMaterial>();
export function mat(name: string, color: number, opts: { rough?: number; metal?: number; emissive?: number; ei?: number; flat?: boolean } = {}): THREE.MeshStandardMaterial {
  const key = name;
  let m = matCache.get(key);
  if (m) return m;
  m = new THREE.MeshStandardMaterial({
    name,
    color,
    roughness: opts.rough ?? 0.55,
    metalness: opts.metal ?? 0.35,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.ei ?? (opts.emissive ? 1.6 : 0),
    flatShading: opts.flat ?? false,
  });
  matCache.set(key, m);
  return m;
}
export function resetMaterialCache() { matCache.clear(); }

// Paleta de cores por função (GDD §14.6)
export const PAL = {
  zBody: 0xe7dcc4, zBody2: 0xc9bea6, zDark: 0x2d3238, zJoint: 0x4a5058, zCyan: 0x39f0ff,
  rust: 0x8a4a2a, rust2: 0x6b3a22, copper: 0xb46a3c, steel: 0x6d747c, steelDark: 0x3c4148,
  amber: 0xffa62b, red: 0xff3b2f, yellow: 0xf2c230, hazard: 0xe8a317, olive: 0x5b6142,
  rubber: 0x1d1f22, glass: 0x1b2a33, violet: 0xa86bff, green: 0x6ee05a, white: 0xf3efe6,
};

export function rbox(w: number, h: number, d: number, r = 0.03, seg = 2): THREE.BufferGeometry {
  const rr = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  return new RoundedBoxGeometry(w, h, d, seg, Math.max(0.001, rr));
}

export function mesh(geo: THREE.BufferGeometry, m: THREE.Material, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], name?: string, scale?: V3): THREE.Mesh {
  const o = new THREE.Mesh(geo, m);
  o.position.set(...pos);
  o.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) o.scale.set(...scale);
  o.castShadow = true;
  o.receiveShadow = true;
  if (name) o.name = name;
  return o;
}

export function node(name: string, pos: V3 = [0, 0, 0], parent?: THREE.Object3D): THREE.Object3D {
  const o = new THREE.Object3D();
  o.name = name;
  o.position.set(...pos);
  if (parent) parent.add(o);
  return o;
}

export const cyl = (rt: number, rb: number, h: number, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s);
export const sph = (r: number, ws = 16, hs = 12) => new THREE.SphereGeometry(r, ws, hs);
export const cap = (r: number, l: number, s = 6) => new THREE.CapsuleGeometry(r, l, s, 12);
export const tor = (r: number, t: number, rs = 8, ts = 20, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, rs, ts, arc);
export const cone = (r: number, h: number, s = 12) => new THREE.ConeGeometry(r, h, s);

// Parafusos/rebites: pequenas esferas em linha
export function rivets(parent: THREE.Object3D, m: THREE.Material, from: V3, to: V3, n: number, r = 0.012) {
  const g = sph(r, 6, 4);
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    parent.add(mesh(g, m, [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t]));
  }
}

// Mangueira/cabos: tubo ao longo de uma curva
export function hose(parent: THREE.Object3D, m: THREE.Material, pts: V3[], r = 0.02, segs = 12) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  parent.add(mesh(new THREE.TubeGeometry(curve, segs, r, 6, false), m));
}

const D = THREE.MathUtils.DEG2RAD;

// ---------------- DSL de animação ----------------
// Pose: nome do nó -> rotação Euler em graus. Posições opcionais (offsets somados à posição de repouso).
// Interpolação: as chaves são amostradas a 24 Hz com Hermite (tangentes Catmull-Rom com limitação nos
// extremos — a pose-chave é sempre atingida sem "passar do ponto"). `e` na chave define a curva do trecho
// que CHEGA nela: 'in' acelera (golpe chicoteando para o contato), 'out' desacelera, 'io' suave, 'lin', 'hold'.
export type Pose = Record<string, V3>;
export type Ease = 'cr' | 'lin' | 'in' | 'out' | 'io' | 'hold';
export interface Key { t: number; r?: Pose; p?: Record<string, V3>; s?: Record<string, V3>; e?: Ease }

const SAMPLE_HZ = 24;
const easeFn: Record<Exclude<Ease, 'cr'>, (u: number) => number> = {
  lin: (u) => u,
  in: (u) => u * u * u,
  out: (u) => 1 - (1 - u) ** 3,
  io: (u) => u * u * (3 - 2 * u),
  hold: () => 0,
};

/** amostra uma sequência escalar (tempos ts, valores vs) no tempo t */
function sampleSeq(ts: number[], vs: number[], eases: (Ease | undefined)[], t: number, loop: boolean, dur: number): number {
  const n = ts.length;
  if (n === 1) return vs[0];
  if (t <= ts[0]) return vs[0];
  if (t >= ts[n - 1]) return vs[n - 1];
  let i = 0; while (i < n - 2 && t >= ts[i + 1]) i++;
  const t0 = ts[i], t1 = ts[i + 1], dt = t1 - t0;
  if (dt <= 1e-6) return vs[i + 1];
  const u = (t - t0) / dt;
  const e = eases[i + 1] ?? 'cr';
  if (e !== 'cr') return vs[i] + (vs[i + 1] - vs[i]) * easeFn[e](u);
  // vizinhos (com repetição cíclica para loops)
  const delta = vs[n - 1] - vs[0];
  const prevT = i > 0 ? ts[i - 1] : loop ? ts[n - 2] - dur : t0 - dt;
  const prevV = i > 0 ? vs[i - 1] : loop ? vs[n - 2] - delta : vs[i];
  const nextT = i + 2 < n ? ts[i + 2] : loop ? ts[1] + dur : t1 + dt;
  const nextV = i + 2 < n ? vs[i + 2] : loop ? vs[1] + delta : vs[i + 1];
  const tan = (pv: number, pt: number, cv: number, nv: number, nt: number, end: boolean) => {
    if (end) return 0;
    if ((cv - pv) * (nv - cv) <= 0) return 0; // extremo local: segura a pose
    return (nv - pv) / (nt - pt);
  };
  const m0 = tan(prevV, prevT, vs[i], vs[i + 1], t1, !loop && i === 0) * dt;
  const m1 = tan(vs[i], t0, vs[i + 1], nextV, nextT, !loop && i + 1 === n - 1) * dt;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * vs[i + 1] + (u3 - u2) * m1;
}

export function clip(root: THREE.Object3D, name: string, duration: number, keys: Key[], loop = true): THREE.AnimationClip {
  const rotNodes = new Set<string>();
  const posNodes = new Set<string>();
  const sclNodes = new Set<string>();
  for (const k of keys) {
    Object.keys(k.r ?? {}).forEach((n) => rotNodes.add(n));
    Object.keys(k.p ?? {}).forEach((n) => posNodes.add(n));
    Object.keys(k.s ?? {}).forEach((n) => sclNodes.add(n));
  }
  const ks = [...keys].sort((a, b) => a.t - b.t);
  const closing = loop && ks[ks.length - 1].t < duration;
  if (closing) ks.push({ ...ks[0], t: duration, e: undefined });
  // tempos de amostragem: grade fixa + todas as chaves
  const tset = new Set<number>(ks.map((k) => +k.t.toFixed(5)));
  const tEnd = ks[ks.length - 1].t;
  for (let t = ks[0].t; t < tEnd; t += 1 / SAMPLE_HZ) tset.add(+t.toFixed(5));
  const times = [...tset].sort((a, b) => a - b);
  const kts = ks.map((k) => k.t), eases = ks.map((k) => k.e);
  const seqs = (get: (k: Key) => V3 | undefined, def: V3, unwrap: boolean) => {
    const out: number[][] = [[], [], []];
    let last: V3 = def;
    for (const k of ks) { const v = get(k) ?? last; last = v; for (let c = 0; c < 3; c++) out[c].push(v[c]); }
    // fecha o loop pelo caminho mais curto (rotações contínuas como hélices e serras)
    if (unwrap && closing) for (let c = 0; c < 3; c++) { const a = out[c]; const n = a.length; a[n - 1] = a[0] + 360 * Math.round((a[n - 2] - a[0]) / 360); }
    return out;
  };
  const tracks: THREE.KeyframeTrack[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (const n of rotNodes) {
    if (!root.getObjectByName(n)) throw new Error(`clip ${name}: nó ${n} inexistente`);
    const sq = seqs((k) => k.r?.[n], [0, 0, 0], true);
    const vals: number[] = [];
    for (const t of times) {
      e.set(sampleSeq(kts, sq[0], eases, t, closing, duration) * D, sampleSeq(kts, sq[1], eases, t, closing, duration) * D, sampleSeq(kts, sq[2], eases, t, closing, duration) * D, 'XYZ');
      q.setFromEuler(e);
      vals.push(q.x, q.y, q.z, q.w);
    }
    for (let i = 4; i < vals.length; i += 4) {
      const dot = vals[i] * vals[i - 4] + vals[i + 1] * vals[i - 3] + vals[i + 2] * vals[i - 2] + vals[i + 3] * vals[i - 1];
      if (dot < 0) for (let j = 0; j < 4; j++) vals[i + j] *= -1;
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, times, vals));
  }
  for (const n of posNodes) {
    const obj = root.getObjectByName(n);
    if (!obj) throw new Error(`clip ${name}: nó ${n} inexistente`);
    const base = obj.position.clone();
    const sq = seqs((k) => k.p?.[n], [0, 0, 0], false);
    const vals: number[] = [];
    for (const t of times) vals.push(base.x + sampleSeq(kts, sq[0], eases, t, closing, duration), base.y + sampleSeq(kts, sq[1], eases, t, closing, duration), base.z + sampleSeq(kts, sq[2], eases, t, closing, duration));
    tracks.push(new THREE.VectorKeyframeTrack(`${n}.position`, times, vals));
  }
  for (const n of sclNodes) {
    const sq = seqs((k) => k.s?.[n], [1, 1, 1], false);
    const vals: number[] = [];
    for (const t of times) vals.push(sampleSeq(kts, sq[0], eases, t, closing, duration), sampleSeq(kts, sq[1], eases, t, closing, duration), sampleSeq(kts, sq[2], eases, t, closing, duration));
    tracks.push(new THREE.VectorKeyframeTrack(`${n}.scale`, times, vals));
  }
  return new THREE.AnimationClip(name, duration, tracks);
}

// ---------------- Gerador de passada (IK de 2 ossos) ----------------
// Gera ciclos de caminhada/corrida com contato real: o pé de apoio recua em linha reta no chão a
// velocidade constante. Em runtime a fase do ciclo é dirigida pela distância percorrida
// (fase += v·dt / D), então o pé não desliza em nenhuma velocidade.
export interface GaitLeg { thigh: string; knee: string; ankle?: string }
export interface GaitArm { shoulder: string; elbow: string }
export interface GaitOpts {
  dur: number;            // duração nominal do ciclo (s)
  D: number;              // distância percorrida por ciclo completo (m)
  duty: number;           // fração do ciclo com o pé no chão
  fwd: number;            // fração do apoio à frente do quadril
  hipJointY: number;      // altura da articulação do quadril em repouso (m)
  l1: number; l2: number; // coxa e canela (até o tornozelo ou até a sola, sem tornozelo)
  footH: number;          // altura do tornozelo com o pé plano (0 sem tornozelo)
  lift: number;           // altura do pé no balanço
  drop: number;           // agachamento base do quadril
  bob: number;            // amplitude vertical do quadril
  run: boolean;           // corrida: quadril mais baixo no meio do apoio (voo entre passos)
  hips: string; legs: [GaitLeg, GaitLeg];
  hipYaw?: number; hipRoll?: number; sway?: number;
  torso?: string; lean?: number; twist?: number; neck?: string;
  arms?: [GaitArm, GaitArm]; armSwing?: number; elbowBase?: number; elbowSwing?: number;
  rest?: Pose; samples?: number;
  extra?: (phase: number) => { r?: Pose; p?: Record<string, V3> };
}
export function gait(root: THREE.Object3D, name: string, o: GaitOpts): THREE.AnimationClip {
  const N = o.samples ?? 24, keys: Key[] = [];
  const L = (o.D * o.duty), zF = L * o.fwd, zB = L - zF;
  const R2D = 180 / Math.PI, TAU = Math.PI * 2;
  const reach = (o.l1 + o.l2) * 0.995;
  for (let i = 0; i < N; i++) {
    const ph = i / N;
    const r: Pose = { ...(o.rest ?? {}) }; const p: Record<string, V3> = {};
    // quadril: sobe/desce duas vezes por ciclo
    const bobPh = Math.cos(2 * TAU * (ph - o.duty / 2));
    const dy = o.drop + (o.run ? -1 : 1) * o.bob * bobPh;
    const sway = (o.sway ?? 0) * Math.cos(TAU * (ph - o.duty / 2));
    p[o.hips] = [sway, dy, 0];
    r[o.hips] = [0, -(o.hipYaw ?? 0) * Math.cos(TAU * ph), (o.hipRoll ?? 0) * Math.cos(TAU * (ph - o.duty / 2))];
    const hy = o.hipJointY + dy;
    o.legs.forEach((leg, j) => {
      const lp = (ph + j * 0.5) % 1;
      let z: number, y = o.footH, pitch = 0;
      if (lp < o.duty) {
        const s = lp / o.duty;
        z = zF - L * s;
        if (leg.ankle) {
          if (s < 0.12) pitch = -14 * (1 - s / 0.12);            // calcanhar toca e o pé assenta
          if (s > 0.72) pitch = 30 * ((s - 0.72) / 0.28) ** 2;     // calcanhar sobe, apoio na ponta
          y += pitch > 0 ? 0.12 * Math.sin(pitch / R2D) : 0.07 * Math.sin(-pitch / R2D);
        }
      } else {
        const s = (lp - o.duty) / (1 - o.duty);
        const e = s * s * s * (s * (s * 6 - 15) + 10);
        z = -zB + L * e;
        y = o.footH + o.lift * Math.sin(Math.PI * Math.min(1, s * 1.08)) ** 0.85;
        if (leg.ankle) pitch = 30 * (1 - s) ** 3 - 14 * s ** 4;
      }
      // IK planar (z frente, y cima). Ângulo da coxa negativo = perna à frente; joelho positivo dobra para trás.
      const dz = z, dyy = y - hy;
      let d = Math.hypot(dz, dyy); d = Math.min(d, reach);
      const alpha = Math.atan2(-dz, -dyy);
      const cosB = (o.l1 * o.l1 + d * d - o.l2 * o.l2) / (2 * o.l1 * d);
      const beta = Math.acos(Math.max(-1, Math.min(1, cosB)));
      const cosK = (o.l1 * o.l1 + o.l2 * o.l2 - d * d) / (2 * o.l1 * o.l2);
      const knee = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosK)));
      const th = alpha - beta;
      r[leg.thigh] = [th * R2D, 0, 0];
      r[leg.knee] = [knee * R2D, 0, 0];
      if (leg.ankle) r[leg.ankle] = [-(th + knee) * R2D + pitch, 0, 0];
    });
    if (o.torso) r[o.torso] = [o.lean ?? 0, (o.twist ?? 0) * Math.cos(TAU * ph), 0];
    if (o.neck) r[o.neck] = [-(o.lean ?? 0) * 0.55, -(o.twist ?? 0) * 0.6 * Math.cos(TAU * ph), 0];
    if (o.arms) o.arms.forEach((a, j) => {
      const sgn = j === 0 ? 1 : -1;
      const c = Math.cos(TAU * (ph - 0.04));
      const base = o.rest?.[a.shoulder] ?? [0, 0, 0];
      r[a.shoulder] = [base[0] + sgn * (o.armSwing ?? 0) * c, base[1], base[2]];
      r[a.elbow] = [(o.elbowBase ?? -15) - (o.elbowSwing ?? 0) * Math.max(0, -sgn * c), 0, 0];
    });
    const ex = o.extra?.(ph);
    if (ex?.r) Object.assign(r, ex.r);
    if (ex?.p) Object.assign(p, ex.p);
    keys.push({ t: ph * o.dur, r, p, e: 'lin' });
  }
  return clip(root, name, o.dur, keys, true);
}

export interface ModelAsset { scene: THREE.Object3D; clips: THREE.AnimationClip[] }
