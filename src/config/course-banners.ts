import limitsAsymptote from '@/assets/course-banners-webp/limits-asymptote.webp'
import limitsInfinity from '@/assets/course-banners-webp/limits-infinity.webp'
import probability from '@/assets/course-banners-webp/probability.webp'

const courseBanners = [
  { src: limitsAsymptote, alt: 'Curva que se aproxima a una asíntota para ilustrar límites' },
  { src: limitsInfinity, alt: 'Sucesión de puntos que se aproxima al infinito' },
  { src: probability, alt: 'Dados y árbol de probabilidades' },
]

export const selectCourseBanner = () =>
  courseBanners[Math.floor(Math.random() * courseBanners.length)]
