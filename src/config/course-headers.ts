import linearAlgebra from '@/assets/course-headers-webp/algebra-lineal.webp'
import calculus from '@/assets/course-headers-webp/calculo-lineal-una-variable.webp'
import statistics from '@/assets/course-headers-webp/estadistica.webp'
import genericMath from '@/assets/course-headers-webp/generic-math.webp'
import discreteMath from '@/assets/course-headers-webp/matematica-discreta.webp'
import elementaryMath from '@/assets/course-headers-webp/matematica-elemental.webp'
import probability from '@/assets/course-headers-webp/probabilidades.webp'

interface CourseHeader {
  src: string
  alt: string
}

const headersBySlug: Record<string, CourseHeader> = {
  'algebra-lineal': { src: linearAlgebra, alt: 'Matrices, vectores y planos de álgebra lineal' },
  'calculo-lineal-una-variable': {
    src: calculus,
    alt: 'Curva y asíntota de cálculo en una variable',
  },
  probabilidades: { src: probability, alt: 'Dados y distribución de probabilidades' },
  estadistica: { src: statistics, alt: 'Gráficas y distribución estadística' },
  'matematica-discreta': { src: discreteMath, alt: 'Redes y combinatoria de matemática discreta' },
  'matematica-elemental': {
    src: elementaryMath,
    alt: 'Formas geométricas y operaciones de matemática elemental',
  },
}

const genericHeader = { src: genericMath, alt: 'Formas, curvas y coordenadas de matemáticas' }

export const getCourseHeader = (slug: string): CourseHeader => headersBySlug[slug] ?? genericHeader
