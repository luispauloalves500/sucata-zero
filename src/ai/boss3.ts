// B03 — MATRIARCA CORROSIVA (GDD §10.3). Cospe ácido, raízes, névoa de esporos, tanques protetores e salto de quebra.
import * as THREE from 'three';
import type { GameCtx, Hurtable, PlayerHit } from '../app/context';
import type { Assets } from '../engine/assets';
import { Animator } from '../engine/animator';
import { BOSS_B03 } from '../content/enemies';
import { clamp, dampAngle } from '../core/math';
import type { BossLike } from './boss2';

type BAtk = 'lash' | 'spit' | 'roots' | 'spore' | 'leap';
type BState = 'dormant' | 'intro' | 'walk' | 'windup' | 'active' | 'recover' | 'stunned' | 'dead' | 'transition';
interface AtkSpec { windup: number; active: number; recovery: number; dmg: number; stagger: number; blockable: boolean }
const SPEC: Record<BAtk, AtkSpec> = {
  lash: { windup: 0.85, active: 0.3, recovery: 1.0, dmg: 1.3, stagger: 30, blockable: false },
  spit: { windup: 0.95, active: 0.9, recovery: 1.1, dmg: 1.0, stagger: 18, blockable: false },
  roots: { windup: 1.15, active: 0.5, recovery: 1.3, dmg: 1.4, stagger: 40, blockable: false },
  spore: { windup: 1.0, active: 0.5, recovery: 1.3, dmg: 0, stagger: 0, blockable: false },
  leap: { windup: 0.95, active: 0.85, recovery: 1.0, dmg: 1.7, stagger: 55, blockable: false },
};

