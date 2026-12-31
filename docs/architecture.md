# Unifye architecture

[Project overview](../README.md) · [Schema design](Schema%20design.md) · [API](api.md) · [Setup](setup.md)

Unifye runs as a React single-page application and an Express API. MongoDB holds account data and shared content. Cloudinary stores uploaded files. Google Calendar holds personal schedule events.

```mermaid
flowchart LR
    Student[Student browser] --> Web[React and React Router]
    Web -->|Axios requests| API[Express API]
    API -->|Mongoose| DB[(MongoDB)]
    API -->|Uploads| Media[Cloudinary]
    Web -->|Media URLs| Media
    Web -->|Consent| Auth[Google OAuth]
    Auth -->|Browser redirect| API
    API -->|Calendar service| Cal[Google Calendar]
```

## Where a request goes

| Layer | Responsibility | Entry point |
| --- | --- | --- |
| Browser | Mount the app, restore the session and choose a page | [main.jsx](../frontend/src/main.jsx), [App.jsx](../frontend/src/App.jsx) |
| Client services | Build requests, encode forms and attach the session token | [services/api.js](../frontend/src/services/api.js), [feature clients](../frontend/src/services) |
| HTTP | Configure request parsing, cookies, logging, allowed origins and route prefixes | [backend/index.js](../backend/index.js), [routes](../backend/routes) |
| Identity | Verify the JWT and load the current user into `req.user` | [auth.middleware.js](../backend/middleware/auth.middleware.js) |
| Application logic | Validate inputs, check ownership and shape responses | [controllers](../backend/controller) |
| Storage and integrations | Define MongoDB documents, configure uploads and call Google | [models](../backend/models), [config](../backend/config), [services](../backend/services) |

## Session lifecycle

1. [Signup and login](../backend/controller/user.controller.js) use bcrypt for passwords. A successful request returns a user and a 30-day JWT. The server also sets an HTTP-only `token` cookie.
2. The [auth client](../frontend/src/services/auth.service.js) stores a single token in local storage for signup or a remembered login and in session storage for a temporary login. If the two stores disagree at startup, the app asks the student to sign in again.
3. [AuthProvider](../frontend/src/context/AuthProvider.jsx) restores the account with `GET /users/me` and shares it through [AuthContext](../frontend/src/context/AuthContext.js). Axios uses the active tab's token. A change to the remembered account in another tab signs the old remembered session out. The server uses the cookie only when the Authorization header is absent.
4. Logout immediately clears the local login and the [route guard](../frontend/src/components/ProtectedRoute.jsx) returns to the landing page. Cookie expiry requires a successful server request. There is no server-side JWT revocation list.

Login and signup share one pending request per tab. Leaving either form, starting another sign-in or signing out cancels the previous attempt. Only the current attempt can store a token, set the active user and navigate to the Feed. The route guard remounts protected pages when the user ID changes so drafts stay with their author.

## Shared content

All signed-in users can browse posts, comments, notes, events, listings and lost/found reports. Controllers copy `collegeId` from the author when creating records. Shared list queries omit that field from their responses and do not filter by it. **User search** still restricts matches to the caller's `collegeId`.

A student can comment on or like another person's post. Edits and deletes use the owner reference on the target record. The seller controls a listing's status and the reporter controls a lost/found report's status.

Notes, Events, Marketplace and Lost & Found share [useFilteredList](../frontend/src/hooks/useFilteredList.js). It cancels superseded requests and displays results only for the current filter. When a save or deletion completes, it refreshes the filter the student is viewing.

Events, Notes, Schedule and Profile use [useDraftDialog](../frontend/src/hooks/useDraftDialog.js) to distinguish each opening of an editor. A pending save locks its fields and leaves Cancel available. Closing the editor does not cancel a submitted write. Its response cannot close a newer editor, even for the same item.

### Example — loading the feed

```mermaid
sequenceDiagram
    participant Page as Feed page
    participant API as Express
    participant DB as MongoDB
    Page->>API: GET /posts?cursor=&limit=10 with bearer token
    API->>DB: Find the authenticated user
    DB-->>API: User without password
    API->>DB: Fetch up to 11 posts, newest first, and populate authors
    DB-->>API: Posts and author summaries
    opt Page contains posts
        API->>DB: Group comment counts by visible post IDs
        DB-->>API: Counts for the page
    end
    API-->>Page: Posts with commentCount and a nextCursor or null
```

