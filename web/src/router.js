import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import AboutView from './views/AboutView.vue'
import NotFoundView from './views/NotFoundView.vue'

export function createAppRouter(history = createWebHistory()) {
  return createRouter({
    history,
    routes: [
      { path: '/', component: HomeView },
      { path: '/about', component: AboutView },
      { path: '/:pathMatch(.*)*', component: NotFoundView },
    ],
  })
}
