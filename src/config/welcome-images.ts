import { env } from '@/config/env'

const publicAssetUrl = (fileName: string) =>
  `${env.supabaseUrl}/storage/v1/object/public/welcome-assets/welcome/${fileName}`

export const welcomeImages = [
  { src: publicAssetUrl('pythagoras.png'), alt: 'Ilustración del teorema de Pitágoras' },
  { src: publicAssetUrl('linear-algebra.png'), alt: 'Ilustración de vectores y álgebra lineal' },
  { src: publicAssetUrl('probability.png'), alt: 'Ilustración de probabilidades con dados' },
  { src: publicAssetUrl('calculus.png'), alt: 'Ilustración de curvas y cálculo' },
  { src: publicAssetUrl('discrete-math.png'), alt: 'Ilustración de grafos y matemática discreta' },
]

export const selectWelcomeImages = (count = 3) =>
  [...welcomeImages].sort(() => Math.random() - 0.5).slice(0, count)
