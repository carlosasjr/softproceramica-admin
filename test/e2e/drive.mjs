// Driver E2E do Console Admin (playwright-core + Chrome headless). API mockada.
// Loga como operador e percorre as telas do Control Plane (ADR-024), salvando os prints.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { installMocks } from './api-mock.mjs';

const CHROME = process.env.CHROME_BIN || '/usr/bin/google-chrome';

export async function capture({ app, outDir, viewport = { width: 1440, height: 900 } }) {
  mkdirSync(outDir, { recursive: true });
  const errors = [];
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2 });
  await installMocks(ctx);

  const page = await ctx.newPage();
  page.setDefaultTimeout(15000); // falha em vez de travar quando um elemento não aparece
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

  const shot = async (name) => {
    await page.waitForTimeout(650);
    await page.screenshot({ path: `${outDir}/${name}.png`, fullPage: true });
    console.log('  ✓', name, '→', page.url().replace(app, ''));
  };
  const goto = async (path) => {
    await page.goto(app + path, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle').catch(() => {});
  };

  // 1) Login do operador
  await goto('/login');
  await page.waitForSelector('input[type="email"]', { timeout: 20000 });
  await shot('01-login');

  // 1b) "Esqueci minha senha" (SPEC_SENHA_CONSOLE): pedir o link, criar a senha e link que não vale mais.
  await page.fill('input[type="email"]', 'ops@conectaceramica.com.br');
  await page.locator('[data-test="forgot-link"]').click();
  await page.waitForURL('**/forgot-password');
  if ((await page.inputValue('input[type="email"]')) !== 'ops@conectaceramica.com.br') throw new Error('o e-mail digitado não foi levado');
  await shot('01b-esqueci-minha-senha');
  await page.click('button[type="submit"]');
  await page.locator('[data-test="forgot-sent"]').waitFor();
  await shot('01c-link-pedido');
  const newPassword = async (code) => {
    await page.goto('about:blank');
    await goto('/new-password#' + code);
    await page.fill('input[name="password"]', 'senha-de-teste');
    await page.fill('input[name="confirmation"]', 'senha-de-teste');
    if (page.url().includes('#')) throw new Error('o código continua no endereço');
  };
  await newPassword('vencido');
  await shot('01d-criar-senha-nova');
  await page.click('button[type="submit"]');
  await page.locator('[data-test="password-invalid"]').waitFor();
  // A recusa é esperada: o aviso do navegador sobre o 422 não conta como erro.
  errors.splice(0, errors.length, ...errors.filter((e) => !e.includes('status of 422')));
  await shot('01e-link-nao-vale-mais');
  await newPassword('valido');
  await page.click('button[type="submit"]');
  await page.locator('[data-test="password-done"]').waitFor();
  await shot('01f-senha-trocada');
  await goto('/login');
  await page.waitForSelector('input[type="email"]');
  await page.fill('input[type="email"]', 'ops@conectaceramica.com.br');
  await page.fill('input[type="password"]', 'secret123');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/tenants', { timeout: 15000 }).catch(() => {});
  await page.waitForLoadState('networkidle').catch(() => {});
  // CON-4 (ADR-047): a empresa interna aparece marcada na lista (falha se não aparecer).
  await page.getByTestId('tenant-internal-badge').first().waitFor({ timeout: 5000 });
  await shot('02-tenants');

  // 2) Detalhe de Tenant (status + run de provisionamento)
  await goto('/tenants/t-alfa-0001'); await shot('03-tenant-detalhe');

  // 2b) CON-4: o operador marca a empresa como interna.
  await page.getByTestId('tenant-internal-toggle').click();
  await page.getByText('Marcada como empresa interna.').waitFor({ timeout: 5000 });
  if ((await page.getByTestId('tenant-internal-toggle').getAttribute('aria-checked')) !== 'true') {
    throw new Error('toggle de empresa interna não ficou ligado');
  }
  await shot('03b-tenant-interna');

  // 2c) CON-13: avisos do plano da empresa no detalhe (só os dela).
  const tenantAlerts = page.getByTestId('tenant-plan-alerts');
  await tenantAlerts.getByText('Conversas só para leitura').waitFor({ timeout: 5000 });
  if (await tenantAlerts.getByText('Aviso de migração').count()) throw new Error('aviso de outra empresa no detalhe');
  await tenantAlerts.scrollIntoViewIfNeeded();
  await shot('03c-tenant-avisos-do-plano');

  // 2d) CON-16: trocar o plano (Free restrito → Pro). Vale na hora: estado Normal e a troca no histórico.
  await page.evaluate(() => window.scrollTo(0, 0));
  if ((await page.getByTestId('tenant-plan-state').textContent())?.trim() !== 'Restrito') throw new Error('estado inicial não é Restrito');
  await page.getByTestId('tenant-change-plan').click();
  await page.getByTestId('change-plan-select').click();
  await page.getByRole('option', { name: 'Pro', exact: true }).click();
  await shot('03d-trocar-plano-dialogo');
  await page.getByTestId('change-plan-confirm').click();
  await page.getByText('Plano trocado para Pro.').waitFor({ timeout: 5000 });
  if ((await page.getByTestId('tenant-plan-name').textContent())?.trim() !== 'Pro') throw new Error('plano não mudou na tela');
  if ((await page.getByTestId('tenant-plan-state').textContent())?.trim() !== 'Normal') throw new Error('estado não voltou a Normal');
  await page.getByTestId('plan-changes-table').getByText('Restrito').waitFor({ timeout: 5000 });
  await page.getByTestId('tenant-plan-changes').scrollIntoViewIfNeeded();
  await shot('03e-plano-trocado-historico');

  // 3) Provisionar Tenant (formulário)
  await goto('/tenants/new'); await shot('04-tenant-provisionar');

  // 4) Leads de Plataforma
  await goto('/leads');
  // CON-19: selos "já é cliente" e "pedido repetido" na lista (falha se não aparecerem).
  await page.getByTestId('lead-flag-customer').first().waitFor({ timeout: 5000 });
  await page.getByTestId('lead-flag-repeated').first().waitFor({ timeout: 5000 });
  await shot('05-leads');

  // 5) Detalhe do Lead (triagem + promoção)
  await goto('/leads/1');
  await page.getByTestId('lead-repeated').waitFor({ timeout: 5000 });
  await shot('06-lead-detalhe');

  // 5b) CON-19: pedido de quem já é cliente (CNPJ alfanumérico formatado)
  await goto('/leads/2');
  await page.getByTestId('lead-existing-tenant').waitFor({ timeout: 5000 });
  const cnpj = await page.getByTestId('lead-cnpj').textContent();
  if (cnpj?.trim() !== '12.ABC.345/01DE-35') throw new Error(`CNPJ formatado errado: ${cnpj}`);
  await shot('06b-lead-ja-cliente');

  // 6) Promoção lead → Tenant (formulário pré-preenchido)
  await goto('/tenants/new?lead=1'); await page.waitForTimeout(500);
  const prefilled = await page.getByTestId('provision-cnpj').inputValue();
  if (prefilled !== '11.222.333/0001-81') throw new Error(`CNPJ do pedido não veio para a criação: ${prefilled}`);
  await shot('07-lead-promover');
  await goto('/tenants/new?lead=2');
  await page.getByTestId('provision-existing-tenant').waitFor({ timeout: 5000 });
  await shot('07b-lead-promover-ja-cliente');

  // 6b) CON-13: avisos do plano de todas as empresas, pelo menu.
  await page.locator('.admin-nav .nav-item', { hasText: 'Avisos do plano' }).click();
  await page.waitForURL('**/plan-alerts', { timeout: 5000 });
  await page.getByTestId('plan-alerts-table').getByText('Aviso de migração').waitFor({ timeout: 5000 });
  await page.getByTestId('plan-alerts-table').getByText('Revestimentos Beta').waitFor({ timeout: 5000 });
  await shot('09-avisos-do-plano');

  // 7) Mobile — lista de Tenants
  await page.setViewportSize({ width: 390, height: 844 });
  await goto('/tenants'); await shot('08-tenants-mobile');

  await browser.close();

  if (errors.length) {
    console.warn('  ⚠ erros de console/página:');
    for (const e of errors.slice(0, 10)) console.warn('    -', e);
  }
  return { errors };
}
