<template>
  <q-table
    flat
    :rows="rows"
    :columns="columns"
    row-key="id"
    :loading="loading"
    v-model:pagination="pagination"
    :rows-per-page-options="[0]"
    data-testid="plan-changes-table"
    @request="onRequest"
  >
    <template #body-cell-change="props">
      <q-td :props="props">
        <span class="pc-from">{{ props.row.from_plan?.name ?? '—' }}</span>
        <q-icon name="sym_o_arrow_forward" size="16px" class="q-mx-xs pc-arrow" />
        <b>{{ props.row.to_plan?.name ?? '—' }}</b>
      </q-td>
    </template>

    <template #body-cell-previous="props">
      <q-td :props="props">
        <AppStatus v-if="props.row.previous_plan_state" :label="props.row.previous_plan_state_label ?? props.row.previous_plan_state"
                   :tone="planStateTone(props.row.previous_plan_state)" />
        <span v-else>—</span>
      </q-td>
    </template>

    <template #body-cell-operator="props">
      <q-td :props="props">{{ props.row.operator?.name ?? '—' }}</q-td>
    </template>

    <template #body-cell-created_at="props">
      <q-td :props="props" class="pc-date">{{ fmt.dateTime(props.row.created_at) }}</q-td>
    </template>

    <template #no-data>
      <AppEmptyState icon="sym_o_swap_horiz" title="Nenhuma troca" description="O plano desta empresa ainda não foi trocado pelo console." />
    </template>
  </q-table>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { QTableColumn } from 'quasar';
import { AppStatus, AppEmptyState } from '@/design-system';
import { tenantsService } from '@/services/tenants';
import type { TenantPlanChange } from '@/types/admin';
import { planStateTone } from '@/utils/adminStatus';
import { useFormat } from '@/composables/useFormat';
import { useNotify } from '@/composables/useNotify';

/** Histórico de trocas de plano da empresa (CON-16, SPEC_LIMITES_CONECTA_FREE §3.2), mais recentes primeiro. */
const props = defineProps<{ tenantId: string }>();
const fmt = useFormat();
const notify = useNotify();

const rows = ref<TenantPlanChange[]>([]);
const loading = ref(false);
const pagination = ref({ page: 1, rowsPerPage: 0, rowsNumber: 0 });

const columns: QTableColumn[] = [
  { name: 'created_at', label: 'Data', field: 'created_at', align: 'left' },
  { name: 'change', label: 'Troca', field: 'to_plan', align: 'left' },
  { name: 'previous', label: 'Estado antes', field: 'previous_plan_state', align: 'left' },
  { name: 'operator', label: 'Operador', field: 'operator', align: 'left' },
];

async function fetchPage(page: number) {
  loading.value = true;
  try {
    const res = await tenantsService.planChanges(props.tenantId, page);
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

defineExpose({ reload: () => fetchPage(1) });
onMounted(() => fetchPage(1));
</script>

<style scoped>
.pc-from { color: var(--ink-3); }
.pc-arrow { color: var(--ink-3); }
.pc-date { white-space: nowrap; font-variant-numeric: tabular-nums; }
</style>
