import { describe, it, expect } from 'vitest';
import { computeDamage } from '../../src/combat/damage';
import { newGame } from '../../src/game/state';
import * as inv from '../../src/items/inventory';
import { ITEMS } from '../../src/content/items';
import { QUESTS } from '../../src/content/quests';
import { questEvent, applyReward } from '../../src/progression/quests';
import { addXp, xpToNext } from '../../src/progression/leveling';
import { checksum, validateState, parseImport, migrate, SaveStore, MemoryBackend } from '../../src/persistence/save';
import { NavGrid } from '../../src/world/builder';
import { Hazards } from '../../src/world/hazards';

describe('dano', () => {
  it('mínimo 1 e NaN seguro', () => {
    expect(computeDamage({ attackPower: 0, hitMul: 1, defense: 999, rand: () => 1 }).amount).toBe(1);
    expect(computeDamage({ attackPower: NaN, hitMul: NaN, defense: NaN, rand: () => 1 }).amount).toBe(1);
  });
  it('redução máxima de 70%', () => {
    expect(computeDamage({ attackPower: 100, hitMul: 1, defense: 1e9, rand: () => 1 }).amount).toBe(30);
  });
  it('crítico limitado a 35%', () => {
    expect(computeDamage({ attackPower: 100, hitMul: 1, defense: 0, critChance: 1, rand: () => 0.36 }).crit).toBe(false);
    expect(computeDamage({ attackPower: 100, hitMul: 1, defense: 0, critChance: 1, rand: () => 0.1 }).crit).toBe(true);
  });
});

describe('estado inicial', () => {
  it('começa sem braço direito e válido', () => {
    const s = newGame();
    expect(s.equipment.armR).toBeNull();
    expect(validateState(JSON.parse(JSON.stringify(s))).ok).toBe(true);
    expect(s.quests['1-1'].state).toBe('active');
  });
});

describe('inventário e oficina', () => {
  it('peça concedida uma única vez (idempotente)', () => {
    const s = newGame();
    expect(inv.grantPart(s, 'P11', 'drop:e02')).not.toBeNull();
    expect(inv.grantPart(s, 'P11', 'drop:e02')).toBeNull();
  });
  it('equipar muda o slot e os atributos', () => {
    const s = newGame();
    const before = inv.computeStats(s);
    const p = inv.grantPart(s, 'P11', 'g1')!;
    expect(inv.equip(s, p.instanceId).ok).toBe(true);
    expect(inv.equippedItem(s, 'armR')).toBe('P11');
    const after = inv.computeStats(s);
    expect(after.moveset).toBe('rivet');
    expect(after).not.toEqual(before);
  });
  it('slots obrigatórios não podem ser desmontados', () => {
    const s = newGame();
    for (const slot of inv.REQUIRED_SLOTS) expect(inv.unequip(s, slot).ok).toBe(false);
  });
  it('fabricar exige planta e materiais', () => {
    const s = newGame();
    s.inventory.materials = { scrap: 0, alloy: 0, cells: 0, ancient: 0 };
    expect(inv.craft(s, 'P08').ok).toBe(false);
    s.inventory.materials = { scrap: 9999, alloy: 999, cells: 999, ancient: 0 };
    expect(inv.craft(s, 'P08').ok).toBe(true);
  });
  it('melhoria tem limite', () => {
    const s = newGame();
    s.inventory.materials = { scrap: 99999, alloy: 9999, cells: 9999, ancient: 99 };
    const p = inv.grantPart(s, 'P11', 'g')!;
    for (let i = 0; i < 10; i++) inv.upgrade(s, p.instanceId);
    expect(inv.findPart(s, p.instanceId)!.upgrade).toBeLessThanOrEqual(4);
  });
  it('desmontar peça equipada não é permitido', () => {
    const s = newGame();
    const core = s.equipment.core!;
    expect(inv.dismantle(s, core).ok).toBe(false);
  });
  it('catálogo consistente', () => {
    for (const [id, it] of Object.entries(ITEMS)) expect(it.id).toBe(id);
  });
});

