// Episódio 3 — "Pântano Químico": regras do mundo 3 (comportas, traje, válvulas em ordem, bombas, ninhos, viveiro, purificador, Matriarca, torre).
import * as THREE from 'three';
import { Animator } from '../engine/animator';
import type { Game } from './game';
import type { Hurtable, PlayerHit } from './context';
import { buildW03, W3_OFF } from '../world/level-w03';
import type { Interactable, SpawnDef } from '../world/level-w01';
import { LINES3, ENDING3, MEMORIES } from '../content/story';
import { questStage, countProgress } from '../progression/quests';
import { Boss3 } from '../ai/boss3';
import { fmtTime } from './game';

const X = (x: number) => x + W3_OFF;
const CYCLE = 9, OPEN_FOR = 5, OFFS = [0, 3, 6];
const NURSERY_DUR = 40;
const NURSERY_WAVE: Record<string, number> = { nur_w1: 0.8, nur_w2: 13, nur_w3: 26 };
const VALVE_ORDER = ['valve_b', 'valve_r', 'valve_g', 'valve_y'];
const PUMP_ZONE: Record<string, string> = { pump_a: 'ch_a', pump_b: 'ch_b', pump_c: 'ch_c' };

/** Ninho de vespas-drone: alvo golpeável que solta E15 enquanto estiver de pé. */
export class Nest implements Hurtable {
  alive = true; lockable = true; radius = 1.5; height = 3.4; hp = 240; maxHp = 240; name = 'Ninho de Vespas';
  pos: THREE.Vector3; private flash = 0; spawnT = 3; wasps = 0;
  constructor(private g: Game, public id: string, public group: THREE.Object3D, x: number, y: number, z: number, public onDead: (n: Nest) => void) { this.pos = new THREE.Vector3(x, y, z); }
  lockPoint(out: THREE.Vector3) { return out.set(this.pos.x, this.pos.y + 1.9, this.pos.z); }
  hpFrac() { return Math.max(0, this.hp / this.maxHp); }
  stabFrac() { return 1; }
  receiveHit(h: PlayerHit) {
    if (!this.alive) return;
    const amount = Math.max(1, Math.round(h.amount * 1.2)); this.hp -= amount; this.flash = 1;
    this.g.damageNumber(this.lockPoint(new THREE.Vector3()), amount, h.crit);
    this.g.audio.play(h.heavy ? 'hitHeavy' : 'hit');
    this.g.fx.burst('sparks', this.lockPoint(new THREE.Vector3()), 10, h.dir);
    if (this.hp <= 0) this.die();
  }
  private die() {
    this.alive = false; this.hp = 0;
    const c = this.lockPoint(new THREE.Vector3());
    this.g.fx.burst('smoke', c, 30); this.g.fx.burst('scrap', c, 24); this.g.fx.burst('sparks', c, 24);
    this.g.audio.play('explode', 0.7); this.g.shake(0.5);
    this.group.visible = false;
    this.onDead(this);
  }
  update(dt: number) {
    this.flash = Math.max(0, this.flash - dt * 5);
    if (this.alive) this.group.scale.setScalar(1 + this.flash * 0.1);
  }
}

export class Ep3 {
  nests: Nest[] = [];
  private cycT = 0; private lockState = [false, false, false];
  private nursery: { t: number; wave: Set<string>; said: boolean } | null = null;
  private lirIa: { root: THREE.Object3D; anim: any } | null = null;
  private valveSeq = 0; private seqShow = 0;
  private nestSpawnN = 0; private lastTanks = 0;
  private bossStarted = false;
  private suitSaid = false;

  constructor(private g: Game) {}
  get active() { return this.g.world === 3; }
  private get L() { return this.g.level; }

  // ------------------------------------------------------------------ mundo
  ensureBuilt() {
    const g = this.g;
    if (g.levels[3]) return;
    const prof = g.renderer.profile;
    g.levels[3] = buildW03(g.scene, g.physics, { propDensity: prof.propDensity, shadows: prof.shadows, shadowSize: prof.shadowSize, drawDistance: prof.drawDistance });
    for (const l of g.levels[3]!.lights) l.visible = false;
    // LÍRIA (NPC)
    const inst = g.assets.instance('liria');
    inst.root.position.copy(g.levels[3]!.markers.get('liria')!); inst.root.position.y = 0.3; inst.root.rotation.y = Math.PI;
    inst.root.scale.setScalar(1.18);
    inst.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
    g.scene.add(inst.root);
    { const a = new Animator(inst.root, inst.clips); a.play('idle', { loop: true }); this.lirIa = { root: inst.root, anim: a }; }
  }

