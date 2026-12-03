// Animação: contato do pé (sem deslizar) nos ciclos de passada gerados por IK e integridade dos clipes.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildZ01, Z_GAIT } from '../../src/models/z01';
import { ALL_MODELS } from '../../src/models';

function footTrack(clipName: string, side: 'L' | 'R', n = 60) {
  const m = buildZ01();
  const clip = m.clips.find((c) => c.name === clipName)!;
  const mixer = new THREE.AnimationMixer(m.scene);
  const a = mixer.clipAction(clip); a.play();
  const ankle = m.scene.getObjectByName('ankle' + side)!;
  const out: { t: number; z: number; y: number }[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = (clip.duration * i) / n;
    mixer.setTime(t); m.scene.updateMatrixWorld(true);
    ankle.getWorldPosition(v); out.push({ t, z: v.z, y: v.y });
  }
  return { clip, out };
}

describe('passada com contato real', () => {
  for (const [name, D] of Object.entries(Z_GAIT)) {
    it(`${name}: pé de apoio recua no ritmo do corpo e fica no chão`, () => {
      const { clip, out } = footTrack(name, 'L');
      const v = D / clip.duration; // velocidade nativa do ciclo
      // amostras no meio do apoio (fase 0.1–0.2 está sempre no chão para os três ciclos)
      const a = out.find((p) => p.t >= clip.duration * 0.06)!, b = out.find((p) => p.t >= clip.duration * 0.16)!;
      const footV = -(b.z - a.z) / (b.t - a.t);
      expect(Math.abs(footV - v) / v).toBeLessThan(0.12);
      expect(Math.abs(a.y - 0.0725)).toBeLessThan(0.03);
      expect(Math.abs(b.y - 0.0725)).toBeLessThan(0.03);
    });
  }
});

describe('clipes', () => {
  it('Z-01 tem os clipes que o jogo usa', () => {
    const names = new Set(buildZ01().clips.map((c) => c.name));
    for (const n of ['idle', 'idle2', 'walk', 'run', 'sprint', 'jump', 'fall', 'land', 'dodge', 'block', 'parry', 'atk1', 'atk2', 'atk3', 'claw', 'heavy', 'hatk1', 'hatk2', 'hatk3', 'hheavy', 'shoot', 'saw', 'hit', 'death', 'getup', 'interact', 'pull', 'equip'])
      expect(names.has(n), n).toBe(true);
  });
  it('nenhum clipe tem valores inválidos', () => {
    for (const [id, def] of Object.entries(ALL_MODELS)) {
      const m = def.build();
      for (const c of m.clips) for (const tr of c.tracks) for (const x of tr.values) expect(Number.isFinite(x), `${id}/${c.name}/${tr.name}`).toBe(true);
    }
  });
});
