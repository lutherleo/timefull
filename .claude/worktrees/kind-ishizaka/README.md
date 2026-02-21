# Timefull

A scheduling app for Osiris dev meetings combining:
- **when2meet-style** availability polling with drag-to-select grid
- **Google Calendar** sync (imports busy times automatically)
- **Email RSVP** — invitees get Yes/No links in email
- **Attendance tracking** — compare RSVP vs. who actually showed up

## Stack

| | |
|---|---|
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS |
| Backend | Node.js + Express + TypeScript |
| Database | PostgreSQL via Prisma ORM |
| Auth | Google OAuth 2.0 |
| Email | Nodemailer (SMTP) |

## Setup

### 1. Prerequisites
- Node.js 20+
- PostgreSQL running locally (or connection string)

### 2. Google OAuth Credentials
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a project → Enable **Google Calendar API**
3. OAuth consent screen → add scopes: `email`, `profile`, `calendar.readonly`
4. Create OAuth 2.0 credentials → Authorized redirect URI: `http://localhost:3000/auth/google/callback`
5. Copy Client ID and Secret

### 3. Configure server

```bash
cd server
cp .env.example .env
# Fill in DATABASE_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, EMAIL_* values
```

### 4. Set up database

```bash
cd server
npm run db:migrate    # creates tables
npm run db:generate   # generates Prisma client (already done)
```

### 5. Run the app

```bash
# From root
npm run dev
# Starts server on :3000 and client on :5173
```

## How it works

### Availability polling
1. Create a meeting with a date range + hours window
2. Share the meeting URL — invitees mark their free time on the drag-select grid
3. The heatmap overlay shows which slots have the most overlap

### Google Calendar sync
- Click "Import from Google Calendar" in the grid
- Busy times from your primary calendar are auto-blocked, leaving only free slots selected

### Invitations & RSVP
1. Creator sends invites by entering emails
2. Each invitee gets an email with **Yes** and **No** links (no login required to RSVP)
3. RSVP status is tracked in the Invites tab

### Scheduling
1. Creator picks the best time from the availability heatmap
2. Fills in the datetime + duration → clicks "Schedule & notify"
3. Meeting moves to SCHEDULED, all invitees get a confirmation email

### Attendance tracking
1. After the meeting, creator marks it COMPLETED
2. In the Attendance tab, toggle each person as present/absent
3. Stats show: total invited, said YES, actually attended, no-shows
