// B02 — SENTINELA VIÁRIO (GDD §10.2). Investidas em faixa, pilares de viaduto, geradores protetores e descarga de sirene.
import * as THREE from 'three';
import type { GameCtx, Hurtable, PlayerHit } from '../app/context';
import type { Assets } from '../engine/assets';
import { Animator } from '../engine/animator';
import { BOSS_B02 } from '../content/enemies';
import { clamp, dampAngle } from '../core/math';
import type { Column } from '../world/dynamic';

/** Interface comum aos chefes (usada pelo jogo para HUD, alvos e reinício). */
export interface BossLike extends Hurtable {
  state: string; phase: number; hp: number; maxHp: number; coreExposed: boolean; addsSpawned: boolean;
  onPhase: ((p: number) => void) | null; onDefeated: (() => void) | null; onSpawnAdds: (() => void) | null;
  startIntro(): void; update(dt: number): void; render(dt: number, alpha: number): void; dispose(): void;
  /** alvos extras (geradores) além do próprio chefe */
  extraTargets(): Hurtable[];
}

type BAtk = 'bash' | 'lane' | 'volley' | 'siren';
type BState = 'dormant' | 'intro' | 'walk' | 'windup' | 'active' | 'recover' | 'stunned' | 'dead' | 'transition';
interface AtkSpec { windup: number; active: number; recovery: number; dmg: number; stagger: number; blockable: boolean }
const SPEC: Record<BAtk, AtkSpec> = {
  bash: { windup: 0.9, active: 0.3, recovery: 1.0, dmg: 1.3, stagger: 28, blockable: true },
  lane: { windup: 1.3, active: 1.9, recovery: 1.4, dmg: 1.7, stagger: 50, blockable: false },
  volley: { windup: 0.85, active: 0.7, recovery: 1.2, dmg: 1.0, stagger: 14, blockable: true },
  siren: { windup: 1.1, active: 1.1, recovery: 1.5, dmg: 1.1, stagger: 30, blockable: false },
};
const LAMP = { signalR: [0xff3b2f, 0x4a0f0a], signalA: [0xffa62b, 0x4a2f0a], signalG: [0x40ff7a, 0x0a3a16] } as const;

