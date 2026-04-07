# ForgeFlow Render Deployment Checklist

## Quick Start (5 minutes)

### Step 1: Prepare Code ✓
- [x] Database schema initialized (auto-runs on startup)
- [x] Environment variables configured in render.yaml
- [x] CORS properly configured
- [ ] **YOU DO**: Push to GitHub

### Step 2: Create Render Blueprint
1. Go to https://dashboard.render.com
2. Click "New" → "Blueprint"
3. Connect GitHub repository
4. Select your forgeflow repo
5. Click "Deploy Blueprint"

### Step 3: Set Required Environment Variables
After deployment starts, click on the **API service** and add:

```
GEMINI_API_KEY = [your-google-gemini-api-key]
CLIENT_URL = https://forgeflow-client-[YOUR-ID].onrender.com
```

Click on the **Client service** and add:
```
VITE_API_URL = https://forgeflow-api-[YOUR-ID].onrender.com
```

**Note**: Replace [YOUR-ID] with your actual Render service IDs shown in the dashboard

### Step 4: Wait for Deployment
- Allow 5-10 minutes for initial deployment
- Watch the logs in Render Dashboard
- Look for "✓ Database schema initialized" in API logs

### Step 5: Test Deployment
Visit: `https://forgeflow-client-[YOUR-ID].onrender.com`

Should see:
- ✓ Landing page loads
- ✓ Navigation buttons work
- ✓ Can navigate to /forge, /checkin, /log

## What Gets Deployed

### render.yaml Configuration
```yaml
Database:
  - PostgreSQL (forgeflow-db)
  - Auto-created and shared between services

Services:
  - forgeflow-api (Node.js)
    - Runs: npm install && npm start
    - Port: 3001
    
  - forgeflow-client (Static)
    - Runs: npm install && npm run build
    - Serves: ./client/dist
    - Enables: /index.html rewrites for React Router
```

## Key Endpoints

| Endpoint | Expected Response |
|----------|-------------------|
| `https://[api-url]/health` | `{"status":"ok"}` |
| `https://[client-url]/` | Landing page loads |
| `https://[client-url]/forge` | IdeaForge page |
| `https://[client-url]/checkin` | DailyCheckin page |
| `https://[client-url]/log/demo` | PublicLog page |

## Common Issues & Fixes

### "Cannot reach server" / CORS Errors
**Solution**: Check that `CLIENT_URL` and `VITE_API_URL` are set correctly
- CLIENT_URL should be frontend URL
- VITE_API_URL should be API URL

### "Database connection rejected"
**Solution**: DATABASE_URL is auto-set when PostgreSQL is linked - just wait
If still failing:
1. Check if database service is running in dashboard
2. Verify environment variable section shows DATABASE_URL

### "Health check keeps failing"
**Solution**: Wait 1-2 minutes - database may still be initializing
Check logs: click API service → "Logs" tab → see initialization messages

### "Deployed but frontend is blank"
**Solution**: Clear browser cache and refresh
Or check client build logs for errors

## After Deployment

### Monitor & Maintain
- Set up monitoring alerts in Render Dashboard
- Check logs weekly for errors
- Monitor database size (Render free: 100MB limit)

### Update Code
1. Make changes locally
2. Test with `npm run dev`
3. Commit & push to GitHub
4. Render auto-deploys! (watch dashboard)

### Manage Database
- Render provides PostgreSQL client in dashboard
- Can run SQL queries directly
- Can export/backup data
- Free tier limited to 100MB

## Support Resources

- **Render Docs**: https://render.com/docs
- **PostgreSQL Connection**: In Render Dashboard → Database → "PostgreSQL CLI"
- **View Logs**: Click service → "Logs" tab
- **Health Check**: Visit `/health` endpoint
- **Deployment Status**: Check Dashboard → Blueprint name

---

## Environment Variable Reference

### What Each Variable Does

**GEMINI_API_KEY**
- Powers AI-generated responses in IdeaForge and DailyCheckin
- Get from: https://aistudio.google.com/app/apikeys
- Required: Yes

**CLIENT_URL**
- Tells API what frontend domain to allow (CORS)
- Format: `https://forgeflow-client-xxxxx.onrender.com`
- Required: Yes

**VITE_API_URL**
- Tells frontend where API is located
- Format: `https://forgeflow-api-xxxxx.onrender.com`
- Required: Yes

**DATABASE_URL**
- PostgreSQL connection string
- Auto-populated when database linked
- Format: `postgres://user:pass@host:5432/db_name`
- Required: Yes

## Estimated Deployment Time

- **Initial Setup**: 2-3 minutes
- **Build Process**: 3-5 minutes  
- **Database Init**: 1-2 minutes
- **Test Window**: 10-15 minutes
- **Total**: ~15-20 minutes

---

**Ready to deploy? Start with: https://dashboard.render.com → "New" → "Blueprint"**

For detailed info, see [DEPLOYMENT.md](DEPLOYMENT.md)
