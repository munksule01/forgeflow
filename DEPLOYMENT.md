# ForgeFlow Deployment Guide - Render

## Overview
ForgeFlow is a full-stack application deployed on Render with:
- **Backend**: Node.js/Express API (forgeflow-api)
- **Frontend**: React + Vite static site (forgeflow-client)
- **Database**: PostgreSQL (forgeflow-db)

## Pre-Deployment Checklist

### 1. GitHub Repository
- [ ] Push all code to GitHub (required by Render)
- [ ] Ensure `.gitignore` excludes `node_modules/`, `dist/`, `.env`
- [ ] Commit and push to main branch

### 2. Environment Variables Configuration

Set these in Render Dashboard under each service:

**API Service (forgeflow-api):**
- `GEMINI_API_KEY`: Your Google Gemini API key
- `CLIENT_URL`: Full URL of deployed frontend (e.g., `https://forgeflow-client-xxxx.onrender.com`)
- `DATABASE_URL`: Auto-populated from PostgreSQL database
- `PORT`: Already set to 3001 in render.yaml

**Client Service (forgeflow-client):**
- `VITE_API_URL`: Full URL of deployed API (e.g., `https://forgeflow-api-xxxx.onrender.com`)

### 3. Render Dashboard Setup

#### Option A: Using render.yaml (Recommended)
1. Go to https://dashboard.render.com
2. Click "New" → "Blueprint"
3. Connect your GitHub repository
4. Select the branch (main)
5. Render will auto-detect `render.yaml`
6. Review and confirm deployment

**render.yaml Status:**
- ✓ PostgreSQL database configured
- ✓ API service configured with proper build/start commands
- ✓ Static client service configured with rewrite rules
- ✓ Database routes and connections configured

#### Option B: Manual Setup (If needed)
1. Create PostgreSQL database (free tier)
2. Create Web Service for API
3. Create Web Service for Frontend (static)
4. Link database to API service

## Deployment Steps

### Step 1: Initial Deployment
1. Connect GitHub repo to Render
2. Set up services via `render.yaml`
3. Configure environment variables (see section 2)
4. Render will automatically:
   - Install dependencies
   - Build frontend (Vite)
   - Initialize database schema
   - Start API server

### Step 2: Verify Deployment
1. Check API health: `https://<api-url>/health`
   - Should return: `{"status":"ok"}`
2. Check frontend loads: `https://<client-url>/`
3. Test API endpoint: Navigate to `/forge` or `/checkin` pages

### Step 3: Post-Deployment
1. Monitor logs in Render Dashboard
2. Check for any errors in API service logs
3. Verify CORS is working (frontend can call API)
4. Test core features:
   - Create a project (IdeaForge)
   - Create a checkin (DailyCheckin)
   - View public log (PublicLog)

## Architecture Overview

```
┌─────────────────────────────────────┐
│  Render Blueprint (render.yaml)     │
├─────────────────────────────────────┤
│                                     │
│  ┌──────────────┐  ┌──────────────┐│
│  │   Frontend   │  │     API      ││
│  │   (static)   │  │  (Express)   ││
│  │  vite build  │  │   Node.js    ││
│  └──┬───────────┘  └──┬───────────┘│
│     │                 │            │
│     └─────────────────┼────────────┤
│                       │            │
│                   ┌───▼────────┐   │
│                   │ PostgreSQL  │   │
│                   │  Database   │   │
│                   └─────────────┘   │
│                                     │
└─────────────────────────────────────┘
```

## Important Files

- `render.yaml` - Render deployment configuration
- `server/package.json` - Backend dependencies
- `client/package.json` - Frontend dependencies
- `server/db/schema-mysql.sql` - Database schema (PostgreSQL)
- `server/index.js` - API entry point with auto-initialization

## Key Configuration Points

### CORS Configuration
- Frontend and API must be in the same Render project for domain access
- `CLIENT_URL` environment variable controls CORS origin
- Frontend build is served as static files, no CORS issues for same-origin requests

### Database SSL
- PostgreSQL SSL is configured: `ssl: { rejectUnauthorized: false }`
- Required for Render's managed PostgreSQL

### Build Commands
- **API**: `cd server && npm install`
- **Frontend**: `cd client && npm install && npm run build`
- **Start Command (API)**: `cd server && npm start`

### Static Routes
- Frontend has a rewrite rule: `source: /*` → `destination: /index.html`
- Enables React Router to work correctly
- Matches all URLs and serves index.html for client-side routing

## Environment Variables Map

| Variable | Service | Value | Auto? |
|----------|---------|-------|-------|
| GEMINI_API_KEY | API | Your API key | No |
| CLIENT_URL | API | Frontend URL | No |
| DATABASE_URL | API | PostgreSQL connection | Yes* |
| PORT | API | 3001 | Yes |
| VITE_API_URL | Client | API URL | No |

*Auto-populated when database is linked in render.yaml

## Troubleshooting

### API Returns 500 Errors
- Check Render dashboard logs for the API service
- Verify DATABASE_URL is set and accessible
- Verify GEMINI_API_KEY is valid

### Frontend Can't Connect to API
- Verify CLIENT_URL is set correctly in API service
- Check browser console for CORS errors
- Ensure VITE_API_URL matches deployed API URL
- Wait for deployment to fully complete (5-10 min)

### Database Not Initializing
- Check API service logs for "Database schema initialized"
- Verify PostgreSQL service is running
- Confirm DATABASE_URL format is correct

### Database Quota Exceeded
- Render free tier has 100MB limit
- Monitor growth in Render dashboard
- Consider upgrading or cleaning old data

## Updates & Redeployment

1. Make changes locally
2. Test with `npm run dev` (frontend) and `npm run dev` (API)
3. Commit and push to GitHub
4. Render will auto-redeploy on main branch push
5. Monitor deployment progress in dashboard

## Scaling & Upgrades

- **Free Tier Limits**: 
  - 100MB database
  - Limited compute resources
  - Services spin down after 15 min inactivity

- **Paid Plans**: 
  - Unlimited database
  - Dedicated compute
  - Custom domains
  - Automatic backups

## Support & Monitoring

- **Render Status**: https://status.render.com
- **API Health**: Check `/health` endpoint
- **Database**: Accessible via Render dashboard PostgreSQL client
- **Logs**: Real-time in Render dashboard for each service

---

**Last Updated**: April 2026
**Status**: Ready for Deployment ✓