/** Tanque de ácido: alvo golpeável que mantém o escudo de esporos da Matriarca e cospe ácido na fase 2. */
export class AcidTank implements Hurtable {
  alive = true; lockable = true; radius = 1.0; height = 3.2; hp = 170; maxHp = 170;
  pos: THREE.Vector3; mesh: THREE.Group; private core: THREE.MeshStandardMaterial; private flash = 0; private spitT = 3.5;
  onDown: ((t: AcidTank) => void) | null = null;
  body: import('@dimforge/rapier3d-compat').RigidBody | null = null;
  constructor(private ctx: GameCtx, public id: string, public name: string, x: number, y: number, z: number) {
    this.pos = new THREE.Vector3(x, y, z);
    this.mesh = new THREE.Group(); this.mesh.position.copy(this.pos);
    const dark = new THREE.MeshStandardMaterial({ color: 0x252a24, roughness: 0.6, metalness: 0.6 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x6c7468, roughness: 0.4, metalness: 0.85 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x9bffb0, roughness: 0.1, transparent: true, opacity: 0.4 });
    this.core = new THREE.MeshStandardMaterial({ color: 0x9dff3a, emissive: 0x6eea1a, emissiveIntensity: 2.2, roughness: 0.3 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.7, 14), dark); base.position.y = 0.35; this.mesh.add(base);
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2.0, 16), glass); tank.position.y = 1.7; this.mesh.add(tank);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 1.7, 14), this.core); liq.position.y = 1.7; this.mesh.add(liq);
    for (const yy of [0.8, 2.6]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.07, 6, 18), steel); r.rotation.x = Math.PI / 2; r.position.y = yy; this.mesh.add(r); }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.7, 12), steel); cap.position.y = 3.0; this.mesh.add(cap);
    this.mesh.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    ctx.scene.add(this.mesh);
    const P = ctx.physics;
    this.body = P.world.createRigidBody(P.R.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y + 1.5, z));
    P.world.createCollider(P.R.ColliderDesc.cylinder(1.5, 1.0), this.body);
  }
  lockPoint(out: THREE.Vector3) { return out.set(this.pos.x, this.pos.y + 1.9, this.pos.z); }
  hpFrac() { return clamp(this.hp / this.maxHp, 0, 1); }
  stabFrac() { return 1; }
  receiveHit(h: PlayerHit) {
    if (!this.alive) return;
    const amount = Math.max(1, Math.round(h.amount * 1.15)); this.hp -= amount; this.flash = 1;
    this.ctx.damageNumber(this.lockPoint(new THREE.Vector3()), amount, h.crit);
    this.ctx.audio.play(h.heavy ? 'hitHeavy' : 'hit');
    this.ctx.fx.burst('sparks', this.lockPoint(new THREE.Vector3()), 10, h.dir);
    if (this.hp <= 0) this.die();
  }
  private die() {
    this.alive = false; this.hp = 0;
    const c = this.lockPoint(new THREE.Vector3());
    this.ctx.fx.burst('smoke', c, 30); this.ctx.fx.burst('sparks', c, 30);
    this.ctx.audio.play('explode', 0.7); this.ctx.shake(0.5);
    this.ctx.hazards.pool(this.pos.x, this.pos.z, 3.0, 5, 'acid', 18, this.pos.y);
    this.core.emissiveIntensity = 0; this.core.color.setHex(0x1a2a14);
    this.removeBody(); this.onDown?.(this);
  }
  private removeBody() { if (this.body) { this.ctx.physics.world.removeRigidBody(this.body); this.body = null; } }
  update(dt: number, active: boolean) {
    this.flash = Math.max(0, this.flash - dt * 5);
    if (!this.alive) return;
    this.core.emissiveIntensity = 2.2 + Math.sin(this.ctx.time * 6 + this.pos.x) * 0.6 + this.flash * 4;
    if (!active) return;
    this.spitT -= dt;
    if (this.spitT <= 0) {
      this.spitT = 5.2;
      const p = this.ctx.player; const to = new THREE.Vector3(p.pos.x, p.pos.y + 0.1, p.pos.z);
      this.ctx.tele.circle(to.x, to.z, 2.4, 1.0, 0x9dff3a, true);
      const from = this.lockPoint(new THREE.Vector3()); from.y += 0.8;
      this.ctx.hazards.lob(from, to, 1.0, 2.4, () => {
        if (!this.alive) return;
        const p2 = this.ctx.player;
        this.ctx.fx.burst('smoke', new THREE.Vector3(to.x, 0.3, to.z), 12);
        if (Math.hypot(p2.pos.x - to.x, p2.pos.z - to.z) < 2.7 && p2.pos.y < to.y + 1.4) p2.applyDamage({ amount: BOSS_B03.attack * 0.7, stagger: 14, type: 'kinetic', blockable: false, from: new THREE.Vector3(to.x, 0, to.z), source: this.id });
        this.ctx.hazards.pool(to.x, to.z, 2.2, 4.5, 'acid', 20, Math.max(0, to.y - 0.1));
      });
    }
  }
  dispose() { this.removeBody(); this.ctx.scene.remove(this.mesh); }
}

export class Boss3 implements BossLike {
  id = 'B03'; name = BOSS_B03.name; alive = true; radius = 2.4; height = 5.4; lockable = true;
  pos: THREE.Vector3; root: THREE.Object3D; anim: Animator;
  hp = BOSS_B03.hp; maxHp = BOSS_B03.hp; stab = BOSS_B03.stability; phase = 1;
  heading = Math.PI; state: BState = 'dormant'; t = 0;
  tanks: AcidTank[] = [];
  private atk: BAtk | null = null; private hitDone = false; private cd = 0; private lastAtk: BAtk | null = null; private stunDur = 3.4;
  private flash = 0; private mats: THREE.MeshStandardMaterial[] = []; private weak: THREE.MeshStandardMaterial[] = [];
  private prevPos = new THREE.Vector3(); private prevHeading = Math.PI; private walkSp = 0;
  private leapFrom = new THREE.Vector3(); private leapTo = new THREE.Vector3(); private rootPts: THREE.Vector3[] = []; private shots = 0;
  addsSpawned = false; private sporeN = 0; private regen = 0;
  onPhase: ((p: number) => void) | null = null; onDefeated: (() => void) | null = null; onSpawnAdds: (() => void) | null = null;
  /** chamado quando o primeiro tanque cai (fala) */
  onTankDown: ((left: number) => void) | null = null;
  body: import('@dimforge/rapier3d-compat').RigidBody | null = null;
  private home: THREE.Vector3;