describe('missões', () => {
  it('progressão 1-1 → 1-2 e recompensa idempotente', () => {
    const s = newGame();
    questEvent(s, { type: 'reach', id: 'r_ledge' });
    questEvent(s, { type: 'interact', id: 'crate_start' });
    const u = questEvent(s, { type: 'reach', id: 'r_exit11' });
    expect(u.completed).toContain('1-1');
    expect(s.quests['1-2'].state).toBe('active');
    const scrap = s.inventory.materials.scrap;
    applyReward(s, '1-1', QUESTS[0].rewards);
    expect(s.inventory.materials.scrap).toBe(scrap);
  });
  it('evento fora de ordem é ignorado', () => {
    const s = newGame();
    questEvent(s, { type: 'interact', id: 'crate_start' });
    expect(s.quests['1-1'].stage).toBe(0);
  });
});

describe('nível', () => {
  it('xp sobe nível', () => {
    const s = newGame();
    const L = s.player.level;
    addXp(s, xpToNext(L) + 1);
    expect(s.player.level).toBe(L + 1);
  });
});

describe('salvamento', () => {
  it('checksum muda com o conteúdo', () => { expect(checksum('a')).not.toBe(checksum('b')); });
  it('rejeita JSON inválido, profundo ou adulterado', () => {
    expect(parseImport('{').ok).toBe(false);
    expect(parseImport('['.repeat(40) + ']'.repeat(40)).ok).toBe(false);
    const s = newGame();
    const blob = JSON.parse(new SaveStore(new MemoryBackend()).exportJson(s));
    blob.state.player.level = 99;
    expect(parseImport(JSON.stringify(blob)).ok).toBe(false);
  });
  it('rejeita estado com valores impossíveis', () => {
    const s: any = newGame(); s.inventory.materials.scrap = -5;
    expect(validateState(s).ok).toBe(false);
  });
  it('migra v1', () => {
    const s: any = newGame(); s.schemaVersion = 1;
    expect(migrate(s).schemaVersion).toBe(2);
  });
  it('salva, carrega e recupera do backup se danificado', async () => {
    const be = new MemoryBackend(); const st = new SaveStore(be);
    const s = newGame(); await st.save('slot1', s);
    s.player.level = 3; await st.save('slot1', s);
    const r = await st.load('slot1'); expect(r.ok && r.state.player.level).toBe(3);
    const rec = await be.get('slot1'); rec!.state.player.level = 7; await be.put(rec!); // corrompe sem atualizar checksum
    const r2 = await st.load('slot1'); expect(r2.ok && r2.state.player.level).toBe(1);
  });
});

describe('navegação', () => {
  it('A* contorna parede', () => {
    const g = new NavGrid(0, 0, 20, 20, 1);
    g.build([{ minX: 9, maxX: 10, minY: 0, maxY: 3, minZ: 0, maxZ: 15 }]);
    const p = g.findPath(2, 2, 18, 2);
    expect(p).not.toBeNull();
    for (const [x, z] of p!) expect(g.walkable(x, z)).toBe(true);
  });
});

describe('tarefas secundárias', () => {
  const unlockSides = () => {
    const s = newGame('standard');
    for (const id of ['1-1', '1-2', '1-3', '1-4']) s.quests[id] = { state: 'complete', stage: 99 } as any;
    s.quests['S01'] = { state: 'active', stage: 0 } as any; s.quests['S02'] = { state: 'active', stage: 0 } as any;
    return s;
  };
  it('S01 conta 3 ferramentas distintas (repetir não conta) e dá capacidade', () => {
    const s = unlockSides();
    const cap0 = s.capacityBonus;
    questEvent(s, { type: 'interact', id: 'tool_1' }); questEvent(s, { type: 'interact', id: 'tool_1' });
    expect(s.quests['S01'].state).toBe('active');
    questEvent(s, { type: 'interact', id: 'tool_2' });
    const u = questEvent(s, { type: 'interact', id: 'tool_3' });
    expect(s.quests['S01'].state).toBe('complete');
    expect(u.rewards?.some((r) => r.quest === 'S01')).toBe(true);
    expect(s.capacityBonus).toBe(cap0 + 10);
  });
  it('S02 libera o projeto do Martelo de Prensa (P12) uma única vez', () => {
    const s = unlockSides();
    questEvent(s, { type: 'interact', id: 'crane_lever' });
    expect(s.quests['S02'].state).toBe('complete');
    expect(s.blueprints.filter((b) => b === 'P12').length).toBe(1);
    questEvent(s, { type: 'interact', id: 'crane_lever' });
    expect(s.blueprints.filter((b) => b === 'P12').length).toBe(1);
  });
});

