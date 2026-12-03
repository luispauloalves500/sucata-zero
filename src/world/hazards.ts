// Perigos ambientais do Mundo 3 (Pântano Químico): ácido, nuvens de esporos, lama e a barra de exposição tóxica.
// Zonas estáticas vêm do nível (level.zones); zonas temporárias (poças de ácido, névoa) são criadas pelos inimigos e pelo chefe.
import * as THREE from 'three';
import type { GameCtx } from '../app/context';

export type ZoneKind = 'acid' | 'spore' | 'mud';
export interface Zone {
  id: string; kind: ZoneKind; x: number; z: number;
  /** retângulo (w × d centrado em x,z) ou círculo (r) */
  w?: number; d?: number; r?: number;
  /** altura do fundo: só expõe quem está abaixo de y + 0.6 (plataformas altas são seguras) */
  y: number; rate: number; enabled: boolean; ttl: number;
  mesh?: THREE.Object3D;
}
interface Shot { mesh: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; r: number; onLand: () => void }

export const EXPOSURE_MAX = 100;

export class Hazards {
  exposure = 0; sick = 0;
  /** total de exposição acumulada nesta sessão (teste) */
  peak = 0;
  inZone: ZoneKind | null = null;
  statics: Zone[] = [];
  private temp: Zone[] = [];
  private shots: Shot[] = [];
  private poolMat = new THREE.MeshBasicMaterial({ color: 0x7dff3a, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  private sporeMat = new THREE.MeshBasicMaterial({ color: 0xb6ff7a, transparent: true, opacity: 0.28, depthWrite: false });
  private discGeo = new THREE.CircleGeometry(1, 28);
  private shotGeo = new THREE.SphereGeometry(0.34, 10, 8);
  private shotMat = new THREE.MeshStandardMaterial({ color: 0x9dff3a, emissive: 0x6eea1a, emissiveIntensity: 2.6, roughness: 0.3 });
  private toxT = 0; private said = false; private mudSaid = false;
  active = false;
  /** quando verdadeiro, a barra e o véu verde aparecem (mundo 3) */
  constructor(private ctx: GameCtx) {}

  setStatic(zones: Zone[]) { this.statics = zones; }
  /** multiplicador de acúmulo conforme as proteções do jogador */
  protection(): number {
    const ab = this.ctx.stats.abilities, f = this.ctx.state.flags;
    let k = 1;
    if (f['suit_on']) k *= 0.5;
    if (ab.has('filter')) k *= 0.5;
    if (ab.has('corrosionRes')) k *= 0.12;
    return k;
  }
  private inside(z: Zone, x: number, zz: number): boolean {
    if (z.r !== undefined) return Math.hypot(x - z.x, zz - z.z) < z.r;
    return Math.abs(x - z.x) < (z.w ?? 0) / 2 && Math.abs(zz - z.z) < (z.d ?? 0) / 2;
  }
  zoneAt(x: number, y: number, z: number): Zone | null {
    for (const zn of this.statics) if (zn.enabled && y < zn.y + 0.6 && this.inside(zn, x, z)) return zn;
    for (const zn of this.temp) if (zn.enabled && y < zn.y + 0.8 && this.inside(zn, x, z)) return zn;
    return null;
  }
  /** poça/nuvem temporária */
  pool(x: number, z: number, r: number, ttl: number, kind: ZoneKind = 'acid', rate = 22, y = 0): Zone {
    const mesh = new THREE.Mesh(this.discGeo, kind === 'spore' ? this.sporeMat : this.poolMat);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y + (kind === 'spore' ? 0.9 : 0.06), z); mesh.scale.setScalar(kind === 'spore' ? r : 0.1);
    if (kind === 'spore') mesh.scale.set(r, r, r);
    this.ctx.scene.add(mesh);
    const zn: Zone = { id: 'tmp', kind, x, z, r, y, rate, enabled: true, ttl, mesh };
    zn.mesh!.userData.r = r; zn.mesh!.userData.ttl0 = ttl;
    this.temp.push(zn);
    return zn;
  }
  /** projétil em parábola; ao pousar chama onLand */
  lob(from: THREE.Vector3, to: THREE.Vector3, dur: number, r: number, onLand: () => void) {
    const mesh = new THREE.Mesh(this.shotGeo, this.shotMat); mesh.position.copy(from); mesh.castShadow = false;
    this.ctx.scene.add(mesh);
    this.shots.push({ mesh, from: from.clone(), to: to.clone(), t: 0, dur: Math.max(0.2, dur), r, onLand });
  }
  clearTemp() {
    for (const z of this.temp) if (z.mesh) this.ctx.scene.remove(z.mesh);
    this.temp = [];
    for (const s of this.shots) this.ctx.scene.remove(s.mesh);
    this.shots = [];
  }
  reset() { this.exposure = 0; this.sick = 0; this.toxT = 0; this.clearTemp(); }

  update(dt: number) {
    const ctx = this.ctx, P = ctx.player as any;
    // projéteis
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; s.t += dt;
      const k = Math.min(1, s.t / s.dur);
      s.mesh.position.set(s.from.x + (s.to.x - s.from.x) * k, s.from.y + (s.to.y - s.from.y) * k + Math.sin(k * Math.PI) * (2.2 + s.dur * 1.6), s.from.z + (s.to.z - s.from.z) * k);
      s.mesh.scale.setScalar(1 + Math.sin(ctx.time * 24) * 0.12);
      if (k >= 1) { ctx.scene.remove(s.mesh); this.shots.splice(i, 1); s.onLand(); }
    }
    // zonas temporárias
    for (let i = this.temp.length - 1; i >= 0; i--) {
      const z = this.temp[i]; z.ttl -= dt;
      if (z.mesh) {
        const r0 = z.mesh.userData.r as number, t0 = z.mesh.userData.ttl0 as number;
        const grow = Math.min(1, (t0 - z.ttl) / 0.35);
        if (z.kind === 'spore') { z.mesh.scale.setScalar(r0 * (0.85 + grow * 0.15)); z.mesh.position.y = 0.9 + Math.sin(ctx.time * 3 + z.x) * 0.15; }
        else z.mesh.scale.setScalar(Math.max(0.01, r0 * grow * Math.min(1, z.ttl / 0.6 + 0.001)));
      }
      if (z.ttl <= 0) { if (z.mesh) ctx.scene.remove(z.mesh); this.temp.splice(i, 1); }
    }
    if (!this.active) { P.envSpeed = 1; return; }
    // exposição
    const pos = P.pos as THREE.Vector3;
    const zone = P.alive ? this.zoneAt(pos.x, pos.y, pos.z) : null;
    this.inZone = zone ? zone.kind : null;
    let slow = 1;
    if (zone?.kind === 'mud') {
      slow = ctx.stats.abilities.has('tread') ? 0.92 : 0.5;
      if (!this.mudSaid && !ctx.stats.abilities.has('tread')) { this.mudSaid = true; ctx.events.emit('SAY', { who: 'PÍXEL', text: 'Lama grossa! Sem as Esteiras LAGARTA você afunda — equipe elas ou contorne.', dur: 3.6 }); }
    }
    P.envSpeed = slow;
    if (zone && zone.kind !== 'mud') {
      this.exposure = Math.min(EXPOSURE_MAX, this.exposure + zone.rate * this.protection() * dt);
      this.peak = Math.max(this.peak, this.exposure);
      if (!this.said && this.exposure > 25) { this.said = true; ctx.events.emit('SAY', { who: 'PÍXEL', text: 'A barra de EXPOSIÇÃO está subindo! Saia do ácido ou o traje derrete.', dur: 3.4 }); }
      if (Math.random() < dt * 9) ctx.fx.burst('smoke', new THREE.Vector3(pos.x, pos.y + 0.4, pos.z), 1);
    } else {
      this.exposure = Math.max(0, this.exposure - 16 * dt);
    }
    if (this.exposure >= EXPOSURE_MAX && P.alive) {
      this.toxT -= dt;
      if (this.toxT <= 0) { this.toxT = 0.8; P.applyToxic?.(Math.max(2, Math.round(ctx.stats.hpMax * 0.045))); }
    } else this.toxT = Math.min(this.toxT, 0.2);
    this.sick = this.exposure / EXPOSURE_MAX;
  }
}
