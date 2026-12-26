<template>
  <AuthCard title="Criar senha nova" :subtitle="`Use pelo menos ${MIN_LENGTH} caracteres.`">
    <div v-if="done" class="q-gutter-y-md" role="status" data-test="password-done">
      <div class="login-card__message">
        <q-icon name="sym_o_check_circle" size="22px" color="positive" />
        <span>Senha trocada. As sessões que estavam abertas foram encerradas.</span>
      </div>
      <router-link class="login-card__link" :to="{ name: 'login' }">Entrar com a senha nova</router-link>
    </div>

    <div v-else-if="invalid" class="q-gutter-y-md" role="alert" data-test="password-invalid">
      <div class="login-card__message">
        <q-icon name="sym_o_link_off" size="22px" color="negative" />
        <span>Este link não vale mais. Peça outro.</span>
      </div>
      <router-link class="login-card__link" :to="{ name: 'forgot-password' }">Pedir outro link</router-link>
    </div>

    <q-form v-else class="q-gutter-y-md" @submit.prevent="submit">
      <q-input
        v-model="password"
        :type="showPass ? 'text' : 'password'"
        name="password"
        autocomplete="new-password"
        label="Senha nova"
        outlined
        lazy-rules
        :rules="[(v) => v.length >= MIN_LENGTH || `Use pelo menos ${MIN_LENGTH} caracteres`]"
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

      <q-input
        v-model="confirmation"
        :type="showPass ? 'text' : 'password'"
        name="confirmation"
        autocomplete="new-password"
        label="Repita a senha nova"
        outlined
        lazy-rules
        :rules="[(v) => v === password || 'As senhas não são iguais']"
      >
        <template #prepend><q-icon name="sym_o_lock" /></template>
      </q-input>

      <LoginCaptcha ref="captcha" action="console-password-reset" />

      <q-btn
        type="submit"
        label="Trocar a senha"
        unelevated
        no-caps
        size="16px"
        color="primary"
        class="full-width login-card__btn"
        :loading="loading"
      >
        <template #loading><q-spinner-dots /></template>
      </q-btn>
    </q-form>
  </AuthCard>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AuthCard from '@/components/AuthCard.vue';
import LoginCaptcha from '@/components/LoginCaptcha.vue';
import { useNotify } from '@/composables/useNotify';
import { hasFieldError } from '@/services/http';
import { passwordService } from '@/services/password';
import { useAuthStore } from '@/stores/auth';

/** Quem decide é a API (SPEC_SENHA_CONSOLE RN-5). */
const MIN_LENGTH = 12;

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const notify = useNotify();

const password = ref('');
const confirmation = ref('');
const showPass = ref(false);
const loading = ref(false);
const done = ref(false);
const invalid = ref(false);
const captcha = ref<InstanceType<typeof LoginCaptcha> | null>(null);

/** O código do link fica só na memória: some do endereço ao abrir, para não ficar no histórico nem numa captura de tela. */
let token = '';

watch(
  () => route.hash,
  (hash) => {
    if (hash.length > 1) {
      token = hash.slice(1);
      done.value = false;
      void router.replace({ name: 'new-password' });
    }
    invalid.value = token === '';
  },
  { immediate: true },
);

async function submit() {
  loading.value = true;
  try {
    await passwordService.reset(token, password.value, confirmation.value, await captcha.value?.solve());
    auth.clear(); // as sessões do operador caíram, inclusive a deste navegador
    done.value = true;
  } catch (e) {
    captcha.value?.reset(); // o token do CAPTCHA vale para um envio só
    if (hasFieldError(e, 'token')) invalid.value = true;
    else notify.error(e, 'Não foi possível trocar a senha. Tente novamente.');
  } finally {
    loading.value = false;
  }
}
</script>
