# Vestigia

**Vestigia** is a unified student academic and career portfolio web application built with React, Tailwind CSS, and Supabase. It helps college students track semester-wise GPA/CGPA, store verified certificates, showcase technical projects, log achievements and hackathons, and query their portfolio through a live Gemini-powered AI Assistant.

---

## Features

- **Dashboard & Analytics:** Real-time KPI cards (Current CGPA, Certificates, Projects, Hackathons), an interactive semester GPA trend chart, recent uploads tracker, and unified cross-entity search (`search_all`).
- **Academics (Semesters 1–8):** Upload semester marksheets, compute weighted SGPA and cumulative CGPA, delete semester records with automatic CGPA recalculation, and print formatted academic reports.
- **Certificates Vault:** Upload JPG, PNG, or PDF certificates (max 2 MB) to a private Supabase Storage bucket, view or download via 300-second signed URLs, and delete with automatic storage cleanup.
- **Projects, Achievements & Hackathons:** Full create, edit, delete, and search workflows with tech stack chips, URL validation, and event/team tracking.
- **Vestigia AI Assistant:** Slide-over chat drawer (`src/components/AIAssistant.jsx`) connected to a Supabase Deno Edge Function (`ai-assistant`) powered by Google Gemini (`gemini-3.5-flash-lite`) grounded in the signed-in student's live database records.
- **Passwordless Authentication:** Two-step Email OTP sign-in with automatic profile provisioning and PostgreSQL Row-Level Security (RLS).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React `19.2.8`, React Router DOM `7.18.3`, Tailwind CSS `3.4.19`, Lucide React `1.37.0` |
| **Build & Lint** | Vite `8.2.2`, Oxlint `1.79.0` |
| **Backend** | Supabase (`@supabase/supabase-js` `2.119.0`) — PostgreSQL, Email OTP Auth, Private Storage, Deno Edge Functions |
| **AI Model** | Google Gemini API (`gemini-3.5-flash-lite`) via Supabase Edge Function |

---

## Project Structure

```text
├── src/
│   ├── components/       # UI cards, Sidebar, TopBar, ProtectedRoute, AIAssistant
│   ├── context/          # AuthContext (two-step Email OTP & session state)
│   ├── hooks/            # useAuth hook
│   ├── lib/              # Supabase client, CRUD modules, GPA logic, file validation, errors
│   └── pages/            # Dashboard, Academics, Certificates, Projects, Achievements, Hackathons, Profile, Login
├── supabase/
│   ├── setup_all.sql     # Idempotent consolidated SQL schema, RLS policies, bucket, and RPCs
│   ├── migrations/       # Incremental SQL migrations (0001, 0003–0005)
│   └── functions/        # Deno Edge Functions (ai-assistant, get-academics, save-semester, _shared/cors.ts)
├── package.json
└── Vestigia_Project_Review.md
```

---

## Getting Started

### 1. Prerequisites
- Node.js 18+ and npm
- A Supabase project
- A Google AI Studio API key (for the AI Assistant)

### 2. Install Dependencies
```powershell
git clone https://github.com/yokeshwaranarunachalam/vestigia-miniproject.git
cd vestigia-miniproject
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the project root:
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_or_publishable_key
```

### 4. Set Up the Database & Storage
1. Open your Supabase project's **SQL Editor**.
2. Copy and run the contents of `supabase/setup_all.sql`.
   This idempotent script creates all 7 tables (`profiles`, `semesters`, `certificates`, `projects`, `achievements`, `hackathons`, `uploads`), the `handle_new_user()` auth trigger, RLS policies, the private `certificates` storage bucket (2 MB limit), and the `get_dashboard()` / `search_all()` RPC functions.

### 5. Deploy Edge Functions & AI Secret
```powershell
supabase login
supabase link --project-ref your_project_ref
supabase secrets set GEMINI_API_KEY="your_gemini_api_key"
supabase functions deploy ai-assistant --no-verify-jwt
supabase functions deploy get-academics --no-verify-jwt
supabase functions deploy save-semester --no-verify-jwt
```

### 6. Run Locally
```powershell
npm run dev
```
Open `http://localhost:5173` in your browser.

Other available scripts:
- `npm run build` — Build production bundle to `dist/`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run `oxlint`

---

## Security Highlights

- **Row-Level Security (RLS):** Enabled across all 7 tables so authenticated users can only read and modify their own rows (`auth.uid() = user_id`).
- **Private File Storage:** The `certificates` bucket is private (`public = false`) and restricts object access to `<user_id>/...` folders, served via 300-second signed URLs.
- **Server-Side AI Key:** `GEMINI_API_KEY` is stored exclusively as a Supabase Edge Function secret and is never exposed in the frontend bundle.

---

## Team & Guidance

- **Team Members:** Yokeshwaran, Vishhal Karthik S R, Tharun Kumar I R (CSE Section I)
- **Project Guide:** Ajay Karthik B
