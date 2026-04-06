# Design Document: ForgeFlow

## Overview

ForgeFlow is a full-stack web application with two distinct user journeys:

- **Forge**: A Builder submits a rough idea → the backend sends it to Claude using a structured prompt → Claude returns a Build Brief JSON → the brief is stored in PostgreSQL and displayed to the Builder.
- **Flow**: A Builder submits daily check-ins (text + mood) → the backend enriches the request with the Build Brief context → Claude returns a coaching response → the check-in is stored and the streak is updated.

The system is composed of a React + Vite SPA (client), a Node.js + Express REST API (server), a PostgreSQL database, and the Anthropic Claude API as an external AI service. All components are deployed on Render.

---

## Architecture

```mermaid
graph TD
    subgraph Client [React SPA - Render Static Site]
        Landing
        IdeaForge
        BuildBrief
        DailyCheckin
        StreakTracker
        PublicLog
    end

    subgraph Server [Express API - Render Web Service]
        ForgeRoute[POST /api/forge]
        CheckinRoute[POST /api/checkin]
        LogRoute[GET /api/log/:username]
    end

    subgraph DB [PostgreSQL - Render]
        Users[(users)]
        Projects[(projects)]
        Checkins[(checkins)]
    end

    Claude[Anthropic Claude API]

    IdeaForge -->|POST /api/forge| ForgeRoute
    DailyCheckin -->|POST /api/checkin| CheckinRoute
    PublicLog -->|GET /api/log/:username| LogRoute

    ForgeRoute -->|Forge Prompt| Claude
    CheckinRoute -->|Coach Prompt| Claude

    ForgeRoute --> Projects
    CheckinRoute --> Checkins
    LogRoute --> Users
    LogRoute --> Checkins
    Projects --> Users
    Checkins --> Users
    Checkins --> Projects
```

**Request flow — Forge stage:**
1. Client POSTs `{ username, idea }` to `/api/forge`
2. Server upserts user by username, calls Claude with Forge Prompt
3. Claude returns Build Brief JSON
4. Server inserts project row with `brief` JSONB, returns `{ projectId, brief }`
5. Client stores brief in React state, navigates to `/brief`

**Request flow — Flow stage:**
1. Client POSTs `{ username, projectId, entry, mood }` to `/api/checkin`
2. Server fetches project brief, calculates streak, calls Claude with Coach Prompt
3. Claude returns Coach Response text
4. Server inserts check-in row, returns `{ coachResponse, streak }`
5. Client displays response inline on DailyCheckin page

---

## Components and Interfaces

### Frontend Components

#### `App.jsx`
- Sets up React Router with routes: `/`, `/forge`, `/brief`, `/checkin`, `/log/:username`
- Holds shared state: `{ username, projectId, brief }` passed via React Context or props

#### `Landing.jsx` (page at `/`)
- Renders hero section with "Start Forging" CTA button
- Navigates to `/forge` on click

#### `IdeaForge.jsx` (page at `/forge`)
- State: `idea` (string), `loading` (bool), `error` (string|null)
- Renders: username input, textarea for idea, "Forge It" button
- On submit: validates non-empty idea, POSTs to `/api/forge`, navigates to `/brief` on success
- Displays inline error on API failure

#### `BuildBrief.jsx` (page at `/brief`)
- Props/context: `brief` (BuildBrief object)
- Renders each field of the Build Brief in structured sections
- Uses monospace font (`font-mono`) for brief content
- Redirects to `/forge` if no brief in context

#### `DailyCheckin.jsx` (page at `/checkin`)
- State: `entry` (string), `mood` ('stuck'|'okay'|'flowing'), `coachResponse` (string|null), `streak` (number|null), `loading` (bool), `error` (string|null)
- Renders: entry textarea, mood selector (3 buttons), "Submit Check-In" button
- On submit: validates non-empty entry, POSTs to `/api/checkin`, displays coach response inline

#### `StreakTracker.jsx` (sub-component used in DailyCheckin)
- Props: `streak` (number)
- Renders streak count with fire/flame visual indicator

#### `PublicLog.jsx` (page at `/log/:username`)
- Fetches from `/api/log/:username` on mount
- Renders: username header, current streak, list of check-ins (entry, mood badge, coach response, date)
- No authentication required

### Backend Routes

#### `POST /api/forge` — `server/routes/forge.js`

Request body:
```json
{ "username": "string", "idea": "string" }
```

Response (200):
```json
{
  "projectId": 1,
  "brief": {
    "problem": "string",
    "solution": "string",
    "gaps": ["string"],
    "mvp": "string",
    "first_steps": ["string"],
    "encouragement": "string"
  }
}
```

Error responses:
- `400` — missing or empty `idea` / `username`
- `502` — Claude API error or malformed JSON response

