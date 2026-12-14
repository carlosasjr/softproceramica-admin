import type { StatusTone } from '@/design-system/tokens';
import type { PlanState, PlanUsageAlertType, PlatformLeadStatus, ProvisioningStatus, TenantStatus } from '@/types/admin';

interface Badge {
  label: string;
  tone: StatusTone;
}

const TENANT: Record<TenantStatus, Badge> = {
  provisioning: { label: 'Provisionando', tone: 'amber' },
  trial: { label: 'Trial', tone: 'blue' },
  active: { label: 'Ativo', tone: 'green' },
  suspended: { label: 'Suspenso', tone: 'grey' },
  failed: { label: 'Falhou', tone: 'red' },
};

const LEAD: Record<PlatformLeadStatus, Badge> = {
  new: { label: 'Novo', tone: 'blue' },
  contacted: { label: 'Em contato', tone: 'amber' },
  qualified: { label: 'Qualificado', tone: 'purple' },
  converted: { label: 'Convertido', tone: 'green' },
  discarded: { label: 'Descartado', tone: 'grey' },
};

const RUN: Record<ProvisioningStatus, Badge> = {
  pending: { label: 'Na fila', tone: 'grey' },
  creating: { label: 'Criando banco', tone: 'amber' },
  migrating: { label: 'Migrando', tone: 'amber' },
  seeding: { label: 'Semeando', tone: 'amber' },
  ready: { label: 'Pronto', tone: 'green' },
  failed: { label: 'Falhou', tone: 'red' },
};

/** Tom do aviso do plano (CON-13); o rótulo vem da api (`label`). */
const PLAN_ALERT: Record<PlanUsageAlertType, StatusTone> = {
  usage_80: 'amber',
  usage_100: 'red',
  reply_locked: 'red',
  migration_notice: 'purple',
  migration_reminder: 'purple',
  restricted: 'red',
  back_to_normal: 'green',
};

/** Tom do estado do plano (CON-14 §5.4); o rótulo vem da api (`plan_state_label`). */
const PLAN_STATE: Record<PlanState, StatusTone> = {
  normal: 'green',
  migration_notice: 'purple',
  restricted: 'red',
};

const FALLBACK: Badge = { label: '—', tone: 'grey' };

export const tenantBadge = (s: string): Badge => TENANT[s as TenantStatus] ?? FALLBACK;
export const leadBadge = (s: string): Badge => LEAD[s as PlatformLeadStatus] ?? FALLBACK;
export const runBadge = (s: string): Badge => RUN[s as ProvisioningStatus] ?? FALLBACK;
export const planStateTone = (s: string | null | undefined): StatusTone => PLAN_STATE[s as PlanState] ?? 'grey';
export const planAlertTone = (s: string): StatusTone => PLAN_ALERT[s as PlanUsageAlertType] ?? 'grey';

/** Origem do pedido de acesso (CON-19): valores que a API grava → rótulo; os demais aparecem como vieram. */
const LEAD_SOURCE: Record<string, string> = {
  early_access: 'Acesso antecipado',
  specialist: 'Especialista',
};

export const leadSourceLabel = (s: string | null): string => (s ? (LEAD_SOURCE[s] ?? s) : '—');

/** Opções de triagem de lead (exclui `converted` — só a promoção o atinge). */
export const LEAD_TRIAGE_OPTIONS: { label: string; value: PlatformLeadStatus }[] = [
  { label: 'Novo', value: 'new' },
  { label: 'Em contato', value: 'contacted' },
  { label: 'Qualificado', value: 'qualified' },
  { label: 'Descartado', value: 'discarded' },
];
