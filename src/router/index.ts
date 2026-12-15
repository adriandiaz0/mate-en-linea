import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
    { path: '/courses', name: 'courses', component: () => import('@/views/CoursesView.vue') },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { guest: true },
    },
    {
      path: '/reset-password',
      name: 'reset-password',
      component: () => import('@/views/ResetPasswordView.vue'),
    },
    {
      path: '/courses/:slug',
      name: 'course',
      component: () => import('@/views/CourseView.vue'),
      props: true,
    },
    {
      path: '/exercises/:id',
      name: 'exercise',
      component: () => import('@/views/ExerciseView.vue'),
      props: true,
    },
    {
      path: '/my-work',
      name: 'my-work',
      component: () => import('@/views/MyWorkView.vue'),
      meta: { auth: true, student: true },
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('@/views/SettingsView.vue'),
      meta: { auth: true },
    },
    {
      path: '/teacher',
      name: 'teacher',
      component: () => import('@/views/TeacherView.vue'),
      meta: { auth: true, manage: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.ready) await auth.initialize()
  if (to.meta.guest && auth.isAuthenticated) return '/'
  if (to.meta.auth && !auth.isAuthenticated)
    return { name: 'login', query: { redirect: to.fullPath } }
  if (to.meta.student && !auth.isStudent) return '/'
  if (to.meta.manage && !auth.canManage) return '/'
  return true
})

export default router
