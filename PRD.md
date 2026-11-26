# Storely Admin — Product Requirements Document

|                               |                                                                                               |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| **Product**                   | Storely Admin: an admin dashboard for a bilingual (Arabic/English) fragrance e-commerce store |
| **Owner**                     | Sohaib Khaled (Senior Frontend Engineer)                                                      |
| **Purpose**                   | Portfolio project for Upwork / Mostaql that proves full-stack ability (React + Supabase)      |
| **Status**                    | Ready for implementation                                                                      |
| **Companion project (later)** | `storely-store`: a Next.js storefront that reads from the **same Supabase database**          |

---

## 1. Overview

### 1.1 What we are building

A production-quality admin dashboard where a store team manages **products, categories, orders, customers and staff**, and sees **sales analytics**. It supports **Arabic (RTL) and English (LTR)**, **light and dark themes**, and **role-based permissions** enforced at the database level.

The store sells **fragrances** (oud, musk, floral, oriental, fresh, gift sets), a niche that fits Gulf clients. The domain only lives in the seed data, so it can be swapped later without code changes.

### 1.2 Goals

1. **Show clients a real, working product**: live URL, demo login, realistic data, no lorem ipsum.
2. **Prove full-stack skills**: real auth, a Postgres schema, Row Level Security, storage, database functions.
3. **Show senior frontend quality**: clean architecture, TypeScript strict mode, server-state caching, URL-synced filters, accessibility, tests, RTL.
4. **Be finished in about 3–4 focused days** with Claude Code, phase by phase.

### 1.3 Non-goals (out of scope)

- Real payment processing.
- A customer-facing storefront (that is the separate `storely-store` project).
- Multi-store / multi-tenant support.
- Email sending (invites, notifications).
- Mobile apps.

### 1.4 Success criteria

- Deployed on Vercel with a public demo login.
- Lighthouse (desktop) on the Overview page: **Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95**.
- No TypeScript errors, no ESLint errors, all tests pass.
- Every page works in **Arabic RTL** and **English LTR**, in **light** and **dark** mode, from **375px** mobile width up to desktop.
- The README, screenshots and a short demo video are ready for the Upwork portfolio.

---

## 2. Users and roles

| Role      | Description                                                                                        |
| --------- | -------------------------------------------------------------------------------------------------- |
| **admin** | Store owner. Full access, including deleting records and managing the team.                        |
| **staff** | Store employee. Manages products and orders day to day. Cannot delete, and cannot manage the team. |

There is **no public sign-up**. Users are created in the Supabase dashboard (or by the seed script). New users get the `staff` role by default.

### 2.1 Permission matrix

| Resource             | Action                 | admin | staff |
| -------------------- | ---------------------- | :---: | :---: |
| Products             | View                   |  ✅   |  ✅   |
| Products             | Create / edit          |  ✅   |  ✅   |
| Products             | Delete                 |  ✅   |  ❌   |
| Categories           | View                   |  ✅   |  ✅   |
| Categories           | Create / edit / delete |  ✅   |  ❌   |
| Orders               | View                   |  ✅   |  ✅   |
| Orders               | Change status          |  ✅   |  ✅   |
| Orders               | Delete                 |  ✅   |  ❌   |
| Customers            | View                   |  ✅   |  ✅   |
| Customers            | Edit                   |  ✅   |  ✅   |
| Customers            | Delete                 |  ✅   |  ❌   |
| Team                 | View the Team page     |  ✅   |  ❌   |
| Team                 | Change a member's role |  ✅   |  ❌   |
| Analytics (Overview) | View                   |  ✅   |  ✅   |
| Own profile          | Edit name / avatar     |  ✅   |  ✅   |

**Rule:** permissions are enforced with **Supabase Row Level Security (RLS)**. The UI also hides actions the user can't perform, but the UI is never the only protection.

### 2.2 Demo accounts

| Email                | Password     | Role  |
| -------------------- | ------------ | ----- |
| `admin@storely.demo` | `Demo@12345` | admin |
| `staff@storely.demo` | `Demo@12345` | staff |

The login page shows a **"Try the demo"** card with both accounts and a one-click "Fill" button for each. The demo data is reset nightly (see §9.4).

---

## 3. Tech stack

Use the **latest stable version** of each package at setup time.

