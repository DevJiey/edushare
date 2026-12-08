# EduShare: BSIT Peer-Reviewed Learning Repository

> **A Cross-Batch Supplementary Resource Platform Aligned with UN SDG 4 (Inclusive & Equitable Quality Education)**  
> Built for **Bachelor of Science in Information Technology (BSIT)** Students & Faculty at **Bestlink College of the Philippines (BCP)** — *TEC101 Project*.

---

## 1. Executive Summary & Problem Framing

**EduShare** is a centralized, mobile-first web learning repository designed to complement (not replace) the official BCP Learning Management System (LMS). While the LMS serves as the official semester-locked hub for weekly compliance modules, **EduShare** acts as a persistent, cross-batch collaborative knowledge base where simplified reviewers, cheatsheets, lab guides, and code templates remain accessible across sections and year levels — verified by BSIT instructors and ranked by peers.

### Core Problems Addressed
- **Fragmented & Non-Aligned Online Materials:** Generic tutorials rarely match the exact pacing, tech stack, or assessment structure of BCP BSIT subjects.
- **Loss of Cross-Batch Knowledge:** Student-authored reviewers and debugging guides vanish inside private group chats or expire once an LMS course shell closes.
- **Financial & Mobile Data Barriers:** Many students rely on limited mobile data and cannot afford paid textbooks or commercial coding subscriptions.
- **Unverified Accuracy of Peer Notes:** Without faculty validation or peer rating, students risk studying outdated syntax or flawed code examples.

---

## 2. Scope, Delimitation & Defense Strategy (Version 1.0)

| Potential Vulnerability | System & Policy Mitigation | Defense Rationale |
| :--- | :--- | :--- |
| **Cross-School Verification** | Registration restricted to BCP BSIT students via Student Number + Enrollment/ID proof upload reviewed by Admin. | Avoids third-party registrar API dependencies while keeping the PostgreSQL schema modular. |
| **Copyright & IP Infringement** | Mandatory Originality / OER certification checkbox prior to upload, plus one-click Copyright Flagging and Admin Takedown. | Restricts content strictly to student/faculty-authored guides and Open Educational Resources (OER). |
| **Information Accuracy** | Pre-publication Admin moderation queue, peer upvote ranking, and exclusive *Verified by Instructor* badge. | Directly satisfies UN SDG 4 quality standards by distinguishing faculty-reviewed guides. |
| **Offline Study Access** | Direct single-click download of lightweight PDFs/DOCX/ZIPs alongside in-browser previewing; requires internet for browsing/uploading. | Lets students on limited mobile data save files once and study offline anytime without complex sync bugs. |
| **Cold-Start Empty Repository** | Pre-seeded with 22 BCP BSIT subjects (1st–4th Year), 20 IT topic tags, and 18 readable BSIT PDF study reviewers. | Ensures immediate academic utility upon launch and pilot testing. |

---

## 3. Technology Stack (PERN Architecture)

| Layer | Technologies & Libraries | Responsibilities |
| :--- | :--- | :--- |
| **Database** | PostgreSQL 18 + Prisma ORM (v6) | 3NF relational schema (`users`, `subjects`, `resources`, `tags`, `resource_tags`, `upvotes`, `reports`) with composite primary keys and indexed search. |
| **Backend API** | Node.js + Express.js + `bcryptjs` + `jsonwebtoken` + `multer` | RESTful API (`/api/auth`, `/api/resources`, `/api/subjects`, `/api/tags`, `/api/admin`), JWT auth, RBAC middleware, password hashing, and 15 MB PDF/DOCX/ZIP validation. |
| **File Storage** | Local Structured Uploads (`uploads/proofs/`, `uploads/resources/`) | Stores sanitized registration proofs and study materials with `Content-Disposition: attachment` offline download headers. |
| **Frontend SPA** | React + Vite + Tailwind CSS + Axios + React Router + Lucide Icons | Responsive desktop sidebar + mobile-first bottom navigation bar with route-aware center `+` action button and role-specific portals. |

---

## 4. User Roles & Portals (RBAC)

1. **BSIT Student (`/student/*`)**
   - Registers with BCP Student Number and enrollment/ID proof (starts in `pending` status; uploads & upvotes locked until Admin approval).
   - **Resource Library (`/student/library`):** Hybrid search & filter by keyword, Year Level, BCP Subject, IT Topic Tag (cross-subject), and *Verified Only* toggle; single-click offline download, in-browser preview, peer upvote, and content flagging.
   - **My Submissions (`/student/submissions`):** Upload materials (enters Admin `pending` queue) and track approval status.
   - **BSIT Curriculum (`/student/curriculum`):** Browse 1st–4th Year subjects and IT topic tags.
   - **Account Settings (`/student/account`):** Update personal profile (name, year level) and securely change password.
2. **BSIT Instructor — Faculty Verifier (`/instructor/*`)**
   - **Faculty Verification Dashboard (`/instructor/dashboard`):** Dedicated queue of approved student guides awaiting faculty endorsement, one-click *Grant / Revoke Verified by Instructor* badge, and **Direct-Publish** bypass (publishes immediately as verified without moderation delay).
3. **Administrator / Moderator (`/admin/*`)**
   - **Analytics & Reports (`/admin/analytics`):** UN SDG 4 impact metrics (verified users, faculty-verified rate %, offline downloads, peer upvotes, year-level coverage, top downloaded resources), flagged report resolution with one-click resource takedown, and master BCP Subject / IT Tag management.
   - **Account Approvals (`/admin/users`):** Inspect uploaded BCP enrollment proofs and approve/reject pending students.
   - **Moderation Queue (`/admin/moderation`):** Inspect, approve, reject, or permanently remove pending student uploads.
   - **Public Library (`/admin/library`):** Browse and direct-publish into the live library.

