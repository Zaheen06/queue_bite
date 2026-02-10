# 🚀 Deployment Guide

## Production Deployment Checklist

### Phase 1: Supabase Production Setup

#### 1.1 Database Optimization
```sql
-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_kitchen_status ON orders(kitchen_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders(status, created_at DESC);

-- Analyze tables
ANALYZE orders;
ANALYZE kitchens;
ANALYZE menu_items;
```

#### 1.2 RLS Policy Review
- ✅ All tables have RLS enabled
- ✅ Users can only see their own data
- ✅ Admins have proper access
- ✅ No public write access

#### 1.3 Realtime Configuration
```
Enable Realtime for:
- orders (all operations)
- order_timeline (inserts only)
- wallets (updates only)
```

#### 1.4 Backup Configuration
```
1. Go to Database → Backups
2. Enable daily backups
3. Set retention to 7 days minimum


### Phase 2: Frontend Deployment (Vercel)

#### 2.1 Prepare Repository
```bash
# Ensure .gitignore includes
.env.local
.next/
node_modules/
.DS_Store
```

#### 2.2 Push to GitHub

git add .
git commit -m "Production ready"
git push origin main
```

#### 2.3 Deploy to Vercel
```
1. Go to vercel.com
2. Click "New Project"
3. Import from GitHub
4. Select queue-bite repository
5. Configure:
   - Framework: Next.js
   - Root Directory: frontend
   - Build Command: npm run build
   - Output Directory: .next
```

#### 2.4 Environment Variables
```
Add in Vercel dashboard:

NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-production-anon-key
```

#### 2.5 Deploy
```
Click "Deploy"
Wait 2-3 minutes
Visit your-app.vercel.app
```

---

### Phase 3: Post-Deployment Configuration

#### 3.1 Update Supabase Auth URLs
```
In Supabase Dashboard:
1. Go to Authentication → URL Configuration
2. Add Site URL: https://your-app.vercel.app
3. Add Redirect URLs:
   - https://your-app.vercel.app
   - https://your-app.vercel.app/auth/callback
```

#### 3.2 Configure OAuth (Google)
```
1. Go to Google Cloud Console
2. Update OAuth redirect URIs:
   - https://your-project.supabase.co/auth/v1/callback
3. Update authorized domains:
   - your-app.vercel.app
```

#### 3.3 Test Production
```
✅ Register new account
✅ Login with Google
✅ Place order
✅ Check real-time updates
✅ Verify compensation works
✅ Test admin dashboard
```

---

### Phase 4: Custom Domain (Optional)

#### 4.1 Add Domain in Vercel
```
1. Go to Project Settings → Domains
2. Add your domain (e.g., queuebite.com)
3. Update DNS records as shown
4. Wait for SSL certificate
```

#### 4.2 Update Supabase URLs
```
Update in Supabase Auth:
- Site URL: https://queuebite.com
- Redirect URLs: https://queuebite.com/*
```

---

### Phase 5: Monitoring & Analytics

#### 5.1 Vercel Analytics
```
1. Enable in Vercel dashboard
2. View real-time traffic
3. Monitor performance
```

#### 5.2 Supabase Monitoring
```
1. Go to Database → Logs
2. Monitor query performance
3. Check for errors
4. Review API usage
```

#### 5.3 Error Tracking (Optional)
```bash
# Install Sentry
npm install @sentry/nextjs

# Configure in next.config.js
# Add SENTRY_DSN to env vars
```

---

### Phase 6: Performance Optimization

#### 6.1 Database Optimization
```sql
-- Vacuum tables
VACUUM ANALYZE orders;
VACUUM ANALYZE kitchens;

-- Check slow queries
SELECT * FROM pg_stat_statements 
ORDER BY mean_exec_time DESC 
LIMIT 10;
```

#### 6.2 Frontend Optimization
```javascript
// Already implemented:
✅ Image optimization (Next.js)
✅ Code splitting
✅ Lazy loading
✅ Caching strategies
```

