// Mock determinístico da API de operador (Control Plane, ADR-024) — e2e sem backend.
// Intercepta **/api/** e responde fixtures estáveis para os screenshots.

const operator = { id: 1, name: 'Ana Operadora', email: 'ops@conectaceramica.com.br' };

const tenants = [
  { id: 't-alfa-0001', name: 'Cerâmica Alfa', slug: 'alfa', status: 'active', is_internal: false, plan: { slug: 'free', name: 'Conecta Free' }, plan_state: 'restricted', plan_state_label: 'Restrito', conversation_usage: { month: '2026-12', counted: 612 }, created_at: '2026-05-12T13:00:00Z', updated_at: '2026-05-12T13:02:00Z' },
  { id: 't-beta-0002', name: 'Revestimentos Beta', slug: 'beta', status: 'active', is_internal: true, plan: { slug: 'trial', name: 'Trial' }, created_at: '2026-06-01T09:30:00Z', updated_at: '2026-06-01T09:31:00Z' },
  { id: 't-gama-0003', name: 'Porcelanato Gama', slug: 'gama', status: 'provisioning', is_internal: false, plan: { slug: 'trial', name: 'Trial' }, created_at: '2026-07-13T11:00:00Z', updated_at: '2026-07-13T11:00:20Z' },
];

const run = { id: 9, tenant_id: 't-alfa-0001', status: 'ready', step: 'done', error: null, created_at: '2026-05-12T13:00:00Z', updated_at: '2026-05-12T13:02:00Z' };

const leads = [
  { id: 1, name: 'Marcos Telha', company: 'Telha Norte Revestimentos', cnpj: '11222333000181', email: 'marcos@telhanorte.test', phone: '5548999990001', city: 'Criciúma', state: 'SC', segment: 'industria-ceramica', company_size: 'medio', message: 'Queremos centralizar o atendimento e o comercial.', plan_slug: 'pro', source: 'early_access', consent: true, attribution: { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'demo' }, status: 'qualified', tenant_id: null, converted_at: null, previous_requests_count: 1, existing_tenant: null, created_at: '2026-07-10T14:20:00Z' },
  { id: 2, name: 'Júlia Barros', company: 'Distribuidora Barros', cnpj: '12ABC34501DE35', email: 'julia@barros.test', phone: '5511988887777', city: 'São Paulo', state: 'SP', segment: 'revendas', company_size: 'grande', message: null, plan_slug: null, source: 'specialist', consent: true, attribution: { utm_source: 'linkedin' }, status: 'new', tenant_id: null, converted_at: null, previous_requests_count: 0, existing_tenant: { id: 't-alfa-0001', slug: 'alfa', name: 'Cerâmica Alfa', plan: 'Pro' }, created_at: '2026-07-12T10:05:00Z' },
  { id: 3, name: 'Pedro Rocha', company: null, cnpj: null, email: 'pedro@rep.test', phone: null, city: 'Curitiba', state: 'PR', segment: 'representantes', company_size: null, message: 'Sou representante e atendo várias cerâmicas.', plan_slug: null, source: 'contato', consent: true, attribution: {}, status: 'contacted', tenant_id: null, converted_at: null, previous_requests_count: 0, existing_tenant: null, created_at: '2026-07-12T16:40:00Z' },
  { id: 4, name: 'Sônia Lima', company: 'Cerâmica Sul', cnpj: '19922790000190', email: 'sonia@ceramicasul.test', phone: '5551999992222', city: 'Porto Alegre', state: 'RS', segment: 'industria-ceramica', company_size: 'medio', message: null, plan_slug: 'pro', source: 'contato', consent: true, attribution: { utm_source: 'google' }, status: 'converted', tenant_id: 't-alfa-0001', converted_at: '2026-05-12T13:02:00Z', previous_requests_count: 0, existing_tenant: null, created_at: '2026-04-30T08:00:00Z' },
];

