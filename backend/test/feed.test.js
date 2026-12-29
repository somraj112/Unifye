const assert = require("node:assert/strict");
const { test } = require("node:test");
const { Types } = require("mongoose");
const { getPosts } = require("../controller/post.controller");
const Post = require("../models/Post");
const Comment = require("../models/Comment");

async function list(query) {
  const res = {
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; },
  };
  await getPosts({ query }, res);
  return res;
}

// Record the actual query Mongoose sends to the driver without a live DB.
function mockFeed(t) {
  const entries = Array.from({ length: 100 }, (_, index) => ({
    _id: new Types.ObjectId(), content: `Post ${index}`, createdAt: new Date("2025-01-01"),
  })).reverse();
  const find = t.mock.method(Post.collection, "find", (filter, options) => ({
    toArray: async () => {
      const start = options.skip ?? 0;
      const rows = filter.$or
        ? entries.filter(post => post._id.toString() < filter.$or[1]._id.$lt.toString())
        : entries;
      return rows.slice(start, start + (options.limit ?? rows.length));
    },
  }));
  const counts = [
    { _id: entries[10]._id, count: 3 },
    { _id: entries[19]._id, count: 1 },
  ];
  const aggregate = t.mock.method(Comment, "aggregate", async () => counts);
  const perPost = t.mock.method(Comment, "countDocuments", async () => 0);
  return { entries, find, aggregate, perPost };
}

test("Feed limits a page in Mongo and counts just those posts' comments in one batch", async t => {
  const { entries, find, aggregate, perPost } = mockFeed(t);
  const res = await list({ page: "2", limit: "10" });
  assert.equal(res.statusCode, 200);
  const [, options] = find.mock.calls[0].arguments;
  assert.equal(options.skip, 10);
  assert.equal(options.limit, 10);
  assert.deepEqual(options.sort, { createdAt: -1, _id: -1 });
  assert.equal(options.projection.collegeId, 0);
  const ids = entries.slice(10, 20).map(post => post._id);
  assert.deepEqual(res.body.map(post => post._id), ids);
  assert.deepEqual(res.body.map(post => post.commentCount), [3, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
  assert.equal(perPost.mock.callCount(), 0);
  assert.equal(aggregate.mock.callCount(), 1);
  assert.deepEqual(aggregate.mock.calls[0].arguments[0], [
    { $match: { postId: { $in: ids } } },
    { $group: { _id: "$postId", count: { $sum: 1 } } },
  ]);
});

test("Feed bounds legacy array requests and skips comment queries for empty pages", async t => {
  const { aggregate } = mockFeed(t);
  assert.equal((await list({})).body.length, 10);
  assert.equal((await list({ limit: "9999" })).body.length, 50);
  assert.deepEqual((await list({ page: "11" })).body, []);
  assert.equal(aggregate.mock.callCount(), 2);
});

test("Feed rejects invalid page, limit and cursor inputs before querying", async t => {
  const { find } = mockFeed(t);
  for (const query of [
    { page: "-1" }, { page: "2.5" }, { limit: "0" }, { limit: "x" },
    { cursor: "invalid" }, { page: "2", cursor: "" },
  ]) {
    assert.equal((await list(query)).statusCode, 400);
  }
  assert.equal(find.mock.callCount(), 0);
});

test("Feed cursor handles equal timestamps and deletion of the boundary post", async t => {
  const { entries, find, aggregate } = mockFeed(t);
  entries.splice(4);
  const first = await list({ cursor: "", limit: "2" });
  assert.deepEqual(first.body.posts.map(post => post._id), entries.slice(0, 2).map(post => post._id));
  assert.equal(find.mock.calls[0].arguments[1].limit, 3);
  assert.equal(aggregate.mock.calls[0].arguments[0][0].$match.postId.$in.length, 2);
  const [boundary] = entries.splice(1, 1);
  const last = await list({ cursor: first.body.nextCursor, limit: "2" });
  assert.deepEqual(find.mock.calls[1].arguments[0], {
    $or: [
      { createdAt: { $lt: boundary.createdAt } },
      { createdAt: boundary.createdAt, _id: { $lt: boundary._id } },
    ],
  });
  assert.deepEqual(last.body.posts.map(post => post._id), entries.slice(1).map(post => post._id));
  assert.equal(last.body.nextCursor, null);
});
