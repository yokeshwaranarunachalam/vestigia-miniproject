# Vestigia Project Review

## 1. Overview

**Vestigia** is a unified student academic and career portfolio web application. It consolidates semester-wise academic records (marks, credits, SGPA, and cumulative CGPA), certificates, technical projects, achievements, and hackathon participation into a single dashboard.

The target users are undergraduate engineering and college students who need an organized, verifiable record of their academic progression and co-curricular work for internships, campus placements, and personal tracking.

---

## 2. Team and Guidance

| Role | Name | Details |
| :--- | :--- | :--- |
| **Team Member** | Yokeshwaran | CSE Section I |
| **Team Member** | Vishhal Karthik S R | CSE Section I |
| **Team Member** | Tharun Kumar I R | CSE Section I |
| **Project Guide** | Ajay Karthik B | `[Placeholder: Designation / Department]` |
| **Institution** | `[Placeholder: Institution Name]` | `[Placeholder: Academic Year]` |

---

## 3. Tech Stack

Exact dependency versions from `package.json` and resolved versions from `package-lock.json`:

| Layer | Technology | `package.json` Range | `package-lock.json` Exact |
| :--- | :--- | :--- | :--- |
| **UI Library** | React / React DOM | `^19.2.8` | `19.2.8` |
| **Routing** | React Router DOM | `^7.18.3` | `7.18.3` |
| **Styling** | Tailwind CSS | `^3.4.19` | `3.4.19` |
| **Icons** | Lucide React | `^1.37.0` | `1.37.0` |
| **Build Tool** | Vite | `^8.2.2` | `8.2.2` |
| **Linter** | Oxlint | `^1.79.0` | `1.79.0` |
| **Backend SDK** | `@supabase/supabase-js` | `^2.119.0` | `2.119.0` |
| **Backend Platform** | Supabase (PostgreSQL, Auth OTP, Storage, Deno Edge Functions) | `std@0.177.0` / `supabase-js@2.116.0` (Edge) | Managed Cloud |

---

## 4. Architecture

The repository is a Vite-powered React Single Page Application (`src/`) backed by Supabase (`supabase/`). A duplicate legacy starter copy exists in `Frontend/`.

- **Folder structure:** `src/pages/` (route views), `src/components/` (reusable cards, navigation, `AIAssistant`, `BackendHealth`), `src/context/AuthContext.jsx` (global auth state), `src/hooks/useAuth.js`, and `src/lib/` (Supabase data modules and validation).
- **Routing:** `BrowserRouter` in `src/App.jsx` exposes `/login` publicly and wraps `/dashboard`, `/academics`, `/certificates`, `/projects`, `/achievements`, `/hackathons`, and `/profile` inside `ProtectedRoute` and `AuthenticatedLayout`.
- **State management:** React Context (`AuthContext`) manages user/session state; individual pages use local `useState` and `useEffect` hooks.
- **Supabase integration:** `src/lib/supabase.js` initializes the client via `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Data modules query PostgreSQL tables/RPCs directly and invoke Edge Functions (`get-academics`, `save-semester`) with direct-DB fallbacks.

```mermaid
flowchart LR
  UI["React SPA (Pages & Components)"] --> AuthCtx["AuthContext (OTP & Session)"]
  UI --> Lib["src/lib/* Data Modules"]
  Lib -->|"REST / RPC / Storage"| Supa["Supabase (PostgreSQL + RLS + Storage)"]
  Lib -->|"HTTPS Invoke"| Edge["Deno Edge Functions"]
  Edge --> Supa
