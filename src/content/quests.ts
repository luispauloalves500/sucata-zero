// Missões do Mundo 1 (GDD §8.2, §11) — dados declarativos versionados.
export type StageType = 'reach' | 'interact' | 'defeat' | 'collect' | 'equip' | 'boss' | 'plate' | 'count';
export interface StageDef { id: string; type: StageType; target: string; count?: number; ids?: string[]; text: string; waypoint?: string }
export interface Reward { scrap?: number; alloy?: number; cells?: number; xp?: number; capacity?: number; blueprint?: string; circuit?: number }
export interface QuestDef { id: string; title: string; kind: 'main' | 'side'; requires: string[]; stages: StageDef[]; rewards: Reward; unlocks: string[]; summary: string }

export const QUESTS: QuestDef[] = [
  {
    id: '1-1', title: 'Despertar sob o Ferro', kind: 'main', requires: [], summary: 'Sair da câmara de triagem e aprender a se mover.',
    stages: [
      { id: 'climb', type: 'reach', target: 'r_ledge', text: 'Suba pelas caixas até a passarela', waypoint: 'r_ledge' },
      { id: 'open', type: 'interact', target: 'crate_start', text: 'Abra o contêiner com a Garra de Oficina', waypoint: 'crate_start' },
      { id: 'exit', type: 'reach', target: 'r_exit11', text: 'Saia da câmara pelo portão norte', waypoint: 'r_exit11' },
    ],
    rewards: { scrap: 30, xp: 40 }, unlocks: ['1-2'],
  },
  {
    id: '1-2', title: 'O Primeiro Braço', kind: 'main', requires: ['1-1'], summary: 'Derrotar o Patrulheiro de Trilho e montar a peça dele.',
    stages: [
      { id: 'find', type: 'reach', target: 'r_yard', text: 'Encontre o pátio dos trilhos', waypoint: 'r_yard' },
      { id: 'fight', type: 'defeat', target: 'e02_quest', text: 'Derrote o Patrulheiro de Trilho', waypoint: 'e02_quest' },
      { id: 'loot', type: 'collect', target: 'P11', text: 'Recolha o Punho Rebitador', waypoint: 'drop' },
      { id: 'bench', type: 'interact', target: 'term_field', text: 'Use a bancada de campo', waypoint: 'term_field' },
      { id: 'equip', type: 'equip', target: 'P11', text: 'Equipe o Punho Rebitador no Braço D', waypoint: 'term_field' },
      { id: 'break', type: 'plate', target: 'plate_12', text: 'Rompa a chapa rachada com o golpe pesado', waypoint: 'plate_12' },
    ],
    rewards: { scrap: 120, xp: 80 }, unlocks: ['1-3'],
  },
  {
    id: '1-3', title: 'Linha de Triagem', kind: 'main', requires: ['1-2'], summary: 'Ligar três condutores para religar o elevador de carga.',
    stages: [
      { id: 'conductors', type: 'count', target: 'conductors', ids: ['cond_a', 'cond_b', 'cond_c'], count: 3, text: 'Ligue os condutores', waypoint: 'cond' },
      { id: 'lift', type: 'interact', target: 'lift_13', text: 'Acione o elevador de carga', waypoint: 'lift_13' },
      { id: 'through', type: 'reach', target: 'r_14', text: 'Atravesse para o galpão da oficina', waypoint: 'r_14' },
    ],
    rewards: { scrap: 150, alloy: 2, xp: 120 }, unlocks: ['1-4'],
  },
  {
    id: '1-4', title: 'Oficina Perdida', kind: 'main', requires: ['1-3'], summary: 'Resgatar FERRO-7 e reativar a oficina.',
    stages: [
      { id: 'arena', type: 'reach', target: 'arena14_clear', text: 'Sobreviva à emboscada no galpão', waypoint: 'arena14' },
      { id: 'cage', type: 'interact', target: 'cage_ferro7', text: 'Liberte FERRO-7', waypoint: 'cage_ferro7' },
      { id: 'hub', type: 'interact', target: 'bench_hub', text: 'Ative a bancada da oficina', waypoint: 'bench_hub' },
    ],
    rewards: { scrap: 200, alloy: 3, xp: 150 }, unlocks: ['1-5', 'S01', 'S02'],
  },
  {
    id: '1-5', title: 'Coração da Prensa', kind: 'main', requires: ['1-4'], summary: 'Derrotar O COMPACTADOR e abrir a passagem para a Cidade Morta.',
    stages: [
      { id: 'enter', type: 'reach', target: 'r_arena15', text: 'Entre no depósito da prensa', waypoint: 'r_arena15' },
      { id: 'boss', type: 'boss', target: 'B01', text: 'Derrote O COMPACTADOR', waypoint: 'boss' },
      { id: 'loot', type: 'collect', target: 'P07', text: 'Recolha o Braço TENSOR', waypoint: 'drop' },
      { id: 'equip', type: 'equip', target: 'P07', text: 'Equipe o Braço TENSOR na estação de troca', waypoint: 'term_arena' },
      { id: 'gate', type: 'interact', target: 'anchor_gate', text: 'Use o guincho [R] na âncora do portão', waypoint: 'anchor_gate' },
    ],
    rewards: { xp: 300, circuit: 1, alloy: 3 }, unlocks: ['1-6'],
  },
  {
    id: 'S01', title: 'Ferramentas do FERRO-7', kind: 'side', requires: ['1-4'], summary: 'Recuperar três ferramentas perdidas pelo ferro-velho.',
    stages: [{ id: 'tools', type: 'count', target: 'tools', ids: ['tool_1', 'tool_2', 'tool_3'], count: 3, text: 'Recupere as ferramentas', waypoint: 'tool' }],
    rewards: { capacity: 10, scrap: 100 }, unlocks: [],
  },
  {
    id: 'S02', title: 'O Guindaste Abandonado', kind: 'side', requires: ['1-4'], summary: 'Reativar o guindaste da Linha de Triagem.',
    stages: [{ id: 'crane', type: 'interact', target: 'crane_lever', text: 'Acione a cabine do guindaste', waypoint: 'crane_lever' }],
    rewards: { blueprint: 'P12', alloy: 2 }, unlocks: [],
  },
];
// ===================================================================== Episódio 2 — Cidade Morta (GDD §8.3)
QUESTS.push(
  {
    id: '1-6', title: 'Saída do Ferro-Velho', kind: 'main', requires: ['1-5'], summary: 'Atravessar a saída norte do Ferro-Velho rumo à Cidade Morta.',
    stages: [{ id: 'exit', type: 'reach', target: 'r_end', text: 'Siga a saída norte — rumo à Cidade Morta', waypoint: 'r_end' }],
    rewards: { xp: 60 }, unlocks: ['2-1'],
  },
  {
    id: '2-1', title: 'Rua Sem Vozes', kind: 'main', requires: ['1-6'], summary: 'Atravessar a avenida, vencer o bloqueio e achar o terminal de trânsito.',
    stages: [
      { id: 'block', type: 'reach', target: 'r_block', text: 'Siga a avenida até o bloqueio de trânsito', waypoint: 'r_block' },
      { id: 'guard', type: 'defeat', target: 'guard_q', text: 'Derrube o Guarda Semáforo (ataque pelas costas)', waypoint: 'guard_q' },
      { id: 'term', type: 'interact', target: 'term_transit', text: 'Encontre o terminal de trânsito', waypoint: 'term_transit' },
      { id: 'loot', type: 'collect', target: 'P04', text: 'Recolha o Radar ECHO', waypoint: 'drop' },
      { id: 'equip', type: 'equip', target: 'P04', text: 'Equipe o Radar ECHO na bancada do terminal', waypoint: 'term_transit_bench' },
    ],
    rewards: { scrap: 160, alloy: 1, xp: 140 }, unlocks: ['2-2', 'S03'],
  },
  {
    id: '2-2', title: 'Estação Abandonada', kind: 'main', requires: ['2-1'], summary: 'Religar o trem de manutenção usando disjuntores e portas temporizadas.',
    stages: [
      { id: 'enter', type: 'reach', target: 'r_station', text: 'Entre na Estação Abandonada', waypoint: 'r_station' },
      { id: 'breakers', type: 'count', target: 'breakers', ids: ['brk_a', 'brk_b', 'brk_c'], count: 3, text: 'Ligue os disjuntores', waypoint: 'brk' },
      { id: 'train', type: 'interact', target: 'train_ctrl', text: 'Religue o trem de manutenção', waypoint: 'train_ctrl' },
      { id: 'tunnel', type: 'reach', target: 'r_tunnel', text: 'Siga o trem pelo túnel', waypoint: 'r_tunnel' },
    ],
    rewards: { scrap: 200, alloy: 2, xp: 180 }, unlocks: ['2-3'],
  },
  {
    id: '2-3', title: 'Telhados de Vigia', kind: 'main', requires: ['2-2'], summary: 'Subir aos telhados e recuperar o módulo de rastreio.',
    stages: [
      { id: 'climb', type: 'reach', target: 'r_roof1', text: 'Suba pelos andaimes até os telhados', waypoint: 'r_roof1' },
      { id: 'cross', type: 'reach', target: 'r_roof_top', text: 'Atravesse os telhados até a antena', waypoint: 'r_roof_top' },
      { id: 'module', type: 'interact', target: 'track_module', text: 'Recupere o módulo de rastreio', waypoint: 'track_module' },
      { id: 'loot', type: 'collect', target: 'P09', text: 'Recolha a Bobina de Arco', waypoint: 'drop' },
      { id: 'down', type: 'reach', target: 'r_roof_exit', text: 'Desça para a praça do arquivo', waypoint: 'r_roof_exit' },
    ],
    rewards: { scrap: 220, alloy: 2, cells: 2, xp: 220 }, unlocks: ['2-4'],
  },
  {
    id: '2-4', title: 'Eco da Evacuação', kind: 'main', requires: ['2-3'], summary: 'Acessar o arquivo da cidade e defender o upload dos registros.',
    stages: [
      { id: 'enter', type: 'reach', target: 'r_archive', text: 'Entre no Arquivo da Cidade', waypoint: 'r_archive' },
      { id: 'access', type: 'interact', target: 'archive_term', text: 'Acesse o terminal do arquivo', waypoint: 'archive_term' },
      { id: 'upload', type: 'reach', target: 'upload_done', text: 'Defenda o upload até 100%', waypoint: 'archive_term' },
      { id: 'listen', type: 'interact', target: 'rec_shelters', text: 'Ouça o registro da evacuação', waypoint: 'rec_shelters' },
    ],
    rewards: { scrap: 260, alloy: 3, xp: 260, circuit: 1 }, unlocks: ['2-5'],
  },
  {
    id: '2-5', title: 'Último Sinal Verde', kind: 'main', requires: ['2-4'], summary: 'Derrotar o SENTINELA VIÁRIO e abrir o caminho para o Pântano.',
    stages: [
      { id: 'enter', type: 'reach', target: 'r_arena25', text: 'Entre no cruzamento do Sentinela', waypoint: 'r_arena25' },
      { id: 'boss', type: 'boss', target: 'B02', text: 'Derrote o SENTINELA VIÁRIO', waypoint: 'boss' },
      { id: 'loot', type: 'collect', target: 'P19', text: 'Recolha as Esteiras LAGARTA', waypoint: 'drop' },
      { id: 'equip', type: 'equip', target: 'P19', text: 'Equipe as Esteiras na estação de troca', waypoint: 'term_arena2' },
      { id: 'gate', type: 'reach', target: 'r_swamp', text: 'Siga o viaduto até a zona úmida', waypoint: 'r_swamp' },
    ],
    rewards: { xp: 500, circuit: 1, alloy: 4 }, unlocks: ['2-6'],
  },
  {
    id: 'S03', title: 'Sinais Perdidos', kind: 'side', requires: ['2-1'], summary: 'Use o Radar ECHO [F] para achar três transmissores escondidos e a antena velha.',
    stages: [
      { id: 'signals', type: 'count', target: 'signals', ids: ['sig_1', 'sig_2', 'sig_3'], count: 3, text: 'Ache os transmissores (Radar ECHO [F])', waypoint: 'signal' },
      { id: 'antenna', type: 'interact', target: 'old_antenna', text: 'Sintonize a antena velha', waypoint: 'old_antenna' },
    ],
    rewards: { scrap: 150, alloy: 2, cells: 2, circuit: 1 }, unlocks: [],
  },
);

