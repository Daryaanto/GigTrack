import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import AboutView from './views/AboutView.vue'
import NotFoundView from './views/NotFoundView.vue'
import ReadView from './views/ReadView.vue'
import DashboardView from './views/DashboardView.vue'
import CatalogFormView from './views/CatalogFormView.vue'
import { enabledResources } from './catalogForm.js'
import AuthView from './views/AuthView.vue'
import AccessDeniedView from './views/AccessDeniedView.vue'
import AdminVerificationView from './views/AdminVerificationView.vue'
import { useAuthStore } from './stores/auth.js'

const readRoutes = ['artists', 'events', 'tickets'].flatMap(resource => [
  {
    path: '/' + resource,
    name: resource,
    component: ReadView,
    props: { resource },
  },
  {
    path: '/' + resource + '/:id',
    name: resource + '-detail',
    component: ReadView,
    props: route => ({ resource, id: route.params.id }),
  },
]).map(route => ({ ...route, meta: { requiresAuth: true } }))

const formRoutes = enabledResources.flatMap(resource => ['new', 'edit'].map(action => ({
  path: '/' + resource + (action === 'new' ? '/actions/new' : '/:id/edit'),
  name: resource + '-' + action,
  component: CatalogFormView,
  props: route => ({ resource, id: route.params.id }),
  meta: { requiresAuth: true, requiresAdmin: true, catalogForm: true }
})))

function returnPath(router, value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') ||
      /[\\\x00-\x1f]|%5c/i.test(value)) return '/'
  const target = router.resolve(value)
  if (!target.name || !target.meta.requiresAuth) return '/'
  if (['.', '..'].includes(target.params.id)) return '/'
  return target.fullPath
}

export function accessRedirect(router, route, auth) {
  if (route.meta.requiresAuth && !auth.signedIn) {
    return { name: 'login', query: { redirect: route.fullPath } }
  }
  if (route.meta.guestOnly && auth.signedIn) {
    return returnPath(router, route.query.redirect)
  }
  if (route.meta.requiresAdmin && !auth.admin) return { name: 'access-denied' }
}

export function createAppRouter(pinia, history = createWebHistory()) {
  const auth = useAuthStore(pinia)
  const router = createRouter({
    history,
    routes: [
      { path: '/', component: HomeView },
      { path: '/about', component: AboutView },
      { path: '/dashboard', name: 'dashboard', component: DashboardView,
        meta: { requiresAuth: true } },
      { path: '/login', name: 'login', component: AuthView, meta: { guestOnly: true } },
      { path: '/register', name: 'register', component: AuthView, props: { register: true },
        meta: { guestOnly: true } },
      { path: '/access-denied', name: 'access-denied', component: AccessDeniedView },
      { path: '/admin', name: 'admin', component: AdminVerificationView,
        meta: { requiresAuth: true, requiresAdmin: true } },
      ...formRoutes,
      ...readRoutes,
      { path: '/:pathMatch(.*)*', component: NotFoundView },
    ],
  })
  router.beforeEach(async to => {
    if (!to.meta.requiresAuth && !to.meta.guestOnly) return
    await auth.initialize()
    return accessRedirect(router, to, auth)
  })
  return router
}
