const assert = require("node:assert/strict");
const { test } = require("node:test");
const { Types } = require("mongoose");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const MarketItem = require("../models/MarketItem");
const Note = require("../models/Note");
const Event = require("../models/Event");
const LostFound = require("../models/LostFound");
const posts = require("../controller/post.controller");
const comments = require("../controller/comment.controller");
const market = require("../controller/market.controller");
const notes = require("../controller/note.controller");
const events = require("../controller/event.controller");
const lostFound = require("../controller/lostFound.controller");

const author = { _id: new Types.ObjectId(), collegeId: "college-a" };
const viewer = { _id: new Types.ObjectId(), collegeId: "college-b" };

async function request(handler, overrides = {}) {
  const req = { user: viewer, query: {}, params: {}, body: {}, ...overrides };
  const res = {
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await handler(req, res);
  return res;
}

function mockList(t, Model, entries) {
  return t.mock.method(Model.collection, "find", (filter, options) => {
    const matches = entries.filter(entry =>
      Object.entries(filter).every(([key, value]) => entry[key]?.toString() === value.toString())
    );
    return {
      toArray: async () => matches.map(entry => {
        const result = { ...entry };
        for (const [field, include] of Object.entries(options.projection || {})) {
          if (!include) delete result[field];
        }
        return result;
      }),
    };
  });
}

const listings = [
  ["Feed", Post, posts.getPosts, {}],
  ["Marketplace", MarketItem, market.getItems, { category: "Books", status: "available" }],
  ["Notes", Note, notes.getNotes, { subject: "Math", semester: "3" }],
  ["Events", Event, events.getEvents, { type: "Workshop" }],
  ["Lost & Found", LostFound, lostFound.getLostFound, { type: "found", status: "open" }],
];

for (const [name, Model, handler, featureFilters] of listings) {
  test(`${name} returns both accounts' content and preserves its filters`, async (t) => {
    const entries = [author, viewer].map(user => ({
      _id: new Types.ObjectId(),
      collegeId: user.collegeId,
      ...featureFilters,
    }));
    const find = mockList(t, Model, entries);
    if (Model === Post) t.mock.method(Comment, "aggregate", async () => []);

    for (const user of [author, viewer]) {
      const res = await request(handler, { user, query: featureFilters });
      assert.equal(res.statusCode, 200);
      assert.deepEqual(res.body.map(item => item._id.toString()), entries.map(item => item._id.toString()));
      assert.ok(res.body.every(item => item.collegeId === undefined));
    }
    assert.deepEqual(find.mock.calls[0].arguments[0], featureFilters);
  });
}

test("Notes searches for literal punctuation in titles, subjects and tags", async t => {
  const find = t.mock.method(Note.collection, "find", () => ({ toArray: async () => [] }));
  const res = await request(notes.getNotes, { query: { search: "C++ [lab]" } });
  assert.equal(res.statusCode, 200);
  const [filter] = find.mock.calls[0].arguments;
  const patterns = Object.assign({}, ...filter.$or);
  for (const field of ["title", "subject", "tags"]) {
    const { $regex, $options } = patterns[field];
    const pattern = new RegExp($regex, $options);
    assert.match("Intro to c++ [Lab] 3", pattern);
    assert.doesNotMatch("Intro to C basics", pattern);
  }
});

test("a user can read an event created by an account at a different college", async (t) => {
  const eventId = new Types.ObjectId();
  t.mock.method(Event.collection, "findOne", async (filter, options) => {
    assert.deepEqual(filter, { _id: eventId });
    assert.equal(options.projection.collegeId, 0);
    return { _id: eventId, title: "Campus workshop" };
  });
  const res = await request(events.getEventById, { params: { eventId } });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.title, "Campus workshop");
});

test("accounts at different colleges can comment on and like the same post", async (t) => {
  const post = new Post({ authorId: author._id, collegeId: author.collegeId, content: "Shared post" });
  const postId = post._id;
  t.mock.method(Post, "findById", async () => post);
  t.mock.method(Post, "exists", async ({ _id }) => postId.equals(_id) ? { _id } : null);
  t.mock.method(post, "save", async () => post);
  const comment = new Comment({ authorId: author._id, collegeId: author.collegeId, postId, content: "First reply" });
  mockList(t, Comment, [
    { _id: comment._id, collegeId: author.collegeId, postId, content: comment.content },
    { _id: new Types.ObjectId(), collegeId: viewer.collegeId, postId, content: "Another reply" },
    { _id: new Types.ObjectId(), collegeId: viewer.collegeId, postId: new Types.ObjectId() },
  ]);
  t.mock.method(Comment, "create", async data => new Comment(data));
  t.mock.method(Comment, "findById", async () => comment);
  t.mock.method(comment, "save", async () => comment);

  const listed = await request(comments.getCommentsByPost, { params: { postId } });
  assert.equal(listed.statusCode, 200);
  assert.deepEqual(listed.body.map(reply => reply.content), ["First reply", "Another reply"]);

  const added = await request(comments.addComment, { params: { postId }, body: { content: "New reply" } });
  assert.equal(added.statusCode, 201);
  assert.equal(added.body.comment.authorId.toString(), viewer._id.toString());
  assert.equal(added.body.comment.postId.toString(), postId.toString());

  const likedPost = await request(posts.toggleLikePost, { params: { postId } });
  const likedComment = await request(comments.toggleLikeComment, { params: { commentId: comment._id } });
  assert.equal(likedPost.statusCode, 200);
  assert.equal(likedComment.statusCode, 200);
  assert.equal(likedPost.body.likesCount, 1);
  assert.equal(likedPost.body.liked, true);
  const unliked = await request(posts.toggleLikePost, { params: { postId } });
  assert.equal(unliked.body.likesCount, 0);
  assert.equal(unliked.body.liked, false);
  assert.equal(likedComment.body.likesCount, 1);
});

test("shared content can only be deleted or marked sold or resolved by its owner", async (t) => {
  const deletions = [
    [Post, posts.deletePost, "authorId", "postId"],
    [Comment, comments.deleteComment, "authorId", "commentId"],
    [MarketItem, market.deleteItem, "sellerId", "itemId"],
    [Note, notes.deleteNote, "uploadedBy", "noteId"],
    [Event, events.deleteEvent, "createdBy", "eventId"],
    [LostFound, lostFound.deleteLostFound, "postedBy", "id"],
  ];
  const id = new Types.ObjectId();
  for (const [Model, handler, ownerField, idParam] of deletions) {
    const entry = new Model({ [ownerField]: author._id });
    t.mock.method(Model, "findById", async () => entry);
    if (Model !== Comment && Model !== Event) {
      t.mock.method(Model.collection, "findOneAndDelete", async filter => {
        assert.deepEqual(filter, { _id: id, [ownerField]: viewer._id });
        return null;
      });
      t.mock.method(Model.collection, "findOne", async () => ({ _id: id }));
    }
    const res = await request(handler, { params: { [idParam]: id } });
    assert.equal(res.statusCode, 403, Model.modelName);
  }

  const sold = await request(market.updateItemStatus, { params: { itemId: id }, body: { status: "sold" } });
  const resolved = await request(lostFound.updateLostFoundStatus, { params: { id }, body: { status: "resolved" } });
  assert.equal(sold.statusCode, 403);
  assert.equal(resolved.statusCode, 403);
});
