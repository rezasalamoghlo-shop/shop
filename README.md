# Shop (Next.js + Supabase) 🛍️

This is a full-stack e-commerce starter built with:

- ⚡ Next.js (Frontend on Vercel)
- 🗄️ Supabase (Database + Auth + Storage)
- 🔐 Row Level Security (RLS)

---

## 🧠 Architecture

User → Next.js (Vercel) → Supabase API → PostgreSQL

---

## 🧱 Database Modules

Already configured in Supabase:

- profiles (user data)
- stores (shop owners)
- products (items)
- product_images
- orders
- order_items
- reviews
- messages

---

## 🔐 Auth Flow

Supabase Auth handles:

- email/password login
- user sessions
- auth.uid() linking to DB

---

## 🚀 Setup

### 1. Install dependencies
```bash
npm ci
```

### 2. Environment variables
Copy `.env.example` to `.env.local` and set the values. The public Supabase URL
and anon key are required during the production build; server-side API routes
also require the service-role key. Set the admin credentials and use a random
`ADMIN_SESSION_SECRET` with at least 32 characters.

### 3. Run and validate
```
npm run dev
npm run lint
npm run build
```

---

## 📦 Next Steps (IMPORTANT)

### Frontend (Vercel)
- Product listing page
- Product detail page
- Cart system
- Checkout page
- Admin dashboard

### Backend (Supabase)
- RLS policies tuning
- Storage buckets for images
- Payment integration (Stripe/Zarinpal)

---

## ⚙️ Status
Backend is ready. Frontend scaffolding is next.
