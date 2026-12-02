import { createRouter, createWebHistory } from '@ionic/vue-router';
import { RouteRecordRaw } from 'vue-router';
import { getCurrentUser, getCurrentUserIsAdmin } from '@/services/useAuth';

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    redirect: '/login',
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginPage.vue'),
  },
  {
    path: '/liste',
    name: 'Liste',
    component: () => import('@/views/ListePage.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/detail/:id',
    name: 'Detail',
    component: () => import('@/views/DetailPage.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/ajout',
    name: 'Ajout',
    component: () => import('@/views/AjoutPage.vue'),
    meta: { requiresAuth: true, admin: true },
  },
  {
    path: '/edit/:id',
    name: 'Edit',
    component: () => import('@/views/AjoutPage.vue'),
    meta: { requiresAuth: true, admin: true },
  },
  {
    path: '/panier',
    name: 'Panier',
    component: () => import('@/views/CartPage.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/commandes',
    name: 'Commandes',
    component: () => import('@/views/OrdersPage.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/profil',
    name: 'Profil',
    component: () => import('@/views/ProfilePage.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin',
    name: 'Admin',
    component: () => import('@/views/AdminPage.vue'),
    meta: { requiresAuth: true, admin: true },
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(async (to) => {
  if (to.meta.requiresAuth) {
    const user = await getCurrentUser();
    if (!user) {
      return { name: 'Login' };
    }
    if (to.meta.admin && !(await getCurrentUserIsAdmin())) {
      return { name: 'Liste' };
    }
  }
  if (to.name === 'Login') {
    const user = await getCurrentUser();
    if (user) {
      return { name: 'Liste' };
    }
  }
  return true;
});

export default router;