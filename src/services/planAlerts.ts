import { api } from './http';
import type { Paginated } from '@/types/models';
import type { PlatformPlanAlert } from '@/types/admin';

export interface PlanAlertListParams {
  tenant_id?: string;
  page?: number;
  per_page?: number;
}

/** Avisos do plano das empresas (CON-13, SPEC_LIMITES_CONECTA_FREE §5.5.4), mais recentes primeiro. */
export const planAlertsService = {
  async list(params: PlanAlertListParams = {}): Promise<Paginated<PlatformPlanAlert>> {
    const { data } = await api.get('/platform/plan-alerts', { params });
    return data;
  },
};