Logic:
1. Validate request body
2. Upsert user: `INSERT INTO users (username) VALUES ($1) ON CONFLICT (username) DO UPDATE SET username = EXCLUDED.username RETURNING id`
3. Build Forge Prompt with `idea`
4. Call Claude API (`claude-sonnet-4`, max_tokens: 1024)
5. Parse response as JSON, validate required fields
6. Insert project: `INSERT INTO projects (user_id, brief) VALUES ($1, $2) RETURNING id`
7. Return `{ projectId, brief }`

#### `POST /api/checkin` — `server/routes/checkin.js`

Request body:
```json
{ "username": "string", "projectId": 1, "entry": "string", "mood": "stuck|okay|flowing" }
```

Response (200):
```json
{ "coachResponse": "string", "streak": 5 }
```

Error responses:
- `400` — missing fields or invalid mood value
- `404` — project not found
- `502` — Claude API error

Logic:
1. Validate request body (mood must be one of `stuck`, `okay`, `flowing`)
2. Fetch project brief from DB
3. Calculate streak (see Streak Calculation below)
4. Build Coach Prompt with brief context + entry + mood
5. Call Claude API
6. Insert check-in row with `streak_day = calculatedStreak`
7. Return `{ coachResponse, streak }`

#### `GET /api/log/:username` — `server/routes/log.js`

Response (200):
```json
{
  "username": "string",
  "streak": 5,
  "checkins": [
    {
      "id": 1,
      "entry": "string",
      "mood": "flowing",
      "coach_response": "string",
      "streak_day": 5,
      "created_at": "2025-01-01T00:00:00Z"
    }
  ]
}
```

Error responses:
- `404` — username not found

Logic:
1. Look up user by username
2. Fetch all check-ins for that user ordered by `created_at DESC`
3. Calculate current streak from check-in history
4. Return combined response

---

## Data Models

### PostgreSQL Schema

```sql
-- users
CREATE TABLE users (
  id         SERIAL PRIMARY KEY,
  username   VARCHAR(50) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- projects
CREATE TABLE projects (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  brief      JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- checkins
CREATE TABLE checkins (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id     INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  entry          TEXT NOT NULL,
  mood           VARCHAR(10) NOT NULL CHECK (mood IN ('stuck', 'okay', 'flowing')),
  coach_response TEXT,
  streak_day     INTEGER,
  created_at     TIMESTAMP DEFAULT NOW()
);
```

### TypeScript-style Interface Definitions (for frontend)

```typescript
interface BuildBrief {
  problem: string;
  solution: string;
  gaps: string[];
  mvp: string;
  first_steps: string[];
  encouragement: string;
}

interface CheckIn {
  id: number;
  entry: string;
  mood: 'stuck' | 'okay' | 'flowing';
  coach_response: string;
  streak_day: number;
  created_at: string;
}

interface PublicLogResponse {
  username: string;
  streak: number;
  checkins: CheckIn[];
}
```

### Streak Calculation Algorithm