The [post controller](../backend/controller/post.controller.js) checks one extra row to decide whether to show **Load more**. The cursor marks the last visible post by creation time and ID. New posts can arrive or the boundary post can be deleted without shifting the next page. Publishing prepends the saved post locally. Other browsers see the post on their next refresh.

[PostCard](../frontend/src/components/feed/PostCard.jsx) sends one comment at a time per post. Students can keep typing while a reply is in flight. A successful send clears only the submitted draft. Adding or removing a reply refreshes the thread and cancels the previous read.

### Uploads

[Posts](../backend/controller/post.controller.js), [market listings](../backend/controller/market.controller.js) and [lost/found reports](../backend/controller/lostFound.controller.js) use Formidable and temporary files. Profile photos and event covers use Multer with Cloudinary storage. [Notes](../backend/controller/note.controller.js) buffer one file in memory, check its type and stream it to Cloudinary.

MongoDB stores file URLs and, for some models, Cloudinary identifiers. The browser loads those URLs directly. Removing a MongoDB document and deleting an uploaded asset are separate operations. See [media cleanup](Schema%20design.md#media-cleanup) for the current limitations.

## Personal schedule

Campus events live in the `events` collection. Schedule uses the connected account's primary Google Calendar. The two features do not synchronize.

```mermaid
sequenceDiagram
    participant UI as Schedule page
    participant API as Express
    participant DB as MongoDB
    participant Google as Google OAuth and Calendar
    UI->>API: GET /schedule/connect
    API->>DB: Store pending state hash, session, user, challenge and expiry
    API-->>UI: Consent URL and PKCE verifier
    UI->>UI: Keep verifier in session storage
    UI->>Google: Open consent page
    Google-->>UI: Redirect browser with code and state
    UI->>API: GET /auth/google/callback
    API->>DB: Check state and expiry, stage code once
    API-->>UI: Redirect to /schedule with one-time ticket in fragment
    UI->>API: POST /schedule/connect/complete with ticket and verifier
    API->>DB: Verify session, user, ticket, challenge and expiry, consume attempt
    API->>Google: Exchange authorization code with verifier
    Google-->>API: OAuth credentials
    API->>DB: Upsert GoogleToken by userId
    API-->>UI: Connection confirmed
    UI->>API: GET /schedule
    API->>DB: Look up credentials for req.user
    API->>Google: List primary calendar events
    Google-->>API: Calendar events
    API-->>UI: Event array
```

- [Google authorization](../backend/services/googleAuth.service.js) creates an OAuth client per request. Each attempt lasts ten minutes. Only the authenticated completion step can save a grant. Refreshed credentials are saved against the original record's ID and update timestamp so a newer connection takes precedence.
- [Calendar operations](../backend/services/schedule.service.js) fetch every page for the visible day, week or month, expand recurring events and order them by start time. Navigating to another range cancels the previous browser request. Timed writes use `Asia/Kolkata` and ISO timestamps.
- The [editor](../frontend/src/components/Schedule/AddScheduleModal.jsx) preserves original timestamps for unchanged fields, prefers the existing UTC offset within a repeated hour and rejects times skipped by a daylight saving change. It preserves [Google's all-day dates and exclusive end](https://developers.google.com/workspace/calendar/api/v3/reference/events) while showing students the first and last included days.
- The [schedule controller](../backend/controller/schedule.controller.js) returns a connection prompt on reads when a grant is missing or revoked. Writes fail until the student connects. See [schedule responses](api.md#personal-schedule).
- The [calendar page](../frontend/src/components/Schedule/SchedulePage.jsx) accepts a grouped response, but the current API returns a single personal event array. The College Schedule tab has no separate data source.

## Before deploying

Deploy the API and frontend together. Keep the callback query out of proxy logs and protect database access and backups. Google credentials are stored as strings. See the [deployment notes](setup.md#deployment) and [Google's OAuth guide](https://developers.google.com/identity/protocols/oauth2/web-server).