/** Gerador de rua: alvo golpeável que mantém o escudo do Sentinela e dispara faíscas na fase 2. */
export class Generator implements Hurtable {
  alive = true; lockable = true; radius = 1.1; height = 3.2; hp = 150; maxHp = 150;
  pos: THREE.Vector3; mesh: THREE.Group; private core: THREE.MeshStandardMaterial; private flash = 0; private zapT = 2.2;
  onDown: ((g: Generator) => void) | null = null;
  constructor(private ctx: GameCtx, public id: string, public name: string, x: number, z: number) {
    this.pos = new THREE.Vector3(x, 0, z);
    this.mesh = new THREE.Group(); this.mesh.position.copy(this.pos);
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.6, metalness: 0.6 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x6f767e, roughness: 0.4, metalness: 0.85 });
    const haz = new THREE.MeshStandardMaterial({ color: 0xd9a21b, roughness: 0.6, metalness: 0.2 });
    this.core = new THREE.MeshStandardMaterial({ color: 0x39f0ff, emissive: 0x39f0ff, emissiveIntensity: 2.4, roughness: 0.3 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 1.8), dark); base.position.y = 0.8; this.mesh.add(base);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.25, 1.86), haz); band.position.y = 1.2; this.mesh.add(band);
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.2, 12), steel); coil.position.y = 2.2; this.mesh.add(coil);
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.07, 6, 16), dark); r.rotation.x = Math.PI / 2; r.position.y = 1.8 + i * 0.4; this.mesh.add(r); }
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), this.core); orb.position.y = 3.1; this.mesh.add(orb);
    this.mesh.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; } });
    ctx.scene.add(this.mesh);
    const P = ctx.physics;
    this.body = P.world.createRigidBody(P.R.RigidBodyDesc.kinematicPositionBased().setTranslation(x, 1.6, z));
    P.world.createCollider(P.R.ColliderDesc.cylinder(1.6, 0.95), this.body);
  }
  body: import('@dimforge/rapier3d-compat').RigidBody | null = null;
  lockPoint(out: THREE.Vector3) { return out.set(this.pos.x, 2.6, this.pos.z); }
  hpFrac() { return clamp(this.hp / this.maxHp, 0, 1); }
  stabFrac() { return 1; }
  receiveHit(h: PlayerHit) {
    if (!this.alive) return;
    const amount = Math.max(1, Math.round(h.amount * 1.1)); this.hp -= amount; this.flash = 1;
    this.ctx.damageNumber(this.lockPoint(new THREE.Vector3()), amount, h.crit);
    this.ctx.audio.play(h.heavy ? 'hitHeavy' : 'hit');
    this.ctx.fx.burst('sparks', this.lockPoint(new THREE.Vector3()), 10, h.dir);
    if (this.hp <= 0) this.die();
  }
  private die() {
    this.alive = false; this.hp = 0;
    const c = new THREE.Vector3(this.pos.x, 1.6, this.pos.z);
    this.ctx.fx.burst('sparks', c, 40); this.ctx.fx.burst('electric', c, 30); this.ctx.fx.burst('smoke', c, 20);
    this.ctx.audio.play('explode', 0.7); this.ctx.shake(0.5);
    this.core.emissiveIntensity = 0; this.core.color.setHex(0x111111);
    this.removeBody();
    this.onDown?.(this);
  }
  private removeBody() { if (this.body) { this.ctx.physics.world.removeRigidBody(this.body); this.body = null; } }
  update(dt: number, zapping: boolean) {
    this.flash = Math.max(0, this.flash - dt * 5);
    if (this.alive) {
      this.core.emissiveIntensity = (2.4 + Math.sin(this.ctx.time * 8) * 0.8) + this.flash * 4;
      if (zapping) {
        this.zapT -= dt;
        if (this.zapT <= 0) {
          this.zapT = 4.2;
          const p = this.ctx.player; const tx = p.pos.x, tz = p.pos.z;
          this.ctx.tele.circle(tx, tz, 2.6, 1.1, 0x39f0ff, true);
          this.ctx.fx.bolt({ x: this.pos.x, y: 3.1, z: this.pos.z }, { x: tx, y: 3.4, z: tz }, 0x39f0ff);
          this.ctx.audio.play('zap', 0.6);
          setTimeout(() => {
            if (!this.alive) return;
            if (Math.hypot(p.pos.x - tx, p.pos.z - tz) < 2.9 && p.pos.y < 2) p.applyDamage({ amount: 12, stagger: 14, type: 'electric', blockable: true, from: new THREE.Vector3(tx, 0, tz), source: this.id });
            this.ctx.fx.burst('electric', new THREE.Vector3(tx, 0.3, tz), 20); this.ctx.audio.play('zap', 0.7);
          }, 1100);
        }
      }
    }
  }
  dispose() { this.removeBody(); this.ctx.scene.remove(this.mesh); }
}

interface Orb { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }

export class Boss2 implements BossLike {
  id = 'B02'; name = BOSS_B02.name; alive = true; radius = 2.3; height = 5.2; lockable = true;
  pos: THREE.Vector3; root: THREE.Object3D; anim: Animator;
  hp = BOSS_B02.hp; maxHp = BOSS_B02.hp; stab = BOSS_B02.stability; phase = 1;
  heading = Math.PI; state: BState = 'dormant'; t = 0;
  generators: Generator[] = [];
  private atk: BAtk | null = null; private hitDone = false; private atkDir = new THREE.Vector3(); private wave = 0;
  private cd = 0; private lastAtk: BAtk | null = null; private laneCount = 0; private stunDur = 3.5;
  private flash = 0; private mats: THREE.MeshStandardMaterial[] = []; private lamps: Partial<Record<keyof typeof LAMP, THREE.MeshStandardMaterial>> = {};
  private axleMats: THREE.MeshStandardMaterial[] = [];
  private prevPos = new THREE.Vector3(); private prevHeading = Math.PI; private walkSp = 0;
  private orbs: Orb[] = []; private orbGeo = new THREE.SphereGeometry(0.42, 12, 8);
  private orbMat = new THREE.MeshStandardMaterial({ color: 0xffb040, emissive: 0xff9020, emissiveIntensity: 3, roughness: 0.3 });
  private sirenR = 0; private sirenDone = [false, false];
  addsSpawned = false;
  onPhase: ((p: number) => void) | null = null;
  onDefeated: (() => void) | null = null;
  onSpawnAdds: (() => void) | null = null;
  body: import('@dimforge/rapier3d-compat').RigidBody | null = null;