  /** o jogador cruzou o fim do viaduto: troca para o Pântano (com fade) */
  begin() {
    const g = this.g;
    if (g.world === 3 || g.mode !== 'play' || g.flag('world3')) return;
    g.mode = 'menu';
    const fade = document.createElement('div');
    fade.style.cssText = 'position:fixed;inset:0;background:#04100a;opacity:0;transition:opacity .9s;z-index:50;pointer-events:none;color:#b6ff7a;display:grid;place-items:center;font:700 1.6rem system-ui;letter-spacing:.3em';
    fade.textContent = 'PÂNTANO QUÍMICO';
    document.body.appendChild(fade);
    requestAnimationFrame(() => (fade.style.opacity = '1'));
    setTimeout(() => {
      g.setFlag('world3');
      g.state.checkpointId = 'term_w3a';
      g.state.player.hp = g.stats.hpMax; g.state.player.energy = g.stats.enMax;
      g.startFromState(g.state);
      g.hud.banner('PÂNTANO QUÍMICO', 'Episódio 3 — Zona de Vazamento', 3600);
      g.say(LINES3.arrive);
      g.saveTo('auto');
      fade.style.opacity = '0';
      setTimeout(() => fade.remove(), 1000);
    }, 1000);
  }
  migrate() {
    const s = this.g.state;
    if (s.quests['2-5']?.state === 'complete' && !s.quests['2-6'] && !s.quests['3-1']) s.quests['2-6'] = { state: 'active', stage: 0 };
  }

  // ------------------------------------------------------------------ estado do mundo
  applyFlags() {
    const g = this.g, L = g.level, s = g.state;
    g.hazards.setStatic(L.zones ?? []); g.hazards.reset();
    const dry = g.flag('canal_dry'), locksDone = g.flag('locks_done') || dry;
    for (const z of L.zones ?? []) {
      if (/^canal/.test(z.id)) z.enabled = !dry;
    }
    for (const [pid, zid] of Object.entries(PUMP_ZONE)) { const z = L.zones!.find((q) => q.id === zid)!; z.enabled = !g.flag('used:' + pid); }
    const purified = g.flag('purified');
    for (const z of L.zones!) { if (z.id === 'lago_w' || z.id === 'lago_e' || z.id === 'spore_w') z.enabled = !purified; if (z.id === 'arena') z.enabled = !s.bossFlags['B03']; }
    for (const z of L.zones!) { const m = (z.mesh as THREE.Object3D | undefined) ?? (z.id === 'spore_w' ? L.ext!.sporeMesh : undefined); if (m) m.visible = z.enabled; }
    if (L.ext!.sporeMesh) L.ext!.sporeMesh.visible = !purified;
    for (const sp of L.ext!.sprays as THREE.Object3D[]) sp.visible = !dry;
    for (let i = 0; i < 3; i++) { const gt = L.gates.get('lock_' + (i + 1))!; gt.setOpen(locksDone, true); this.lockState[i] = locksDone; }
    this.cycT = 0;
    L.gates.get('gate_arena3')!.setOpen(purified, true);
    L.gates.get('gate_exit3')!.setOpen(!!s.bossFlags['B03'], true);
    for (const it of L.interactables) {
      it.used = g.flag('used:' + it.id) || (it.kind === 'memory' && s.collectibles.includes(it.id));
      g.applyInteractVisual(it, false);
      this.syncVisual(it);
    }
    for (const pid of Object.keys(PUMP_ZONE)) L.ext!.pumps[pid].userData.speed = g.flag('used:' + pid) ? 9 : 0;
    for (const pid of Object.keys(PUMP_ZONE)) this.tint(L.ext!.pumps[pid], g.flag('used:' + pid), 'lamp');
    for (const v of VALVE_ORDER) { const o = L.ext!.valves[v]; this.tint(o, g.flag('valves_done')); }
    this.valveSeq = g.flag('valves_done') ? 4 : 0;
    L.ext!.purifier.userData.on = purified;
    const tank = L.ext!.purifier.getObjectByName('tank') as THREE.Mesh | undefined; if (tank) { const m = tank.material as THREE.MeshStandardMaterial; m.emissiveIntensity = purified ? 1.6 : 0.4; }
    this.tint(L.ext!.purifier, purified, 'lamp');
    L.ext!.towerRotor.userData.speed = g.flag('tower_on') ? 7 : 0.4;
    for (const k of ['leak_1', 'leak_2', 'leak_3', 'leak_4']) { const o = L.ext!['leak:' + k]; if (o) { o.userData.sealed = g.flag('used:' + k); this.tint(o, g.flag('used:' + k)); } }
    // ninhos
    for (const n of this.nests) g.scene.remove(n.group);
    this.nests = [];
    for (const id of ['nest_a', 'nest_b', 'nest_c']) {
      const grp = L.ext!.nests[id] as THREE.Object3D; const m = L.markers.get(id)!;
      const dead = g.flag('dead:' + id); grp.visible = !dead;
      if (dead) continue;
      this.nests.push(new Nest(g, id, grp, m.x, m.y, m.z, (n) => this.onNestDead(n)));
    }
    this.nursery = null; this.bossStarted = false; this.suitSaid = false;
    const lir = this.lirIa; if (lir) lir.root.visible = true;
  }
  private tint(o: THREE.Object3D, on: boolean, nameRe = 'led|lamp') {
    const re = new RegExp(nameRe + '|led', 'i');
    o.traverse((c) => {
      const m = c as THREE.Mesh; if (!m.isMesh || !re.test(m.name)) return;
      const mat = m.material as THREE.MeshStandardMaterial; if (!mat.emissive) return;
      if (!m.userData.own) { m.material = mat.clone(); m.userData.own = true; }
      const mm = m.material as THREE.MeshStandardMaterial; const col = on ? 0x6dff4a : 0xff3b2f;
      mm.color.setHex(col); mm.emissive.setHex(col); mm.emissiveIntensity = on ? 2.6 : 1.8;
    });
  }
  private syncVisual(it: Interactable) {
    const o = it.obj; if (!o) return;
    const d = it.data?.type;
    if (it.kind === 'memory') { o.visible = !it.used; return; }
    if (it.hidden) o.visible = it.used || this.g.flag('rev:' + it.id);
    if (d === 'catalyst') o.visible = !it.used;
    if (d === 'suit' || d === 'valvemain' || d === 'valve' || d === 'pump' || d === 'purifier') this.tint(o, it.used);
    if (d === 'valvemain') { const w = o.getObjectByName('wheel'); if (w && it.used) w.rotation.z = Math.PI; }
  }
  canSee(it: Interactable) { return !it.hidden || this.g.flag('rev:' + it.id); }
  restoreDrops() {
    const g = this.g, s = g.state, L = g.level;
    const q = s.quests['3-5'];
    if (q?.state === 'active' && q.stage >= 2 && !s.granted.includes('drop:b03:P25')) g.loot.spawnPart('P25', 'drop:b03:P25', L.bossCenter.clone().add(new THREE.Vector3(0, 0.9, -24)));
    const t = L.interactables.find((i) => i.id === 'tower_console');
    if (t && g.flag('used:tower_console') && !s.granted.includes('drop:tower:P21')) g.loot.spawnPart('P21', 'drop:tower:P21', t.pos.clone().add(new THREE.Vector3(2.2, 0, 1.5)).setY(0));
    const c = L.interactables.find((i) => i.id === 'cache_p13b');
    void c;
  }
  spawnAllowed(sp: SpawnDef): boolean {
    const g = this.g;
    if (sp.group) return false;
    if (g.killedSession.has(sp.id)) return false;
    return true;
  }
  waypoint(key: string): THREE.Vector3 | null | undefined {
    const g = this.g, p = g.player.pos;
    const near = (arr: THREE.Vector3[]) => arr.sort((a, b) => a.distanceTo(p) - b.distanceTo(p))[0] ?? null;
    if (key === 'valve') { const id = VALVE_ORDER[Math.min(3, this.valveSeq)]; return g.level.markers.get(id) ?? null; }
    if (key === 'pump') return near(Object.keys(PUMP_ZONE).filter((k) => !g.flag('used:' + k)).map((k) => g.level.markers.get(k)!));
    if (key === 'nest') return near(this.nests.filter((n) => n.alive).map((n) => n.pos.clone()));
    if (key === 'leak') return near(['leak_1', 'leak_2', 'leak_3', 'leak_4'].filter((k) => !g.flag('used:' + k)).map((k) => g.level.markers.get(k)!));
    if (key === 'drop') { const d = g.loot.drops[0]; return d ? d.pos : null; }
    return undefined;
  }
  extraTargets(): Hurtable[] { return this.nests.filter((n) => n.alive); }

