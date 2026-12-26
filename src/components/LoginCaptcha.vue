<template>
  <div v-if="siteKey" ref="box" class="login-captcha" data-test="captcha" />
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { captchaService } from '@/services/captcha';
import { loadTurnstile, type TurnstileApi } from '@/utils/turnstile';

/** A tela que pede o CAPTCHA: a API recusa o desafio resolvido em outra. */
const props = defineProps<{ action: 'console-login' | 'console-password-forgot' | 'console-password-reset' }>();

/**
 * CAPTCHA das telas públicas do Console (SPEC_CAPTCHA_LOGIN, CON-34; SPEC_SENHA_CONSOLE). A API diz se há CAPTCHA; sem a chave, nada aparece. Se o script da
 * Cloudflare não carregar, o envio vai sem o token e quem decide é a API.
 */

/** Quem digita rápido (ou usa o gerenciador de senhas) envia antes de o CAPTCHA terminar: o envio espera por ele até este limite. */
const WAIT_MS = 10_000;

const siteKey = ref<string | null>(null);
const box = ref<HTMLElement | null>(null);

let api: TurnstileApi | null = null;
let widget: string | null = null;
let token = '';
let gone = false;
/** O CAPTCHA ainda trabalha sozinho: vale a pena esperar. Falso quando pede um clique, falhou ou não existe. */
let working = true;
let waiters: (() => void)[] = [];

function settle(value: string): void {
  token = value;
  working = false;
  for (const resolve of waiters) resolve();
  waiters = [];
}

/** O token para o envio, esperando o CAPTCHA que ainda está trabalhando. Sem CAPTCHA, `undefined`. */
async function solve(): Promise<string | undefined> {
  if (working) {
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, WAIT_MS);
      waiters.push(() => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
  return token === '' ? undefined : token;
}

/** O token serve para um envio só: depois de cada recusa, pede outro. */
function reset(): void {
  if (!api || widget === null) return;
  token = '';
  working = true;
  api.reset(widget);
}

defineExpose({ solve, reset });

onMounted(async () => {
  try {
    siteKey.value = await captchaService.siteKey();
    if (!siteKey.value) return settle('');
    api = await loadTurnstile();
    await nextTick();
    if (gone || !box.value) return settle('');
    widget =
      api.render(box.value, {
        sitekey: siteKey.value,
        action: props.action,
        theme: 'light',
        size: 'flexible',
        language: 'pt-br',
        callback: settle,
        'before-interactive-callback': () => settle(''),
        'expired-callback': () => settle(''),
        'timeout-callback': () => settle(''),
        'error-callback': () => settle(''),
      }) ?? null;
    if (widget === null) settle('');
  } catch {
    settle('');
  }
});

onBeforeUnmount(() => {
  gone = true;
  settle('');
  if (widget !== null) api?.remove(widget);
});
</script>

<style scoped>
/* A altura do CAPTCHA, reservada para o botão não pular quando ele aparece. */
.login-captcha {
  min-height: 65px;
}
</style>