  constructor(private ctx: GameCtx, assets: Assets, private center: THREE.Vector3, private arenaR: number) {
    const inst = assets.instance('b03');
    this.root = inst.root; this.anim = new Animator(this.root, inst.clips);
    this.home = center.clone();
    this.pos = new THREE.Vector3(center.x, 0, center.z);
    this.root.position.copy(this.pos); this.root.rotation.y = this.heading; this.prevPos.copy(this.pos);
    this.root.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      m.castShadow = true;
      const mm = (m.material as THREE.MeshStandardMaterial).clone(); m.material = mm; this.mats.push(mm);
      mm.userData.baseEm = mm.emissive.clone(); mm.userData.baseI = mm.emissiveIntensity;
      if (/^weak/.test(m.name)) this.weak.push(mm);
    });
    ctx.scene.add(this.root);
    this.anim.play('idle', { loop: true });
    const P = ctx.physics;
    this.body = P.world.createRigidBody(P.R.RigidBodyDesc.kinematicPositionBased().setTranslation(this.pos.x, 2.4, this.pos.z));
    P.world.createCollider(P.R.ColliderDesc.cylinder(2.4, 1.8), this.body);
  }
  dispose() {
    if (this.body) { this.ctx.physics.world.removeRigidBody(this.body); this.body = null; }
    this.ctx.scene.remove(this.root);
    for (const t of this.tanks) t.dispose(); this.tanks = [];
  }
  lockPoint(out: THREE.Vector3) { return out.set(this.pos.x, 2.9, this.pos.z); }
  hpFrac() { return clamp(this.hp / this.maxHp, 0, 1); }
  stabFrac() { return clamp(this.stab / BOSS_B03.stability, 0, 1); }
  private fwd(out = new THREE.Vector3()) { return out.set(Math.sin(this.heading), 0, Math.cos(this.heading)); }
  get coreExposed() { return this.state === 'stunned'; }
  get shielded() { return this.tanks.some((g) => g.alive); }
  extraTargets(): Hurtable[] { return this.tanks.filter((g) => g.alive); }
  startIntro() { this.setState('intro'); this.anim.play('intro', { fade: 0.2 }); this.ctx.audio.play('bossRoar'); this.ctx.shake(0.6); }
  private setState(s: BState) { this.state = s; this.t = 0; }

  receiveHit(h: PlayerHit) {
    if (!this.alive || this.state === 'dormant' || this.state === 'intro' || this.state === 'transition') { if (this.alive && this.state !== 'dormant') this.ctx.audio.play('block', 0.5); return; }
    let mul = 1;
    if (this.state === 'stunned') mul = 2.0;
    else if (this.shielded) mul = 0.35;
    else if (this.state === 'recover' && this.atk === 'leap') mul = 1.5;
    const def = BOSS_B03.defense;
    const amount = Math.max(1, Math.round(h.amount * mul * (1 - Math.min(0.7, def / (def + 100)))));
    this.hp -= amount; this.flash = 1;
    const lp = this.lockPoint(new THREE.Vector3());
    this.ctx.damageNumber(lp, amount, h.crit || mul >= 2, mul >= 2 ? '#ffa62b' : mul < 1 ? '#b6ff7a' : undefined);
    this.ctx.audio.play(mul < 1 ? 'block' : h.heavy ? 'hitHeavy' : 'hit', mul < 1 ? 0.5 : 1);
    this.ctx.fx.burst(h.heavy ? 'heavy' : 'hit', new THREE.Vector3(this.pos.x - h.dir.x * 1.8, 2.2, this.pos.z - h.dir.z * 1.8), 14, h.dir);
    this.ctx.events.emit('DAMAGE_APPLIED', { target: 'B03', amount, crit: h.crit, blocked: false });
    if (this.state !== 'stunned') { this.stab -= h.stagger * 0.5; if (this.stab <= 0) { this.stab = BOSS_B03.stability; this.stun(2.6); } }
    if (this.hp <= 0) { this.die(); return; }
    const frac = this.hp / this.maxHp;
    if (this.phase === 1 && frac <= 0.7) this.toPhase(2);
    else if (this.phase === 2 && frac <= 0.35) this.toPhase(3);
  }
  private toPhase(p: number) {
    this.phase = p; this.atk = null;
    this.setState('transition'); this.anim.play(p === 2 ? 'spore_w' : 'leap_w', { fade: 0.1, restart: true, speed: 0.8 });
    this.ctx.audio.play('bossRoar'); this.ctx.shake(0.7);
    this.ctx.fx.burst('smoke', new THREE.Vector3(this.pos.x, 3, this.pos.z), 30);
    this.ctx.events.emit('BOSS_PHASE', { phase: p });
    this.onPhase?.(p);
    if (p === 2 && !this.addsSpawned) {
      this.addsSpawned = true;
      for (const [i, sx] of [-1, 1].entries()) {
        const t = new AcidTank(this.ctx, 'tank_' + i, 'Tanque ' + 'AB'[i], this.center.x + sx * 14, 0.9, this.center.z);
        t.onDown = () => {
          const left = this.tanks.filter((x) => x.alive).length;
          this.ctx.events.emit('SAY', { who: 'PÍXEL', text: left ? 'Tanque no chão! Falta mais um!' : 'Os dois tanques caíram! Os esporos pararam — bate na Matriarca!', dur: 2.8 });
          if (!left) this.ctx.events.emit('TOAST', { text: 'ESCUDO DE ESPOROS DESLIGADO', kind: 'quest' });
          this.onTankDown?.(left);
        };
        this.tanks.push(t);
      }
      this.onSpawnAdds?.();
    }
    if (p === 3) this.onSpawnAdds?.();
  }
  private stun(dur: number) {
    this.atk = null; this.stunDur = dur;
    this.setState('stunned'); this.anim.play('stunned', { loop: true, fade: 0.15 });
    this.ctx.fx.burst('smoke', this.lockPoint(new THREE.Vector3()), 20);
    this.ctx.events.emit('TOAST', { text: 'NÚCLEO FLORAL ABERTO — ataque agora!', kind: 'quest' });
    this.ctx.events.emit('SAY', { who: 'PÍXEL', text: 'A flor abriu! O núcleo roxo está à mostra — bate com tudo!', dur: 2.4 });
    this.ctx.attackTokens.delete(this.id);
  }
  private die() {
    this.alive = false; this.hp = 0; this.setState('dead');
    this.anim.play('death', { fade: 0.2 });
    this.ctx.audio.play('explode'); this.ctx.shake(1); this.ctx.hitstop(0.25);
    for (const t of this.tanks) if (t.alive) t.receiveHit({ amount: 999, crit: false, stagger: 0, dir: new THREE.Vector3(0, 0, 1), heavy: true, from: this.pos.clone(), attackId: 'x' });
    const c = new THREE.Vector3(this.pos.x, 2.5, this.pos.z);
    this.ctx.fx.burst('smoke', c, 40); this.ctx.fx.burst('sparks', c, 40); this.ctx.fx.burst('scrap', c, 30);
    let i = 0; const iv = setInterval(() => { this.ctx.fx.burst('heavy', new THREE.Vector3(this.pos.x + (Math.random() - 0.5) * 3, 1 + Math.random() * 3, this.pos.z + (Math.random() - 0.5) * 3), 14); this.ctx.audio.play('hitHeavy', 0.5); if (++i > 6) clearInterval(iv); }, 260);
    this.ctx.hazards.clearTemp();
    this.onDefeated?.();
  }
  private choose(dist: number): BAtk {
    const opts: BAtk[] = [];
    if (dist < 5.2) opts.push('lash');
    opts.push('spit', 'roots');
    if (this.phase >= 2) opts.push('spore');
    if (this.phase === 3) opts.push('leap', 'leap');
    let pick = opts[Math.floor(Math.random() * opts.length)];
    if (pick === this.lastAtk && opts.length > 1) pick = opts[(opts.indexOf(pick) + 1) % opts.length];
    return pick;
  }
  private begin(a: BAtk) {
    this.atk = a; this.lastAtk = a; this.hitDone = false; this.shots = 0;
    const s = SPEC[a]; const p = this.ctx.player;
    const tm = this.ctx.difficultyMul.telegraph * (this.phase === 3 ? 0.85 : 1);
    this.setState('windup');
    const clipW = a === 'lash' || a === 'roots' ? 'roots_w' : a === 'spit' ? 'spit_w' : a === 'spore' ? 'spore_w' : 'leap_w';
    this.anim.play(clipW, { fade: 0.1, restart: true, speed: this.anim.duration(clipW) / (s.windup * tm) });
    const tele = this.ctx.tele; const dur = s.windup * tm;
    if (a === 'lash') tele.circle(this.pos.x, this.pos.z, 5.0, dur, 0xff9020, true);
    if (a === 'roots') {
      this.rootPts = [];
      const lat = new THREE.Vector3(Math.cos(this.heading), 0, -Math.sin(this.heading));
      const offs = this.phase === 1 ? [0, 4.2] : [0, 4.2, -4.2];
      for (const o of offs) { const pt = new THREE.Vector3(p.pos.x + lat.x * o, p.pos.y, p.pos.z + lat.z * o); pt.x = clamp(pt.x, this.center.x - 24, this.center.x + 24); this.rootPts.push(pt); tele.circle(pt.x, pt.z, 2.3, dur, 0xff9020, true); }
    }
    if (a === 'spit') { tele.circle(p.pos.x, p.pos.z, 2.6, dur + s.active * 0.4, 0x9dff3a, false); }
    if (a === 'spore') tele.circle(this.pos.x, this.pos.z, 7, dur, 0xb6ff7a, true);
    if (a === 'leap') {
      this.leapFrom.copy(this.pos); this.leapTo.set(clamp(p.pos.x, this.home.x - 9, this.home.x + 9), 0, clamp(p.pos.z, this.home.z - 13, this.home.z + 14));
      tele.circle(this.leapTo.x, this.leapTo.z, 5.6, dur + s.active, 0xff3b2f, true);
    }
    this.ctx.audio.play(a === 'leap' ? 'charge' : 'telegraph');
    if (a === 'roots' && this.lastRoots++ === 0) this.ctx.events.emit('SAY', { who: 'PÍXEL', text: 'Círculos laranja no chão — raízes! Saia antes de explodirem!', dur: 3 });
    if (a === 'spit' && this.lastSpit++ === 0) this.ctx.events.emit('SAY', { who: 'PÍXEL', text: 'Ela cospe ácido! Cada poça é exposição — mova-se.', dur: 3 });
  }
  private lastRoots = 0; private lastSpit = 0;
  update(dt: number) {
    this.prevPos.copy(this.pos); this.prevHeading = this.heading;
    this.t += dt;
    this.flash = Math.max(0, this.flash - dt * 5);
    for (const m of this.mats) {
      if (this.flash > 0) { m.emissive.setRGB(1, 0.5 * this.flash, 0.2 * this.flash); m.emissiveIntensity = this.flash * 1.2; m.userData.fl = true; }
      else if (m.userData.fl) { m.emissive.copy(m.userData.baseEm); m.emissiveIntensity = m.userData.baseI; m.userData.fl = false; }
    }
    if (!this.flash) for (const m of this.weak) { m.emissiveIntensity = this.coreExposed ? 3.2 + Math.sin(this.ctx.time * 12) : (m.userData.baseI ?? 1); }
    for (const t of this.tanks) t.update(dt, this.alive && this.state !== 'dormant' && this.phase >= 2);
    // escudo de esporos regenera a Matriarca devagar enquanto há tanques
    if (this.alive && this.shielded && this.state !== 'dormant' && this.state !== 'intro') { this.regen += dt; if (this.regen > 1) { this.regen = 0; this.hp = Math.min(this.maxHp * (this.phase === 2 ? 0.7 : 0.35), this.hp + 6); } }
    const p = this.ctx.player;
    const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z; const dist = Math.hypot(dx, dz);
    const faceP = (rate: number) => { this.heading = dampAngle(this.heading, Math.atan2(dx, dz), rate, dt); };
    const s = this.atk ? SPEC[this.atk] : null;
    const tm = this.ctx.difficultyMul.telegraph * (this.phase === 3 ? 0.85 : 1);
    switch (this.state) {
      case 'dormant': break;
      case 'intro': faceP(2); if (this.t > this.anim.duration('intro')) { this.setState('walk'); this.anim.play('walk', { loop: true }); this.cd = 1.2; } break;
      case 'transition': if (this.t > 1.8) { this.setState('walk'); this.anim.play('walk', { loop: true }); this.cd = 0.8; } break;
      case 'walk': {
        if (!p.alive) { this.anim.play('idle', { loop: true }); break; }
        faceP(2.2);
        const speed = this.phase === 1 ? 1.7 : this.phase === 2 ? 2.1 : 2.6;
        if (dist > 4.2) this.move(Math.sin(this.heading) * speed * dt, Math.cos(this.heading) * speed * dt);
        this.anim.play(dist > 4.2 ? 'walk' : 'idle', { loop: true, fade: 0.3 });
        this.cd -= dt;
        if (this.cd <= 0) this.begin(this.choose(dist));
        break;
      }
      case 'windup':
        if (this.atk === 'lash' || this.atk === 'spit') faceP(2.2);
        if (this.t >= s!.windup * tm) {
          this.setState('active');
          const clip = this.atk === 'lash' || this.atk === 'roots' ? 'roots' : this.atk === 'spit' ? 'spit' : this.atk === 'spore' ? 'spore' : 'leap';
          this.anim.play(clip, { fade: 0.05, restart: true, loop: clip === 'spore' });
        }
        break;
      case 'active': this.active(dt); break;
      case 'recover':
        if (this.t >= s!.recovery * (this.phase === 3 ? 0.8 : 1)) { this.atk = null; this.setState('walk'); this.anim.play('walk', { loop: true, fade: 0.3 }); this.cd = this.phase === 1 ? 1.0 : this.phase === 2 ? 0.8 : 0.55; }
        break;
      case 'stunned':
        if (Math.random() < 0.2) this.ctx.fx.burst('smoke', this.lockPoint(new THREE.Vector3()), 2);
        if (this.t >= this.stunDur) { this.setState('walk'); this.anim.play('walk', { loop: true, fade: 0.3 }); this.cd = 0.6; }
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
      this.anim.current.timeScale = clamp(this.walkSp / 2.0, 0.3, 2.2);
    }
    this.anim.update(dt);
  }
  /** movimento limitado à elipse do fosso central (entre as plataformas) */
  private move(mx: number, mz: number) {
    const nx = this.pos.x + mx, nz = this.pos.z + mz;
    const ex = (nx - this.home.x) / 8, ez = (nz - this.home.z) / 14;
    if (ex * ex + ez * ez > 1) return false;
    this.pos.x = nx; this.pos.z = nz; return true;
  }
  private hitPlayer(cx: number, cz: number, r: number, mult = 1, yMax = 2.0) {
    const p = this.ctx.player;
    if (Math.hypot(p.pos.x - cx, p.pos.z - cz) > r + 0.3 || p.pos.y > yMax) return false;
    const s = SPEC[this.atk!];
    return p.applyDamage({ amount: BOSS_B03.attack * s.dmg * mult, stagger: s.stagger, type: 'kinetic', blockable: s.blockable, from: this.pos.clone(), source: this.id });
  }
  private active(dt: number) {
    const a = this.atk!; const s = SPEC[a];
    switch (a) {
      case 'lash':
        if (!this.hitDone && this.t > 0.08) {
          this.hitDone = true; this.hitPlayer(this.pos.x, this.pos.z, 5.0);
          this.ctx.audio.play('whooshHeavy'); this.ctx.shake(0.4); this.ctx.fx.burst('dust', new THREE.Vector3(this.pos.x, 0.3, this.pos.z), 22);
        }
        break;
      case 'spit': {
        const n = this.phase === 3 ? 3 : this.phase === 2 ? 2 : 1;
        while (this.shots < n && this.t > this.shots * 0.28) {
          this.shots++;
          const p = this.ctx.player; const jitter = this.shots > 1 ? 3.2 : 0;
          const to = new THREE.Vector3(p.pos.x + (Math.random() - 0.5) * jitter * 2, Math.max(0, p.pos.y), p.pos.z + (Math.random() - 0.5) * jitter * 2);
          const from = new THREE.Vector3(this.pos.x + Math.sin(this.heading) * 1.2, 4.2, this.pos.z + Math.cos(this.heading) * 1.2);
          this.ctx.audio.play('beam', 0.5); this.ctx.fx.burst('smoke', from, 6);
          if (this.shots > 1) this.ctx.tele.circle(to.x, to.z, 2.6, 0.9, 0x9dff3a, true);
          this.ctx.hazards.lob(from, to, 0.9, 2.6, () => {
            if (!this.alive) return;
            const p2 = this.ctx.player;
            this.ctx.fx.burst('smoke', new THREE.Vector3(to.x, 0.3, to.z), 14); this.ctx.audio.play('explode', 0.35);
            if (Math.hypot(p2.pos.x - to.x, p2.pos.z - to.z) < 2.9 && p2.pos.y < to.y + 1.4) p2.applyDamage({ amount: BOSS_B03.attack * 0.9, stagger: 18, type: 'kinetic', blockable: false, from: new THREE.Vector3(to.x, 0, to.z), source: this.id });
            this.ctx.hazards.pool(to.x, to.z, 2.4, 6, 'acid', 22, Math.max(0, to.y - 0.1));
          });
        }
        break;
      }
      case 'roots':
        if (!this.hitDone && this.t > 0.05) {
          this.hitDone = true;
          this.ctx.audio.play('stomp'); this.ctx.shake(0.5);
          for (const pt of this.rootPts) {
            this.ctx.fx.burst('debris', new THREE.Vector3(pt.x, 0.4, pt.z), 18); this.ctx.fx.burst('smoke', new THREE.Vector3(pt.x, 0.3, pt.z), 6);
            this.hitPlayer(pt.x, pt.z, 2.3, 1, pt.y + 1.8);
          }
        }
        break;
      case 'spore':
        if (!this.hitDone && this.t > 0.05) {
          this.hitDone = true; this.sporeN++;
          this.ctx.audio.play('telegraph', 0.6);
          const p = this.ctx.player;
          const spots = [[p.pos.x, p.pos.z], [this.pos.x, this.pos.z], [this.pos.x + 7, this.pos.z], [this.pos.x - 7, this.pos.z]];
          for (const [x, z] of spots) this.ctx.hazards.pool(clamp(x, this.center.x - 22, this.center.x + 22), z, 3.6, 8, 'spore', 18, 0.9);
        }
        break;
      case 'leap': {
        const k = clamp(this.t / s.active, 0, 1);
        this.pos.x = this.leapFrom.x + (this.leapTo.x - this.leapFrom.x) * k; this.pos.z = this.leapFrom.z + (this.leapTo.z - this.leapFrom.z) * k;
        this.pos.y = Math.sin(k * Math.PI) * 3.2;
        if (k >= 1 && !this.hitDone) {
          this.hitDone = true; this.pos.y = 0;
          this.anim.play('land', { fade: 0.05, restart: true });
          this.ctx.audio.play('stomp'); this.ctx.audio.play('hitHeavy'); this.ctx.shake(0.9); this.ctx.hitstop(0.1);
          this.ctx.fx.burst('debris', new THREE.Vector3(this.pos.x, 0.4, this.pos.z), 30); this.ctx.fx.burst('smoke', new THREE.Vector3(this.pos.x, 0.4, this.pos.z), 14);
          this.ctx.tele.circle(this.pos.x, this.pos.z, 5.6, 0.3, 0xff3b2f, true);
          this.hitPlayer(this.pos.x, this.pos.z, 5.6, 1, 1.8);
          this.ctx.hazards.pool(this.pos.x, this.pos.z, 3.2, 5, 'acid', 20, 0);
        }
        break;
      }
    }
    if (this.t >= s.active) { this.pos.y = 0; this.setState('recover'); if (a !== 'leap') this.anim.play('idle', { loop: true, fade: 0.4 }); }
  }
}
