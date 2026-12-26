<template>
  <AuthCard title="Esqueci minha senha" subtitle="Informe o seu e-mail para receber o link e criar uma senha nova.">
    <div v-if="sent" class="q-gutter-y-md" role="status" data-test="forgot-sent">
      <div class="login-card__message">
        <q-icon name="sym_o_mark_email_read" size="22px" color="positive" />
        <span>Se este e-mail for de um operador, o link chega em instantes. Ele vale por 30 minutos.</span>
      </div>
      <router-link class="login-card__link" :to="{ name: 'login' }">Voltar para a entrada</router-link>
    </div>

    <q-form v-else class="q-gutter-y-md" @submit.prevent="submit">
      <q-input
        v-model="email"
        type="email"
        name="email"
        autocomplete="username"
        label="E-mail"
        outlined
        autofocus
        lazy-rules
        :rules="[(v) => !!v || 'Informe o e-mail']"
      >
        <template #prepend><q-icon name="sym_o_mail" /></template>
      </q-input>

      <LoginCaptcha ref="captcha" action="console-password-forgot" />

      <q-btn
        type="submit"
        label="Enviar link"
        unelevated
        no-caps
        size="16px"
        color="primary"
        class="full-width login-card__btn"
        :loading="loading"
      >
        <template #loading><q-spinner-dots /></template>
      </q-btn>
      <router-link class="login-card__link" :to="{ name: 'login' }">Voltar para a entrada</router-link>
    </q-form>
  </AuthCard>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import AuthCard from '@/components/AuthCard.vue';
import LoginCaptcha from '@/components/LoginCaptcha.vue';
import { useNotify } from '@/composables/useNotify';
import { passwordService } from '@/services/password';
import { useAuthStore } from '@/stores/auth';

const notify = useNotify();

const email = ref(useAuthStore().entryEmail);
const loading = ref(false);
const sent = ref(false);
const captcha = ref<InstanceType<typeof LoginCaptcha> | null>(null);

async function submit() {
  loading.value = true;
  try {
    await passwordService.forgot(email.value.trim(), await captcha.value?.solve());
    sent.value = true;
  } catch (e) {
    captcha.value?.reset(); // o token do CAPTCHA vale para um envio só
    notify.error(e, 'Não foi possível pedir o link. Tente novamente.');
  } finally {
    loading.value = false;
  }
}
</script>
