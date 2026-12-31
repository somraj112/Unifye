const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Readable, Writable } = require("node:stream");
const { Types } = require("mongoose");
const { uploader } = require("../config/cloudinary");
const Note = require("../models/Note");
const Post = require("../models/Post");
const Event = require("../models/Event");
const User = require("../models/User");
const { getNotes, updateNote, uploadNote } = require("../controller/note.controller");
const { updatePost } = require("../controller/post.controller");
const { updateEvent, deleteEvent } = require("../controller/event.controller");
const { updateProfile } = require("../controller/user.controller");

const owner = new Types.ObjectId();
const original = "https://example.invalid/image/upload/original.png";
const replacement = "https://example.invalid/image/upload/new.png";
const cases = {
  note: {
    Model: Note, handler: updateNote, field: "file", text: "title",
    record: {
      uploadedBy: owner, title: "Notes", subject: "Design", semester: "3",
      attachments: [{ fileName: "original.png", fileUrl: original, fileType: "image", public_id: "original" }],
    },
  },
  post: {
    Model: Post, handler: updatePost, field: "image", text: "content",
    record: { authorId: owner, content: "Post", imageUrl: original, public_id: "original" },
  },
  event: {
    Model: Event, handler: updateEvent, field: "image", text: "title",
    record: {
      createdBy: owner, imageUrl: original, public_id: "original", title: "Event",
      description: "Study group", type: "Academic", location: "Library",
      startDate: new Date(), endDate: new Date(), startTime: "09:00", endTime: "10:00",
    },
  },
  profile: {
    Model: User, handler: updateProfile, field: "avatar", text: "bio",
    record: {
      _id: owner, avatarUrl: original, public_id: "original", name: "Test",
      email: "student@example.invalid", password: "unused", department: "Design", year: "1",
    },
  },
};

// Exercise the actual multipart parsers and Mongoose save logic without external services.
async function edit(t, spec, scenario, overrides = {}, fields = {}) {
  const { Model, handler, field, text, record } = spec;
  const calls = [];
  const stored = new Model({ collegeId: "test", ...record, ...overrides }).toObject();
  t.mock.method(Model.collection, "findOne", async () => ({ ...stored }));
  if (Model === Post) t.mock.method(Post, "populate", async docs => docs);
  t.mock.method(Model.collection, "updateOne", async (filter, update) => {
    calls.push("save");
    if (scenario === "save failure") throw new Error("Database rejected write");
    Object.assign(stored, update.$set);
    if (scenario === "unknown result") {
      throw Object.assign(new Error("Lost acknowledgement"), { name: "MongoNetworkError" });
    }
    return { matchedCount: 1, modifiedCount: 1 };
  });
  if (scenario !== "success") t.mock.method(console, "error", () => {});
  const warnings = t.mock.method(console, "warn", () => {});

  function upload() {
    calls.push("upload");
    if (scenario === "upload failure") throw new Error("Upload failed");
    return { secure_url: replacement, public_id: "new", resource_type: "image", bytes: 3 };
  }
  t.mock.method(uploader, "upload", async () => upload());
  t.mock.method(uploader, "upload_stream", (options, callback) => new Writable({
    write(chunk, encoding, done) { done(); },
    final(done) {
      try { callback(null, upload()); } catch (err) { callback(err); }
      done();
    },
  }));
  t.mock.method(uploader, "destroy", async (id, options) => {
    calls.push(`remove ${options.resource_type} ${id}`);
    if (scenario === "cleanup failure") throw new Error("Cleanup failed");
    return { result: "ok" };
  });

  const form = new FormData();
  form.set(text, "Edited");
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  if (field && scenario !== "text only") {
    form.set(field, new Blob(["png"], { type: "image/png" }), "new.png");
  }
  const multipart = new Response(form);
  const bytes = Buffer.from(await multipart.arrayBuffer());
  const req = Object.assign(Readable.from([bytes]), {
    method: Model === Post || Model === Event ? "PUT" : "PATCH",
    params: { noteId: stored._id, postId: stored._id, eventId: stored._id },
    user: { _id: scenario === "non-owner" ? new Types.ObjectId() : owner },
    headers: {
      "content-length": String(bytes.length),
      "content-type": multipart.headers.get("content-type"),
    },
  });
  const response = await new Promise((resolve, reject) => {
    const res = {
      status(code) { this.code = code; return this; },
      json(body) { resolve({ status: this.code, body }); },
    };
    Promise.resolve(handler(req, res)).catch(reject);
  });
  const id = Model === Note ? stored.attachments[0]?.public_id : stored.public_id;
  const url = Model === Note ? stored.attachments[0]?.fileUrl : stored.avatarUrl || stored.imageUrl;
  return { ...response, calls, id, url, stored, warnings: warnings.mock.callCount() };
}

