import { expect, Page, test } from '@playwright/test';

function attachConsoleGuards(page: Page) {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  return errors;
}

test.describe('DuChef V3.5 — Complete Experience 360', () => {
  test('V3.5-1. Demo Center inicia cenários e troca de perfil', async ({ page }) => {
    const errors = attachConsoleGuards(page);
    await page.goto('/demo-center');
    await expect(page.getByText('Central de Demonstração')).toBeVisible();
    await expect(page.getByText('Simulação de rede')).toBeVisible();

    await page.getByText('Cupom e benefícios', { exact: true }).click();
    await expect(page).toHaveURL(/\/benefits/);
    await expect(page.getByText('Benefícios', { exact: true }).first()).toBeVisible();

    await page.goto('/demo-center');
    await page.getByRole('button', { name: 'Grupo de cenários: Profissional' }).click();
    await page.getByText('Modo cozinha', { exact: true }).click();
    await expect(page).toHaveURL(/\/kitchen/);
    await expect(page.getByText('OPERAÇÃO DE PREPARO · DEMONSTRAÇÃO')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('V3.5-2. Sacola: prato, revisão e pagamento simulado', async ({ page }) => {
    const errors = attachConsoleGuards(page);
    await page.goto('/chef/chef-1');
    await expect(page.getByText('Contratar chef')).toBeVisible();
    await page.getByText('Cardápios & pratos', { exact: true }).click();
    await page.getByLabel(/Ver detalhes de/).first().click();
    await page.getByText(/Adicionar à sacola/).first().click();
    await expect(page.getByText(/está na sua sacola demo/)).toBeVisible();

    await page.goto('/cart');
    await expect(page.getByText('Sacola', { exact: true })).toBeVisible();
    await page.getByText('Revisar pedido', { exact: true }).click();
    await expect(page.getByText('Pagamento simulado', { exact: true })).toBeVisible();
    await page.getByText(/Confirmar pedido/).click();
    await expect(page.getByText('Pedido confirmado', { exact: true })).toBeVisible();
    await expect(page.getByText(/PED-\d{4}-\d+/).first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('V3.5-3. DuChef Agora simula solicitação, aceite e alternativa', async ({ page }) => {
    const errors = attachConsoleGuards(page);
    await page.goto('/agora');
    await expect(page.getByText('DuChef Agora')).toBeVisible();
    await page.getByText('Solicitar agora', { exact: true }).click();
    await expect(page.getByText(/Aguardando aceite de/)).toBeVisible();
    await expect(page.getByText('Aceite demonstrativo!')).toBeVisible({ timeout: 8000 });
    await expect(page.getByText('Continuar contratação')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('V3.5-4. Chef fixo cria recorrência validada', async ({ page }) => {
    const errors = attachConsoleGuards(page);
    await page.goto('/family');
    await expect(page.getByText('Família & Chef fixo')).toBeVisible();
    await page.getByText('Criar plano recorrente', { exact: true }).click();
    await expect(page.getByText(/Recorrência REC-\d{4}-\d+ criada/)).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe('DuChef V3.5 — Responsividade', () => {
  const viewports = [
    { width: 320, height: 568 },
    { width: 360, height: 800 },
    { width: 375, height: 667 },
    { width: 390, height: 844 },
    { width: 393, height: 852 },
    { width: 412, height: 915 },
    { width: 430, height: 932 },
    { width: 768, height: 1024 },
    { width: 820, height: 1180 },
    { width: 1024, height: 768 },
    { width: 1280, height: 720 },
    { width: 1366, height: 768 },
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
    { width: 844, height: 390 },
  ];

  const routes: { path: string; marker: RegExp | string }[] = [
    { path: '/', marker: 'Entrar como Cliente' },
    { path: '/client', marker: 'O que você gostaria de contratar?' },
    { path: '/client/explore', marker: /profissionais disponíveis/ },
    { path: '/chef/chef-1', marker: 'Contratar chef' },
    { path: '/booking/new?chefId=chef-1', marker: '1. Sua experiência' },
    { path: '/admin', marker: 'Visão geral' },
    { path: '/demo-center', marker: 'Central de Demonstração' },
    { path: '/cart', marker: /Sacola|Sua sacola está vazia/ },
    { path: '/events', marker: 'Eventos & Equipes' },
    { path: '/pro', marker: 'DUCHEF PRO · HOJE' },
    { path: '/kitchen', marker: 'OPERAÇÃO DE PREPARO · DEMONSTRAÇÃO' },
    { path: '/courier', marker: 'DuChef Entregador' },
    { path: '/pro-inventory', marker: 'Estoque & Fichas técnicas' },
  ];

  test('sem overflow horizontal em 320 → 1920 e paisagem', async ({ page }) => {
    test.setTimeout(480_000);
    const failures: string[] = [];
    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      for (const route of routes) {
        await page.goto(route.path);
        await expect(page.getByText(route.marker).first()).toBeVisible({ timeout: 15_000 });
        await page.waitForTimeout(150);
        const metrics = await page.evaluate(() => ({
          inner: window.innerWidth,
          doc: document.documentElement.scrollWidth,
          body: document.body.scrollWidth,
        }));
        if (metrics.doc > metrics.inner + 1 || metrics.body > metrics.inner + 1) {
          failures.push(
            `${viewport.width}x${viewport.height} ${route.path}: doc=${metrics.doc} body=${metrics.body} inner=${metrics.inner}`
          );
        }
      }
    }
    expect(failures, failures.join('\n')).toEqual([]);
  });
});
