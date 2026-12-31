# HTTP API

[Project overview](../README.md) · [Architecture](architecture.md) · [Schema design](Schema%20design.md) · [Setup](setup.md)

The local API starts at `http://localhost:5001`. [Express](../backend/index.js) mounts routes directly at the paths below. Replace each `:parameter` with an actual ID or URL-encoded value.

- **Authentication** — All routes outside the public table require a JWT. Send `Authorization: Bearer <token>`. Middleware uses the `token` cookie only when the Authorization header is absent.
- **Bodies** — Use JSON unless a row says **form**, which means `multipart/form-data`. Let the HTTP client generate the multipart boundary.
- **Results** — Shared lists return arrays by default. Feed requests with a cursor return a page object. Creates usually return HTTP 201 with a message and the new record. Edits and deletes usually return 200. Errors generally include `msg`. See the [schema guide](Schema%20design.md) for field constraints.
- **Ownership** — The server sets the author and college ID. Users may like and comment on shared posts. Only the owner can edit, delete or change the status of a shared record.

## Public endpoints

| Method | Path | Input and result |
| --- | --- | --- |
| GET | `/` | Returns `{"msg":"Unify backend is running"}`. This checks the HTTP server only. |
| POST | `/auth/signup` | Send `name`, `email`, `password`, `collegeId`, `department`, `year`. Returns `{ msg, token, user }`. |
| POST | `/auth/login` | Send `email`, `password`. Returns `{ msg, token, user }`. |
| POST | `/auth/logout` | Expires the token cookie. The client also clears its stored token. |
| GET | `/auth/google/callback` | Google redirect with `code` and `state`. Returns the browser to `/schedule#calendarTicket=…` on success or `/schedule?error=google_auth_failed` on failure. |

## Accounts

| Method | Path | Input and result |
| --- | --- | --- |
| GET | `/users/me` | Returns `{ me }` for the current user. |
| PATCH | `/users/profile` | **Form** with `bio` and/or `avatar`. Returns `{ msg, user }`. |
| GET | `/users/search/:query` | Matches name or email within the caller's college ID. Returns `{ users }`. |

## Feed and comments

| Method | Path | Input and result |
| --- | --- | --- |
| GET | `/posts` | Newest first with author summaries and `commentCount`. Defaults to 10 posts, maximum 50. |
| POST | `/posts` | **Form** with required `content` and optional `image`. |
| PUT | `/posts/:postId` | **Form** with replacement `content` and/or `image`. |
| PATCH | `/posts/:postId/like` | Toggles the user's like and returns `{ msg, liked, likesCount }`. |
| DELETE | `/posts/:postId` | Removes the post and its comments. |
| GET | `/comments/posts/:postId/comments` | Comments for the post, oldest first. |
| POST | `/comments/posts/:postId/comments` | Send `content` to add a comment. |
| PATCH | `/comments/:commentId/like` | Toggles the user's like and returns `{ msg, likesCount }`. |
| DELETE | `/comments/:commentId` | Removes the author's own comment. |

### Try a text post

In a local development shell, set `TOKEN` to a test account's login token. The following commands publish a post that other accounts can see and then fetch the feed.

```sh
API=http://localhost:5001
curl -sS -H "Authorization: Bearer $TOKEN" -F "content=Study group in the library at 4" "$API/posts"
curl -sS -H "Authorization: Bearer $TOKEN" "$API/posts"
```

To load the Feed, start with `GET /posts?cursor=&limit=10`. The response contains `{ posts, nextCursor }`. Pass the returned cursor unchanged as `cursor` on the next request. A null cursor means there are no more posts. The sort uses descending creation time and then descending post ID.

Without `cursor`, the endpoint returns an array. It accepts a one-based `page` and a positive integer `limit`. Invalid parameters or combining `page` with `cursor` return HTTP 400.

## Events

| Method | Path | Input and result |
| --- | --- | --- |
| GET | `/events` | Optional `type` and `upcoming=true` filters. Sorted by start date and time. |
| GET | `/events/:eventId` | One shared event with creator details. |
| POST | `/events` | **Form** with the event fields below. |
| PUT | `/events/:eventId` | **Form** with changed event fields. |
| DELETE | `/events/:eventId` | Deletes the creator's event. |

Creation requires `title`, `description`, `startDate`, `endDate`, `startTime`, `endTime`, `type` and `location`. Optional fields are `image`, `maxParticipants` and `requirements`. The upcoming filter compares `endDate` alone with the current instant. There is no registration endpoint.

Send dates as `YYYY-MM-DD` and times as `HH:mm`. New or rescheduled events require an end after the start, including overnight and multi-day events. Metadata edits can preserve an older event's identical start and end. A partial update uses stored values for omitted fields.

