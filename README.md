# Mate en Línea

Plataforma educativa para explorar cursos de matemáticas, resolver ejercicios escritos en LaTeX y gestionar tareas académicas.

El proyecto fue desarrollado por **Adrián Díaz** con el apoyo de **Codex**.

## Características

- Catálogo público de cursos, temas y ejercicios de matemática.
- Renderizado de expresiones matemáticas con KaTeX y previsualización al crear ejercicios.
- Cursos de cálculo, álgebra lineal, probabilidades, estadística, matemática discreta y matemática elemental.
- Roles de estudiante, docente y administrador.
- Gestión docente de cursos, temas, ejercicios, tareas, entregas y correcciones.
- Tareas creadas como borradores y publicación atómica al asignarlas a estudiantes.
- Área administrativa con métricas agregadas y promoción de cuentas a docente.
- Configuración de perfil y selección de zona horaria.
- Autenticación, recuperación de contraseña y políticas Row Level Security mediante Supabase.

## Tecnologías

- Vue 3, TypeScript y Vite.
- Vue Router y Pinia.
- Tailwind CSS y KaTeX.
- Zod para validación de entradas.
- Supabase: PostgreSQL, Auth, Storage y RLS.
- Netlify para el despliegue del frontend.

## Ejecución local

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Crea `.env.local` a partir de `.env.example` y proporciona las variables de tu proyecto Supabase:

   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_your_publishable_key
   ```

3. Inicia el servidor de desarrollo:

   ```bash
   npm run dev
   ```

Vite utiliza normalmente `http://localhost:5173` durante el desarrollo.

## Calidad y compilación

```bash
npm run format
npm run typecheck
npm run lint
npm run build
```

## Base de datos y seguridad

Las migraciones se encuentran en [`supabase/migrations`](supabase/migrations). La aplicación usa la clave publicable de Supabase únicamente en el navegador; nunca debe incluirse una clave `service_role` ni valores de `.env.local` en el repositorio.

Las políticas RLS son la autoridad para el acceso a datos. Las validaciones de interfaz complementan, pero no reemplazan, las restricciones de PostgreSQL.

## Despliegue en Netlify

La configuración de despliegue está en [`netlify.toml`](netlify.toml):

- Comando de compilación: `npm run build`
- Directorio publicado: `dist`
- Redirección SPA para las rutas de Vue Router

En Netlify deben configurarse `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` como variables de entorno de compilación. No se deben guardar sus valores en el repositorio.

El sitio se publica en [mate-enlinea.netlify.app](https://mate-enlinea.netlify.app/).

## Flujo de ramas

- `main`: versión estable preparada para despliegue.
- `dev`: rama de desarrollo.

Los commits se redactan en español y describen de forma clara los cambios funcionales y técnicos.