```

---

## 5. Database Schema

Schema verified from `supabase/setup_all.sql` and `supabase/migrations/0001_profiles.sql`–`0005_hackathons_dashboard.sql`:

| Table | Columns & Types | Primary Key | Foreign Keys & Relationships |
| :--- | :--- | :--- | :--- |
| **`public.profiles`** | `id` (`uuid`), `full_name` (`text`), `roll_number` (`text`), `department` (`text`), `college` (`text`), `joining_year` (`text`), `graduating_year` (`text`), `is_public` (`boolean`), `created_at` (`timestamptz`) | `id` | `id` → `auth.users(id)` (`ON DELETE CASCADE`) |
| **`public.semesters`** | `id` (`uuid`), `user_id` (`uuid`), `semester` (`int`, 1–8), `gpa` (`numeric(4,2)`), `cgpa` (`numeric(4,2)`), `subjects` (`jsonb`), `created_at` (`timestamptz`) | `id` | `user_id` → `public.profiles(id)` (`ON DELETE CASCADE`); `UNIQUE(user_id, semester)` |
| **`public.certificates`** | `id` (`uuid`), `user_id` (`uuid`), `title` (`text`), `provider` (`text`), `issued_on` (`date`), `file_path` (`text`), `file_name` (`text`), `file_size_bytes` (`int`, ≤2097152), `file_type` (`text`), `credential_url` (`text`), `created_at` (`timestamptz`) | `id` | `user_id` → `public.profiles(id)` (`ON DELETE CASCADE`) |
| **`public.projects`** | `id` (`uuid`), `user_id` (`uuid`), `title` (`text`), `description` (`text`), `tech_stack` (`text[]`), `project_url` (`text`), `github_url` (`text`), `created_at` (`timestamptz`) | `id` | `user_id` → `public.profiles(id)` (`ON DELETE CASCADE`) |
| **`public.achievements`** | `id` (`uuid`), `user_id` (`uuid`), `title` (`text`), `organization` (`text`), `achieved_on` (`date`), `description` (`text`), `created_at` (`timestamptz`) | `id` | `user_id` → `public.profiles(id)` (`ON DELETE CASCADE`) |
| **`public.hackathons`** | `id` (`uuid`), `user_id` (`uuid`), `event_name` (`text`), `project_name` (`text`), `event_date` (`date`), `location` (`text`), `team_size` (`int`, 1–50), `prize` (`text`), `tech_stack` (`text[]`), `project_url` (`text`), `created_at` (`timestamptz`) | `id` | `user_id` → `public.profiles(id)` (`ON DELETE CASCADE`) |
| **`public.uploads`** | `id` (`uuid`), `user_id` (`uuid`), `kind` (`text`: `certificate`/`marksheet`/`photo`/`other`), `file_name` (`text`), `file_size_bytes` (`int`, ≤2097152), `storage_path` (`text`), `created_at` (`timestamptz`) | `id` | `user_id` → `public.profiles(id)` (`ON DELETE CASCADE`) |

Two SQL RPC functions (`get_dashboard()` and `search_all(q text)`) aggregate user metrics and search across tables using `SECURITY INVOKER`.

---

## 6. Authentication

Authentication uses passwordless **two-step Email OTP** implemented in `src/context/AuthContext.jsx` and `src/pages/Login.jsx`:

1. **Email Submission:** `sendOtp(email)` calls `supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })`, creating the user on first login and emailing a 6-digit code.
2. **OTP Verification:** `verifyOtp(email, token)` calls `supabase.auth.verifyOtp({ email, token, type: 'email' })`, establishing a JWT session. If `.env` is unconfigured, a local demo fallback accepts `123456`.
3. **Profile Provisioning:** A database trigger (`on_auth_user_created` → `handle_new_user()`) inserts a row into `public.profiles` on signup.
4. **Row-Level Security (RLS):** All seven tables enable RLS. `semesters`, `certificates`, `projects`, `achievements`, `hackathons`, and `uploads` restrict `SELECT`, `INSERT`, `UPDATE`, and `DELETE` to `auth.uid() = user_id`. `profiles` allows `SELECT` when `auth.uid() = id or is_public = true`, and `INSERT`/`UPDATE` only when `auth.uid() = id`.

---

## 7. File Uploads

File validation and storage are handled by `src/lib/fileValidation.js`, `src/lib/certificates.js`, and `src/pages/Academics.jsx`:

- **Validation:** Both client-side checks and database/bucket constraints enforce allowed formats—JPG (`image/jpeg`), PNG (`image/png`), and PDF (`application/pdf`)—and a strict **2 MB** (`2,097,152` bytes) maximum file size.
- **Storage:** Files upload to a private Supabase Storage bucket named `certificates` (`public = false`) at `<user_id>/<timestamp>-<sanitized_filename>`. Storage RLS policies restrict all object operations to `(storage.foldername(name))[1] = auth.uid()::text`.
- **Linking & Cleanup:** Certificate uploads save `file_path`, `file_name`, `file_size_bytes`, and `file_type` in `public.certificates` and log an entry in `public.uploads`. If database insertion fails, the uploaded file is removed. Viewing and downloading use 300-second signed URLs (`createSignedUrl`).

---

## 8. AI Assistant

The AI Assistant UI is implemented as a slide-over drawer in `src/components/AIAssistant.jsx`, opened from `Sidebar.jsx`.

- **Current Frontend Behavior:** `AIAssistant.jsx` currently uses a simulated `setTimeout` with hardcoded keyword responses (`"8.42"`, `"14 certificates"`) and does not yet call the Supabase Edge Function.
- **Edge Function (`supabase/functions/ask-assistant/index.ts`):** Verifies the user's JWT `Authorization` header, queries `supabase.rpc('get_dashboard')` for portfolio counts, and returns a formatted summary string.
- **External LLM Integration:** `[Not found]` — no external LLM API call, model identifier, or server-side LLM API key environment variable is currently configured in `ask-assistant/index.ts`.

---

## 9. Features

| Feature | Implementation Notes | Status |
| :--- | :--- | :--- |
| **Certificates** | Add, search (debounced), view/download via signed URLs, delete with storage cleanup | **Complete** |
| **Projects** | Add, edit, delete, search, URL validation, comma-separated tech stack chips | **Complete** |
| **Achievements** | Add, edit, delete, `Mon YYYY` date formatting | **Complete** |
| **Hackathons** | Add, edit, delete, team size, prize, tech stack, project URL | **Complete** |
| **GPA / CGPA Calculation** | Semester 1–8 tabs, weighted SGPA/CGPA (Edge Function + DB fallback), delete & recalculate | **Complete** |
| **Dashboard & Search** | Live KPI counts, calibrated GPA trend bar chart, recent uploads, `search_all` top bar | **Complete** |
| **Shareable Profile** | `is_public` column and RLS `SELECT` policy exist; public profile route/toggle UI `[Not found]` | **Partial** |
| **AI Assistant** | Slide-over drawer and `ask-assistant` Edge Function exist, but UI uses mocked replies | **Partial** |

---

## 10. Security Review

| Finding | Details | Severity |
| :--- | :--- | :--- |
| **CORS Wildcard** | `supabase/functions/_shared/cors.ts` sets `Access-Control-Allow-Origin: *` | **Low** |
| **Client-Side GPA Fallback** | `src/lib/academics.js` falls back to computing GPA/CGPA on the client if Edge Functions fail | **Medium** |
| **Demo OTP Fallback** | `AuthContext.jsx` / `Login.jsx` allow `123456` demo login if Supabase env vars are missing/placeholder | **Low** |
| **Unprotected `BackendHealth` UI** | `BackendHealth.jsx` renders unconditionally in `App.jsx` (not gated by `import.meta.env.DEV`) | **Low** |
| **No Exposed Secrets** | `.env` is listed in `.gitignore`; only `VITE_SUPABASE_ANON_KEY` (public publishable key) is used client-side | **Info (Safe)** |
| **RLS & Upload Isolation** | All 7 tables enforce `auth.uid() = user_id`; private `certificates` bucket enforces user folder isolation | **Info (Safe)** |

---

## 11. Known Issues and Limitations

- **Disconnected AI Assistant:** `AIAssistant.jsx` returns hardcoded sample strings instead of invoking `ask-assistant`, and `ask-assistant/index.ts` has no external LLM API integration.
- **PDF Report Export:** `Academics.jsx` line 83 has `// TODO: Replace window.print() with a dedicated PDF export library (e.g. jsPDF / html2pdf) later`.
- **Unused / Legacy Files:** `src/pages/Signup.jsx`, `src/pages/OTPVerification.jsx`, `src/components/ProfileCheck.jsx`, `src/testSupabase.js`, `src/lib/uploads.js`, `src/lib/mockData.js` (still imported as a fallback in `App.jsx`), and the duplicate `Frontend/` directory are unused or legacy artifacts.
- **Missing `.env.example`:** Referenced in earlier setup docs, but `[Not found]` at workspace root (present only inside `Frontend/`).