const plans = [
  { slug: 'trial', name: 'Trial', description: '14 dias', price_amount: 0, currency: 'BRL', billing_period: 'mensal', highlight: false, display_order: 1 },
  { slug: 'free', name: 'Conecta Free', description: 'Para começar', price_amount: 0, currency: 'BRL', billing_period: 'mensal', highlight: false, display_order: 0 },
  { slug: 'pro', name: 'Pro', description: 'Operação completa', price_amount: 49000, currency: 'BRL', billing_period: 'mensal', highlight: true, display_order: 2 },
];

// Avisos do plano (CON-13): só números, datas e estado (ADR-002).
const alfa = { id: 't-alfa-0001', name: 'Cerâmica Alfa', slug: 'alfa' };
const beta = { id: 't-beta-0002', name: 'Revestimentos Beta', slug: 'beta' };
const planAlerts = [
  { id: 4, tenant: alfa, type: 'reply_locked', label: 'Conversas só para leitura', title: 'Conversas novas só para leitura até o mês virar', body: 'O limite de conversas de dezembro de 2026 foi atingido. As conversas novas continuam chegando e ficam visíveis, mas só para leitura na central até o mês virar. Responda pelo WhatsApp do celular ou fale com a SoftPro para mudar de plano.', notifies_commercial: false, reference: '2026-12', data: { month: '2026-12', counted: 601, limit: 500, tolerance_limit: 600 }, created_at: '2026-12-14T15:10:00Z' },
  { id: 3, tenant: alfa, type: 'usage_100', label: 'Limite de conversas atingido', title: 'Limite de conversas do plano atingido', body: 'A empresa chegou a 500 conversas em dezembro de 2026. Há uma margem até 600; acima disso, as conversas novas ficam só para leitura na central até o mês virar.', notifies_commercial: true, reference: '2026-12', data: { month: '2026-12', counted: 500, limit: 500, tolerance_limit: 600 }, created_at: '2026-12-12T10:00:00Z' },
  { id: 2, tenant: beta, type: 'migration_notice', label: 'Aviso de migração', title: 'Aviso de mudança para o plano Pro', body: 'A empresa passou de 500 conversas em dois meses seguidos. O prazo para mudar para o plano Pro vai até 31/12/2026 às 00:05. Sem a mudança, a partir dessa data as conversas novas acima de 500 no mês ficam só para leitura, sem a margem.', notifies_commercial: true, reference: '2026-12-01T03:05:00Z', data: { deadline: '2026-12-31T03:05:00Z', limit: 500, tolerance_limit: 600 }, created_at: '2026-12-01T03:05:00Z' },
  { id: 1, tenant: alfa, type: 'usage_80', label: '80% das conversas', title: 'Sua empresa usou 80% das conversas do mês', body: 'A empresa chegou a 400 conversas em dezembro de 2026, de 500 do plano. Até 600 tudo funciona normalmente. Acima disso, as conversas novas ficam só para leitura na central até o mês virar.', notifies_commercial: false, reference: '2026-12', data: { month: '2026-12', counted: 400, limit: 500, tolerance_limit: 600 }, created_at: '2026-12-08T09:00:00Z' },
];

// Histórico de trocas de plano (CON-16): uma troca antiga, de Trial para Conecta Free.
const planChanges = [
  { id: 1, from_plan: { slug: 'trial', name: 'Trial' }, to_plan: { slug: 'free', name: 'Conecta Free' }, previous_plan_state: 'normal', previous_plan_state_label: 'Normal', operator: { id: 1, name: 'Ana Operadora' }, created_at: '2026-10-02T13:00:00Z' },
];

const json = (route, body, status = 200) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

const paginated = (data) => ({ data, meta: { current_page: 1, last_page: 1, total: data.length, per_page: 20 } });