  // ------------------------------------------------------------------ interações
  interact(it: Interactable) {
    const g = this.g, s = g.state, d = it.data?.type as string;
    const use = () => { it.used = true; g.setFlag('used:' + it.id); g.applyInteractVisual(it, true); this.syncVisual(it); };
    const deny = (txt: string) => { g.audio.play('deny'); g.hud.toast(txt, 'warn'); };
    const L = g.level;
    switch (d) {
      case 'suit': {
        if (g.flag('suit_on')) { deny('Você já está com o traje provisório.'); return; }
        g.player.playInteract(1.0); use(); g.setFlag('suit_on');
        g.audio.play('part'); g.audio.play('terminal'); g.fx.burst('electric', it.pos.clone().setY(1.4), 20);
        g.hud.toast('Traje provisório vestido — exposição pela metade', 'loot');
        g.quest({ type: 'interact', id: it.id });
        g.say(LINES3.suit); setTimeout(() => g.say(LINES3.locks, 'locks'), 4200);
        return;
      }
      case 'valvemain': {
        if (questStage(s, '3-1')?.id !== 'valve') { deny(g.flag('canal_dry') ? 'A válvula já está fechada.' : 'Atravesse as comportas primeiro.'); return; }
        g.player.playInteract(1.2); use(); g.setFlag('canal_dry');
        const w = it.obj?.getObjectByName('wheel'); if (w) w.userData.spinT = 1.4;
        g.audio.play('gate'); g.audio.play('servo');
        for (const sp of L.ext!.sprays as THREE.Object3D[]) sp.visible = false;
        for (const z of L.zones!) if (/^canal/.test(z.id)) { z.enabled = false; if (z.mesh) z.mesh.visible = false; }
        for (const k of [1, 2, 3]) L.gates.get('lock_' + k)!.setOpen(true);
        g.quest({ type: 'interact', id: it.id });
        g.say(LINES3.valveMain);
        return;
      }
      case 'liria': {
        const st = questStage(s, '3-2');
        if (st?.id === 'talk') {
          g.player.playInteract(0.8); g.quest({ type: 'interact', id: 'liria' });
          g.say(LINES3.liria2); setTimeout(() => g.say(LINES3.liria3), 4400); setTimeout(() => g.say(LINES3.liria3b), 9200);
          this.lirTalk(10);
        } else if (st?.id === 'report') {
          g.player.playInteract(0.8); g.quest({ type: 'interact', id: 'liria' });
          g.say(LINES3.liria4); setTimeout(() => g.say(LINES3.liria4b), 5200); setTimeout(() => g.say(LINES3.nursery, 'nurseryHint'), 8600);
          this.lirTalk(10);
        } else if (s.bossFlags['B03']) { g.say(LINES3.liriaDecision); this.lirTalk(7); }
        else if (s.quests['3-4']?.state === 'complete' || s.quests['3-3']?.state === 'complete') { g.say(LINES3.purifier); this.lirTalk(5); }
        else if (s.quests['3-2']?.state === 'complete') { g.say(LINES3.nestsDone); this.lirTalk(5); }
        else { g.say(LINES3.liria1); this.lirTalk(4); }
        if (s.quests['S05']?.state === 'active' && !g.flag('seen:leaksLine')) { g.setFlag('seen:leaksLine'); setTimeout(() => g.say(LINES3.leaks), 5400); }
        return;
      }
      case 'valve': {
        if (questStage(s, '3-2')?.id !== 'valves') { deny(g.flag('valves_done') ? 'Esta válvula já está aberta.' : 'Fale com LÍRIA primeiro.'); return; }
        if (it.used) { deny('Esta válvula já foi girada.'); return; }
        g.player.playInteract(0.9);
        const w = it.obj?.getObjectByName('wheel'); if (w) w.userData.spinT = 1.0;
        g.audio.play('servo');
        if (VALVE_ORDER[this.valveSeq] === it.id) {
          it.used = true; g.setFlag('used:' + it.id); this.tint(it.obj!, true); this.valveSeq++;
          g.audio.play('terminal'); g.fx.burst('electric', it.pos.clone().setY(1.5), 14);
          if (this.valveSeq < 4) { g.hud.toast(`Válvulas na ordem: ${this.valveSeq}/4`, 'quest'); g.say(LINES3.valveOk, 'valveOk'); }
          else {
            g.setFlag('valves_done');
            for (const id of VALVE_ORDER) g.quest({ type: 'interact', id });
            g.audio.play('gate'); g.hud.toast('Irrigação restaurada! Agora as bombas.', 'quest');
          }
        } else {
          this.valveSeq = 0; this.seqShow = 0;
          for (const id of VALVE_ORDER) { const v = L.interactables.find((x) => x.id === id)!; v.used = false; s.flags['used:' + id] = false; this.tint(v.obj!, false); }
          g.audio.play('deny'); g.hud.toast('Ordem errada — as válvulas travaram', 'warn'); g.say(LINES3.valveBad, 'valveBad');
          g.fx.burst('smoke', it.pos.clone().setY(1.2), 8);
        }
        return;
      }
      case 'pump': {
        if (questStage(s, '3-2')?.id !== 'pumps') { deny(g.flag('used:' + it.id) ? 'Bomba já religada.' : 'Sem pressão — restaure a irrigação (válvulas) primeiro.'); return; }
        g.player.playInteract(1.0); use();
        const z = L.zones!.find((q) => q.id === PUMP_ZONE[it.id])!; z.enabled = false; if (z.mesh) z.mesh.visible = false;
        it.obj!.userData.speed = 9; this.tint(it.obj!, true, 'lamp');
        g.audio.play('zap'); g.audio.play('servo'); g.fx.burst('electric', it.pos.clone().setY(2.4), 22);
        g.quest({ type: 'interact', id: it.id });
        const n = countProgress(s, '3-2', 'pumps');
        if (n > 0 && n < 3) { g.hud.toast(`Bombas religadas: ${n}/3`, 'quest'); g.say(LINES3.pumpOk, 'pumpOk'); }
        return;
      }
      case 'nursery': {
        if (s.quests['S06']?.state !== 'active' || questStage(s, 'S06')?.id !== 'start') { deny(s.quests['S06']?.state === 'complete' ? 'As mudas já estão a salvo.' : 'Aceite a tarefa com LÍRIA primeiro.'); return; }
        if (this.nursery) return;
        g.player.playInteract(1.0);
        this.nursery = { t: 0, wave: new Set(), said: false };
        g.quest({ type: 'interact', id: it.id });
        g.audio.play('terminal'); g.audio.setMusic('combat');
        g.hud.banner('VIVEIRO ATIVO', 'Defenda o controlador por 40 s', 2600);
        g.say(LINES3.nursery);
        return;
      }
      case 'leak': {
        if (s.quests['S05']?.state !== 'active') { deny('Sem selante — conclua a válvula-mestra para liberar a tarefa de LÍRIA.'); return; }
        g.player.playInteract(0.9); use();
        const o = L.ext!['leak:' + it.data.leak] as THREE.Object3D | undefined; if (o) { o.userData.sealed = true; this.tint(o, true); }
        g.audio.play('terminal'); g.fx.burst('smoke', it.pos.clone().setY(it.pos.y + 0.6), 14);
        g.quest({ type: 'interact', id: it.id });
        const n = countProgress(s, 'S05', 'leaks');
        if (n > 0 && n < 4) g.hud.toast(`Vazamentos selados: ${n}/4`, 'quest');
        g.say(LINES3.leak, 'leakOk');
        return;
      }
      case 'catalyst': {
        if (questStage(s, '3-4')?.id !== 'catalyst') { deny('Entre no Jardim e siga a missão primeiro.'); return; }
        g.player.playInteract(1.0); use(); g.setFlag('cat_got');
        g.audio.play('part'); g.fx.burst('electric', it.pos.clone().setY(it.pos.y + 0.6), 26);
        g.quest({ type: 'interact', id: it.id });
        g.say(LINES3.catalyst);
        return;
      }
      case 'purifier': {
        if (questStage(s, '3-4')?.id !== 'purifier') { deny(g.flag('purified') ? 'O purificador já está ativo.' : 'Falta o catalisador de isolamento.'); return; }
        g.player.playInteract(1.2); use(); g.setFlag('purified');
        L.ext!.purifier.userData.on = true; this.tint(L.ext!.purifier, true, 'lamp');
        for (const z of L.zones!) if (z.id === 'lago_w' || z.id === 'lago_e' || z.id === 'spore_w') { z.enabled = false; if (z.mesh) z.mesh.visible = false; }
        if (L.ext!.sporeMesh) L.ext!.sporeMesh.visible = false;
        L.gates.get('gate_arena3')!.setOpen(true); g.audio.play('gate'); g.audio.play('terminal');
        g.quest({ type: 'interact', id: it.id });
        g.say(LINES3.purifier); setTimeout(() => g.say(LINES3.arenaGate, 'arenaGate'), 4600);
        return;
      }
      case 'tower': {
        if (questStage(s, '3-5')?.id !== 'tower') { deny(g.flag('used:tower_console') ? 'Propulsores já ativados.' : 'Vença a Matriarca e equipe a Carcaça ÂMBAR primeiro.'); return; }
        g.player.playInteract(1.2); use(); g.setFlag('tower_on');
        L.ext!.towerRotor.userData.speed = 7;
        g.audio.play('zap'); g.audio.play('gate'); g.fx.burst('electric', it.pos.clone().setY(1.6), 30); g.shake(0.4);
        g.quest({ type: 'interact', id: it.id });
        g.loot.spawnPart('P21', 'drop:tower:P21', it.pos.clone().add(new THREE.Vector3(2.2, 0, 1.5)).setY(0));
        return;
      }
    }
  }
  private lirTalk(sec: number) { const a = this.lirIa?.anim; if (!a) return; a.play('talk', { loop: true, fade: 0.2 }); setTimeout(() => this.lirIa?.anim.play('idle', { loop: true, fade: 0.3 }), sec * 1000); }

