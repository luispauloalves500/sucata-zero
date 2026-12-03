// E2E do Episódio 2 (Cidade Morta): do fim do Episódio 1 até o final do Episódio 2, desktop e celular.
// Uso: URL=http://localhost:4173/ node tests/browser/e2e2.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const URL = process.env.URL || 'http://localhost:4173/';
const SHOTS = process.env.SHOTS || '/workspace/sucata-shots/ep2/partC';
fs.mkdirSync(SHOTS, { recursive: true });
const exe = process.env.CHROME || '/usr/bin/google-chrome';
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failures = 0; const results = [];
const ok = (name, cond, extra = '') => { results.push(`${cond ? '✔' : '✘'} ${name}${extra ? ' — ' + extra : ''}`); if (!cond) failures++; };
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
const process_ = (n) => n;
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
async function enterEp2(page) {
  await S(page, () => __SZ.newGame('standard')); await wait(page, 1800);
  await S(page, () => __SZ.completeEp1());
  const m = await mk(page, 'r_end');
  await tp(page, m.x, 0.1, m.z, 0); await wait(page, 600);
  ok('1-6: cruzar a saída conclui a missão-ponte', (await quest(page, '1-6')).state === 'complete');
  await page.waitForFunction(() => __SZ.world() === 2 && __SZ.mode === 'play', null, { timeout: 20000 }).catch(() => {});
  await wait(page, 1500);
  ok('troca para a Cidade Morta (mundo 2)', (await S(page, () => __SZ.world())) === 2);
  ok('2-1 ativa', (await quest(page, '2-1')).state === 'active');
}
async function collectDrop(page, id) {
  const has = async () => (await S(page, () => __SZ.state())).inventory.parts.some((x) => x.itemId === id);
  if (await has()) return true;
  let d = null;
  for (let i = 0; i < 20 && !d; i++) { d = (await S(page, () => __SZ.drops())).find((x) => x.itemId === id); if (!d) await wait(page, 250); }
  if (d) { await tp(page, d.x, Math.max(0.1, d.y - 0.6), d.z, 0); await wait(page, 700); }
  return await has();
}
async function pressModule(page, a) {
  if (a === 'module') for (let i = 0; i < 40 && (await S(page, () => __SZ.ep2())).echoCd > 0; i++) await wait(page, 500); // espera a recarga do ECHO
  for (let i = 0; i < 3; i++) { await S(page, (a) => __SZ.press(a, 80), a); await wait(page, 500); if (a !== 'module' || (await S(page, () => __SZ.ep2())).echoT > 0) break; }
}
async function interactIn(page, id) { await near(page, id, 1.2); const r = await S(page, () => __SZ.interactNearest()); await wait(page, 400); return r; }

