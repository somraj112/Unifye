# Schema design

[Project overview](../README.md) · [Architecture](architecture.md) · [API](api.md)

Unifye defines nine [Mongoose models](../backend/models). The eight persistent models use ObjectId keys and timestamps. The temporary CalendarConnection model uses a session digest as its key and an explicit expiry date.

## Relationships

```mermaid
erDiagram
    User ||--o{ Post : authors
    User ||--o{ Comment : writes
    Post ||--o{ Comment : receives
    User }o--o{ Post : likes
    User }o--o{ Comment : likes
    User ||--o{ Event : creates
    User ||--o{ Note : uploads
    Note ||--o{ Attachment : embeds
    User ||--o{ MarketItem : lists
    User ||--o{ LostFound : reports
    User ||--o| GoogleToken : connects
    User ||--o{ CalendarConnection : starts
```

`Attachment` is embedded in a note. Likes are arrays of user IDs on posts and comments. Every other relationship uses an ObjectId reference. MongoDB does not automatically cascade deletes through these references.

## Collections and indexes

The table lists indexes declared by the models in addition to the standard `_id` index. Fields have separate ascending indexes unless indicated otherwise.

| Model | Collection | Indexed fields | Owner or account reference |
| --- | --- | --- | --- |
| [User](../backend/models/User.js) | `users` | `email` (unique) | The account itself |
| [Post](../backend/models/Post.js) | `posts` | `collegeId`, compound `{ createdAt: -1, _id: -1 }` | `authorId` |
| [Comment](../backend/models/Comment.js) | `comments` | `postId`, `collegeId` | `authorId` |
| [Event](../backend/models/Event.js) | `events` | `collegeId` | `createdBy` |
| [Note](../backend/models/Note.js) | `notes` | `tags`, `collegeId` | `uploadedBy` |
| [MarketItem](../backend/models/MarketItem.js) | `marketitems` | `collegeId` | `sellerId` |
| [LostFound](../backend/models/LostFound.js) | `lostfounds` | `collegeId` | `postedBy` |
| [GoogleToken](../backend/models/GoogleToken.js) | `googletokens` | `userId` (unique) | `userId` |
| [CalendarConnection](../backend/models/CalendarConnection.js) | `calendarconnections` | `stateHash` (unique), `expiresAt` (TTL, 0 seconds) | `userId` |

**Shared fields.** Each of the six shared content models requires its owner reference and a string `collegeId`. The server takes both from the authenticated user. The college ID is metadata on shared records. Only the user search endpoint uses it to limit matches. There is no separate College collection.

## Field reference

The tables below omit the common fields above. Field types are strings unless marked otherwise.

### User

| Field | Rules |
| --- | --- |
| `name` | Required and trimmed |
| `email` | Required, lowercased and unique |
| `password` | Required bcrypt hash, excluded from queries by default |
| `collegeId`, `department`, `year` | Required strings. Multiple accounts can have the same college ID. |
| `avatarUrl`, `public_id`, `bio` | Avatar URL, Cloudinary identifier and bio. Default to empty strings. |

### Post and Comment

| Model | Field | Rules |
| --- | --- | --- |
| Post | `content` | Required, trimmed, maximum 1,000 characters |
| Post | `imageUrl`, `public_id` | Optional Cloudinary URL and identifier, default to empty strings |
| Comment | `content` | Required, trimmed, maximum 500 characters |
| Comment | `postId` | Required ObjectId referencing Post |
| Both | `likes` | Array of ObjectIds referencing User, initially empty |

The [feed query](../backend/controller/post.controller.js) calculates `commentCount` from the comments collection. Once MongoDB confirms removal of the post, the API removes its comments by `postId`. Comment reads check that the parent still exists, so replies stay hidden if cleanup fails. A student can delete their own comment independently.

### Event