---

## 12. Testing

- **Automated Tests:** `[Not found]` — no unit, integration, or end-to-end test framework (e.g., Vitest, Jest, Playwright) or test suite exists in `package.json` or `src/`.
- **Diagnostic Utilities:** Manual/runtime checks exist via `src/components/BackendHealth.jsx` (checks auth, 7 tables, `certificates` bucket, `get_dashboard`, and `get-academics`), `src/components/ProfileCheck.jsx`, and `src/testSupabase.js`.
- **Untested Areas:** Auth OTP flows, RLS cross-user isolation, file upload rollback on DB error, GPA/CGPA edge cases, and all UI forms lack automated regression tests.

---

## 13. Deployment

- **Hosting Setup:** `[Not found]` — no Vercel, Netlify, Docker, or CI/CD deployment configuration exists in the repository.
- **Environment Variables Required (Names Only):**
  - Frontend (`.env`): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
  - Supabase Edge Functions: `SUPABASE_URL`, `SUPABASE_ANON_KEY`
- **Build & Run Commands:**
  - Install: `npm install`
  - Development: `npm run dev` (`vite`)
  - Lint: `npm run lint` (`oxlint`)
  - Production Build: `npm run build` (`vite build`, outputs to `dist/`)
  - Preview: `npm run preview` (`vite preview`)

