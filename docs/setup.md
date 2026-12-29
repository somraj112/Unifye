# Configuration and troubleshooting

[Quick start](../README.md#run-locally) · [Architecture](architecture.md) · [API reference](api.md)

Start with the quick start for local development. Registration, text posts, comments and notes with external links work with MongoDB and a JWT secret. File uploads and personal schedules each use a separate provider.

## Environment files

Copy [backend/.env.example](../backend/.env.example) to `backend/.env` and [frontend/.env.example](../frontend/.env.example) to `frontend/.env`. Keep existing values if you already have local files. Restart the affected app after changing settings.

| Backend variable | Local value or purpose |
| --- | --- |
| `MONGO_URI` | Required. Defaults in the example to `mongodb://127.0.0.1:27017/unifye`. A hosted MongoDB URI also works. |
| `JWT_SECRET` | Required for signing and verifying sessions. Use a private random value and keep it consistent across API instances. |
| `PORT` | Express listens on `5001` by default. |
| `FRONTEND_URL` | Browser origin such as `http://localhost:5173`, without a trailing slash. Used for CORS and Calendar redirects. |
| `NODE_ENV` | Use `development` locally. In `production`, signup and login set secure cookies with `SameSite=None`. |
| `CLOUDINARY_NAME` | Cloud name for media uploads. |
| `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Credentials for the same Cloudinary account. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Web application OAuth credentials for Calendar. |
| `GOOGLE_REDIRECT_URI` | Exact API callback URL. Locally use `http://localhost:5001/auth/google/callback`. |

The frontend reads **`VITE_API_BASE_URL`** and falls back to `http://localhost:5001`. Use the API origin without an `/api` suffix. This value is included in the browser build. Keep database credentials, signing secrets and provider credentials in the backend only.

## Uploads

1. Fill in all three Cloudinary settings from the same account. [Cloudinary configuration](../backend/config/cloudinary.js) reads them at startup.
2. Restart the API. Create a post with a small test image and reload the feed. Check that the image still displays.
3. Test a note separately with a small PDF or image. The server accepts one file up to 15 MiB. If a PDF uploads but fails to open, check the delivery URL and the account's PDF delivery settings.

The API uses folders under `Unify/` for profiles, posts, events, notes, marketplace images and reports. Review [media cleanup](Schema%20design.md#media-cleanup) when removing test data.

## Google Calendar

1. Enable the Google Calendar API in the project used for the OAuth client. Configure a web application client and allow your test account to use the consent screen.
2. Register the exact backend callback URL from `GOOGLE_REDIRECT_URI`. Set the matching client ID and secret in the backend. The app requests `https://www.googleapis.com/auth/calendar.events`.
3. Check that `FRONTEND_URL` matches the browser origin exactly, including the port. Use the same hostname throughout, since `localhost` and `127.0.0.1` have separate browser storage. Restart the API, sign in to Unifye and choose **Connect Google Calendar** on Schedule.
4. After consent, the browser should return to `/schedule`. For a write test, use a test calendar account and create a future event. Edits and deletions here change that account's actual primary Google Calendar.

The **callback** goes to the API on port 5001. The **return page** is the React app on port 5173. Finish consent in the same tab and login within ten minutes. If verification fails, start a fresh connection from Schedule. The [schedule response guide](api.md#connection-states) explains connection and permission errors.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| API responds briefly, then exits | Check the API terminal for a MongoDB connection error. Confirm the database is reachable and `MONGO_URI` includes the intended database name. |
| Browser blocks requests | Compare the exact browser origin with `FRONTEND_URL`. Express also allows `http://localhost:5173` and `http://localhost:3000`. A different port or `127.0.0.1` is a different origin. |
| Requests go to the wrong server | Check `VITE_API_BASE_URL`, restart Vite locally or rebuild the frontend for deployment. |
| Protected pages return 401 | Check `JWT_SECRET` and sign in again. Changing the signing secret invalidates old tokens. |
| Calendar asks to reconnect | Repeat consent. For `GOOGLE_CONFIG`, check the server's three Google settings and whether the Calendar API is enabled. |
| Two test accounts appear to share a session | Use separate browser profiles. Tabs on the same origin can share cookies and local storage. |
| A new post is missing from another browser | Refresh the feed, then check that both clients use the same API and database. Shared lists update on fetch. |

## Deployment

These are the deployment targets supported by the repository. Actual hosting and credentials are environment-specific.

- **Web** — Run `npm ci` and `npm run build` in `frontend/`. Serve `frontend/dist/` as static files. Set `VITE_API_BASE_URL` before building. [vercel.json](../frontend/vercel.json) supplies the single-page fallback for direct requests to routes such as `/feed` and `/privacy`.
- **API** — Run `npm ci --omit=dev` and `npm start` in `backend/`, or build the [Dockerfile](../backend/Dockerfile) from the repository root with `docker build -t unifye-api ./backend`. The image runs as the Node user and defaults to port 5001. Supply environment variables at runtime. A database on the host needs an address reachable from the container.
- **Origins** — Set the deployed frontend and API origins, configure HTTPS and register the deployed API callback with Google. Review the [Calendar connection notes](architecture.md#before-deploying).
- **Release** — Deploy the frontend and API together. If automatic index creation is disabled, create the [declared indexes](Schema%20design.md#collections-and-indexes) for Feed ordering and Calendar connection lookup and expiry.
- **Verification** — Check the API root and database connection log, load a deep link directly, sign in with a test account and repeat the feed, upload and Calendar checks for the integrations you enabled.
