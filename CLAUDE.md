# CLAUDE.md — Storely Admin

Read `PRD.md` first. It is the source of truth for scope, data model, permissions and the phase plan.

## Project

Admin dashboard for a bilingual (Arabic RTL / English LTR) fragrance store.
React + Vite + TypeScript + Tailwind + shadcn/ui + TanStack Query + Supabase.
This is a **portfolio project**: code quality, UX polish and a clean README matter as much as features.

## How we work

- Work **one PRD phase at a time** (PRD §10). Don't start the next phase until I approve.
- At the end of each phase: run `npm run lint`, `npm run typecheck` and `npm run test:run`, fix everything, then give me a short summary (what was built, files changed, how to test manually, open questions) and suggest a commit message.
- If something in the PRD is unclear or seems wrong, **ask** before deciding.
- Prefer small, focused changes. Don't refactor unrelated code.
- Explain any non-obvious decision in one or two sentences. I want to understand every part of this codebase.

## Commands

```bash
npm run dev          # start dev server
npm run build        # type-check + production build
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm run test         # Vitest watch
npm run test:run     # Vitest once
npm run db:types     # regenerate Supabase types into src/types/database.ts
```

## Code conventions

- **TypeScript strict.** No `any`; use `unknown` and narrow. Derive types from `src/types/database.ts`.
- **Feature folders** in `src/features/<feature>/` with `api.ts` (Supabase calls), `queries.ts` (TanStack Query hooks), `schema.ts` (Zod), `components/`, and pages.
- **Components never call Supabase directly.** Go through `api.ts` + `queries.ts`.
- **Query keys** only from `src/lib/query-keys.ts`.
- **Zustand** only for UI preferences (theme, language, sidebar). Server data lives in TanStack Query.
- **Forms:** React Hook Form + Zod resolver. Validation messages are i18n keys.
- **List state** (search, filters, sort, page) lives in URL search params via `useUrlState`.
- **No hard-coded UI strings.** Every string goes through i18next (`en.json` and `ar.json` updated together).
- **RTL-safe styling:** use logical Tailwind utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`). Never `ml-`/`mr-`/`pl-`/`pr-`/`left-`/`right-` for layout. Flip directional icons in RTL.
- **shadcn components** live in `src/components/ui`. Prefer composing them over editing them.
- **Accessibility:** semantic elements, labels on inputs, `aria-label` on icon buttons, visible focus, don't break Radix focus management.
- Every data view handles **loading (skeleton), empty and error (with retry)** states.
- Format money, numbers and dates only through `src/lib/format.ts`.
- Named exports, PascalCase components, camelCase hooks prefixed with `use`.

## Supabase rules

- Schema changes go in a **new migration** in `supabase/migrations/`. Never edit an applied migration.
- **RLS on every table.** Permissions are enforced in the database; the UI only mirrors them.
- Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the client. **Never** use or commit the service role key.
- Select only needed columns on lists; paginate on the server with `.range()` and `{ count: 'exact' }`.
- After schema changes, regenerate types with `npm run db:types`.

## Testing

- Vitest + React Testing Library + user-event. Test behavior from the user's point of view.
- Use `renderWithProviders` from `src/test/utils.tsx`.
- Mock the feature `api.ts` modules, not Supabase internals.

## Git

- Conventional commits: `feat(scope): ...`, `fix(scope): ...`, `chore: ...`, `test: ...`, `docs: ...`.
- Never commit `.env`.
