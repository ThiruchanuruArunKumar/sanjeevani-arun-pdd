# Sanjeevani Healthcare Platform — Technical Architecture & Tech Stack Documentation

## Executive Overview
**Sanjeevani Healthcare Platform** is a full-stack, multi-platform healthcare management solution designed for patients, doctors, and hospital administrators. It features a scalable RESTful backend service, a responsive modern web dashboard, a cross-platform mobile application, and a cloud-hosted PostgreSQL database.

---

## Technical Stack Overview

```
                      +---------------------------------------+
                      |         Sanjeevani Ecosystem          |
                      +---------------------------------------+
                                          |
        +---------------------------------+---------------------------------+
        |                                 |                                 |
+---------------+                 +---------------+                 +---------------+
|   Web Client  |                 | Mobile Client |                 |  Backend API  |
|  React + Vite |                 |  Flutter/Dart |                 | Node/Express  |
+---------------+                 +---------------+                 +---------------+
        |                                 |                                 |
        +---------------------------------+---------------------------------+
                                          |
                                          v
                               +---------------------+
                               | PostgreSQL Database |
                               |      (Supabase)     |
                               +---------------------+
```

---

## System Components & Dependencies

### 1. Backend REST API (`/backend`)
The core backend service provides secure REST API endpoints handling authentication, appointments, medical records, department management, family member management, and administrative triage.

* **Runtime**: Node.js (`>= 18.x`)
* **Framework**: Express.js (`v4.19.2`)
* **Database Driver**: `pg` (PostgreSQL Client `v8.11.5`)
* **Security & Auth**:
  * `jsonwebtoken` (`v9.0.2`) — JWT-based stateless authentication
  * `bcryptjs` (`v2.4.3`) — Secure password hashing
* **Middleware & Tools**:
  * `cors` (`v2.8.5`) — Cross-Origin Resource Sharing handling
  * `dotenv` (`v16.4.5`) — Environment variable management
  * `nodemon` (`v3.1.0`) — Live-reloading in development
* **Hosting / Infrastructure**: Configured for automated deployment via Render (`render.yaml`).

---

### 2. Web Frontend Application (`/frontend`)
The web portal serves patients, doctors, and administrators with role-tailored dashboards and medical record interfaces.

* **UI Framework**: React 19 (`v19.2.8`)
* **Build Tooling & Bundler**: Vite (`v8.2.0`)
* **Routing**: React Router DOM (`v7.18.2`)
* **API Client**: Axios (`v1.19.0`)
* **Styling & UI**:
  * Tailwind CSS (`v3.4.19`) with PostCSS (`v8.5.26`) & Autoprefixer (`v10.5.4`)
  * Lucide React (`v1.33.0`) — Modern iconography library
* **Code Quality**: Oxlint (`v1.75.0`) & TypeScript declaration definitions (`@types/react`, `@types/react-dom`).

---

### 3. Mobile Application (`/sanjeevani_mobile`)
A native-performance cross-platform mobile application supporting Android, iOS, Windows, macOS, and Linux.

* **Framework**: Flutter SDK (`Dart ^3.11.5`)
* **State Management**: Provider Pattern (`provider ^6.1.1`)
* **Networking**: `http` (`v1.2.0`)
* **Local Persistence**: `shared_preferences` (`v2.2.2`) — JWT token storage & session handling
* **Formatting & Utilities**: `intl` (`v0.19.0`) — Date, time, and currency formatting
* **Design Guidelines**: Material 3 & Cupertino (iOS) UI component specs

---

### 4. Database Engine & Persistence Layer
* **Database Engine**: PostgreSQL 15+
* **Cloud Database Provider**: Supabase (Transaction Pooler on AWS)
* **Features Used**: Relational tables, Foreign Key constraints, Auto-increment IDs, TIMESTAMP tracking, and JSON payload handling.

---

## Deployment Architecture

| Layer | Service / Hosting | Configuration / Manifest |
| :--- | :--- | :--- |
| **Backend API** | Render Cloud Web Service | `backend/render.yaml` |
| **Database** | Supabase PostgreSQL | Remote Cloud Connection String |
| **Frontend Web** | Vercel / Netlify / Render Static | Single Page App (SPA) Build (`dist/`) |
| **Mobile App** | APK / IPA / Desktop Binary | `sanjeevani_mobile/pubspec.yaml` |

---

## Directory Structure Summary

```
sanjeevani-arun-pdd/
├── backend/                  # Express REST API
│   ├── controllers/          # Business logic & Route handlers
│   ├── middleware/           # Auth and validation middleware
│   ├── routes/               # API endpoints (/auth, /appointments, /records)
│   ├── utils/                # DB connection & table initialization
│   ├── server.js             # Entry point
│   ├── render.yaml           # Deployment manifest
│   └── package.json          # Node dependencies
├── frontend/                 # React 19 SPA
│   ├── src/
│   │   ├── components/       # Reusable UI widgets
│   │   ├── pages/            # Admin, Doctor, Patient Dashboards
│   │   ├── services/         # Axios API service integrations
│   │   └── App.jsx           # Main App Router
│   ├── package.json          # Web dependencies
│   └── vite.config.js        # Vite configuration
├── sanjeevani_mobile/        # Flutter Mobile App
│   ├── lib/
│   │   ├── models/           # Data transfer models
│   │   ├── providers/        # State management classes
│   │   ├── screens/          # App views (Auth, Doctor, Patient, Admin)
│   │   ├── services/         # REST API service layers
│   │   └── main.dart         # Flutter entry point
│   └── pubspec.yaml          # Flutter dependencies & assets
└── TECH_STACK.md             # Architecture & Tech Stack Spec
```
