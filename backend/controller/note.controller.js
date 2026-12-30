const Note = require("../models/Note");
const { randomUUID } = require("node:crypto");
const { storedAsset, cleanupAsset, saveWithReplacement } = require("../services/media.service");
const multer = require("multer");
const cloudinary = require("../config/cloudinary");
const streamifier = require("streamifier");

// Use memory storage so we can inspect mimetype before uploading to Cloudinary
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
}).single("file");

function uploadAttachment(file) {
  const options = {
    folder: "Unify/Notes",
    resource_type: "image",
    public_id: randomUUID(),
    overwrite: false,
  };
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err) return reject(err);
      resolve({
        fileUrl: result.secure_url,
        fileType: file.mimetype === "application/pdf" ? "pdf" : "image",
        fileName: file.originalname,
        public_id: result.public_id,
      });
    });
    streamifier.createReadStream(file.buffer).pipe(stream);
  });
}

exports.uploadNote = (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ msg: "File upload error", err: err.message });
    }

    try {
      const { title, subject, tags } = req.body;
      const externalLink = typeof req.body.externalLink === "string" ? req.body.externalLink.trim() : "";
      const semester = req.body.semester || "N/A";

      if (!title || !subject) {
        return res.status(400).json({ msg: "Title and subject are required" });
      }

      if (!req.file && !externalLink) {
        return res.status(400).json({ msg: "Either a file or an external link is required" });
      }

      const attachments = [];
      if (req.file) {
        const isPdf = req.file.mimetype === "application/pdf";
        const isImage = req.file.mimetype.startsWith("image/");

        if (!isPdf && !isImage) {
          return res.status(400).json({ msg: "Only PDF or image files are allowed" });
        }

        attachments.push(await uploadAttachment(req.file));
      }

      const tagsArray = tags
        ? (Array.isArray(tags) ? tags : tags.split(",").map((t) => t.trim()).filter(Boolean))
        : [];

      const note = await Note.create({
        title,
        subject,
        semester,
        tags: tagsArray,
        attachments,
        externalLink: externalLink || "",
        uploadedBy: req.user._id,
        collegeId: req.user.collegeId,
      });

      return res.status(201).json({ msg: "Note uploaded successfully", note });
    } catch (err) {
      console.error("Upload note error:", err);
      return res.status(500).json({ msg: "Failed to upload note", err: err.message });
    }
  });
};

exports.getNotes = async (req, res) => {
  try {
    const { subject, semester, tag, search } = req.query;

    const query = {};

    if (subject) query.subject = subject;
    if (semester) query.semester = semester;
    if (tag) query.tags = tag;
    if (typeof search === "string" && search) {
      // Course names such as C++ and notes tagged [lab] are literal text.
      const literal = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = ["title", "subject", "tags"].map(field => ({
        [field]: { $regex: literal, $options: "i" },
      }));
    }

    const notes = await Note.find(query)
      .select("-collegeId")
      .populate("uploadedBy", "name department year")
      .sort({ createdAt: -1 });

    res.status(200).json(notes);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching notes", err: err.message });
  }
};

exports.deleteNote = async (req, res) => {
  try {
    const { noteId } = req.params;

    const note = await Note.findOneAndDelete({ _id: noteId, uploadedBy: req.user._id });
    if (!note) {
      if (await Note.exists({ _id: noteId })) {
        return res.status(403).json({ msg: "Not authorized to delete this note" });
      }
      return res.status(404).json({ msg: "Note not found" });
    }

    for (const attachment of note.attachments) {
      await cleanupAsset(storedAsset(attachment.public_id, attachment.fileUrl));
    }

    res.status(200).json({ msg: "Note deleted successfully" });
  } catch (err) {
    res.status(500).json({ msg: "Error deleting note", err: err.message });
  }
};

exports.updateNote = (req, res) => {
  upload(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ msg: "File upload error", err: err.message });
    }

    try {
      const { noteId } = req.params;
      const note = await Note.findById(noteId);

      if (!note) {
        return res.status(404).json({ msg: "Note not found" });
      }

      if (note.uploadedBy.toString() !== req.user._id.toString()) {
        return res.status(403).json({ msg: "Not authorized to edit this note" });
      }

      const { title, subject, tags, externalLink } = req.body;
      const semester = req.body.semester || note.semester;

      const link = externalLink === undefined ? note.externalLink : externalLink;
      if (!req.file && !note.attachments.length && (typeof link !== "string" || !link.trim())) {
        return res.status(400).json({ msg: "Choose a file or keep an external link for this note." });
      }

      if (title) note.title = title;
      if (subject) note.subject = subject;
      if (semester) note.semester = semester;
      if (externalLink !== undefined) note.externalLink = externalLink;

      if (tags !== undefined) {
        note.tags = Array.isArray(tags)
          ? tags
          : tags.split(",").map((t) => t.trim()).filter(Boolean);
      }

      if (req.file) {
        const isPdf = req.file.mimetype === "application/pdf";
        const isImage = req.file.mimetype.startsWith("image/");

        if (!isPdf && !isImage) {
          return res.status(400).json({ msg: "Only PDF or image files are allowed" });
        }

        const previous = note.attachments.map(a => storedAsset(a.public_id, a.fileUrl));
        const replacement = await uploadAttachment(req.file);
        note.attachments = [replacement];
        await saveWithReplacement(note, replacement, previous);
      } else {
        await note.save();
      }

      return res.status(200).json({ msg: "Note updated successfully", note });
    } catch (err) {
      console.error("Update note error:", err);
      return res.status(500).json({ msg: "Failed to update note", err: err.message });
    }
  });
};

