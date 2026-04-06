# Requirements Document

## Introduction

ForgeFlow is a full-stack web application that helps builders turn vague ideas into structured plans and then holds them accountable through daily check-ins. The app has two core stages: **Forge** (idea stress-testing via Claude AI to produce a Build Brief) and **Flow** (daily check-ins with AI coaching, streak tracking, and a public progress log). The system uses React + Vite on the frontend, Node.js + Express on the backend, PostgreSQL for persistence, and the Claude API for AI interactions.

---

## Glossary

- **Builder**: A user of ForgeFlow who submits ideas and performs daily check-ins.
- **Build_Brief**: A structured JSON document produced by the Forge stage containing problem, solution, gaps, MVP scope, first steps, and encouragement.
- **Forge_Stage**: The first stage of ForgeFlow where a rough idea is stress-tested by Claude and a Build_Brief is produced.
- **Flow_Stage**: The second stage of ForgeFlow where the Builder performs daily check-ins and receives AI coaching.
- **Check_In**: A daily submission by a Builder containing a text entry of what was built and a mood value.
- **Mood**: A categorical value representing the Builder's current state: `stuck`, `okay`, or `flowing`.
- **Streak**: A count of consecutive days on which a Builder has submitted at least one Check_In for a given project.
- **Coach_Response**: A 3–4 sentence AI-generated response from Claude acting as an accountability coach.
- **Public_Log**: A publicly accessible page displaying a Builder's build history and streak for a given project.
- **Forge_API**: The backend endpoint at `POST /api/forge`.
- **Checkin_API**: The backend endpoint at `POST /api/checkin`.
- **Log_API**: The backend endpoint at `GET /api/log/:username`.
- **System**: The ForgeFlow application as a whole (frontend + backend + database).
- **Claude_Client**: The Anthropic Claude API integration within the backend.

---

## Requirements

### Requirement 1: Idea Submission and Forge Stage

**User Story:** As a Builder, I want to submit a rough idea and have it stress-tested by AI, so that I receive a structured Build Brief that clarifies my problem, solution, MVP, and first steps.

#### Acceptance Criteria

1. THE System SHALL provide a text input area on the IdeaForge page where a Builder can enter a rough idea of any length.
2. WHEN a Builder submits a non-empty idea via the "Forge It" button, THE Forge_API SHALL send the idea to the Claude_Client using the Stage 1 Forge Prompt template.
3. WHEN the Claude_Client returns a valid response, THE Forge_API SHALL parse the response as JSON and return a Build_Brief object containing `problem`, `solution`, `gaps`, `mvp`, `first_steps`, and `encouragement` fields.
4. IF a Builder attempts to submit an empty or whitespace-only idea, THEN THE System SHALL prevent submission and display a validation message.
5. IF the Claude_Client returns an error or malformed JSON, THEN THE Forge_API SHALL return an HTTP 502 error response with a descriptive error message.
6. WHEN a Build_Brief is successfully returned, THE System SHALL persist the Build_Brief as a JSON value in the `projects` table associated with the authenticated Builder's user record.

---

### Requirement 2: Build Brief Display

**User Story:** As a Builder, I want to view my generated Build Brief in a clear, structured format, so that I can understand the stress-test results and begin executing.

#### Acceptance Criteria

1. WHEN a Build_Brief is available, THE System SHALL display the `problem`, `solution`, `gaps`, `mvp`, `first_steps`, and `encouragement` fields on the BuildBrief page.
2. THE System SHALL render the Build_Brief content using a monospace font to distinguish it from standard UI text.
3. WHEN a Builder navigates to the BuildBrief page without a valid Build_Brief in state, THE System SHALL redirect the Builder to the IdeaForge page.

---

### Requirement 3: Daily Check-In Submission

**User Story:** As a Builder, I want to submit a daily check-in describing what I built and how I'm feeling, so that I receive personalized coaching and my streak is tracked.

#### Acceptance Criteria

1. THE System SHALL provide a text input and a mood selector (with values `stuck`, `okay`, `flowing`) on the DailyCheckin page.
2. WHEN a Builder submits a non-empty check-in entry with a selected mood, THE Checkin_API SHALL send the entry, mood, and the associated Build_Brief context to the Claude_Client using the Stage 2 Coach Prompt template.
3. WHEN the Claude_Client returns a valid Coach_Response, THE Checkin_API SHALL persist the Check_In record (entry, mood, coach_response, streak_day, user_id, project_id, created_at) to the `checkins` table.
4. WHEN a Check_In is persisted, THE Checkin_API SHALL return the Coach_Response and the updated Streak value to the frontend.
5. IF a Builder attempts to submit a check-in with an empty entry, THEN THE System SHALL prevent submission and display a validation message.
6. IF the Claude_Client returns an error during check-in, THEN THE Checkin_API SHALL return an HTTP 502 error response with a descriptive error message.

---

### Requirement 4: Streak Tracking

**User Story:** As a Builder, I want my daily check-in streak to be tracked automatically, so that I can see my momentum and stay motivated.

#### Acceptance Criteria

