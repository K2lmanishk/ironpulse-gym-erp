# IronPulse Gym ERP — System Architecture

## 1. High-Level Architecture

```
React 18 + Vite + Tailwind CSS + Recharts (client/)
        │  REST/JSON + JWT Bearer Token (/api/*)
        ▼
Express + TypeScript + Zod + RBAC Middleware (server/src/)
        │  OpenAPI 3.0 Docs at /api/docs
        ▼
Prisma ORM (38 normalized models) ──► SQLite (dev.db) / Switchable to SQL Server or PostgreSQL
```

> **Note on SQL Server / ASP.NET Core Migration:** Because .NET SDK and Microsoft SQL Server were not installed in the target environment, this verified production build runs on Node.js + TypeScript + Prisma + SQLite so every module compiles and executes end-to-end. The schema (`server/prisma/schema.prisma`) uses portable types with explicit foreign keys, unique constraints, indexes, `createdAt`/`updatedAt` timestamps, and soft deletes (`deletedAt`), making migration to `sqlserver` or `postgresql` a one-line `provider` change plus `prisma migrate`.

## 2. Database Schema Domains (38 Models)

- **Multi-Branch & Config**: `Branch`, `SystemSetting`
- **Auth, RBAC & Audit**: `User`, `Role`, `Permission`, `RolePermission`, `AuditLog`
- **Members & Progress**: `Member`, `MemberDocument`, `BodyMeasurement`, `ProgressPhoto`
- **Memberships**: `MembershipPlan`, `Membership`, `MembershipHistory`
- **Attendance**: `Attendance` (QR, Manual, Biometric webhook, duplicate prevention, expired/frozen denial)
- **Finance & Billing**: `Payment`, `Invoice` (CGST/SGST split), `Refund`, `Coupon`
- **Trainers & PT**: `Trainer`, `TrainerAssignment`, `PersonalTrainingSession`
- **Workouts**: `Exercise`, `WorkoutPlan`, `WorkoutDetail`, `WorkoutLog` (auto PR detection)
- **Diet & Nutrition**: `FoodItem`, `DietPlan`, `DietDetail`, `WaterIntakeLog`
- **Equipment**: `Equipment` (straight-line depreciation), `EquipmentMaintenance`
- **Inventory & POS**: `Supplier`, `Product`, `Inventory`, `Purchase`, `Sale`
- **Staff & HR**: `Employee`, `StaffAttendance`, `Salary` (auto-creates `Expense` on payout), `LeaveRequest`
- **Expenses**: `Expense`
- **Classes**: `GymClass`, `ClassBooking` (auto-waitlist & auto-promotion on cancel)
- **Engagement**: `Notification`, `NotificationTemplate`, `Feedback`

## 3. REST API Modules

| Prefix | Module |
| :--- | :--- |
| `/api/health` | Health check |
| `/api/docs` | Swagger / OpenAPI 3.0 interactive documentation |
| `/api/auth` | Login, public online registration, `/me`, change password |
| `/api/dashboard` | Real-time KPIs, 6-month revenue/expense chart, growth, attendance analytics, trainer leaderboard |
| `/api/branches` | Multi-branch CRUD + comparative metrics |
| `/api/members` | CRUD, search/filter/sort/paginate, CSV export, QR code, photo/doc uploads, body measurements/BMI |
| `/api/memberships` | Plans CRUD, enroll, freeze/unfreeze, extend, renew, upgrade/downgrade, transfer, cancel/refund, expiry sync |
| `/api/attendance` | QR/manual/biometric check-in & check-out, duplicate protection, active floor, peak hours |
| `/api/finance` | Payments, partial/installments, GST invoices, refunds, coupons, reconciliation |
| `/api/trainers` | Trainers CRUD, member assignments, PT sessions, commissions |
| `/api/workouts` | Exercise library, workout plans, weekly schedules, workout logs & PR detection |
| `/api/diets` | Food library, diet plans, meal schedules, macros, water intake logs |
| `/api/equipment` | Assets CRUD, maintenance logs, warranty tracking, straight-line depreciation |
| `/api/inventory` | Products, suppliers, purchases (stock-in), sales (stock-out), low-stock & expiry alerts |
| `/api/staff` | Employees, attendance, payroll/salaries, leave requests |
| `/api/expenses` | Expense CRUD, category breakdown, P&L calculation |
| `/api/classes` | Group classes, bookings, capacity & waitlist |
| `/api/engagement` | Notifications, templates, auto-reminders, announcements, feedback, referrals |
| `/api/reports` | 9 report types with date filtering & CSV export (plus Excel `.xlsx` & PDF print in UI) |
| `/api/settings` | Config key-values, users, RBAC roles, audit logs, full JSON backup export |
| `/api/portal` | Member self-service portal payload |

## 4. Security Features

- Password hashing with `bcryptjs` (salt rounds: 10)
- Signed JWT authentication (`12h` expiry) with server-side active/soft-delete verification on every request
- Fine-grained permission-based RBAC middleware (`requirePermission`) across all protected endpoints
- Strict request body validation with `zod`
- Security headers via `helmet`, CORS origin restriction, and rate limiting on `/api/auth`
- Complete audit trail logging for login, CRUD, freezes, refunds, exports, and backups
- Environment configuration via `server/.env` (see `.env.example`)
