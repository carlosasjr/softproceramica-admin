<template>
  <AppPage width="wide">
    <AppPageTitle
      eyebrow="Control Plane"
      title="Avisos do plano"
      subtitle="Avisos de uso das conversas e de migração enviados às empresas, mais recentes primeiro."
    />

    <AppCard>
      <PlanAlertsTable />
    </AppCard>
  </AppPage>
</template>

<script setup lang="ts">
import { AppPage, AppPageTitle, AppCard } from '@/design-system';
import PlanAlertsTable from '@/components/plan/PlanAlertsTable.vue';
</script>