```
function calculateStreak(userId, projectId, db):
  rows = SELECT DATE(created_at) as day
         FROM checkins
         WHERE user_id = userId AND project_id = projectId
         ORDER BY day DESC

  if rows is empty: return 1

  uniqueDays = deduplicate(rows.map(r => r.day))
  today = current UTC date

  if uniqueDays[0] == today: streak already submitted today
    return count of consecutive days from uniqueDays[0] backwards

  if uniqueDays[0] == today - 1 day: continuing streak
    return count of consecutive days from uniqueDays[0] backwards + 1

  else: streak broken
    return 1
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Build Brief field completeness

*For any* valid idea string submitted to the Forge stage, the returned Build_Brief object must contain all six required fields: `problem`, `solution`, `gaps`, `mvp`, `first_steps`, and `encouragement`, and none of them may be null or empty.

**Validates: Requirements 1.3**

---

### Property 2: Empty and whitespace idea rejection

*For any* string composed entirely of whitespace characters (including the empty string), submitting it as an idea must be rejected before reaching the Claude API, and the projects table must remain unchanged.

**Validates: Requirements 1.4**

---

### Property 3: Empty check-in entry rejection

*For any* string composed entirely of whitespace characters, submitting it as a check-in entry must be rejected before reaching the Claude API, and the checkins table must remain unchanged.

**Validates: Requirements 3.5**

---

### Property 4: Streak monotonically increases on new days

*For any* sequence of check-ins submitted on strictly increasing calendar days for the same project, the `streak_day` value of each successive check-in must be exactly one greater than the previous check-in's `streak_day`.

**Validates: Requirements 4.1, 4.2**

---

### Property 5: Same-day check-ins do not increment streak

*For any* project where a check-in has already been submitted today, submitting a second check-in on the same calendar day must result in a `streak_day` equal to the streak value before the second submission.

**Validates: Requirements 4.3**

---

### Property 6: Streak resets after a missed day

*For any* project where the most recent check-in was submitted more than one calendar day ago, the next check-in's `streak_day` must equal 1.

**Validates: Requirements 4.4**

---

### Property 7: Public log returns only the requested user's check-ins

*For any* username present in the users table, the response from `GET /api/log/:username` must contain only check-in records whose `user_id` matches that user's `id`, regardless of how many other users and check-ins exist in the database.

**Validates: Requirements 5.1**

---

### Property 8: Public log 404 for unknown username

*For any* string that does not correspond to a username in the users table, `GET /api/log/:username` must return HTTP 404.

**Validates: Requirements 5.2**

---

### Property 9: Mood validation — only valid values accepted

*For any* check-in submission where the mood field is not one of `stuck`, `okay`, or `flowing`, the Checkin_API must return HTTP 400 and must not insert a row into the checkins table.

**Validates: Requirements 3.2, 3.5**

---

### Property 10: Check-in persistence round trip

*For any* valid check-in submission (non-empty entry, valid mood, existing projectId), the check-in record stored in the database must contain the same `entry`, `mood`, `user_id`, and `project_id` values that were submitted.

**Validates: Requirements 3.3**

---

### Property 11: Project-user FK integrity

*For any* project record in the projects table, the `user_id` must reference a valid row in the users table. The database must reject any insert that violates this constraint.

**Validates: Requirements 6.3, 10.4**

---

## Error Handling

| Scenario | Component | Behavior |
|---|---|---|
| Empty idea submitted | IdeaForge (client) | Show inline validation message, block API call |
| Empty check-in entry | DailyCheckin (client) | Show inline validation message, block API call |
| Claude API timeout / error | forge.js / checkin.js | Return HTTP 502 with `{ error: "AI service unavailable" }` |
| Claude returns malformed JSON | forge.js | Return HTTP 502 with `{ error: "Invalid AI response format" }` |
| Invalid mood value | checkin.js | Return HTTP 400 with `{ error: "mood must be stuck, okay, or flowing" }` |
| Project not found | checkin.js | Return HTTP 404 with `{ error: "Project not found" }` |
| Username not found | log.js | Return HTTP 404 with `{ error: "User not found" }` |
| DB connection failure | All routes | Return HTTP 500 with `{ error: "Database error" }` |
| Network error (client) | All pages | Display user-friendly error banner, allow retry |

All API errors follow the shape `{ error: "descriptive message" }`.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required and complementary:

- **Unit tests** cover specific examples, edge cases, and integration points
- **Property tests** verify universal correctness across many generated inputs

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript/Node.js)

Each property test must run a minimum of **100 iterations**.

Each test must be tagged with a comment in the format:
`// Feature: forgeflow, Property N: <property_text>`

| Property | Test Description | fast-check Arbitraries |
|---|---|---|
| P1 | Build Brief field completeness | `fc.string()` for idea, mock Claude response |
| P2 | Whitespace idea rejection | `fc.stringOf(fc.constantFrom(' ', '\t', '\n'))` |
| P3 | Whitespace entry rejection | `fc.stringOf(fc.constantFrom(' ', '\t', '\n'))` |
| P4 | Streak increments on new days | `fc.array(fc.date())` sorted ascending |
| P5 | Same-day no streak increment | `fc.date()` used twice |
| P6 | Streak resets after missed day | `fc.date()` with gap > 1 day |
| P7 | Public log user isolation | `fc.array(fc.record(...))` multi-user DB state |
| P8 | 404 for unknown username | `fc.string()` not in users table |
| P9 | Mood validation | `fc.string()` filtered to exclude valid moods |
| P10 | Check-in round trip | `fc.record({ entry: fc.string(), mood: fc.constantFrom(...) })` |
| P11 | FK integrity | Attempt insert with non-existent user_id |

### Unit Tests

Unit tests (using **Jest**) should cover:

- Forge route: valid request returns 200 with correct shape; Claude error returns 502
- Checkin route: valid request returns 200; missing fields return 400; invalid mood returns 400
- Log route: known username returns 200 with check-ins; unknown username returns 404
- Streak calculation function: unit tests for each branch (first check-in, continuation, same-day, reset)
- Frontend: BuildBrief redirects to /forge when no brief in context; DailyCheckin displays coach response after submission

### Test File Locations

```
server/
  __tests__/
    forge.test.js
    checkin.test.js
    log.test.js
    streak.test.js
client/
  src/
    __tests__/
      BuildBrief.test.jsx
      DailyCheckin.test.jsx
```
