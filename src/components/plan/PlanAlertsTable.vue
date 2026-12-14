<template>
  <q-table
    flat
    :rows="rows"
    :columns="columns"
    row-key="id"
    :loading="loading"
    v-model:pagination="pagination"
    :rows-per-page-options="[0]"
    data-testid="plan-alerts-table"
    @request="onRequest"
  >
    <template #body-cell-tenant="props">
      <q-td :props="props">
        <router-link v-if="props.row.tenant" class="alert-tenant" :to="{ name: 'tenant', params: { id: props.row.tenant.id } }">
          {{ props.row.tenant.name }}
        </router-link>
        <div v-if="props.row.tenant" class="alert-sub">{{ props.row.tenant.slug }}</div>
      </q-td>
    </template>

    <template #body-cell-type="props">
      <q-td :props="props">
        <AppStatus :label="props.row.label" :tone="planAlertTone(props.row.type)" />
        <div v-if="props.row.notifies_commercial" class="alert-sub">E-mail ao comercial</div>
      </q-td>
    </template>

    <template #body-cell-body="props">
      <q-td :props="props" class="alert-body">{{ props.row.body }}</q-td>
    </template>

    <template #body-cell-created_at="props">
      <q-td :props="props" class="alert-date">{{ fmt.dateTime(props.row.created_at) }}</q-td>
    </template>

    <template #no-data>
      <AppEmptyState icon="sym_o_data_usage" title="Nenhum aviso" :description="emptyText" />
    </template>
  </q-table>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { QTableColumn } from 'quasar';
import { AppStatus, AppEmptyState } from '@/design-system';
import { planAlertsService } from '@/services/planAlerts';
import type { PlatformPlanAlert } from '@/types/admin';
import { planAlertTone } from '@/utils/adminStatus';
import { useFormat } from '@/composables/useFormat';
import { useNotify } from '@/composables/useNotify';

/**
 * Avisos do plano (CON-13, SPEC_LIMITES_CONECTA_FREE §5.5.4): a mesma lista na página geral e, com `tenantId`,
 * no detalhe da empresa. Só números, datas e estado (ADR-002).
 */
const props = defineProps<{ tenantId?: string }>();
const fmt = useFormat();
const notify = useNotify();

const rows = ref<PlatformPlanAlert[]>([]);
const loading = ref(false);
const pagination = ref({ page: 1, rowsPerPage: 0, rowsNumber: 0 });

const emptyText = computed(() => props.tenantId
  ? 'Esta empresa ainda não recebeu aviso do plano.'
  : 'Nenhuma empresa recebeu aviso do plano.');

const columns = computed<QTableColumn[]>(() => [
  ...(props.tenantId ? [] : [{ name: 'tenant', label: 'Empresa', field: 'tenant', align: 'left' } as QTableColumn]),
  { name: 'type', label: 'Aviso', field: 'type', align: 'left' },
  { name: 'body', label: 'Detalhe', field: 'body', align: 'left' },
  { name: 'created_at', label: 'Enviado em', field: 'created_at', align: 'left' },
]);

async function fetchPage(page: number) {
  loading.value = true;
  try {
    const res = await planAlertsService.list({ page, ...(props.tenantId ? { tenant_id: props.tenantId } : {}) });
    rows.value = res.data;
    pagination.value.page = res.meta?.current_page ?? 1;
    pagination.value.rowsNumber = res.meta?.total ?? res.data.length;
  } catch (e) {
    notify.error(e);
  } finally {
    loading.value = false;
  }
}

function onRequest(p: { pagination: { page: number } }) {
  void fetchPage(p.pagination.page);
}

onMounted(() => fetchPage(1));
</script>

<style scoped>
.alert-tenant { font-weight: 600; color: var(--ink); text-decoration: none; }
.alert-tenant:hover { text-decoration: underline; }
.alert-sub { font-size: 12px; color: var(--ink-3); margin-top: 2px; }
.alert-body { white-space: normal; min-width: 280px; color: var(--ink-2); }
.alert-date { white-space: nowrap; font-variant-numeric: tabular-nums; }
</style>
