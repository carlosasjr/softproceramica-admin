/*
 * O script do CAPTCHA da Cloudflare (Turnstile), carregado só quando a tela de entrar precisa dele
 * (SPEC_CAPTCHA_LOGIN, CON-34).
 */

export interface TurnstileApi {
  render: (element: HTMLElement, options: Record<string, unknown>) => string | undefined;
  reset: (id: string) => void;
  remove: (id: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/** Carrega o script uma vez. Rejeita quando a rede não alcança a Cloudflare, e uma próxima chamada tenta de novo. */
export function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT;
    script.async = true;
    script.onload = () => {
      if (window.turnstile) resolve(window.turnstile);
      else reject(new Error('turnstile_missing'));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('turnstile_unreachable'));
    };
    document.head.appendChild(script);
  });
}