describe('Episódio 2 — Cidade Morta', () => {
  const ev = (s: any, list: any[]) => list.forEach((e) => questEvent(s, e));
  const toEp2 = () => {
    const s = newGame(); s.quests['1-5'] = { state: 'active', stage: 4 } as any;
    ev(s, [{ type: 'reach', id: 'r_end' }]); // ainda no 1-5: não avança
    s.quests['1-5'] = { state: 'complete', stage: 99 } as any; s.quests['1-6'] = { state: 'active', stage: 0 } as any;
    return s;
  };
  it('1-6 (saída) libera 2-1 e a tarefa S03 só depois do 2-1', () => {
    const s = toEp2();
    ev(s, [{ type: 'reach', id: 'r_end' }]);
    expect(s.quests['1-6'].state).toBe('complete');
    expect(s.quests['2-1'].state).toBe('active');
    expect(s.quests['S03']).toBeUndefined();
  });
  it('cadeia completa 2-1 → 2-5 por eventos válidos', () => {
    const s = toEp2();
    ev(s, [{ type: 'reach', id: 'r_end' },
      { type: 'reach', id: 'r_block' }, { type: 'defeat', tag: 'guard_q' }, { type: 'interact', id: 'term_transit' }, { type: 'collect', itemId: 'P04' }, { type: 'equip', itemId: 'P04' }]);
    expect(s.quests['2-1'].state).toBe('complete');
    expect(s.quests['2-2'].state).toBe('active'); expect(s.quests['S03'].state).toBe('active');
    ev(s, [{ type: 'reach', id: 'r_station' }, { type: 'interact', id: 'brk_a' }, { type: 'interact', id: 'brk_a' }, { type: 'interact', id: 'brk_b' }]);
    expect(s.quests['2-2'].stage).toBe(1); // 2 disjuntores distintos: ainda faltam
    ev(s, [{ type: 'interact', id: 'brk_c' }, { type: 'interact', id: 'train_ctrl' }, { type: 'reach', id: 'r_tunnel' }]);
    expect(s.quests['2-3'].state).toBe('active');
    ev(s, [{ type: 'reach', id: 'r_roof1' }, { type: 'reach', id: 'r_roof_top' }, { type: 'interact', id: 'track_module' }, { type: 'collect', itemId: 'P09' }, { type: 'reach', id: 'r_roof_exit' }]);
    expect(s.quests['2-4'].state).toBe('active');
    ev(s, [{ type: 'reach', id: 'r_archive' }, { type: 'interact', id: 'archive_term' }, { type: 'interact', id: 'rec_shelters' }]);
    expect(s.quests['2-4'].stage).toBe(2); // ouvir o registro antes do upload não vale
    ev(s, [{ type: 'reach', id: 'upload_done' }, { type: 'interact', id: 'rec_shelters' }]);
    expect(s.quests['2-5'].state).toBe('active');
    ev(s, [{ type: 'reach', id: 'r_arena25' }, { type: 'boss', id: 'B02' }, { type: 'collect', itemId: 'P19' }, { type: 'equip', itemId: 'P19' }, { type: 'reach', id: 'r_swamp' }]);
    expect(s.quests['2-5'].state).toBe('complete');
  });
  it('S03: três transmissores distintos e depois a antena velha', () => {
    const s = toEp2();
    ev(s, [{ type: 'reach', id: 'r_end' }, { type: 'reach', id: 'r_block' }, { type: 'defeat', tag: 'guard_q' }, { type: 'interact', id: 'term_transit' }, { type: 'collect', itemId: 'P04' }, { type: 'equip', itemId: 'P04' }]);
    ev(s, [{ type: 'interact', id: 'old_antenna' }, { type: 'interact', id: 'sig_1' }, { type: 'interact', id: 'sig_1' }, { type: 'interact', id: 'sig_2' }]);
    expect(s.quests['S03'].stage).toBe(0);
    ev(s, [{ type: 'interact', id: 'sig_3' }, { type: 'interact', id: 'old_antenna' }]);
    expect(s.quests['S03'].state).toBe('complete');
  });
  it('conteúdo do Episódio 2 é coerente (peças, missões, ability)', () => {
    for (const id of ['P04', 'P09', 'P13', 'P14', 'P19', 'P20']) expect(ITEMS[id], id).toBeDefined();
    expect(ITEMS['P04'].abilities).toContain('echo'); expect(ITEMS['P09'].abilities).toContain('arc');
    expect(QUESTS.filter((q) => q.id.startsWith('2-')).length).toBe(6);
    for (const q of QUESTS) for (const u of q.unlocks) expect(QUESTS.some((x) => x.id === u), u).toBe(true);
  });
});