| Concern                | Choice                                                    | Notes                                                                               |
| ---------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Build / framework      | **Vite + React + TypeScript**                             | SPA. The dashboard is behind a login, so SSR/SEO are not needed                     |
| Routing                | **React Router** (declarative/library mode)               | Lazy-loaded routes                                                                  |
| Styling                | **Tailwind CSS**                                          | Use logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`) for RTL |
| UI components          | **shadcn/ui** (Radix primitives)                          | Components are copied into `src/components/ui`                                      |
| Icons                  | **lucide-react**                                          |                                                                                     |
| Server state           | **TanStack Query**                                        | Caching, loading/error states, invalidation                                         |
| Client state           | **Zustand**                                               | Only UI preferences (theme, language, sidebar). Not for server data                 |
| Forms                  | **React Hook Form + Zod**                                 | Zod schemas are the single source of validation                                     |
| Tables                 | **TanStack Table**                                        | Used through the shadcn Data Table pattern                                          |
| Charts                 | **Recharts** (through shadcn chart components)            |                                                                                     |
| i18n                   | **i18next + react-i18next**                               | `en` and `ar` JSON files, with `dir` switching                                      |
| Dates                  | **date-fns** (with `ar` and `enUS` locales)               |                                                                                     |
| Notifications          | **sonner** (shadcn toast)                                 |                                                                                     |
| Backend                | **Supabase**: Postgres, Auth, Storage, RLS, SQL functions | Supabase CLI with migrations in the repo                                            |
| DB types               | `supabase gen types typescript`                           | Generated into `src/types/database.ts`                                              |
| Unit / component tests | **Vitest + React Testing Library + user-event**           | jsdom environment                                                                   |
| Linting / formatting   | **ESLint + Prettier**                                     |                                                                                     |
| Deployment             | **Vercel**                                                | SPA rewrite to `index.html`                                                         |

---

## 4. Architecture

### 4.1 Folder structure (feature-based)

```text
storely-admin/
  supabase/
    migrations/            # SQL migrations (schema, RLS, functions, storage)
    seed.sql               # demo data
    config.toml
  src/
    app/
      main.tsx             # entry: providers + router
      router.tsx           # routes, lazy loading, guards
      providers.tsx        # QueryClient, Theme, i18n, Toaster
    components/
      ui/                  # shadcn components (generated)
      layout/              # AppShell, Sidebar, Header, PageHeader
      shared/              # DataTable, EmptyState, ErrorState, ConfirmDialog, StatusBadge, ImageUpload…
    features/
      auth/                # login page, useSession, RequireAuth, RequireRole
      overview/            # dashboard page, KPI cards, charts
      products/            # pages, components, api.ts, queries.ts, schema.ts
      categories/
      orders/
      customers/
      team/
      settings/
    lib/
      supabase.ts          # typed Supabase client
      query-client.ts
      query-keys.ts        # query key factory
      format.ts            # currency, number, date formatters (locale-aware)
      utils.ts             # cn() and helpers
      errors.ts            # map Supabase/Postgres errors to user-friendly messages
    hooks/                 # useDebounce, useUrlState, usePermissions, useDirection…
    i18n/
      index.ts
      locales/en.json
      locales/ar.json
    stores/
      ui-store.ts          # Zustand: theme, language, sidebar collapsed
    types/
      database.ts          # generated Supabase types
      index.ts             # app-level types derived from DB types
    test/
      setup.ts
      utils.tsx            # renderWithProviders
  .env.example
  vercel.json
  README.md
  PRD.md
  CLAUDE.md
```

### 4.2 Data flow rules

1. **Components never call Supabase directly.**
   `features/<x>/api.ts` holds plain async functions (`getProducts(params)`, `updateProduct(id, data)`) that call Supabase and throw normalized errors.
   `features/<x>/queries.ts` wraps them in TanStack Query hooks (`useProducts(params)`, `useUpdateProduct()`).
2. **Query keys** come from one factory in `lib/query-keys.ts`, e.g. `queryKeys.products.list(params)` and `queryKeys.products.detail(id)`.
3. **Mutations invalidate** the related lists and details, and show a toast on success or error.
4. **Server-side pagination, sorting and filtering** use Supabase `.range()`, `.order()`, filters and `{ count: 'exact' }`.
5. **Filters, search, sort and page live in the URL** (search params), so a filtered view can be refreshed, bookmarked and shared. Use a `useUrlState` hook.
6. **Search inputs are debounced** (300 ms).
7. **Zustand holds UI preferences only**, persisted to `localStorage` (theme, language, sidebar collapsed).

### 4.3 Environment variables

```bash
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Only the **anon key** goes to the client. The **service role key must never appear in the frontend code or the repo.**

### 4.4 Error handling