for (const spec of Object.values(cases)) {
  const name = spec.Model.modelName;
  test(`${name} saves the replacement before removing the original`, async t => {
    const result = await edit(t, spec, "success");
    assert.equal(result.status, 200, JSON.stringify(result.body));
    assert.deepEqual(result.calls, ["upload", "save", "remove image original"]);
    assert.equal(result.id, "new");
    assert.equal(result.url, replacement);
  });

  test(`${name} keeps the original if uploading fails`, async t => {
    const result = await edit(t, spec, "upload failure");
    assert.ok(result.status >= 400);
    assert.deepEqual(result.calls, ["upload"]);
    assert.equal(result.url, original);
  });

  test(`${name} removes only the replacement if saving fails`, async t => {
    const result = await edit(t, spec, "save failure");
    assert.ok(result.status >= 400);
    assert.deepEqual(result.calls, ["upload", "save", "remove image new"]);
    assert.equal(result.id, "original");
    assert.equal(result.url, original);
  });

  test(`${name} keeps the committed replacement if cleanup fails`, async t => {
    const result = await edit(t, spec, "cleanup failure");
    assert.equal(result.status, 200);
    assert.equal(result.url, replacement);
    assert.deepEqual(result.calls, ["upload", "save", "remove image original"]);
    assert.equal(result.warnings, 1);
  });

  test(`${name} text edits leave media alone`, async t => {
    const result = await edit(t, spec, "text only");
    assert.equal(result.status, 200);
    assert.deepEqual(result.calls, ["save"]);
    assert.equal(result.url, original);
  });
}

const linkOnly = { attachments: [], externalLink: "https://example.invalid/notes" };
const noteWithoutFile = { ...cases.note, field: null };
const pdfs = ["image", "raw"].map(type => ({
  public_id: type, fileType: "pdf", fileName: "old.pdf",
  fileUrl: `https://example.invalid/${type}/upload/old.pdf`,
}));

test("A link replaces all uploaded note files before cleaning up image and raw PDFs", async t => {
  const result = await edit(t, noteWithoutFile, "success", { attachments: pdfs }, {
    externalLink: `  ${linkOnly.externalLink}  `,
  });
  assert.equal(result.status, 200);
  assert.equal(result.stored.externalLink, linkOnly.externalLink);
  assert.deepEqual(result.stored.attachments, []);
  assert.equal(result.body.note.attachments.length, 0);
  assert.deepEqual(result.calls, ["save", "remove image image", "remove raw raw"]);
});

for (const scenario of ["save failure", "unknown result"]) {
  test(`A link replacement preserves uploaded files on ${scenario}`, async t => {
    const result = await edit(t, noteWithoutFile, scenario, {}, { externalLink: linkOnly.externalLink });
    assert.equal(result.status, 500);
    assert.deepEqual(result.calls, ["save"]);
    if (scenario === "save failure") assert.equal(result.url, original);
  });
}

test("A cleanup error never republishes the old attachment", async t => {
  const result = await edit(t, noteWithoutFile, "cleanup failure", {}, { externalLink: linkOnly.externalLink });
  assert.equal(result.status, 200);
  assert.equal(result.body.note.attachments.length, 0);
  assert.deepEqual(result.stored.attachments, []);
  assert.equal(result.warnings, 1);
});

test("Legacy link notes keep stale attachment data out of list and edit responses", async t => {
  const legacy = { ...cases.note.record, externalLink: linkOnly.externalLink };
  t.mock.method(Note.collection, "find", () => ({ toArray: async () => [legacy, cases.note.record] }));
  t.mock.method(Note, "populate", async docs => docs);
  const res = {
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; },
  };
  await getNotes({ query: {} }, res);
  assert.equal(res.code, 200);
  assert.equal(res.body[0].externalLink, linkOnly.externalLink);
  assert.deepEqual(res.body[0].attachments, []);
  assert.equal(res.body[1].attachments[0].fileUrl, original);
  const result = await edit(t, cases.note, "text only", legacy);
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.note.attachments, []);
  assert.deepEqual(result.calls, ["save"]);
});

test("Clearing a legacy link cannot revive its replaced file", async t => {
  const result = await edit(t, cases.note, "text only", { externalLink: linkOnly.externalLink }, { externalLink: "" });
  assert.equal(result.status, 400);
  assert.deepEqual(result.calls, []);
});

test("A file-only edit with an empty link field preserves the existing file", async t => {
  const result = await edit(t, cases.note, "text only", {}, { externalLink: "" });
  assert.equal(result.status, 200);
  assert.equal(result.url, original);
  assert.deepEqual(result.calls, ["save"]);
});

