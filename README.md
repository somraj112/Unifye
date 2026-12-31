<h1 align="center">
  <img src="design/unifye-logo.svg" alt="Unifye" width="260">
</h1>

<p align="center"><strong>Your campus, in the loop.</strong></p>
<p align="center">
  <a href="#run-locally">Quick start</a> ·
  <a href="docs/architecture.md">Architecture</a> ·
  <a href="docs/Schema%20design.md">Schema design</a> ·
  <a href="docs/api.md">API</a> ·
  <a href="docs/setup.md">Configuration</a>
</p>

Unifye brings campus conversations, study materials, events and secondhand listings together. Students can share a set of notes, find a club meetup or report a missing charger. They can also connect Google Calendar to manage their own schedule.

## What students can do

| Area | Route | What it does |
| --- | --- | --- |
| Feed | `/feed` | Post text and images, comment and like posts or replies. |
| Events | `/events` | Publish events with dates, times and locations, then browse by type. |
| Notes | `/notes` | Share a PDF, image or link and find materials by subject, semester or tag. |
| Marketplace | `/market` | List items with photos and prices and browse by category. |
| Lost & Found | `/lost-found` | Report lost or found items and mark a report resolved. |
| Schedule | `/schedule` | View, create, edit and delete events on a connected Google Calendar. |

**Who sees what?** The first five areas share content across all signed-in accounts, including accounts with different college IDs. Owners control edits, status changes and deletion. Schedule uses the signed-in student's connected calendar. Publishing a campus event does not add it to personal calendars.

## Run locally

Use **Node.js 24** with npm and a running MongoDB instance. The backend Dockerfile also uses Node 24. Run these commands from the repository root. Each app has its own lockfile.

### 1. Install and configure

```sh
npm ci --prefix backend
npm ci --prefix frontend
cp -n backend/.env.example backend/.env
cp -n frontend/.env.example frontend/.env
```

Set `JWT_SECRET` in `backend/.env` to a fresh value. You can generate one locally with the following command.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The example uses `mongodb://127.0.0.1:27017/unifye`. Change `MONGO_URI` if your database is elsewhere. Leave the Cloudinary and Google credentials empty for a first run with text posts and link-based notes. See [configuration and troubleshooting](docs/setup.md) to enable uploads and Calendar.

### 2. Start both apps

Run the API in one terminal.

```sh
npm --prefix backend run dev
```

Run the web app in a second terminal.

```sh
npm --prefix frontend run dev
```

Open [localhost:5173](http://localhost:5173). Check [localhost:5001](http://localhost:5001/) for the API response and look for `MongoDB Connected` in the API terminal. The root endpoint only confirms that Express is responding.

### 3. Try the shared feed

Create a test account, publish a text post and open a second browser profile. Sign up with a different email and college ID. The second account should see the post and be able to comment. Refresh the first account's feed to see the reply. Opening Schedule on a new account should offer to connect Google Calendar.

## Project guide

| Guide | Start here when you want to… |
| --- | --- |
| [Architecture](docs/architecture.md) | Trace a request through React, Express, MongoDB and external services. |
| [Schema design](docs/Schema%20design.md) | Check fields, relationships, indexes and deletion behavior across nine models. |
| [API reference](docs/api.md) | Look up request fields, filters, permissions and response formats. |
| [Configuration](docs/setup.md) | Set up integrations, troubleshoot local development or prepare a deployment. |
| [Frontend](frontend/README.md) | Find pages, UI components, branding, route guards and API clients. |

The [React frontend](frontend/src) uses Vite, Tailwind CSS, React Router, Axios and FullCalendar. The [Express API](backend/index.js) uses Mongoose for MongoDB, Cloudinary for uploads and the Google Calendar API for personal events. The [design folder](design) contains the logo and icon originals.

## Checks

Run these from the repository root after installing dependencies.

```sh
node --test backend/test/*.test.js
npm --prefix frontend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

The [backend tests](backend/test) cover account selection, ownership, deletion, upload cleanup, Feed pagination, Notes attachment privacy, event duration and Google Calendar. The [frontend tests](frontend/test) exercise account switching, offline logout, overlapping filters, draft preservation, comment submission, upload retries, likes, note attachments, event edits and Calendar navigation. Both suites use simulated services and run without live credentials. The frontend build writes to `frontend/dist/`.

The [Calendar tests](frontend/test/schedule.test.jsx) use `America/Los_Angeles` for repeated and skipped hours, so these cases run even on machines without daylight saving changes.

## Current limits

The event registration and marketplace contact buttons are placeholders. The College Schedule tab has no timetable source yet.
