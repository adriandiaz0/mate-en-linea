# Mate platform instructions

## System

Mate is a Vue 3 educational mathematics platform. Learners browse published courses, topics, and LaTeX exercises. Teachers create learning content, tasks, assignments, and revisions. Administrators manage the platform. Supabase provides PostgreSQL, Auth, and Row Level Security (RLS).

## Task lifecycle

- Teachers create tasks as unpublished drafts. A draft is not visible as an assigned task.
- A teacher publishes a draft from **My created tasks**, selecting at least one existing student and, optionally, changing the due date.
- Publication and assignment creation must remain a single atomic database operation. Do not publish a task before its selected assignments have been created.
- Only the teacher who created a task may publish it. Administrators can audit task summaries but must not change tasks or view personal student data from that area.

## Stack

- Vue 3, TypeScript, Vite, Vue Router, Pinia, Tailwind CSS, KaTeX, Zod.
- Supabase JavaScript client and PostgreSQL. Never expose `service_role` or any secret in the client.

## Architecture

`src/components` contains reusable presentational components. `src/views` contains route pages. `src/modules` may contain feature-local UI and logic. `src/services` is the sole place for Supabase queries. `src/stores` holds global state. `src/composables` contains reusable Vue logic. `src/types` contains shared TypeScript types. `src/config` holds validated configuration. `src/router` owns routes and guards. `src/validations` owns Zod schemas. `src/layouts` owns page shells. `src/utils` contains pure helpers. Static assets belong in `src/assets`.

## Conventions

- Use English for source code, database identifiers, routes, filenames, and comments. Use Spanish in user-facing copy unless a feature requires otherwise.
- Use PascalCase for Vue components, camelCase for functions and variables, and kebab-case for routes and folders.
- Use `@/` imports. Keep views thin: delegate persistence to services and input validation to Zod schemas.
- Define explicit TypeScript interfaces; do not use `any`. Prefer `type` imports where appropriate.
- Each new module must include its view/components, service calls, types, validation, authorization rules, and error/loading states as needed.

## Supabase and security

- Validate every untrusted input with Zod before service calls. Database constraints and RLS remain mandatory safeguards.
- Use only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in browser code.
- Do not bypass RLS from the client. Privileged work belongs in reviewed Edge Functions or secure server code.
- Never place passwords, API keys, tokens, private keys, or other secrets in source code, logs, or user-facing messages. Use environment variables for configuration.
- Do not read credential files or secret stores without explicit authorization. Never commit or push `.env` files.
- Role checks are advisory in the UI; PostgreSQL RLS is the authority. Do not make authorization decisions from `user_metadata`.
- Before schema changes, inspect the remote schema. Apply DDL as a Supabase migration, then generate types and run security advisors.
- Use parameterized Supabase queries or RPC arguments; do not concatenate untrusted input into SQL.
- Apply least privilege to database roles, RLS policies, RPCs, and storage access. Do not modify production databases without explicit user authorization.
- Do not execute `DELETE`, `DROP`, or `TRUNCATE` statements without explicit user authorization and a verified, narrow target.
- Keep privileged task-publication functions in the `private` schema with explicit authorization checks and a fixed `search_path`. Public RPC wrappers must use `security invoker`, must be inaccessible to `anon`, and may expose only the minimum student fields needed for assignment.

## Error handling and quality

- Services throw meaningful `Error` values; views render a recoverable Spanish message.
- Always handle loading, empty, and error states for remote data.
- Run `npm run typecheck`, `npm run lint`, and `npm run build` before completion. Format with `npm run format`.
- Do not delete, rename, or weaken RLS policies without explicit approval.
- Do not install dependencies or disable security controls without explicit user authorization.
- Before each deployment, review applicable dependency and configuration vulnerabilities.

## Infrastructure and audits

- Do not modify production servers, disable SSL certificates, or send project information to external services without explicit user authorization.
- Report discovered vulnerabilities and classify them by severity.
- Request approval before applying critical security corrections.

## Git workflow

- The `main` branch is the stable branch prepared for releases. Develop changes on `dev` or feature branches created from it.
- Every commit message must be written in Spanish and clearly explain the functional and technical changes included. Do not use generic messages such as "update" or "fix".
- Before committing, review the staged diff and run the relevant quality checks for the changed files.
- Do not push commits, merge branches into a remote branch, or trigger a remote deployment unless the user explicitly requests it in the current conversation.
- When the user authorizes publishing the same changes to both branches, push to `dev` first, then fast-forward `main` from `dev`, and finally push `main`.

## Netlify deployment

- Netlify builds the site with `npm run build` and publishes the `dist` directory, as defined in `netlify.toml`.
- Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as site environment variables in the Netlify UI, CLI, or API. Never commit their production values or declare them in `netlify.toml`.
- Keep the SPA rewrite from `/*` to `/index.html` so Vue Router routes load correctly on direct navigation.
