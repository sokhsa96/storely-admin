# Storely Admin

Admin dashboard for a bilingual (Arabic RTL / English LTR) fragrance store. Built with React, TypeScript and Supabase.

> 🚧 Work in progress. The project is built phase by phase (see [PRD.md](PRD.md) §10). A full README with a live demo, screenshots and architecture diagrams arrives in Phase 9.

## Tech stack

Vite · React · TypeScript (strict) · Tailwind CSS · shadcn/ui (Radix) · TanStack Query · TanStack Table · React Router · React Hook Form + Zod · Zustand · i18next · Recharts · Supabase · Vitest + React Testing Library

## Local setup

Requirements: Node.js 22+ and npm.

```bash
npm install
cp .env.example .env   # then fill in your Supabase URL and anon key
npm run dev
```

## Scripts

| Script                              | What it does                                         |
| ----------------------------------- | ---------------------------------------------------- |
| `npm run dev`                       | Start the dev server                                 |
| `npm run build`                     | Type-check and build for production                  |
| `npm run lint`                      | Run ESLint                                           |
| `npm run typecheck`                 | Run the TypeScript compiler without emitting         |
| `npm run test` / `npm run test:run` | Run Vitest in watch mode / once                      |
| `npm run format`                    | Format with Prettier                                 |
| `npm run db:types`                  | Generate Supabase types into `src/types/database.ts` |
