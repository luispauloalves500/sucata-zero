// Catálogo de peças implementadas no Episódio 1 (Ferro-Velho 09). IDs seguem o GDD §6.3.
export type Slot = 'head' | 'armL' | 'armR' | 'legs' | 'body' | 'core';
export const SLOTS: Slot[] = ['head', 'armL', 'armR', 'legs', 'body', 'core'];
export const SLOT_LABEL: Record<Slot, string> = { head: 'Cabeça', armL: 'Braço E', armR: 'Braço D', legs: 'Locomoção', body: 'Carcaça', core: 'Núcleo' };

export type Ability = 'winch' | 'heavyImpact' | 'aimAssist' | 'revealCaches' | 'scrapSense' | 'highJump' | 'strongBlock' | 'energyRegen' | 'echo' | 'arc' | 'slide' | 'tread' | 'doubleJump' | 'corrosionRes' | 'filter';

export interface ItemDef {
  id: string;
  name: string;
  slot: Slot;
  tier: number;
  weight: number;
  essential: boolean;
  desc: string;
  stats: { attack?: number; defense?: number; hp?: number; en?: number; stagger?: number; crit?: number; jump?: number; speed?: number; enRegen?: number; dodgeCost?: number; blockReduce?: number };
  abilities: Ability[];
  /** conjunto de golpes do braço direito */
  moveset?: 'rivet' | 'hammer' | 'saw' | 'ion';
  craft?: { scrap: number; alloy?: number; cells?: number };
  origin: string;
}