## Notes

| Method | Path | Input and result |
| --- | --- | --- |
| GET | `/notes` | Optional `subject`, `semester`, `tag` and `search` filters. Search matches literal text in the title, subject or tags, ignoring case. |
| POST | `/notes` | **Form** with `title`, `subject` and either `file` or `externalLink`. Optional `semester` and `tags`. |
| PATCH | `/notes/:noteId` | **Form** with changed fields. A new file or link replaces the previous source. |
| DELETE | `/notes/:noteId` | Removes the uploader's note and attempts attachment cleanup. |

Choose one PDF or image up to 15 MiB, or one HTTP(S) link. Send comma-separated tags when using a single text field. Omit both source fields for a metadata-only edit. Supplying a file clears the old link. Supplying a link clears the attachments and requests cloud cleanup after the save succeeds. Even on older notes with both sources, link responses omit attachment details.

The API returns 400 for an invalid link, a file and a nonempty link together, or clearing the only link without a replacement file. These requests leave the stored note intact.

## Marketplace and Lost & Found

| Method | Path | Input and result |
| --- | --- | --- |
| GET | `/market` | Optional `category` and `status` filters. |
| POST | `/market` | **Form** with `title`, `description`, `price`, `category` and optional repeated `images` fields. |
| PATCH | `/market/:itemId/status` | Send `status` as `available` or `sold`. |
| DELETE | `/market/:itemId` | Removes the seller's listing. |
| GET | `/lost-found` | Optional `type` and `status` filters. |
| POST | `/lost-found` | **Form** with `title`, `type` (`lost` or `found`), `description`, `location`, `date` and optional `image`. |
| PATCH | `/lost-found/:id/status` | Send `status` as `open` or `resolved`. |
| DELETE | `/lost-found/:id` | Removes the reporter's entry. |

Omit filters to list everything. The API uses exact matches for marketplace categories and report types. Sending `type=all` searches for that literal value.

## Personal schedule

| Method | Path | Input and result |
| --- | --- | --- |
| GET | `/schedule/connect` | Returns `{ url, codeVerifier }`. Save the verifier in session storage and open the consent URL in the same tab. |
| POST | `/schedule/connect/complete` | Send `{ ticket, codeVerifier }` using the original login. Returns `{ googleConnected: true }` after exchanging the code. |
| GET | `/schedule` | Returns all events overlapping the requested range in start order or a connection state object. |
| POST | `/schedule` | Creates an event on the primary calendar. Returns `{ msg, event }`. |
| PUT | `/schedule/:id` | Updates the Google event identified by its Calendar ID. |
| DELETE | `/schedule/:id` | Deletes the event from the connected Google Calendar. |

After consent, read the ticket from the `calendarTicket` fragment, submit it once and clear the verifier and fragment. Keep the verifier out of URLs. Each attempt expires after ten minutes. Starting again replaces the previous attempt for that session. If completion returns `GOOGLE_AUTH_FAILED`, restart from Schedule.

For `GET /schedule`, pass `start` and `end` together as ISO timestamps. The end is exclusive. A request can span up to 62 days. Omitting both parameters requests the 31 days before and after the current time. The API follows Google's page tokens for each range.

Use a Calendar event ID here. Campus event IDs from `/events` belong to MongoDB. To check a newly created event, navigate to its date in Schedule.

All-day events use `startDate` and `endDate` in `YYYY-MM-DD` format. The API end is exclusive, so an event covering February 15 only ends on February 16. The editor shows the last included day and handles that conversion. Mixed date-only and timed fields return 400. Timed events use ISO timestamps as shown below.

```json
{
  "title": "Design study group",
  "description": "Review the workshop notes",
  "location": "Library",
  "startDateTime": "2030-02-15T16:00:00+05:30",
  "endDateTime": "2030-02-15T17:00:00+05:30"
}
```

### Connection states

| Response | Meaning and next action |
| --- | --- |
| 200 with an array | Calendar is connected. An empty array means no matching events. |
| 200 with `googleConnected: false` | Read the `code`. Start consent for `GOOGLE_NOT_CONNECTED` or repeat consent for `GOOGLE_RECONNECT_REQUIRED`. |
| 401 | The Unifye session is missing or invalid. Sign in again. |
| 403 | A write needs a connection or Google denied permission. Check the response code and message. |
| 429 | Google rate or quota limit. Retry later. |
| 503 | For `GOOGLE_CONFIG`, check the server configuration. Other 503 responses can indicate a provider or network outage. |

See the [route definitions](../backend/routes) and [controllers](../backend/controller) for the full implementation.