for (const externalLink of ["https://", "file:///local.pdf"]) {
  test(`Rejecting ${externalLink} leaves the note and its existing file untouched`, async t => {
    const result = await edit(t, cases.note, "text only", {}, { externalLink });
    assert.equal(result.status, 400);
    assert.equal(result.url, original);
    assert.deepEqual(result.calls, []);
  });
}

test("Conflicting sources cannot replace a note", async t => {
  const result = await edit(t, cases.note, "success", {}, { externalLink: linkOnly.externalLink });
  assert.equal(result.status, 400);
  assert.deepEqual(result.calls, []);
});

test("Creating a note rejects blank fields and conflicting sources before uploading", async t => {
  const upload = t.mock.method(uploader, "upload_stream", () => { throw new Error("Unexpected upload"); });
  const create = t.mock.method(Note, "create", async () => {});
  for (const fields of [{ title: "   " }, { subject: "   " }, { externalLink: linkOnly.externalLink }]) {
    const req = {
      headers: {}, file: { mimetype: "image/png" },
      body: { title: "Week 1", subject: "Math", ...fields },
    };
    const status = await new Promise(resolve => uploadNote(req, {
      status(code) { this.code = code; return this; },
      json() { resolve(this.code); },
    }));
    assert.equal(status, 400);
  }
  assert.equal(upload.mock.callCount(), 0);
  assert.equal(create.mock.callCount(), 0);
});

test("Clearing a note's only link without a replacement returns 400 before writing", async t => {
  const result = await edit(t, cases.note, "text only", linkOnly, { externalLink: "   " });
  assert.equal(result.status, 400);
  assert.match(result.body.msg, /file.*link/i);
  assert.deepEqual(result.calls, []);
});

test("A metadata-only edit preserves a note's link", async t => {
  const result = await edit(t, cases.note, "text only", linkOnly);
  assert.equal(result.status, 200);
  assert.equal(result.body.note.externalLink, linkOnly.externalLink);
  assert.deepEqual(result.calls, ["save"]);
});

test("An uploaded file replaces a note's link", async t => {
  const result = await edit(t, cases.note, "success", linkOnly, { externalLink: "" });
  assert.equal(result.status, 200);
  assert.equal(result.body.note.externalLink, "");
  assert.equal(result.url, replacement);
  assert.deepEqual(result.calls, ["upload", "save"]);
});

test("An uploaded file also replaces a link when the client omits the link field", async t => {
  const result = await edit(t, cases.note, "success", linkOnly);
  assert.equal(result.status, 200);
  assert.equal(result.stored.externalLink, "");
  assert.equal(result.url, replacement);
});

test("Note cleanup handles both current and legacy PDFs", async t => {
  const result = await edit(t, cases.note, "success", { attachments: pdfs });
  assert.deepEqual(result.calls, ["upload", "save", "remove image image", "remove raw raw"]);
});

test("An unconfirmed write preserves both files", async t => {
  const result = await edit(t, cases.note, "unknown result");
  assert.equal(result.status, 500);
  assert.deepEqual(result.calls, ["upload", "save"]);
  assert.equal(result.warnings, 1);
});

test("A non-owner cannot upload a replacement event cover", async t => {
  const result = await edit(t, cases.event, "non-owner");
  assert.equal(result.status, 403);
  assert.deepEqual(result.calls, []);
});

test("Replacing a video cleans up the video resource", async t => {
  const result = await edit(t, cases.post, "success", {
    imageUrl: "https://example.invalid/video/upload/original.mp4",
  });
  assert.deepEqual(result.calls, ["upload", "save", "remove video original"]);
});

test("Replacing a legacy avatar without a stored ID skips cleanup", async t => {
  const result = await edit(t, cases.profile, "success", { public_id: undefined });
  assert.equal(result.status, 200);
  assert.equal(result.id, "new");
  assert.deepEqual(result.calls, ["upload", "save"]);
});

test("A matching public ID is never removed", async t => {
  const result = await edit(t, cases.event, "success", { public_id: "new" });
  assert.deepEqual(result.calls, ["upload", "save"]);
});

test("A failed event deletion keeps the cover", async t => {
  const event = new Event(cases.event.record);
  t.mock.method(Event, "findById", async () => event);
  t.mock.method(event, "deleteOne", async () => { throw new Error("Deletion failed"); });
  const destroy = t.mock.method(uploader, "destroy", async () => {});
  const res = {
    status(code) { this.code = code; return this; },
    json() {},
  };
  await deleteEvent({ params: { eventId: event._id }, user: { _id: owner } }, res);
  assert.equal(res.code, 500);
  assert.equal(destroy.mock.callCount(), 0);
});
