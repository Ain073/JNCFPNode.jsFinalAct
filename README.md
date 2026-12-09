# John Nythan Pidlaoan - CRUD

**Author:** John Nythan Pidlaoan

A modular backend and web application built with **Node.js**, **Express.js**, **MongoDB**, and **Mongoose** following MVC separation of concerns (Module 8: Backend Application Development).

---

## Features
- **Role-Based Authentication (`/api/auth`)** using JWT stored in `httpOnly` cookies:
  - **Admin** (credentials from `.env`): Full CRUD on both **Students** and **Teachers** (including creating Teacher & Student login accounts).
  - **Teacher** (stored in MongoDB with `bcryptjs`-hashed passwords): Full CRUD on **Students**, view-only access to **Teachers**.
  - **Student** (stored in MongoDB with `bcryptjs`-hashed passwords): Logs in to a dedicated **Student Welcome Dashboard** (`/student-dashboard.html`).
- **Student Management (`/api/students`)**: Create, Read, Search/Filter by year level (1–5), Pagination (`page` & `limit`), Update, Delete, and optional photo upload.
- **Teacher Management (`/api/teachers`)**: Create, Read, Search, Pagination (`page` & `limit`), Update, Delete, password hashing, and optional photo upload.
- **Photo Validation (`middleware/photoRules.js`)**: Allows JPG, PNG, and WEBP up to 2MB, with automatic cleanup of old/deleted images.
- **Request Logging & Centralized Error Handling**: Logs every request with response time (`middleware/requestLogger.js`) and handles `CastError`, `ValidationError`, duplicate keys (`11000`), Multer upload errors, and `404`/`500` responses (`middleware/errorHandler.js`).
- **MongoDB Atlas Ready**: Configured through `.env` for seamless local development and online deployment.

---

## Technologies Used
- **Node.js** & **Express.js 5** — server runtime, routing, and middleware
- **MongoDB** (Local / **MongoDB Atlas**) & **Mongoose** — database and schema modeling
- **dotenv** — environment variable management
- **bcryptjs** & **jsonwebtoken** — password hashing and JWT authentication
- **multer** — multipart photo upload handling
- **nodemon** — automatic server reload in development

---

## Project Structure
```text
JNCFP_express/
├── config/
│   └── database.js              # MongoDB / Atlas connection
├── controllers/
│   ├── studentController.js     # Student CRUD logic
│   └── teacherController.js     # Teacher CRUD logic
├── middleware/
│   ├── authMiddleware.js        # JWT cookie & role verification
│   ├── errorHandler.js          # Centralized error handler
│   ├── photoRules.js            # Multer upload rules & file cleanup
│   └── requestLogger.js         # HTTP request logging
├── models/
│   ├── Student.js               # Student Mongoose schema/model
│   └── Teacher.js               # Teacher Mongoose schema/model
├── public/
│   ├── css/style.css
│   ├── images/                  # Uploaded photos (ignored by Git)
│   ├── js/
│   │   ├── login.js
│   │   ├── studentDashboard.js
│   │   ├── students.js
│   │   └── teachers.js
│   ├── index.html               # Students page
│   ├── login.html               # Admin, Teacher & Student Login page
│   ├── student-dashboard.html   # Student Welcome Dashboard
│   └── teachers.html            # Teachers page
├── routes/
│   ├── authRoutes.js            # /api/auth
│   ├── studentRoutes.js         # /api/students
│   └── teacherRoutes.js         # /api/teachers
├── tests/
│   └── api.test.js              # Automated end-to-end API test suite
├── .env.example                 # Template for environment variables
├── .gitignore
├── app.js                       # Main application entry point
├── package.json
└── README.md
```

---

## Installation & Configuration

### Prerequisites
- **Node.js** v18 or higher
- **MongoDB** local service **or** a **MongoDB Atlas** cluster

### Steps
1. Clone the repository and open the folder:
   ```bash
   git clone https://github.com/Ain073/JNCFPNode.jsFinalAct.git
   cd JNCFPNode.jsFinalAct
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create your `.env` file by copying `.env.example`:
   ```env
   PORT=3000
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/StudentDB?retryWrites=true&w=majority
   JWT_SECRET=your_long_random_secret_key
   ADMIN_EMAIL=admin@school.com
   ADMIN_PASSWORD=your_strong_admin_password
   ADMIN_NAME=System Admin
   ```
   > **Security note:** `.env` is listed in `.gitignore` so credentials are never committed to GitHub.
4. Start the server:
   - Production: `npm start`
   - Development (auto-reload): `npm run dev`
5. Open `http://localhost:3000/login.html` in your browser.

---

## API Documentation

All protected endpoints require a valid JWT cookie (set by `POST /api/auth/login`) or `Authorization: Bearer <token>` header.

### Health & Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Check if API is running |
| `POST` | `/api/auth/login` | Public | Log in as Admin, Teacher, or Student (`{ email, password }`) |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Admin, Teacher, Student | Return currently authenticated user (plus student profile) |

