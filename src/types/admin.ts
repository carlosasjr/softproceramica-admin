// Tipos do Console Administrativo (Control Plane, ADR-024) — espelham os Resources da API.

export type TenantStatus = 'provisioning' | 'trial' | 'active' | 'suspended' | 'failed';
export type PlatformLeadStatus = 'new' | 'contacted' | 'qualified' | 'converted' | 'discarded';
export type ProvisioningStatus = 'pending' | 'creating' | 'migrating' | 'seeding' | 'ready' | 'failed';
/** Estado do plano da empresa (CON-14 §5.4): espelha o enum `PlanState` da api. */
export type PlanState = 'normal' | 'migration_notice' | 'restricted';
/** Aviso do plano (CON-13, SPEC_LIMITES_CONECTA_FREE §5.5): espelha o enum `PlanUsageAlertType` da api. */
export type PlanUsageAlertType =
  | 'usage_80'
  | 'usage_100'
  | 'reply_locked'
  | 'migration_notice'
  | 'migration_reminder'
  | 'restricted'
  | 'back_to_normal';

export interface PlanRef {
  slug: string | null;
  name: string | null;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  /** Empresa interna da SoftPro (ADR-047): número de WhatsApp repetido só é aceito entre empresas internas. */
  is_internal: boolean;
  plan?: PlanRef | null;
  /** Espelho do estado do plano e das conversas do mês (CON-14 §5.4; console no CON-16). */
  plan_state?: PlanState;
  plan_state_label?: string;
  conversation_usage?: { month: string; counted: number } | null;
  created_at: string;
  updated_at?: string;
}

export interface ProvisioningRun {
  id: number;
  tenant_id: string;
  status: ProvisioningStatus;
  step: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlatformLead {
  id: number;
  name: string;
  company: string | null;
  /** CNPJ normalizado (A-Z/0-9, 14 caracteres) — CON-19. */
  cnpj: string | null;
  email: string;
  phone: string | null;
  city: string | null;
  state: string | null;
  segment: string | null;
  company_size: string | null;
  message: string | null;
  plan_slug: string | null;
  source: string | null;
  consent: boolean;
  attribution: Record<string, string>;
  status: PlatformLeadStatus;
  tenant_id: string | null;
  converted_at: string | null;
  created_at: string;
  /** Outros pedidos com o mesmo CNPJ (selo "pedido repetido"). */
  previous_requests_count: number;
  /** Empresa que já usa este CNPJ (selo "já é cliente"). */
  existing_tenant: { id: string; slug: string; name: string; plan: string | null } | null;
}

export interface Plan {
  slug: string;
  name: string;
  description?: string | null;
  price_amount?: number | null;
  currency?: string | null;
  billing_period?: string | null;
  highlight?: boolean;
  display_order?: number;
}

/** Resposta do polling de provisionamento (GET /platform/tenants/{slug}/provisioning). */
export interface ProvisioningStatusResponse {
  status: string;
  tenant: Tenant | null;
  run: ProvisioningRun | null;
}

/** Resposta 202 do provisionamento (senha exibida uma única vez). */
export interface ProvisionResult {
  slug: string;
  status: string;
  admin_email: string;
  admin_password: string;
}

/** Aviso do plano registrado no console (CON-13): só números, datas e estado (ADR-002). */
export interface PlatformPlanAlert {
  id: number;
  tenant?: { id: string; name: string; slug: string } | null;
  type: PlanUsageAlertType;
  label: string;
  title: string;
  body: string;
  notifies_commercial: boolean;
  reference: string;
  data: Record<string, unknown>;
  created_at: string;
}

/** Troca de plano no histórico da empresa (CON-16, SPEC_LIMITES_CONECTA_FREE §3.2). */
export interface TenantPlanChange {
  id: number;
  from_plan: PlanRef | null;
  to_plan: PlanRef | null;
  previous_plan_state: PlanState | null;
  previous_plan_state_label: string | null;
  operator: { id: number; name: string } | null;
  created_at: string;
}
