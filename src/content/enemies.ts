// Bestiário do Mundo 1 (GDD §9.2) + chefe B01 (§10.1). Valores iniciais de balanceamento.
export type EnemyAttackKind = 'melee' | 'leap' | 'charge' | 'spin' | 'beam' | 'lob' | 'roots' | 'mist';
export interface EnemyAttack {
  id: string;
  kind: EnemyAttackKind;
  windupClip: string;
  attackClip: string;
  windup: number; // telegráfico (s)
  active: number;
  recovery: number;
  recoverClip?: string;
  damage: number; // multiplicador sobre attack
  range: number; // distância para iniciar
  reach: number; // alcance da hitbox
  radius: number;
  speed?: number; // para investidas/saltos
  stagger: number;
  telegraph: 'amber' | 'red' | 'yellow';
  blockable: boolean;
  /** dano elemental */
  type: 'kinetic' | 'electric';
  /** energia drenada do jogador por golpe que acerta */
  drain?: number;
  cooldown: number;
}
export interface EnemyDef {
  id: string;
  name: string;
  model: string;
  hp: number;
  attack: number;
  defense: number;
  stability: number;
  radius: number;
  height: number;
  walkSpeed: number;
  runSpeed: number;
  perception: { range: number; fov: number };
  preferredRange: number;
  flying?: boolean;
  attacks: EnemyAttack[];
  xp: number;
  loot: { scrap: [number, number]; alloy?: number; cells?: number };
  weakBack?: boolean;
  /** reduz o dano de golpes vindos de frente (escudo/sinal) */
  frontGuard?: number;
  /** chama reforços (drones) após ficar alerta por alguns segundos */
  calls?: boolean;
  steals?: boolean;
  /** emite névoa que protege aliados próximos enquanto não for atordoado */
  buffs?: boolean;
  role: string;
}

