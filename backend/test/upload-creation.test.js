const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Readable, Writable } = require("node:stream");
const { Types } = require("mongoose");
const { uploader } = require("../config/cloudinary");
const { createPost } = require("../controller/post.controller");
const { createItem } = require("../controller/market.controller");
const { createLostFound } = require("../controller/lostFound.controller");
const { createEvent } = require("../controller/event.controller");
const { uploadNote } = require("../controller/note.controller");

const cases = {
  post: {
    Model: require("../models/Post"), create: createPost, field: "image",
    fields: { content: "Concert highlights" },
    files: ["video"],
  },
  market: {
    Model: require("../models/MarketItem"), create: createItem, field: "images",
    fields: { title: "Book", description: "Like new", price: "0", category: "Books" },
    files: ["image", "image"],
  },
  report: {
    Model: require("../models/LostFound"), create: createLostFound, field: "image",
    fields: { title: "Keys", description: "Blue ring", type: "found", location: "Hall", date: "2030-06-05" },
    files: ["image"],
  },
  event: {
    Model: require("../models/Event"), create: createEvent, field: "image",
    fields: {
      title: "Concert", description: "Open mic", type: "Cultural", location: "Hall",
      startDate: "2030-06-05", startTime: "14:00", endDate: "2030-06-05", endTime: "16:00",
    },
    files: ["image"],
  },
  note: {
    Model: require("../models/Note"), create: uploadNote, field: "file",
    fields: { title: "Data structures", subject: "CSE", semester: "3" },
    files: ["image"],
  },
};

// Exercise both real multipart parsers and Mongoose validation. Only storage
// requests and the final database write are replaced.
async function request(t, spec, scenario, changes = {}) {
  const calls = [];
  let count = 0;
  function upload() {
    const resource_type = spec.files[count++];
    calls.push("upload " + count);
    if (scenario === "partial" && count === 2) throw new Error("Second upload failed");
    return {
      public_id: "new-" + count, resource_type, bytes: 3,
      secure_url: "https://example.invalid/" + resource_type + "/upload/new-" + count,
    };
  }
  t.mock.method(uploader, "upload", async () => upload());
  t.mock.method(uploader, "upload_stream", (options, callback) => new Writable({
    write(chunk, encoding, done) { done(); },
    final(done) { callback(null, upload()); done(); },
  }));
  t.mock.method(uploader, "destroy", async (id, options) => {
    calls.push("remove " + options.resource_type + " " + id);
    if (scenario === "cleanup failure") throw new Error("Cleanup failed");
    return { result: "ok" };
  });
  t.mock.method(spec.Model.collection, "insertOne", async doc => {
    calls.push("insert");
    if (scenario === "unconfirmed") {
      throw Object.assign(new Error("Lost acknowledgement"), { name: "MongoNetworkError" });
    }
    if (scenario !== "success") throw new Error("Insert rejected");
    return { insertedId: doc._id };
  });
  const warnings = t.mock.method(console, "warn", () => {});
  if (scenario !== "success") t.mock.method(console, "error", () => {});

  const form = new FormData();
  for (const [key, value] of Object.entries({ ...spec.fields, ...changes })) form.set(key, value);
  form.set("public_id", "someone-elses-file");
  for (const type of spec.files) {
    const video = type === "video";
    form.append(spec.field, new Blob(["abc"], { type: video ? "video/mp4" : "image/png" }),
      video ? "clip.mp4" : "file.png");
  }
  const body = new Response(form);
  const data = Buffer.from(await body.arrayBuffer());
  const req = Object.assign(Readable.from([data]), {
    method: "POST",
    headers: { "content-type": body.headers.get("content-type"), "content-length": String(data.length) },
    user: { _id: new Types.ObjectId(), collegeId: "test" },
  });
  const response = await new Promise((resolve, reject) => {
    const res = {
      status(code) { this.code = code; return this; },
      json(body) { resolve({ status: this.code, body }); },
    };
    Promise.resolve(spec.create(req, res)).catch(reject);
  });
  return { ...response, calls, warnings: warnings.mock.callCount() };
}

for (const spec of Object.values(cases)) {
  const name = spec.Model.modelName;
  const beforeCleanup = [...spec.files.map((_, i) => "upload " + (i + 1)), "insert"];

  test(name + " removes only this request's new uploads after a rejected insert", async t => {
    const result = await request(t, spec, "rejected");
    assert.equal(result.status, 500);
    assert.deepEqual(result.calls, [
      ...beforeCleanup, ...spec.files.map((type, i) => "remove " + type + " new-" + (i + 1)),
    ]);
  });

  test(name + " retains new uploads when the insert acknowledgement is lost", async t => {
    const result = await request(t, spec, "unconfirmed");
    assert.equal(result.status, 500);
    assert.deepEqual(result.calls, beforeCleanup);
    assert.equal(result.warnings, 1);
  });

  test(name + " retains uploads after a successful insert", async t => {
    const result = await request(t, spec, "success");
    assert.equal(result.status, 201, JSON.stringify(result.body));
    assert.deepEqual(result.calls, beforeCleanup);
  });
}

test("Marketplace removes earlier images if a later upload fails", async t => {
  const result = await request(t, cases.market, "partial");
  assert.equal(result.status, 500);
  assert.deepEqual(result.calls, ["upload 1", "upload 2", "remove image new-1"]);
});

test("failed cleanup still attempts every new image and preserves the insert error", async t => {
  const result = await request(t, cases.market, "cleanup failure");
  assert.equal(result.status, 500);
  assert.equal(result.body.err, "Insert rejected");
  assert.deepEqual(result.calls.slice(-2), ["remove image new-1", "remove image new-2"]);
  assert.equal(result.warnings, 2);
});

for (const [spec, fields] of [
  [cases.post, { content: "x".repeat(1001) }],
  [cases.market, { price: "-1" }],
  [cases.report, { date: "invalid" }],
]) {
  test(spec.Model.modelName + " rejects invalid fields before uploading", async t => {
    const result = await request(t, spec, "invalid", fields);
    assert.equal(result.status, 400);
    assert.deepEqual(result.calls, []);
  });
}

for (const [field, value] of Object.entries({ location: " ", type: "Unknown", maxParticipants: "0" })) {
  test("Events discards the streamed cover for an invalid " + field, async t => {
    const result = await request(t, cases.event, "invalid", { [field]: value });
    assert.equal(result.status, 400);
    assert.deepEqual(result.calls, ["upload 1", "remove image new-1"]);
  });
}