- `lib/errors.ts` maps Postgres/Supabase errors to i18n keys, for example: RLS violation → "You don't have permission to do this", unique violation → "This value already exists", foreign key violation → "This item is used elsewhere and can't be deleted".
- Each data view has **loading (skeletons)**, **empty** and **error with a Retry button** states.
- A top-level **React error boundary** shows a friendly fallback page.
- A `401`/expired session redirects to `/login?redirect=<current path>`.

---

## 5. Database design

Every table has RLS enabled. Use `uuid` primary keys (`gen_random_uuid()`), plus `created_at timestamptz default now()` and `updated_at timestamptz` where an `updated_at` trigger keeps it current.

### 5.1 Enums

```sql
app_role:      'admin' | 'staff'
order_status:  'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
```

### 5.2 Tables

**`profiles`**: one row per auth user.

| Column                     | Type        | Notes                                         |
| -------------------------- | ----------- | --------------------------------------------- |
| `id`                       | uuid PK     | references `auth.users(id)` on delete cascade |
| `full_name`                | text        |                                               |
| `avatar_url`               | text        | nullable                                      |
| `role`                     | app_role    | default `'staff'`                             |
| `created_at`, `updated_at` | timestamptz |                                               |

A trigger on `auth.users` insert creates the profile automatically.

**`categories`**

| Column       | Type                 | Notes |
| ------------ | -------------------- | ----- |
| `id`         | uuid PK              |       |
| `name_en`    | text not null        |       |
| `name_ar`    | text not null        |       |
| `slug`       | text unique not null |       |
| `created_at` | timestamptz          |       |

**`products`**

| Column                             | Type                       | Notes                                     |
| ---------------------------------- | -------------------------- | ----------------------------------------- |
| `id`                               | uuid PK                    |                                           |
| `sku`                              | text unique not null       | e.g. `STR-OUD-001`                        |
| `name_en`, `name_ar`               | text not null              |                                           |
| `description_en`, `description_ar` | text                       |                                           |
| `category_id`                      | uuid FK → categories       | on delete restrict                        |
| `price`                            | numeric(10,2) not null     | check `price >= 0`                        |
| `compare_at_price`                 | numeric(10,2)              | nullable, the "old price" for discounts   |
| `stock`                            | integer not null default 0 | check `stock >= 0`                        |
| `low_stock_threshold`              | integer not null default 5 |                                           |
| `image_url`                        | text                       | public URL from Storage                   |
| `size_ml`                          | integer                    | e.g. 50, 100                              |
| `is_active`                        | boolean default true       | the storefront shows active products only |
| `created_at`, `updated_at`         | timestamptz                |                                           |

Indexes: `category_id`, `is_active`, and a trigram or `ilike` index on the names for search (pg_trgm if available).

**`customers`**

| Column       | Type                 | Notes                   |
| ------------ | -------------------- | ----------------------- |
| `id`         | uuid PK              |                         |
| `full_name`  | text not null        |                         |
| `email`      | text unique not null |                         |
| `phone`      | text                 |                         |
| `city`       | text                 | Riyadh, Jeddah, Dammam… |
| `created_at` | timestamptz          |                         |

**`orders`**

| Column                     | Type                             | Notes                                                |
| -------------------------- | -------------------------------- | ---------------------------------------------------- |
| `id`                       | uuid PK                          |                                                      |
| `order_number`             | bigint unique                    | from a sequence starting at 10001, shown as `#10001` |
| `customer_id`              | uuid FK → customers              |                                                      |
| `status`                   | order_status default `'pending'` |                                                      |
| `subtotal`                 | numeric(10,2)                    |                                                      |
| `shipping_fee`             | numeric(10,2) default 0          |                                                      |
| `total`                    | numeric(10,2)                    |                                                      |
| `shipping_city`            | text                             |                                                      |
| `shipping_address`         | text                             |                                                      |
| `notes`                    | text                             |                                                      |
| `created_at`, `updated_at` | timestamptz                      |                                                      |

Indexes: `status`, `created_at`, `customer_id`.

**`order_items`**

| Column                               | Type               | Notes                   |
| ------------------------------------ | ------------------ | ----------------------- |
| `id`                                 | uuid PK            |                         |
| `order_id`                           | uuid FK → orders   | on delete cascade       |
| `product_id`                         | uuid FK → products | on delete restrict      |
| `product_name_en`, `product_name_ar` | text               | snapshot at order time  |
| `unit_price`                         | numeric(10,2)      | snapshot at order time  |
| `quantity`                           | integer            | check > 0               |
| `line_total`                         | numeric(10,2)      | `unit_price * quantity` |