export const ENEMIES: Record<string, EnemyDef> = {
  E01: {
    id: 'E01', name: 'Catador Rastejante', model: 'e01', hp: 34, attack: 8, defense: 0, stability: 14, radius: 0.45, height: 0.6, walkSpeed: 2.2, runSpeed: 5.4,
    perception: { range: 13, fov: 120 }, preferredRange: 3.2, xp: 14, loot: { scrap: [6, 12] }, role: 'rápido, salta de perto',
    attacks: [{ id: 'leap', kind: 'leap', windupClip: 'windup', attackClip: 'attack', windup: 0.5, active: 0.35, recovery: 0.6, damage: 1, range: 4.2, reach: 0.6, radius: 0.7, speed: 9, stagger: 8, telegraph: 'amber', blockable: true, type: 'kinetic', cooldown: 1.6 }],
  },
  E02: {
    id: 'E02', name: 'Patrulheiro de Trilho', model: 'e02', hp: 65, attack: 10, defense: 5, stability: 30, radius: 0.45, height: 1.9, walkSpeed: 1.6, runSpeed: 3.8,
    perception: { range: 15, fov: 100 }, preferredRange: 1.8, xp: 30, loot: { scrap: [14, 22], alloy: 0.25 }, role: 'guarda trajetória, alerta outros',
    attacks: [
      { id: 'baton', kind: 'melee', windupClip: 'windup', attackClip: 'attack', windup: 0.6, active: 0.14, recovery: 0.6, recoverClip: 'recover', damage: 1.4, range: 2.0, reach: 1.4, radius: 0.8, stagger: 16, telegraph: 'amber', blockable: true, type: 'electric', cooldown: 1.2 },
      { id: 'charge', kind: 'charge', windupClip: 'charge_windup', attackClip: 'charge', windup: 0.7, active: 0.55, recovery: 0.7, recoverClip: 'recover', damage: 1.1, range: 6.5, reach: 0.9, radius: 0.8, speed: 8, stagger: 20, telegraph: 'red', blockable: true, type: 'kinetic', cooldown: 4 },
    ],
  },
  E03: {
    id: 'E03', name: 'Carregador Pesado', model: 'e03', hp: 120, attack: 14, defense: 20, stability: 60, radius: 0.95, height: 1.9, walkSpeed: 1.4, runSpeed: 2.6,
    perception: { range: 14, fov: 90 }, preferredRange: 2.2, xp: 55, loot: { scrap: [30, 45], alloy: 1 }, weakBack: true, role: 'empurra, flanco exposto',
    attacks: [
      { id: 'ram', kind: 'charge', windupClip: 'windup', attackClip: 'attack', windup: 0.9, active: 0.9, recovery: 1.6, recoverClip: 'recover', damage: 1.6, range: 9, reach: 1.2, radius: 1.2, speed: 9.5, stagger: 40, telegraph: 'red', blockable: false, type: 'kinetic', cooldown: 3.5 },
      { id: 'shove', kind: 'melee', windupClip: 'push', attackClip: 'push', windup: 0.35, active: 0.12, recovery: 0.3, damage: 1.0, range: 2.4, reach: 1.6, radius: 1.2, stagger: 25, telegraph: 'amber', blockable: true, type: 'kinetic', cooldown: 1.5 },
    ],
  },
  E04: {
    id: 'E04', name: 'Triturador Circular', model: 'e04', hp: 70, attack: 9, defense: 8, stability: 26, radius: 0.55, height: 1.3, walkSpeed: 1.8, runSpeed: 3.2,
    perception: { range: 12, fov: 110 }, preferredRange: 2.0, xp: 38, loot: { scrap: [18, 28], alloy: 0.4 }, role: 'giro com recuo longo',
    attacks: [{ id: 'spin', kind: 'spin', windupClip: 'windup', attackClip: 'attack', windup: 0.8, active: 1.5, recovery: 2.0, recoverClip: 'recover', damage: 0.55, range: 2.6, reach: 0, radius: 1.5, speed: 2.4, stagger: 6, telegraph: 'red', blockable: true, type: 'kinetic', cooldown: 2.5 }],
  },
  E05: {
    id: 'E05', name: 'Drone de Coleta', model: 'e05', hp: 40, attack: 7, defense: 2, stability: 18, radius: 0.5, height: 2.4, walkSpeed: 2.6, runSpeed: 4.2, flying: true,
    perception: { range: 16, fov: 360 }, preferredRange: 5, xp: 22, loot: { scrap: [8, 14], cells: 1 }, steals: true, role: 'voa, rouba sucata',
    attacks: [{ id: 'beam', kind: 'beam', windupClip: 'windup', attackClip: 'attack', windup: 0.9, active: 0.5, recovery: 0.8, damage: 1.1, range: 7, reach: 0, radius: 1.3, stagger: 10, telegraph: 'yellow', blockable: true, type: 'electric', cooldown: 2.4 }],
  },

  // ---------------- Mundo 2 — Cidade Morta (GDD §9.3) ----------------
  E06: {
    id: 'E06', name: 'Guarda Semáforo', model: 'e06', hp: 150, attack: 13, defense: 22, stability: 90, radius: 0.7, height: 2.1, walkSpeed: 1.3, runSpeed: 2.8,
    perception: { range: 14, fov: 110 }, preferredRange: 2.2, xp: 60, loot: { scrap: [28, 40], alloy: 0.6 }, weakBack: true, frontGuard: 0.45, role: 'escudo e bloqueio de corredor',
    attacks: [
      { id: 'bash', kind: 'melee', windupClip: 'windup', attackClip: 'attack', windup: 0.75, active: 0.14, recovery: 0.8, recoverClip: 'recover', damage: 1.3, range: 2.5, reach: 1.5, radius: 1.0, stagger: 28, telegraph: 'red', blockable: true, type: 'kinetic', cooldown: 1.8 },
      { id: 'advance', kind: 'charge', windupClip: 'windup', attackClip: 'advance', windup: 0.9, active: 0.7, recovery: 1.2, recoverClip: 'recover', damage: 1.0, range: 7, reach: 1.0, radius: 1.1, speed: 5.5, stagger: 30, telegraph: 'red', blockable: false, type: 'kinetic', cooldown: 4.5 },
    ],
  },
  E07: {
    id: 'E07', name: 'Drone Vigia', model: 'e07', hp: 36, attack: 7, defense: 0, stability: 16, radius: 0.45, height: 2.6, walkSpeed: 2.8, runSpeed: 4.6, flying: true,
    perception: { range: 18, fov: 120 }, preferredRange: 6, xp: 24, loot: { scrap: [8, 14], cells: 1 }, calls: true, role: 'descobre o jogador e chama reforços',
    attacks: [{ id: 'zap', kind: 'beam', windupClip: 'windup', attackClip: 'attack', windup: 0.85, active: 0.45, recovery: 0.9, damage: 1.0, range: 8, reach: 0, radius: 1.2, stagger: 10, telegraph: 'yellow', blockable: true, type: 'electric', cooldown: 2.6 }],
  },
  E08: {
    id: 'E08', name: 'Moto-Patrulha', model: 'e08', hp: 95, attack: 12, defense: 8, stability: 42, radius: 0.7, height: 1.3, walkSpeed: 2.2, runSpeed: 5.2,
    perception: { range: 18, fov: 130 }, preferredRange: 4, xp: 48, loot: { scrap: [22, 34], alloy: 0.4 }, role: 'investidas em linhas previsíveis',
    attacks: [
      { id: 'run', kind: 'charge', windupClip: 'windup', attackClip: 'charge', windup: 0.85, active: 0.85, recovery: 1.5, recoverClip: 'recover', damage: 1.4, range: 15, reach: 1.0, radius: 1.0, speed: 14, stagger: 26, telegraph: 'red', blockable: false, type: 'kinetic', cooldown: 3.8 },
      { id: 'swipe', kind: 'melee', windupClip: 'windup_s', attackClip: 'swipe', windup: 0.5, active: 0.12, recovery: 0.55, damage: 0.9, range: 2.3, reach: 1.4, radius: 0.9, stagger: 14, telegraph: 'amber', blockable: true, type: 'kinetic', cooldown: 1.5 },
    ],
  },
  E09: {
    id: 'E09', name: 'Torreta Urbana', model: 'e09', hp: 85, attack: 11, defense: 12, stability: 50, radius: 0.65, height: 2.0, walkSpeed: 0, runSpeed: 0,
    perception: { range: 22, fov: 150 }, preferredRange: 20, xp: 50, loot: { scrap: [24, 36], alloy: 0.5, cells: 1 }, role: 'controle à distância; laser prévio no chão',
    attacks: [{ id: 'laser', kind: 'beam', windupClip: 'windup', attackClip: 'attack', windup: 1.15, active: 0.5, recovery: 1.1, damage: 1.5, range: 22, reach: 0, radius: 1.5, stagger: 18, telegraph: 'red', blockable: true, type: 'electric', cooldown: 2.8 }],
  },
  E10: {
    id: 'E10', name: 'Perseguidor de Telhado', model: 'e10', hp: 72, attack: 11, defense: 4, stability: 26, radius: 0.5, height: 1.7, walkSpeed: 2.4, runSpeed: 6.2,
    perception: { range: 18, fov: 140 }, preferredRange: 2.6, xp: 44, loot: { scrap: [20, 30], alloy: 0.35 }, role: 'salta entre pontos altos',
    attacks: [
      { id: 'pounce', kind: 'leap', windupClip: 'windup', attackClip: 'leap', windup: 0.65, active: 0.5, recovery: 0.9, damage: 1.3, range: 10, reach: 0.7, radius: 1.0, speed: 11, stagger: 18, telegraph: 'amber', blockable: true, type: 'kinetic', cooldown: 3.2 },
      { id: 'claw', kind: 'melee', windupClip: 'windup_c', attackClip: 'claw', windup: 0.4, active: 0.12, recovery: 0.5, damage: 0.9, range: 2.0, reach: 1.3, radius: 0.8, stagger: 10, telegraph: 'amber', blockable: true, type: 'kinetic', cooldown: 1.2 },
    ],
  },
  // ---------------- Mundo 3 — Pântano Químico (GDD §9.4) ----------------
  E11: {
    id: 'E11', name: 'Sanguessuga Mecânica', model: 'e11', hp: 82, attack: 10, defense: 6, stability: 32, radius: 0.55, height: 1.0, walkSpeed: 2.2, runSpeed: 5.6,
    perception: { range: 16, fov: 150 }, preferredRange: 1.8, xp: 46, loot: { scrap: [18, 28], cells: 0.8 }, role: 'curta distância; drena energia',
    attacks: [
      { id: 'leech', kind: 'melee', windupClip: 'windup', attackClip: 'attack', windup: 0.55, active: 0.12, recovery: 0.6, damage: 0.9, range: 2.0, reach: 1.2, radius: 0.85, stagger: 12, telegraph: 'amber', blockable: true, type: 'electric', cooldown: 1.5, drain: 14 },
      { id: 'lunge', kind: 'leap', windupClip: 'windup_l', attackClip: 'leap', windup: 0.7, active: 0.5, recovery: 1.0, damage: 1.0, range: 9, reach: 0.7, radius: 0.9, speed: 11, stagger: 16, telegraph: 'amber', blockable: true, type: 'electric', cooldown: 4.0, drain: 10 },
    ],
  },
  E12: {
    id: 'E12', name: 'Lançador de Ácido', model: 'e12', hp: 96, attack: 12, defense: 10, stability: 46, radius: 0.75, height: 1.9, walkSpeed: 1.4, runSpeed: 2.8,
    perception: { range: 20, fov: 130 }, preferredRange: 11, xp: 56, loot: { scrap: [24, 36], alloy: 0.8 }, role: 'artilharia em parábola; poças de ácido',
    attacks: [
      { id: 'spit', kind: 'lob', windupClip: 'windup', attackClip: 'attack', windup: 1.25, active: 0.95, recovery: 1.3, recoverClip: 'recover', damage: 1.3, range: 19, reach: 0, radius: 2.3, stagger: 18, telegraph: 'amber', blockable: false, type: 'kinetic', cooldown: 3.6 },
      { id: 'slap', kind: 'melee', windupClip: 'windup_s', attackClip: 'slap', windup: 0.6, active: 0.12, recovery: 0.7, damage: 1.0, range: 2.4, reach: 1.5, radius: 1.0, stagger: 20, telegraph: 'amber', blockable: true, type: 'kinetic', cooldown: 1.8 },
    ],
  },
  E13: {
    id: 'E13', name: 'Raiz Condutora', model: 'e13', hp: 115, attack: 12, defense: 14, stability: 70, radius: 0.8, height: 1.6, walkSpeed: 0, runSpeed: 0,
    perception: { range: 15, fov: 170 }, preferredRange: 14, xp: 54, loot: { scrap: [22, 34], alloy: 0.5, cells: 1 }, role: 'torreta fixa: raízes elétricas em sequência',
    attacks: [{ id: 'surge', kind: 'roots', windupClip: 'windup', attackClip: 'attack', windup: 1.1, active: 1.3, recovery: 1.4, recoverClip: 'recover', damage: 1.2, range: 15, reach: 0, radius: 1.35, stagger: 22, telegraph: 'yellow', blockable: false, type: 'electric', cooldown: 3.4 }],
  },
  E14: {
    id: 'E14', name: 'Guarda-Estufa', model: 'e14', hp: 160, attack: 13, defense: 18, stability: 86, radius: 0.75, height: 2.1, walkSpeed: 1.4, runSpeed: 3.0,
    perception: { range: 16, fov: 120 }, preferredRange: 2.4, xp: 70, loot: { scrap: [30, 44], alloy: 1.0, cells: 1 }, buffs: true, role: 'protege aliados com névoa; interrompa para tirar o escudo',
    attacks: [
      { id: 'mist', kind: 'mist', windupClip: 'windup_m', attackClip: 'mist', windup: 1.0, active: 2.0, recovery: 1.0, recoverClip: 'recover', damage: 0, range: 14, reach: 0, radius: 4.0, stagger: 0, telegraph: 'amber', blockable: false, type: 'kinetic', cooldown: 8 },
      { id: 'shears', kind: 'melee', windupClip: 'windup', attackClip: 'attack', windup: 0.65, active: 0.14, recovery: 0.8, damage: 1.25, range: 2.6, reach: 1.7, radius: 1.05, stagger: 26, telegraph: 'red', blockable: true, type: 'kinetic', cooldown: 1.9 },
    ],
  },
  E15: {
    id: 'E15', name: 'Vespa de Hélice', model: 'e15', hp: 40, attack: 8, defense: 0, stability: 14, radius: 0.45, height: 2.4, walkSpeed: 3.2, runSpeed: 5.8, flying: true,
    perception: { range: 20, fov: 160 }, preferredRange: 5, xp: 26, loot: { scrap: [8, 14], cells: 0.6 }, role: 'ataca em bando de até 3; mergulho com lâminas',
    attacks: [{ id: 'dive', kind: 'charge', windupClip: 'windup', attackClip: 'dive', windup: 0.7, active: 0.55, recovery: 1.0, recoverClip: 'recover', damage: 1.0, range: 12, reach: 1.0, radius: 0.95, speed: 12, stagger: 14, telegraph: 'yellow', blockable: true, type: 'kinetic', cooldown: 2.6 }],
  },
};

