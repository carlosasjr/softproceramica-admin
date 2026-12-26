<template>
  <q-page class="login-page">
    <div class="login-card">
      <div class="login-card__brand">
        <AppBrand :height="38" />
      </div>

      <div class="login-card__head">
        <h2 class="login-card__title text-center">{{ title }}</h2>
        <p class="login-card__sub">{{ subtitle }}</p>
      </div>

      <slot />

      <div class="login-card__foot text-ink-3">
        <q-icon name="sym_o_shield" size="15px" class="q-mr-xs" />
        Realm de operador · isolado do app de Tenant
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import AppBrand from '@/components/AppBrand.vue';

/** O cartão das telas públicas do Console: entrar, pedir o link e criar a senha nova. */
defineProps<{ title: string; subtitle: string }>();
</script>

<style scoped>
.login-page { display: flex; align-items: center; justify-content: center; width: 100%; }
.login-card {
  width: 100%; max-width: 400px; background: var(--surface); border: 1px solid var(--border);
  border-radius: 20px; padding: 38px 34px; box-shadow: 0 18px 50px rgba(16, 24, 40, .10);
}
.login-card__brand { display: flex; justify-content: center; margin-bottom: 26px; }
.login-card__title { font-family: 'Exo 2', sans-serif; font-weight: 700; font-size: 22px; margin: 0; color: var(--ink); }
.login-card__sub { color: var(--ink-2); font-size: 14px; margin: 6px 0 36px; text-align: center; }
.login-card :deep(.login-card__btn) { border-radius: 12px; padding: 11px; font-weight: 600; margin-top: 6px; }
.login-card :deep(.login-card__link) { display: block; text-align: center; color: var(--ink-2); font-size: 14px; }
.login-card :deep(.login-card__message) { display: flex; gap: 10px; color: var(--ink); font-size: 14.5px; line-height: 1.45; }
.login-card__foot {
  margin-top: 26px; text-align: center; font-size: 12.5px; display: flex; align-items: center; justify-content: center;
}
</style>
