import { api } from './http';
import type { Paginated } from '@/types/models';
import type { ProvisioningRun, ProvisioningStatusResponse, ProvisionResult, Tenant, TenantPlanChange } from '@/types/admin';

export interface TenantListParams {
  status?: string;
  search?: string;
  page?: number;
}

export interface ProvisionPayload {
  name: string;
  slug: string;
  admin_name: string;
  admin_email: string;
  admin_password?: string;
  plan_slug?: string;
  document?: string;
  platform_lead_id?: number;
}

/** Gestão de Tenants pelo operador (ADR-024). Páginas nunca chamam a API direto. */
export const tenantsService = {
  async list(params: TenantListParams = {}): Promise<Paginated<Tenant>> {
    const { data } = await api.get('/platform/tenants', { params });
    return data;
  },

  async get(id: string): Promise<{ tenant: Tenant; provisioning: ProvisioningRun | null }> {
    const { data } = await api.get(`/platform/tenants/${id}`);
    return { tenant: data.data, provisioning: data.provisioning ?? null };
  },

  /** Marca ou desmarca a empresa interna (ADR-047). */
  async setInternal(id: string, isInternal: boolean): Promise<Tenant> {
    const { data } = await api.patch(`/platform/tenants/${id}`, { is_internal: isInternal });
    return data.data;
  },

  /** Troca o plano da empresa (CON-16): vale na hora e encerra o modo restrito. */
  async changePlan(id: string, planSlug: string): Promise<Tenant> {
    const { data } = await api.patch(`/platform/tenants/${id}/plan`, { plan_slug: planSlug });
    return data.data;
  },

  /** Histórico de trocas de plano da empresa (CON-16), mais recentes primeiro. */
  async planChanges(id: string, page = 1): Promise<Paginated<TenantPlanChange>> {
    const { data } = await api.get(`/platform/tenants/${id}/plan-changes`, { params: { page } });
    return data;
  },

  /** Enfileira o provisionamento (202). A UI acompanha via provisioningStatus(slug). */
  async provision(payload: ProvisionPayload): Promise<ProvisionResult> {
    const { data } = await api.post('/platform/tenants', payload);
    return data;
  },

  async provisioningStatus(slug: string): Promise<ProvisioningStatusResponse> {
    const { data } = await api.get(`/platform/tenants/${slug}/provisioning`);
    return data;
  },
};
