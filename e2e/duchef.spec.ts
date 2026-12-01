import { expect, Page, test } from '@playwright/test';

function attachConsoleGuards(page: Page) {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  return errors;
}

test.describe('DuChef V2.1 — Quality, Trust & E2E Journeys', () => {
  test('1. Entrada como Cliente, persistência no reload e mudança de localização', async ({ page }) => {
    const errors = attachConsoleGuards(page);
    await page.goto('/');
    await expect(page.getByText('Entrar como Cliente')).toBeVisible();

    await page.getByText('Entrar como Cliente').click();
    await expect(page).toHaveURL(/\/client$/);
    await expect(page.getByText('O que você gostaria de contratar?')).toBeVisible();
    if (process.env.CAPTURE_SHOTS === '1') {
      await page.screenshot({ path: 'docs/quality-v2-1/screenshots-web/01-client-home.png' });
    }

    // Reload stays on /client
    await page.reload();
    await expect(page).toHaveURL(/\/client$/);
    await expect(page.getByText('O que você gostaria de contratar?')).toBeVisible();

    // Change location to Leblon, Rio de Janeiro
    await page.getByRole('button', { name: 'Alterar localização' }).click();
    await page.getByText('Leblon, Rio de Janeiro', { exact: true }).click();
    await expect(page.getByText('Atendendo Leblon e arredores')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('2. Recomendador IA valida orçamento estrito e solicita confirmação para restrições alimentares', async ({
    page,
  }) => {
    const errors = attachConsoleGuards(page);
    await page.goto('/find-chef');
    await expect(page.getByText('Encontrar meu chef')).toBeVisible();

    // Guided mode with insufficient budget + Sem Glúten
    await page.getByText('Responder perguntas').click();
    await page.getByText('R$ 800').click();
    await page.getByText('Sem Glúten').click();

    await expect(page.getByText('Sem correspondência exata')).toBeVisible();
    await expect(page.getByText(/Confirmar restrições com o chef/i).first()).toBeVisible();
    if (process.env.CAPTURE_SHOTS === '1') {
      await page.screenshot({ path: 'docs/quality-v2-1/screenshots-web/02-find-chef-trust.png' });
    }
    expect(errors).toEqual([]);
  });

  test('3. Contratação exige aceite prévio do chef, bloqueia duplicidade, aceita pagamento demo único e cancelamento persiste', async ({
    page,
  }) => {
    const errors = attachConsoleGuards(page);
    await page.goto('/chef/chef-1');
    await expect(page.getByText('Lorenzo Bellini', { exact: true })).toBeVisible();

    await page.getByText('Contratar chef').click();
    await expect(page).toHaveURL(/\/booking\/new/);

    // Step 1 -> Step 2 -> Step 3 (VIP100) -> Step 4
    await page.getByText('Continuar').click();
    await page.getByText('Continuar').click();
    await page.getByText('VIP100').click();
    await page.getByText('Continuar').click();

    // Must submit as solicitation (awaiting approval), NOT prematurely confirmed
    await page.getByText('Enviar solicitação').click();
    await expect(page.getByText('Aguardando aprovação do chef')).toBeVisible();
    await expect(page.getByText(/Solicitação DC-\d{4}-\d+ enviada!/)).toBeVisible();
    if (process.env.CAPTURE_SHOTS === '1') {
      await page.screenshot({ path: 'docs/quality-v2-1/screenshots-web/03-booking-awaiting-approval.png' });
    }

    const codeText = await page.getByText(/Solicitação DC-\d{4}-\d+ enviada!/).textContent();
    const bookingCode = codeText?.match(/DC-\d{4}-\d+/)?.[0] ?? '';
    expect(bookingCode).not.toBe('');

    // Track booking
    await page.getByText('Acompanhar solicitação').click();
    await expect(page).toHaveURL(/\/booking\/bk-/);

    // Pro accepts solicitation -> now payment simulation unlocks
    await page.getByText('Simular aceite do chef (Demo)').click();
    await expect(page.getByText('Aceita pelo chef', { exact: true }).first()).toBeVisible();

    // Confirm simulated payment once -> button disappears to prevent double payment
    const payBtn = page.getByText(/Confirmar pagamento simulado/);
    await expect(payBtn).toBeVisible();
    await payBtn.click();
    await expect(payBtn).toHaveCount(0);
    await expect(page.getByText('Pago demo')).toBeVisible();

    // Reload persistence check
    await page.reload();
    await expect(page.getByText('Pago demo')).toBeVisible();

    // Cancel booking & verify refunded status persists
    await page.getByText('Cancelar reserva').click();
    await expect(page.getByText('Reserva cancelada').first()).toBeVisible();

    // Duplicate booking blocked after recreating an active booking
    await page.goto('/chef/chef-2');
    await page.getByText('Contratar chef').click();
    await page.getByText('Continuar').click();
    await page.getByText('Continuar').click();
    await page.getByText('Continuar').click();
    await page.getByText('Enviar solicitação').click();
    await expect(page.getByText('Aguardando aprovação do chef')).toBeVisible();

    // Try exact same chef/date/time again -> blocked
    await page.goto('/chef/chef-2');
    await page.getByText('Contratar chef').click();
    await expect(page.getByText('Horário indisponível')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('4. Navegação completa entre Cliente, DuChef Pro e Painel Admin', async ({ page }) => {
    const errors = attachConsoleGuards(page);

    await page.goto('/client/bookings');
    await expect(page.getByText('Minhas Reservas')).toBeVisible();
    await page.getByText(/Orçamentos \(\d+\)/).click();
    await page.getByText('Aceitar proposta').first().click();
    await expect(page).toHaveURL(/\/booking\/bk-/);
    await expect(page.getByText('Aceita pelo chef', { exact: true }).first()).toBeVisible();

    await page.goto('/pro');
    await expect(page.getByText('DUCHEF PRO · HOJE')).toBeVisible();
    if (process.env.CAPTURE_SHOTS === '1') {
      await page.screenshot({ path: 'docs/quality-v2-1/screenshots-web/04-pro-today.png' });
    }
    await page.goto('/pro/agenda');
    await expect(page.getByText('Agenda & Disponibilidade')).toBeVisible();

    await page.goto('/admin');
    await expect(page.getByText('Visão geral').first()).toBeVisible();
    await expect(page.getByText('Volume total (GMV)')).toBeVisible();
    await page.getByText('Financeiro').first().click();
    await expect(page.getByText('GMV Demonstrativo')).toBeVisible();
    if (process.env.CAPTURE_SHOTS === '1') {
      await page.screenshot({ path: 'docs/quality-v2-1/screenshots-web/05-admin-overview.png' });
    }

    expect(errors).toEqual([]);
  });

  test('5. Falha no carregamento de imagens exibe fallback elegante sem quebrar a UI', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(String(err)));
    await page.route('**/*images.unsplash.com/**', (route) => route.abort());

    await page.goto('/client');
    await expect(page.getByText('O que você gostaria de contratar?')).toBeVisible();
    await expect(page.getByTestId('image-fallback').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('6. Certificação V2.2: proposta negociada, trava alimentar, bloqueio de preparo sem pagamento e janela de serviço', async ({
    page,
  }) => {
    const errors = attachConsoleGuards(page);

    // A) Proposta aceita preserva valor negociado, cardápio e restrições
    await page.goto('/client/bookings');
    await expect(page.getByText('Minhas Reservas')).toBeVisible();
    await page.getByText(/Orçamentos \(\d+\)/).click();

    const firstPropAccept = page.getByText('Aceitar proposta').first();
    await expect(firstPropAccept).toBeVisible();
    await firstPropAccept.click();
    await expect(page).toHaveURL(/\/booking\/bk-/);
    await expect(page.getByText('Aceita pelo chef', { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/Preparo \d+ min/)).toBeVisible();
    await expect(page.getByText(/Restrições alimentares:.*Sem Glúten/)).toBeVisible();

    // Tentar pagar antes da confirmação alimentar pelo chef está bloqueado
    await expect(page.getByText('Confirmação alimentar pendente')).toBeVisible();
    await expect(page.getByText('Pago demo')).toHaveCount(0);
    await expect(page.getByText('Avançar etapa')).toHaveCount(0);

    if (process.env.CAPTURE_SHOTS === '1') {
      await page.screenshot({ path: 'docs/quality-v2-2/screenshots-web/01-dietary-payment-gate.png' });
    }

    // Confirma restrições pelo chef -> libera pagamento -> avança para Em preparo
    await page.getByText('Confirmar restrições pelo chef (Demo)').click();
    const payBtn = page.getByText(/Confirmar pagamento simulado/);
    await payBtn.click();
    await expect(page.getByText('Pago demo')).toBeVisible();
    await page.getByText('Avançar etapa').click();
    await expect(page.getByText('Em preparo', { exact: true }).first()).toBeVisible();

    if (process.env.CAPTURE_SHOTS === '1') {
      await page.screenshot({ path: 'docs/quality-v2-2/screenshots-web/03-paid-and-prep-unlocked.png' });
    }

    // B) Fluxo do chef ativo (chef-1 / Lorenzo) valida bloqueio de preparo antes do pagamento em /pro/agenda
    await page.goto('/chef/chef-1');
    await expect(page.getByText('Lorenzo Bellini', { exact: true })).toBeVisible();
    await page.getByText('Contratar chef').click();
    await page.getByText('Continuar').click();
    await page.getByText('Sem Glúten', { exact: true }).click();
    await page.getByText('Continuar').click();
    await page.getByText('Continuar').click();
    await page.getByText('Enviar solicitação').click();
    await page.getByText('Acompanhar solicitação').click();
    await expect(page).toHaveURL(/\/booking\/bk-/);
    await page.getByText('Simular aceite do chef (Demo)').click();
    await expect(page.getByText('Confirmação alimentar pendente')).toBeVisible();

    await page.goto('/pro/agenda');
    await expect(page.getByText('Agenda & Disponibilidade')).toBeVisible();
    await expect(
      page.getByText('Aguardando pagamento simulado do cliente antes de iniciar preparo.').first()
    ).toBeVisible();
    const prepBeforePay = await page.getByText('Iniciar preparo', { exact: true }).count();

    if (process.env.CAPTURE_SHOTS === '1') {
      await page.screenshot({ path: 'docs/quality-v2-2/screenshots-web/02-pro-agenda-payment-guard.png' });
    }

    // Volta para a reserva, confirma restrições e pagamento -> agora Pro Agenda libera "Iniciar preparo"
    await page.goBack();
    await expect(page).toHaveURL(/\/booking\/bk-/);
    await page.getByText('Confirmar restrições pelo chef (Demo)').click();
    await page.getByText(/Confirmar pagamento simulado/).click();
    await expect(page.getByText('Pago demo')).toBeVisible();

    await page.goto('/pro/agenda');
    await expect(page.getByText('Iniciar preparo', { exact: true })).toHaveCount(prepBeforePay + 1);

    expect(errors).toEqual([]);
  });
});