---

## 14. Next Steps

1. **Connect AI Assistant to Edge Function & LLM:** Wire `AIAssistant.jsx` to `supabase.functions.invoke('ask-assistant')` and integrate a server-side LLM API key in Supabase Secrets.
2. **Add Shareable Public Profile:** Build a public route (`/u/:id`) and an `is_public` toggle in `Profile.jsx` to utilize the existing RLS policy.
3. **Clean Up Legacy Files & Dev Badge:** Gate `BackendHealth` behind `import.meta.env.DEV`, remove unused `Frontend/`, `mockData.js`, `Signup.jsx`, and `OTPVerification.jsx`, and add a root `.env.example`.
4. **Implement Dedicated PDF Export:** Replace `window.print()` in `Academics.jsx` with a PDF generator.
5. **Add Automated Tests & Deploy:** Add basic Vitest/Playwright smoke tests and configure hosting (e.g., Vercel or Netlify) with environment variables.

---

## Summary

Vestigia is a full-stack React and Supabase student portfolio application that centralizes semester GPA/CGPA tracking, certificates, projects, achievements, and hackathons behind passwordless Email OTP authentication and PostgreSQL Row-Level Security. Core CRUD workflows, calibrated GPA trend analytics, and private 2 MB cloud file uploads with signed URLs are fully implemented and resiliently backed by an idempotent SQL schema (`setup_all.sql`). While the AI assistant frontend and shareable public profile UI remain partially completed and automated tests are not yet in place, the application provides a secure, functional foundation ready for final polish and production deployment.
