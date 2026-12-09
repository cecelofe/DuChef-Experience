import { expect, Page, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

interface Scenario {
  id: string;
  title: string;
  group: string;
}

function readScenarios(): Scenario[] {
  const source = fs.readFileSync('app/demo-center.tsx', 'utf8');
  const block = source.slice(source.indexOf('const SCENARIOS'), source.indexOf('const GROUPS'));
  const scenarios: Scenario[] = [];
  const regex = /\{\s*id: '([^']+)',[\s\S]*?title: '([^']+)',[\s\S]*?group: '([^']+)'/g;
  for (const match of block.matchAll(regex)) {
    scenarios.push({ id: match[1], title: match[2], group: match[3] });
  }
  return scenarios;
}

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${String(err)}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (text.includes('Failed to load resource')) return;
    errors.push(`console: ${text}`);
  });
  return errors;
}

test.describe('Quality Gate — Demo Center', () => {
  test('todos os cenários abrem individualmente', async ({ page }) => {
    test.setTimeout(900_000);
    const scenarios = readScenarios();
    expect(scenarios.length).toBeGreaterThanOrEqual(40);
    const outFile = path.resolve('docs/complete-experience-v3-5/quality-gate/scenarios-audit.json');
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    const results: {
      id: string;
      title: string;
      group: string;
      destination: string;
      errors: string[];
      ok: boolean;
      failure?: string;
    }[] = [];

    for (const scenario of scenarios) {
      const errors = collectErrors(page);
      let destination = '';
      let failure: string | undefined;
      let ok = true;
      try {
        await page.goto('/demo-center', { waitUntil: 'domcontentloaded' });
        await expect(page.getByText('Central de Demonstração')).toBeVisible({ timeout: 15_000 });
        // Search spans all groups, so the sweep can open any scenario without
        // relying on ambiguous "Cliente/Profissional" chip labels.
        const search = page.getByPlaceholder('Buscar cenário (ex.: entrega, cupom, auditoria...)');
        await search.fill(scenario.title);
        await page.waitForTimeout(100);
        await page.getByText(scenario.title, { exact: true }).first().click({ timeout: 10_000 });
        await page.waitForURL(
          (url) => !new URL(url).pathname.endsWith('/demo-center'),
          { timeout: 12_000 }
        );
        // waitForURL resolves before the destination screen paints; wait for
        // real rendered content instead of a fixed sleep.
        await page
          .waitForFunction(() => document.body.innerText.trim().length > 100, undefined, {
            timeout: 8000,
          })
          .catch(() => {});
        await page.waitForTimeout(150);
        destination = page.url();
        const body = await page.locator('body').innerText();
        if (body.length < 100 || body.includes('Application error')) {
          ok = false;
          failure = 'conteúdo vazio/erro de aplicação';
        }
      } catch (error) {
        ok = false;
        failure = String(error).slice(0, 300);
        destination = page.url();
      }
      if (errors.length > 0) {
        ok = false;
        failure = `${failure ? `${failure}; ` : ''}${errors.join('; ')}`;
      }
      results.push({
        id: scenario.id,
        title: scenario.title,
        group: scenario.group,
        destination,
        errors,
        ok,
        failure,
      });
      fs.writeFileSync(
        outFile,
        JSON.stringify({ total: scenarios.length, completed: results.length, results }, null, 2)
      );
      console.log(`${ok ? 'OK' : 'FAIL'} ${scenario.title} -> ${destination}`);
    }

    const failures = results.filter((r) => !r.ok);
    expect(failures, JSON.stringify(failures.slice(0, 6), null, 2)).toEqual([]);
  });
});