  // ------------------------------------------------------------------ eventos de missão / gatilhos
  onStageDone(q: string, st: string) {
    const g = this.g;
    if (q === '3-1' && st === 'locks') { g.setFlag('locks_done'); for (let i = 1; i <= 3; i++) g.level.gates.get('lock_' + i)!.setOpen(true); g.say(LINES3.lockDone); }
    if (q === '3-2' && st === 'enter') g.say(LINES3.greenhouse, 'greenhouse');
    if (q === '3-3' && st === 'enter') { g.say(LINES3.roots, 'roots'); }
    if (q === '3-3' && st === 'nests') { g.hud.toast('Os três ninhos caíram', 'quest'); g.say(LINES3.nestsDone); }
    if (q === '3-4' && st === 'enter') g.say(LINES3.garden, 'garden');
    if (q === '3-5' && st === 'boss') { g.say(LINES3.bossDown); setTimeout(() => g.say(LINES3.liriaDecision), 4600); }
    if (q === '3-5' && st === 'loot') g.say(LINES3.amber, 'amber');
    if (q === '3-5' && st === 'equip') { g.say(LINES3.tower, 'tower'); g.hud.toast('Siga ao norte: console da torre', 'quest'); }
    if (q === '3-5' && st === 'loot2') g.say(LINES3.vento, 'vento');
    if (q === '3-5' && st === 'equip2') g.hud.toast('Segundo pulo: aperte Espaço de novo no ar • segure na descida para planar', 'info');
  }
  onQuestDone(q: string) {
    const g = this.g;
    if (q === '3-5') setTimeout(() => this.showEnding(), 2600);
    if (q === '3-1') g.hud.toast('Nova tarefa: Vazamentos Menores', 'quest');
    if (q === 'S06') g.say(LINES3.nurseryDone);
  }
  onTrigger(id: string) {
    const g = this.g;
    if (id === 'r_greenhouse') g.say(LINES3.greenhouse, 'greenhouse');
    if (id === 'r_roots') g.say(LINES3.roots, 'roots');
    if (id === 'r_garden') g.say(LINES3.garden, 'garden');
    if (id === 'r_arena35') g.say(LINES3.arenaGate, 'arenaGate');
  }
  onSector(id: string) {
    const g = this.g;
    if (id === 'B') g.say(LINES3.greenhouse, 'greenhouse');
    if (id === 'D') g.say(LINES3.garden, 'garden');
  }
  private onNestDead(n: Nest) {
    const g = this.g;
    g.setFlag('dead:' + n.id);
    g.quest({ type: 'interact', id: n.id });
    g.loot.spawnOrbs(n.pos.clone().setY(n.pos.y + 1), 60);
    g.grantXp(40);
    const left = this.nests.filter((x) => x.alive).length;
    if (left) { g.hud.toast(`Ninhos restantes: ${left}`, 'quest'); g.say(LINES3.nestDown, 'nestDown'); }
    for (const e of g.enemies) if (e.alive && e.spawn.group === 'nest:' + n.id) e.receiveHit({ amount: 999, crit: false, stagger: 99, dir: new THREE.Vector3(0, 0, 1), heavy: true, from: e.pos.clone(), attackId: 'x' });
  }

