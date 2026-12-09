/// <reference types="node" />
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('docs/complete-experience-v3-5/quality-gate');
const sheets = [
  { id: 'desktop', dir: 'screenshots/desktop', width: 1440, thumb: 430, cols: 3 },
  { id: 'tablet', dir: 'screenshots/tablet', width: 820, thumb: 300, cols: 4 },
  { id: 'mobile', dir: 'screenshots/mobile', width: 390, thumb: 240, cols: 5 },
];
const browser = await chromium.launch();
for (const sheet of sheets) {
  const dir = path.join(root, sheet.dir);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
  const cards = files
    .map(
      (f) => `<figure><img src="${sheet.dir}/${f}" /><figcaption>${f.replace('.png', '')}</figcaption></figure>`
    )
    .join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;padding:16px;background:#0f1211;color:#f8faf9;font-family:Arial,sans-serif}
    h1{font-size:20px;margin:0 0 12px}
    .grid{display:grid;grid-template-columns:repeat(${sheet.cols},1fr);gap:12px}
    figure{margin:0;background:#171c1a;border:1px solid #2a332f;border-radius:8px;overflow:hidden}
    img{display:block;width:100%;height:auto}
    figcaption{padding:6px 8px;font-size:12px;color:#c2ccc7}
  </style></head><body><h1>DuChef V3.5 — ${sheet.id} — ${files.length} telas</h1><div class="grid">${cards}</div></body></html>`;
  const htmlPath = path.join(root, `contact-${sheet.id}.html`);
  fs.writeFileSync(htmlPath, html);
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
  await page.goto(`file://${htmlPath}`);
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(root, `contact-${sheet.id}.png`), fullPage: true });
  console.log('contact sheet', sheet.id, files.length);
  await page.close();
}
await browser.close();
