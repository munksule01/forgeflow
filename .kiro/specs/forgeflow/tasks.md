# Implementation Tasks: ForgeFlow

## Task List

- [x] 1. Project Scaffolding
  - [x] 1.1 Initialize client (React + Vite + Tailwind)
  - [x] 1.2 Initialize server (Node.js + Express)
  - [x] 1.3 Create .env.example and render.yaml
  - [x] 1.4 Create PostgreSQL schema file

- [x] 2. Database Layer
  - [x] 2.1 Create schema.sql with users, projects, checkins tables
  - [x] 2.2 Create db connection module (server/db/index.js)

- [x] 3. Backend Routes
  - [x] 3.1 Implement POST /api/forge (forge.js)
  - [x] 3.2 Implement POST /api/checkin with streak logic (checkin.js)
  - [x] 3.3 Implement GET /api/log/:username (log.js)
  - [x] 3.4 Wire up Express server (index.js) with CORS and routes

- [x] 4. Frontend Components
  - [x] 4.1 Set up App.jsx with React Router and shared context
  - [x] 4.2 Build Landing page
  - [x] 4.3 Build IdeaForge page
  - [x] 4.4 Build BuildBrief page
  - [x] 4.5 Build DailyCheckin page with StreakTracker
  - [x] 4.6 Build PublicLog page

- [x] 5. Styling
  - [x] 5.1 Apply dark industrial forge theme (Tailwind) across all components

- [ ] 6. Tests
  - [x] 6.1 Write unit tests for backend routes (Jest)
  - [x] 6.2 Write streak calculation unit tests
  - [x] 6.3 Write property-based tests (fast-check) for streak logic (P4, P5, P6)
  - [x] 6.4 Write property-based tests for input validation (P2, P3, P9)
  - [x] 6.5 Write property-based tests for data integrity (P7, P8, P10, P11)
