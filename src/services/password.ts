import { api } from './http';

/** "Esqueci minha senha" do operador (SPEC_SENHA_CONSOLE). */
export const passwordService = {
  /** A resposta é a mesma para qualquer e-mail. */
  async forgot(email: string, captchaToken?: string): Promise<void> {
    await api.post('/platform/auth/password/forgot', { email, captcha_token: captchaToken });
  },

  async reset(token: string, password: string, confirmation: string, captchaToken?: string): Promise<void> {
    await api.post('/platform/auth/password/reset', {
      token,
      password,
      password_confirmation: confirmation,
      captcha_token: captchaToken,
    });
  },
};
