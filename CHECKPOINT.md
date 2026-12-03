# SUCATA ZERO — CHECKPOINT DE DESENVOLVIMENTO

> **Data inicial:** 16/11/2026 · **Última atualização:** 03/12/2026
> **Estado:** EPISÓDIOS 1 (FERRO-VELHO 09), 2 (CIDADE MORTA) E 3 (PÂNTANO QUÍMICO) IMPLEMENTADOS, TESTADOS EM CHROMIUM HEADLESS E PUBLICADOS
> **Documento principal:** `docs/GDD.md` (GDD v1.0) · análise: `ANALISE.md` · revisão do Ep. 1: `docs/ANALISE-FASE1.md`
> **Repositório GitHub:** https://github.com/luispauloalves500/sucata-zero
> **Publicação:** https://luispauloalves500.github.io/sucata-zero/ (GitHub Actions → Pages)

## 1. Marco atual

**M0 + M1 + Episódios 1, 2 e 3 completos** (Ferro-Velho 09: 1-1…1-5 + ponte 1-6; Cidade Morta: 2-1…2-5, secundária S03, chefe SENTINELA VIÁRIO, Esteiras LAGARTA).
Pântano Químico: ponte 2-6, 3-1…3-5, S05/S06, chefe MATRIARCA CORROSIVA, Carcaça ÂMBAR, Propulsores VENTO. Próximo marco: **Episódio 4** (mundo 4 do GDD).

### Status geral

| Área | Estado | Evidência |
|---|---|---|
| GDD de campanha | ✅ especificado | `docs/GDD.md` |
| Repositório criado | ✅ | github.com/luispauloalves500/sucata-zero |
| Motor Three.js + Vite + TS | ✅ | `npm run build` sem erros (tsc strict) |
| Movimento + física (Rapier KCC) | ✅ | e2e: andar, pular, chão, teleportes sem atravessar |
| Câmera 3ª pessoa (oclusão, trava de alvo, ombro) | ✅ | e2e + screenshots |
| Modelo Z-01 + 13 peças + 5 inimigos + chefe + NPCs (GLB originais) | ✅ | `npm run models`, `npm run validate` (10 modelos) |
| IA e combate (combo, pesado, bloqueio/aparar, esquiva, estabilidade) | ✅ | e2e: dano real com golpes, chapa rompida com golpe pesado |
| Montagem de peças (corpo muda) | ✅ | e2e: clique real na UI equipa P11; braço visível |
| Oficina (equipar, fabricar, melhorar, desmontar) | ✅ | unit + e2e (fabricar Escudo de Porta) |
| Missões 1-1…1-5 + chefe | ✅ | e2e completo até a tela final |
| Secundárias S01/S02 | ✅ | e2e (3 ferramentas, guindaste, projeto P12, marcador secundário) + unit |
| Salvamento (IndexedDB, checksum, backup, migração, import/export) | ✅ | unit + e2e (recarregar página restaura estado) |
| HUD PC/celular + controles de toque | ✅ | e2e mobile 844×390: joystick, pulo, interação |
| Áudio (música generativa + SFX sintetizados) | ⚠ implementado, não ouvido em dispositivo real | — |
| Desempenho 60 FPS em hardware real | ⚠ não medido (headless usa SwiftShader/CPU) | e2e: ~470 draw calls / ~136k triângulos no fim (inclui sombra e bloom); celular usa perfil baixo sem pós |
| Ambientação / pós-processamento | ✅ | QA-002: env map, bloom+gradação, decalques, detritos, galpão com telhado, arena da Prensa — `/workspace/sucata-shots/v2/comparacao-antes-depois.jpg` |
| Publicação | ✅ | URL pública HTTP 200, carrega sem erros |

## 2. Próxima tarefa: EP4.1 — próximo mundo do GDD

1. Testar em celular real e PC com GPU; registrar FPS e ajustar perfis de qualidade.
2. Árvore de circuitos (pontos já são acumulados no save).
3. Mundo 4 (ver GDD). Animações próprias das esteiras/patins (hoje são anexos estáticos nos pés).
4. Predefinições de montagem (presets) e mais slots de habilidade.

## 3. Histórico de ciclos

### 2026-12-03 — EP3-001: Episódio 3 "Pântano Químico" + câmera do chefe
- Câmera (`5277d46`): nunca entra no corpo do chefe e recua/enquadra quando ele está perto (`src/engine/camera.ts` `avoid`); checada nos e2e do Sentinela e da Matriarca.
- Conteúdo: ponte 2-6, 3-1…3-5, S05, S06; 5 inimigos (E11–E15); chefe B03 MATRIARCA CORROSIVA (3 fases; tanques de ácido que blindam; ataques de chicote, cuspe, raízes, esporos e salto); peças P05, P25, P21 com `anim_*` por código; NPC LÍRIA; 3 memórias; final do episódio; música do pântano e da estufa.
- Sistemas: mundo 3 na mesma cena/física com deslocamento X=2000 (`src/world/level-w03.ts`, `src/app/ep3.ts`, `src/ai/boss3.ts`); perigos ambientais (`src/world/hazards.ts`: exposição 0–100 com proteção traje×filtro×ÂMBAR, ácido/esporos/lama, poças temporárias, projéteis); comportas por ciclo, puzzle de ordem, ninhos, defesa do viveiro; salto duplo/planeio; anti-softlock (traje provisório, canal seco após a válvula-mestra); save/continue guarda mundo, puzzles, ninhos e chefe.
- Testes: `tests/browser/e2e3.mjs` (desktop + celular), unitários de Ep3/perigos, sondas de geometria (itens/spawns fora de blocos).
- Deixado de fora: animação própria das esteiras, dublagem, modelo de lama/ácido com shader dedicado, Episódios 4–5.
- Pendências: FPS/som em aparelho real; balanceamento do Ep. 3 só com bot.

