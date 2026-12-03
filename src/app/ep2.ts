// Episódio 2 — "Cidade Morta": regras do mundo 2 (eco, disjuntores, trem, upload, Sentinela) e troca de mundo.
// O Mundo 2 é construído na mesma cena/física, deslocado em X (W2_OFF); aqui só alternamos luz/névoa/céu e o `level` ativo.
import * as THREE from 'three';
import type { Game } from './game';
import { buildW02, W2_OFF } from '../world/level-w02';
import type { Interactable, SpawnDef } from '../world/level-w01';
import { LINES2, ENDING2, MEMORIES } from '../content/story';
import { questStage, countProgress } from '../progression/quests';
import { Boss2 } from '../ai/boss2';
import { fmtTime } from './game';

const ECHO_DUR = 8, ECHO_CD = 10, ECHO_RANGE = 32, ECHO_COST = 12;
const ARC_CD = 5, ARC_COST = 30, ARC_RADIUS = 7.5;
const UPLOAD_DUR = 42;
const DOOR_T_OPEN = 14;
const X = (x: number) => x + W2_OFF;
const WAVE_AT: Record<string, number> = { upload_w1: 0.8, upload_w2: 14, upload_w3: 28 };

export class Ep2 {
  echoT = 0; echoCd = 0;
  private doorT = 0; private doorHold = false;
  private ambush = false;
  upload: { t: number; wave: Set<string>; pct: number; said: boolean } | null = null;
  private lastGens = 0;
  private rfN = 0; private rfCd = 0;
  private reinfSaid = false;

  constructor(private g: Game) {}

  get active() { return this.g.world === 2; }

  // ------------------------------------------------------------------ troca de mundo
  setWorld(n: 1 | 2 | 3) {
    const g = this.g;
    if (n === 2 && !g.levels[2]) {
      const prof = g.renderer.profile;
      g.levels[2] = buildW02(g.scene, g.physics, { propDensity: prof.propDensity, shadows: prof.shadows, shadowSize: prof.shadowSize, drawDistance: prof.drawDistance });
      for (const l of g.levels[2]!.lights) l.visible = false;
    }
    if (n === 3) g.ep3.ensureBuilt();
    g.world = n; g.level = g.levels[n]!;
    for (const k of [1, 2, 3] as const) {
      const L = g.levels[k]; if (!L) continue;
      const on = k === n;
      L.sun.visible = on; L.hemi.visible = on; for (const l of L.lights) l.visible = on;
      const sky = g.scene.getObjectByName(k === 1 ? 'sky' : k === 2 ? 'sky2' : 'sky3'); if (sky) sky.visible = on;
    }
    g.hazards.active = n === 3;
    if (n === 3) g.hazards.setStatic(g.level.zones ?? []); else { g.hazards.setStatic([]); g.hazards.reset(); }
    const f = g.level.fog!;
    g.scene.fog = new THREE.Fog(f.color, f.near, f.far);
    g.scene.background = new THREE.Color(f.color);
  }

  /** saves antigos: missão-ponte e atalhos para o Episódio 2 */
  migrate() {
    const s = this.g.state;
    if (s.quests['1-5']?.state === 'complete' && !s.quests['1-6'] && !s.quests['2-1']) s.quests['1-6'] = { state: 'active', stage: 0 };
  }

  /** o jogador cruzou a saída do Ferro-Velho: troca para a Cidade Morta (com fade) */
  begin() {
    const g = this.g;
    if (g.world === 2 || g.mode !== 'play' || g.flag('world2')) return;
    g.mode = 'menu';
    const fade = document.createElement('div');
    fade.style.cssText = 'position:fixed;inset:0;background:#05080c;opacity:0;transition:opacity .9s;z-index:50;pointer-events:none;color:#9fd8ff;display:grid;place-items:center;font:700 1.6rem system-ui;letter-spacing:.3em';
    fade.textContent = 'CIDADE MORTA';
    document.body.appendChild(fade);
    requestAnimationFrame(() => (fade.style.opacity = '1'));
    setTimeout(() => {
      g.setFlag('world2');
      g.state.checkpointId = 'term_w2a';
      g.state.player.hp = g.stats.hpMax; g.state.player.energy = g.stats.enMax;
      g.startFromState(g.state);
      g.hud.banner('CIDADE MORTA', 'Episódio 2 — Avenida Vazia', 3600);
      g.say(LINES2.arrive); g.say(LINES2.arrive2);
      g.saveTo('auto');
      fade.style.opacity = '0';
      setTimeout(() => fade.remove(), 1000);
    }, 1000);
  }

