# 🧪 Testing Guide

## Quick Test Checklist

### ✅ Authentication Flow
```
1. Go to /register
2. Sign up with email or Google
3. Should redirect to homepage
4. Logout and login again
5. Should maintain session
```

### ✅ Kitchen Browsing
```
1. Go to /kitchens
2. Click "Add Sample Kitchens" (if empty)
3. Should see 3-5 kitchens
4. Each should show live queue length
5. Click on a kitchen
6. Should see menu items
```

### ✅ Order Placement
```
1. On kitchen detail page
2. Add items to cart
3. Adjust quantities with +/- buttons
4. Click "Place Order"
5. Should redirect to /orders/{id}
6. Should see queue position
```

### ✅ Real-time Updates
```
1. Open order tracking page
2. Open admin dashboard in new tab
3. Update order status in admin
4. Order page should update automatically
5. No page refresh needed
```

### ✅ Delay Compensation
```
Method 1 (Manual):
1. Place order
2. Go to Supabase Table Editor
3. Find order in 'orders' table
4. Set 'promised_eta' to 30 minutes ago
5. Use demo controls to move to "delivered"
6. Check wallet - should have +₹200

Method 2 (Wait):
1. Place order
2. Move to "cooking" status
3. Wait 10+ minutes
4. Move to "delivered"
5. Should auto-credit ₹50
```

### ✅ Admin Dashboard
```
1. Make yourself admin:
   - Supabase → profiles table
   - Change role to 'admin'
2. Go to /admin
3. Should see all orders
4. Update order status
5. Pause/resume kitchens
```

---

## Test Scenarios

### Scenario 1: Happy Path
```
1. Register → Browse → Select Kitchen
2. Add items → Place Order
3. Track order → Receive updates
4. Order delivered on time
5. No compensation needed
```

### Scenario 2: Delayed Order
```
1. Place order
2. Move to cooking
3. Manually set ETA to past
4. Complete order
5. Verify compensation credited
6. Check wallet transaction
```

### Scenario 3: Multiple Orders
```
1. Place 3 orders to same kitchen
2. Each should have different queue position
3. Complete first order
4. Other orders should move up in queue
```

### Scenario 4: Kitchen Pause
```
1. Admin pauses kitchen
2. Try to place order
3. Should show "Kitchen paused" error
4. Resume kitchen
5. Order should work again
```

---

## Database Verification

### Check Order Created
```sql
SELECT * FROM orders 
WHERE user_id = 'your-user-id' 
ORDER BY created_at DESC 
LIMIT 1;
```

### Check Wallet Balance
```sql
SELECT * FROM wallets 
WHERE user_id = 'your-user-id';
```

### Check Transactions
```sql
SELECT * FROM transactions 
WHERE wallet_id = (
  SELECT id FROM wallets WHERE user_id = 'your-user-id'
)
ORDER BY created_at DESC;
```

### Check Queue Position
```sql
SELECT id, status, queue_position, created_at 
FROM orders 
WHERE kitchen_id = 'kitchen-id' 
AND status IN ('queued', 'cooking')
ORDER BY created_at;
```

---

## Real-time Testing

### Test Realtime Subscriptions
```javascript
// Open browser console on order page
// You should see WebSocket connection
// Look for: "Realtime connection established"

// In Supabase dashboard, update order status
// Console should log: "Order updated"
```

### Test Timeline Updates
```
1. Place order
2. Keep order page open
3. Use admin to update status
4. Timeline should update automatically
5. New entry should appear without refresh
```

---

## Performance Testing

### Load Test
```
1. Create 10 orders quickly
2. All should get unique queue positions
3. Admin dashboard should show all
4. No duplicate positions
```

### Concurrent Updates
```
1. Open same order in 2 tabs
2. Update status in admin
3. Both tabs should update
4. No conflicts or errors
```

---

## Error Scenarios

### Test Error Handling
```
1. Try to order from paused kitchen
   → Should show error message

2. Try to cancel delivered order
   → Should show "Cannot cancel" error

3. Try to access order you don't own
   → Should show "Order not found"

4. Try to access admin without role
   → Should redirect or show error
```

---

## Mobile Testing

### Responsive Design
```
1. Open on mobile device
2. Test cart modal (should slide up)
3. Test navigation menu
4. Test order tracking
5. All features should work
```

---

## Browser Testing

### Cross-browser Compatibility
```
✅ Chrome/Edge (Chromium)
✅ Firefox
✅ Safari
✅ Mobile browsers
```

---

## Common Issues

### Issue: Orders not updating
**Check**: 
- Realtime enabled in Supabase
- WebSocket connection active
- Browser console for errors

### Issue: Compensation not working
**Check**:
- Order has frozen_eta set
- Delay is > 10 minutes
- Order status is 'delivered'
- Wallet exists for user

### Issue: Queue position wrong
**Check**:
- Multiple orders to same kitchen
- Orders have correct created_at
- Status is 'queued' or 'cooking'

---

## Success Criteria

✅ All pages load without errors
✅ Authentication works (email + Google)
✅ Orders can be placed
✅ Real-time updates work
✅ Compensation auto-credits
✅ Admin dashboard functional
✅ Mobile responsive
✅ No console errors

---

## Next Steps After Testing

1. ✅ Fix any bugs found
2. ✅ Add more test data
3. ✅ Test edge cases
4. ✅ Verify RLS policies
5. ✅ Test on production Supabase
6. ✅ Deploy to Vercel
7. ✅ Test production deployment

---

**Happy Testing! 🎉**
