/// <reference types="node" />
import { expect, Page, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SHOT_ROOT = path.resolve('docs/complete-experience-v3-5/quality-gate/screenshots');

interface RouteSpec {
  path: string;
  marker: RegExp | string;
  slug: string;
}

const ROUTES: RouteSpec[] = [
  { path: '/', marker: 'Entrar como Cliente', slug: '00-entry' },
  { path: '/onboarding', marker: 'Personalizar experiência', slug: '01-onboarding' },
  { path: '/client', marker: 'O que você gostaria de contratar?', slug: '02-client-home' },
  { path: '/client/explore', marker: /profissionais disponíveis/, slug: '03-client-explore' },
  { path: '/client/bookings', marker: 'Minhas Reservas', slug: '04-client-bookings' },
  { path: '/client/messages', marker: 'Mensagens', slug: '05-client-messages' },
  { path: '/client/profile', marker: 'Preferências gastronômicas', slug: '06-client-profile' },
  { path: '/find-chef', marker: 'Encontrar meu chef', slug: '07-find-chef' },
  { path: '/chef/chef-1', marker: 'Contratar chef', slug: '08-chef-profile' },
  { path: '/experience/exp-01', marker: 'O que você vai viver', slug: '09-experience' },
  { path: '/booking/new?chefId=chef-1', marker: '1. Sua experiência', slug: '10-booking-new' },
  { path: '/booking/bk-01', marker: /Reserva DC-/, slug: '11-booking-detail' },
  { path: '/chat/conv-01', marker: 'Lorenzo Bellini', slug: '12-chat' },
  { path: '/live/bk-01', marker: 'DUCHEF LIVE · TEMPO REAL', slug: '13-live' },
  { path: '/help', marker: 'Perguntas frequentes', slug: '14-help' },
  { path: '/pro', marker: 'DUCHEF PRO · HOJE', slug: '15-pro-today' },
  { path: '/pro/agenda', marker: 'Agenda & Disponibilidade', slug: '16-pro-agenda' },
  { path: '/pro/services', marker: 'Serviços & Ferramentas', slug: '17-pro-services' },
  { path: '/pro/messages', marker: 'Mensagens', slug: '18-pro-messages' },
  { path: '/pro/profile', marker: 'Cadastro profissional', slug: '19-pro-profile' },
  { path: '/admin', marker: 'Visão geral', slug: '20-admin' },
  { path: '/admin?module=audit', marker: /Trilha de Auditoria/, slug: '21-admin-audit' },
  { path: '/demo-center', marker: 'Central de Demonstração', slug: '22-demo-center' },
  { path: '/cart', marker: /Sacola|Sua sacola está vazia/, slug: '23-cart' },
  { path: '/agora', marker: 'DuChef Agora', slug: '24-agora' },
  { path: '/events', marker: 'Eventos & Equipes', slug: '25-events' },
  { path: '/events?mode=company', marker: 'DuChef Empresas', slug: '26-events-company' },
  { path: '/family', marker: 'Família & Chef fixo', slug: '27-family' },
  { path: '/benefits', marker: 'Benefícios', slug: '28-benefits' },
  { path: '/kitchen', marker: 'OPERAÇÃO DE PREPARO', slug: '29-kitchen' },
  { path: '/courier', marker: 'DuChef Entregador', slug: '30-courier' },
  { path: '/pro-inventory', marker: 'Estoque & Fichas técnicas', slug: '31-pro-inventory' },
  { path: '/admin?module=data_migration', marker: 'Dados & Migração', slug: '32-data-migration' },
  { path: '/admin?module=companies', marker: 'Empresas', slug: '33-admin-companies' },
  { path: '/admin?module=orders', marker: 'Pedidos', slug: '34-admin-orders' },
  { path: '/admin?module=couriers', marker: 'Entregadores', slug: '35-admin-couriers' },
];

const VIEWPORTS = [
  { id: 'desktop', width: 1440, height: 900 },
  { id: 'tablet', width: 820, height: 1180 },
  { id: 'mobile', width: 390, height: 844 },
];

function attachErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${String(err)}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    // External image/CDN resources are not app failures; the app has its own
    // deterministic fallback test for unavailable images.
    if (text.includes('Failed to load resource')) return;
    errors.push(`console: ${text}`);
  });
  return errors;
}

test.describe('Quality Gate — todas as rotas', () => {
  test('rotas desktop/tablet/mobile, overflow e screenshots', async ({ page }) => {
    test.setTimeout(600_000);
    const results: {
      route: string;
      viewport: string;
      ok: boolean;
      overflow: boolean;
      scrollHeight: number;
      errors: string[];
    }[] = [];

    for (const viewport of VIEWPORTS) {
      fs.mkdirSync(path.join(SHOT_ROOT, viewport.id), { recursive: true });
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      for (const route of ROUTES) {
        const errors = attachErrors(page);
        await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        let ok = true;
        try {
          await expect(page.getByText(route.marker).first()).toBeVisible({ timeout: 15_000 });
        } catch {
          ok = false;
        }
        await page.waitForTimeout(250);
        const metrics = await page.evaluate(() => ({
          innerWidth: window.innerWidth,
          docWidth: document.documentElement.scrollWidth,
          bodyWidth: document.body.scrollWidth,
          scrollHeight: document.documentElement.scrollHeight,
          text: document.body.innerText.slice(0, 4000),
        }));
        const overflow =
          metrics.docWidth > metrics.innerWidth + 1 || metrics.bodyWidth > metrics.innerWidth + 1;
        if (metrics.text.includes('Application error') || metrics.text.includes('Unhandled Runtime Error')) {
          ok = false;
          errors.push('application error state visible');
        }
        await page.screenshot({
          path: path.join(SHOT_ROOT, viewport.id, `${route.slug}.png`),
          fullPage: false,
        });
        results.push({
          route: route.path,
          viewport: viewport.id,
          ok,
          overflow,
          scrollHeight: metrics.scrollHeight,
          errors,
        });
      }
    }

    fs.writeFileSync(
      path.resolve('docs/complete-experience-v3-5/quality-gate/routes-audit.json'),
      JSON.stringify(results, null, 2)
    );
    const failures = results.filter((r) => !r.ok || r.overflow || r.errors.length > 0);
    expect(failures, JSON.stringify(failures.slice(0, 8), null, 2)).toEqual([]);
  });
});
