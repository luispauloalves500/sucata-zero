// Gera a folha de poses: node tools/posesheet/shot.mjs <saida.png> [rows]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const out = process.argv[2] || '/workspace/sucata-shots/ep2/poses.png';
const rows = process.argv[3] || 'z01,e01,e02,e03,e04,e05,b01';
const extra = process.argv[4] ? '&' + process.argv[4] : '';
const URL = process.env.DEV || 'http://localhost:5173/';
const exe = '/usr/bin/google-chrome';
const browser = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 5200, height: 1600 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto(`${URL}tools/posesheet/?rows=${rows}${extra}`);
await page.waitForFunction(() => window.__done === true, null, { timeout: 180000 });
const el = await page.$('canvas');
const box = await el.boundingBox();
await page.screenshot({ path: out, clip: { x: 0, y: 0, width: box.width, height: box.height } });
console.log('ok', out, errs.slice(0, 5).join(' | '));
await browser.close();
