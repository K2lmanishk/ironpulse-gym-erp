# IronPulse — Complete Gym ERP Management System

A modern, full-stack, multi-branch **Gym ERP Management System** with real database persistence, JWT authentication, Role-Based Access Control (7 roles, 34 permissions), GST invoicing (INR ₹), QR code attendance & member ID cards, workout & diet planning, equipment depreciation, supplement inventory POS, staff payroll, P&L analytics, and a member self-service portal.

## Tech Stack

- **Backend**: Node.js, Express, TypeScript, Zod validation, JWT, bcryptjs, Swagger/OpenAPI 3.0 (`/api/docs`)
- **Database & ORM**: Prisma ORM with SQLite (`dev.db`) — normalized across **38 relational models** (easy to swap `provider` to `sqlserver` or `postgresql` in `server/prisma/schema.prisma`)
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS (Dark Charcoal/Black + Red Accent, Light Mode toggleable), Recharts, Lucide Icons, `qrcode.react`, SheetJS (`xlsx`)

## Quick Start

### 1. Run in Development
```bash
# Terminal 1 — Start API server (http://localhost:5000)
npm run dev:server

# Terminal 2 — Start React Vite frontend (http://localhost:5173)
npm run dev:client
```

### 2. Build & Run in Production (Single Server)
```bash
npm run build
npm run start
# Open http://localhost:5000 (serves both API + built SPA)
# Swagger API Docs: http://localhost:5000/api/docs
```

### 3. Reset & Re-Seed Demo Database
```bash
npm --prefix server run db:reset
```

## Demo Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `admin@ironpulse.in` | `Admin@123` |
| **Gym Owner** | `owner@ironpulse.in` | `Admin@123` |
| **Branch Manager** | `manager@ironpulse.in` | `Admin@123` |
| **Receptionist** | `reception@ironpulse.in` | `Admin@123` |
| **Personal Trainer** | `trainer@ironpulse.in` | `Admin@123` |
| **Accountant** | `accountant@ironpulse.in` | `Admin@123` |
| **Member Portal** | `member@ironpulse.in` | `Member@123` |

Public Online Registration is also available at `/register`.

## Architecture & Module Map

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the complete module, RBAC, and database architecture overview.