// ---------------------------------------------------------------- desktop
{
  const { page, errs, ctx } = await open({ width: 1280, height: 720 });
  await enterEp2(page);
  await shot(page, '30-w2-chegada');
  // 2-1
  await near(page, 'r_block', 0); await wait(page, 1800);
  ok('2-1: bloqueio alcançado', (await quest(page, '2-1')).stage >= 1);
  const en = await S(page, () => __SZ.enemies());
  ok('Guarda Semáforo presente', en.some((e) => e.def === 'E06' && e.tag === 'guard_q'));
  await shot(page, '31-guarda');
  for (let i = 0; i < 5 && (await S(page, () => __SZ.enemies())).some((e) => e.tag === 'guard_q'); i++) { await S(page, () => __SZ.damageEnemyTag('guard_q', 400)); await wait(page, 300); }
  ok('2-1: Guarda derrotado', (await quest(page, '2-1')).stage >= 2);
  await S(page, () => __SZ.killAll());
  const term = await near(page, 'term_transit', 2.5);
  await interactIn(page, 'term_transit');
  ok('terminal de trânsito ativado', (await flags(page))['term:term_transit'] === true);
  await closeMenus(page); await wait(page, 300);
  ok('Radar ECHO cai do terminal', await collectDrop(page, 'P04'));
  await S(page, () => __SZ.equipItem('P04')); await wait(page, 1200);
  ok('ECHO equipado (habilidade echo)', (await S(page, () => __SZ.stats())).abilities.includes('echo'));
  ok('2-1 concluída → 2-2 e S03 ativas', (await quest(page, '2-1')).state === 'complete' && (await quest(page, '2-2')).state === 'active' && (await quest(page, 'S03')).state === 'active');
  // ECHO revela caixa/transmissor escondidos
  await near(page, 'cache_p13', 3);
  let hid = await S(page, () => __SZ.hidden());
  ok('caixa escondida invisível antes do ECHO', hid.find((h) => h.id === 'cache_p13').vis === false);
  await S(page, () => __SZ.grant({ scrap: 0 }));
  await pressModule(page, 'module');
  hid = await S(page, () => __SZ.hidden());
  ok('ECHO [F] revela a caixa', hid.find((h) => h.id === 'cache_p13').rev === true);
  await shot(page, '32-echo');
  ok('ECHO tem recarga', (await S(page, () => __SZ.ep2())).echoCd > 0);
  await interactIn(page, 'cache_p13');
  ok('caixa lacrada dá o Fusível de Rua (P13)', await collectDrop(page, 'P13'));
  // transmissor 1
  await near(page, 'sig_1', 3); await wait(page, 7000); await pressModule(page, 'module');
  await interactIn(page, 'sig_1');
  ok('S03: transmissor 1 sintonizado', (await flags(page))['used:sig_1'] === true);
  // 2-2
  await near(page, 'r_station', 0); await wait(page, 500);
  ok('2-2: estação alcançada', (await quest(page, '2-2')).stage >= 1);
  await interactIn(page, 'brk_a');
  ok('disjuntor A', (await flags(page))['used:brk_a'] === true);
  // porta temporizada
  await interactIn(page, 'btn_t');
  ok('botão abre a porta temporizada', (await S(page, () => __SZ.gate('door_t'))) === true);
  await interactIn(page, 'brk_b');
  ok('disjuntor B (sala da porta)', (await flags(page))['used:brk_b'] === true);
  await wait(page, 15500);
  ok('porta fica aberta com o jogador dentro', (await S(page, () => __SZ.gate('door_t'))) === true);
  const mb = await mk(page, 'btn_t'); await tp(page, mb.x, 0.1, mb.z - 2, 0); await wait(page, 1200);
  ok('porta fecha depois que o jogador sai', (await S(page, () => __SZ.gate('door_t'))) === false);
  await interactIn(page, 'brk_c');
  ok('3 disjuntores → etapa do trem', (await quest(page, '2-2')).stage === 2);
  await interactIn(page, 'train_ctrl'); await wait(page, 1200);
  const amb = (await S(page, () => __SZ.enemies())).length;
  ok('emboscada na plataforma', amb >= 3, `${amb} inimigos`);
  await shot(page, '33-emboscada-trem');
  await S(page, () => __SZ.killAll()); await wait(page, 1500);
  ok('trem religado e túnel aberto', (await flags(page)).train_on === true && (await S(page, () => __SZ.gate('gate_tunnel'))) === true);
  await shot(page, '34-trem-ligado');
  await near(page, 'r_tunnel', 0); await wait(page, 600);
  ok('2-2 concluída', (await quest(page, '2-2')).state === 'complete');
  // transmissor 2 (rua)
  await near(page, 'sig_2', 3); await pressModule(page, 'module'); await interactIn(page, 'sig_2');
  ok('S03: transmissor 2', (await flags(page))['used:sig_2'] === true);
  // 2-3
  await near(page, 'r_roof1', 0); await wait(page, 500);
  await near(page, 'r_roof_top', 0); await wait(page, 500);
  ok('2-3: telhados atravessados', (await quest(page, '2-3')).stage >= 2);
  await shot(page, '35-telhados');
  await S(page, () => __SZ.killAll());
  await near(page, 'sig_3', 3, 0); await wait(page, 7000); await pressModule(page, 'module'); await interactIn(page, 'sig_3');
  ok('S03: transmissor 3', (await flags(page))['used:sig_3'] === true);
  await near(page, 'track_module', 1.5); await S(page, () => __SZ.interact('track_module')); await wait(page, 500);
  ok('módulo de rastreio recuperado', (await flags(page))['used:track_module'] === true);
  ok('Bobina de Arco (P09) coletada', await collectDrop(page, 'P09'));
  await S(page, () => __SZ.equipItem('P09')); await wait(page, 1200);
  ok('Bobina equipada (habilidade arc)', (await S(page, () => __SZ.stats())).abilities.includes('arc'));
  const en0 = (await S(page, () => __SZ.player())).en;
  await S(page, () => __SZ.press('ability', 80)); await wait(page, 600);
  ok('descarga de arco [R] gasta energia', (await S(page, () => __SZ.player())).en < en0 - 10);
  await shot(page, '36-arco');
  await near(page, 'r_roof_exit', 0); await wait(page, 600);
  ok('2-3 concluída', (await quest(page, '2-3')).state === 'complete');
  // 2-4: arquivo
  await near(page, 'r_archive', 0); await wait(page, 500);
  await interactIn(page, 'archive_term'); await wait(page, 2500);
  ok('upload iniciado', !!(await S(page, () => __SZ.ep2())).upload);
  let done = false;
  for (let i = 0; i < 40 && !done; i++) {
    await wait(page, 2500);
    if (i === 3) await shot(page, '37-upload');
    done = !!(await flags(page)).upload_done;
    if (!done && (await S(page, () => __SZ.ep2())).upload?.t > 20) await S(page, () => __SZ.killAll());
  }
  ok('upload concluído (3 ondas)', done);
  await S(page, () => __SZ.killAll());
  ok('2-4: etapa do registro', (await quest(page, '2-4')).stage === 3);
  await interactIn(page, 'rec_shelters'); await wait(page, 600);
  ok('registro da evacuação (m8)', (await S(page, () => __SZ.state())).collectibles.includes('mem:m8'));
  await closeMenus(page); await wait(page, 400);
  ok('2-4 concluída → 2-5 ativa', (await quest(page, '2-4')).state === 'complete' && (await quest(page, '2-5')).state === 'active');
  // antena velha e caixa escondida do arquivo
  await near(page, 'old_antenna', 3); await interactIn(page, 'old_antenna'); await wait(page, 1200);
  await closeMenus(page); await wait(page, 300);
  ok('S03 concluída (antena velha)', (await quest(page, 'S03')).state === 'complete');
  ok('antena entrega a Lâmina de Circuito (P20)', await collectDrop(page, 'P20'));
  await near(page, 'cache_p14', 3); await pressModule(page, 'module'); await interactIn(page, 'cache_p14');
  ok('caixa do arquivo dá P14', await collectDrop(page, 'P14'));
  // 2-5: Sentinela
  await S(page, () => __SZ.grant({ scrap: 300, alloy: 5 }));
  await near(page, 'r_arena25', 0); await wait(page, 500);
  await tp(page, (await mk(page, 'boss')).x, 0.1, 498, Math.PI); await wait(page, 3800);
  const b0 = await S(page, () => __SZ.boss());
  ok('luta com o SENTINELA VIÁRIO começa', !!b0 && b0.fight);
  await wait(page, 3000); await shot(page, '38-sentinela');
  { // câmera não pode ficar dentro do corpo do chefe, mesmo com ele colado no jogador
    const bb = await S(page, () => __SZ.boss()); await tp(page, bb.x, 0.1, bb.z - 3.2, 0); await wait(page, 1500);
    const cp = await S(page, () => __SZ.camPos()); const bb2 = await S(page, () => __SZ.boss());
    const d = Math.hypot(cp.x - bb2.x, cp.z - bb2.z);
    ok('câmera fora do corpo do chefe quando ele está colado', d > 2.4 || cp.y > 5.5, `dist ${d.toFixed(1)} m, y ${cp.y.toFixed(1)}`);
    await shot(page, '38b-sentinela-perto'); }
  await S(page, () => __SZ.killGenerators()); await wait(page, 600);
  for (let i = 0; i < 14 && (await S(page, () => __SZ.boss())).phase < 2; i++) { await S(page, () => __SZ.damageBoss(160)); await wait(page, 300); }
  ok('Sentinela: fase 2', (await S(page, () => __SZ.boss())).phase >= 2);
  await wait(page, 2500); await shot(page, '39-sentinela-fase2');
  { const h0 = (await S(page, () => __SZ.boss())).hp; await S(page, () => __SZ.damageBoss(500)); await wait(page, 200);
    const dmg = h0 - (await S(page, () => __SZ.boss())).hp; ok('fase 2: geradores protegem o Sentinela (dano reduzido)', dmg < 250, `${dmg} de 500`); }
  await S(page, () => __SZ.killGenerators());
  for (let i = 0; i < 16 && (await S(page, () => __SZ.boss())).phase < 3; i++) { await S(page, () => __SZ.damageBoss(160)); await wait(page, 300); }
  ok('Sentinela: fase 3', (await S(page, () => __SZ.boss())).phase === 3);
  await wait(page, 2200); await shot(page, '40-sentinela-fase3');
  for (let i = 0; i < 25 && (await S(page, () => __SZ.boss()))?.alive; i++) { await S(page, () => __SZ.damageBoss(220)); await wait(page, 250); }
  ok('Sentinela derrotado', !(await S(page, () => __SZ.boss())).alive);
  await wait(page, 3000);
  ok('portão de saída abre', (await S(page, () => __SZ.gate('gate_exit'))) === true);
  ok('Esteiras LAGARTA (P19) coletadas', await collectDrop(page, 'P19'));
  await S(page, () => __SZ.equipItem('P19')); await wait(page, 1200);
  ok('Esteiras equipadas (habilidade tread)', (await S(page, () => __SZ.stats())).abilities.includes('tread'));
  await shot(page, '41-lagarta');
  await near(page, 'r_swamp', 0); await wait(page, 3600);
  ok('Episódio 2 concluído', (await quest(page, '2-5')).state === 'complete');
  ok('tela final do Episódio 2', (await S(page, () => __SZ.mode)) === 'ending');
  await wait(page, 6000); await shot(page, '42-final-ep2');
  // salvar e carregar no mundo 2
  await closeMenus(page); await wait(page, 500);
  await S(page, () => __SZ.save('slot2')); await wait(page, 500);
  await page.reload();
  await page.waitForFunction(() => window.__SZ && window.__SZ.mode === 'title', null, { timeout: 120000 });
  await S(page, () => __SZ.load('slot2')); await wait(page, 2500);
  ok('save/load restaura a Cidade Morta', (await S(page, () => __SZ.world())) === 2 && (await S(page, () => __SZ.mode)) === 'play');
  ok('save/load: progresso do chefe mantido', (await S(page, () => __SZ.state())).bossFlags.B02 === true && (await S(page, () => __SZ.gate('gate_exit'))) === true);
  ok('save/load: trem continua ligado', (await S(page, () => __SZ.gate('gate_tunnel'))) === true);
  // morte no mundo 2
  await S(page, () => __SZ.killPlayer()); await wait(page, 2300);
  ok('morte mostra tela', (await S(page, () => __SZ.screen())).includes('death'));
  await page.click('.death .mbtn'); await wait(page, 1200);
  ok('reativa no terminal do mundo 2', (await S(page, () => __SZ.mode)) === 'play' && (await S(page, () => __SZ.player())).x > 900);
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
  await enterEp2(page);
  await S(page, () => __SZ.givePart('P04')); await S(page, () => __SZ.givePart('P09'));
  await S(page, () => __SZ.equipItem('P04')); await S(page, () => __SZ.equipItem('P09')); await wait(page, 1500);
  ok('mobile: botão ECHO visível com o Radar', await page.isVisible('.tb-module'));
  ok('mobile: botão de habilidade visível com a Bobina', await page.isVisible('.tb-ability'));
  await shot(page, '50-mobile-w2');
  let echoOn = false;
  for (let i = 0; i < 4 && !echoOn; i++) { await page.tap('.tb-module'); await wait(page, 500); echoOn = (await S(page, () => __SZ.ep2())).echoT > 0; }
  ok('mobile: toque no ECHO ativa o radar', echoOn);
  await page.tap('.tb-ability'); await wait(page, 400);
  ok('mobile: toque na descarga gasta energia', (await S(page, () => __SZ.player())).en < 95);
  const p0 = await S(page, () => __SZ.player());
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  await touch('touchStart', [{ x: 120, y: 300, id: 1 }]);
  for (let i = 1; i <= 6; i++) { await touch('touchMove', [{ x: 120, y: 300 - i * 9, id: 1 }]); await wait(page, 60); }
  await wait(page, 1200);
  await touch('touchEnd', [{ x: 120, y: 246, id: 1 }]);
  const p1 = await S(page, () => __SZ.player());
  ok('mobile: joystick anda na Cidade Morta', Math.hypot(p1.x - p0.x, p1.z - p0.z) > 0.8, `${Math.hypot(p1.x - p0.x, p1.z - p0.z).toFixed(2)} m`);
  await near(page, 'r_station', 0); await wait(page, 800);
  await shot(page, '51-mobile-estacao');
  await near(page, 'brk_a', 1.2);
  ok('mobile: botão contextual no disjuntor', await page.isVisible('.tb-interact'));
  const e = await S(page, () => __SZ.errors);
  ok('sem erros (mobile)', e.length === 0 && errs.length === 0, [...e, ...errs].slice(0, 5).join(' | '));
  await ctx.close();
}
await browser.close();
console.log(results.join('\n'));
console.log(failures ? `\n${failures} FALHA(S)` : '\nTODOS OS TESTES E2E DO EPISÓDIO 2 PASSARAM');
process.exit(failures ? 1 : 0);
