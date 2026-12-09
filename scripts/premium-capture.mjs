import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('dist');
const port = Number(process.env.CAPTURE_PORT || 8096);
const outRoot = process.argv[2] || 'docs/v4-1-premium-multiplatform/before';
const mime = {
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
  let file = path.join(root, url === '/' ? 'index.html' : url);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    const html = `${file}.html`;
    file = fs.existsSync(html) ? html : path.join(root, 'index.html');
  }
  res.writeHead(200, {
    'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(file).pipe(res);
});

await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
const browser = await chromium.launch({ headless: true });
const routes = [
  { id: '01-entry', path: '/', marker: 'Entrar como Cliente' },
  { id: '02-home', path: '/client', marker: 'O que você gostaria de contratar?' },
  { id: '03-explore', path: '/client/explore', marker: /profissionais disponíveis/ },
  { id: '04-chef', path: '/chef/chef-1', marker: 'Contratar chef' },
  { id: '05-navigation', path: '/client', marker: 'Início' },
  { id: '06-admin-dashboard', path: '/admin', marker: 'Visão geral' },
];
const viewports = [
  { id: 'desktop', width: 1440, height: 900 },
  { id: 'mobile', width: 390, height: 844 },
  { id: 'tablet', width: 834, height: 1194 },
  { id: 'tablet-landscape', width: 1194, height: 834 },
];

for (const viewport of viewports) {
  fs.mkdirSync(path.join(outRoot, viewport.id), { recursive: true });
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    isMobile: viewport.id !== 'desktop',
  });
  const page = await context.newPage();
  for (const route of routes) {
    await page.goto(`http://127.0.0.1:${port}${route.path}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await page.screenshot({
      path: path.join(outRoot, viewport.id, `${route.id}.png`),
      fullPage: false,
    });
    console.log(`${viewport.id} ${route.id}`);
  }
  await context.close();
}
await browser.close();
await new Promise((resolve) => server.close(resolve));