  // ------------------------------------------------------------------ estado do mundo
  /** aplica o estado salvo aos objetos do Mundo 2 */
  applyFlags() {
    const g = this.g, L = g.level, s = g.state;
    const trainOn = g.flag('train_on');
    L.gates.get('door_t')?.setOpen(false, true);
    L.gates.get('gate_tunnel')?.setOpen(trainOn || s.quests['2-2']?.state === 'complete', true);
    L.gates.get('gate_sentinel')?.setOpen(true, true);
    L.gates.get('gate_exit')?.setOpen(!!s.bossFlags['B02'], true);
    const train = g.scene.getObjectByName('train'); if (train) train.userData.on = trainOn;
    for (const it of L.interactables) {
      it.used = g.flag('used:' + it.id) || ((it.kind === 'memory') && s.collectibles.includes(it.id));
      g.applyInteractVisual(it, false);
      this.syncVisual(it);
    }
    this.doorT = 0; this.doorHold = false; this.ambush = false; this.upload = null; this.echoT = 0; this.echoCd = 0;
    this.setBar(g.flag('upload_done') ? 1 : 0);
  }
  private revealed(it: Interactable) { return !it.hidden || this.g.flag('rev:' + it.id); }
  syncVisual(it: Interactable) {
    const o = it.obj; if (!o) return;
    if (it.kind === 'memory') { o.visible = !it.used; return; }
    if (it.hidden) o.visible = it.used || this.revealed(it);
    if (it.data?.type === 'breaker' || it.data?.type === 'signal') this.tint(o, it.used);
  }
  private tint(o: THREE.Object3D, on: boolean) {
    o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh || !/led|lamp|core|light|orb/i.test(m.name)) return; const mat = m.material as THREE.MeshStandardMaterial; if (!mat.emissive) return; if (!m.userData.own) { m.material = mat.clone(); m.userData.own = true; } const mm = m.material as THREE.MeshStandardMaterial; mm.color.setHex(on ? 0x40ff7a : 0xff3b2f); mm.emissive.setHex(on ? 0x40ff7a : 0xff3b2f); });
  }
  private setBar(k: number) {
    const bar = this.g.scene.getObjectByName('upBar'); if (!bar) return;
    bar.scale.x = Math.max(0.001, k); bar.position.x = X(0) - 1.2 * (1 - k);
  }
  canSee(it: Interactable) {
    if (it.data?.type === 'signal') return this.g.state.quests['S03']?.state === 'active' && this.revealed(it);
    return this.revealed(it);
  }
  restoreDrops() {
    const g = this.g, s = g.state, L = g.level;
    const q = (id: string) => s.quests[id];
    const t = L.interactables.find((i) => i.id === 'term_transit');
    if (q('2-1')?.state === 'active' && q('2-1')!.stage >= 2 && t && !s.granted.includes('drop:t:P04')) g.loot.spawnPart('P04', 'drop:t:P04', t.pos.clone().add(new THREE.Vector3(-1.2, 0, 3.0)));
    const m = L.interactables.find((i) => i.id === 'track_module');
    if (q('2-3')?.state === 'active' && q('2-3')!.stage >= 3 && m && !s.granted.includes('drop:m:P09')) g.loot.spawnPart('P09', 'drop:m:P09', m.pos.clone().add(new THREE.Vector3(1.4, 0, 0)));
    if (q('2-5')?.state === 'active' && q('2-5')!.stage >= 2 && !s.granted.includes('drop:b02:P19')) g.loot.spawnPart('P19', 'drop:b02:P19', L.bossCenter.clone().add(new THREE.Vector3(0, 0, -3)));
    const a = L.interactables.find((i) => i.id === 'old_antenna');
    if (a && g.flag('used:old_antenna') && !s.granted.includes('drop:s03:P20')) g.loot.spawnPart('P20', 'drop:s03:P20', a.pos.clone().add(new THREE.Vector3(1.6, 0, 0)));
    for (const [id, item] of [['cache_p13', 'P13'], ['cache_p14', 'P14']]) {
      const it = L.interactables.find((i) => i.id === id);
      if (it && g.flag('used:' + id) && !s.granted.includes(`cache:${id}:${item}`)) g.loot.spawnPart(item, `cache:${id}:${item}`, it.pos.clone().add(new THREE.Vector3(-1, 0, -1.3)));
    }
  }
  spawnAllowed(sp: SpawnDef): boolean {
    const g = this.g;
    if (sp.group) return false;
    if (sp.questTag && g.flag('killed:' + sp.id)) return false;
    if (g.killedSession.has(sp.id)) return false;
    return true;
  }
  waypoint(key: string): THREE.Vector3 | null | undefined {
    const g = this.g, p = g.player.pos;
    const nearest = (pred: (i: Interactable) => boolean) => g.level.interactables.filter(pred).sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p))[0]?.pos ?? null;
    if (key === 'brk') return nearest((i) => i.data?.type === 'breaker' && !i.used);
    if (key === 'signal') return nearest((i) => i.data?.type === 'signal' && !i.used);
    if (key === 'guard_q') return g.enemies.find((e) => e.spawn.questTag === 'guard_q' && e.alive)?.pos ?? g.level.markers.get('r_block') ?? null;
    return undefined;
  }

  // ------------------------------------------------------------------ módulos do jogador
  echo() {
    const g = this.g;
    if (!g.stats.abilities.has('echo')) { g.say(LINES2.noEcho, 'noEcho'); g.audio.play('deny'); return; }
    if (this.echoCd > 0 || this.echoT > 0) { g.audio.play('deny'); return; }
    if (g.player.en < ECHO_COST) { g.hud.toast('Energia insuficiente', 'warn'); g.audio.play('deny'); return; }
    g.player.en -= ECHO_COST;
    this.echoT = ECHO_DUR; this.echoCd = ECHO_DUR + ECHO_CD;
    const p = g.player.pos;
    g.tele.circle(p.x, p.z, ECHO_RANGE * 0.5, 1.4, 0x39f0ff, true);
    g.fx.burst('electric', g.player.center(), 18);
    g.audio.play('terminal'); g.audio.play('zap', 0.5);
    g.hud.toast('ECHO ativo — varrendo sinais escondidos', 'info');
  }
  /** Bobina de Arco (P09): descarga em área que atordoa */
  arc() {
    const g = this.g, P = g.player;
    if (P.abilityCd > 0) { g.audio.play('deny'); return; }
    if (P.en < ARC_COST) { g.hud.toast('Energia insuficiente', 'warn'); g.audio.play('deny'); return; }
    P.en -= ARC_COST; P.abilityCd = ARC_CD;
    const c = P.center();
    g.audio.play('zap'); g.audio.play('crit', 0.6); g.shake(0.35);
    g.tele.circle(P.pos.x, P.pos.z, ARC_RADIUS, 0.5, 0x7ff6ff, true);
    g.fx.burst('electric', c, 36);
    let n = 0;
    for (const t of g.targets()) {
      if (!t.alive) continue;
      const dx = t.pos.x - P.pos.x, dz = t.pos.z - P.pos.z;
      if (Math.hypot(dx, dz) - t.radius > ARC_RADIUS || Math.abs(t.pos.y - P.pos.y) > 4) continue;
      const dir = new THREE.Vector3(dx, 0, dz); if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize();
      t.receiveHit({ amount: Math.round(g.stats.attack * 1.4), crit: false, stagger: 55, dir, heavy: true, from: P.pos.clone(), attackId: 'arc' });
      g.fx.bolt(c, t.lockPoint(new THREE.Vector3()), 0x7ff6ff);
      n++;
    }
    if (n) g.hitstop(0.06);
  }

  // ------------------------------------------------------------------ interações
  interact(it: Interactable) {
    const g = this.g, s = g.state, d = it.data?.type as string;
    const use = () => { it.used = true; g.setFlag('used:' + it.id); g.applyInteractVisual(it, true); this.syncVisual(it); };
    const deny = (txt: string) => { g.audio.play('deny'); g.hud.toast(txt, 'warn'); };
    switch (d) {
      case 'signal': {
        if (s.quests['S03']?.state !== 'active') { deny('Sinal fraco — sem receptor ativo.'); return; }
        g.player.playInteract(0.8); use();
        g.audio.play('terminal'); g.fx.burst('electric', it.pos.clone().setY(it.pos.y + 1.6), 24);
        g.quest({ type: 'interact', id: it.id });
        const n = countProgress(s, 'S03', 'signals');
        if (n > 0 && n < 3) { g.hud.toast(`Transmissores sintonizados: ${n}/3`, 'quest'); g.say(LINES2.signal); }
        return;
      }
      case 'breaker': {
        if (questStage(s, '2-2')?.id !== 'breakers') { deny('Sem energia na linha — entre na estação.'); return; }
        g.player.playInteract(0.9); use();
        g.audio.play('zap'); g.audio.play('terminal'); g.fx.burst('electric', it.pos.clone(), 24);
        g.quest({ type: 'interact', id: it.id });
        const n = countProgress(s, '2-2', 'breakers');
        if (n > 0 && n < 3) { g.hud.toast(`Disjuntores ligados: ${n}/3`, 'quest'); g.say(LINES2.breaker); }
        return;
      }
      case 'button': {
        if (questStage(s, '2-2')?.id !== 'breakers') { deny('Sem energia.'); return; }
        g.player.playInteract(0.6);
        this.doorT = DOOR_T_OPEN; g.level.gates.get('door_t')!.setOpen(true); g.audio.play('gate');
        g.hud.toast(`Porta aberta por ${DOOR_T_OPEN} s — corra!`, 'quest'); g.say(LINES2.tdoor, 'tdoor');
        return;
      }
      case 'train': {
        if (questStage(s, '2-2')?.id !== 'train') { deny(`Faltam disjuntores: ${countProgress(s, '2-2', 'breakers')}/3`); return; }
        if (this.ambush) return;
        g.player.playInteract(1.0);
        this.ambush = true;
        g.audio.play('alert'); g.audio.setMusic('combat'); g.say(LINES2.trainAmb);
        g.hud.banner('EMBOSCADA', 'Plataforma cercada', 2200);
        for (const sp of g.level.spawns.filter((x) => x.group === 'ambush_train')) g.spawnEnemy(sp, true);
        return;
      }
      case 'module': {
        if (questStage(s, '2-3')?.id !== 'module') { deny('Chegue ao topo da torre primeiro.'); return; }
        g.player.playInteract(1.0); use();
        g.audio.play('part'); g.fx.burst('electric', it.pos.clone(), 28);
        g.quest({ type: 'interact', id: it.id });
        g.loot.spawnPart('P09', 'drop:m:P09', it.pos.clone().add(new THREE.Vector3(1.4, 0, 0)));
        g.say(LINES2.module);
        return;
      }
      case 'archive': {
        if (questStage(s, '2-4')?.id !== 'access') { deny(g.flag('upload_done') ? 'Upload já concluído.' : 'Acesso negado.'); return; }
        if (this.upload) return;
        g.player.playInteract(1.0);
        this.upload = { t: 0, wave: new Set(), pct: 0, said: false };
        g.quest({ type: 'interact', id: it.id });
        g.audio.play('terminal'); g.audio.setMusic('combat');
        g.hud.banner('UPLOAD INICIADO', 'Defenda o terminal até 100%', 2600);
        g.say(LINES2.upload1); setTimeout(() => this.upload && g.say(LINES2.upload2), 3200);
        return;
      }
      case 'shelters': {
        if (questStage(s, '2-4')?.id !== 'listen') { deny('Registro criptografado — conclua o upload.'); return; }
        use();
        g.quest({ type: 'interact', id: it.id });
        g.collectMemory('m8', () => g.say(LINES2.swamp, 'swamp'));
        return;
      }
      case 'antenna': {
        if (s.quests['S03']?.state !== 'active' || questStage(s, 'S03')?.id !== 'antenna') { deny('Sem sinal — ache os transmissores (ECHO [F]).'); return; }
        g.player.playInteract(1.0); use();
        g.audio.play('zap'); g.fx.burst('electric', it.pos.clone().setY(it.pos.y + 1.5), 30);
        g.quest({ type: 'interact', id: it.id });
        g.loot.spawnPart('P20', 'drop:s03:P20', it.pos.clone().add(new THREE.Vector3(1.6, 0, 0)));
        setTimeout(() => g.collectMemory('m7'), 700);
        return;
      }
    }
  }

  // ------------------------------------------------------------------ eventos de missão / gatilhos
  onStageDone(q: string, st: string) {
    const g = this.g, L = g.level;
    if (q === '2-1' && st === 'term') {
      const t = L.interactables.find((i) => i.id === 'term_transit')!;
      g.loot.spawnPart('P04', 'drop:t:P04', t.pos.clone().add(new THREE.Vector3(-1.2, 0, 3.0)));
      g.say(LINES2.terminal);
    }
    if (q === '2-1' && st === 'equip') { g.say(LINES2.echo, 'echo'); g.hud.toast('[F] / toque ◉ — ativa o Radar ECHO', 'info'); }
    if (q === '2-2' && st === 'enter') g.say(LINES2.station, 'station');
    if (q === '2-3' && st === 'climb') g.say(LINES2.roofs, 'roofs');
    if (q === '2-4' && st === 'enter') g.say(LINES2.archive, 'archive');
    if (q === '2-4' && st === 'upload') g.hud.toast('Registro da evacuação liberado na sala central', 'quest');
    if (q === '2-5' && st === 'loot') g.say(LINES2.lagarta, 'lagarta');
  }
  onQuestDone(q: string) {
    const g = this.g;
    if (q === '2-5') setTimeout(() => this.showEnding(), 2600);
    if (q === '2-2') { g.level.gates.get('gate_tunnel')?.setOpen(true); }
  }
  onTrigger(id: string) {
    const g = this.g;
    if (id === 'r_arrive') { g.say(LINES2.arrive2, 'arrive2'); }
    if (id === 'r_station') g.say(LINES2.station, 'station');
    if (id === 'r_roof1') g.say(LINES2.roofs, 'roofs');
    if (id === 'r_archive') g.say(LINES2.archive, 'archive');
  }
  onSector(id: string) {
    const g = this.g;
    if (id === 'E') g.say(LINES2.sentinelGate, 'sentinelGate');
    if (id === 'C') g.say(LINES2.roofs, 'roofs');
  }

  // ------------------------------------------------------------------ laço
  /** relógio e varredura do Radar ECHO (compartilhado com o Mundo 3) */
  tickEcho(dt: number) {
    const g = this.g, L = g.level, p = g.player.pos;
    this.echoT = Math.max(0, this.echoT - dt); this.echoCd = Math.max(0, this.echoCd - dt);
    if (this.echoT <= 0) return;
    for (const it of L.interactables) {
      if (!it.hidden || it.used || g.flag('rev:' + it.id)) continue;
      if (Math.hypot(it.pos.x - p.x, it.pos.z - p.z) > ECHO_RANGE) continue;
      g.setFlag('rev:' + it.id); this.syncVisual(it);
      g.audio.play('part', 0.6); g.fx.burst('electric', it.pos.clone().setY(it.pos.y + 1.2), 24);
      g.hud.toast(it.data?.type === 'signal' ? 'Transmissor detectado!' : 'Caixa lacrada detectada!', 'loot');
    }
  }
  update(dt: number) {
    const g = this.g, L = g.level, P = g.player, p = P.pos;
    this.rfCd = Math.max(0, this.rfCd - dt);
    this.tickEcho(dt);
    // porta temporizada
    if (this.doorT > 0) {
      this.doorT -= dt;
      if (this.doorT <= 0) this.doorHold = true;
    }
    if (this.doorHold) {
      const inDoor = p.x > X(12) - 1.6 && p.x < X(24) && Math.abs(p.z - 139) < 9;
      if (!inDoor) { this.doorHold = false; L.gates.get('door_t')!.setOpen(false); g.audio.play('gate', 0.6); }
    }
    // emboscada do trem
    if (this.ambush) {
      if (!g.enemies.some((e) => e.alive && e.spawn.group === 'ambush_train')) {
        this.ambush = false;
        const it = L.interactables.find((i) => i.id === 'train_ctrl')!;
        it.used = true; g.setFlag('used:train_ctrl'); g.setFlag('train_on');
        const train = g.scene.getObjectByName('train'); if (train) train.userData.on = true;
        L.gates.get('gate_tunnel')!.setOpen(true); g.audio.play('gate'); g.audio.play('terminal');
        g.say(LINES2.train); g.audio.setMusic('exploration');
        g.quest({ type: 'interact', id: 'train_ctrl' });
      }
    }
    // upload do arquivo
    if (this.upload) this.updateUpload(dt);
    // falas de primeiro contato
    for (const e of g.enemies) {
      if (!e.alive || e.pos.distanceTo(p) > 20) continue;
      if (e.def.id === 'E06') g.say(LINES2.guard, 'guard');
      else if (e.def.id === 'E07') g.say(LINES2.drone, 'drone');
      else if (e.def.id === 'E09') g.say(LINES2.turret, 'turret');
      else if (e.def.id === 'E10') g.say(LINES2.chaser, 'chaser');
    }
    if (p.x > X(-8) && p.x < X(8) && p.z > 205 && p.z < 235) g.say(LINES2.rails, 'rails');
    // chefe
    const b = g.boss as Boss2 | null;
    if (b) {
      const c = L.bossCenter;
      if (!g.bossFight && !g.state.bossFlags['B02'] && questStage(g.state, '2-5')?.id === 'boss' && Math.hypot(p.x - c.x, p.z - c.z) < 15 && p.z > 490.5) this.startBossFight();
      const alive = b.generators.filter((x) => x.alive).length;
      if (alive < this.lastGens && b.alive) g.say(alive ? LINES2.genDown : { who: 'PÍXEL', text: 'Os dois geradores caíram! Agora o Sentinela está vulnerável!', dur: 3 });
      this.lastGens = alive;
    }
  }
  private updateUpload(dt: number) {
    const g = this.g, u = this.upload!, L = g.level;
    const term = L.interactables.find((i) => i.id === 'archive_term')!;
    const near = Math.hypot(term.pos.x - g.player.pos.x, term.pos.z - g.player.pos.z) < 34;
    if (near) u.t += dt;
    for (const [grp, at] of Object.entries(WAVE_AT)) {
      if (u.t >= at && !u.wave.has(grp)) {
        u.wave.add(grp);
        for (const sp of L.spawns.filter((x) => x.group === grp)) g.spawnEnemy(sp, true);
        if (grp !== 'upload_w1') { g.audio.play('alert', 0.8); g.hud.toast(`Onda ${grp.slice(-1)} chegando!`, 'warn'); }
      }
    }
    const alive = g.enemies.filter((e) => e.alive && e.spawn.group?.startsWith('upload_')).length;
    const k = Math.min(1, u.t / UPLOAD_DUR);
    const shown = k >= 1 && alive > 0 ? 0.99 : k;
    this.setBar(shown);
    const pct = Math.floor(shown * 100 / 25) * 25;
    if (pct > u.pct) { u.pct = pct; if (pct < 100) g.hud.toast(`UPLOAD ${pct}%`, 'quest'); }
    if (!near && !u.said) { u.said = true; g.hud.toast('Fique perto do terminal — o upload pausa', 'warn'); }
    if (near) u.said = false;
    if (k >= 1 && alive === 0) {
      this.upload = null;
      this.setBar(1); g.setFlag('upload_done');
      g.audio.play('terminal'); g.audio.play('gate'); g.audio.setMusic('hub');
      g.hud.banner('UPLOAD COMPLETO', 'Registros da evacuação salvos', 2800);
      g.say(LINES2.upload3);
      g.quest({ type: 'reach', id: 'upload_done' });
    }
  }
  /** morte do jogador: reinicia desafios em andamento */
  onRespawn() {
    const g = this.g;
    this.ambush = false; this.upload = null; this.doorT = 0; this.doorHold = false;
    if (!g.flag('upload_done')) this.setBar(0);
    g.level.gates.get('door_t')?.setOpen(false, true);
    for (const t of g.level.triggers) t.inside = false;
  }
  /** sirene do Drone Vigia: chega ajuda (limitada) */
  onCall(p: { id: string; x: number; z: number }) {
    const g = this.g;
    if (!this.active || this.rfCd > 0) return;
    if (g.enemies.filter((e) => e.alive).length >= 9) return;
    this.rfCd = 14;
    if (!this.reinfSaid) { this.reinfSaid = true; g.say(LINES2.reinf); }
    g.hud.toast('A sirene chamou reforços!', 'warn');
    const dir = new THREE.Vector3(p.x - g.player.pos.x, 0, p.z - g.player.pos.z); if (dir.lengthSq() < 1) dir.set(0, 0, 1); dir.normalize();
    for (let i = 0; i < 2; i++) {
      const ox = dir.x * 10 + (i ? 4 : -4) * dir.z, oz = dir.z * 10 - (i ? 4 : -4) * dir.x;
      const x = p.x + ox, z = p.z + oz;
      if (!g.physics.lineOfSight(p.x, 1.2, p.z, x, 1.2, z)) continue;
      const sp: SpawnDef = { id: `rf_${this.rfN++}`, def: 'E08', x, z, sector: g.sector, noCall: true } as SpawnDef;
      g.spawnEnemy(sp, true);
    }
  }

  // ------------------------------------------------------------------ chefe
  setupBoss() {
    const g = this.g, L = g.level;
    if (g.boss) { g.boss.dispose(); g.boss = null; }
    for (const c of L.columns) c.restore();
    g.bossFight = false;
    L.gates.get('gate_sentinel')?.setOpen(true, true);
    L.gates.get('gate_exit')?.setOpen(!!g.state.bossFlags['B02'], true);
    if (g.state.bossFlags['B02']) return;
    const b = new Boss2(g, g.assets, L.bossCenter, L.arenaRadius, L.columns);
    b.onPhase = (ph) => {
      g.audio.setMusic(ph === 2 ? 'boss2' : 'boss3');
      if (ph === 2) { g.say(LINES2.sentinel2); g.hud.banner('FASE 2', 'GRADES ELÉTRICAS', 2000); }
      else { g.say(LINES2.sentinel3); setTimeout(() => g.say(LINES2.sentinel3b), 2600); g.hud.banner('FASE 3', 'SINAL VERDE NEGADO — eixos expostos', 2200); }
    };
    b.onSpawnAdds = () => { [-9, 9].forEach((x, i) => g.spawnEnemy({ id: 'boss_add' + i, def: 'E07', x: L.bossCenter.x + x, z: L.bossCenter.z - 6, sector: 'E', group: 'boss_adds', noCall: true } as SpawnDef, true)); };
    b.onDefeated = () => this.onBossDefeated();
    g.boss = b; this.lastGens = 0;
  }
  startBossFight() {
    const g = this.g, L = g.level, b = g.boss as Boss2 | null;
    if (!b || g.bossFight || g.state.bossFlags['B02']) return;
    g.bossFight = true;
    L.gates.get('gate_sentinel')!.setOpen(false); g.audio.play('gate');
    b.startIntro(); g.audio.setMusic('boss1');
    g.hud.banner('SENTINELA VIÁRIO', 'Guardião do Cruzamento', 3000);
    const retry = g.flag('seen:b02intro'); g.setFlag('seen:b02intro');
    if (!retry) { g.say(LINES2.sentinelIntro); g.say(LINES2.sentinelTip); }
    const c = L.bossCenter;
    g.cam.override = { pos: new THREE.Vector3(c.x + 8, 4.6, c.z - 8), look: new THREE.Vector3(b.pos.x, 3, b.pos.z), blend: 0 };
    g.cinematic = retry ? 1.0 : 2.6;
  }
  onBossDefeated() {
    const g = this.g, L = g.level, b = g.boss!;
    g.state.bossFlags['B02'] = true;
    g.events.emit('BOSS_DEFEATED', { bossId: 'B02' });
    g.bossFight = false;
    g.grantXp(600);
    const bp = b.pos.clone();
    g.loot.spawnOrbs(bp.clone().setY(1), 380);
    g.loot.spawnOrbs(bp.clone().setY(1), 4, 'alloy');
    for (const e of g.enemies) if (e.spawn.group === 'boss_adds' && e.alive) e.receiveHit({ amount: 999, crit: false, stagger: 99, dir: new THREE.Vector3(0, 0, 1), heavy: true, from: e.pos.clone(), attackId: 'x' });
    g.quest({ type: 'boss', id: 'B02' });
    g.hud.banner('AMEAÇA NEUTRALIZADA', 'SENTINELA VIÁRIO', 3200);
    g.say(LINES2.bossDown);
    setTimeout(() => {
      const dropAt = new THREE.Vector3(bp.x, 0, bp.z).lerp(L.bossCenter, 0.5);
      dropAt.addScaledVector(new THREE.Vector3(g.player.pos.x - dropAt.x, 0, g.player.pos.z - dropAt.z).normalize(), 3);
      g.loot.spawnPart('P19', 'drop:b02:P19', dropAt);
      L.gates.get('gate_sentinel')!.setOpen(true); L.gates.get('gate_exit')!.setOpen(true);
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
    g.setFlag('ep2_done');
    g.audio.setMusic('victory');
    g.screens.ending(ENDING2.lines, ENDING2.title, ENDING2.next, stats, () => g.resume());
    g.saveTo('auto');
  }
}
