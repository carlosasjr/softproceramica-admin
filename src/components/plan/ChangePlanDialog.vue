<template>
  <AppDialog :model-value="modelValue" title="Trocar plano" min-width="460px" @update:model-value="$emit('update:modelValue', $event)">
    <div class="cpd-current">Plano atual: <b>{{ tenant.plan?.name ?? '—' }}</b></div>

    <q-select
      v-model="planSlug"
      outlined
      dense
      emit-value
      map-options
      label="Novo plano"
      :options="options"
      :loading="loadingPlans"
      data-testid="change-plan-select"
    />

    <ul class="cpd-rules">
      <li>Vale na hora: os limites passam a ser os do plano novo e o modo restrito acaba.</li>
      <li>Se o plano novo tiver limites, nada é apagado. O que passar do limite continua, mas não dá para criar mais.
        As conversas do mês acima da faixa ficam só para leitura.</li>
      <li>A troca fica no histórico da empresa. Cobrança e pagamento não mudam por aqui.</li>
    </ul>

    <template #actions>
      <q-btn flat no-caps label="Cancelar" v-close-popup />
      <q-btn unelevated no-caps color="primary" label="Trocar plano" :disable="!planSlug" :loading="saving"
             data-testid="change-plan-confirm" @click="confirm" />
    </template>
  </AppDialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { AppDialog } from '@/design-system';
import { plansService } from '@/services/plans';
import { tenantsService } from '@/services/tenants';
import type { Plan, Tenant } from '@/types/admin';
import { useNotify } from '@/composables/useNotify';

/** Troca de plano pelo operador (CON-16, SPEC_LIMITES_CONECTA_FREE §3.2). A regra mora na api. */
const props = defineProps<{ modelValue: boolean; tenant: Tenant }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean]; changed: [tenant: Tenant] }>();
const notify = useNotify();

const plans = ref<Plan[]>([]);
const loadingPlans = ref(false);
const planSlug = ref<string | null>(null);
const saving = ref(false);

const options = computed(() => plans.value
  .filter((p) => p.slug !== props.tenant.plan?.slug)
  .map((p) => ({ label: p.name, value: p.slug })));

watch(() => props.modelValue, async (open) => {
  if (!open) return;
  planSlug.value = null;
  if (plans.value.length) return;
  loadingPlans.value = true;
  try {
    plans.value = await plansService.list();
  } catch (e) {
    notify.error(e);
  } finally {
    loadingPlans.value = false;
  }
});

async function confirm() {
  if (!planSlug.value) return;
  saving.value = true;
  try {
    const updated = await tenantsService.changePlan(props.tenant.id, planSlug.value);
    notify.success(`Plano trocado para ${updated.plan?.name ?? planSlug.value}.`);
    emit('changed', updated);
    emit('update:modelValue', false);
  } catch (e) {
    notify.error(e);
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.cpd-current { font-size: 14px; color: var(--ink-2); margin-bottom: 12px; }
.cpd-rules { margin: 14px 0 0; padding-left: 18px; font-size: 12.5px; color: var(--ink-3); display: grid; gap: 6px; }
</style>