export const BOSS_B03 = {
  id: 'B03', name: 'MATRIARCA CORROSIVA', hp: 2600, attack: 18, defense: 16, stability: 300,
  phases: [
    { id: 1, name: 'Florescer', from: 1.0, to: 0.7 },
    { id: 2, name: 'Esporos', from: 0.7, to: 0.35 },
    { id: 3, name: 'Quebra', from: 0.35, to: 0 },
  ],
  xp: 900,
};

export const BOSS_B02 = {
  id: 'B02', name: 'SENTINELA VIÁRIO', hp: 2000, attack: 17, defense: 14, stability: 260,
  phases: [
    { id: 1, name: 'Patrulha', from: 1.0, to: 0.7 },
    { id: 2, name: 'Bloqueio', from: 0.7, to: 0.35 },
    { id: 3, name: 'Fuga', from: 0.35, to: 0 },
  ],
  xp: 700,
};

export const BOSS_B01 = {
  id: 'B01', name: 'O COMPACTADOR', hp: 1400, attack: 16, defense: 12, stability: 220,
  phases: [
    { id: 1, name: 'Inspeção', from: 1.0, to: 0.7 },
    { id: 2, name: 'Sobrecarga', from: 0.7, to: 0.35 },
    { id: 3, name: 'Ruptura', from: 0.35, to: 0 },
  ],
  xp: 400,
};
