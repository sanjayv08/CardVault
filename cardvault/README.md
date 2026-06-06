# CardVault — Premium Card Management & Issuing Platform

CardVault is a production-ready, full-stack Card Management System built to facilitate credit, debit, prepaid, and virtual card lifecycle operations (issuance, freeze/unfreeze, PIN update, permanent closure), KYC onboarding, custom card programs, simulated transactions with velocity limits, and real-time risk/fraud alerts.

---

## 🏗️ PROJECT STRUCTURE

```text
/cardvault
  ├── README.md                 <-- This setup and operations guide
  │
  ├── /backend                  <-- Node.js & Express API Server
  │    ├── /prisma
  │    │    ├── schema.prisma   <-- PostgreSQL Database Models
  │    │    └── seed.ts         <-- Representative Seed Script
  │    ├── /src
  │    │    ├── /controllers    <-- Route Controller Logic
  │    │    ├── /middlewares    <-- Auth, Role Guards, Centralized Errors
  │    │    ├── /routes         <-- Endpoints Routing Table
  │    │    ├── /utils          <-- Zod validation schemas, helpers, prisma client
  │    │    ├── app.ts          <-- App configurations (CORS, Helmet, Rate Limits)
  │    │    └── server.ts       <-- Entry point API runner
  │    ├── .env.example         <-- Environment template
  │    ├── Dockerfile           <-- Deployment container configuration
  │    └── tsconfig.json        <-- TypeScript compiler rules
  │
  └── /frontend                 <-- React.js (Vite + TS) SPA
       ├── /src
       │    ├── /components     <-- Shared layouts, Visual Credit Card renderers
       │    ├── /context        <-- AuthContext state managers
       │    ├── /pages          <-- Dashboard, Cards, Settings, Auth, Transactions
       │    ├── /services       <-- Axios client with auto-refresh interceptors
       │    ├── /utils          <-- CSS stylings and helper configs
       │    ├── App.tsx         <-- Routing mapping and guard triggers
       │    └── main.tsx        <-- Mounting entry point
       ├── .env.example         <-- Environment template
       ├── tailwind.config.js   <-- Tailwind colors and dark mode setups
       └── vite.config.ts       <-- Vite configurations & localhost proxy table
```

---

## 🛠️ QUICK RUN SETUP

### Prerequisites
- **Node.js**: v18.0 or higher (Tested on v24.12.0)
- **Database**: PostgreSQL instance (Supabase, Railway, Neon, or local Postgres service)

---

### Step 1: Configure Database & Backend Environment

1. Navigate to the backend directory:
   ```bash
   cd cardvault/backend
   ```

2. Copy the environment variables template and configure it:
   ```bash
   cp .env.example .env
   ```

3. Open `.env` and configure your PostgreSQL database connection:
   ```env
   DATABASE_URL="postgresql://username:password@hostname:5432/cardvault?schema=public"
   JWT_ACCESS_SECRET="generate_a_long_cryptographic_secret_string"
   JWT_REFRESH_SECRET="generate_another_even_longer_cryptographic_secret_string"
   ```

---

### Step 2: Install Backend Dependencies & Run Database Seed

1. Install dependencies:
   ```bash
   npm install
   ```

2. Generate the Prisma Client models:
   ```bash
   npx prisma generate
   ```

3. Run database migrations to provision the schema tables:
   ```bash
   npx prisma migrate dev --name init
   ```

4. Populate the database using the seed script (creates 8 accounts, 3 programs, 15 cards, 50 transactions, and 5 alerts):
   ```bash
   npm run prisma:seed
   ```
   > [!IMPORTANT]
   > The seed execution will output generated 16-digit card numbers for the test cardholders. Copy these numbers to use them in the Simulator Terminal!

---

### Step 3: Run the Backend Server

Start the API server in development mode (port `5000`):
```bash
npm run dev
```

---

### Step 4: Setup & Launch the React Frontend

1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server (runs on `http://localhost:5173`):
   ```bash
   npm run dev
   ```

---

## 👤 TEST USERS & LOGINS

We pre-seeded credentials for all roles so you can evaluate the platform instantly. Click **"Quick Demo Login"** on the Sign In page to prefill:

| Role | Email | Password | Scope & Privileges |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@cardvault.com` | `Admin@123` | Approves customer KYC, updates global fraud thresholds, resolves system alerts, view charts. |
| **ISSUER** | `issuer1@cardvault.com` | `Issuer@123` | Creates card programs (Visa), manages card program limits, approves customer card requests. |
| **CARDHOLDER** | `holder1@cardvault.com` | `Holder@123` | Views visual cards, resets PIN, locks card, simulates transaction charges, view spends ledger. |

---

## 🛡️ SIMULATING TRANSACTIONS & FRAUD DETECTION

1. Log in as a **Cardholder** (e.g. `holder1@cardvault.com`).
2. Go to **Simulate Charge** page.
3. Click **Select** on any card in your active wallet. This decrypts and prefills the 16-digit card number in the simulator.
4. Input details (e.g., amount ₹500, merchant "Amazon India", PIN `1234`) and click **Simulate Charge**.
5. **Test Auto-Declines**:
   - Change PIN to `9999` on your card, then attempt a simulation using PIN `1234` to watch it decline.
   - Lock/Freeze your card on the card details page and attempt a simulation to watch it decline.
   - Run a transaction that exceeds your available balance/limit to test limit declines.
6. **Test Fraud Alert Engine**:
   - **Velocity Check**: Attempt more than 3 failed transactions (e.g., wrong PIN) within 10 minutes. The system will automatically raise a fraud alert and **Block/Freeze** the card.
   - **High-Value Check**: Simulate an approved purchase over ₹50,000 (adjustable in Admin settings). The system will automatically log a pending fraud alert flag on the admin dashboard.
7. Log in as **Admin** or **Issuer** to check the **Risk & Fraud Alerts** panel to review and manually resolve logged threats.

---

## 🐳 HOSTING & DOCKER DEPLOYMENT

### Docker (Backend Container)
To compile and containerize the backend server:
```bash
docker build -t cardvault-backend ./backend
docker run -p 5000:5000 --env-file ./backend/.env cardvault-backend
```

### Static Frontend Build
Vite will compile the code to `frontend/dist/` which is deployable to Vercel, Netlify, or AWS S3:
```bash
cd frontend
npm run build
```
