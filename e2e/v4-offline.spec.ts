import { expect, test } from '@playwright/test';

test.describe('DuChef V4 — Offline Admin & SQL', () => {
  test('Dados & Migração exporta JSON local e registra histórico', async ({ page }) => {
    await page.goto('/admin?module=data_migration');
    await expect(
      page.getByText(/Nenhum banco externo está conectado/i).first()
    ).toBeVisible();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Exportar JSON/i }).click();
    const download = await downloadPromise;
    await download.saveAs('/tmp/duchef-v4-export.json');
    expect(download.suggestedFilename()).toMatch(/\.json$/i);
    await expect(page.getByText(/Histórico de exportações/i).first()).toBeVisible();
  });

  test('Exportar SQL gera pacote demonstrativo válido', async ({ page }) => {
    await page.goto('/admin?module=data_migration');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Gerar SQL/i }).click();
    const download = await downloadPromise;
    await download.saveAs('/tmp/duchef-v4-export.sql');
    expect(download.suggestedFilename()).toMatch(/\.sql$/i);
  });

  test('Empresa criada no Admin permanece após recarregar', async ({ page }) => {
    await page.goto('/admin?module=companies');
    await page.getByRole('button', { name: /Nova empresa/i }).click();
    await page.getByPlaceholder('Nome', { exact: true }).fill('Empresa E2E V4');
    await page.getByPlaceholder('Cidade', { exact: true }).fill('São Paulo');
    await page.getByPlaceholder('Segmento', { exact: true }).fill('Tecnologia');
    await page.getByPlaceholder('Responsável', { exact: true }).fill('Pessoa Sintética');
    await page.getByPlaceholder('E-mail', { exact: true }).fill('empresa.e2e@exemplo.com.br');
    await page.getByRole('button', { name: 'Criar empresa' }).click();
    await expect(page.getByText('Empresa E2E V4').first()).toBeVisible();
    await page.reload();
    await expect(page.getByText('Empresa E2E V4').first()).toBeVisible();
  });

  test('Membro de família persiste no repositório local V4', async ({ page }) => {
    await page.goto('/family');
    await expect(page.getByText('Família & Chef fixo').first()).toBeVisible();
    await page.getByPlaceholder('Nome do familiar').fill('Familiar E2E V4');
    await page.getByText('Adicionar', { exact: true }).first().click();
    await expect(page.getByText('Familiar E2E V4').first()).toBeVisible();
    await page.reload();
    await expect(page.getByText('Familiar E2E V4').first()).toBeVisible();
  });

  test('Estoque do Pro recebe item e mantém após recarregar', async ({ page }) => {
    await page.goto('/pro-inventory');
    await expect(page.getByText('Estoque & Fichas técnicas').first()).toBeVisible();
    await page.getByPlaceholder('Novo ingrediente').fill('Ingrediente E2E V4');
    await page.getByPlaceholder('Qtd', { exact: true }).fill('3');
    await page.getByPlaceholder('R$ un.', { exact: true }).fill('12');
    await page.getByText('Adicionar', { exact: true }).first().click();
    await expect(page.getByText('Ingrediente E2E V4').first()).toBeVisible();
    await page.reload();
    await expect(page.getByText('Ingrediente E2E V4').first()).toBeVisible();
  });

  test('Entregador conclui entrega demo com PIN', async ({ page }) => {
    await page.goto('/courier');
    await expect(page.getByText('DuChef Entregador').first()).toBeVisible();
    await expect(page.getByText('PED-2026-100002').first()).toBeVisible();
    await page.getByPlaceholder('PIN', { exact: true }).fill('4821');
    await page.getByRole('button', { name: 'Confirmar entrega' }).click();
    await expect(page.getByText('entregue', { exact: true }).first()).toBeVisible();
  });
});

test.describe('DuChef V4 QA — integridade cruzada', () => {
  test('campanha criada no Admin aparece na Home do cliente', async ({ page }) => {
    const title = 'Campanha Cross QA';
    await page.goto('/admin?module=marketing');
    await page.getByRole('button', { name: /Nova campanha/i }).click();
    await page.getByPlaceholder('Título', { exact: true }).fill(title);
    await page.getByPlaceholder('Prioridade (menor aparece primeiro)').fill('0');
    await page.getByRole('button', { name: 'Criar campanha' }).click();
    await expect(page.getByText(title).first()).toBeVisible();
    await page.goto('/client');
    await expect(page.getByText(title).first()).toBeVisible();
  });

  test('empresa criada no Admin aparece nos eventos corporativos', async ({ page }) => {
    const company = 'Empresa Cross V4';
    await page.goto('/admin?module=companies');
    await page.getByRole('button', { name: /Nova empresa/i }).click();
    await page.getByPlaceholder('Nome', { exact: true }).fill(company);
    await page.getByPlaceholder('Cidade', { exact: true }).fill('São Paulo');
    await page.getByPlaceholder('Segmento', { exact: true }).fill('Serviços');
    await page.getByPlaceholder('Responsável', { exact: true }).fill('Pessoa Sintética');
    await page.getByPlaceholder('E-mail', { exact: true }).fill('cross@exemplo.com.br');
    await page.getByRole('button', { name: 'Criar empresa' }).click();
    await expect(page.getByText(company).first()).toBeVisible();
    await page.getByRole('button', { name: 'Ativar', exact: true }).first().click();
    await page.getByRole('button', { name: 'Ativar', exact: true }).last().click();
    await page.goto('/events?mode=company');
    await expect(page.getByText(company).first()).toBeVisible();
  });

  test('pedido da sacola chega à fila do entregador', async ({ page }) => {
    await page.goto('/chef/chef-1');
    await page.getByText('Cardápios & pratos', { exact: true }).click();
    await page.getByLabel(/Ver detalhes de/).first().click();
    await page.getByText(/Adicionar à sacola/).first().click();
    await page.goto('/cart');
    await page.getByText('Revisar pedido', { exact: true }).click();
    await page.getByText(/Confirmar pedido/).click();
    await expect(page.getByText('Pedido confirmado', { exact: true })).toBeVisible();
    const codeText = await page.getByText(/PED-\d{4}-\d+/).first().innerText();
    const code = codeText.match(/PED-\d{4}-\d+/)?.[0] ?? codeText;
    await page.goto('/pro');
    await expect(page.getByText(code).first()).toBeVisible();
    await page.goto('/courier');
    await page.getByText(/Aline Rocha/).first().click();
    await expect(page.getByText(code).first()).toBeVisible();
  });

  test('snapshot local exportado é validado e importado', async ({ page }) => {
    await page.goto('/admin?module=data_migration');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Exportar snapshot/i }).click();
    const download = await downloadPromise;
    await download.saveAs('/tmp/duchef-v4-snapshot-qa.json');
    const chooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: /Selecionar snapshot/i }).click();
    const chooser = await chooserPromise;
    await chooser.setFiles('/tmp/duchef-v4-snapshot-qa.json');
    await expect(page.getByText(/válido para prévia/i)).toBeVisible();
    await page.getByRole('button', { name: /Aplicar snapshot validado/i }).click();
    await expect(page.getByText(/Snapshot aplicado localmente/i)).toBeVisible();
  });
});