**`order_status_history`**: drives the timeline on the order details page.

| Column        | Type               | Notes                                 |
| ------------- | ------------------ | ------------------------------------- |
| `id`          | uuid PK            |                                       |
| `order_id`    | uuid FK → orders   | on delete cascade                     |
| `from_status` | order_status       | nullable for the first entry          |
| `to_status`   | order_status       |                                       |
| `changed_by`  | uuid FK → profiles | nullable (null = system / storefront) |
| `created_at`  | timestamptz        |                                       |

### 5.3 Helper functions

- `public.current_app_role() returns app_role`: reads the role of `auth.uid()` from `profiles`. `security definer`, `stable`, with `search_path` set.
- `public.is_admin() returns boolean`
- `public.is_staff_or_admin() returns boolean`

### 5.4 RLS policies

| Table                  | select                                          | insert                                   | update                                                                   | delete          |
| ---------------------- | ----------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------ | --------------- |
| `profiles`             | staff/admin: all rows                           | (trigger only)                           | own row: `full_name`, `avatar_url` only. Admin: any row including `role` | none            |
| `categories`           | staff/admin. **anon: all** (for the storefront) | admin                                    | admin                                                                    | admin           |
| `products`             | staff/admin: all. **anon: `is_active = true`**  | staff/admin                              | staff/admin                                                              | admin           |
| `customers`            | staff/admin                                     | staff/admin                              | staff/admin                                                              | admin           |
| `orders`               | staff/admin                                     | staff/admin (and through `create_order`) | staff/admin                                                              | admin           |
| `order_items`          | staff/admin                                     | staff/admin                              | none                                                                     | admin (cascade) |
| `order_status_history` | staff/admin                                     | via trigger                              | none                                                                     | none            |

Preventing a non-admin from changing their own `role`: use a trigger or a column-level check that raises an error when `role` changes and `is_admin()` is false. **An admin cannot demote themselves if they are the last admin** (also checked in a trigger).

### 5.5 Business logic in the database

1. **`create_order(p_customer_id uuid, p_items jsonb, p_shipping_city text, p_shipping_address text, p_notes text) returns orders`**
   - Runs in one transaction.
   - Locks the product rows (`for update`), checks that each product is active and has enough stock, and raises a clear error otherwise.
   - Decrements stock, snapshots names and prices into `order_items`, calculates subtotal, shipping (free over SAR 300, otherwise SAR 25) and total.
   - The storefront will use it later. The seed can insert directly.
2. **Status-change trigger on `orders`:**
   - Writes a row to `order_status_history` with `changed_by = auth.uid()`.
   - Allowed transitions: `pending → processing → shipped → delivered`, and `pending | processing → cancelled`. Anything else raises an error.
   - Moving to `cancelled` **restores the stock** of every item.
3. **Analytics functions** (`security invoker`, so RLS still applies). Revenue **excludes cancelled orders**.
   - `get_dashboard_stats(p_from timestamptz, p_to timestamptz)` returns revenue, order count, new customers and average order value for the range, **plus the same values for the previous period of equal length**, so the UI can show % change.
   - `get_sales_by_day(p_from, p_to)` returns `{ day date, revenue numeric, orders int }[]`, including days with zero sales (use `generate_series`).
   - `get_top_products(p_from, p_to, p_limit int default 5)` returns product id, names, units sold and revenue.
   - `get_orders_by_status(p_from, p_to)` returns status and count.

### 5.6 Storage

- Bucket **`product-images`**, public read.
- Insert / update: staff/admin. Delete: admin.
- Allowed types: `image/jpeg`, `image/png`, `image/webp`. Max **2 MB**. Validate in the UI too.
- Path: `products/<product-id>/<timestamp>.<ext>`.
- Bucket **`avatars`**, public read. Users can write only inside `avatars/<their-user-id>/`.

### 5.7 Seed data (`supabase/seed.sql`)

Realistic data, bilingual where relevant. **No lorem ipsum.**

- **2 demo users** (admin, staff) with their profiles.
- **6 categories:** Oud (عود), Musk (مسك), Floral (زهري), Oriental (شرقي), Fresh (منعش), Gift Sets (أطقم هدايا).
- **~40 products** with Arabic and English names and short descriptions, prices from SAR 89 to SAR 1,450, sizes 50/75/100 ml, several with `compare_at_price` (on sale), **4–5 with low stock** and **2 out of stock**, and 3 inactive. Use royalty-free images (Unsplash/Pexels) uploaded to Storage, or stable placeholder image URLs.
- **~80 customers** with Saudi cities (Riyadh, Jeddah, Dammam, Makkah, Madinah, Khobar, Abha, Tabuk) and realistic Arabic and English names.
- **~400 orders spread over the last 120 days** with 1–4 items each. Realistic status mix: older orders mostly delivered, recent ones pending/processing, ~6% cancelled. A **gentle upward trend** and **weekend peaks** (Thursday–Friday), so the charts look real.
- `order_status_history` rows that match each order's status.
- Write the seed as **deterministic SQL** (`setseed()` before any `random()`), so every reset gives the same data.