export const ITEMS: Record<string, ItemDef> = {
  P01: { id: 'P01', name: 'Visor de Lata', slot: 'head', tier: 1, weight: 5, essential: false, desc: 'Visor improvisado. Revela contêineres próximos.', stats: { defense: 1 }, abilities: ['revealCaches'], origin: 'inicial' },
  P02: { id: 'P02', name: 'Sensor MIRA', slot: 'head', tier: 1, weight: 7, essential: false, desc: 'Lente de mira do Patrulheiro. Assistência de alvo +8%, chance crítica +4% e marca pontos fracos.', stats: { crit: 0.04, defense: 2 }, abilities: ['aimAssist', 'revealCaches'], origin: 'Patrulheiro de Trilho (garantido)' },
  P03: { id: 'P03', name: 'Olho de Sucata', slot: 'head', tier: 1, weight: 6, essential: false, desc: 'Lentes desencontradas que detectam sucata escondida e caches.', stats: { defense: 1 }, abilities: ['scrapSense', 'revealCaches'], origin: 'segredo: passagem sob contêiner' },
  P06: { id: 'P06', name: 'Garra de Oficina', slot: 'armL', tier: 1, weight: 8, essential: false, desc: 'Garra de manutenção. Abre recipientes e dá um golpe fraco de varredura.', stats: { attack: 4, blockReduce: 0.45 }, abilities: [], origin: 'inicial' },
  P07: { id: 'P07', name: 'Braço TENSOR', slot: 'armL', tier: 1, weight: 14, essential: true, desc: 'Guincho de cabo. [R] puxa âncoras de dobradiça laranja e arrasta inimigos leves.', stats: { attack: 6, blockReduce: 0.5 }, abilities: ['winch'], origin: 'O COMPACTADOR (garantido)' },
  P08: { id: 'P08', name: 'Escudo de Porta', slot: 'armL', tier: 1, weight: 16, essential: false, desc: 'Porta de vagão adaptada. Bloqueio forte (reduz 80% do dano físico).', stats: { defense: 4, blockReduce: 0.8 }, abilities: ['strongBlock'], craft: { scrap: 180, alloy: 2 }, origin: 'fabricação' },
  P11: { id: 'P11', name: 'Punho Rebitador', slot: 'armR', tier: 1, weight: 12, essential: false, desc: 'Punho pneumático. Combo de 3 golpes e golpe pesado que rompe chapas rachadas.', stats: { attack: 12, stagger: 10 }, abilities: ['heavyImpact'], moveset: 'rivet', origin: 'Patrulheiro de Trilho (garantido)' },
  P12: { id: 'P12', name: 'Martelo de Prensa', slot: 'armR', tier: 1, weight: 24, essential: false, desc: 'Muito dano e quebra estabilidade, mas deixa a esquiva mais cara.', stats: { attack: 22, stagger: 22, dodgeCost: 4 }, abilities: ['heavyImpact'], moveset: 'hammer', craft: { scrap: 250, alloy: 3 }, origin: 'fabricação (esquema do guindaste)' },
  P17: { id: 'P17', name: 'Pés de Manutenção', slot: 'legs', tier: 1, weight: 8, essential: true, desc: 'Locomoção padrão. Corrida normal.', stats: {}, abilities: [], origin: 'inicial' },
  P18: { id: 'P18', name: 'Pernas Saltadoras', slot: 'legs', tier: 1, weight: 11, essential: false, desc: 'Molas de suspensão. Salto 35% mais alto e corrida +5%.', stats: { jump: 0.35, speed: 0.05 }, abilities: ['highJump'], origin: 'Linha de Triagem (cache de condutor)' },
  P23: { id: 'P23', name: 'Carcaça de Zinco', slot: 'body', tier: 1, weight: 12, essential: true, desc: 'Carcaça leve. Integridade +15.', stats: { hp: 15, defense: 3 }, abilities: [], origin: 'inicial' },
  P24: { id: 'P24', name: 'Blindagem de Trilho', slot: 'body', tier: 1, weight: 26, essential: false, desc: 'Trilhos rebitados. Defesa +20, mais peso.', stats: { hp: 10, defense: 20 }, abilities: [], craft: { scrap: 220, alloy: 2 }, origin: 'fabricação / segredo' },
  P27: { id: 'P27', name: 'Núcleo Faísca', slot: 'core', tier: 1, weight: 6, essential: true, desc: 'Regeneração de energia +15%.', stats: { enRegen: 0.15, en: 0 }, abilities: ['energyRegen'], origin: 'inicial' },
  // ---- Episódio 2 — Cidade Morta ----
  P04: { id: 'P04', name: 'Radar ECHO', slot: 'head', tier: 2, weight: 8, essential: false, desc: 'Antena de varredura. [F] revela sinais ocultos, caixas e inimigos por 8 s.', stats: { defense: 2, crit: 0.02 }, abilities: ['echo', 'revealCaches'], origin: 'Cidade Morta — terminal de trânsito (2-1)' },
  P09: { id: 'P09', name: 'Bobina de Arco', slot: 'armL', tier: 2, weight: 13, essential: false, desc: 'Capacitor de rua. [R] solta uma descarga elétrica em área que atordoa quem estiver perto.', stats: { attack: 5, blockReduce: 0.5, defense: 2 }, abilities: ['arc'], origin: 'Cidade Morta — telhados de vigia (2-3)' },
  P13: { id: 'P13', name: 'Serra Circular', slot: 'armR', tier: 2, weight: 20, essential: false, desc: 'Lâmina giratória. Golpes que cortam várias vezes seguidas — ótima contra blindagem fina. Golpe pesado: corte longo.', stats: { attack: 15, stagger: 6 }, abilities: ['heavyImpact'], moveset: 'saw', craft: { scrap: 320, alloy: 3 }, origin: 'Cidade Morta — arquivo da cidade (2-4)' },
  P14: { id: 'P14', name: 'Canhão de Íons', slot: 'armR', tier: 2, weight: 18, essential: false, desc: 'Dispara um raio elétrico à distância (alcance 16 m). Golpe pesado: disparo carregado que perfura.', stats: { attack: 10, stagger: 4 }, abilities: [], moveset: 'ion', craft: { scrap: 340, alloy: 3, cells: 2 }, origin: 'Torreta Urbana (garantido)' },
  P19: { id: 'P19', name: 'Esteiras LAGARTA', slot: 'legs', tier: 2, weight: 22, essential: true, desc: 'Esteiras de tração. Atrito alto: não escorrega em trilhos magnéticos e resiste a empurrões. Chave de acesso ao Pântano.', stats: { defense: 6, speed: -0.06 }, abilities: ['tread'], origin: 'SENTINELA VIÁRIO (garantido)' },
  P20: { id: 'P20', name: 'Patins Magnéticos', slot: 'legs', tier: 2, weight: 12, essential: false, desc: 'Deslize controlado: +14% de velocidade e muito mais rápido sobre trilhos magnéticos, ao custo de aderência.', stats: { speed: 0.14 }, abilities: ['slide'], origin: 'segredo: passagem de metrô' },
  // ---- Episódio 3 — Pântano Químico ----
  P05: { id: 'P05', name: 'Máscara Filtrante', slot: 'head', tier: 2, weight: 7, essential: false, desc: 'Filtro de carbono com ventoinha. Reduz à metade o acúmulo de exposição tóxica e revela caixas lacradas.', stats: { defense: 2 }, abilities: ['filter', 'revealCaches'], origin: 'Pântano — tarefa S05 (vazamentos)' },
  P25: { id: 'P25', name: 'Carcaça ÂMBAR', slot: 'body', tier: 2, weight: 18, essential: true, desc: 'Resina âmbar sobre a carcaça: resiste à corrosão (exposição tóxica quase não acumula) e +18 de integridade. Chave de acesso ao Pântano profundo.', stats: { hp: 18, defense: 9 }, abilities: ['corrosionRes'], origin: 'MATRIARCA CORROSIVA (garantido)' },
  P21: { id: 'P21', name: 'Propulsores VENTO', slot: 'legs', tier: 3, weight: 14, essential: true, desc: 'Turbinas de pernas. Segundo salto no ar [Espaço] e salto 12% mais alto; planam alguns instantes. Chave de acesso às rotas elevadas.', stats: { jump: 0.12, speed: 0.04 }, abilities: ['doubleJump'], origin: 'Torre de propulsores — objetivo 3-5 (garantido)' },
};

export const BASE_CAPACITY = 100;
export const MAX_UPGRADE = 4;
/** custos de melhoria (+1..+4) — GDD §7.3 */
export const UPGRADE_COST = [
  { scrap: 200, alloy: 2, ancient: 0 },
  { scrap: 400, alloy: 4, ancient: 0 },
  { scrap: 650, alloy: 0, ancient: 1 },
  { scrap: 1000, alloy: 0, ancient: 2 },
];
/** bônus por nível de melhoria (multiplicador sobre ataque/defesa/hp da peça) */
export const UPGRADE_BONUS = 0.12;
