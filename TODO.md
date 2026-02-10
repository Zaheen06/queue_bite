# TODO: Integrate Backend with Supabase (Remove MongoDB)

## Tasks
- [x] Create TODO.md file
- [ ] Update backend/package.json: Remove mongoose, add @supabase/supabase-js
- [ ] Replace backend/src/config/database.js with Supabase config
- [ ] Update backend/src/controllers/authController.js to use Supabase auth
- [ ] Modify backend/src/middleware/auth.js to verify Supabase JWT tokens
- [ ] Remove Mongoose models in backend/src/models/*.js
- [ ] Update backend/src/controllers/*.js to use Supabase queries
- [ ] Adjust backend/src/routes/*.js for Supabase
- [ ] Install new dependencies
- [ ] Test auth endpoints
- [ ] Verify frontend-backend integration
