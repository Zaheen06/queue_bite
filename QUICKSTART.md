# 🚀 Quick Start - 5 Minutes to Running App

## Prerequisites Check
```bash
node --version  # Should be 18+
npm --version   # Should be 9+
```

---

## Step 1: Clone & Install (1 min)
```bash
cd frontend
npm install
```

---

## Step 2: Supabase Setup (2 min)

### Create Project
1. Go to [supabase.com](https://supabase.com)
2. Click "New Project"
3. Name: `queue-bite`
4. Password: (save it!)
5. Region: Choose closest
6. Click "Create"

### Run Schema
1. Go to **SQL Editor** in Supabase
2. Click "New Query"
3. Copy ALL of `supabase-schema.sql`
4. Paste and click **RUN**
5. Wait for "Success" ✅

### Enable Realtime
1. Go to **Database** → **Replication**
2. Find these tables and toggle ON:
   - `orders`
   - `order_timeline`
   - `wallets`

### Get Credentials
1. Go to **Settings** → **API**
2. Copy:
   - Project URL
   - `anon` `public` key

---

## Step 3: Configure App (1 min)

Edit `frontend/.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=paste-your-url-here
NEXT_PUBLIC_SUPABASE_ANON_KEY=paste-your-key-here
```

---

## Step 4: Start App (30 sec)
```bash
npm run dev
```

Open: http://localhost:3000

---

## Step 5: First Use (1 min)

### Register Account
1. Click "Sign up" or go to `/register`
2. Enter email, password, name, phone
3. Click "Create Account"
4. You're in! 🎉

### Add Sample Data
1. Click "Browse" in nav
2. Click "Add Sample Kitchens"
3. Wait 2 seconds
4. Kitchens appear! ✅

### Place First Order
1. Click any kitchen
2. Add items to cart
3. Click "Place Order"
4. See live tracking! 🚀

---

## Quick Commands

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Check for errors
npm run lint
```

---

## Quick Links

- **App**: http://localhost:3000
- **Admin**: http://localhost:3000/admin
- **Supabase**: https://app.supabase.com

---

## Quick Test

```bash
# 1. Register account ✅
# 2. Add sample kitchens ✅
# 3. Place order ✅
# 4. Track order ✅
# 5. Use demo controls ✅
```

---

## Make Yourself Admin

1. Go to Supabase → **Table Editor**
2. Click `profiles` table
3. Find your row
4. Change `role` from `user` to `admin`
5. Save
6. Go to `/admin` - you're admin! 👑

---

## Troubleshooting

### "Failed to fetch"
→ Check `.env.local` has correct Supabase URL/key

### "No kitchens found"
→ Click "Add Sample Kitchens" button

### "Real-time not working"
→ Enable Realtime replication in Supabase

### "Cannot place order"
→ Make sure you're logged in

---

## File Structure

```
queue-bite/
├── frontend/
│   ├── src/
│   │   ├── app/           # Pages
│   │   ├── context/       # Auth context
│   │   └── lib/           # Supabase client
│   ├── .env.local         # Config (YOU EDIT THIS)
│   └── package.json
├── supabase-schema.sql    # Database schema
├── SETUP_GUIDE.md         # Detailed setup
├── TESTING_GUIDE.md       # Testing guide
└── README.md              # Project info
```

---

## Key Features to Test

1. **Auth**: Register, login, logout
2. **Browse**: View kitchens, see queue
3. **Order**: Add to cart, place order
4. **Track**: Live updates, timeline
5. **Wallet**: View balance, transactions
6. **Admin**: Manage orders, kitchens

---

## Environment Variables Explained

```env
# Your Supabase project URL
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co

# Your Supabase anonymous key (safe for client)
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
```

---

## Database Tables

After running schema, you'll have:
- `profiles` - Users
- `wallets` - Balances
- `kitchens` - Restaurants
- `menu_items` - Menus
- `orders` - Orders
- `order_items` - Order details
- `order_timeline` - Status history
- `transactions` - Wallet history

---

## Default Test Data

After clicking "Add Sample Kitchens":
- 🍔 Burger Palace (15 min prep)
- 🍕 Pizza Hub (20 min prep)
- 🍛 Biryani House (25 min prep)

Each with 3-6 menu items!

---

## Demo Flow

```
1. Register → 2. Browse → 3. Select Kitchen
     ↓
4. Add Items → 5. Place Order → 6. Track Live
     ↓
7. Use Demo Controls → 8. Complete Order
     ↓
9. Check Wallet → 10. View History
```

---

## Production Deployment

When ready:
```bash
# Push to GitHub
git push origin main

# Deploy to Vercel
# 1. Import from GitHub
# 2. Add env vars
# 3. Deploy!
```

See `DEPLOYMENT_GUIDE.md` for details.

---

## Need Help?

1. Check `SETUP_GUIDE.md` for detailed steps
2. Check `TESTING_GUIDE.md` for test scenarios
3. Check browser console for errors
4. Check Supabase logs in dashboard

---

## Success Checklist

- [ ] Node.js 18+ installed
- [ ] Supabase project created
- [ ] Schema executed successfully
- [ ] Realtime enabled
- [ ] `.env.local` configured
- [ ] `npm install` completed
- [ ] `npm run dev` running
- [ ] Account registered
- [ ] Sample kitchens added
- [ ] First order placed

---

**That's it! You're ready to go! 🚀**

Total time: ~5 minutes
Difficulty: Easy
Result: Full-stack app running locally!
