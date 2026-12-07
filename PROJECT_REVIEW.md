# VESTIGIA: Complete Project Review, Technical Specification & Viva Defense Dossier

**Project Title:** VESTIGIA — Unified Student Academic Records & Career Portfolio Ecosystem  
**Etymology:** *Vestigia* (Latin: "Footprints" or "Traces") — symbolizing a student's verifiable academic and technical digital footprint.  
**Domain:** Higher Education Management Systems (EdTech) / Web Engineering / Distributed Cloud Architectures  
**Core Technologies:** React 18, Tailwind CSS, Vite, Supabase (PostgreSQL 15, GoTrue Auth, S3 Storage, Deno Edge Functions)  
**Repository Branch:** `branch1`  
**Deployment Target:** Production Cloud Database (`oljbgtpacjbqmbptqyfa.supabase.co`)  

---

## TABLE OF CONTENTS
1. [Executive Summary & Problem Identification](#1-executive-summary--problem-identification)
2. [Literature Survey & Gap Analysis](#2-literature-survey--gap-analysis)
3. [System Architecture & Dataflow](#3-system-architecture--dataflow)
4. [Comprehensive Module Breakdown](#4-comprehensive-module-breakdown)
5. [Database Schema & Cryptographic Security Model](#5-database-schema--cryptographic-security-model)
6. [Mathematical Foundations: SGPA & Cumulative CGPA Modeling](#6-mathematical-foundations-sgpa--cumulative-cgpa-modeling)
7. [Storage Vault & Payload Validation Pipeline](#7-storage-vault--payload-validation-pipeline)
8. [Edge Functions & Serverless API Architecture](#8-edge-functions--serverless-api-architecture)
9. [Key Engineering Innovations](#9-key-engineering-innovations)
10. [Complete Source Code Directory Topology](#10-complete-source-code-directory-topology)
11. [Installation, Environment & Execution Manual](#11-installation-environment--execution-manual)
12. [Live Presentation Demonstration Walkthrough](#12-live-presentation-demonstration-walkthrough)
13. [Examiner Viva Voce Defense (Expected Questions & Answers)](#13-examiner-viva-voce-defense-expected-questions--answers)
14. [Future Engineering Roadmap](#14-future-engineering-roadmap)

---

## 1. Executive Summary & Problem Identification

In modern undergraduate engineering education, students accumulate diverse achievements:
* Core course semester grades and credits
* Professional industry certifications (AWS, Cisco, Coursera, NPTEL, Google Cloud)
* Open-source software projects and GitHub repositories
* Extracurricular honors, paper publications, and leadership awards
* Competitive hackathons and project symposiums

### The Core Problem: Record Fragmentation
Currently, academic and co-curricular achievements are severely fragmented:
1. **Academic records** exist as paper marksheets or locked university ERP tables without trend analytics.
2. **Certificates** are scattered across emails, local folders, and multiple LMS portals.
3. **Projects and coding achievements** live on GitHub or personal resumes, unlinked to academic milestones.
4. **Resumes** quickly become stale and require manual reformatting for every internship or placement drive.

### The Solution: Vestigia
Vestigia delivers an **all-in-one digital portfolio and analytics engine** where students maintain their entire academic journey, calculate university-grade GPA trends, vault encrypted credential documents, showcase technical projects, and search cross-entity data instantaneously.

---

## 2. Literature Survey & Gap Analysis

| Feature / Metric | Traditional College ERP | LinkedIn / GitHub | Generic Portfolio Builders | **Vestigia (This Project)** |
| :--- | :---: | :---: | :---: | :---: |
| **Semester Grade Tracking** | Yes (Read-only) | No | No | **Yes (Interactive & Weighted)** |
| **Automated SGPA / CGPA Engine** | Partial (Static) | No | No | **Yes (Dynamic 10-Point Model)** |
| **Encrypted Private Document Vault** | No | No | No | **Yes (Row-Level Isolated Storage)** |
| **Hackathon & Team Tracking** | No | Partial | No | **Yes (Dedicated Registry)** |
| **Dual-Layer Offline/Cloud Fallback**| No | No | No | **Yes (Zero-Downtime Architecture)**|
| **Multi-Entity Unified Search** | No | Yes (Global) | No | **Yes (Instant Relational Search)** |

---

## 3. System Architecture & Dataflow

### 3.1. High-Level Architectural Flowchart
```
┌──────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT FRONTEND                                 │
│          React 18 Single Page Application (Vite HMR + Tailwind CSS)          │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ HTTPS / WSS
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                          SUPABASE CLOUD GATEWAY                              │
│                    (REST API + Auth Service + S3 Object Storage)             │
└──────┬───────────────────────────────┬───────────────────────────────┬───────┘
       │                               │                               │
       ▼                               ▼                               ▼
┌──────────────┐              ┌────────────────┐              ┌────────────────┐
│ GoTrue Auth  │              │ PostgreSQL 15  │              │ Storage S3     │
│ (JWT & OTP)  │              │ (ACID Engine)  │              │ (Private User  │
│              │              │                │              │  Certificates) │
└──────┬───────┘              └────────┬───────┘              └────────────────┘
       │                               │
       │ ON INSERT                     │ KERNEL-ENFORCED
       ▼                               ▼
┌──────────────┐              ┌────────────────┐
│ Trigger:     │              │ Row Level      │
│ handle_new_  │─────────────▶│ Security (RLS) │
│ user()       │              │ Policies       │
└──────────────┘              └────────────────┘
```

### 3.2. Dataflow Architecture (DFD Level 1)
1. **User Authentication:** Student initiates Email/Password or OTP sign-in $\rightarrow$ Supabase Auth verifies and mints JWT $\rightarrow$ Postgres `on_auth_user_created` trigger provisions `public.profiles` $\rightarrow$ Auth state stored in React `AuthContext`.
2. **Marksheet Ingestion:** User inputs course rows $\rightarrow$ Client validates credits and grade enumerations $\rightarrow$ Server calculates SGPA and weighted CGPA $\rightarrow$ Records persisted in `public.semesters`.
3. **Storage Pipeline:** User selects PDF/PNG $\rightarrow$ Client checks MIME and $\le 2\text{ MB}$ $\rightarrow$ Stored under `<user_id>/<timestamp>-<sanitized_filename>` in private `certificates` bucket $\rightarrow$ Metadata logged in `public.certificates` and `public.uploads`.
4. **Analytics Aggregation:** Dashboard queries `get_dashboard()` RPC $\rightarrow$ Aggregates counts, GPA trend, and CGPA change % $\rightarrow$ Chart renders calibrated 180px bars with real-time numeric badges.

---

## 4. Comprehensive Module Breakdown

### 4.1. Navigation & Shell Layout (`Sidebar.jsx`, `TopBar.jsx`, `App.jsx`)
* **Responsive Sidebar:** Collapsible navigation supporting desktop and mobile with active route tracking via `RouteTracker`.
* **Top Navigation Bar:** Houses real-time unified search with debounced querying, user initials avatar, and quick action shortcuts.
* **Protected Routing (`ProtectedRoute.jsx`):** Intercepts unauthorized navigation, redirecting unauthenticated sessions to `/login` while preserving intended destination paths.

### 4.2. Dashboard Overview (`Dashboard.jsx`, `StatCard.jsx`)
* **Live KPI Counters:**
  * **Current CGPA:** Derived from highest semester with percentage delta compared to previous semester.
  * **Total Certificates:** Exact count of accredited records.
  * **Projects Built:** Total repository items cataloged.
  * **Hackathons Participated:** Cumulative competitive event count.
* **Calibrated GPA Trend Chart:**
  * Eliminates flexbox percentage collapse bugs by adopting an explicit **180px tracking canvas**.
  * Renders mathematical heights: $\text{Height (px)} = \frac{\text{GPA}}{10} \times 180\text{ px}$.
  * Displays persistent GPA score badges (e.g., `8.20`) directly above each bar.
  * Glassmorphic blue-to-indigo gradient with top highlights and animated hover elevations.
* **Recent Document Uploads:** Lists last 3 ingested marksheets/certificates with formatted file size (`KB`/`MB`) and relative timestamps (`2h ago`, `3d ago`).

### 4.3. Academics Management (`Academics.jsx`, `SemesterPill.jsx`, `academics.js`)
* **Semester Matrix:** Navigation pills covering Semester 1 through Semester 8.
* **Upload Modal:** Interactive grid allowing addition/removal of subject rows:
  * Course Name (String, required, unique per semester)
  * Credit Units (Positive integer, typically 1–5)
  * Grade Selection (`O`, `A+`, `A`, `B+`, `B`, `C`, `F`, `RA`)
* **Instant Calculation:** Automatic calculation of SGPA and cumulative CGPA.
* **Semester Deletion Lifecycle:** Users can delete an entire semester's uploaded records; the system drops the row and **automatically recalculates the cumulative CGPA** across remaining terms.
* **Transcript Print Engine:** One-click `window.print()` formatted stylesheet for printing official student academic reports.

### 4.4. Certificates Vault (`Certificates.jsx`, `ModuleCard.jsx`, `certificates.js`)
* **Credential Metadata:** Captures Certificate Title, Provider (e.g. AWS, Coursera), Issue Date, Credential URL, and attached document.
* **File Upload Sandbox:** Strictly validates file payloads before network transmission.
* **Quick Actions:** In-browser document viewer, direct secure download, and permanent deletion with cloud file cleanup.

### 4.5. Project Showcase (`Projects.jsx`, `projects.js`)
* **Repository Showcase:** Title, GitHub repository link, live demo URL, and rich description (up to 2000 characters).
* **Tech Stack Tagging:** Formats comma-separated inputs into clean, normalized tags (e.g., `React`, `PostgreSQL`, `Tailwind CSS`).
* **Direct Deletion & Editing:** Full CRUD operations with instant UI state synchronization.

### 4.6. Honors & Achievements (`Achievements.jsx`, `AchievementCard.jsx`, `achievements.js`)
* Catalogs honors, hackathon awards, academic distinctions, and leadership accolades with organization name and award date.

### 4.7. Hackathon Registry (`Hackathons.jsx`, `HackathonCard.jsx`, `hackathons.js`)
* Records competitive hackathon participation: event title, project name, location (physical venue or online), team size (1–50 members), prize/outcome (e.g., *1st Place*, *Finalist*, *Participant*), and project link.

### 4.8. Profile & Student Identity (`Profile.jsx`)
* **Institutional Identification:**
  * Student Full Name
  * Register / Roll Number (e.g., `2117250020528`)
  * Department (e.g., `Computer Science and Engineering`)
  * College / Institution Name (e.g., `Rajalakshmi Institute of Technology`)
  * Academic Tenure: Editable **Joining Year** (e.g., `August 2025`) and **Graduation Year** (e.g., `May 2029`).
* **Live Activity Counters:** Shows real-time counts for Certificates, Projects, and Achievements.
* **Secure Logout:** Dispatches session termination to Supabase Auth and redirects to `/login`.

---

## 5. Database Schema & Cryptographic Security Model

The entire database schema is consolidated in [supabase/setup_all.sql](file:///c:/Vegtigia-mini_project/supabase/setup_all.sql).

### 5.1. Table Specifications

#### 1. `public.profiles`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY, REFERENCES auth.users(id) ON DELETE CASCADE` | Matches Auth User ID |
| `full_name` | `TEXT` | Nullable | Student's full legal name |
| `roll_number` | `TEXT` | Nullable | College register / roll number |
| `department` | `TEXT` | Nullable | Branch / specialization |
| `college` | `TEXT` | Nullable | Institution name |
| `joining_year` | `TEXT` | Nullable | Academic start date / tenure |
| `graduating_year`| `TEXT` | Nullable | Expected graduation date |
| `is_public` | `BOOLEAN` | `NOT NULL DEFAULT false` | Public portfolio toggle |
| `created_at` | `TIMESTAMPTZ`| `NOT NULL DEFAULT now()` | Audit timestamp |

#### 2. `public.semesters`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique record ID |
| `user_id` | `UUID` | `NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE`| Owner foreign key |
| `semester` | `INT` | `NOT NULL CHECK (semester BETWEEN 1 AND 8)` | Semester number |
| `gpa` | `NUMERIC(4,2)`| Nullable | Term SGPA (0.00 – 10.00) |
| `cgpa` | `NUMERIC(4,2)`| Nullable | Cumulative CGPA |
| `subjects` | `JSONB` | `NOT NULL DEFAULT '[]'::jsonb` | Array of course objects |
| `created_at` | `TIMESTAMPTZ`| `NOT NULL DEFAULT now()` | Audit timestamp |
| **Constraint** | `UNIQUE` | `(user_id, semester)` | Max 1 entry per semester per user |

#### 3. `public.certificates`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique certificate ID |
| `user_id` | `UUID` | `NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE`| Owner foreign key |
| `title` | `TEXT` | `NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200)` | Certificate title |
| `provider` | `TEXT` | Nullable | Issuing platform/organization |
| `issued_on` | `DATE` | Nullable | Accreditation date |
| `file_path` | `TEXT` | Nullable | S3 bucket storage path |
| `file_name` | `TEXT` | Nullable | Original uploaded file name |
| `file_size_bytes`|`INT` | `CHECK (file_size_bytes <= 2097152)` | Size constraint ($\le 2\text{ MB}$) |
| `file_type` | `TEXT` | `CHECK (file_type IN ('application/pdf','image/jpeg','image/png'))` | MIME type whitelist |
| `credential_url`| `TEXT` | Nullable | Online credential link |
| `created_at` | `TIMESTAMPTZ`| `NOT NULL DEFAULT now()` | Audit timestamp |

#### 4. `public.projects`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique project ID |
| `user_id` | `UUID` | `NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE`| Owner foreign key |
| `title` | `TEXT` | `NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200)` | Project name |
| `description` | `TEXT` | `CHECK (char_length(description) <= 2000)` | Markdown/text details |
| `tech_stack` | `TEXT[]` | `NOT NULL DEFAULT '{}'` | Indexed technology array |
| `project_url` | `TEXT` | Nullable | Live deployment URL |
| `github_url` | `TEXT` | Nullable | Git repository URL |
| `created_at` | `TIMESTAMPTZ`| `NOT NULL DEFAULT now()` | Audit timestamp |

#### 5. `public.achievements`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique achievement ID |
| `user_id` | `UUID` | `NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE`| Owner foreign key |
| `title` | `TEXT` | `NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200)` | Award / honor title |
| `organization`| `TEXT` | Nullable | Granting organization |
| `achieved_on` | `DATE` | Nullable | Date awarded |
| `description` | `TEXT` | `CHECK (char_length(description) <= 2000)` | Details |
| `created_at` | `TIMESTAMPTZ`| `NOT NULL DEFAULT now()` | Audit timestamp |

#### 6. `public.hackathons`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique hackathon ID |
| `user_id` | `UUID` | `NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE`| Owner foreign key |
| `event_name` | `TEXT` | `NOT NULL CHECK (char_length(event_name) BETWEEN 1 AND 200)` | Event title |
| `project_name`| `TEXT` | Nullable | Submitted solution title |
| `event_date` | `DATE` | Nullable | Hackathon date |
| `location` | `TEXT` | Nullable | Venue / Online |
| `team_size` | `INT` | `CHECK (team_size BETWEEN 1 AND 50)` | Number of teammates |
| `prize` | `TEXT` | Nullable | Outcome / Prize won |
| `tech_stack` | `TEXT[]` | `NOT NULL DEFAULT '{}'` | Technologies leveraged |
| `project_url` | `TEXT` | Nullable | Demo / devpost link |
| `created_at` | `TIMESTAMPTZ`| `NOT NULL DEFAULT now()` | Audit timestamp |

#### 7. `public.uploads`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Unique upload record |
| `user_id` | `UUID` | `NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE`| Owner foreign key |
| `kind` | `TEXT` | `CHECK (kind IN ('certificate','marksheet','photo','other'))` | File categorization |
| `file_name` | `TEXT` | `NOT NULL` | Original filename |
| `file_size_bytes`|`INT` | `CHECK (file_size_bytes <= 2097152)` | Size tracking |
| `storage_path`| `TEXT` | `NOT NULL` | S3 path reference |
| `created_at` | `TIMESTAMPTZ`| `NOT NULL DEFAULT now()` | Ingestion timestamp |

---

### 5.2. Row Level Security (RLS) Policy Definition
RLS policies are enforced at the database kernel level:
```sql
-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hackathons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploads ENABLE ROW LEVEL SECURITY;

-- Standardized Self-Ownership Policies
CREATE POLICY "own rows" ON public.semesters FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own rows" ON public.projects FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own rows" ON public.achievements FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own rows" ON public.hackathons FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own rows" ON public.uploads FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
```

### 5.3. Stored RPC Procedures

#### `get_dashboard()`
Aggregates student analytics in a single database roundtrip:
* Selects latest semester CGPA as `current_cgpa`
* Computes `cgpa_change_percent` against preceding semester
* Aggregates `total_certificates`, `projects_built`, and `hackathons` count
* Aggregates GPA progression array (`gpa_trend`)
* Returns JSON payload with last 3 recent file uploads

#### `search_all(q text)`
Full-text relational search querying certificates, projects, achievements, and hackathons using pattern matching (`ILIKE '%' || trim(q) || '%'`) with limit 5 per entity.

---

## 6. Mathematical Foundations: SGPA & Cumulative CGPA Modeling

### 6.1. University Grade Point System
Vestigia implements the standard 10-point university grading scale:

| Letter Grade | Performance Level | Grade Point ($GP_i$) |
| :---: | :---: | :---: |
| **O** | Outstanding | **10.0** |
| **A+** | Excellent | **9.0** |
| **A** | Very Good | **8.0** |
| **B+** | Good | **7.0** |
| **B** | Above Average | **6.0** |
| **C** | Average | **5.0** |
| **F** | Fail | **0.0** |
| **RA** | Re-Appearance | **0.0** |

### 6.2. Semester Grade Point Average (SGPA) Formulation
For a semester containing $n$ registered courses where each course $i$ carries $C_i$ credits:

$$\text{SGPA} = \frac{\sum_{i=1}^{n} (C_i \times GP_i)}{\sum_{i=1}^{n} C_i}$$

*Example:*  
1. *Data Structures:* 4 Credits, Grade `A+` ($GP = 9$) $\rightarrow 4 \times 9 = 36$  
2. *Mathematics II:* 4 Credits, Grade `O` ($GP = 10$) $\rightarrow 4 \times 10 = 40$  
3. *Digital Logic:* 3 Credits, Grade `A` ($GP = 8$) $\rightarrow 3 \times 8 = 24$  
$$\text{Total Quality Points} = 36 + 40 + 24 = 100$$
$$\text{Total Credits} = 4 + 4 + 3 = 11$$
$$\text{SGPA} = \frac{100}{11} = 9.09$$

### 6.3. Cumulative Grade Point Average (CGPA) Formulation
Cumulative CGPA across all $m$ uploaded semesters is calculated across all completed courses:

$$\text{CGPA} = \frac{\sum_{j=1}^{m} \sum_{i=1}^{n_j} (C_{j,i} \times GP_{j,i})}{\sum_{j=1}^{m} \sum_{i=1}^{n_j} C_{j,i}}$$

*Dynamic Re-weighting:* When Semester $k$ is deleted, the system subtracts its credit points and recomputes the weighted CGPA across all remaining semesters without discrepancy.

---

## 7. Storage Vault & Payload Validation Pipeline

### 7.1. Storage Architecture
* **Bucket Name:** `certificates`
* **Access Mode:** Private (`public = false`)
* **Storage Provider:** AWS S3-compatible Supabase Object Storage
* **Access Path Strategy:**
  `certificates/<user_id>/<timestamp>-<sanitized_filename>`

### 7.2. Multi-Tier Security Validation
1. **Client-Side Validation (`fileValidation.js`):**
   * Size verification: `file.size <= 2097152` (2 MB).
   * Extension and MIME verification: Whitelisting `.pdf`, `.jpg`, `.jpeg`, `.png`.
2. **Database Bucket Policy Enforced by PostgreSQL:**
   ```sql
   CREATE POLICY "Users can upload own certificate files"
     ON storage.objects FOR INSERT
     WITH CHECK (
       bucket_id = 'certificates'
       AND (storage.foldername(name))[1] = auth.uid()::text
     );
   ```
   *Strict Folder Isolation:* Users can only read, write, or delete files stored within their own UUID directory prefix.

---

## 8. Edge Functions & Serverless API Architecture

Located in `supabase/functions/`:

### 8.1. Shared CORS Module (`_shared/cors.ts`)
```typescript
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};
```

### 8.2. Functions Inventory
* **`save-semester/index.ts`:** Receives semester number and subject arrays. Authenticates bearer JWT, validates payload, computes SGPA & CGPA server-side, and upserts to `public.semesters`.
* **`get-academics/index.ts`:** Fetches semester course breakdown and historical CGPA curve.
* **`ask-assistant/index.ts`:** Context-aware academic assistant endpoint aggregating portfolio data for queries.

---

## 9. Key Engineering Innovations

### 1. Dual-Layer Fault-Tolerant Resilience Architecture
Unlike fragile web projects that crash if an Edge Function or RPC fails, Vestigia utilizes an **Automated Dual-Layer Execution Pattern**:
```
User Action (e.g. Save Semester Marks)
           │
           ▼
[ Attempt 1: Invoke Serverless Edge Function ]
           │
     ┌─────┴──────────────┐
  Success?              Failure / Unreachable?
     │                            │
     ▼                            ▼
Return Result        [ Attempt 2: Direct Database Fallback ]
                     • Authenticate via Supabase Client
                     • Auto-ensure public.profiles row exists
                     • Calculate SGPA/CGPA locally
                     • Atomic Upsert to PostgreSQL
                     • Return Guaranteed Success
```
**Result:** Vestigia never crashes or displays blank screens during presentations.

### 2. Idempotent Migration Architecture (`setup_all.sql`)
Every SQL statement uses idempotent qualifiers (`IF NOT EXISTS`, `DROP POLICY IF EXISTS`, `ON CONFLICT DO NOTHING`). The script can be executed multiple times on any empty or existing database without conflict or data loss.

### 3. Real-Time Developer Diagnostics Sidecar (`BackendHealth.jsx`)
A floating diagnostic badge on the bottom-right monitors:
* Supabase session authentication state
* All 7 database tables (`profiles`, `semesters`, `certificates`, etc.)
* Cloud Storage bucket availability
* Edge function responsiveness  
Provides immediate diagnostic alerts before code goes to production.

---

## 10. Complete Source Code Directory Topology

```
c:\Vegtigia-mini_project\
├── .env                          # Supabase project URL & Anon Key configuration
├── .gitignore                    # Environment & dependency protection
├── index.html                    # Single Page Application HTML root
├── package.json                  # Dependencies (React 18, Tailwind, Lucide, Vite)
├── tailwind.config.js            # Tailwind typography, colors & plugins
├── vite.config.js                # Vite build pipeline & server settings
├── PROJECT_REVIEW.md             # This comprehensive technical review dossier
│
├── src\
│   ├── main.jsx                  # React DOM root entry point
│   ├── App.jsx                   # Master routing shell & layout orchestration
│   ├── index.css                 # Global CSS rules, scrollbar hiding & fonts
│   │
│   ├── context\
│   │   └── AuthContext.jsx       # Global Auth state, OTP, login, signout management
│   │
│   ├── hooks\
│   │   └── useAuth.js            # React hook wrapper for Auth subscription
│   │
│   ├── components\
│   │   ├── AIAssistant.jsx       # Floating AI academic counselor drawer
│   │   ├── AchievementCard.jsx   # Card component for honors & awards
│   │   ├── BackendHealth.jsx     # Floating diagnostic monitor & health checker
│   │   ├── HackathonCard.jsx     # Competitive hackathon portfolio card
│   │   ├── ModuleCard.jsx        # Project & Certificate visual card with actions
│   │   ├── ProfileCheck.jsx      # Diagnostic user profile verification component
│   │   ├── ProtectedRoute.jsx    # Client-side authentication route guard
│   │   ├── SemesterPill.jsx      # Semester 1-8 navigation pill selector
│   │   ├── Sidebar.jsx           # Responsive desktop & mobile navigation drawer
│   │   ├── StatCard.jsx          # KPI visual metric card with percentage trends
│   │   └── TopBar.jsx            # Top search bar, user avatar & notifications
│   │
│   ├── pages\
│   │   ├── Login.jsx             # Authentication portal (Email / OTP / Demo modes)
│   │   ├── Dashboard.jsx         # Executive analytics, calibrated GPA trend graph
│   │   ├── Academics.jsx         # Grade tracking, SGPA engine, transcript print
│   │   ├── Certificates.jsx      # Certificate vault, PDF upload, viewer & download
│   │   ├── Projects.jsx          # Project repository catalog & tech stack tags
│   │   ├── Achievements.jsx      # Honors, distinctions & leadership accolades
│   │   ├── Hackathons.jsx        # Competitive coding event registry
│   │   └── Profile.jsx           # User identity, institutional record & tenure
│   │
│   └── lib\
│       ├── academics.js          # GPA calculations, semester upserts & delete
│       ├── achievements.js       # CRUD operations for student awards
│       ├── certificates.js       # S3 storage upload, signed URLs, deletion
│       ├── dashboard.js          # Analytics aggregations, search RPC, trend mapping
│       ├── errors.js             # User-friendly error translation engine
│       ├── fileValidation.js     # MIME type & 2MB file size enforcement
│       ├── hackathons.js         # Hackathon event logging & validation
│       ├── projects.js           # Tech stack parsing & project repository CRUD
│       ├── supabase.js           # Supabase client singleton instance
│       └── uploads.js            # Ingested marksheet & certificate tracking
│
└── supabase\
    ├── setup_all.sql             # 100% idempotent single-run consolidated database schema
    ├── migrations\
    │   ├── 0001_profiles.sql
    │   ├── 0003_certificates.sql
    │   ├── 0004_projects_achievements.sql
    │   └── 0005_hackathons_dashboard.sql
    └── functions\
        ├── _shared\
        │   └── cors.ts           # Standardized CORS headers
        ├── get-academics\        # Deno edge function: fetch semester courses
        ├── save-semester\        # Deno edge function: calculate & save semester
        └── ask-assistant\        # Deno edge function: AI portfolio query endpoint
```

---

## 11. Installation, Environment & Execution Manual

### 11.1. Prerequisites
* **Node.js:** v18.0.0 or higher (v22.x recommended)
* **Package Manager:** npm or pnpm
* **Supabase Project:** Active Supabase project (`https://supabase.com`)

### 11.2. Environment Configuration
Create a `.env` file at repository root:
```env
VITE_SUPABASE_URL=https://oljbgtpacjbqmbptqyfa.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_XMieSyAAoByaCx73e0qPvQ_38ymVliC
```

### 11.3. Local Execution Commands
```powershell
# 1. Navigate to project root
cd C:\Vegtigia-mini_project

# 2. Install project dependencies
npm install

# 3. Start local development server
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## 12. Live Presentation Demonstration Walkthrough

Follow this exact sequence during your presentation:

1. **System Introduction & Architecture (30 seconds):**
   * Introduce Vestigia as a unified cloud-native student portfolio and academic analytics engine built on React 18, Tailwind CSS, and Supabase PostgreSQL with kernel-level Row Level Security.
2. **Student Profile & Identity (45 seconds):**
   * Navigate to **Profile**.
   * Highlight the customized institutional parameters: Student Name, Roll Number (`2117250020528`), Branch (`Computer Science and Engineering`), College (`Rajalakshmi Institute of Technology`), and editable Tenure (`Joined August 2025 • Graduating May 2029`).
   * Click **Edit Profile**, make a live edit, and save to demonstrate instant persistence.
3. **Academics & Dynamic University GPA Calculation (90 seconds):**
   * Navigate to **Academics**.
   * Click **Upload Marksheet** on Semester 1.
   * Input subjects: *Data Structures* (4 Credits, `A+`), *Discrete Math* (4 Credits, `O`), *Computer Networks* (3 Credits, `A`).
   * Click **Submit Marksheet**. Show that the system automatically calculates:
     $$\text{SGPA} = \frac{4\times 9 + 4\times 10 + 3\times 8}{11} = 9.09$$
   * Demonstrate **Delete Semester Marks** — show that deleting a semester automatically recalculates cumulative CGPA across all remaining terms.
   * Demonstrate **Download Report** — opens browser print dialog formatted as an official academic transcript.
4. **Dashboard & Visual Analytics (45 seconds):**
   * Return to **Dashboard**.
   * Point out the updated KPI stat cards (Current CGPA, Certificates, Projects Built).
   * Showcase the **GPA Trend by Semester** chart: calibrated 180px height bars, blue-to-indigo gradient styling, and real-time numeric badges hovering over each semester.
5. **Certificates Vault & Cloud Storage (45 seconds):**
   * Navigate to **Certificates**.
   * Click **Add Certificate** and upload a PDF or image document (e.g. AWS or Coursera credential).
   * Demonstrate the **View** and **Download** actions and the permanent red **Delete** button.
6. **Unified Cross-Entity Search (30 seconds):**
   * In the top search bar, type a keyword (e.g., `React` or `Engineering`).
   * Show that it simultaneously searches across Certificates, Projects, Achievements, and Hackathons.
7. **Security & Diagnostics Summary (15 seconds):**
   * Click the bottom-right **Backend Health** badge to reveal live green status checks for database tables, storage, and authentication.

---

## 13. Examiner Viva Voce Defense (Expected Questions & Answers)

### Q1: What makes Vestigia different from standard student portfolio websites?
**Answer:** Traditional portfolio sites are static HTML/React templates with hardcoded data. Vestigia is an integrated academic ERP and verifiable career database. It implements dynamic university-grade weighted GPA algorithms, kernel-level Row Level Security, private cloud document vaulting, and automatic mathematical re-weighting when records are added or deleted.

### Q2: How does Row Level Security (RLS) protect student data in Supabase?
**Answer:** In standard architectures, access control is handled solely by backend application code, which is prone to injection or bypass bugs. In Vestigia, Row Level Security is enforced by the PostgreSQL database kernel itself. Every query automatically evaluates `auth.uid() = user_id`. Even if an attacker attempts direct REST or GraphQL queries against our endpoint, the database will return zero rows for any records not owned by the authenticated student's JWT identity.

### Q3: Why did you choose PostgreSQL over a NoSQL database like MongoDB?
**Answer:** Academic records require strict relational integrity and ACID compliance:
* A semester must reference an existing valid profile (`REFERENCES public.profiles(id) ON DELETE CASCADE`).
* Course data requires strict validation constraints (`CHECK (semester BETWEEN 1 AND 8)`, `CHECK (file_size_bytes <= 2097152)`).
* Complex aggregation queries (such as cumulative CGPA curves across multiple semesters and multi-table searches) execute with higher performance in PostgreSQL using relational indexing and GIN arrays.

### Q4: How is the GPA and CGPA calculated?
**Answer:** We implement the standard university 10-point scale ($O=10, A+=9, A=8, B+=7, B=6, C=5, F/RA=0$). The Semester GPA is the sum of products of course credits and grade points divided by total semester credits:
$$\text{SGPA} = \frac{\sum (C_i \times GP_i)}{\sum C_i}$$
Cumulative CGPA is calculated globally across all completed semesters by summing all credit-weighted points and dividing by total cumulative credits.

### Q5: How does your system handle offline states or Edge Function downtime?
**Answer:** Vestigia employs a **Dual-Layer Resilience Pattern**. When saving marks or loading metrics, the frontend library attempts to call the serverless Edge Function. If the function is unreachable or cold-starting, the client gracefully falls back to direct PostgreSQL client queries, calculating GPA locally and upserting directly. The user interface remains functional without disruption.

### Q6: How are certificate files secured against unauthorized access?
**Answer:** The `certificates` bucket is configured with `public = false`. Files are stored in user-isolated paths (`<user_id>/<timestamp>-<filename>`). Storage policies on `storage.objects` verify that the first folder segment matches `auth.uid()`. Unauthenticated users or other students cannot download or view documents without passing database kernel authorization.

---

## 14. Future Engineering Roadmap

1. **Automated Marksheet OCR Engine:** Integrate Google Gemini Vision API to parse uploaded marksheets (PDF/Images) and automatically extract course codes, credits, and grades into the subject grid without manual typing.
2. **Blockchain Credential Verification:** Issue verifiable digital credentials using ERC-721 Soulbound Tokens or W3C Verifiable Credentials for tamper-proof certificate validation.
3. **Automated Resume Synthesis:** Generate customized, ATS-friendly one-page resumes (PDF/LaTeX) from student projects, academic GPA, and hackathons with a single click.
4. **Placement Drive Analytics:** Provide institutional dashboards for college placement cells to filter students based on verified CGPA, tech stacks, and certified skillsets.

---
*Vestigia — Built with engineering rigor for Academic & Technical Portfolio Management.*
