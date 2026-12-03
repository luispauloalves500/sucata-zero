// E2E do Episódio 3 (Pântano Químico): do fim do Episódio 2 até o final do Episódio 3, desktop e celular.
// Uso: URL=http://localhost:4173/ node tests/browser/e2e3.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const URL = process.env.URL || 'http://localhost:4173/';
const SHOTS = process.env.SHOTS || '/workspace/sucata-shots/ep3/local';
const OFF = 2000;
fs.mkdirSync(SHOTS, { recursive: true });
const exe = process.env.CHROME || '/usr/bin/google-chrome';
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failures = 0; const results = [];
const ok = (name, cond, extra = '') => { const line = `${cond ? '✔' : '✘'} ${name}${extra ? ' — ' + extra : ''}`; results.push(line); console.error(line); if (!cond) failures++; };
const S = (page, fn, arg) => page.evaluate(fn, arg);
const wait = async (page, ms) => {
  const t0 = await S(page, () => __SZ.time);
  await page.waitForTimeout(ms);
  try { await page.waitForFunction(([t0, s]) => __SZ.mode !== 'play' || __SZ.time >= t0 + s, [t0, ms / 1000], { timeout: ms * 6 + 2000, polling: 50 }); } catch {}
};
const shot = (page, name) => page.screenshot({ path: `${SHOTS}/${name}.png` });
const tp = (page, x, y, z, h = 0) => S(page, ([x, y, z, h]) => __SZ.teleport(x, y, z, h), [x, y, z, h]);
const closeMenus = (page) => S(page, () => __SZ.closeMenus());
const mk = (page, id) => S(page, (id) => __SZ.marker(id), id);
const near = async (page, id, dz = 1.2, h = 0) => { const m = await mk(page, id); await tp(page, m.x, m.y > 2 ? m.y - 0.9 : 0.1, m.z - dz, h); await wait(page, 250); return m; };
const quest = (page, id) => S(page, (id) => __SZ.quest(id), id);
const flags = (page) => S(page, () => __SZ.flags());
const hz = (page) => S(page, () => __SZ.hazard());
process.on('uncaughtException', (e) => { console.log(results.join('\n')); console.log('EXCEÇÃO:', e); process.exit(1); });
process.on('unhandledRejection', (e) => { console.log(results.join('\n')); console.log('EXCEÇÃO:', e); process.exit(1); });

