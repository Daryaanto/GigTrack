import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import AboutView from './views/AboutView.vue'
import NotFoundView from './views/NotFoundView.vue'
import ReadView from './views/ReadView.vue'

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
])

export function createAppRouter(history = createWebHistory()) {
  return createRouter({
    history,
    routes: [
      { path: '/', component: HomeView },
      { path: '/about', component: AboutView },
      ...readRoutes,
      { path: '/:pathMatch(.*)*', component: NotFoundView },
    ],
  })
}
