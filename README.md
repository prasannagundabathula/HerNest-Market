# HerNest Market

**Her Home. Her Talent. Her Business.**

HerNest Market is a full-stack **MERN (MongoDB, Express.js, React.js, Node.js)** multi-vendor marketplace built to connect talented women home entrepreneurs with local customers through homemade food, eggless bakery items, handloom sarees, silk-thread jewellery, handcrafted home decor, and daily meals.

Built faithfully from the uploaded Stitch UI designs and unified under the **HerNest Market Design System** (`#783B59` Deep Plum, `#DFA9B8` Dusty Rose, `#F4C7AE` Warm Peach, `#FFF9F5` Soft Ivory, `#29252A` Deep Charcoal, `#3E9468` Soft Green, Playfair Display + Poppins).

---

## Implemented Sections & Pages

1. **3D Interactive Homepage (`/`)** — Lightweight Three.js depth backdrop, cursor-parallax 3D floating product showcase, live search, featured creations with 3D hover tilt, 6 dimensional category cards, verified Home Makers showcase, seller empowerment section, and English / Telugu language toggle.
2. **Explore Marketplace (`/products` & `/products/:slug`)** — Search, category filter chips, price range filter, in-stock filter, sort options, product detail gallery, custom notes, add-to-cart, wishlist toggle, verified reviews, and custom order inquiry modal.
3. **Nearby Home Makers (`/nearby`)** — City and search discovery for verified women entrepreneurs with privacy-first neighbourhood maps (Google Maps embed when `VITE_GOOGLE_MAPS_API_KEY` is set, OpenStreetMap embed fallback otherwise).
4. **Seller Registration (`/seller-registration`)** — Multi-section onboarding form with validation, duplicate account protection, profile image upload, KYC/FSSAI document uploads, sample product photo uploads, women-owned charter confirmation, and admin approval workflow.
5. **Customer Dashboard (`/customer-dashboard`)** — Orders & visual tracking, order cancellation (for `PENDING`/`ACCEPTED`), wishlist with move-to-cart, shopping cart & checkout (Razorpay test mode + COD), saved delivery addresses, payment history, notifications, and profile preferences.
6. **Seller Dashboard (`/seller-dashboard`)** — Store availability toggle (`Accepting Orders` / `Orders Paused`), KPI overview, monthly revenue analytics, incoming order actions (`Accept`, `Decline`, `Start Preparing`, `Mark Ready`, `Mark Shipped`, `Mark Delivered`), product CRUD with image uploads, custom order quote workflow, reviews, notifications, and business profile editor.
7. **Admin Dashboard (`/admin-dashboard`)** — Governance KPIs, Seller KYC approval/rejection queue with feedback, product moderation queue, user management (search, role filter, activate/deactivate), platform orders & payment monitoring, category management CRUD, and platform revenue analytics.

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Lucide React, Three.js
- **Backend:** Node.js, Express.js, Zod validation, Helmet, CORS, Rate Limiting, Multer
- **Database:** MongoDB + Mongoose ODM (13 collections/models + idempotent seed script)
- **Authentication:** `bcryptjs` (12 rounds), JWT in secure HTTP-only cookies, Role-Based Access Control (`CUSTOMER`, `SELLER`, `ADMIN`)
- **Integrations (with safe local development fallbacks):**
  - Cloudinary image uploads (falls back to local `server/uploads/` served at `/uploads`)
  - Razorpay test mode payments (safe simulated test mode when API keys are unset)
  - Nodemailer SMTP emails (logs safely to server console when SMTP is unset)
  - Google Maps embed (falls back to OpenStreetMap embed when `VITE_GOOGLE_MAPS_API_KEY` is unset)

---

## Project Structure

```text
hernest-market/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── public/
│   │   ├── favicon.svg      # Official HerNest Market logo favicon
│   │   └── assets/
│   │       ├── hernest-logo.svg
│   │       └── images/      # 22 authentic deduplicated Stitch design images
│   └── src/
│       ├── components/      # BrandLogo, Header, Footer, Modal, ProductCard, 3D Hero/Tilt
│       ├── context/         # AuthContext, CartContext, LanguageContext, ToastContext
│       ├── pages/           # Home, Products, ProductDetail, Nearby, SellerReg, Auth, 3 Dashboards
│       ├── services/api.js  # Credentialed fetch API client
│       └── utils/format.js  # INR currency, dates, status metadata, validators
├── server/                  # Node.js + Express + Mongoose API server
│   ├── scripts/test_api.js  # Automated MongoDB + API end-to-end integration test suite
│   ├── src/
│   │   ├── config/          # env, db (Mongoose + optional local MongoMemoryServer), cloudinary
│   │   ├── models/          # 13 Mongoose schemas (User, SellerProfile, SellerApplication, Category, Product, Cart, WishlistItem, Address, Order, Payment, Review, Notification, CustomRequest)
│   │   ├── middleware/      # auth (JWT cookie + RBAC), upload, validate, errorHandler
│   │   ├── controllers/     # 12 domain controllers
│   │   ├── routes/index.js  # REST API router
│   │   ├── services/        # notifications, email, razorpay
│   │   ├── seed.js          # Realistic Indian marketplace seed script
│   │   └── utils/           # sanitize, serialize
│   └── uploads/             # Local upload fallback folder
├── docker-compose.yml       # Optional MongoDB 7 container
└── .env.example
```

---

## Local Setup Instructions

### 1. Install Dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Configure MongoDB

Choose any option:

- **Option A — Zero-config local development (`USE_IN_MEMORY_DB=true`)**
  Uses `mongodb-memory-server` to run a real local `mongod` instance automatically and seeds sample data on startup. (Already configured in `server/.env` for immediate local testing.)
- **Option B — MongoDB Atlas or local MongoDB Community Server**
  In `server/.env`, set:
  ```env
  MONGODB_URI="mongodb://127.0.0.1:27017/hernest_market"
  USE_IN_MEMORY_DB=false
  ```
  Then seed the database once:
  ```bash
  cd server
  npm run seed
  ```
- **Option C — Docker Compose**
  ```bash
  docker compose up -d
  ```
  Set `USE_IN_MEMORY_DB=false` in `server/.env` and run `npm run seed`.

### 3. Run the Backend & Frontend

Terminal 1 (API server on `http://localhost:5000`):
```bash
cd server
npm run dev
```

Terminal 2 (React app on `http://localhost:5173`):
```bash
cd client
npm run dev
```

The Vite dev server proxies `/api` and `/uploads` directly to `http://localhost:5000`.

### 4. Run Automated API & MongoDB Integration Tests

```bash
cd server
npm run test:api
```

---

## Seeded Demo Accounts (Local Development)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@hernestmarket.in` | `Admin@12345` |
| **Seller (Approved)** | `bhavani.handloom@hernestmarket.in` | `Seller@12345` |
| **Seller (Pending KYC)** | `satyavati@example.in` | `Seller@12345` |
| **Customer** | `kavya.reddy@example.in` | `Customer@12345` |

---

## Production Build

```bash
cd client
npm run build
```

Set `NODE_ENV=production`, `USE_IN_MEMORY_DB=false`, a strong `JWT_SECRET`, and a real `MONGODB_URI` (e.g., MongoDB Atlas) before deploying.