### 2026-12-03 — EP2-001: Episódio 2 "Cidade Morta" (Parte C) + animações/fases (Parte B)
- Objetivo: melhorar o funcionamento das fases e as animações do Ep. 1 e entregar o Episódio 2 inteiro do GDD.
- Parte B (commit `a25e68f`): passada por IK com contato real do pé, camada procedural (inclinação, olhar, aceleração), poses de ataque/golpe/morte refeitas, GLBs regenerados, teste de contato do pé. Parte A (`bc9a35e`): interpolação de render de inimigos/chefe, aviso de etapa concluída, dica de troca de peça, intro curta na nova tentativa.
- Parte C — conteúdo: missão-ponte 1-6 (saída do Ferro-Velho → troca de mundo com fade), 2-1…2-5, S03; 5 inimigos (E06 Guarda Semáforo com escudo frontal, E07 Drone Vigia que chama reforços, E08 Moto-Patrulha, E09 Torreta Urbana, E10 Perseguidor de Telhado), chefe B02 SENTINELA VIÁRIO (3 fases, geradores protetores, grades elétricas, pilares), 6 peças (P04 Radar ECHO, P09 Bobina de Arco, P13, P14, P19 Esteiras LAGARTA, P20), golpes novos (Serra de Faixa, Lança de Íon com ataque à distância), 3 memórias, cena final do episódio.
- Parte C — sistemas: mundo 2 construído na mesma cena/física com deslocamento X=1000 (`src/world/level-w02.ts`), troca de mundo por luz/névoa/céu (`src/app/ep2.ts`); ECHO [F] (revela objetos escondidos, recarga), Descarga [R], disjuntores, porta temporizada, trilhos magnéticos, trem + emboscada, upload em 3 ondas, reforços por sirene, chefe com reinício; botão ◉ no celular; save/continue guarda o mundo (`flags.world2`); saves antigos com 1-5 concluída ganham a 1-6.
- Arquivos novos: `src/app/ep2.ts`, `src/world/level-w02.ts`, `src/ai/boss2.ts`, `src/models/enemies2.ts`, `tests/browser/e2e2.mjs`, GLBs e06–e10 e b02.
- Correções achadas pelo e2e: caixa/transmissor do beco dentro da parede (beco agora é recortado), torretas dentro dos prédios do corredor, inimigos nas prateleiras do arquivo.
- Resultados (03/12/2026): `npm test` 31/31 ✔; `npm run validate` ✔ (19 peças, 14 missões, 10 inimigos, 16 modelos); `npm run build` ✔; `npm run test:movimento` ✔ (movimento suave em todas as áreas); e2e Ep.1 (`e2e.mjs`) desktop 1280×720 + celular 844×390 ✔ sem erros; e2e Ep.2 (`e2e2.mjs`) desktop + celular ✔ (ponte 1-6, 2-1…2-5, S03, chefe, save/load no mundo 2, morte, sem erros de console; ~510 draw calls / ~108k triângulos). Capturas: `/workspace/sucata-shots/ep2/partC/`.
- Deixado de fora de propósito: animações próprias das esteiras/patins, dublagem, cenas longas, Episódio 3.
- Pendências: FPS/som em aparelho real; bundle de 5 MB (Rapier); balanceamento do Ep. 2 só com bot.
- Próxima tarefa: EP3.1.

