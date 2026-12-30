const { google } = require("../config/google");
const { getAuthorizedClient } = require("./googleAuth.service");

function isCalendarDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function eventBody(data) {
  const allDay = data.startDate !== undefined || data.endDate !== undefined;
  if (allDay && (!isCalendarDate(data.startDate) || !isCalendarDate(data.endDate) ||
      data.startDate >= data.endDate || data.startDateTime !== undefined || data.endDateTime !== undefined)) {
    throw new Error("Invalid all-day date range", { cause: "INVALID_ALL_DAY_RANGE" });
  }
  return {
    summary: data.title,
    description: data.description,
    location: data.location,
    start: allDay ? { date: data.startDate } : { dateTime: data.startDateTime, timeZone: "Asia/Kolkata" },
    end: allDay ? { date: data.endDate } : { dateTime: data.endDateTime, timeZone: "Asia/Kolkata" },
  };
}

exports.createScheduleEvent = async (userId, data) => {
  const event = eventBody(data);
  const auth = await getAuthorizedClient(userId);
  const calendar = google.calendar({ version: "v3", auth });

  const res = await calendar.events.insert({
    calendarId: "primary",
    requestBody: event,
  });

  return res.data;
};

exports.getScheduleEvents = async (userId, { timeMin, timeMax }) => {
  const auth = await getAuthorizedClient(userId);
  const calendar = google.calendar({ version: "v3", auth });

  const events = [];
  let pageToken;
  do {
    const { data } = await calendar.events.list({
      calendarId: "primary",
      timeMin,
      timeMax,
      singleEvents: true,
      orderBy: "startTime",
      pageToken,
    });
    events.push(...(data.items ?? []));
    pageToken = data.nextPageToken;
  } while (pageToken);
  return events;
};

exports.updateScheduleEvent = async (userId, eventId, data) => {
  const event = eventBody(data);
  const auth = await getAuthorizedClient(userId);
  const calendar = google.calendar({ version: "v3", auth });

  const res = await calendar.events.patch({
    calendarId: "primary",
    eventId: eventId,
    requestBody: event,
  });

  return res.data;
};

exports.deleteScheduleEvent = async (userId, eventId) => {
  const auth = await getAuthorizedClient(userId);
  const calendar = google.calendar({ version: "v3", auth });

  await calendar.events.delete({
    calendarId: "primary",
    eventId: eventId,
  });

  return true;
};
