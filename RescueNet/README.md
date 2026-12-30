# RescueNet – Disaster Relief Management System

RescueNet is a full-stack disaster relief management platform built with **React.js (Vite)**, **Node.js (Express + Socket.IO)**, **Python (FastAPI + scikit-learn)**, and **MongoDB** (configured for local MongoDB Compass at `mongodb://127.0.0.1:27017/rescuenet_platform`), styled with a clean **white background** interface.

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS (White Background Theme), React Router, Leaflet & OpenStreetMap (`react-leaflet`), Recharts, Lucide React, React Toastify, Socket.IO Client
- **Backend API:** Node.js, Express.js, Socket.IO, JWT, bcryptjs, Multer
- **Python AI & Analytics API:** Python FastAPI, Uvicorn, scikit-learn (TF-IDF request triage, volunteer match scoring, demand & shelter occupancy analytics)
- **Database:** MongoDB (`mongodb://127.0.0.1:27017/rescuenet_platform` — viewable in MongoDB Compass)

## Project Structure

```
RescueNet/
├── client/               # React + Vite frontend (port 5173)
│   └── src/
│       ├── components/   # DisasterMap, Modals, StatusBadge, NotificationBell
│       ├── context/      # AuthContext, SocketContext, LanguageContext
│       ├── dashboards/   # User (Citizen), Volunteer, NGO, Admin Dashboards
│       ├── layouts/      # White-theme DashboardLayout
│       └── pages/        # LandingPage, LoginPage, RegisterPage
├── python-api/           # Python FastAPI service (port 8000)
│   ├── main.py
│   └── requirements.txt
├── server/               # Node.js + Express + Mongoose API (port 5000)
│   ├── config/           # MongoDB Compass connection
│   ├── controllers/      # Auth, SOS, AidRequest, RescueTask, MissingPerson, Python bridge
│   ├── models/           # Mongoose schemas
│   ├── routes/           # REST API routes
│   └── utils/            # Seeder, notifications, Python API client
└── start-all.ps1         # Convenience script to start Python, Node, and React together
```

## Setup & Running Locally

### 1. MongoDB Compass
Ensure local MongoDB Server is running on `127.0.0.1:27017` and connect **MongoDB Compass** to:
`mongodb://127.0.0.1:27017/rescuenet_platform`

### 2. Python FastAPI Service (Port 8000)
```powershell
cd RescueNet\python-api
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### 3. Node.js Backend (Port 5000)
```powershell
cd RescueNet\server
npm install
npm run dev
```

### 4. React Frontend (Port 5173)
```powershell
cd RescueNet\client
npm install
npm run dev
```

Or run `.\start-all.ps1` from inside `RescueNet\`.

## Demo Accounts (Pre-seeded in MongoDB)

| Role | Email | Password |
| :--- | :--- | :--- |
| **User (Citizen)** | `citizen@rescuenet.org` | `password123` |
| **NGO** | `ngo@rescuenet.org` | `password123` |
| **Volunteer** | `volunteer@rescuenet.org` | `password123` |
| **Administrator** | `admin@rescuenet.org` | `password123` |

## Key Workflows

- **User Portal:** Request **Food**, **Clothing**, **Shelter**, **Medicine**, **Water**, or **Emergency Kits** with interactive **Map Pin Selection** and target selection (**NGO**, **Volunteer**, or **Both**); send **Emergency SOS**; find **Nearby Shelters on Map**; report and search **Missing Persons**.
- **NGO Portal:** View all User requirements on the **Live Relief Map** and table with Python AI priority scores; **Help Users Directly** or **Allocate Work to Volunteers** using Python AI volunteer match recommendations; track volunteer work progress, campaigns, donations, and missing persons.
- **Volunteer Portal:** Separate tabs for **NGO-Allocated Work** (Accept/Reject/Update Progress) and **Help Users Directly (Independent Work)** so NGO tasks and independent user assistance stay cleanly separated, plus **Live Relief Map** and **Missing Persons** sighting updates.