describe('Episódio 3 — Pântano Químico', () => {
  const ev = (s: any, list: any[]) => list.forEach((e) => questEvent(s, e));
  const toEp3 = () => {
    const s = newGame();
    for (const id of ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '2-1', '2-2', '2-3', '2-4', '2-5']) s.quests[id] = { state: 'complete', stage: 99 } as any;
    s.quests['2-6'] = { state: 'active', stage: 0 } as any;
    return s;
  };
  it('2-6 (viaduto) libera 3-1; S05 só depois do 3-1', () => {
    const s = toEp3();
    ev(s, [{ type: 'reach', id: 'r_w3' }]);
    expect(s.quests['2-6'].state).toBe('complete');
    expect(s.quests['3-1'].state).toBe('active');
    expect(s.quests['S05']).toBeUndefined();
  });
  it('3-1: traje → comportas → válvula-mestra, na ordem', () => {
    const s = toEp3(); ev(s, [{ type: 'reach', id: 'r_w3' }]);
    ev(s, [{ type: 'reach', id: 'r_locks_end' }, { type: 'interact', id: 'valve_main' }]);
    expect(s.quests['3-1'].stage).toBe(0); // fora de ordem não vale
    ev(s, [{ type: 'interact', id: 'suit_locker' }, { type: 'reach', id: 'r_locks_end' }, { type: 'interact', id: 'valve_main' }]);
    expect(s.quests['3-1'].state).toBe('complete');
    expect(s.quests['3-2'].state).toBe('active'); expect(s.quests['S05'].state).toBe('active');
  });
  it('3-2: contagem de válvulas/bombas exige ids distintos; S06 libera depois', () => {
    const s = toEp3(); ev(s, [{ type: 'reach', id: 'r_w3' }, { type: 'interact', id: 'suit_locker' }, { type: 'reach', id: 'r_locks_end' }, { type: 'interact', id: 'valve_main' }]);
    ev(s, [{ type: 'reach', id: 'r_greenhouse' }, { type: 'interact', id: 'liria' }]);
    ev(s, [{ type: 'interact', id: 'valve_b' }, { type: 'interact', id: 'valve_b' }, { type: 'interact', id: 'valve_r' }, { type: 'interact', id: 'valve_g' }]);
    expect(s.quests['3-2'].stage).toBe(2);
    ev(s, [{ type: 'interact', id: 'valve_y' }, { type: 'interact', id: 'pump_a' }, { type: 'interact', id: 'pump_b' }, { type: 'interact', id: 'pump_b' }]);
    expect(s.quests['3-2'].stage).toBe(3);
    ev(s, [{ type: 'interact', id: 'pump_c' }, { type: 'interact', id: 'liria' }]);
    expect(s.quests['3-2'].state).toBe('complete');
    expect(s.quests['3-3'].state).toBe('active'); expect(s.quests['S06'].state).toBe('active');
  });
  it('3-5: chefe → P25 → equipar → console → P21 → equipar → topo', () => {
    const s = newGame(); s.quests['3-5'] = { state: 'active', stage: 0 } as any;
    ev(s, [{ type: 'reach', id: 'r_arena35' }, { type: 'boss', id: 'B03' }, { type: 'collect', itemId: 'P25' }, { type: 'equip', itemId: 'P25' }]);
    expect(s.quests['3-5'].stage).toBe(4);
    ev(s, [{ type: 'reach', id: 'r_tower_top' }]); // atalho sem o console não vale
    expect(s.quests['3-5'].stage).toBe(4);
    ev(s, [{ type: 'interact', id: 'tower_console' }, { type: 'collect', itemId: 'P21' }, { type: 'equip', itemId: 'P21' }, { type: 'reach', id: 'r_tower_top' }]);
    expect(s.quests['3-5'].state).toBe('complete');
  });
  it('peças do Ep3: habilidades, slots e stats', () => {
    for (const id of ['P05', 'P21', 'P25']) expect(ITEMS[id], id).toBeDefined();
    expect(ITEMS['P21'].abilities).toContain('doubleJump'); expect(ITEMS['P21'].slot).toBe('legs');
    expect(ITEMS['P25'].abilities).toContain('corrosionRes'); expect(ITEMS['P25'].slot).toBe('body');
    expect(ITEMS['P05'].abilities).toContain('filter'); expect(ITEMS['P05'].slot).toBe('head');
    const s = newGame(); const p = inv.grantPart(s, 'P21', 't')!; expect(p).toBeTruthy();
    expect(QUESTS.filter((q) => q.id.startsWith('3-')).length).toBe(5);
    for (const q of QUESTS) for (const u of q.unlocks) expect(QUESTS.some((x) => x.id === u), u).toBe(true);
  });
  it('save: flags numéricas do Ep3 sobrevivem ao JSON e à validação', () => {
    const s = newGame(); s.flags['world3'] = true; s.flags['suit_on'] = true; s.flags['q:3-2:valves'] = 3; s.bossFlags['B03'] = true;
    const r = JSON.parse(JSON.stringify(s)); expect(validateState(r).ok).toBe(true); expect(r.flags['q:3-2:valves']).toBe(3);
  });
});

