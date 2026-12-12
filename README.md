# Open Educational Content Review Workflow

A full-stack web application that streamlines uploading, reviewing, versioning, and publishing educational resources (PDF, DOC, DOCX) with role-based access control for **Students**, **Faculty**, and **Administrators**.

---

## Problem Statement
In academic institutions, sharing student-created and faculty-created study materials often lacks a structured review process, leading to outdated notes, unverified content, and no version tracking.

## Project Objectives
- Provide a centralized platform for submitting educational notes and documents.
- Enforce a faculty review workflow (`pending` → `changes_requested` / `approved` / `rejected`).
- Maintain complete version history for revised submissions.
- Publish only faculty-approved resources to the student library.
- Give administrators real-time visibility into users, resources, and system activity.

---

## Features & Roles

### Student
- Register and log in securely (JWT + bcrypt).
- Upload educational resources (`.pdf`, `.doc`, `.docx`, max 10 MB).
- Track review status and read faculty feedback.
- Upload revised versions when changes are requested.
- Search and download published resources.

### Faculty
- View all submitted resources with status filters (`All`, `Pending`, `Approved`, `Changes Requested`, `Rejected`) and search.
- Preview/download uploaded files and inspect version history.
- Approve, reject, or request changes with feedback comments.
- Publish or unpublish approved resources.

### Admin
- View live MongoDB statistics (students, faculty, resources, reviews, published).
- Manage student and faculty accounts (search, activate/deactivate, add faculty).
- Monitor all resources and version histories.
- View recent system activity logs.

---

## Technology Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose ODM
- **Authentication:** `bcryptjs` & `jsonwebtoken` (JWT)
- **File Uploads:** `multer`

---

## Folder Structure
```text
Educational Review/
├── backend/
│   ├── config/db.js
│   ├── controllers/ (authController.js, resourceController.js, reviewController.js, adminController.js)
│   ├── middleware/  (authMiddleware.js, roleMiddleware.js, uploadMiddleware.js)
│   ├── models/      (User.js, Resource.js, Version.js, Review.js)
│   ├── routes/      (authRoutes.js, resourceRoutes.js, reviewRoutes.js, adminRoutes.js)
│   ├── uploads/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── css/style.css
│   ├── js/          (api.js, auth.js, dashboard.js, admin.js, search.js)
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   └── admin.html
├── .gitignore
└── README.md
```

---

## Setup & Installation

### 1. Prerequisites
- Node.js (LTS)
- MongoDB Community Server (running on `localhost:27017`)

### 2. Backend Setup
```bash
cd backend
npm install
```
Create `backend/.env` based on `backend/.env.example`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/educational_workflow
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=1d
```

### 3. Run the Application
Start the backend:
```bash
cd backend
npm run dev
```
Start the frontend (in a new terminal):
```bash
cd frontend
python -m http.server 3000
```
Open `http://localhost:3000/login.html` in your browser.

---

## API Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/api/health` | Public | Backend health check |
| `POST` | `/api/auth/register` | Public | Register Student or Faculty |
| `POST` | `/api/auth/login` | Public | Login and receive JWT |
| `POST` | `/api/resources/upload` | Student | Upload a new resource (v1) |
| `GET` | `/api/resources/my` | Student | View own uploaded resources |
| `POST` | `/api/resources/:id/versions` | Owner Student | Upload revised version |
| `GET` | `/api/resources/:id/versions` | Owner/Faculty/Admin | View version history |
| `GET` | `/api/resources` | Faculty/Admin | List/filter all resources |
| `PATCH` | `/api/resources/:id/publish` | Faculty/Admin | Publish/unpublish approved resource |
| `GET` | `/api/resources/published` | Public | Search published library |
| `POST` | `/api/reviews/:resourceId` | Faculty/Admin | Submit review & feedback |
| `GET` | `/api/reviews/:resourceId` | Owner/Faculty/Admin | View review feedback |
| `GET` | `/api/admin/stats` | Admin | Dashboard statistics |
| `GET` | `/api/admin/users` | Admin | List/search students & faculty |
| `PATCH` | `/api/admin/users/:id/toggle-active` | Admin | Activate/deactivate account |
| `POST` | `/api/admin/faculty` | Admin | Create faculty account |
| `GET` | `/api/admin/resources` | Admin | Monitor all resources |
| `GET` | `/api/admin/activities` | Admin | Recent system activities |

---

## Project Screenshots

### Login Page
![Login Page](screenshots/login.png)
*Secure login page with role-based redirection for Students, Faculty, and Administrators.*

### Published Educational Resources Library
![Published Library](screenshots/published-library.png)
*Public library where students can search and download faculty-approved educational resources.*

### Student Dashboard
![Student Dashboard](screenshots/student-dashboard.png)
*Students can view their uploaded resources, track review status, read faculty feedback, and upload revised versions.*

### Resource Upload
![Resource Upload](screenshots/resource-upload.png)
*Form for students to upload PDF, DOC, or DOCX study materials with title, subject, and keywords.*

### Faculty Dashboard
![Faculty Dashboard](screenshots/faculty-dashboard.png)
*Faculty members can filter submissions by status, search resources, preview/download files, and publish approved content.*

### Faculty Review Modal
![Faculty Review](screenshots/faculty-review.png)
*Faculty can approve, reject, or request changes with feedback comments.*

### Resource Version History
![Version History](screenshots/version-history.png)
*Complete version history tracking every revision uploaded by the author.*

### Admin Dashboard
![Admin Dashboard](screenshots/admin-dashboard.png)
*Administrators can view live MongoDB statistics, manage student and faculty accounts, monitor resources, and track system activities.*

## Future Enhancements
- Email notifications for review decisions.
- Admin audit log export (CSV/PDF).
- Rich in-browser PDF annotation tools.
