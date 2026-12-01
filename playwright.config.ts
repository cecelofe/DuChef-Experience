import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:8090',
    viewport: { width: 1280, height: 820 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command:
      'node -e "const http=require(\'http\'),fs=require(\'fs\'),path=require(\'path\'),root=path.resolve(\'dist\');const mime={\'.html\':\'text/html;charset=utf-8\',\'.js\':\'application/javascript\',\'.css\':\'text/css\',\'.png\':\'image/png\',\'.jpg\':\'image/jpeg\',\'.svg\':\'image/svg+xml\',\'.ttf\':\'font/ttf\',\'.ico\':\'image/x-icon\',\'.json\':\'application/json\'};http.createServer((req,res)=>{const u=(req.url||\'/\').split(\'?\')[0];let f=path.join(root,u===\'/\'?\'index.html\':u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){const h=f+\'.html\';f=fs.existsSync(h)?h:path.join(root,\'index.html\');}const ext=path.extname(f);res.writeHead(200,{\'Content-Type\':mime[ext]||\'application/octet-stream\',\'Cache-Control\':\'no-store\'});fs.createReadStream(f).pipe(res);}).listen(8090,\'127.0.0.1\',()=>console.log(\'E2E server ready on 8090\'));"',
    url: 'http://127.0.0.1:8090',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
