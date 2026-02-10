# 🍔 Queue-Bite - Real-Time Food Delivery with Supabase

A production-grade food delivery application with live queue tracking, real-time order updates, and automatic delay compensation.

## 🔥 Powered by Supabase

- **Supabase Auth** - Google Sign-in + Email/Password authentication
- **PostgreSQL** - Powerful relational database with Row Level Security
- **Realtime** - WebSocket-based real-time subscriptions
- **Optional Backend** - This repo includes an optional Node/Socket.io service (used for delay monitoring + server-side events). The app itself works directly with Supabase.

## 🚀 Quick Start

### 1. Supabase Setup

1. Go to [Supabase](https://supabase.com)
2. Create a new project
3. Run the database schema:
   - Go to SQL Editor
   - Copy contents of `supabase-schema.sql`
   - Run the query
4. Enable Realtime:
   - Go to Database → Replication
   - Enable for: orders, order_timeline, wallets
5. Get your credentials:
   - Go to Settings → API
   - Copy Project URL and anon key

### 2. Environment Setup

Update `.env.local` in the frontend folder:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 3. Install & Run

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

### 4. Seed Sample Data

1. Register/Login to the app
2. Go to "Browse" (Kitchens page)
3. Click "Add Sample Kitchens" button

---

## 📁 Project Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── page.tsx           # Homepage (protected)
│   │   ├── login/page.tsx     # Login with Supabase Auth
│   │   ├── register/page.tsx  # Register with Supabase Auth
│   │   ├── kitchens/          # Restaurant listing
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx  # Menu & cart
│   │   ├── orders/            # Order tracking
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx  # Live tracking
│   │   └── wallet/page.tsx    # Compensation history
│   ├── context/
│   │   └── AuthContext.tsx    # Supabase auth state
│   └── lib/
│       └── supabase.ts        # Supabase client + app data helpers
├── .env.local                 # Supabase config
└── package.json

backend/
└── src/server.js              # Optional Socket.io + DelayEngine service
```

---

## 🗄️ Database Schema

### Key Tables

**profiles** - User accounts
- id (UUID, references auth.users)
- email, name, phone
- role (user/admin)
- created_at

**wallets** - User wallet balances
- id (UUID)
- user_id (references profiles)
- balance (decimal)
- updated_at

**kitchens** - Restaurant data
- id (UUID)
- name, description
- cuisine (text[])
- avg_prep_time (integer)
- is_active, is_paused (boolean)
- stats (total_orders, on_time_delivery_rate)

**menu_items** - Kitchen menus
- id (UUID)
- kitchen_id (references kitchens)
- name, description, price, category
- is_available (boolean)
- image (text)

**orders** - Order tracking
- id (UUID)
- user_id, kitchen_id
- total_amount (decimal)
- status (enum)
- queue_position (integer)
- promised_eta, frozen_eta (timestamptz)
- is_delayed, delay_minutes
- compensation_amount (decimal)
- timestamps for each status

**order_items** - Order line items
- id (UUID)
- order_id (references orders)
- menu_item_id, name, price, quantity

**order_timeline** - Status history
- id (UUID)
- order_id (references orders)
- status, message
- created_at

**transactions** - Wallet transactions
- id (UUID)
- wallet_id (references wallets)
- order_id (references orders)
- type (credit/debit)
- amount, reason
- balance_after
- created_at

---

## 🔒 Row Level Security (RLS)

RLS policies are automatically created by the schema. Key policies:

- **profiles**: Users can view/update own profile
- **wallets**: Users can view own wallet
- **kitchens**: Anyone can view, admins can manage
- **orders**: Users see own orders, admins see all
- **transactions**: Users see own transactions

All policies are defined in `supabase-schema.sql`

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📋 Live Queue | See your position in real-time |
| 📊 Order Timeline | Track every status change |
| 💰 Auto Compensation | ₹50-200 for delays |
| 🔔 Real-time Updates | Supabase Realtime (Postgres changes) |
| 🔐 Supabase Auth | Google + Email sign-in |
| 🎨 Dark Theme | Modern glassmorphism UI |

---

## 💰 Compensation Tiers

| Delay | Amount |
|-------|--------|
| 10+ minutes | ₹50 |
| 20+ minutes | ₹100 |
| 30+ minutes | ₹200 |

---

## 🧪 Testing the Flow

1. **Register** with email or Google
2. **Browse Kitchens** → Click "Add Sample Kitchens" if empty
3. **Select a Kitchen** → Add items to cart
4. **Place Order** → Get redirected to live tracking
5. **Use Demo Controls** → Simulate order progress
6. **Watch Timeline** → See real-time updates
7. **Check Wallet** → View any compensation

---

## 🚀 Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import in Vercel
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy!

### Supabase
- Already deployed (serverless)
- No additional setup needed
- Scales automatically

---

## 📝 License

MIT License - Feel free to use for learning and projects!

---

## 📚 Documentation

- **[SETUP_GUIDE.md](SETUP_GUIDE.md)** - Detailed setup instructions
- **[supabase-schema.sql](supabase-schema.sql)** - Complete database schema
- **[PROJECT_BLUEPRINT.md](PROJECT_BLUEPRINT.md)** - Original project plan

---

## 🎯 What's Implemented

✅ **Complete Authentication System**
- Email/Password signup and login
- Google OAuth integration
- Protected routes
- Auto profile creation

✅ **Kitchen Management**
- Browse restaurants with live queue info
- View detailed menus
- Real-time queue length updates
- Seed sample data functionality

✅ **Order System**
- Shopping cart with quantity controls
- Order placement with queue position
- Real-time order tracking
- Live status updates via WebSocket
- Order timeline with timestamps

✅ **Delay Compensation**
- Automatic delay detection
- Tiered compensation (₹50/100/200)
- Auto wallet credit
- Transaction history

✅ **Admin Dashboard**
- View all orders in real-time
- Update order statuses
- Manage kitchens (pause/resume)
- View statistics and analytics

✅ **Real-time Features**
- Live queue position updates
- Order status changes
- Wallet balance updates
- Timeline event streaming

---

## 🛠️ Tech Stack

**Frontend**
- Next.js 14 (App Router)
- React 19
- TypeScript
- Tailwind CSS

**Backend**
- Supabase (PostgreSQL)
- Supabase Auth
- Supabase Realtime
- Row Level Security

**Features**
- Real-time WebSocket updates
- Automatic triggers
- Database functions
- OAuth integration
# queue_bite