// ---------------- Episódio 3 — Pântano Químico (GDD §8.4) ----------------
QUESTS.push(
  {
    id: '2-6', title: 'Viaduto da Zona Úmida', kind: 'main', requires: ['2-5'], summary: 'Cruzar o fim do viaduto rumo ao Pântano Químico.',
    stages: [{ id: 'exit', type: 'reach', target: 'r_w3', text: 'Siga o viaduto — rumo ao Pântano Químico', waypoint: 'r_w3' }],
    rewards: { xp: 80 }, unlocks: ['3-1'],
  },
  {
    id: '3-1', title: 'Zona de Vazamento', kind: 'main', requires: ['2-6'], summary: 'Vestir o traje provisório, atravessar três comportas com tempo limitado e fechar a válvula-mestra.',
    stages: [
      { id: 'suit', type: 'interact', target: 'suit_locker', text: 'Vista o traje provisório no armário', waypoint: 'suit_locker' },
      { id: 'locks', type: 'reach', target: 'r_locks_end', text: 'Atravesse as três comportas (verde = aberta)', waypoint: 'r_locks_end' },
      { id: 'valve', type: 'interact', target: 'valve_main', text: 'Feche a válvula-mestra do vazamento', waypoint: 'valve_main' },
    ],
    rewards: { scrap: 180, alloy: 1, xp: 200 }, unlocks: ['3-2', 'S05'],
  },
  {
    id: '3-2', title: 'A Estufa de LÍRIA', kind: 'main', requires: ['3-1'], summary: 'Ajudar LÍRIA: puzzle de irrigação (4 válvulas em ordem) e três bombas de filtragem.',
    stages: [
      { id: 'enter', type: 'reach', target: 'r_greenhouse', text: 'Entre na Estufa', waypoint: 'r_greenhouse' },
      { id: 'talk', type: 'interact', target: 'liria', text: 'Fale com LÍRIA', waypoint: 'liria' },
      { id: 'valves', type: 'count', target: 'valves', ids: ['valve_b', 'valve_r', 'valve_g', 'valve_y'], count: 4, text: 'Gire as válvulas na ordem das luzes: AZUL, VERMELHA, VERDE, AMARELA', waypoint: 'valve' },
      { id: 'pumps', type: 'count', target: 'pumps', ids: ['pump_a', 'pump_b', 'pump_c'], count: 3, text: 'Religue as três bombas de filtragem', waypoint: 'pump' },
      { id: 'report', type: 'interact', target: 'liria', text: 'Volte a falar com LÍRIA', waypoint: 'liria' },
    ],
    rewards: { scrap: 240, alloy: 2, xp: 260, circuit: 1 }, unlocks: ['3-3', 'S06'],
  },
  {
    id: '3-3', title: 'Raízes de Metal', kind: 'main', requires: ['3-2'], summary: 'Subir pelas rotas elevadas e destruir três ninhos de vespas-drone.',
    stages: [
      { id: 'enter', type: 'reach', target: 'r_roots', text: 'Siga para as Raízes de Metal', waypoint: 'r_roots' },
      { id: 'nests', type: 'count', target: 'nests', ids: ['nest_a', 'nest_b', 'nest_c'], count: 3, text: 'Destrua os três ninhos', waypoint: 'nest' },
      { id: 'back', type: 'reach', target: 'r_roots_exit', text: 'Desça para o Jardim Contaminado', waypoint: 'r_roots_exit' },
    ],
    rewards: { scrap: 280, alloy: 2, cells: 2, xp: 300 }, unlocks: ['3-4'],
  },
  {
    id: '3-4', title: 'Jardim Contaminado', kind: 'main', requires: ['3-3'], summary: 'Coletar o catalisador de isolamento e levá-lo ao purificador. Escolha a rota: lama ou passarelas.',
    stages: [
      { id: 'enter', type: 'reach', target: 'r_garden', text: 'Entre no Jardim Contaminado', waypoint: 'r_garden' },
      { id: 'catalyst', type: 'interact', target: 'catalyst_pod', text: 'Colete o catalisador de isolamento', waypoint: 'catalyst_pod' },
      { id: 'purifier', type: 'interact', target: 'purifier', text: 'Leve o catalisador ao purificador', waypoint: 'purifier' },
    ],
    rewards: { scrap: 320, alloy: 3, xp: 340, circuit: 1 }, unlocks: ['3-5'],
  },
  {
    id: '3-5', title: 'Coração Ácido', kind: 'main', requires: ['3-4'], summary: 'Vencer a MATRIARCA CORROSIVA, equipar a Carcaça ÂMBAR e ativar os propulsores da torre.',
    stages: [
      { id: 'enter', type: 'reach', target: 'r_arena35', text: 'Entre no Coração Ácido', waypoint: 'r_arena35' },
      { id: 'boss', type: 'boss', target: 'B03', text: 'Derrote a MATRIARCA CORROSIVA', waypoint: 'boss' },
      { id: 'loot', type: 'collect', target: 'P25', text: 'Recolha a Carcaça ÂMBAR', waypoint: 'drop' },
      { id: 'equip', type: 'equip', target: 'P25', text: 'Equipe a Carcaça ÂMBAR na estação de troca', waypoint: 'term_arena3' },
      { id: 'tower', type: 'interact', target: 'tower_console', text: 'Ative o console dos propulsores da torre', waypoint: 'tower_console' },
      { id: 'loot2', type: 'collect', target: 'P21', text: 'Recolha os Propulsores VENTO', waypoint: 'drop' },
      { id: 'equip2', type: 'equip', target: 'P21', text: 'Equipe os Propulsores VENTO (pernas)', waypoint: 'term_arena3' },
      { id: 'ascend', type: 'reach', target: 'r_tower_top', text: 'Suba ao topo da torre com o salto duplo', waypoint: 'r_tower_top' },
    ],
    rewards: { xp: 700, circuit: 1, alloy: 4 }, unlocks: [],
  },
  {
    id: 'S05', title: 'Vazamentos Menores', kind: 'side', requires: ['3-1'], summary: 'Selar quatro vazamentos escondidos pelo pântano (reputação com LÍRIA).',
    stages: [{ id: 'leaks', type: 'count', target: 'leaks', ids: ['leak_1', 'leak_2', 'leak_3', 'leak_4'], count: 4, text: 'Sele os vazamentos', waypoint: 'leak' }],
    rewards: { scrap: 220, cells: 1, circuit: 1, xp: 160 }, unlocks: [],
  },
  {
    id: 'S06', title: 'Viveiro Mecânico', kind: 'side', requires: ['3-2'], summary: 'Proteger o controlador do viveiro de mudas contra vespas por 40 segundos.',
    stages: [
      { id: 'start', type: 'interact', target: 'nursery_ctrl', text: 'Ative o controlador do viveiro e defenda-o', waypoint: 'nursery_ctrl' },
      { id: 'done', type: 'reach', target: 'nursery_done', text: 'Defenda o viveiro até o fim', waypoint: 'nursery_ctrl' },
    ],
    rewards: { cells: 4, alloy: 2, circuit: 1, xp: 220 }, unlocks: [],
  },
);
export const QUEST_BY_ID: Record<string, QuestDef> = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