1. WHEN a Builder submits a Check_In, THE System SHALL calculate the current Streak by counting consecutive calendar days on which the Builder has submitted at least one Check_In for the same project.
2. WHEN a Builder submits a Check_In on a day with no prior Check_In for that project, THE System SHALL increment the Streak by 1.
3. WHEN a Builder submits more than one Check_In on the same calendar day for the same project, THE System SHALL keep the Streak value unchanged for subsequent submissions that day.
4. WHEN a Builder has not submitted a Check_In for more than one consecutive calendar day, THE System SHALL reset the Streak to 1 on the next submission.
5. THE System SHALL display the current Streak count on the StreakTracker component.

---

### Requirement 5: Public Progress Log

**User Story:** As a Builder, I want a public shareable page showing my build history and streak, so that I can share my progress with others and stay publicly accountable.

#### Acceptance Criteria

1. WHEN a request is made to `GET /api/log/:username`, THE Log_API SHALL return all Check_In records and the current Streak for the specified username.
2. WHEN the username does not exist in the `users` table, THE Log_API SHALL return an HTTP 404 response.
3. THE System SHALL render the public log at the route `/log/:username` displaying the Builder's check-in history and current Streak.
4. THE System SHALL display the public log without requiring the viewer to be authenticated.
5. WHEN check-in records are returned, THE System SHALL display each Check_In's entry text, mood, coach_response, streak_day, and created_at timestamp on the PublicLog page.

---

### Requirement 6: User Identity

**User Story:** As a Builder, I want a username associated with my projects and check-ins, so that my data is persisted and my public log is addressable.

#### Acceptance Criteria

1. THE System SHALL store each Builder as a record in the `users` table with a unique `username` and a `created_at` timestamp.
2. WHEN a Builder provides a username that already exists, THE System SHALL associate new projects and check-ins with the existing user record.
3. THE System SHALL associate each project with exactly one user via a `user_id` foreign key in the `projects` table.
4. THE System SHALL associate each check-in with exactly one user and one project via `user_id` and `project_id` foreign keys in the `checkins` table.

---

### Requirement 7: Frontend Navigation and Routing

**User Story:** As a Builder, I want clear navigation between the landing page, forge stage, build brief, daily check-in, and public log, so that I can move through the app without confusion.

#### Acceptance Criteria

1. THE System SHALL provide a landing page with a "Start Forging" call-to-action that navigates to the IdeaForge page.
2. THE System SHALL implement client-side routing for the routes: `/` (landing), `/forge` (IdeaForge), `/brief` (BuildBrief), `/checkin` (DailyCheckin), and `/log/:username` (PublicLog).
3. WHEN a Builder completes the Forge stage, THE System SHALL automatically navigate to the BuildBrief page.
4. WHEN a Builder completes a Check_In submission, THE System SHALL display the Coach_Response and updated Streak on the DailyCheckin page without navigating away.

---

### Requirement 8: Visual Design and Theming

**User Story:** As a Builder, I want the app to have a dark industrial forge aesthetic, so that the experience feels focused, powerful, and motivating.

#### Acceptance Criteria

1. THE System SHALL apply a dark near-black background color across all pages.
2. THE System SHALL use amber and orange accent colors for interactive elements, highlights, and call-to-action buttons.
3. THE System SHALL use a monospace font for Build_Brief output and a bold display font for page headings.
4. THE System SHALL apply consistent Tailwind CSS utility classes to implement the forge/fire visual theme across all components.

---

### Requirement 9: Backend API and Environment Configuration

**User Story:** As a developer, I want the backend to be configurable via environment variables and deployable to Render, so that the app can be hosted reliably.

#### Acceptance Criteria

1. THE System SHALL read `ANTHROPIC_API_KEY`, `DATABASE_URL`, `PORT`, and `CLIENT_URL` from environment variables at startup.
2. THE System SHALL configure CORS on the Express server to allow requests only from the origin specified by `CLIENT_URL`.
3. THE System SHALL listen on the port specified by the `PORT` environment variable, defaulting to `3001` if not set.
4. THE System SHALL provide a `.env.example` file listing all required environment variables without values.
5. THE System SHALL provide a `render.yaml` deployment configuration file for Render hosting of the frontend static site, backend web service, and PostgreSQL database.

---

### Requirement 10: Database Schema

**User Story:** As a developer, I want a well-defined PostgreSQL schema, so that all data is stored consistently and relationships are enforced.

#### Acceptance Criteria

1. THE System SHALL define a `users` table with columns: `id` (serial primary key), `username` (unique, not null), `created_at` (timestamp with default now()).
2. THE System SHALL define a `projects` table with columns: `id` (serial primary key), `user_id` (foreign key to users), `brief` (JSONB, not null), `created_at` (timestamp with default now()).
3. THE System SHALL define a `checkins` table with columns: `id` (serial primary key), `user_id` (foreign key to users), `project_id` (foreign key to projects), `entry` (text, not null), `mood` (varchar, not null), `coach_response` (text), `streak_day` (integer), `created_at` (timestamp with default now()).
4. THE System SHALL enforce referential integrity via foreign key constraints between `projects.user_id → users.id` and `checkins.user_id → users.id` and `checkins.project_id → projects.id`.
