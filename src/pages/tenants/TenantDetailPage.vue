<template>
  <AppPage width="default">
    <AppPageTitle eyebrow="Tenant" :title="tenant?.name ?? '—'" :subtitle="tenant ? `${tenant.slug}.conectaceramica.com.br` : ''">
      <template #actions>
        <q-btn flat no-caps icon="sym_o_arrow_back" label="Voltar" :to="{ name: 'tenants' }" />
      </template>
    </AppPageTitle>

    <AppLoading v-if="loading" />

    <template v-else-if="tenant">
      <div class="row q-col-gutter-md">
        <div class="col-12 col-md-7">
          <AppCard>
            <div class="detail-row"><span>Status</span><AppStatus :label="tenantBadge(tenant.status).label" :tone="tenantBadge(tenant.status).tone" /></div>
            <q-separator class="q-my-sm" />
            <div class="detail-row"><span>Subdomínio</span><code>{{ tenant.slug }}</code></div>
            <div class="detail-row">
              <span>Plano</span>
              <div class="plan-cell">
                <b data-testid="tenant-plan-name">{{ tenant.plan?.name ?? '—' }}</b>
                <q-btn flat dense no-caps color="primary" icon="sym_o_swap_horiz" label="Trocar plano"
                       :disable="!planChangeable" data-testid="tenant-change-plan" @click="changingPlan = true" />
              </div>
            </div>
            <div class="detail-row">
              <span>Estado do plano</span>
              <AppStatus :label="tenant.plan_state_label ?? 'Normal'" :tone="planStateTone(tenant.plan_state)"
                         data-testid="tenant-plan-state" />
            </div>
            <div class="detail-row">
              <span>Conversas do mês</span>
              <span class="usage-value">{{ usageText }}</span>
            </div>
            <div class="detail-row"><span>ID</span><code class="tenant-id">{{ tenant.id }}</code></div>
            <div class="detail-row"><span>Criado em</span>{{ fmt.dateTime(tenant.created_at) }}</div>
            <q-separator class="q-my-sm" />
            <div class="detail-row">
              <span>Empresa interna</span>
              <q-toggle :model-value="tenant.is_internal" :disable="savingInternal" color="primary"
                        data-testid="tenant-internal-toggle" @update:model-value="toggleInternal" />
            </div>
            <div class="internal-hint">
              Empresas da SoftPro (Demo, Homologação). O mesmo número de WhatsApp só pode ficar conectado em duas
              empresas quando as duas são internas. Vale da próxima conexão em diante.
            </div>
          </AppCard>
        </div>

        <div class="col-12 col-md-5">
          <AppCard>
            <div class="card-label">Provisionamento</div>
            <template v-if="run">
              <div class="detail-row"><span>Etapa</span><AppStatus :label="runBadge(run.status).label" :tone="runBadge(run.status).tone" /></div>
              <div class="detail-row"><span>Passo</span>{{ run.step ?? '—' }}</div>
              <div v-if="run.error" class="run-error">{{ run.error }}</div>
              <div class="detail-row"><span>Atualizado</span>{{ fmt.dateTime(run.updated_at) }}</div>
            </template>
            <div v-else class="text-ink-3">Sem run registrado.</div>
          </AppCard>
        </div>

        <!-- Histórico de trocas de plano (CON-16). -->
        <div class="col-12" data-testid="tenant-plan-changes">
          <AppCard>
            <div class="card-label">Histórico de trocas</div>
            <PlanChangesTable ref="changesTable" :tenant-id="tenant.id" />
          </AppCard>
        </div>

        <!-- Avisos do plano (CON-13): o que a empresa já recebeu sobre uso das conversas e migração. -->
        <div class="col-12" data-testid="tenant-plan-alerts">
          <AppCard>
            <div class="card-label">Avisos do plano</div>
            <PlanAlertsTable :tenant-id="tenant.id" />
          </AppCard>
        </div>
      </div>
    </template>

    <AppEmptyState v-else icon="sym_o_error" title="Tenant não encontrado" />

    <ChangePlanDialog v-if="tenant" v-model="changingPlan" :tenant="tenant" @changed="onPlanChanged" />
  </AppPage>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { AppPage, AppPageTitle, AppCard, AppStatus, AppLoading, AppEmptyState } from '@/design-system';
import { tenantsService } from '@/services/tenants';
import PlanAlertsTable from '@/components/plan/PlanAlertsTable.vue';
import ChangePlanDialog from '@/components/plan/ChangePlanDialog.vue';
import PlanChangesTable from '@/components/plan/PlanChangesTable.vue';
import type { ProvisioningRun, Tenant } from '@/types/admin';
import { tenantBadge, runBadge, planStateTone } from '@/utils/adminStatus';
import { useFormat } from '@/composables/useFormat';
import { useNotify } from '@/composables/useNotify';

const props = defineProps<{ id: string }>();
const fmt = useFormat();
const notify = useNotify();

const tenant = ref<Tenant | null>(null);
const run = ref<ProvisioningRun | null>(null);
const loading = ref(true);
const savingInternal = ref(false);
const changingPlan = ref(false);
const changesTable = ref<InstanceType<typeof PlanChangesTable> | null>(null);

// Empresa ainda sendo criada (ou que falhou) não tem banco para a troca entrar (CON-16).
const planChangeable = computed(() => !!tenant.value && !['provisioning', 'failed'].includes(tenant.value.status));

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const usageText = computed(() => {
  const usage = tenant.value?.conversation_usage;
  if (!usage) return '—';
  const [year, month] = usage.month.split('-');
  return `${usage.counted} em ${MONTHS[Number(month) - 1] ?? usage.month} de ${year}`;
});

function onPlanChanged(updated: Tenant) {
  if (tenant.value) tenant.value = { ...tenant.value, ...updated };
  void changesTable.value?.reload();
}

async function toggleInternal(value: boolean) {
  if (!tenant.value) return;
  savingInternal.value = true;
  try {
    const updated = await tenantsService.setInternal(tenant.value.id, value);
    tenant.value = { ...tenant.value, is_internal: updated.is_internal };
    notify.success(value ? 'Marcada como empresa interna.' : 'Deixou de ser empresa interna.');
  } catch (e) {
    notify.error(e);
  } finally {
    savingInternal.value = false;
  }
}

onMounted(async () => {
  try {
    const { tenant: t, provisioning } = await tenantsService.get(props.id);
    tenant.value = t;
    run.value = provisioning;
  } catch (e) {
    notify.error(e);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.detail-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 7px 0; font-size: 14px; }
.detail-row span { color: var(--ink-2); }
.detail-row code { background: var(--surface-3); padding: 2px 8px; border-radius: 6px; }
.tenant-id { font-size: 11px; }
.internal-hint { font-size: 12.5px; color: var(--ink-3); margin-top: 2px; }
.plan-cell { display: flex; align-items: center; gap: 8px; }
.usage-value { font-variant-numeric: tabular-nums; }
.card-label { font-weight: 600; color: var(--ink); margin-bottom: 8px; }
.run-error { background: var(--tone-red-bg); color: var(--tone-red-fg); padding: 8px 10px; border-radius: 8px; font-size: 12.5px; margin: 6px 0; }
</style>