  // ------------------------------------------------------------------ laço
  update(dt: number) {
    const g = this.g, L = g.level, P = g.player, p = P.pos;
    g.ep2.tickEcho(dt);
    // comportas temporizadas (até o jogador cruzar)
    if (!g.flag('locks_done') && !g.flag('canal_dry')) {
      this.cycT += dt;
      for (let i = 0; i < 3; i++) {
        const gt = L.gates.get('lock_' + (i + 1))!;
        const want = ((this.cycT + OFFS[i]) % CYCLE) < OPEN_FOR;
        const under = Math.abs(p.z - gt.z) < 2.0 && Math.abs(p.x - gt.x) < 9.4 && p.y < 5;
        const open = want || (under && this.lockState[i]);
        if (open !== this.lockState[i]) { this.lockState[i] = open; gt.setOpen(open); if (Math.abs(p.z - gt.z) < 30) g.audio.play('gate', 0.35); }
      }
    }
    // sequência no monólito: pisca em ordem enquanto o puzzle está ativo
    const mono = L.ext!.monolith as THREE.Object3D;
    const puzzle = questStage(g.state, '3-2')?.id === 'valves';
    this.seqShow += dt;
    for (let i = 0; i < 4; i++) {
      const lamp = mono.getObjectByName('seq' + i) as THREE.Mesh; const m = lamp.material as THREE.MeshStandardMaterial;
      let I = 0.5;
      if (g.flag('valves_done')) I = 3 + Math.sin(g.time * 3 + i) * 0.5;
      else if (puzzle) { const t = this.seqShow % 8; I = t < 4.8 && Math.floor(t / 1.2) === i ? 5 : (this.valveSeq > i ? 2.6 : 0.35); }
      m.emissiveIntensity = I;
    }
    // LÍRIA olha para o jogador
    const lir = this.lirIa;
    if (lir) {
      const d = Math.hypot(lir.root.position.x - p.x, lir.root.position.z - p.z);
      if (d < 16) { const target = Math.atan2(p.x - lir.root.position.x, p.z - lir.root.position.z); let dh = target - lir.root.rotation.y; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); lir.root.rotation.y += dh * Math.min(1, dt * 3); }
      lir.anim.update(dt);
    }
    // ninhos: vespas surgem enquanto houver ninho de pé perto do jogador
    for (const n of this.nests) {
      n.update(dt);
      if (!n.alive) continue;
      const dist = Math.hypot(n.pos.x - p.x, n.pos.z - p.z);
      if (dist > 42) continue;
      g.say(LINES3.nest, 'nest');
      n.spawnT -= dt;
      const mine = g.enemies.filter((e) => e.alive && e.spawn.group === 'nest:' + n.id).length;
      if (n.spawnT <= 0) {
        n.spawnT = 9;
        if (mine < 2 && g.enemies.filter((e) => e.alive).length < 9) {
          const a = Math.random() * 6.28;
          const sp = { id: `nw_${this.nestSpawnN++}`, def: 'E15', x: n.pos.x + Math.cos(a) * 1.8, z: n.pos.z + Math.sin(a) * 1.8, sector: 'C', group: 'nest:' + n.id, noCall: true } as SpawnDef;
          g.spawnEnemy(sp, true); g.fx.burst('smoke', new THREE.Vector3(sp.x, n.pos.y + 1.6, sp.z), 6);
        }
      }
    }
    // viveiro (defesa)
    if (this.nursery) this.updateNursery(dt);
    // falas de primeiro contato
    for (const e of g.enemies) {
      if (!e.alive || e.pos.distanceTo(p) > 20) continue;
      if (e.def.id === 'E11') g.say(LINES3.leech, 'leech');
      else if (e.def.id === 'E12') g.say(LINES3.lancer, 'lancer');
      else if (e.def.id === 'E13') g.say(LINES3.root, 'rootE');
      else if (e.def.id === 'E14') g.say(LINES3.guard, 'guardE');
      else if (e.def.id === 'E15') g.say(LINES3.wasp, 'wasp');
    }
    if (!g.flag('suit_on') && !this.suitSaid && p.z > 20 && p.z < 60) { this.suitSaid = true; g.say(LINES3.noSuit, 'noSuit'); }
    // salto duplo: dica ao chegar à torre
    if (Math.abs(p.x - X(0)) < 7 && p.z > 650 && p.z < 656 && !g.stats.abilities.has('doubleJump') && g.flag('tower_on')) g.say(LINES3.noDouble, 'noDouble');
    if (Math.abs(p.x - X(0)) < 7 && p.z > 648 && p.z < 656 && g.stats.abilities.has('doubleJump') && !g.flag('seen:topHint')) { g.setFlag('seen:topHint'); g.hud.toast('Pule, e pule de novo no ar para subir os degraus da torre', 'info'); }
    if (p.y > 4.2 && p.z > 664 && !g.flag('seen:top')) { g.setFlag('seen:top'); g.say(LINES3.top); }
    // chefe
    const b = g.boss as Boss3 | null;
    if (b) {
      const c = L.bossCenter;
      if (!g.bossFight && !g.state.bossFlags['B03'] && questStage(g.state, '3-5')?.id === 'boss' && Math.hypot(p.x - c.x, p.z - c.z) < 36 && p.z > 566.5) this.startBossFight();
      const left = b.tanks.filter((x) => x.alive).length;
      if (b.alive && this.lastTanks && left < this.lastTanks && left === 0) g.say(LINES3.filterDown);
      this.lastTanks = left;
    }
  }
  private updateNursery(dt: number) {
    const g = this.g, L = g.level, u = this.nursery!;
    const ctl = L.interactables.find((i) => i.id === 'nursery_ctrl')!;
    const near = Math.hypot(ctl.pos.x - g.player.pos.x, ctl.pos.z - g.player.pos.z) < 26;
    if (near) u.t += dt;
    for (const [grp, at] of Object.entries(NURSERY_WAVE)) {
      if (u.t >= at && !u.wave.has(grp)) {
        u.wave.add(grp);
        for (const sp of L.spawns.filter((x) => x.group === grp)) g.spawnEnemy(sp, true);
        if (grp !== 'nur_w1') { g.audio.play('alert', 0.8); g.hud.toast(`Onda ${grp.slice(-1)} no viveiro!`, 'warn'); g.say(LINES3.nurseryHit, 'nurseryHit'); }
      }
    }
    const alive = g.enemies.filter((e) => e.alive && e.spawn.group?.startsWith('nur_')).length;
    const orb = ctl.obj?.getObjectByName('led') as THREE.Mesh | undefined;
    if (orb) { const m = orb.material as THREE.MeshStandardMaterial; m.emissiveIntensity = 1.6 + Math.sin(g.time * 8) * 1.2; }
    if (!near && !u.said) { u.said = true; g.hud.toast('Fique perto do controlador — o relógio pausa', 'warn'); }
    if (near) u.said = false;
    if (u.t >= NURSERY_DUR && alive === 0) {
      this.nursery = null;
      g.audio.play('terminal'); g.audio.play('gate'); g.audio.setMusic('greenhouse');
      g.hud.banner('VIVEIRO A SALVO', 'As mudas vão viver', 2600);
      g.quest({ type: 'reach', id: 'nursery_done' });
      g.setFlag('used:nursery_ctrl');
    }
  }
  /** morte do jogador: reinicia desafios em andamento */
  onRespawn() {
    const g = this.g;
    this.nursery = null; this.cycT = 0; this.bossStarted = false;
    g.hazards.reset();
    for (const e of g.enemies.filter((x) => x.spawn.group?.startsWith('nur_') || x.spawn.group?.startsWith('nest:'))) g.scene.remove(e.root);
    g.enemies = g.enemies.filter((x) => !x.spawn.group?.startsWith('nur_') && !x.spawn.group?.startsWith('nest:'));
    if (g.flag('used:nursery_ctrl') && g.state.quests['S06']?.state !== 'complete') { g.setFlag('used:nursery_ctrl', false); const it = g.level.interactables.find((i) => i.id === 'nursery_ctrl'); if (it) it.used = false; }
    for (const t of g.level.triggers) t.inside = false;
  }
  onCall(_p: { id: string; x: number; z: number }) { /* o Pântano não tem sirenes de reforço */ }

  // ------------------------------------------------------------------ chefe
  setupBoss() {
    const g = this.g, L = g.level;
    if (g.boss) { g.boss.dispose(); g.boss = null; }
    g.bossFight = false; this.lastTanks = 0;
    g.hazards.clearTemp();
    L.gates.get('gate_arena3')?.setOpen(g.flag('purified'), true);
    L.gates.get('gate_exit3')?.setOpen(!!g.state.bossFlags['B03'], true);
    if (g.state.bossFlags['B03']) return;
    const b = new Boss3(g, g.assets, L.bossCenter, L.arenaRadius);
    b.onPhase = (ph) => {
      g.audio.setMusic(ph === 2 ? 'matriarch2' : 'matriarch3');
      if (ph === 2) { g.say(LINES3.matriarch2); g.hud.banner('FASE 2', 'ESPOROS — quebre os tanques', 2200); }
      else { g.say(LINES3.matriarch3); setTimeout(() => g.say(LINES3.matriarch3b), 2800); g.hud.banner('FASE 3', 'QUEBRA — ela salta!', 2200); }
    };
    b.onSpawnAdds = () => { [-1, 1].forEach((s, i) => g.spawnEnemy({ id: 'boss_add' + b.phase + i, def: 'E15', x: L.bossCenter.x + s * 10, z: L.bossCenter.z - 10 + i * 4, sector: 'E', group: 'boss_adds', noCall: true } as SpawnDef, true)); };
    b.onDefeated = () => this.onBossDefeated();
    g.boss = b;
  }
  startBossFight() {
    const g = this.g, L = g.level, b = g.boss as Boss3 | null;
    if (!b || g.bossFight || g.state.bossFlags['B03']) return;
    g.bossFight = true;
    L.gates.get('gate_arena3')!.setOpen(false); g.audio.play('gate');
    b.startIntro(); g.audio.setMusic('matriarch1');
    g.hud.banner('MATRIARCA CORROSIVA', 'Coração do Pântano', 3000);
    const retry = g.flag('seen:b03intro'); g.setFlag('seen:b03intro');
    if (!retry) { g.say(LINES3.matriarchIntro); g.say(LINES3.matriarchTip); }
    const c = L.bossCenter;
    g.cam.override = { pos: new THREE.Vector3(c.x + 6, 5.4, c.z - 27), look: new THREE.Vector3(b.pos.x, 3, b.pos.z), blend: 0 };
    g.cinematic = retry ? 1.0 : 2.8;
  }
  onBossDefeated() {
    const g = this.g, L = g.level, b = g.boss!;
    g.state.bossFlags['B03'] = true;
    g.events.emit('BOSS_DEFEATED', { bossId: 'B03' });
    g.bossFight = false;
    g.grantXp(900);
    const bp = b.pos.clone();
    g.loot.spawnOrbs(bp.clone().setY(1), 420);
    g.loot.spawnOrbs(bp.clone().setY(1), 5, 'alloy');
    g.loot.spawnOrbs(bp.clone().setY(1), 3, 'cells');
    for (const e of g.enemies) if (e.spawn.group === 'boss_adds' && e.alive) e.receiveHit({ amount: 999, crit: false, stagger: 99, dir: new THREE.Vector3(0, 0, 1), heavy: true, from: e.pos.clone(), attackId: 'x' });
    g.quest({ type: 'boss', id: 'B03' });
    g.hud.banner('AMEAÇA NEUTRALIZADA', 'MATRIARCA CORROSIVA', 3200);
    const arena = L.zones!.find((z) => z.id === 'arena'); if (arena) { arena.enabled = false; if (arena.mesh) arena.mesh.visible = false; }
    setTimeout(() => {
      g.hazards.clearTemp();
      g.loot.spawnPart('P25', 'drop:b03:P25', new THREE.Vector3(L.bossCenter.x, 0.9, L.bossCenter.z - 24));
      L.gates.get('gate_exit3')!.setOpen(true); L.gates.get('gate_arena3')!.setOpen(true);
      g.audio.setMusic('victory'); g.saveTo('auto');
    }, 2200);
  }
  resetBoss() {
    const g = this.g;
    for (const e of g.enemies.filter((x) => x.spawn.group === 'boss_adds')) g.scene.remove(e.root);
    g.enemies = g.enemies.filter((x) => x.spawn.group !== 'boss_adds');
    this.setupBoss();
  }

  // ------------------------------------------------------------------ final do episódio
  showEnding() {
    const g = this.g;
    if (g.mode === 'ending') return;
    g.mode = 'ending'; document.exitPointerLock?.();
    g.hud.setVisible(false); g.touch.show(false);
    const s = g.state;
    const mem = Object.keys(MEMORIES).filter((k) => s.collectibles.includes('mem:' + k)).length;
    const stats = `<span>Tempo <b>${fmtTime(s.playtimeSeconds)}</b></span><span>Nível <b>${s.player.level}</b></span><span>Peças <b>${s.inventory.parts.length}</b></span><span>Memórias <b>${mem}/${Object.keys(MEMORIES).length}</b></span>`;
    g.setFlag('ep3_done');
    g.audio.setMusic('victory');
    g.screens.ending(ENDING3.lines, ENDING3.title, ENDING3.next, stats, () => g.resume());
    g.saveTo('auto');
  }
}
