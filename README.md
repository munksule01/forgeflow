# ForgeFlow

An AI-powered builder's toolkit for validating ideas, tracking progress, and maintaining momentum through daily accountability.

## Overview

ForgeFlow helps builders:
- **Validate ideas** with AI (IdeaForge) - Get ruthless feedback on startup concepts
- **Track daily progress** (Daily Checkin) - Receive personalized AI coaching
- **Build streaks** (StreakTracker) - Maintain momentum with visual progress tracking
- **Public accountability** (PublicLog) - Share your journey and build in public
- **Define briefs** (BuildBrief) - Create structured project plans

## Tech Stack

### Client
- **React 18** - UI library
- **Vite** - Build tool and dev server
- **React Router** - Client-side routing
- **Tailwind CSS** - Utility-first styling

### Server
- **Node.js + Express** - API framework
- **PostgreSQL** (Neon) - Database
- **Google Gemini** - Primary AI for coaching & feedback
- **DeepSeek Chat** - Fallback AI provider
- **pg** - PostgreSQL client

### Testing
- **Jest** - Server testing framework
- **Supertest** - HTTP assertion library
- **fast-check** - Property-based testing

## Project Structure

```
wdc_hackathon/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── context/        # React context providers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
├── server/                 # Express API
│   ├── routes/             # API endpoints
│   ├── db/                 # Database setup & schema
│   ├── lib/                # Utilities (e.g., streak calculation)
│   ├── __tests__/          # Test suite
│   ├── index.js            # Entry point
│   └── package.json
├── render.yaml             # Deployment config
└── README.md
```

## Setup & Installation

### Prerequisites
- Node.js 18+
- PostgreSQL database (or Neon account for PostgreSQL hosting)

### Environment Variables

Create a `.env` file in the `server/` directory:

```
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/forgeflow

# API Keys
GEMINI_API_KEY=your_google_gemini_api_key
DEEPSEEK_API_KEY=your_deepseek_api_key

# Server Config
PORT=3001
CLIENT_URL=http://localhost:5173

# Optional
NODE_ENV=development
```

### Database Setup

1. Create PostgreSQL database:
```bash
createdb forgeflow
```

2. Run schema:
```bash
psql forgeflow < server/db/schema-mysql.sql
```

### Client Setup

```bash
cd client
npm install
npm run dev
```

Client runs on `http://localhost:5173`

### Server Setup

```bash
cd server
npm install
npm run dev
```

Server runs on `http://localhost:3001`

## API Endpoints

### Forge (Idea Validation)
- `POST /api/forge` - Submit idea for AI analysis
  - Body: `{ username, idea }`
  - Returns: `{ projectId, brief }`

### Check-in (Daily Coaching)
- `POST /api/checkin` - Submit daily check-in with AI coaching
  - Body: `{ username, projectId, entry, mood }`
  - Returns: `{ coachResponse, streak }`

### Log (Public Accountability)
- `GET /api/log/:username` - Get user's public check-in log
  - Returns: `{ username, streak, checkins }`

## Core Components

### IdeaForge
Submit a startup idea and receive AI-powered analysis covering:
- Summary of the idea
- Strengths & weaknesses
- Market & execution risks
- Actionable improvements
- Step-by-step execution plan
- Verdict (strong/average/weak)

### DailyCheckin
Log what you built today and get personalized AI coaching:
- Acknowledgment of progress
- Unblocking suggestions if stuck
- Momentum tips if flowing
- Tomorrow's micro-step

### StreakTracker
Visual streak counting showing consecutive days of check-ins for a project.

### PublicLog
Share your journey publicly. Check-ins appear with streak count and dates.

## Testing

Run server tests:
```bash
npm test
```

Tests include:
- Unit tests for streaks, validation, and integrity
- Integration tests for API routes
- Property-based tests for edge cases

## Deployment

Deploy with Render using `render.yaml`:
```bash
git push  # Auto-deploys on push
```

Or manually deploy:
```bash
npm run build  # Client
npm start      # Server
```

## Contributing

1. Create a feature branch
2. Make changes
3. Run tests: `npm test`
4. Commit with clear messages
5. Push and open PR

## License

MIT

## Support

For questions or issues, create a GitHub issue or reach out to the team.