describe('perigos do pântano (exposição)', () => {
  const mk = (abil: string[], suit: boolean) => new Hazards({ stats: { abilities: new Set(abil) }, state: { flags: { suit_on: suit } } } as any);
  it('proteções se multiplicam: traje 0.5, filtro 0.5, âmbar 0.12', () => {
    expect(mk([], false).protection()).toBe(1);
    expect(mk([], true).protection()).toBe(0.5);
    expect(mk(['filter'], true).protection()).toBe(0.25);
    expect(mk(['filter', 'corrosionRes'], true).protection()).toBeCloseTo(0.03, 5);
  });
  it('zonas: retângulo, círculo, altura de plataforma e desligamento', () => {
    const h = mk([], false);
    h.setStatic([
      { id: 'a', kind: 'acid', x: 0, z: 0, w: 10, d: 10, y: 0, rate: 10, enabled: true, ttl: Infinity },
      { id: 'b', kind: 'spore', x: 50, z: 0, r: 4, y: 0.9, rate: 9, enabled: true, ttl: Infinity },
    ]);
    expect(h.zoneAt(2, 0, 2)?.id).toBe('a');
    expect(h.zoneAt(2, 0.9, 2)).toBeNull(); // plataforma de 0,9 m é segura
    expect(h.zoneAt(6, 0, 0)).toBeNull();
    expect(h.zoneAt(50, 0.9, 3)?.id).toBe('b');
    expect(h.zoneAt(50, 0.9, 5)).toBeNull();
    h.statics[0].enabled = false; expect(h.zoneAt(2, 0, 2)).toBeNull();
  });
});