  constructor(private ctx: GameCtx, assets: Assets, private center: THREE.Vector3, private arenaR: number, private columns: Column[]) {
    const inst = assets.instance('b02');
    this.root = inst.root; this.anim = new Animator(this.root, inst.clips);
    this.pos = new THREE.Vector3(center.x, 0, center.z + 8);
    this.root.position.copy(this.pos); this.root.rotation.y = this.heading; this.prevPos.copy(this.pos);
    this.root.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      m.castShadow = true;
      const mm = (m.material as THREE.MeshStandardMaterial).clone(); m.material = mm; this.mats.push(mm);
      mm.userData.baseEm = mm.emissive.clone(); mm.userData.baseI = mm.emissiveIntensity;
      for (const k of Object.keys(LAMP) as (keyof typeof LAMP)[]) if (m.name === k) this.lamps[k] = mm;
      if (/^weakAxle/.test(m.name)) this.axleMats.push(mm);
    });
    ctx.scene.add(this.root);
    this.anim.play('idle', { loop: true });
    this.setLamps(1);
    const P = ctx.physics;
    this.body = P.world.createRigidBody(P.R.RigidBodyDesc.kinematicPositionBased().setTranslation(this.pos.x, 2.4, this.pos.z));
    P.world.createCollider(P.R.ColliderDesc.cylinder(2.4, 1.9), this.body);
  }
  dispose() {
    if (this.body) { this.ctx.physics.world.removeRigidBody(this.body); this.body = null; }
    this.ctx.scene.remove(this.root);
    for (const g of this.generators) g.dispose(); this.generators = [];
    for (const o of this.orbs) this.ctx.scene.remove(o.mesh); this.orbs = [];
  }
  lockPoint(out: THREE.Vector3) { return out.set(this.pos.x, 2.8, this.pos.z); }
  hpFrac() { return clamp(this.hp / this.maxHp, 0, 1); }
  stabFrac() { return clamp(this.stab / BOSS_B02.stability, 0, 1); }
  private fwd(out = new THREE.Vector3()) { return out.set(Math.sin(this.heading), 0, Math.cos(this.heading)); }
  get coreExposed() { return this.state === 'stunned'; }
  get shielded() { return this.generators.some((g) => g.alive); }
  extraTargets(): Hurtable[] { return this.generators.filter((g) => g.alive); }

  private setLamps(phase: number) {
    const on = { signalR: phase === 1 || phase === 2, signalA: phase === 2, signalG: phase === 3 } as const;
    for (const k of Object.keys(LAMP) as (keyof typeof LAMP)[]) {
      const m = this.lamps[k]; if (!m) continue;
      const [onC, offC] = LAMP[k]; const c = on[k] ? onC : offC;
      m.color.setHex(c); m.emissive.setHex(c); m.emissiveIntensity = on[k] ? 2.6 : 0.5;
      m.userData.baseEm = m.emissive.clone(); m.userData.baseI = m.emissiveIntensity;
    }
  }
  startIntro() { this.setState('intro'); this.anim.play('intro', { fade: 0.2 }); this.ctx.audio.play('bossRoar'); this.ctx.shake(0.6); }
  private setState(s: BState) { this.state = s; this.t = 0; }

  receiveHit(h: PlayerHit) {
    if (!this.alive || this.state === 'dormant' || this.state === 'intro' || this.state === 'transition') { if (this.alive && this.state !== 'dormant') this.ctx.audio.play('block', 0.5); return; }
    const f = this.fwd(); const fromBack = f.dot(h.dir) > 0.4;
    let mul = 1;
    if (this.state === 'stunned') mul = 2.0;
    else if (this.shielded) mul = 0.35;
    if (fromBack) mul *= 1.25;
    const def = BOSS_B02.defense;
    const amount = Math.max(1, Math.round(h.amount * mul * (1 - Math.min(0.7, def / (def + 100)))));
    this.hp -= amount; this.flash = 1;
    const lp = this.lockPoint(new THREE.Vector3());
    this.ctx.damageNumber(lp, amount, h.crit || mul >= 2, mul >= 2 ? '#ffa62b' : mul < 1 ? '#7fe8ff' : undefined);
    this.ctx.audio.play(mul < 1 ? 'block' : h.heavy ? 'hitHeavy' : 'hit', mul < 1 ? 0.5 : 1);
    this.ctx.fx.burst(h.heavy ? 'heavy' : 'hit', new THREE.Vector3(this.pos.x - h.dir.x * 1.8, 2.2, this.pos.z - h.dir.z * 1.8), 14, h.dir);
    this.ctx.events.emit('DAMAGE_APPLIED', { target: 'B02', amount, crit: h.crit, blocked: false });
    if (this.state !== 'stunned') { this.stab -= h.stagger * 0.5; if (this.stab <= 0) { this.stab = BOSS_B02.stability; this.stun(2.4); } }
    if (this.hp <= 0) { this.die(); return; }
    const frac = this.hp / this.maxHp;
    if (this.phase === 1 && frac <= 0.7) this.toPhase(2);
    else if (this.phase === 2 && frac <= 0.35) this.toPhase(3);
  }
  private toPhase(p: number) {
    this.phase = p; this.atk = null;
    this.setState('transition'); this.anim.play('siren_w', { fade: 0.1, restart: true, speed: 0.8 });
    this.ctx.audio.play('bossRoar'); this.ctx.shake(0.7);
    this.ctx.fx.burst('smoke', new THREE.Vector3(this.pos.x, 3, this.pos.z), 30);
    this.setLamps(p);
    this.ctx.events.emit('BOSS_PHASE', { phase: p });
    this.onPhase?.(p);
    if (p === 2 && !this.addsSpawned) {
      this.addsSpawned = true;
      for (const [i, s] of [-1, 1].entries()) {
        const g = new Generator(this.ctx, 'gen_' + i, 'Gerador ' + 'AB'[i], this.center.x + s * 14, this.center.z + (i ? -3 : 3));
        g.onDown = () => {
          const left = this.generators.filter((x) => x.alive).length;
          this.ctx.events.emit('SAY', { who: 'PÍXEL', text: left ? 'Gerador no chão! Falta um!' : 'Os dois geradores caíram! O escudo dele apagou!', dur: 2.6 });
          if (!left) { this.ctx.events.emit('TOAST', { text: 'ESCUDO DESLIGADO — ataque o Sentinela!', kind: 'quest' }); this.ctx.fx.burst('electric', this.lockPoint(new THREE.Vector3()), 30); }
        };
        this.generators.push(g);
      }
      this.onSpawnAdds?.();
    }
  }
  private stun(dur: number) {
    this.atk = null; this.stunDur = dur;
    this.setState('stunned'); this.anim.play('stunned', { loop: true, fade: 0.15 });
    this.ctx.fx.burst('electric', this.lockPoint(new THREE.Vector3()), 24);
    this.ctx.events.emit('TOAST', { text: 'EIXOS EXPOSTOS — ataque agora!', kind: 'quest' });
    this.ctx.events.emit('SAY', { who: 'PÍXEL', text: 'Os eixos estão à mostra! Bate com tudo!', dur: 2.4 });
    this.ctx.attackTokens.delete(this.id);
  }
  private die() {
    this.alive = false; this.hp = 0; this.setState('dead');
    this.anim.play('death', { fade: 0.2 });
    this.ctx.audio.play('explode'); this.ctx.shake(1); this.ctx.hitstop(0.25);
    this.setLamps(0);
    for (const g of this.generators) if (g.alive) g.receiveHit({ amount: 999, crit: false, stagger: 0, dir: new THREE.Vector3(0, 0, 1), heavy: true, from: this.pos.clone(), attackId: 'x' });
    const c = new THREE.Vector3(this.pos.x, 2.5, this.pos.z);
    this.ctx.fx.burst('scrap', c, 40); this.ctx.fx.burst('sparks', c, 50); this.ctx.fx.burst('smoke', c, 30);
    let i = 0; const iv = setInterval(() => { this.ctx.fx.burst('heavy', new THREE.Vector3(this.pos.x + (Math.random() - 0.5) * 3, 1 + Math.random() * 3, this.pos.z + (Math.random() - 0.5) * 3), 14); this.ctx.audio.play('hitHeavy', 0.5); if (++i > 6) clearInterval(iv); }, 260);
    this.onDefeated?.();
  }
  private choose(dist: number): BAtk {
    const opts: BAtk[] = [];
    if (dist < 5) opts.push('bash');
    if (dist > 5.5) opts.push('lane');
    if (this.phase >= 2 && dist > 4) opts.push('volley');
    if (this.phase === 3) opts.push('siren');
    if (!opts.length) opts.push(dist > 4 ? 'lane' : 'bash');
    if (this.laneCount === 0 && dist > 6) return 'lane';
    let pick = opts[Math.floor(Math.random() * opts.length)];
    if (pick === this.lastAtk && opts.length > 1) pick = opts[(opts.indexOf(pick) + 1) % opts.length];
    return pick;
  }
  private begin(a: BAtk) {
    this.atk = a; this.lastAtk = a; this.hitDone = false; this.wave = 0; this.sirenR = 0; this.sirenDone = [false, false];
    if (a === 'lane') this.laneCount++;
    const s = SPEC[a]; const p = this.ctx.player;
    const tm = this.ctx.difficultyMul.telegraph * (this.phase === 3 ? 0.85 : 1);
    this.setState('windup');
    const clipW = a === 'bash' ? 'bash_w' : a === 'lane' ? 'charge_w' : a === 'volley' ? 'volley_w' : 'siren_w';
    this.anim.play(clipW, { fade: 0.1, restart: true, speed: this.anim.duration(clipW) / (s.windup * tm) });
    const tele = this.ctx.tele; const f = this.fwd();
    if (a === 'bash') tele.rect(this.pos.x + f.x * 3.2, this.pos.z + f.z * 3.2, 7.4, 3.6, this.heading, s.windup * tm, 0xffa62b);
    if (a === 'lane') { const ang = Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z); this.heading = ang; tele.rect(this.pos.x + Math.sin(ang) * 12, this.pos.z + Math.cos(ang) * 12, 5, 26, ang, s.windup * tm, 0xff3b2f); }
    if (a === 'siren') tele.circle(this.pos.x, this.pos.z, 9, s.windup * tm + s.active, 0xff3b2f, true);
    this.ctx.audio.play(a === 'lane' || a === 'siren' ? 'charge' : 'telegraph');
    if (a === 'lane' && this.laneCount === 1) this.ctx.events.emit('SAY', { who: 'PÍXEL', text: 'Faixa vermelha no asfalto! Saia dela — ou prenda ele num pilar!', dur: 3 });
  }
  update(dt: number) {
    this.prevPos.copy(this.pos); this.prevHeading = this.heading;
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt * 5);
    for (const m of this.mats) {
      if (this.flash > 0) { m.emissive.setRGB(1, 0.4 * this.flash, 0.1 * this.flash); m.emissiveIntensity = this.flash * 1.2; m.userData.fl = true; }
      else if (m.userData.fl) { m.emissive.copy(m.userData.baseEm); m.emissiveIntensity = m.userData.baseI; m.userData.fl = false; }
    }
    // eixos brilham quando expostos
    if (!this.flash) for (const m of this.axleMats) { m.emissive.setHex(0xffa62b); m.emissiveIntensity = this.coreExposed ? 3 + Math.sin(this.ctx.time * 12) : 0.0; }
    for (const g of this.generators) g.update(dt, this.alive && this.state !== 'dormant' && this.phase >= 2);
    this.updateOrbs(dt);
    const p = this.ctx.player;
    const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z; const dist = Math.hypot(dx, dz);
    const faceP = (rate: number) => { this.heading = dampAngle(this.heading, Math.atan2(dx, dz), rate, dt); };
    const s = this.atk ? SPEC[this.atk] : null;
    const tm = this.ctx.difficultyMul.telegraph * (this.phase === 3 ? 0.85 : 1);
    switch (this.state) {
      case 'dormant': break;
      case 'intro': faceP(2); if (this.t > this.anim.duration('intro')) { this.setState('walk'); this.anim.play('walk', { loop: true }); this.cd = 1; } break;
      case 'transition': if (this.t > 1.6) { this.setState('walk'); this.anim.play('walk', { loop: true }); this.cd = 0.6; } break;
      case 'walk': {
        if (!p.alive) { this.anim.play('idle', { loop: true }); break; }
        faceP(this.phase === 3 ? 3 : 2);
        const speed = this.phase === 1 ? 1.8 : this.phase === 2 ? 2.3 : 2.9;
        if (dist > 3.8) this.move(Math.sin(this.heading) * speed * dt, Math.cos(this.heading) * speed * dt);
        this.anim.play(dist > 3.8 ? 'walk' : 'idle', { loop: true, fade: 0.3 });
        this.cd -= dt;
        if (this.cd <= 0) this.begin(this.choose(dist));
        break;
      }
      case 'windup':
        if (this.atk === 'bash') faceP(1.6);
        if (this.atk === 'volley') faceP(2.5);
        if (this.atk === 'lane') faceP(0.8);
        if (this.t >= s!.windup * tm) {
          this.setState('active');
          const clip = this.atk === 'bash' ? 'bash' : this.atk === 'lane' ? 'charge' : this.atk === 'volley' ? 'volley' : 'siren';
          this.anim.play(clip, { fade: 0.05, restart: true, loop: this.atk === 'lane' });
          this.fwd(this.atkDir);
        }
        break;
      case 'active': this.active(dt); break;
      case 'recover':
        if (this.t >= s!.recovery * (this.phase === 3 ? 0.75 : 1)) { this.atk = null; this.setState('walk'); this.anim.play('walk', { loop: true, fade: 0.3 }); this.cd = this.phase === 1 ? 1.0 : this.phase === 2 ? 0.7 : 0.45; }
        break;
      case 'stunned':
        if (Math.random() < 0.15) this.ctx.fx.burst('electric', this.lockPoint(new THREE.Vector3()), 2);
        if (this.t >= this.stunDur) { this.setState('walk'); this.anim.play('walk', { loop: true, fade: 0.3 }); this.cd = 0.6; this.laneCount = 0; }
        break;
      case 'dead': if (this.body && this.t > 1) { this.ctx.physics.world.removeRigidBody(this.body); this.body = null; } return;
    }
    this.body?.setNextKinematicTranslation({ x: this.pos.x, y: 2.4, z: this.pos.z });
  }
  render(dt: number, alpha: number) {
    const a = Math.min(1, Math.max(0, alpha));
    this.root.position.lerpVectors(this.prevPos, this.pos, a);
    let dh = this.heading - this.prevHeading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    this.root.rotation.y = this.prevHeading + dh * a;
    if (this.anim.name === 'walk' && this.anim.current) {
      const sp = Math.hypot(this.pos.x - this.prevPos.x, this.pos.z - this.prevPos.z) * 60;
      this.walkSp += (sp - this.walkSp) * Math.min(1, dt * 8);
      this.anim.current.timeScale = clamp(this.walkSp / 2.4, 0.3, 2.2);
    }
    // semáforo pisca durante a preparação
    if (this.state === 'windup' && this.atk) { const k = clamp(this.t / SPEC[this.atk].windup, 0, 1); const m = this.lamps.signalR; if (m && this.phase !== 3) m.emissiveIntensity = 1.5 + k * 5 * (k > 0.7 ? (Math.sin(this.t * 40) > 0 ? 1 : 0.4) : 1); }
    for (const o of this.orbs) o.mesh.rotation.y += dt * 6;
    this.anim.update(dt);
  }
  private move(mx: number, mz: number): 'ok' | 'wall' | Column {
    const nx = this.pos.x + mx, nz = this.pos.z + mz;
    for (const c of this.columns) { if (c.broken) continue; if (Math.hypot(nx - c.x, nz - c.z) < this.radius + 0.9) return c; }
    const dc = Math.hypot(nx - this.center.x, nz - this.center.z);
    if (dc > this.arenaR - this.radius - 0.5) return 'wall';
    this.pos.x = nx; this.pos.z = nz; return 'ok';
  }
  private hitPlayer(cx: number, cz: number, r: number, mult = 1, yMax = 1.6, type: 'kinetic' | 'electric' = 'kinetic') {
    const p = this.ctx.player;
    if (Math.hypot(p.pos.x - cx, p.pos.z - cz) > r + 0.3) return false;
    if (p.pos.y > yMax) return false;
    const s = SPEC[this.atk!];
    return p.applyDamage({ amount: BOSS_B02.attack * s.dmg * mult, stagger: s.stagger, type, blockable: s.blockable, from: this.pos.clone(), source: this.id });
  }
  private updateOrbs(dt: number) {
    const p = this.ctx.player;
    for (const o of this.orbs) {
      o.life -= dt; o.mesh.position.addScaledVector(o.vel, dt);
      const hc = p.center();
      if (o.life > 0 && o.mesh.position.distanceTo(hc) < 0.95 && p.alive) {
        o.life = 0;
        p.applyDamage({ amount: BOSS_B02.attack * 0.9, stagger: 14, type: 'electric', blockable: true, from: o.mesh.position.clone(), source: this.id });
        this.ctx.fx.burst('electric', o.mesh.position, 14);
      }
      if (Math.hypot(o.mesh.position.x - this.center.x, o.mesh.position.z - this.center.z) > this.arenaR + 4) o.life = 0;
    }
    for (const o of this.orbs) if (o.life <= 0) this.ctx.scene.remove(o.mesh);
    this.orbs = this.orbs.filter((o) => o.life > 0);
  }
  private fireOrbs() {
    const p = this.ctx.player; const head = new THREE.Vector3(this.pos.x + Math.sin(this.heading) * 1.4, 3.7, this.pos.z + Math.cos(this.heading) * 1.4);
    const base = Math.atan2(p.pos.x - head.x, p.pos.z - head.z);
    const n = this.phase === 3 ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * 0.28;
      const target = p.center();
      const dy = (target.y - head.y) / Math.max(6, Math.hypot(target.x - head.x, target.z - head.z));
      const m = new THREE.Mesh(this.orbGeo, this.orbMat); m.position.copy(head); this.ctx.scene.add(m);
      this.orbs.push({ mesh: m, vel: new THREE.Vector3(Math.sin(a) * 10.5, dy * 10.5, Math.cos(a) * 10.5), life: 3 });
    }
    this.ctx.audio.play('zap', 0.7); this.ctx.fx.burst('electric', head, 12);
  }
  private active(dt: number) {
    const a = this.atk!; const s = SPEC[a]; const f = this.fwd();
    switch (a) {
      case 'bash':
        if (!this.hitDone && this.t > 0.08) {
          this.hitDone = true;
          const cx = this.pos.x + f.x * 3.2, cz = this.pos.z + f.z * 3.2;
          this.hitPlayer(cx, cz, 3.5);
          this.ctx.audio.play('whooshHeavy'); this.ctx.shake(0.45); this.ctx.fx.burst('dust', new THREE.Vector3(cx, 0.3, cz), 24);
        }
        break;
      case 'lane': {
        const sp = this.phase === 1 ? 11 : this.phase === 2 ? 12.5 : 14;
        const res = this.move(this.atkDir.x * sp * dt, this.atkDir.z * sp * dt);
        if (Math.random() < 0.7) this.ctx.fx.burst('dust', new THREE.Vector3(this.pos.x, 0.2, this.pos.z), 2);
        if (!this.hitDone && this.hitPlayer(this.pos.x + f.x * 1.8, this.pos.z + f.z * 1.8, this.radius + 0.3)) this.hitDone = true;
        if (res !== 'ok') {
          this.ctx.audio.play('stomp'); this.ctx.audio.play('hitHeavy'); this.ctx.shake(0.9); this.ctx.hitstop(0.12);
          this.ctx.fx.burst('debris', new THREE.Vector3(this.pos.x + f.x * 2, 2, this.pos.z + f.z * 2), 30);
          if (res !== 'wall') { res.breakColumn(); this.stun(this.phase === 3 ? 3.2 : 4.2); this.ctx.audio.play('break'); }
          else this.stun(this.phase === 1 ? 2.2 : 1.6);
          return;
        }
        break;
      }
      case 'volley':
        if (!this.hitDone && this.t > 0.1) { this.hitDone = true; this.fireOrbs(); if (this.phase === 3) setTimeout(() => { if (this.alive && this.state !== 'stunned') this.fireOrbs(); }, 380); }
        break;
      case 'siren': {
        // duas ondas de choque em anel, uma após a outra: pular ou esquivar
        const r = 2 + (this.t / s.active) * 8.5;
        this.wave += dt;
        if (this.wave > 0.08) { this.wave = 0; for (let i = 0; i < 10; i++) { const ang = Math.random() * Math.PI * 2; this.ctx.fx.burst('electric', new THREE.Vector3(this.pos.x + Math.sin(ang) * r, 0.2, this.pos.z + Math.cos(ang) * r), 1); } }
        if (this.t < 0.06) { this.ctx.audio.play('stomp'); this.ctx.shake(0.6); }
        const p = this.ctx.player; const pd = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
        if (!this.hitDone && Math.abs(pd - r) < 0.9 && p.pos.y < 0.7) { this.hitDone = true; this.hitPlayer(p.pos.x, p.pos.z, 1, 1, 0.7, 'electric'); }
        break;
      }
    }
    if (this.t >= s.active) { this.setState('recover'); this.anim.play('idle', { loop: true, fade: 0.4 }); }
  }
}
