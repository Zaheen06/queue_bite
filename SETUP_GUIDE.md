# 🚀 Queue-Bite Setup Guide

## Prerequisites
- Node.js 18+ installed
- Supabase account (free tier works)
- Git installed

---

## Step 1: Supabase Setup

### 1.1 Create Supabase Project
1. Go to [supabase.com](https://supabase.com)
2. Click "New Project"
3. Fill in:
   - Project name: `queue-bite`
   - Database password: (save this!)
   - Region: Choose closest to you
4. Wait for project to be created (~2 minutes)

### 1.2 Run Database Schema
1. In Supabase dashboard, go to **SQL Editor**
2. Click "New Query"
3. Copy entire contents of `supabase-schema.sql` file
4. Paste and click "Run"
5. Wait for success message

### 1.3 Enable Realtime
1. Go to **Database** → **Replication**
2. Enable replication for these tables:
   - `orders`
   - `order_timeline`
   - `wallets`

### 1.4 Get API Keys
1. Go to **Settings** → **API**
2. Copy these values:
   - Project URL
   - `anon` `public` key

---

## Step 2: Frontend Setup

### 2.1 Install Dependencies
```bash
cd frontend
npm install
```

### 2.2 Configure Environment
1. Open `frontend/.env.local`
2. Update with your Supabase credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 2.3 Start Development Server
```bash
npm run dev
```

Open http://localhost:3000

---

## Step 3: First Time Setup

### 3.1 Create Account
1. Go to http://localhost:3000/register
2. Sign up with email or Google
3. You'll be redirected to homepage

### 3.2 Seed Sample Data
1. Click "Browse" in navigation
2. Click "Add Sample Kitchens" button
3. Wait for kitchens to be created

### 3.3 Test Order Flow
1. Click on any kitchen
2. Add items to cart
3. Place order
4. You'll be redirected to live tracking page

### 3.4 Test Demo Controls
1. On order tracking page, scroll down
2. Use "Demo Controls" to simulate order progress
3. Click buttons to move order through stages
4. Watch real-time updates

### 3.5 Test Delay Compensation
1. Place a new order
2. Use demo controls to move to "cooking"
3. Wait 10+ minutes OR manually update `promised_eta` in database to past time
4. Move order to "delivered"
5. Check wallet - compensation should be credited

---

## Step 4: Admin Dashboard

### 4.1 Make Yourself Admin
1. Go to Supabase dashboard
2. Navigate to **Table Editor** → `profiles`
3. Find your user row
4. Change `role` from `user` to `admin`
5. Save

### 4.2 Access Admin Panel
1. Go to http://localhost:3000/admin
2. View all orders and kitchens
3. Update order statuses
4. Pause/resume kitchens

---

## Step 5: Testing Real-time Features

### 5.1 Test Real-time Order Updates
1. Open order tracking page in one browser tab
2. Open admin dashboard in another tab
3. Update order status in admin panel
4. Watch order tracking page update automatically

### 5.2 Test Queue Position
1. Place multiple orders to same kitchen
2. Each order should show different queue position
3. As orders complete, positions should update

---

## Common Issues & Solutions

### Issue: "Failed to fetch kitchens"
**Solution**: Check Supabase connection
- Verify `.env.local` has correct credentials
- Check Supabase project is running
- Verify RLS policies are enabled

### Issue: "Cannot read properties of null"
**Solution**: Database schema not created
- Run `supabase-schema.sql` in SQL Editor
- Check all tables exist in Table Editor

### Issue: "Real-time not working"
**Solution**: Enable Realtime replication
- Go to Database → Replication
- Enable for orders, order_timeline, wallets tables

### Issue: "Compensation not credited"
**Solution**: Check delay calculation
- Ensure order has `frozen_eta` set
- Verify delay is > 10 minutes
- Check wallet table for transaction

### Issue: "Google Sign-in not working"
**Solution**: Configure OAuth
- Go to Authentication → Providers
- Enable Google provider
- Add OAuth credentials from Google Console

---

## Database Structure

### Key Tables
- `profiles` - User accounts
- `wallets` - User wallet balances
- `kitchens` - Restaurant data
- `menu_items` - Kitchen menus
- `orders` - Order tracking
- `order_items` - Order line items
- `order_timeline` - Status history
- `transactions` - Wallet transactions

### Important Triggers
- Auto-create profile on signup
- Auto-create wallet for new users
- Real-time updates on order changes

---

## Features Checklist

✅ **Authentication**
- [x] Email/Password signup
- [x] Google OAuth
- [x] Auto profile creation
- [x] Protected routes

✅ **Kitchen Management**
- [x] Browse kitchens
- [x] View menus
- [x] Live queue display
- [x] Seed sample data

✅ **Order System**
- [x] Add to cart
- [x] Place order
- [x] Queue position tracking
- [x] Real-time status updates
- [x] Order timeline

✅ **Delay Compensation**
- [x] Auto delay detection
- [x] Tiered compensation (₹50/100/200)
- [x] Auto wallet credit
- [x] Transaction history

✅ **Admin Dashboard**
- [x] View all orders
- [x] Update order status
- [x] Manage kitchens
- [x] Pause/resume kitchens
- [x] View statistics

✅ **Real-time Features**
- [x] Live queue updates
- [x] Order status changes
- [x] Wallet balance updates
- [x] Timeline events

---

## Next Steps

### For Development
1. Add payment integration (Razorpay)
2. Add delivery tracking with maps
3. Add push notifications
4. Add order rating system
5. Add kitchen analytics

### For Production
1. Update Supabase RLS policies
2. Add rate limiting
3. Set up monitoring
4. Configure custom domain
5. Add error tracking (Sentry)

---

## Support

If you encounter issues:
1. Check browser console for errors
2. Check Supabase logs in dashboard
3. Verify all environment variables
4. Ensure database schema is complete
5. Check RLS policies are enabled

---

## Tech Stack

- **Frontend**: Next.js 14, React 19, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Realtime)
- **Database**: PostgreSQL with Row Level Security
- **Real-time**: Supabase Realtime (WebSocket)
- **Auth**: Supabase Auth (Email + OAuth)

---

**You're all set! 🎉**

Start by registering an account, adding sample kitchens, and placing your first order!