#### 6.3 CDN Configuration
```
Vercel automatically provides:
✅ Global CDN
✅ Edge caching
✅ Automatic compression
✅ HTTP/2 & HTTP/3
```

---

### Phase 7: Security Hardening

#### 7.1 Supabase Security
```
✅ RLS enabled on all tables
✅ API keys rotated
✅ JWT secret secure
✅ Database password strong
✅ IP restrictions (if needed)
```

#### 7.2 Frontend Security
```
✅ Environment variables secure
✅ No sensitive data in client
✅ HTTPS enforced
✅ CORS configured
✅ XSS protection
```

#### 7.3 Rate Limiting
```sql
-- Add rate limiting function
CREATE OR REPLACE FUNCTION check_rate_limit(
  user_id UUID,
  action TEXT,
  max_requests INT,
  time_window INTERVAL
) RETURNS BOOLEAN AS $$
DECLARE
  request_count INT;
BEGIN
  -- Implementation here
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;
```

---

### Phase 8: Backup & Recovery

#### 8.1 Database Backups
```
Supabase automatic backups:
- Daily backups enabled
- 7-day retention
- Point-in-time recovery available
```

#### 8.2 Code Backups
```
GitHub repository:
- All code versioned
- Protected main branch
- Regular commits
```

#### 8.3 Recovery Plan
```
1. Database: Restore from Supabase backup
2. Code: Revert to last working commit
3. Vercel: Rollback to previous deployment
```

---

### Phase 9: Scaling Considerations

#### 9.1 Database Scaling
```
Supabase Free Tier:
- 500MB database
- 2GB bandwidth
- 50,000 monthly active users

Upgrade when needed:
- Pro: $25/month
- Unlimited bandwidth
- Better performance
```

#### 9.2 Frontend Scaling
```
Vercel automatically scales:
- Serverless functions
- Edge network
- No configuration needed
```

#### 9.3 Caching Strategy
```javascript
// Implement Redis for:
- Kitchen list caching
- Menu item caching
- Queue position caching
- Session management
```

---

### Phase 10: Maintenance

#### 10.1 Regular Tasks
```
Weekly:
- Check error logs
- Review performance metrics
- Monitor database size
- Check API usage

Monthly:
- Update dependencies
- Review security alerts
- Optimize slow queries
- Clean old data
```

#### 10.2 Dependency Updates
```bash
# Check for updates
npm outdated

# Update safely
npm update

# Test thoroughly
npm run build
npm run dev
```

---

## Production URLs

### Supabase
- Dashboard: https://app.supabase.com
- API: https://your-project.supabase.co
- Database: Direct connection via Supabase

### Vercel
- Dashboard: https://vercel.com/dashboard
- App: https://your-app.vercel.app
- Analytics: https://vercel.com/analytics

---

## Emergency Procedures

### Database Issues
```
1. Check Supabase status page
2. Review recent migrations
3. Check RLS policies
4. Restore from backup if needed
```

### Frontend Issues
```
1. Check Vercel deployment logs
2. Review recent commits
3. Rollback to previous deployment
4. Check environment variables
```

### Real-time Issues
```
1. Check Realtime status in Supabase
2. Verify WebSocket connections
3. Check browser console
4. Test with different browsers
```

---

## Cost Estimation

### Supabase (Free Tier)
- Database: Free up to 500MB
- Bandwidth: 2GB/month
- Auth: Unlimited users
- Realtime: Included

### Vercel (Hobby)
- Hosting: Free
- Bandwidth: 100GB/month
- Builds: Unlimited
- Analytics: Basic included

### Total: $0/month for small scale
### Upgrade at: ~1000 active users

---

## Success Metrics

### Technical
- ✅ 99.9% uptime
- ✅ <2s page load time
- ✅ <100ms API response
- ✅ Zero data loss

### Business
- ✅ User registrations
- ✅ Orders placed
- ✅ Compensation credited
- ✅ User retention

---

**You're Production Ready! 🎉**

Monitor your app, respond to issues quickly, and iterate based on user feedback.
