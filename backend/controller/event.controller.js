const Event = require("../models/Event");
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");
const { promisify } = require("node:util");
const { cleanupAsset, createWithUploads, saveImageChange } = require("../services/media.service");

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "Unify/Events",
    overwrite: false,
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
  },
});

const upload = multer({ storage }).single("image");
const receiveImage = promisify(upload);

// Event dates are stored separately from the campus clock time. Compare
// calendar days in UTC so the server's time zone cannot shift the date.
function eventTime(date, time) {
  if (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  if (!(date instanceof Date) && typeof date !== "string") return null;
  const value = new Date(date);
  if (!Number.isFinite(value.getTime())) return null;
  const day = value.toISOString().slice(0, 10);
  if (typeof date === "string" && date.split("T")[0] !== day) return null;
  return day + "T" + time;
}

function validRange(fields, existing) {
  const start = eventTime(fields.startDate ?? existing?.startDate, fields.startTime ?? existing?.startTime);
  const end = eventTime(fields.endDate ?? existing?.endDate, fields.endTime ?? existing?.endTime);
  if (!start || !end) return false;
  // Older clients duplicated the start for the end. Preserve those records
  // during unrelated edits, but require a positive duration for new times.
  return start < end || (existing && start === end &&
    start === eventTime(existing.startDate, existing.startTime) &&
    end === eventTime(existing.endDate, existing.endTime));
}

const rangeMessage = "Enter valid dates and times. The event must end after it starts.";

async function rejectEvent(req, res, msg, existing) {
  if (req.file && req.file.filename !== existing?.public_id) {
    await cleanupAsset({ public_id: req.file.filename });
  }
  return res.status(400).json({ msg });
}

exports.createEvent = (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ msg: "File upload error", err: err.message });
    }

    try {
      const { title, description, startDate, endDate, startTime, endTime, type, location, maxParticipants, requirements } = req.body ?? {};

      const required = [title, description, startDate, endDate, startTime, endTime, type, location];
      if (required.some(value => typeof value !== "string" || !value.trim())) {
        return rejectEvent(req, res, "All required event fields must be provided");
      }

      if (!validRange(req.body)) return rejectEvent(req, res, rangeMessage);
      if (!Event.schema.path("type").enumValues.includes(type.trim())) {
        return rejectEvent(req, res, "Choose a valid event type");
      }
      if (maxParticipants && (
        !["string", "number"].includes(typeof maxParticipants) ||
        !Number.isFinite(Number(maxParticipants)) || Number(maxParticipants) < 1
      )) {
        return rejectEvent(req, res, "Maximum participants must be at least 1");
      }

      const uploads = req.file ? [{ public_id: req.file.filename }] : [];
      const event = await createWithUploads(uploads, () => Event.create({
        title,
        description,
        startDate,
        endDate,
        startTime,
        endTime,
        type: type.trim(),
        location,
        imageUrl: req.file?.path || "",
        public_id: req.file?.filename || "",
        maxParticipants: maxParticipants || null,
        requirements: requirements || "",
        createdBy: req.user._id,
        collegeId: req.user.collegeId,
      }));

      return res.status(201).json({ msg: "Event created successfully", event });
    } catch (err) {
      console.error("Create event error:", err);
      return res.status(500).json({ msg: "Failed to create event", err: err.message });
    }
  });
};

exports.getEvents = async (req, res) => {
  try {
    const { type, upcoming } = req.query;

    const query = {};

    if (type) query.type = type;

    if (upcoming === "true") {
      query.endDate = { $gte: new Date() };
    }

    const events = await Event.find(query)
      .select("-collegeId")
      .populate("createdBy", "name department year")
      .sort({ startDate: 1, startTime: 1 });

    res.status(200).json(events);
  } catch (err) {
    res.status(500).json({
      msg: "Error fetching events",
      err: err.message,
    });
  }
};

exports.getEventById = async (req, res) => {
  try {
    const { eventId } = req.params;

    const event = await Event.findById(eventId)
      .select("-collegeId")
      .populate("createdBy", "name department year");

    if (!event) {
      return res.status(404).json({
        msg: "Event not found",
      });
    }

    res.status(200).json(event);
  } catch (err) {
    res.status(500).json({
      msg: "Error fetching event",
      err: err.message,
    });
  }
};

exports.updateEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({ msg: "Event not found" });
    }

    if (event.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ msg: "Not authorized to edit this event" });
    }

    try {
      await receiveImage(req, res);
    } catch (err) {
      return res.status(400).json({ msg: "File upload error", err: err.message });
    }

    const { title, description, startDate, endDate, startTime, endTime, type, location, maxParticipants, requirements } = req.body;

    if (!validRange(req.body, event)) return rejectEvent(req, res, rangeMessage, event);

    if (title) event.title = title;
    if (description) event.description = description;
    if (startDate) event.startDate = startDate;
    if (endDate) event.endDate = endDate;
    if (startTime) event.startTime = startTime;
    if (endTime) event.endTime = endTime;
    if (type) event.type = type.trim();
    if (location) event.location = location;
    if (maxParticipants !== undefined) event.maxParticipants = maxParticipants;
    if (requirements !== undefined) event.requirements = requirements;

    await saveImageChange(event, "imageUrl", req.file);
    return res.status(200).json({ msg: "Event updated successfully", event });
  } catch (err) {
    console.error("Update event error:", err);
    return res.status(500).json({ msg: "Failed to update event", err: err.message });
  }
};

exports.deleteEvent = async (req, res) => {
  try {
    const { eventId } = req.params;

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        msg: "Event not found",
      });
    }

    if (event.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        msg: "Not authorized to delete this event",
      });
    }

    await event.deleteOne();
    await cleanupAsset(event);

    res.status(200).json({
      msg: "Event deleted successfully",
    });
  } catch (err) {
    res.status(500).json({
      msg: "Error deleting event",
      err: err.message,
    });
  }
};
