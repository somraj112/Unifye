const { google } = require("../config/google");
const { getAuthorizedClient } = require("./googleAuth.service");

exports.createScheduleEvent = async (userId, data) => {
  const auth = await getAuthorizedClient(userId);
  const calendar = google.calendar({ version: "v3", auth });

  const event = {
    summary: data.title,
    description: data.description,
    location: data.location,
    start: {
      dateTime: data.startDateTime,
      timeZone: "Asia/Kolkata",
    },
    end: {
      dateTime: data.endDateTime,
      timeZone: "Asia/Kolkata",
    },
  };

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
  const auth = await getAuthorizedClient(userId);
  const calendar = google.calendar({ version: "v3", auth });

  const event = {
    summary: data.title,
    description: data.description,
    location: data.location,
    start: {
      dateTime: data.startDateTime,
      timeZone: "Asia/Kolkata",
    },
    end: {
      dateTime: data.endDateTime,
      timeZone: "Asia/Kolkata",
    },
  };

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
