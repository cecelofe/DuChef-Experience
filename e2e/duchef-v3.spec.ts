import { expect, Page, test } from '@playwright/test';

function attachConsoleGuards(page: Page) {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  return errors;
}

test.describe('DuChef V3 — Smart Marketplace 360 E2E', () => {
  test('V3-1. Modalidade Entrega + DuChef Live Demo + PIN de entrega + Gorjeta opcional', async ({
    page,
  }) => {
    const errors = attachConsoleGuards(page);
    await page.goto('/chef/chef-2');
    await expect(page.getByText('Contratar chef')).toBeVisible();
    await page.getByText('Contratar chef').click();
    await expect(page).toHaveURL(/\/booking\/new/);

    // Select delivery modality (13 modalities selector)
    await page.getByText('Entregas gastronômicas', { exact: true }).click();
    await expect(page.getByText('Logística de entrega ou retirada')).toBeVisible();
    await page.getByText('Continuar').click();
    await page.getByText('Continuar').click();
    await page.getByText('Continuar').click();
    await page.getByText('Enviar solicitação').click();

    await expect(page.getByText('Aguardando aprovação do chef')).toBeVisible();
    await page.getByText('Acompanhar solicitação').click();
    await expect(page).toHaveURL(/\/booking\/bk-/);

    // Accept & simulate payment
    await page.getByText('Simular aceite do chef (Demo)').click();
    await page.getByText(/Confirmar pagamento simulado/).click();
    await expect(page.getByText('Pago demo')).toBeVisible();

    // DuChef Live interactive map & Demo tracking
    await page.getByText('Abrir DuChef Live').click();
    await expect(page).toHaveURL(/\/live\/bk-/);
    const liveUrl = page.url();
    await page.getByText('Iniciar Simulação Demonstrativa').click();
    await expect(page.getByText('Simulação Demonstrativa')).toBeVisible();
    await page.getByText('Avançar rota demo (+20%)').click();
    await expect(page.getByText(/^\d+\.\d{2} km$/)).toBeVisible();
    await page.screenshot({ path: 'docs/marketplace-v3/screenshots-web/01-duchef-live.png' });

    // Return to booking tracker -> advance delivery steps -> verify PIN -> tip
    await page.goBack();
    await expect(page).toHaveURL(/\/booking\/bk-/);
    await page.getByText('Avançar etapa').click(); // preparo
    await page.getByText('Avançar etapa').click(); // embalando
    await page.getByText('Avançar etapa').click(); // saiu_entrega

    const pinLabel = await page.getByText(/Código PIN \(entrega\): \d{4}/).textContent();
    const pinCode = pinLabel?.match(/\d{4}/)?.[0] ?? '';
    expect(pinCode).toHaveLength(4);

    await page.getByPlaceholder('Digite o código PIN').fill(pinCode);
    await page.getByText('Validar código').click();
    await expect(page.getByText('Validado').first()).toBeVisible();
    await expect(page.getByText('Entregue').first()).toBeVisible();

    // Optional tip
    await page.getByText(/\+\s*R\$\s*40$/).click();
    await expect(page.getByText('Gorjeta opcional')).toBeVisible();
    await page.screenshot({ path: 'docs/marketplace-v3/screenshots-web/02-delivery-pin-tip.png' });

    // Auto-stop verified: banner disappears from booking & Live screen shows ended state
    await expect(page.getByText('Abrir DuChef Live')).toHaveCount(0);
    await page.goto(liveUrl);
    await expect(page.getByText('Compartilhamento encerrado — localização não está mais ativa.')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('V3-2. Despesa extra explícita, Central de Ajuda e Exportação LGPD', async ({ page }) => {
    const errors = attachConsoleGuards(page);

    // Extra expense explicit approval on paid booking flow
    await page.goto('/chef/chef-3');
    await page.getByText('Contratar chef').click();
    await page.getByText('Continuar').click();
    await page.getByText('Continuar').click();
    await page.getByText('Continuar').click();
    await page.getByText('Enviar solicitação').click();
    await page.getByText('Acompanhar solicitação').click();

    await page.getByText('Simular aceite do chef (Demo)').click();
    await page.getByText(/Confirmar pagamento simulado/).click();
    await page.getByPlaceholder('Insumo extra ou estacionamento').fill('Carvão especial');
    await page.getByPlaceholder('R$').fill('65');
    await page.getByText('Solicitar aprovação de despesa extra (Demo Pro)').click();
    await expect(page.getByText('Pendente').first()).toBeVisible();
    await page.getByText('Aprovar despesa').click();
    await expect(page.getByText('Aprovada').first()).toBeVisible();

    // Help Center / Incident
    await page.getByText('Precisa de ajuda ou relatar incidente?').click();
    await expect(page).toHaveURL(/\/help/);
    await page.getByPlaceholder('Descreva o problema ocorrido com clareza...').fill('Atraso de 15 minutos no recebimento');
    await page.getByText('Registrar chamado de suporte').click();
    await expect(page.getByText('Atraso de 15 minutos no recebimento', { exact: true })).toBeVisible();
    await page.screenshot({ path: 'docs/marketplace-v3/screenshots-web/03-help-center.png' });

    // LGPD export in Client Profile
    await page.goto('/client/profile');
    await page.getByText('Configurar').click();
    await page.getByText('Exportar meus dados (JSON)').click();
    await expect(page.getByText('Exportação de dados (LGPD Demo)')).toBeVisible();
    await page.screenshot({ path: 'docs/marketplace-v3/screenshots-web/04-lgpd-export.png' });

    expect(errors).toEqual([]);
  });

  test('V3-3. Admin 360: 22 módulos, Auditoria e RBAC simulado', async ({ page }) => {
    const errors = attachConsoleGuards(page);
    await page.goto('/admin');
    await expect(page.getByText('Auditoria')).toBeVisible();
    await expect(page.getByText('Live Operacional')).toBeVisible();

    await page.getByText('Auditoria').first().click();
    await expect(page.getByText(/Trilha de Auditoria/)).toBeVisible();
    await page.screenshot({ path: 'docs/marketplace-v3/screenshots-web/05-admin-audit-rbac.png' });

    // Switch RBAC role to Financeiro -> Segurança and Live Operacional hidden
    await page.getByText('Financeiro', { exact: true }).last().click();
    await expect(page.getByText('Live Operacional')).toHaveCount(0);
    await expect(page.getByText('Segurança', { exact: true })).toHaveCount(0);

    // Switch RBAC role to Suporte & Seg. -> Repasses demo and Comissões hidden, Segurança visible
    await page.getByText('Suporte & Seg.', { exact: true }).click();
    await expect(page.getByText('Comissões', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Segurança', { exact: true })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
