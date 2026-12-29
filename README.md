# EventX — Hackathon Registration & Team Management

A complete React + Vite + Tailwind frontend, Express REST API, and Supabase/PostgreSQL backend.

## Architecture

- `client/`: React, Vite, Tailwind CSS, React Router, Supabase browser client.
- `server/`: Express API. Validates Supabase access tokens and uses a server-only Supabase service-role key.
- `schema.sql`: Database tables, indexes, RLS policies, profile trigger, and sample events.

## Requirements

- Node.js 20 or newer (Node 22 LTS recommended)
- npm
- A Supabase project

## 1. Create the Supabase project

Create a project at https://supabase.com/dashboard. In **Project Settings → API**, copy:
- Project URL
- anon / publishable key
- service_role / secret key (server only)

Never put the service-role key in the client `.env` or commit it to source control.

## 2. Create the database

Open **SQL Editor → New query** in Supabase, paste the complete contents of `schema.sql`, and run it.

The script creates the profile, events, registrations, teams, and team-members tables, policies, and three sample events. It is designed for a fresh EventX schema. If you already have tables with these names, review/backup them before running.

## 3. Configure environment variables

From the project root:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

On Windows PowerShell, use:

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

Fill in the values:

`server/.env`
- `SUPABASE_URL`: Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: server-only service-role key
- `PORT`: API port, default 5000
- `CLIENT_ORIGIN`: Vite origin, default http://localhost:5173

`client/.env`
- `VITE_SUPABASE_URL`: same project URL
- `VITE_SUPABASE_ANON_KEY`: anon / publishable key
- `VITE_API_URL`: `http://localhost:5000`

## 4. Install dependencies

Open two terminals from the EventX project root.

Terminal 1:

```bash
cd server
npm install
```

Terminal 2:

```bash
cd client
npm install
```

## 5. Run the application

Terminal 1:

```bash
cd server
npm run dev
```

Terminal 2:

```bash
cd client
npm run dev
```

Open http://localhost:5173.

## 6. Configure Supabase Auth

In Supabase **Authentication → URL Configuration**:
- Site URL: `http://localhost:5173`
- Add `http://localhost:5173/**` to Redirect URLs if required by your project configuration.

For a simple local test, you can disable email confirmation under **Authentication → Providers → Email**. In a real deployment, keep email confirmation enabled and configure SMTP.

## API endpoints

| Method | Endpoint | Auth | Purpose |
|---|---|---:|---|
| GET | `/api/health` | No | Health check |
| GET | `/api/events` | No | List events |
| POST | `/api/registrations` | Yes | Register current user |
| GET | `/api/registrations/me` | Yes | Current user's registrations |
| POST | `/api/teams` | Yes | Create team for a registered event |
| GET | `/api/teams/me` | Yes | Teams the current user leads or belongs to |
| PATCH | `/api/teams/:id` | Yes | Rename a team (leader only) |
| DELETE | `/api/teams/:id` | Yes | Delete a team (leader only) |
| POST | `/api/teams/:id/members` | Yes | Add a registered participant by email (leader only) |
| DELETE | `/api/teams/:id/members/:userId` | Yes | Remove a non-leader member (leader only) |

Protected endpoints require `Authorization: Bearer <supabase_access_token>`.

## Acceptance test checklist

1. Sign up with an email/password. Confirm the account is created in Supabase Auth.
2. Log in and confirm the navigation changes to show Dashboard and Logout.
3. Open the events page and confirm the three seeded hackathons appear.
4. Register for one event. Confirm the UI shows success.
5. Register for the same event again (or repeat the POST request). The API should return HTTP `409` with `You are already registered for this event.`
6. Open Dashboard. Confirm your registration appears.
7. Create a team for that registered event. The creator becomes the leader/member.
8. Rename the team. Confirm it persists after refresh.
9. Add another user's email after that user signs up and registers for the same event. Confirm the member appears.
10. Log in as a non-leader. They can view a team they belong to but cannot rename or delete it; API returns `403`.
11. Log out. Open `/dashboard` directly; the app redirects to `/login`.
12. Call a protected API without a token; it returns `401`.

Example unauthorized test:

```bash
curl -i http://localhost:5000/api/registrations/me
```

Example duplicate-registration test (replace token and event UUID):

```bash
curl -i -X POST http://localhost:5000/api/registrations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{"event_id":"EVENT_UUID"}'
```

## Security notes

- The client only receives the Supabase anon/publishable key.
- The API validates the bearer token with Supabase Auth `getUser(token)`; it does not trust a user ID sent by the browser.
- Database calls in the API use a service-role client, so API authorization checks are essential. RLS remains enabled for direct authenticated client access.
- RLS policies are defense-in-depth for direct Supabase access. The API's service-role key bypasses RLS by design.
- For production, add rate limiting, structured logging, HTTPS, stricter CORS origins, monitoring, and email verification. Store secrets in your hosting provider's secret manager.
