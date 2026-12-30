const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Readable } = require("node:stream");
const { Types } = require("mongoose");
const cloudinary = require("../config/cloudinary");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Note = require("../models/Note");
const MarketItem = require("../models/MarketItem");
const LostFound = require("../models/LostFound");
const posts = require("../controller/post.controller");
const comments = require("../controller/comment.controller");
const notes = require("../controller/note.controller");
const market = require("../controller/market.controller");
const reports = require("../controller/lostFound.controller");

const owner = new Types.ObjectId();
const id = new Types.ObjectId();
const image = "https://res.cloudinary.com/demo/image/upload/v123/Unify/";
const cases = [
  {
    Model: Post, remove: posts.deletePost, ownerField: "authorId",
    fields: { public_id: "clip", imageUrl: "https://example.invalid/video/upload/clip.mp4" },
    cleanup: ["comments", "video clip"],
  },
  {
    Model: Note, remove: notes.deleteNote, ownerField: "uploadedBy",
    fields: { attachments: [
      { public_id: "old", fileUrl: "https://example.invalid/raw/upload/old.pdf" },
      { public_id: "current", fileUrl: image + "Notes/current.pdf" },
    ] },
    cleanup: ["raw old", "image current"],
  },
  {
    Model: MarketItem, remove: market.deleteItem, ownerField: "sellerId",
    fields: { images: [image + "Market/book.jpg", image + "Market/watch.jpg"],
      imagePublicIds: ["Unify/Market/book", "Unify/Market/watch"] },
    cleanup: ["image Unify/Market/book", "image Unify/Market/watch"],
  },
  {
    Model: LostFound, remove: reports.deleteLostFound, ownerField: "postedBy",
    fields: { public_id: "Unify/LostFound/keys", imageUrl: image + "LostFound/keys.jpeg" },
    cleanup: ["image Unify/LostFound/keys"],
  },
];

function request(handler, req = {}) {
  return new Promise((resolve, reject) => {
    const res = {
      status(code) { this.code = code; return this; },
      json(body) { resolve({ status: this.code, body }); },
    };
    Object.assign(req, {
      params: { postId: id, itemId: id, noteId: id, id },
      user: { _id: owner, collegeId: "campus" },
    });
    Promise.resolve(handler(req, res)).catch(reject);
  });
}

function fixture(t, spec, { failDelete, failCleanup, missing, fields = spec.fields } = {}) {
  const { Model, ownerField } = spec;
  const calls = [];
  t.mock.method(cloudinary, "config", () => ({ cloud_name: "demo" }));
  const remove = t.mock.method(Model.collection, "findOneAndDelete", async () => {
    calls.push("delete");
    if (failDelete) throw new Error("Database did not confirm deletion");
    return missing ? null : { _id: id, [ownerField]: owner, ...fields };
  });
  t.mock.method(Model.collection, "findOne", async () => null);
  t.mock.method(Comment.collection, "deleteMany", async filter => {
    calls.push(filter.postId.equals(id) ? "comments" : "wrong post");
    if (failCleanup) throw new Error("Comment cleanup failure");
    return { deletedCount: 2 };
  });
  t.mock.method(cloudinary.uploader, "destroy", async (publicId, options) => {
    calls.push(options.resource_type + " " + publicId);
    if (failCleanup) throw new Error("Storage offline");
    return { result: "ok" };
  });
  const warn = t.mock.method(console, "warn", () => {});
  return { calls, remove, warn };
}

for (const spec of cases) {
  const { Model, ownerField } = spec;

  test(Model.modelName + " leaves all files and comments intact if deletion fails", async t => {
    const { calls } = fixture(t, spec, { failDelete: true });
    assert.equal((await request(spec.remove)).status, 500);
    assert.deepEqual(calls, ["delete"]);
  });

  test(Model.modelName + " cleans up only after an owner-scoped deletion", async t => {
    const { calls, remove } = fixture(t, spec);
    assert.equal((await request(spec.remove)).status, 200);
    assert.deepEqual(remove.mock.calls[0].arguments[0], { _id: id, [ownerField]: owner });
    assert.deepEqual(calls, ["delete", ...spec.cleanup]);
  });

  test(Model.modelName + " skips cleanup when a concurrent deletion already won", async t => {
    const { calls } = fixture(t, spec, { missing: true });
    assert.equal((await request(spec.remove)).status, 404);
    assert.deepEqual(calls, ["delete"]);
  });

  test(Model.modelName + " reports a committed delete and attempts all cleanup during an outage", async t => {
    const { calls, warn } = fixture(t, spec, { failCleanup: true });
    assert.equal((await request(spec.remove)).status, 200);
    assert.deepEqual(calls, ["delete", ...spec.cleanup]);
    assert.equal(warn.mock.callCount(), spec.cleanup.length);
  });
}

test("comments left by a failed cleanup are hidden after post deletion", async t => {
  t.mock.method(Post.collection, "findOne", async () => null);
  const find = t.mock.method(Comment.collection, "find", () => ({ toArray: async () => [] }));
  assert.equal((await request(comments.getCommentsByPost)).status, 404);
  assert.equal(find.mock.callCount(), 0);
});

test("legacy Marketplace cleanup accepts only known images from this cloud and folder", async t => {
  const fields = { images: [
    image + "Market/item.jpg", image + "LostFound/foreign.jpg",
    image.replace("/demo/", "/elsewhere/") + "Market/other.jpg",
    image.replace("res.cloudinary.com", "example.invalid") + "Market/item.jpg",
    "broken",
  ] };
  const { calls } = fixture(t, cases[2], { fields });
  assert.equal((await request(market.deleteItem)).status, 200);
  assert.deepEqual(calls, ["delete", "image Unify/Market/item"]);
});

test("legacy Lost & Found reports can remove their own image using its stored URL", async t => {
  const fields = { imageUrl: image + "LostFound/car-key.jpg" };
  const { calls } = fixture(t, cases[3], { fields });
  assert.equal((await request(reports.deleteLostFound)).status, 200);
  assert.deepEqual(calls, ["delete", "image Unify/LostFound/car-key"]);
});

for (const [Model, create, file, extra] of [
  [LostFound, reports.createLostFound, "image", { type: "lost", location: "Library", date: "2030-10-14" }],
  [MarketItem, market.createItem, "images", { price: "150", category: "Books" }],
]) {
  test(Model.modelName + " persists the exact storage ID during a multipart upload", async t => {
    const form = new FormData();
    for (const [field, value] of Object.entries({ title: "Textbook", description: "Blue", ...extra })) {
      form.set(field, value);
    }
    form.set(file, new Blob(["demo"], { type: "image/png" }), "book.png");
    const body = new Response(form);
    const data = Buffer.from(await body.arrayBuffer());
    const req = Object.assign(Readable.from([data]), {
      method: "POST",
      headers: { "content-type": body.headers.get("content-type"), "content-length": String(data.length) },
    });
    const storedId = "Unify/" + Model.modelName + "/actual-id";
    t.mock.method(cloudinary.uploader, "upload", async () => ({
      public_id: storedId, secure_url: "https://example.invalid/photo.png",
    }));
    const insert = t.mock.method(Model.collection, "insertOne", async doc => ({ insertedId: doc._id }));
    const response = await request(create, req);
    assert.equal(response.status, 201, JSON.stringify(response.body));
    const [saved] = insert.mock.calls[0].arguments;
    if (Model === LostFound) assert.equal(saved.public_id, storedId);
    else assert.deepEqual([...saved.imagePublicIds], [storedId]);
  });
}