export async function installMocks(ctx) {
  await ctx.route('**/api/**', async (route) => {
    const req = route.request();
    const method = req.method();
    const path = new URL(req.url()).pathname.replace(/^.*\/api\//, '/');

    if (path === '/platform/auth/config') return json(route, { data: { captcha_site_key: null } });
    if (path === '/platform/auth/login' && method === 'POST') return json(route, { token: 'e2e-mock-token', user: operator });
    // "Esqueci minha senha" (SPEC_SENHA_CONSOLE): só o código `valido` serve.
    if (path === '/platform/auth/password/forgot' && method === 'POST') return json(route, { data: { status: 'accepted' } }, 202);
    if (path === '/platform/auth/password/reset' && method === 'POST') {
      const valid = JSON.parse(req.postData() || '{}').token === 'valido';
      return valid ? route.fulfill({ status: 204 }) : json(route, { message: 'Este link não vale mais. Peça outro.', errors: { token: ['Este link não vale mais. Peça outro.'] } }, 422);
    }
    if (path === '/platform/auth/logout') return json(route, { ok: true });
    if (path === '/platform/me') return json(route, { user: operator });

    if (path === '/platform/tenants' && method === 'GET') return json(route, paginated(tenants));
    if (path === '/platform/tenants' && method === 'POST') return json(route, { slug: 'nova', status: 'queued', admin_email: 'admin@nova.test', admin_password: 'Ab3-Kf9-Zq2x' }, 202);
    if (/^\/platform\/tenants\/[^/]+\/provisioning$/.test(path)) return json(route, { status: 'active', tenant: tenants[0], run });
    // CON-16: trocar o plano e histórico de trocas.
    if (/^\/platform\/tenants\/[^/]+\/plan$/.test(path) && method === 'PATCH') {
      const body = JSON.parse(req.postData() || '{}');
      const to = plans.find((p) => p.slug === body.plan_slug);
      if (!to) return json(route, { message: 'Plano não encontrado.', errors: { plan_slug: ['Plano não encontrado.'] } }, 422);
      planChanges.unshift({ id: planChanges.length + 1, from_plan: tenants[0].plan, to_plan: { slug: to.slug, name: to.name }, previous_plan_state: tenants[0].plan_state, previous_plan_state_label: tenants[0].plan_state_label, operator: { id: 1, name: operator.name }, created_at: '2026-12-14T15:30:00Z' });
      tenants[0] = { ...tenants[0], plan: { slug: to.slug, name: to.name }, plan_state: 'normal', plan_state_label: 'Normal' };
      return json(route, { data: tenants[0] });
    }
    if (/^\/platform\/tenants\/[^/]+\/plan-changes$/.test(path)) return json(route, paginated(planChanges));
    if (/^\/platform\/tenants\/[^/]+$/.test(path) && method === 'PATCH') {
      // CON-4 (ADR-047): marca de empresa interna.
      const body = JSON.parse(req.postData() || '{}');
      tenants[0] = { ...tenants[0], is_internal: body.is_internal };
      return json(route, { data: tenants[0] });
    }
    if (/^\/platform\/tenants\/[^/]+$/.test(path)) return json(route, { data: tenants[0], provisioning: run });

    if (path === '/platform/leads' && method === 'GET') return json(route, paginated(leads));
    if (/^\/platform\/leads\/\d+$/.test(path) && method === 'GET') {
      const id = Number(path.split('/').pop());
      return json(route, { data: leads.find((l) => l.id === id) ?? leads[0] });
    }
    if (/^\/platform\/leads\/\d+$/.test(path) && method === 'PATCH') {
      const id = Number(path.split('/').pop());
      const body = JSON.parse(req.postData() || '{}');
      return json(route, { data: { ...(leads.find((l) => l.id === id) ?? leads[0]), status: body.status } });
    }

    if (path === '/platform/plans') return json(route, { data: plans });

    if (path === '/platform/plan-alerts' && method === 'GET') {
      const tenantId = new URL(req.url()).searchParams.get('tenant_id');
      return json(route, paginated(tenantId ? planAlerts.filter((a) => a.tenant.id === tenantId) : planAlerts));
    }

    return json(route, { message: 'mock: rota não mapeada' }, 404);
  });
}