---

## 6. Pages and features

All routes except `/login` require a session. Unknown routes show a 404 page.

| Route            | Page             | Access                        |
| ---------------- | ---------------- | ----------------------------- |
| `/login`         | Login            | public                        |
| `/`              | Overview         | admin, staff                  |
| `/products`      | Products list    | admin, staff                  |
| `/products/new`  | Create product   | admin, staff                  |
| `/products/:id`  | Edit product     | admin, staff                  |
| `/categories`    | Categories       | admin, staff (edit: admin)    |
| `/orders`        | Orders list      | admin, staff                  |
| `/orders/:id`    | Order details    | admin, staff                  |
| `/customers`     | Customers list   | admin, staff                  |
| `/customers/:id` | Customer details | admin, staff                  |
| `/team`          | Team             | admin only (staff → 403 page) |
| `/settings`      | Settings         | admin, staff                  |

### 6.1 Login (`/login`)

- Email + password form (React Hook Form + Zod). Show / hide password. Submit button with a loading state.
- Clear error messages for invalid credentials and network errors.
- **"Try the demo" card** with the two demo accounts and "Fill" buttons.
- After login, redirect to `?redirect=` (internal paths only) or `/`.
- If already logged in, redirect away from `/login`.
- A language switch (AR/EN) is available on this page too.

### 6.2 App shell (layout)

- **Sidebar:** logo, navigation (Overview, Products, Categories, Orders, Customers, Team [admin only], Settings) with icons. Collapsible to icons on desktop; a drawer (Sheet) on mobile. The active link is highlighted. A badge on **Orders** shows the pending count.
- **Header:** page title / breadcrumbs, global search (optional, see §8), language toggle, theme toggle (light / dark / system), and a user menu (name, role badge, Settings, Logout).
- The sidebar sits on the **right in Arabic** and on the left in English (follows `dir`).
- A **"Skip to content"** link for keyboard users.

### 6.3 Overview (`/`)

- **Date range selector:** Last 7 days, Last 30 days (default), Last 90 days, This month, plus a custom range picker. Stored in the URL.
- **4 KPI cards:** Revenue, Orders, Average order value, New customers. Each shows the value, **% change vs the previous period** (green up / red down, with an icon, never color alone) and a small sparkline.
- **Revenue chart:** area chart of revenue per day, with a tooltip.
- **Orders by status:** donut or bar chart.
- **Top 5 products:** list with image, name, units sold, revenue.
- **Recent orders:** the last 6 orders, with status badges, linking to the order details.
- **Low stock alert:** products where `stock <= low_stock_threshold`, linking to the edit page.
- Skeleton loaders for every widget. Each widget loads independently.

### 6.4 Products (`/products`)

**List**

- Data table with columns: image thumbnail, name (current language) + SKU, category, price (with the old price struck through if on sale), stock (badges: "In stock", "Low stock", "Out of stock"), status (Active / Inactive), updated date, row actions.
- **Search** by name (AR or EN) or SKU, debounced.
- **Filters:** category, status (active / inactive), stock level (all / low / out).
- **Sort** by name, price, stock, updated date.
- **Server-side pagination** with page size 10 / 20 / 50 and total count.
- Everything above is synced with the URL.
- **Row actions:** Edit, Toggle active, Delete (admin only, with a confirm dialog that shows the product name).
- **Bulk actions** (selected rows): Activate, Deactivate, Delete (admin).
- "Add product" button → `/products/new`.
- Empty state with an illustration and an "Add your first product" button. A different empty state when filters return nothing ("No products match your filters" + "Clear filters").

**Create / edit form**

- Fields: name EN*, name AR* (RTL input), SKU*, category*, price*, compare-at price (must be greater than price if set), stock*, low stock threshold, size (ml), description EN, description AR, active switch, image.
- **Image upload:** drag & drop or click, preview, type and size validation, upload progress / loading state, replace and remove.
- Zod validation with translated messages. Inline errors under each field, linked with `aria-describedby`.
- **Unsaved changes guard:** warn before leaving the page with unsaved changes.
- Save → toast → back to the list (or stay on the page for edit). Duplicate SKU → a field error on SKU.

