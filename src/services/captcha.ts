import { api } from './http';

/** O que a tela de entrar precisa antes do login (SPEC_CAPTCHA_LOGIN, CON-34). */
export const captchaService = {
  /** Chave pública do CAPTCHA, ou null quando ele está desligado. */
  async siteKey(): Promise<string | null> {
    const { data } = await api.get<{ data: { captcha_site_key: string | null } }>('/platform/auth/config');
    return data.data.captcha_site_key;
  },
};