### Students (`/api/students`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/students` | Admin, Teacher | List students (supports `?search=`, `?yearLevel=1-5`, `?page=`, `?limit=`) |
| `GET` | `/api/students/:id` | Admin, Teacher | Retrieve one student by ID |
| `POST` | `/api/students` | Admin, Teacher | Create a student (`JSON` or `multipart/form-data` with `photo`) |
| `PUT` | `/api/students/:id` | Admin, Teacher | Update a student |
| `DELETE` | `/api/students/:id` | Admin, Teacher | Delete a student and its uploaded photo |

### Teachers (`/api/teachers`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/teachers` | Admin, Teacher | List teachers (supports `?search=`, `?department=`, `?page=`, `?limit=`) |
| `GET` | `/api/teachers/:id` | Admin, Teacher | Retrieve one teacher by ID |
| `POST` | `/api/teachers` | **Admin only** | Create a teacher account (hashes `password`, optional `photo`) |
| `PUT` | `/api/teachers/:id` | **Admin only** | Update a teacher |
| `DELETE` | `/api/teachers/:id` | **Admin only** | Delete a teacher and its uploaded photo |

### Standard Response Format
- **Collection (`GET`):** `{ "count": 5, "total": 12, "pagination": { "total": 12, "page": 1, "limit": 5, "totalPages": 3, "hasPrev": false, "hasNext": true }, "data": [ ... ] }`
- **Single item (`GET /:id`):** `{ "data": { ... } }`
- **Create / Update / Delete:** `{ "message": "...", "data": { ... } }`
- **Errors (`400`, `401`, `403`, `404`, `409`, `500`):** `{ "message": "..." }`

---

## Database Documentation

### Collection: `students`
| Field | Data Type | Rules | Description |
| --- | --- | --- | --- |
| `_id` | ObjectId | Auto | Unique student identifier |
| `firstName` | String | Required, trimmed | Student first name |
| `middleName` | String | Optional, default `""` | Student middle name |
| `lastName` | String | Required, trimmed | Student last name |
| `name` | String | Computed, trimmed | Full display name |
| `email` | String | Required, unique index, lowercase | Student email address |
| `program` | String | Required, trimmed | Academic program (e.g., BSIT) |
| `yearLevel` | Number | Required, min `1`, max `5` | Current year level |
| `password` | String | Required, `bcryptjs` hash, `select: false` | Hashed student login password |
| `photo` | String | Optional, default `""` | Relative URL to uploaded photo |
| `createdAt` | Date | Auto (`timestamps`) | Creation timestamp |
| `updatedAt` | Date | Auto (`timestamps`) | Last update timestamp |

### Collection: `teachers`
| Field | Data Type | Rules | Description |
| --- | --- | --- | --- |
| `_id` | ObjectId | Auto | Unique teacher identifier |
| `firstName` | String | Required, trimmed | Teacher first name |
| `middleName` | String | Optional, default `""` | Teacher middle name |
| `lastName` | String | Required, trimmed | Teacher last name |
| `name` | String | Computed, trimmed | Full display name |
| `email` | String | Required, unique index, lowercase | Teacher login email |
| `department` | String | Required, trimmed | Academic department |
| `password` | String | Required, `bcryptjs` hash, `select: false` | Hashed login password |
| `photo` | String | Optional, default `""` | Relative URL to uploaded photo |
| `createdAt` | Date | Auto (`timestamps`) | Creation timestamp |
| `updatedAt` | Date | Auto (`timestamps`) | Last update timestamp |

---

## Testing Documentation

Run the automated test suite with:
```bash
npm test
```

| Test ID | Feature | Expected Result | Status |
| --- | --- | --- | --- |
| TC-01 | Health Check (`GET /api/health`) | Returns `200` with API running message | Pass |
| TC-02 | Unauthenticated Access | `/api/students` and `/api/teachers` return `401` | Pass |
| TC-03 | Admin Login | Valid `.env` credentials return `200` and set JWT cookie | Pass |
| TC-04 | Create Teacher + Photo | Admin creates teacher (`201`), password omitted, photo saved | Pass |
| TC-05 | Teacher Login | Created teacher logs in (`200`) with `role: "teacher"` | Pass |
| TC-06 | Role Enforcement | Teacher gets `200` on `GET /api/teachers` and `403` on `POST` | Pass |
| TC-07 | Create Student + Photo | Teacher creates student (`201`, year 1–5) with hashed password & photo | Pass |
| TC-08 | Student Login & Role Guard | Student logs in (`200`), gets profile via `/api/auth/me`, gets `403` on `/api/students` & `/api/teachers` | Pass |
| TC-09 | Search & Get Student by ID | Query params filter students; `GET /:id` returns exact record | Pass |
| TC-10 | Error Handling | Invalid ID (`400`), missing fields (`400`), unknown route (`404`) | Pass |
| TC-11 | Update & Delete Student | Student updated (`200`), deleted (`200`), photo cleaned up | Pass |
| TC-12 | Update & Delete Teacher | Admin updates (`200`) and deletes (`200`) teacher + photo | Pass |
| TC-13 | Logout & Frontend Pages | Logout returns `200`; `login/index/teachers/student-dashboard.html` serve `200` | Pass |
| TC-14 | Pagination (`page` & `limit`) | Multi-page queries return accurate `pagination` metadata (`total`, `page`, `hasPrev`, `hasNext`) | Pass |