### 6.5 Categories (`/categories`)

- A simple table: name EN, name AR, slug, product count.
- Create / edit in a dialog (admin). Slug auto-generated from the English name, editable.
- Delete (admin) is blocked with a clear message when the category has products.
- Staff see the list read-only.

### 6.6 Orders (`/orders`)

**List**

- Columns: order number, customer name, date, items count, total, status badge, row action.
- **Status tabs:** All, Pending, Processing, Shipped, Delivered, Cancelled, each with a count.
- Search by order number or customer name / email.
- Filter by date range. Sort by date or total. Server-side pagination. URL-synced.

**Details (`/orders/:id`)**

- Header: order number, date, status badge, primary action button for the **next valid status** (e.g. "Mark as shipped"), and a "Cancel order" action (confirm dialog, explains that stock will be restored).
- Invalid transitions are not offered in the UI (the database also rejects them).
- **Items table:** image, name, unit price, quantity, line total. Then subtotal, shipping and total.
- **Customer card:** name, email, phone, city, link to the customer page.
- **Shipping card:** city, address, notes.
- **Timeline:** status history with who changed it and when (relative time + exact time on hover/focus).
- **Print-friendly invoice view:** a print stylesheet so `Ctrl/Cmd+P` gives a clean invoice. Nice-to-have.

### 6.7 Customers (`/customers`)

**List**

- Columns: name, email, phone, city, orders count, total spent, last order date.
- Search by name / email / phone. Filter by city. Sort by total spent, orders count, last order. Paginated, URL-synced.

**Details (`/customers/:id`)**

- Profile card (editable: name, phone, city).
- Stats: total orders, total spent, average order value, first and last order date.
- Order history table linking to each order.

### 6.8 Team (`/team`), admin only

- Table of profiles: avatar, name, email, role badge, joined date.
- Change a member's role (admin ↔ staff) with a confirm dialog.
- The UI blocks demoting the last admin with an explanation (the database also blocks it).
- An info note explains that new members are added from the Supabase dashboard (no email invites in this version).

### 6.9 Settings (`/settings`)

- **Profile:** full name, avatar upload.
- **Preferences:** language (العربية / English), theme (Light / Dark / System).
- **Account:** email (read-only), role (read-only), Logout.

---

## 7. Cross-cutting requirements

### 7.1 Internationalization and RTL

- Every user-facing string comes from `en.json` / `ar.json`. **No hard-coded UI text.**
- Switching language updates `<html lang>` and `<html dir>` immediately, without a reload, and persists the choice.
- Layout uses **logical CSS properties** so it mirrors correctly. Directional icons (arrows, chevrons) flip in RTL.
- Numbers, currency and dates use `Intl` with the active locale: currency **SAR** (`ر.س` in Arabic), Latin digits in both languages for readability (`ar-SA-u-nu-latn`), date-fns locales for relative times.
- Data in two languages (product and category names) shows the field matching the current language, falling back to the other one if empty.
- Charts, tables, pagination, dialogs and toasts must all look correct in RTL.
- Use an Arabic-friendly font for Arabic (e.g. **IBM Plex Sans Arabic** or **Tajawal**) and a clean Latin font for English.

### 7.2 Theming

- Light, dark and system modes using shadcn CSS variables. No flash of the wrong theme on load (set the class before React renders).
- A brand accent color fitting a fragrance store (e.g. a deep amber/oud tone). Charts use theme tokens and stay readable in both modes.

### 7.3 Accessibility (WCAG 2.2 AA)

