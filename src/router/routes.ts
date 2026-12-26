import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [{ path: '', name: 'login', component: () => import('@/pages/auth/LoginPage.vue') }],
  },

  // "Esqueci minha senha" (SPEC_SENHA_CONSOLE): públicas. O código do link vem depois do `#`.
  {
    path: '/forgot-password',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [{ path: '', name: 'forgot-password', component: () => import('@/pages/auth/ForgotPasswordPage.vue') }],
  },
  {
    path: '/new-password',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [{ path: '', name: 'new-password', component: () => import('@/pages/auth/NewPasswordPage.vue') }],
  },

  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', redirect: { name: 'tenants' } },
      { path: 'tenants', name: 'tenants', component: () => import('@/pages/tenants/TenantsListPage.vue') },
      { path: 'tenants/new', name: 'tenant-new', component: () => import('@/pages/tenants/TenantProvisionPage.vue') },
      { path: 'tenants/:id', name: 'tenant', component: () => import('@/pages/tenants/TenantDetailPage.vue'), props: true },
      { path: 'leads', name: 'leads', component: () => import('@/pages/leads/LeadsListPage.vue') },
      { path: 'leads/:id', name: 'lead', component: () => import('@/pages/leads/LeadDetailPage.vue'), props: true },
      { path: 'plan-alerts', name: 'plan-alerts', component: () => import('@/pages/plan-alerts/PlanAlertsListPage.vue') },
    ],
  },

  { path: '/:catchAll(.*)*', component: () => import('@/pages/ErrorNotFound.vue') },
];

export default routes;