async function open(viewport, mobile = false) {
  const ctx = await browser.newContext(mobile ? { viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => errs.push('requestfailed: ' + r.url()));
  await page.goto(URL);
  await page.waitForFunction(() => window.__SZ && window.__SZ.mode === 'title', null, { timeout: 120000 });
  return { ctx, page, errs };
}
async function enterEp3(page) {
  await S(page, () => __SZ.newGame('standard')); await wait(page, 1800);
  await S(page, () => { __SZ.completeEp2(); __SZ.reload(); }); await wait(page, 1500);
  ok('ponte: save do fim do Ep2 abre na Cidade Morta (mundo 2)', (await S(page, () => __SZ.world())) === 2);
  ok('2-6 ativa', (await quest(page, '2-6')).state === 'active');
  const m = await mk(page, 'r_w3');
  await tp(page, m.x, 0.1, m.z, 0); await wait(page, 600);
  ok('2-6: cruzar o viaduto conclui a missão-ponte', (await quest(page, '2-6')).state === 'complete');
  await page.waitForFunction(() => __SZ.world() === 3 && __SZ.mode === 'play', null, { timeout: 20000 }).catch(() => {});
  await wait(page, 1500);
  ok('troca para o Pântano Químico (mundo 3)', (await S(page, () => __SZ.world())) === 3);
  ok('3-1 ativa', (await quest(page, '3-1')).state === 'active');
}
async function collectDrop(page, id) {
  const has = async () => (await S(page, () => __SZ.state())).inventory.parts.some((x) => x.itemId === id);
  if (await has()) return true;
  let d = null;
  for (let i = 0; i < 20 && !d; i++) { d = (await S(page, () => __SZ.drops())).find((x) => x.itemId === id); if (!d) await wait(page, 250); }
  if (d) { await tp(page, d.x, Math.max(0.1, d.y - 0.6), d.z, 0); await wait(page, 700); }
  return await has();
}
async function interactIn(page, id, dz = 1.2) { await near(page, id, dz); const r = await S(page, () => __SZ.interactNearest()); await wait(page, 400); return r; }
const alive = (page) => S(page, () => __SZ.enemies());
const gateOpen = (page, id) => S(page, (id) => __SZ.gate(id), id);

// ---------------------------------------------------------------- desktop
{
  const { page, errs, ctx } = await open({ width: 1280, height: 720 });
  await enterEp3(page);
  await wait(page, 2500); await shot(page, '60-w3-chegada');
  // geometria: alturas de plataformas e rampas (sem itens enterrados nem buracos)
  {
    const probes = [[0, 0, 10, 0], [0, 0.9, 280, 0.9], [-8, 0.9, 290, 0.9], [-17, 0.9, 300, 0.9], [-7, 0.9, 313, 0.9], [3, 0.9, 325, 0.9], [12, 0.9, 338, 0.9], [1, 0.9, 351, 0.9], [-11, 0.9, 364, 0.9], [-19, 0.9, 378, 0.9], [-9, 0.9, 391, 0.9], [0, 0.9, 403, 0.9], [-43, 4.5, 301, 4.5], [40, 4.5, 338, 4.5], [-43, 4.5, 378, 4.5], [-23, 0.9, 478, 0.9], [23, 0.9, 478, 0.9], [-40, 0.9, 478, 0.9], [41, 0.9, 485, 0.9], [0, 0.9, 574, 0.9], [-14, 0.9, 598, 0.9], [14, 0.9, 598, 0.9], [0, 0.9, 619, 0.9], [0, 2.2, 661, 2.2], [0, 4.4, 671, 4.4], [3, 0, 646, 0], [-26.5, 1.0, 156, 1.0], [-15, 0, 100, 0]];
    const bad = [];
    for (const [x, , z, want] of probes) { const h = await S(page, ([x, z]) => __SZ.ray(x + 2000, 20, z), [x, z]); if (h === null || Math.abs((20 - h) - want) > 0.2) bad.push(`${x},${z}: ${h === null ? 'nulo' : (20 - h).toFixed(2)} ≠ ${want}`); }
    ok('geometria: topos de plataformas e chão nos pontos-chave', bad.length === 0, bad.join('; '));
    // itens/spawns não podem estar dentro de prédios (raio de cima → não deve estar acima do ponto)
    const lay = await S(page, () => __SZ.layout());
    const buried = [];
    for (const it of lay.items) { const h = await S(page, ([x, z]) => __SZ.ray(x, 30, z), [it.x, it.z]); if (h !== null && 30 - h > it.y + 1.6 && !['catalyst_pod'].includes(it.id)) buried.push(`${it.id} y${it.y.toFixed(1)} chão ${(30 - h).toFixed(1)}`); }
    for (const sp of lay.spawns) { const h = await S(page, ([x, z]) => __SZ.ray(x, 30, z), [sp.x, sp.z]); if (h !== null && 30 - h > (sp.y || 0) + 1.2) buried.push(`${sp.id} y${(sp.y || 0).toFixed(1)} chão ${(30 - h).toFixed(1)}`); }
    ok('geometria: itens e inimigos não nascem dentro de blocos', buried.length === 0, buried.join('; '));
  }
  // 3-1: traje, comportas, válvula-mestra
  {
    const hz0 = await hz(page);
    ok('barra de exposição existe e começa zerada', hz0.expo === 0);
    await tp(page, OFF + 0, 0.1, 36, 0); await wait(page, 3200);
    const bare = await hz(page);
    ok('ácido sem traje: exposição sobe depressa', bare.expo > 10, `${bare.expo.toFixed(0)}%`);
    await shot(page, '61-acido-sem-traje');
    await tp(page, OFF - 8, 0.1, 8, 0); await wait(page, 3000);
    ok('fora do ácido a exposição cai', (await hz(page)).expo < bare.expo - 8);
    await interactIn(page, 'suit_locker', 1.6);
    ok('armário: traje provisório vestido', (await flags(page)).suit_on === true && (await quest(page, '3-1')).stage >= 1);
    ok('traje reduz o acúmulo (proteção 0.5)', Math.abs((await hz(page)).prot - 0.5) < 0.01);
    // as comportas ciclam (abrem e fecham)
    const seen = new Set();
    for (let i = 0; i < 14; i++) { seen.add(`${await gateOpen(page, 'lock_1')}`); await wait(page, 700); }
    ok('comporta 1 abre e fecha em ciclo', seen.size === 2);
    // atravessa de verdade: corre pelo canal e espera as comportas
    await tp(page, OFF + 0, 0.1, 20, 0); await wait(page, 300);
    await S(page, () => __SZ.resetPeak());
    let reached = false; const t0 = Date.now(); const g0 = await S(page, () => __SZ.time);
    while (!reached && Date.now() - t0 < 400000 && (await S(page, () => __SZ.time)) - g0 < 90) {
      const p = await S(page, () => __SZ.player());
      const gz = [46, 70, 94].find((z) => z > p.z - 0.4);
      const closedAhead = gz !== undefined && gz - p.z < 7 && !(await gateOpen(page, 'lock_' + ([46, 70, 94].indexOf(gz) + 1)));
      await S(page, (m) => __SZ.move(0, m), closedAhead ? 0 : 1);
      if ((await quest(page, '3-1')).stage >= 2) reached = true;
      await page.waitForTimeout(120);
    }
    await S(page, () => __SZ.move(0, 0));
    const pk = (await S(page, () => __SZ.ep3())).peak;
    ok('atravessar as três comportas correndo (sem teleporte)', reached, `${((Date.now() - t0) / 1000).toFixed(0)} s reais`);
    ok('travessia com traje não estoura a exposição', pk < 100, `pico ${pk.toFixed(0)}%`);
    await shot(page, '62-comportas-fim');
    ok('3-1: sala de controle alcançada', (await quest(page, '3-1')).stage === 2);
    await S(page, () => __SZ.killAll());
    await interactIn(page, 'mem_m10'); await wait(page, 500); await closeMenus(page);
    ok('registro m10 (ordem de contenção) coletado', (await S(page, () => __SZ.state())).collectibles.includes('mem:m10') || (await S(page, () => __SZ.state())).collectibles.includes('mem_m10'));
    await interactIn(page, 'valve_main', 1.5); await wait(page, 600);
    ok('válvula-mestra fechada: 3-1 concluída', (await quest(page, '3-1')).state === 'complete');
    ok('3-2 e S05 ativas', (await quest(page, '3-2')).state === 'active' && (await quest(page, 'S05')).state === 'active');
    const zs = await S(page, () => __SZ.zones());
    ok('canal seca depois da válvula', zs.filter((z) => /^canal/.test(z.id)).every((z) => !z.on));
    ok('comportas ficam abertas', (await gateOpen(page, 'lock_1')) && (await gateOpen(page, 'lock_3')));
  }
  // S05: vazamentos (um aqui)
  await interactIn(page, 'leak_1', 1.6);
  ok('S05: vazamento 1 selado', (await flags(page))['used:leak_1'] === true);
  // 3-2: Estufa
  await near(page, 'r_greenhouse', 0); await wait(page, 700);
  ok('3-2: estufa alcançada', (await quest(page, '3-2')).stage >= 1);
  await S(page, () => __SZ.killAll());
  await tp(page, OFF + 0, 0.1, 172, 0); await wait(page, 600); await shot(page, '63-estufa-liria');
  await interactIn(page, 'liria', 2.2);
  ok('3-2: conversa com LÍRIA', (await quest(page, '3-2')).stage >= 2);
  await wait(page, 600);
  // puzzle das válvulas: ordem errada reinicia
  await interactIn(page, 'valve_r', 1.4);
  ok('válvula fora de ordem não conta', (await flags(page))['used:valve_r'] !== true);
  await interactIn(page, 'valve_b', 1.4); await interactIn(page, 'valve_r', 1.4); await interactIn(page, 'valve_y', 1.4);
  ok('ordem errada no meio reinicia a sequência', (await flags(page))['used:valve_b'] !== true && (await flags(page)).valves_done !== true);
  for (const v of ['valve_b', 'valve_r', 'valve_g', 'valve_y']) await interactIn(page, v, 1.4);
  ok('válvulas na ordem AZUL→VERMELHA→VERDE→AMARELA concluem o puzzle', (await flags(page)).valves_done === true && (await quest(page, '3-2')).stage === 3);
  await shot(page, '64-valvulas-ok');
  // bombas: desligam os canais ácidos
  const zA = await S(page, () => __SZ.zones());
  ok('canais da estufa ainda são ácido antes das bombas', zA.filter((z) => /^ch_/.test(z.id)).every((z) => z.on));
  await tp(page, OFF - 26.5, 1.0, 156, Math.PI / 2); await wait(page, 600);
  await shot(page, '65-bomba');
  for (const pid of ['pump_a', 'pump_b', 'pump_c']) { const m = await mk(page, pid); await tp(page, m.x + (m.x < OFF ? 2.2 : -2.2), 1.0, m.z, m.x < OFF ? -Math.PI / 2 : Math.PI / 2); await wait(page, 300); await S(page, (id) => __SZ.interact(id), pid); await wait(page, 500); }
  ok('3 bombas religadas → canais secam', (await S(page, () => __SZ.zones())).filter((z) => /^ch_/.test(z.id)).every((z) => !z.on));
  ok('3-2: etapa do relatório', (await quest(page, '3-2')).stage === 4);
  await interactIn(page, 'liria', 2.2); await wait(page, 600);
  ok('3-2 concluída → 3-3 e S06 ativas', (await quest(page, '3-2')).state === 'complete' && (await quest(page, '3-3')).state === 'active' && (await quest(page, 'S06')).state === 'active');
  // S06: viveiro
  await interactIn(page, 'nursery_ctrl', 2.4); await wait(page, 1500);
  await shot(page, '66-viveiro');
  let nurDone = false;
  for (let i = 0; i < 40 && !nurDone; i++) {
    await wait(page, 2500);
    nurDone = (await quest(page, 'S06')).state === 'complete';
    const e = await alive(page);
    if (!nurDone && e.length && (await S(page, () => __SZ.time)) > 0) await S(page, () => __SZ.killAll());
  }
  ok('S06: viveiro defendido (40 s, 3 ondas)', nurDone);
  // 3-3: raízes e ninhos
  await near(page, 'r_roots', 0); await wait(page, 700);
  ok('3-3: raízes alcançadas', (await quest(page, '3-3')).stage >= 1);
  await shot(page, '67-lagoa');
  {
    // ninhos soltam vespas e são alvos reais
    await tp(page, OFF - 43, 4.5, 296, 0); await wait(page, 10500);
    ok('ninho solta vespas', (await alive(page)).some((e) => e.def === 'E15'));
    await shot(page, '68-ninho');
    await S(page, () => __SZ.killAll());
    ok('ninho recebe dano e cai', await (async () => { for (let i = 0; i < 6; i++) await S(page, () => __SZ.damageNest('nest_a', 120)); await wait(page, 300); return (await S(page, () => __SZ.ep3())).nests.find((n) => n.id === 'nest_a') === undefined || !(await S(page, () => __SZ.ep3())).nests.find((n) => n.id === 'nest_a').alive; })());
    await S(page, () => __SZ.damageNest('nest_b', 9999)); await S(page, () => __SZ.damageNest('nest_c', 9999)); await wait(page, 800);
    ok('3 ninhos destruídos → próxima etapa', (await quest(page, '3-3')).stage === 2);
    await S(page, () => __SZ.killAll());
    await interactIn(page, 'leak_3', 1.6);
    ok('S05: vazamento 3 (torre do ninho)', (await flags(page))['used:leak_3'] === true);
    // sem traje/proteção a lagoa mata devagar; com traje não — mede o ácido sob a plataforma
    await tp(page, OFF + 20, 0.1, 360, 0); await wait(page, 2200);
    ok('lagoa é ácida', (await hz(page)).zone === 'acid');
    await tp(page, OFF + 0, 0.9, 280, 0); await wait(page, 800);
    ok('plataformas de passarela são seguras', (await hz(page)).zone === null);
    await near(page, 'r_roots_exit', 0); await wait(page, 700);
    ok('3-3 concluída → 3-4', (await quest(page, '3-3')).state === 'complete' && (await quest(page, '3-4')).state === 'active');
  }
  // 3-4: jardim
  await near(page, 'r_garden', 0); await wait(page, 700);
  await S(page, () => __SZ.killAll());
  await tp(page, OFF + 0, 0.1, 470, 0); await wait(page, 1500);
  { const h = await hz(page); ok('lama contamina e freia (sem esteiras)', h.zone === 'mud' && Math.abs(h.env - 0.5) < 0.05, `env ${h.env}`); }
  await shot(page, '69-lama');
  await S(page, () => __SZ.givePart('P19')); await S(page, () => __SZ.equipItem('P19')); await wait(page, 1200);
  await wait(page, 600);
  { const h = await hz(page); ok('Esteiras LAGARTA vencem a lama', h.env > 0.85, `env ${h.env}`); }
  await S(page, () => __SZ.killAll());
  await tp(page, OFF - 40, 0.9, 478, 0); await wait(page, 1800);
  ok('nuvem de esporos expõe o jogador', (await hz(page)).zone === 'spore' || (await hz(page)).expo > 1);
  await shot(page, '70-catalisador');
  await interactIn(page, 'catalyst_pod', 1.6); await wait(page, 400);
  ok('catalisador coletado', (await flags(page)).cat_got === true && (await quest(page, '3-4')).stage === 2);
  await tp(page, OFF + 40, 0.9, 505, 0); await wait(page, 800);
  await interactIn(page, 'leak_4', 1.6);
  ok('S05: vazamento 4', (await flags(page))['used:leak_4'] === true);
  await tp(page, OFF + 31, 0.1, 241, 0); await wait(page, 800);
  await interactIn(page, 'leak_2', 1.6);
  ok('S05: vazamento 2 (estufa)', (await flags(page))['used:leak_2'] === true);
  await tp(page, OFF + 40, 0.9, 470, 0); await wait(page, 300);
  await S(page, () => __SZ.givePart('P05')); await S(page, () => __SZ.equipItem('P05')); await wait(page, 1000);
  await S(page, () => __SZ.killAll());
  await tp(page, OFF + 0, 0.1, 524, Math.PI); await wait(page, 500);
  await interactIn(page, 'purifier', 3.0); await wait(page, 700);
  ok('purificador ativado: 3-4 concluída', (await quest(page, '3-4')).state === 'complete' && (await flags(page)).purified === true);
  ok('portão da arena abre', (await gateOpen(page, 'gate_arena3')) === true);
  ok('S05 concluída (4 vazamentos)', (await quest(page, 'S05')).state === 'complete');
  await shot(page, '71-purificador');
  // 3-5: Matriarca
  await S(page, () => __SZ.grant({ scrap: 300, alloy: 5 }));
  await near(page, 'r_arena35', 0); await wait(page, 600);
  ok('3-5: entrada da arena', (await quest(page, '3-5')).stage >= 1);
  await tp(page, OFF + 0, 0.9, 574, 0); await wait(page, 4200);
  { const b0 = await S(page, () => __SZ.boss()); ok('luta com a MATRIARCA começa', !!b0 && b0.fight); }
  await wait(page, 3500); await shot(page, '72-matriarca');
  for (let i = 0; i < 14 && (await S(page, () => __SZ.boss())).phase < 2; i++) { await S(page, () => __SZ.damageBoss(160)); await wait(page, 300); }
  ok('Matriarca: fase 2 (esporos)', (await S(page, () => __SZ.boss())).phase >= 2);
  await wait(page, 3000); await shot(page, '73-matriarca-fase2');
  { const h0 = (await S(page, () => __SZ.boss())).hp; await S(page, () => __SZ.damageBoss(500)); await wait(page, 200);
    const dmg = h0 - (await S(page, () => __SZ.boss())).hp; ok('fase 2: tanques protegem a Matriarca (dano reduzido)', dmg < 250, `${dmg} de 500`); }
  await S(page, () => __SZ.killGenerators()); await wait(page, 600);
  for (let i = 0; i < 16 && (await S(page, () => __SZ.boss())).phase < 3; i++) { await S(page, () => __SZ.damageBoss(160)); await wait(page, 300); }
  ok('Matriarca: fase 3 (quebra)', (await S(page, () => __SZ.boss())).phase === 3);
  await wait(page, 3500); await shot(page, '74-matriarca-fase3');
  { // câmera não entra no corpo da Matriarca
    const bb = await S(page, () => __SZ.boss()); await tp(page, bb.x, 0.9, bb.z - 3.4, 0); await wait(page, 1500);
    const cp = await S(page, () => __SZ.camPos()); const bb2 = await S(page, () => __SZ.boss());
    const d = Math.hypot(cp.x - bb2.x, cp.z - bb2.z);
    ok('câmera fora do corpo da Matriarca', d > 2.4 || cp.y > 5.6, `dist ${d.toFixed(1)} m, y ${cp.y.toFixed(1)}`);
  }
  for (let i = 0; i < 30 && (await S(page, () => __SZ.boss()))?.alive; i++) { await S(page, () => __SZ.damageBoss(260)); await wait(page, 250); await S(page, () => __SZ.heal?.()); }
  ok('Matriarca derrotada', !(await S(page, () => __SZ.boss())).alive);
  await wait(page, 3500);
  ok('saída da arena abre', (await gateOpen(page, 'gate_exit3')) === true);
  ok('Carcaça ÂMBAR (P25) coletada', await collectDrop(page, 'P25'));
  await S(page, () => __SZ.killAll());
  await near(page, 'term_arena3', 2.5); await interactIn(page, 'term_arena3', 2.5); await closeMenus(page); await wait(page, 300);
  await S(page, () => __SZ.equipItem('P25')); await wait(page, 1200);
  ok('ÂMBAR equipada (resistência à corrosão)', (await S(page, () => __SZ.stats())).abilities.includes('corrosionRes'));
  await shot(page, '75-ambar');
  { await S(page, () => __SZ.resetPeak()); await tp(page, OFF + 0, 0.1, 600, 0); await wait(page, 1500); }
  { const pr = (await hz(page)).prot; ok('ÂMBAR + máscara + traje: acúmulo quase nulo', pr < 0.05, `prot ${pr.toFixed(3)}`); }
  await interactIn(page, 'tower_console', 1.4); await wait(page, 800);
  ok('console da torre ativa os propulsores', (await flags(page)).tower_on === true);
  ok('Propulsores VENTO (P21) coletados', await collectDrop(page, 'P21'));
  await shot(page, '76-torre');
  await near(page, 'term_arena3', 2.5); await interactIn(page, 'term_arena3', 2.5); await closeMenus(page);
  await S(page, () => __SZ.equipItem('P21')); await wait(page, 1200);
  ok('VENTO equipado (salto duplo)', (await S(page, () => __SZ.stats())).abilities.includes('doubleJump'));
  // salto duplo de verdade: do chão até o degrau de 2,2 m
  await tp(page, OFF + 0, 0.1, 654.4, 0); await wait(page, 700);
  { let up = false;
    for (let a = 0; a < 5 && !up; a++) {
      await tp(page, OFF + 0, 0.1, 654.4, 0); await wait(page, 500);
      await S(page, () => __SZ.move(0, 1)); await S(page, () => __SZ.press('jump', 120)); await page.waitForTimeout(260);
      await S(page, () => __SZ.press('jump', 120)); await page.waitForTimeout(1600);
      await S(page, () => __SZ.move(0, 0));
      up = (await S(page, () => __SZ.player())).y > 1.8;
    }
    ok('salto duplo real alcança o degrau de 2,2 m', up);
    await shot(page, '77-salto-duplo');
    let up2 = false;
    for (let a = 0; a < 5 && !up2; a++) {
      await tp(page, OFF + 0, 2.3, 664.4, 0); await wait(page, 500);
      await S(page, () => __SZ.move(0, 1)); await S(page, () => __SZ.press('jump', 120)); await page.waitForTimeout(260);
      await S(page, () => __SZ.press('jump', 120)); await page.waitForTimeout(1600);
      await S(page, () => __SZ.move(0, 0));
      up2 = (await S(page, () => __SZ.player())).y > 4.0;
    }
    ok('salto duplo real alcança o topo (4,4 m)', up2);
  }
  { let pp = await S(page, () => __SZ.player());
    for (let i = 0; i < 20 && pp.z < 671 && (await quest(page, '3-5')).state !== 'complete'; i++) { await S(page, () => __SZ.move(0, 1)); await page.waitForTimeout(150); pp = await S(page, () => __SZ.player()); }
    await S(page, () => __SZ.move(0, 0)); }
  await wait(page, 1500);
  { const pp = await S(page, () => __SZ.player()); const q35 = await quest(page, '3-5');
    ok('3-5 concluída: topo da torre', q35.state === 'complete', `pos ${pp.x.toFixed(1)},${pp.y.toFixed(2)},${pp.z.toFixed(1)} estágio ${q35.stage}`); }
  ok('tela final do Episódio 3', (await S(page, () => __SZ.mode)) === 'ending');
  await wait(page, 6000); await shot(page, '78-final-ep3');
  // salvar e carregar no mundo 3
  await closeMenus(page); await wait(page, 500);
  await S(page, () => __SZ.save('slot3')); await wait(page, 500);
  await page.reload();
  await page.waitForFunction(() => window.__SZ && window.__SZ.mode === 'title', null, { timeout: 120000 });
  await S(page, () => __SZ.load('slot3')); await wait(page, 2800);
  ok('save/load restaura o Pântano Químico', (await S(page, () => __SZ.world())) === 3 && (await S(page, () => __SZ.mode)) === 'play');
  ok('save/load: estado de puzzles e chefe mantido', (await S(page, () => __SZ.state())).bossFlags.B03 === true && (await gateOpen(page, 'gate_exit3')) === true && (await gateOpen(page, 'lock_2')) === true && (await flags(page)).valves_done === true);
  ok('save/load: canal seco e ninhos destruídos', (await S(page, () => __SZ.zones())).filter((z) => /^canal/.test(z.id)).every((z) => !z.on) && (await S(page, () => __SZ.ep3())).nests.length === 0);
  // morte no mundo 3 (exposição letal)
  await S(page, () => __SZ.killPlayer()); await wait(page, 2300);
  ok('morte mostra tela', (await S(page, () => __SZ.screen())).includes('death'));
  await page.click('.death .mbtn'); await wait(page, 1200);
  ok('reativa no terminal do mundo 3', (await S(page, () => __SZ.mode)) === 'play' && (await S(page, () => __SZ.player())).x > 1900);
  ok('exposição zera ao reviver', (await hz(page)).expo === 0);
  const e = await S(page, () => __SZ.errors);
  ok('sem erros internos do jogo (desktop)', e.length === 0, e.join(' | '));
  ok('sem erros de console (desktop)', errs.length === 0, errs.slice(0, 5).join(' | '));
  const rs = await S(page, () => __SZ.renderStats());
  results.push(`  render: ${rs.calls} draw calls, ${rs.tris} triângulos, perfil ${rs.profile}`);
  await ctx.close();
}

// ---------------------------------------------------------------- celular paisagem
{
  const { page, errs, ctx } = await open({ width: 844, height: 390 }, true);
  await page.tap('.title .mbtn'); await wait(page, 400);
  await page.tap('.diff .mbtn:nth-child(2)'); await wait(page, 2200);
  await enterEp3(page);
  await wait(page, 1500);
  ok('mobile: barra de exposição visível no pântano', await page.isVisible('.bar.expo'));
  await shot(page, '80-mobile-w3');
  const p0 = await S(page, () => __SZ.player());
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  await touch('touchStart', [{ x: 120, y: 300, id: 1 }]);
  for (let i = 1; i <= 6; i++) { await touch('touchMove', [{ x: 120, y: 300 - i * 9, id: 1 }]); await wait(page, 60); }
  await wait(page, 1200);
  await touch('touchEnd', [{ x: 120, y: 246, id: 1 }]);
  const p1 = await S(page, () => __SZ.player());
  ok('mobile: joystick anda no Pântano', Math.hypot(p1.x - p0.x, p1.z - p0.z) > 0.8, `${Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(2)} m`);
  await near(page, 'suit_locker', 1.6);
  ok('mobile: botão contextual no armário do traje', await page.isVisible('.tb-interact'));
  await page.tap('.tb-interact'); await wait(page, 900);
  ok('mobile: toque veste o traje', (await flags(page)).suit_on === true);
  await tp(page, OFF + 0, 0.1, 36, 0); await wait(page, 2500);
  ok('mobile: ácido sobe a exposição', (await hz(page)).expo > 3);
  await shot(page, '81-mobile-acido');
  await near(page, 'valve_main', 1.5);
  await S(page, () => { __SZ.completeEp2; });
  const e = await S(page, () => __SZ.errors);
  ok('sem erros (mobile)', e.length === 0 && errs.length === 0, [...e, ...errs].slice(0, 5).join(' | '));
  await ctx.close();
}
await browser.close();
console.log(results.join('\n'));
console.log(failures ? `\n${failures} FALHA(S)` : '\nTODOS OS TESTES E2E DO EPISÓDIO 3 PASSARAM');
process.exit(failures ? 1 : 0);
