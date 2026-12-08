/**
 * Capture DuChef V3.5 evidence screenshots and a short demo video from the
 * exported web build. Runs entirely local; no external services are called.
 */
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = path.resolve('dist');
const OUT = path.resolve('docs/complete-experience-v3-5/evidencias');
const VIDEO_DIR = path.join(OUT, 'videos');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(VIDEO_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html;charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
};

const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  let file = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    const html = `${file}.html`;
    file = fs.existsSync(html) ? html : path.join(ROOT, 'index.html');
  }
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(file).pipe(res);
});

await new Promise((resolve) => server.listen(8093, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:8093';

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: VIDEO_DIR, size: { width: 1440, height: 900 } },
});
const page = await context.newPage();

const desktop = { width: 1440, height: 900 };
const tablet = { width: 820, height: 1180 };
const mobile = { width: 390, height: 844 };

async function capture(route, file, viewport = desktop, wait = 1200) {
  await page.setViewportSize(viewport);
  await page.goto(`${base}${route}`);
  await page.waitForTimeout(wait);
  await page.screenshot({ path: path.join(OUT, file) });
  console.log('captured', file);
}

await capture('/client', '01-home-desktop.png');
await capture('/client/explore', '02-explore-desktop.png');
await capture('/demo-center', '03-demo-center-desktop.png');
await capture('/chef/chef-1', '04-chef-profile-desktop.png');
await capture('/booking/new?chefId=chef-1', '05-checkout-desktop.png');
await capture('/admin', '06-admin-desktop.png');
await capture('/events', '07-events-desktop.png');
await capture('/family', '08-family-desktop.png');
await capture('/benefits', '09-benefits-desktop.png');
await capture('/kitchen', '10-kitchen-desktop.png');
await capture('/client', '11-home-mobile.png', mobile);
await capture('/client/explore', '12-explore-mobile.png', mobile);
await capture('/cart', '13-cart-mobile.png', mobile);
await capture('/demo-center', '14-demo-mobile.png', mobile);
await capture('/client', '15-home-tablet.png', tablet);
await capture('/client', '16-home-320.png', { width: 320, height: 568 });

// Short demo video: entry → client → explore → demo center → chef profile.
await page.setViewportSize(desktop);
await page.goto(base);
await page.waitForTimeout(1000);
await page.getByText('Entrar como Cliente').click();
await page.waitForTimeout(1200);
await page.getByText('Explorar', { exact: true }).first().click().catch(() => {});
await page.waitForTimeout(1500);
await page.goto(`${base}/demo-center`);
await page.waitForTimeout(1500);
await page.goto(`${base}/chef/chef-1`);
await page.waitForTimeout(1500);

await context.close();
await browser.close();
await new Promise((resolve) => server.close(resolve));
console.log('evidence complete');
