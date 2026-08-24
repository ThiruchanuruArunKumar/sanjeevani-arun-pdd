# Sanjeevani AI — Unified Full-Stack Clinical Healthcare Platform

Sanjeevani AI is a production-style, role-based healthcare platform linking Patients, Doctors, and Hospital Administrators. The database serves as the single source of truth for all workflows.

---

## 🛠️ Tech Stack
- **Backend**: Node.js, Express.js, PostgreSQL (via Supabase Direct Connection String)
- **Frontend**: React (Vite), Tailwind CSS, React Router, Axios, Lucide Icons

---

## 📂 Project Structure
- `/backend`: Core Express API endpoints, JWT security, authorization middleware, schema verification, and database seeds.
- `/frontend`: Responsive SPA client featuring individual patient, doctor, and administrator dashboards.

---

## 🚀 Setup Instructions

### 1. Database Configuration (Supabase)
1. Set up a Supabase project or any PostgreSQL instance.
2. In `/backend`, copy `.env.example` to `.env` (already initialized with placeholders):
   ```bash
   cp backend/.env.example backend/.env
   ```
3. Update `DATABASE_URL` with your Supabase direct connection string (Port 6543 pooler string is recommended for serverless hosts).
   - E.g., `postgresql://postgres.xxxx:your-password@aws-0-us-east-1.pooler.supabase.com:6543/postgres`

### 2. Start the Backend Server
On startup, the backend automatically runs SQL queries to construct all tables and constraints (if missing) and seeds the initial credentials.
```bash
cd backend
npm install
npm start
```

### 3. Start the Frontend Client
```bash
cd frontend
npm install
npm run dev
```

---

## 🔑 Development Test Credentials
All default seeded accounts use the password: **`password123`**

- **Hospital Administrator**: `admin@sanjeevani.com`
- **Doctors**:
  - General Medicine: `d1@sanjeevani.com`
  - Cardiology: `d2@sanjeevani.com`
  - Neurology: `d3@sanjeevani.com`
  - Orthopedics: `d4@sanjeevani.com`
- **Patients**:
  - `p1@sanjeevani.com` (SAN-PAT-000001)
  - `p2@sanjeevani.com` (SAN-PAT-000002)
  - `p3@sanjeevani.com` (SAN-PAT-000003)

---

## 🔒 Crucial Business Logic & Rules Enforced
1. **Access Isolation**: Doctors are strictly locked to view and treat cases assigned to them that match their medical department.
2. **Account Onboarding**: Registrations require manual Hospital Administrator validation. Pending or suspended users are blocked from logging in.
3. **Family Linkage & Consent**: Connection link acceptance does not automatically share records. Patients explicitly toggle sharing for prescriptions or visit histories.
4. **Prescription Audits**: Doctors draft medications, but they are flagged as `PENDING_ADMIN_APPROVAL` until approved by the Hospital Administrator.
5. **Real Database Metrics**: Analytical aggregate scores (satisfaction ratings, case count lists) are computed dynamically from SQL joins and counts. No numbers are hardcoded.