| Field | Rules |
| --- | --- |
| `title`, `description`, `location` | Required. The model trims the title. |
| `startDate`, `endDate` | Required calendar dates. The API combines each day with its campus clock time when checking the duration. |
| `startTime`, `endTime` | Required `HH:mm` strings. New and rescheduled events must end after they start. |
| `type` | Required. One of `Cultural`, `Sports`, `Academic`, `Workshop`, `Other`, `Technical` |
| `maxParticipants` | Optional number with minimum 1 when supplied |
| `imageUrl`, `public_id`, `requirements` | Cover URL, Cloudinary identifier and requirements. Default to empty strings. |

The participant limit is event metadata. There is no registration or attendance collection.

### Note

| Field | Rules |
| --- | --- |
| `title`, `subject`, `semester` | Required. The model trims the title. Creation substitutes `N/A` for a missing semester. |
| `tags` | Array of strings. The controller accepts a list or comma-separated text. |
| `externalLink` | Trimmed, defaults to an empty string |
| `attachments` | Array of up to five embedded documents. The note requires an attachment or an external link. |

Each attachment requires `fileUrl`, `fileType` and `fileName`. Its optional `public_id` defaults to an empty string. Embedded attachments have no individual `_id`.

The [upload controller](../backend/controller/note.controller.js) accepts one HTTP(S) link or one PDF or image up to 15 MiB. It sets `fileType` to `pdf` or `image`. A new file replaces the attachment array and clears the link. A new link empties the array. Older notes containing both sources return an empty attachment list without changing stored files on read.

### MarketItem

| Field | Rules |
| --- | --- |
| `title`, `description`, `category` | Required. The model trims the title and accepts a free-text category. |
| `price` | Required number, minimum 0 |
| `images` | Array of Cloudinary URL strings |
| `imagePublicIds` | Cloudinary identifiers in the same order as `images`. Older listings may have only URLs. |
| `status` | `available` by default, or `sold` |

### LostFound

| Field | Rules |
| --- | --- |
| `title`, `description`, `location` | Required. The model trims the title. |
| `date` | Required date of the loss or discovery |
| `type` | Required, either `lost` or `found` |
| `status` | `open` by default, or `resolved` |
| `imageUrl`, `public_id` | Cloudinary URL and identifier, both empty by default |

### CalendarConnection

Each login can have one pending consent. The document stores a digest of the session token as `_id`, the initiating `userId`, a random state's digest in `stateHash`, a PKCE `codeChallenge` and `expiresAt`. A valid callback adds the short-lived Google `code` and `ticketHash`. Both verification steps enforce the ten-minute deadline even if MongoDB has yet to remove an expired record. Completion atomically removes the record before contacting Google.

### GoogleToken

| Field | Rules |
| --- | --- |
| `userId` | Required unique ObjectId referencing User |
| `accessToken`, `refreshToken` | Optional credential strings |
| `expiryDate` | Optional date used to determine when credentials need refreshing |

The [authorization service](../backend/services/googleAuth.service.js) updates or inserts one record per user. A reconnect that omits the refresh token keeps the existing one. Google stores the calendar events. MongoDB has no Schedule collection.

## Media cleanup

Posts, note attachments, event covers and profile photos store Cloudinary IDs. The [media service](../backend/services/media.service.js) removes the old upload only after the replacement is saved. A rejected insert or replacement triggers cleanup of the new uploads. A failed Marketplace batch also removes images uploaded earlier in that request. If the database loses its acknowledgement, the service retains the files for review. Cleanup failures are logged and can leave unused files in storage.

Feed, Notes, Marketplace and Lost & Found use a single MongoDB operation to check ownership and delete the record. Only the request that receives the deleted record proceeds with cleanup. A failed or unconfirmed delete leaves uploads and comments alone. If a cleanup step fails after deletion, the API logs a warning and still returns success for the completed deletion.

New listings and reports store the public IDs returned by Cloudinary. For older URL-only records, cleanup accepts only standard Cloudinary image URLs from the configured cloud and the matching `Unify/Market` or `Unify/LostFound` folder. Unrecognized URLs are skipped. Earlier deletions that left uploads behind need separate review because their database records are gone.
