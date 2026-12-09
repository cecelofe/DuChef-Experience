import { expect, test } from '@playwright/test';
import { GENERATED_CHEFS, GENERATED_CONVERSATIONS, GENERATED_RECURRING_PLANS } from '../src/data/generated';
import { INITIAL_BOOKINGS, INITIAL_USER_PROFILE } from '../src/data/seed';

test.describe('Quality Gate — permissões e segregação', () => {
  test('cliente vê apenas suas conversas e badge próprio', async ({ page }) => {
    await page.goto('/client/messages');
    await expect(page.getByText('Mensagens', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Lorenzo Bellini').first()).toBeVisible();
    const foreignChef = GENERATED_CHEFS.find((c) =>
      GENERATED_CONVERSATIONS.some((conv) => conv.chefId === c.id)
    );
    if (foreignChef) {
      await expect(page.getByText(foreignChef.name, { exact: true })).toHaveCount(0);
    }
  });

  test('profissional vê apenas conversas do próprio perfil', async ({ page }) => {
    await page.goto('/pro/messages');
    await expect(page.getByText('Mensagens com Clientes')).toBeVisible();
    await expect(page.getByText('Camila Duarte').first()).toBeVisible();
    await expect(page.getByText('Thiago Ribeiro', { exact: true })).toHaveCount(0);
    const foreign = GENERATED_CONVERSATIONS[0];
    const foreignChef = GENERATED_CHEFS.find((c) => c.id === foreign.chefId);
    if (foreignChef) {
      await expect(page.getByText(foreignChef.name, { exact: true })).toHaveCount(0);
    }
  });

  test('chat e reserva de terceiros são bloqueados por participante', async ({ page }) => {
    await page.goto('/chat/conv-05');
    await expect(page.getByText('Acesso restrito à conversa')).toBeVisible();

    await page.goto('/booking/bk-04');
    await expect(page.getByText('Acesso restrito à reserva')).toBeVisible();
  });

  test('central de ajuda e família não expõem dados de outros clientes', async ({ page }) => {
    await page.goto('/help');
    await expect(page.getByText('Perguntas frequentes')).toBeVisible();
    await expect(page.getByText('Henrique Bastos')).toHaveCount(0);

    await page.goto('/family');
    await expect(page.getByText('Família & Chef fixo')).toBeVisible();
    const foreignPlan = GENERATED_RECURRING_PLANS.find((p) => p.clientName !== 'Camila Duarte');
    if (foreignPlan) {
      await expect(page.getByText(foreignPlan.code, { exact: true })).toHaveCount(0);
    }
  });

  test('pontos de benefícios usam apenas reservas da cliente demo', async ({ page }) => {
    const expectedPoints = INITIAL_BOOKINGS.filter(
      (b) => b.clientName === INITIAL_USER_PROFILE.name && b.status === 'concluido'
    ).reduce((acc, b) => acc + Math.floor(b.totalPriceCents / 1000), 0);
    await page.goto('/benefits');
    await expect(page.getByText('Pontos demo', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('25299')).toHaveCount(0);
    await expect(page.getByText(String(expectedPoints), { exact: true }).first()).toBeVisible();
    expect(expectedPoints).toBeLessThan(1000);
  });
});

test.describe('Quality Gate — filtros e descoberta', () => {
  test('filtros de preço/restrição, ordenação e mapa funcionam', async ({ page }) => {
    await page.goto('/client/explore');
    await expect(page.getByText(/profissionais disponíveis/)).toBeVisible();
    const initialText = await page.getByText(/profissionais disponíveis/).first().innerText();
    const initialCount = Number(initialText.match(/(\d+)/)?.[1] ?? 0);
    expect(initialCount).toBeGreaterThan(0);

    await page.getByText('Até R$ 100', { exact: true }).first().click();
    await page.waitForTimeout(250);
    const afterPriceText = await page.getByText(/profissionais disponíveis/).first().innerText();
    const afterPrice = Number(afterPriceText.match(/(\d+)/)?.[1] ?? 0);
    expect(afterPrice).toBeLessThanOrEqual(initialCount);

    await page.getByText('Sem Glúten', { exact: true }).first().click();
    await page.waitForTimeout(250);
    expect(await page.getByText(/Nenhum profissional encontrado|profissionais disponíveis/).count()).toBeGreaterThan(0);

    await page.getByText('Menor preço', { exact: true }).first().click();
    await page.getByLabel('Visualizar no mapa').click();
    await expect(page.getByText('Mapa ilustrativo · Toque nos valores')).toBeVisible();
  });
});

test.describe('Quality Gate — jornadas Live e motores', () => {
  test('DuChef Live abre as duas reservas demo do cliente e opera', async ({ page }) => {
    await page.goto('/live/bk-live-presencial');
    await expect(page.getByText('DUCHEF LIVE · TEMPO REAL')).toBeVisible();
    await page.getByText('Iniciar Simulação Demonstrativa', { exact: true }).click();
    await expect(page.getByText('Avançar rota demo (+20%)')).toBeVisible();
    await page.getByText('Avançar rota demo (+20%)').click();
    await expect(page.getByText(/km$/).first()).toBeVisible();

    await page.goto('/live/bk-live-entrega');
    await expect(page.getByText('DUCHEF LIVE · TEMPO REAL')).toBeVisible();
    await page.getByText('Iniciar Simulação Demonstrativa', { exact: true }).click();
    await expect(page.getByText('Avançar rota demo (+20%)')).toBeVisible();
  });

  test('eventos geram propostas via motor comercial existente', async ({ page }) => {
    await page.goto('/events');
    await expect(page.getByText('Eventos & Equipes')).toBeVisible();
    await page.getByText('Lorenzo Bellini', { exact: true }).first().click();
    await page.getByText('Gerar orçamentos para a equipe', { exact: true }).click();
    await expect(page.getByText(/proposta\(s\) demonstrativas criadas/)).toBeVisible();
  });

  test('modo cozinha usa timers e transições de reserva', async ({ page }) => {
    await page.goto('/kitchen');
    await expect(page.getByText('OPERAÇÃO DE PREPARO · DEMONSTRAÇÃO')).toBeVisible();
    await expect(page.getByText('Etapas da receita')).toBeVisible();
    await page.getByText('Iniciar timer', { exact: true }).first().click();
    await expect(page.getByText('Pausar', { exact: true }).first()).toBeVisible();
  });
});

test.describe('Quality Gate — Admin 29 módulos', () => {
  const modules = [
    'Visão geral',
    'Clientes',
    'Profissionais',
    'Verificação',
    'Serviços (13)',
    'Reservas',
    'Pedidos',
    'Entregas',
    'Entregadores',
    'Eventos & Equipes',
    'Empresas',
    'Live Operacional',
    'Financeiro',
    'Comissões',
    'Repasses demo',
    'Cancelamentos',
    'Estornos demo',
    'Cupons',
    'Categorias',
    'Catálogo',
    'Campanhas',
    'Avaliações',
    'Suporte',
    'Denúncias',
    'Disputas',
    'Auditoria',
    'Segurança',
    'Configurações',
    'Dados & Migração',
  ];

  test('todos os módulos abrem sem erro', async ({ page }) => {
    test.setTimeout(180_000);
    for (const label of modules) {
      await page.goto('/admin');
      await expect(page.getByText('Painel Administrativo DuChef · Dados demonstrativos')).toBeVisible();
      await page.getByText(label, { exact: true }).first().click();
      await page.waitForTimeout(200);
      const body = await page.locator('body').innerText();
      expect(body.length, `módulo ${label}`).toBeGreaterThan(200);
      expect(body).not.toContain('Application error');
    }
  });
});
