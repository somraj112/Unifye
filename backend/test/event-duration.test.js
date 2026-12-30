const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Types } = require("mongoose");
const { uploader } = require("../config/cloudinary");
const Event = require("../models/Event");
const { createEvent, updateEvent } = require("../controller/event.controller");

const user = { _id: new Types.ObjectId(), collegeId: "test" };
const festival = {
  title: "Festival", description: "Campus concert", type: "Cultural", location: "College",
  startDate: "2031-02-21", startTime: "18:00", endDate: "2031-02-23", endTime: "16:00",
};

function request(handler, body, file) {
  return new Promise((resolve, reject) => {
    const req = { headers: {}, user, body, file, params: { eventId: "event" } };
    const res = {
      status(code) { this.code = code; return this; },
      json(data) { resolve({ code: this.code, data }); },
    };
    Promise.resolve(handler(req, res)).catch(reject);
  });
}

function existingEvent(t, changes = {}) {
  const event = new Event({ ...festival, createdBy: user._id, public_id: "current", ...changes });
  t.mock.method(Event, "findById", async () => event);
  const save = t.mock.method(event, "save", async () => event);
  return { event, save };
}

test("event creation accepts overnight durations and rejects invalid or empty ranges", async t => {
  const create = t.mock.method(Event, "create", async data => data);
  for (const changes of [
    { endDate: "2031-02-20" },
    { endDate: festival.startDate, endTime: "17:00" },
    { endDate: festival.startDate, endTime: festival.startTime },
    { endDate: "2031-02-30" },
    { endTime: "24:00" },
  ]) {
    assert.equal((await request(createEvent, { ...festival, ...changes })).code, 400);
  }
  const { code, data } = await request(createEvent, festival);
  assert.equal(code, 201);
  assert.equal(create.mock.callCount(), 1);
  assert.equal(data.event.endDate, festival.endDate);
  assert.equal(data.event.endTime, festival.endTime);
});

test("editing a title retains the original end and a partial timing change uses the stored start", async t => {
  const { event, save } = existingEvent(t);
  assert.equal((await request(updateEvent, { title: "Updated festival" })).code, 200);
  assert.deepEqual(event.endDate, new Date(festival.endDate));
  assert.equal(event.endTime, festival.endTime);
  assert.equal((await request(updateEvent, { endDate: festival.startDate })).code, 400);
  assert.equal(save.mock.callCount(), 1);
  assert.deepEqual(event.endDate, new Date(festival.endDate));
  assert.equal((await request(updateEvent, { endDate: festival.startDate, endTime: "20:00" })).code, 200);
  assert.equal(event.endTime, "20:00");
});

test("a rejected time change discards only the newly uploaded cover", async t => {
  const { save } = existingEvent(t);
  const remove = t.mock.method(uploader, "destroy", async () => {});
  const { code } = await request(updateEvent, { startDate: "2031-02-24" }, { filename: "replacement" });
  assert.equal(code, 400);
  assert.equal(save.mock.callCount(), 0);
  assert.deepEqual(remove.mock.calls.map(call => call.arguments[0]), ["replacement"]);
});

test("a legacy event with no duration permits a title edit and can be given a later end", async t => {
  const sameTime = { endDate: festival.startDate, endTime: festival.startTime };
  const { event } = existingEvent(t, sameTime);
  assert.equal((await request(updateEvent, { ...festival, ...sameTime, title: "Edited" })).code, 200);
  assert.equal(event.title, "Edited");
  assert.equal((await request(updateEvent, { endTime: "19:30" })).code, 200);
  assert.equal(event.endTime, "19:30");
});
