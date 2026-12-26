<template>
  <AuthCard title="Console da Plataforma" subtitle="Acesso restrito a operadores do Control Plane.">
    <q-form class="q-gutter-y-md" @submit.prevent="submit">
      <q-input
        v-model="email"
        type="email"
        label="E-mail"
        outlined
        autofocus
        lazy-rules
        :rules="[(v) => !!v || 'Informe o e-mail']"
      >
        <template #prepend><q-icon name="sym_o_mail" /></template>
      </q-input>

      <q-input
        v-model="password"
        :type="showPass ? 'text' : 'password'"
        label="Senha"
        outlined
        lazy-rules
        :rules="[(v) => !!v || 'Informe a senha']"
      >
        <template #prepend><q-icon name="sym_o_lock" /></template>
        <template #append>
          <q-icon
            :name="showPass ? 'sym_o_visibility_off' : 'sym_o_visibility'"
            class="cursor-pointer"
            @click="showPass = !showPass"
          />
        </template>
      </q-input>

      <LoginCaptcha ref="captcha" action="console-login" />

      <q-btn
        type="submit"
        label="Entrar"
        unelevated
        no-caps
        size="16px"
        color="primary"
        class="full-width login-card__btn"
        :loading="loading"
      >
        <template #loading><q-spinner-dots /></template>
      </q-btn>

      <router-link class="login-card__link" :to="{ name: 'forgot-password' }" data-test="forgot-link" @click="auth.entryEmail = email">
        Esqueci minha senha
      </router-link>
    </q-form>
  </AuthCard>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AuthCard from '@/components/AuthCard.vue';
import LoginCaptcha from '@/components/LoginCaptcha.vue';
import { useAuthStore } from '@/stores/auth';
import { useNotify } from '@/composables/useNotify';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();
const notify = useNotify();

const email = ref('');
const password = ref('');
const showPass = ref(false);
const loading = ref(false);
const captcha = ref<InstanceType<typeof LoginCaptcha> | null>(null);

async function submit() {
  loading.value = true;
  try {
    const captchaToken = await captcha.value?.solve();
    await auth.login(email.value, password.value, captchaToken);
    notify.success(`Olá, ${auth.user?.name?.split(' ')[0] ?? ''}! 👋`);
    const redirect = (route.query.redirect as string) || undefined;
    void router.replace(redirect ?? { name: 'tenants' });
  } catch (e) {
    captcha.value?.reset(); // o token do CAPTCHA vale para um envio só
    notify.error(e, 'Não foi possível entrar. Verifique suas credenciais.');
  } finally {
    loading.value = false;
  }
}
</script>
