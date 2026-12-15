# ⛳ Golf Impact

> Track Performance • Win Rewards • Support Charity

A premium full-stack web application where golfers track their scores, participate in monthly prize draws, and donate to charities they love.


---

## 🚀 Quick Start

Use Node.js 22.12 or newer. From the project root, run `npm ci --prefix backend` and `npm ci --prefix frontend`. Copy each .env.example to .env only if the destination is missing. Set a unique JWT_SECRET in backend/.env.

Run `npm --prefix backend start` and `npm --prefix frontend run dev` in separate terminals. Open http://localhost:5173. Development defaults to a single-process JSON database in backend/data. LOCAL_DB_DIR overrides its location. Existing records are preserved.

### Deployment

Production requires SUPABASE_URL and SUPABASE_SERVICE_KEY. To use Supabase in development, set USE_LOCAL_DB=false. For a fresh Supabase project use backend/src/config/schema.sql. For an existing project with the Razorpay schema, apply the section starting at “Support inbox” through the end of that file, including the payout function. The earlier seed and trigger statements are for fresh installs.

Set FRONTEND_URL and VITE_API_URL for the deployed hosts. Configure Razorpay keys and webhook secret for checkout, SMTP credentials for email, and GEMINI_API_KEY for AI chat. Uploaded proofs and avatars use local storage, which is temporary in a serverless deployment.

### Checks

Run `npm --prefix backend test` for isolated HTTP integration tests with synthetic payment data. Run `npm --prefix frontend run lint` and `npm --prefix frontend run build` for the client. The optional `python ui-check.py` smoke test uses Python Playwright and Chrome, starts temporary servers on ports 5081 and 5274, and uses its own data directory.

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + Vite + Tailwind CSS |
| State | Context API (Auth, Subscription, Toast) |
| Forms | React Hook Form |
| Animations | Framer Motion |
| HTTP Client | Axios |
| Icons | Lucide React |
| Backend | Node.js + Express |
| Auth | JWT + bcryptjs + httpOnly cookies |
| Database | Supabase (PostgreSQL) |
| Payments | Razorpay Subscriptions |
| File Upload | Multer |
| Deployment | Vercel (Frontend + Backend) |

---

## 📡 API Documentation

### Base URL
```
http://localhost:5000/api

```

## 🗄️ Database Schema

```
users               - User accounts (role: user|admin)
scores              - Golf scores (max 5 per user, range 1-45)
subscriptions       - Razorpay subscriptions
draws               - Monthly draw records
draw_entries        - User entries per draw
charities           - Charity organizations
charity_events      - Events per charity
charity_donations   - Donation records
payments            - Payment history
winner_verifications - Winner proof & review
```

---

## ✨ Features

### 🔐 Authentication
- JWT in httpOnly cookies + localStorage fallback
- Role-based access (user / admin)
- Protected routes (frontend + backend)

### ⛳ Score System
- Max 5 scores stored per user
- Score range: 1–45
- Unique date per score
- Adding 6th replaces oldest
- Displayed newest first

### 🎲 Draw Engine
- **5 Match** → 40% prize pool
- **4 Match** → 35% prize pool
- **3 Match** → 25% prize pool
- **Random mode**: pure random numbers
- **Algorithmic mode**: weighted by score frequency
- Active monthly INR amounts plus one-twelfth of active annual amounts fund the tiers. Amounts are calculated when the draw runs. An admin can add a rollover to a tier.

### 💚 Charity System
- Select charity at signup
- Minimum 10% donation from winnings
- Adjustable up to 100%
- Marking a prize paid records the charity share as pending. Player payouts and charity transfers happen externally.

### 🏆 Winner Verification
- Upload proof (image/PDF)
- Admin approve/reject with notes
- Mark as paid status

### Email verification

Set SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS on the backend and use a strong JWT_SECRET shared by every instance. Apply the signup_challenges table, function and permissions at the end of backend/src/config/schema.sql before deploying. The backend needs the Supabase service role key. Keep it off the client.

POST /api/auth/signup-code accepts an email address. Submit the six-digit code with the signup form within ten minutes. Five attempts are allowed per code. Requesting another code after one minute replaces the previous one. Existing accounts can sign in as before. Password or role changes invalidate previous sessions.

### 👑 Admin Panel

There is no default administrator. Promote an existing verified user in the database, then sign in again.
- Analytics dashboard
- User management
- Draw configuration & publishing
- Charity CRUD
- Winner verification workflow

---

## 📁 Project Structure

```
Golf Impact/
├── backend/
│   ├── src/
│   │   ├── config/        # Supabase, Razorpay, JWT, schema.sql
│   │   ├── controllers/   # auth, score, subscription, draw, charity, winner, admin, payment
│   │   ├── middleware/    # auth, adminAuth, errorHandler, upload
│   │   ├── routes/        # All route files
│   │   └── services/      # draw.service.js (draw engine)
│   ├── uploads/           # Uploaded files (created automatically)
│   ├── .env
│   └── index.js           # Express entry point
│
└── frontend/
    ├── src/
    │   ├── components/    # Navbar, Footer, UI components, RouteGuards
    │   ├── context/       # AuthContext, SubscriptionContext, ToastContext
    │   ├── layouts/       # MainLayout, DashboardLayout, AdminLayout
    │   ├── pages/
    │   │   ├── auth/      # LoginPage, SignupPage
    │   │   ├── dashboard/ # Dashboard, Scores, Subscription, Charity, Rewards, Profile
    │   │   └── admin/     # Dashboard, Users, Draw, Charities, Winners
    │   ├── services/      # api.js + index.js (all API calls)
    │   └── index.css      # Global design system
    ├── .env
    └── vite.config.js
```

---

## 📄 License

MIT © Golf Impact 2026