### 2026-11-24 — QA-002: análise crítica e polimento do Episódio 1
- Objetivo: analisar a fase 1 a fundo (bugs, navegação, visual, combate, HUD, celular, S01/S02) e corrigir/melhorar por prioridade.
- Base/repositório/commit: `main` a partir de `0ce1683`.
- Código e assets inspecionados: `src/world/*`, `src/app/game.ts`, `src/engine/*`, `src/ui/hud.ts`, `src/fx/particles.ts`, `src/models/*`, capturas `antes-*`.
- Problema e causa: ver `docs/ANALISE-FASE1.md` (câmera atravessando o Z-01; tarefas secundárias sem marcador — waypoint `tool` inexistente; chão único repetido; sem env map/pós; galpão sem telhado; arena lisa; HUD do celular sobreposto; guindaste não restaurado no load; S01/S02 fora do e2e).
- Arquivos alterados: `src/world/dressing.ts` (novo), `src/engine/env.ts` (novo), `src/fx/beacon.ts` (novo), `src/engine/renderer.ts`, `src/engine/camera.ts`, `src/world/level-w01.ts`, `src/world/textures.ts`, `src/world/builder.ts`, `src/fx/particles.ts`, `src/app/game.ts`, `src/ui/hud.ts`, `src/style.css`, `tests/browser/e2e.mjs`, `tests/browser/tour.mjs`, `tests/unit/core.test.ts`, `docs/ANALISE-FASE1.md`.
- Mudanças implementadas: ver tabela de status em `docs/ANALISE-FASE1.md` §4.
- Testes executados e resultados: `npm test` 22/22 ✔; `npm run validate` ✔; `npm run build` ✔; e2e Chromium headless desktop 1280×720 + celular 844×390: todas as verificações ✔ (inclui S01/S02, sem erros de console).
- Testes visuais / dispositivos: tour fixo antes/depois (`/workspace/sucata-shots/v2/antes-*`, `depois-*`, `comparacao-antes-depois.jpg`, `depois-mobile-*`). Dispositivos reais: **não testado**.
- Métricas reais: e2e ~470 draw calls/~136k triângulos (perfil médio, com sombra+bloom); FPS real **não medido**.
- Regressões: nenhuma conhecida.
- Deploy: sim — GitHub Pages via Actions (ver commit no histórico do git).
- Pendências: medir FPS em GPU real/celular; retrabalho de malhas/animações; reduzir bundle (Rapier); áudio em dispositivo.
- Próxima tarefa: EP2.1.

### 2026-11-16 — EP1-001: Episódio 1 jogável e publicado
- Objetivo: construir e publicar o primeiro episódio completo do GDD com o loop central funcionando.
- Base/repositório/commit: repositório novo `luispauloalves500/sucata-zero`, branch `main`.
- Código e assets inspecionados: GDD v1.0 e checkpoint DOC-001.
- Problema e causa: n/a (ciclo de criação).
- Arquivos alterados: projeto inteiro (`src/`, `tools/`, `public/assets/`, `tests/`, documentação, workflow do Pages).
- Mudanças implementadas: motor (render ACES, perfis de qualidade, escala dinâmica, contexto perdido), física Rapier, câmera, input teclado/mouse/gamepad/toque, modelos GLB por script com animações, IA com FSM + A* e limite de atacantes, combate, 13 peças em 6 slots, oficina, 7 missões, chefe em 3 fases, PÍXEL e FERRO-7, memórias, áudio generativo, saves robustos, menus/opções, tela de erro técnico copiável.
- Testes executados e resultados: `npm test` 20/20 ✔ (dano, inventário, oficina, missões, nível, saves, A*); `npm run validate` ✔; `npm run build` ✔; e2e Chromium headless desktop 1280×720 + mobile 844×390: todas as verificações ✔ (Episódio 1 do início à tela final, morte/renascimento, save/load, sem erros de console).
- Testes visuais / dispositivos: screenshots automáticos (título, combate, oficina antes/depois, chapa, triagem, emboscada, fabricação, chefe, guincho, final). Dispositivos reais: **não testado**.
- Métricas reais: carregamento até o título ~1–2 s local; GLBs 2,4 MB no total; cena ~210 draw calls / ~38k triângulos (perfil médio). FPS em hardware real: **não medido**.
- Regressões: nenhuma conhecida.
- Deploy: sim — GitHub Pages via Actions; URL acima.
- Pendências: teste em celular real, áudio em dispositivo, S01/S02 sem e2e, mundos 2–5.
- Próxima tarefa: EP2.1.

### 2026-11-16 — DOC-001: especificação inicial
- GDD v1.0 e checkpoint criados; nenhum código.

## 4. Modelo para atualização do checkpoint

```markdown
### AAAA-MM-DD — [ID e título]
- Objetivo:
- Base/repositório/commit:
- Código e assets inspecionados:
- Problema e causa:
- Arquivos alterados:
- Mudanças implementadas:
- Testes executados e resultados:
- Testes visuais / dispositivos:
- Métricas reais:
- Regressões:
- Deploy (sim/não; URL e commit, se aplicável):
- Pendências:
- Próxima tarefa:
```

## 5. Política para marcar conclusão

Não marcar como concluído por ter escrito código, gerado imagem, compilado parcialmente ou enviado arquivo não testado. Toda conclusão precisa de evidência correspondente; se ainda não houver ambiente ou acesso para testar, indicar explicitamente `não testado` e pendência.

## QA-003 — engasgo ao andar (corrigido)
- Causa: chão era um cuboide gigante (600×600 m) e o jogador era empurrado contra ele (vel.y = -2) a cada passo; o KCC do Rapier afundava a cápsula 1–8 cm e zerava o deslocamento horizontal em vários passos seguidos. Além disso o modelo não era interpolado entre passos físicos de 60 Hz (quadros congelados/tremidos).
- Correção: `physics.addGround` (heightfield plano), sem empurrão para baixo no chão (snap-to-ground cuida das descidas), interpolação prevPos→pos pelo acumulador, filtro de ±3 cm no Y visual.
- Regressão: `npm run test:movimento` (tests/browser/movement.mjs; MOBILE=1 para celular).