---

## 5. Database Schema (3NF PostgreSQL)

- **`users`**: `id (UUID PK)`, `student_no (UNIQUE)`, `full_name`, `email (UNIQUE)`, `password_hash`, `role (student|instructor|admin)`, `year_level`, `proof_image_url`, `status (pending|active|rejected)`, `created_at`
- **`subjects`**: `id (SERIAL PK)`, `course_code (UNIQUE)`, `subject_name`, `year_level (1-4)`, `semester (1-2)`
- **`resources`**: `id (UUID PK)`, `uploader_id (FK)`, `subject_id (FK)`, `title`, `description`, `resource_type`, `file_url`, `is_verified_instructor`, `verified_by (FK Nullable)`, `status (pending|approved|rejected)`, `download_count`, `created_at`
- **`tags`**: `id (SERIAL PK)`, `tag_name (UNIQUE)`
- **`resource_tags`**: Composite PK `(resource_id, tag_id)` — supports Hybrid Resource Mapping
- **`upvotes`**: Composite PK `(user_id, resource_id)` — enforces duplicate-upvote prevention at the database layer
- **`reports`**: `id (UUID PK)`, `resource_id (FK)`, `reporter_id (FK)`, `reason (copyright|inaccurate|spam)`, `details`, `status (open|resolved|dismissed)`, `created_at`

---

## 6. REST API Endpoints Summary

| Module | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Public | Register BCP student with enrollment/ID proof upload |
| **Auth** | `POST /api/auth/login` | Public | Authenticate via email or BCP Student Number (returns JWT) |
| **Auth** | `GET /api/auth/me` | Authenticated | Fetch current user profile & live verification status |
| **Auth** | `PATCH /api/auth/profile` | Authenticated | Update full name and BSIT year level |
| **Auth** | `PATCH /api/auth/password` | Authenticated | Change password (verifies current password) |
| **Resources** | `GET /api/resources` | Public / Opt-Auth | Hybrid search & filter (subject, year, tag, verified, sort) |
| **Resources** | `GET /api/resources/mine` | Authenticated | List logged-in user's own submissions |
| **Resources** | `POST /api/resources` | Active User | Upload PDF/DOCX/ZIP (max 15 MB) with copyright check |
| **Resources** | `GET /api/resources/:id/download` | Public | Single-click offline download + atomic `download_count` increment |
| **Resources** | `POST /api/resources/:id/upvote` | Active User | Toggle peer upvote (composite PK prevents duplicates) |
| **Resources** | `PATCH /api/resources/:id/verify` | Instructor | Grant or revoke *Verified by Instructor* badge |
| **Resources** | `POST /api/resources/:id/report` | Active User | Flag resource for copyright, inaccuracy, or spam |
| **Catalog** | `GET /api/subjects`, `POST /api/subjects` | Public / Admin | List or add BCP BSIT curriculum subjects |
| **Catalog** | `GET /api/tags`, `POST /api/tags` | Public / Admin | List or add cross-cutting IT topic tags |
| **Admin** | `GET /api/admin/users`, `PATCH /api/admin/users/:id/status` | Admin | Review proofs and approve/reject student accounts |
| **Admin** | `GET /api/admin/resources`, `PATCH /api/admin/resources/:id/status`, `DELETE /api/admin/resources/:id` | Admin | Moderate pending uploads or take down resources |
| **Admin** | `GET /api/admin/reports`, `PATCH /api/admin/reports/:id/status` | Admin | Resolve/dismiss flagged reports (with optional takedown) |
| **Admin** | `GET /api/admin/stats` | Admin | Retrieve UN SDG 4 platform impact analytics |

---

## 7. Local Setup & Running the Project

### Prerequisites
- **Node.js** v20+ (tested on v24.14)
- **PostgreSQL** v15+ (tested on v18)

### 1. Backend Setup (`edushare-backend`)
```bash
cd edushare-backend
npm install
cp .env.example .env
# Edit .env with your local PostgreSQL DATABASE_URL and JWT_SECRET
npx prisma migrate dev --name init_edushare_3nf
npm run db:seed
npm run dev
```
Backend API runs at `http://localhost:5000`.

### 2. Frontend Setup (`edushare-frontend`)
```bash
cd edushare-frontend
npm install
npm run dev
```
Frontend web app runs at `http://localhost:5173`.

### Production Build Check
```bash
cd edushare-frontend
npm run build
```

---

## 8. Development Roadmap Completed

- **Sprint 1 — Foundation & Auth:** 3NF PostgreSQL schema & Prisma migration, BCP BSIT subject seeding, JWT Auth API, Registration with Proof Upload, RBAC middleware, and Admin Account Approval UI.
- **Sprint 2 — Upload & Moderation:** Resource Upload API (15 MB PDF/DOCX/ZIP + mandatory copyright checkbox), Pending Queue tracking, Instructor direct-publish bypass, and Admin Moderation Queue UI.
- **Sprint 3 — Hybrid Search, Offline Download & Upvotes:** Cross-subject tag/subject/year/verified filtering, composite-PK duplicate-proof Upvote API, and single-click offline download with download counter.
- **Sprint 4 — Quality, Analytics & Pre-Seeding:** Instructor Verification Badge toggle, Flag/Report takedown workflow, UN SDG 4 Admin Impact Analytics, Account Settings, Mobile-First Bottom Navigation, and 18 pre-seeded full-content BSIT PDF reviewers.