- Semantic HTML; every interactive element is reachable and usable with the keyboard; visible focus rings.
- Labels on every input; errors linked with `aria-describedby` and `aria-invalid`.
- Dialogs trap focus and return it to the trigger (Radix handles this; don't break it).
- Icon-only buttons have `aria-label`s (translated).
- Status is never shown by color alone (badges include text; trends include arrows).
- Color contrast ≥ 4.5:1 for text in both themes.
- Toasts and live updates are announced (`aria-live`).
- Charts have an accessible summary or a visually hidden data table.

### 7.4 Responsive design

- Works from **375px** to wide desktop.
- On mobile: the sidebar becomes a drawer; tables scroll horizontally with the first column visible, or switch to a card list for Orders and Products; forms are one column.

### 7.5 Performance

- Route-level code splitting (`React.lazy` + `Suspense`).
- Charts and heavy components lazy-loaded.
- TanStack Query defaults: `staleTime` 30s for lists, `refetchOnWindowFocus` on, `placeholderData: keepPreviousData` for paginated tables (no flicker between pages).
- Images: thumbnails sized correctly, `loading="lazy"`, explicit width/height (no layout shift).
- Select only the needed columns from Supabase (no `select('*')` on lists).
- Target Lighthouse scores in §1.4.

### 7.6 Security

- Only the anon key on the client; RLS on every table.
- Never trust the UI for permissions; RLS policies are the source of truth.
- The `redirect` param after login accepts internal paths only (no open redirects).
- No `dangerouslySetInnerHTML`.
- Validate uploads (type and size) on the client and through Storage policies.
- `.env` is git-ignored; `.env.example` is committed.

---

## 8. Nice-to-have (only after the core is done)

1. **Command palette (`Ctrl/Cmd + K`):** jump to pages, search products, orders and customers.
2. **Export to CSV** for the products, orders and customers tables (current filters).
3. **Realtime:** a toast and a refreshed list when a new order arrives (Supabase Realtime on `orders`). This makes the storefront integration impressive in the demo video.
4. **Manual order creation** in the admin using `create_order`.
5. **Print-friendly invoice** (see §6.6).
6. **Image optimization:** resize/compress client-side before upload.

---

## 9. Testing, quality and deployment

### 9.1 Tests (Vitest + React Testing Library)

Minimum set, focusing on behavior:

- **Utilities:** currency/date formatting in both locales; order status transition helper (`getNextStatus`, `canTransition`); `useDebounce`.
- **Zod schemas:** product schema (valid data passes; compare-at price ≤ price fails; negative stock fails).
- **Components:**
  - Login form: validation errors, submit calls the auth function, demo "Fill" fills the fields.
  - Product form: required field errors, successful submit calls the mutation with the right payload (API mocked).
  - `StatusBadge` renders the correct text for each status.
  - `RequireRole`: staff visiting `/team` sees the 403 page.
- Use a `renderWithProviders` helper (QueryClient, Router, i18n).

### 9.2 Quality gates (scripts)

```json
"dev": "vite",
"build": "tsc -b && vite build",
"preview": "vite preview",
"lint": "eslint .",
"format": "prettier --write .",
"typecheck": "tsc -b --noEmit",
"test": "vitest",
"test:run": "vitest run",
"db:types": "supabase gen types typescript --linked > src/types/database.ts"
```

Every phase ends with `lint`, `typecheck` and `test:run` passing.

### 9.3 Deployment

- Vercel project connected to the GitHub repo. Env vars set in Vercel.
- `vercel.json` rewrites all routes to `/index.html` (SPA).
- Supabase: production project; migrations applied with `supabase db push`; seed run once.
- Supabase Auth settings: site URL and redirect URLs set to the Vercel domain.

### 9.4 Demo reset

- A SQL function `reset_demo_data()` that truncates the business tables and re-runs the seed logic (users and profiles stay).
- Scheduled nightly with **pg_cron** (Supabase extension), e.g. at 03:00 Riyadh time.
- The login page shows a small note: "Demo data resets every night."

### 9.5 Portfolio deliverables

- **README.md:**
  1. Title, one-line pitch, **live demo link** and demo credentials.
  2. Screenshots / GIF (light, dark, Arabic RTL, mobile).
  3. Features list.
  4. Tech stack with short reasons.
  5. Architecture diagram (Mermaid) and the database ERD (Mermaid).
  6. How permissions work (RLS summary).
  7. Local setup steps.
  8. Testing and quality notes.
  9. "What I'd add next."
- **Screenshots:** Overview (EN light), Overview (AR dark), Products list, Product form, Order details with timeline, mobile view.
- **Demo video (1–2 min, Loom):** login → overview → filter products → edit a product with an image → move an order through statuses → switch to Arabic and dark mode → log in as staff to show restricted actions.
- **Upwork portfolio item text:** problem, solution, stack, key features, links.

---

## 10. Implementation plan for Claude Code

Work **one phase at a time**. At the end of each phase:

1. Run `lint`, `typecheck` and `test:run`, and fix all issues.
2. **Stop and summarize**: what was built, files changed, how to verify it manually, any decisions or open questions.
3. **Wait for review** before starting the next phase.
4. Make a commit with a conventional commit message (e.g. `feat(products): add product form with image upload`).

### Phase 0: Project setup

- Vite + React + TypeScript (strict). Path alias `@/` → `src/`.
- Tailwind + shadcn/ui init (base components: button, input, label, card, dialog, sheet, dropdown-menu, select, table, badge, skeleton, tabs, form, sonner, tooltip, switch, avatar, separator, popover, calendar, chart, alert-dialog, checkbox, textarea, breadcrumb).
- ESLint + Prettier, Vitest + RTL setup, scripts from §9.2.
- Folder structure from §4.1, `.env.example`, `vercel.json`, `.gitignore`, git init.
- Fonts (Latin + Arabic).
- **Done when:** `npm run dev` shows a placeholder page and all quality scripts pass.

### Phase 1: Supabase backend

- Supabase CLI init and link (instructions for the hosted project; the user creates the project and provides the keys).
- Migrations: enums, tables, indexes, triggers (`updated_at`, profile on signup, role-change guard, last-admin guard, status transition + history + stock restore), helper functions, RLS policies, `create_order`, analytics functions, storage buckets and policies.
- `seed.sql` per §5.7 (deterministic), including the two demo users.
- Generate TypeScript types into `src/types/database.ts`.
- **Done when:** migrations apply cleanly, the seed runs, and a short SQL check script (or notes) confirms that staff can't delete products, anon can read only active products, invalid status transitions fail, and cancelling restores stock.

### Phase 2: Auth, app shell, i18n, theme

- Supabase client, session hook, `RequireAuth`, `RequireRole`, login page with the demo card, logout, redirect handling.
- QueryClient and providers, error boundary, 404 and 403 pages.
- App shell: sidebar (collapsible, mobile drawer), header (language toggle, theme toggle, user menu), breadcrumbs, skip link.
- i18n setup with `dir`/`lang` switching, Zustand UI store, theme without flash.
- Shared components: `PageHeader`, `EmptyState`, `ErrorState`, `ConfirmDialog`, `StatusBadge`, `DataTable` (server-side pagination/sort), `useUrlState`, `useDebounce`, `usePermissions`, formatters.
- **Done when:** both demo users can log in and out, navigation works, staff can't open `/team`, and AR/EN and light/dark both work across the shell.

### Phase 3: Products and categories

- Products list with search, filters, sort, pagination, URL sync, row and bulk actions, empty states.
- Product create/edit form with Zod, image upload to Storage, unsaved-changes guard.
- Categories page with dialogs and the delete-blocking rule.
- Tests: product schema, product form.
- **Done when:** full CRUD works for admin; staff can't delete; everything works in RTL.

### Phase 4: Orders

- Orders list with status tabs and counts, search, date filter, pagination.
- Order details: items, totals, customer and shipping cards, next-status action, cancel flow, timeline.
- Status helper with tests.
- **Done when:** an order can move through every valid status, cancelling restores stock (visible in Products), and invalid transitions are impossible.

### Phase 5: Customers

- Customers list (with orders count and total spent; use a view or an RPC for efficient aggregation).
- Customer details with stats and order history; editable profile.
- **Done when:** lists and details match the data; sorting by total spent works server-side.

### Phase 6: Overview dashboard

- Date range selector (URL-synced), KPI cards with % change and sparklines, revenue chart, orders by status, top products, recent orders, low stock alert.
- Each widget has its own loading and error state.
- **Done when:** numbers match the database for each range, and charts look right in both themes and both directions.

### Phase 7: Team and settings

- Team page (admin only) with role changes and the last-admin rule.
- Settings: profile with avatar upload, language, theme, account info.
- **Done when:** role changes apply immediately and the rules are enforced.

### Phase 8: Polish and quality

- Accessibility pass (keyboard-only walkthrough, axe DevTools check), responsive pass at 375px / 768px / 1280px, RTL pass on every page.
- Performance pass: lazy routes, bundle check, Lighthouse run.
- Fill test gaps (§9.1).
- **Done when:** success criteria in §1.4 are met.

### Phase 9: Deploy and portfolio

- Deploy to Vercel, configure Supabase production, run migrations and seed, set up the nightly demo reset.
- Write the README (§9.5) with Mermaid diagrams.
- Checklist for screenshots and the demo video.
- **Done when:** the live URL works with the demo accounts and the README is complete.

### Phase 10 (optional): Nice-to-haves from §8

---

## 11. Future: storefront integration (`storely-store`)

The Next.js storefront will:

- Read active products and categories with the **anon key** (RLS already allows it).
- Place orders through the **`create_order`** function (a secure, atomic stock check).
- Appear in this admin instantly (Realtime toast, if built).

Design decisions in this PRD (bilingual columns, public read policies, `create_order`) exist to make that integration simple.
