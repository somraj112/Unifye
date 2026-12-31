const cloudinary = require("../config/cloudinary");
const { unlink } = require("node:fs/promises");

// Current PDFs are stored as images. Older PDFs used raw delivery URLs.
function storedAsset(public_id, url) {
  const resource_type = url?.match(/\/(image|video|raw)\/upload\//)?.[1] || "image";
  return { public_id, resource_type };
}

// Older listings and reports saved only the secure_url returned by Cloudinary.
// Recover an ID only for an untransformed image in the app's own upload folder.
function legacyImageId(url, folder) {
  const cloud = cloudinary.config().cloud_name;
  if (!cloud || !url) return;
  try {
    const { origin, pathname } = new URL(url);
    const prefix = `/${cloud}/image/upload/`;
    if (origin !== "https://res.cloudinary.com" || !pathname.startsWith(prefix)) return;
    const path = pathname.slice(prefix.length).replace(/^v\d+\//, "");
    if (!path.startsWith(folder + "/")) return;
    const filename = path.slice(folder.length + 1);
    const match = /^([\w-]+)\.[a-z0-9]+$/i.exec(filename);
    if (match) return folder + "/" + match[1];
  } catch {
    // A malformed legacy URL cannot identify an asset safely.
    return;
  }
}

async function cleanupAsset({ public_id, resource_type = "image" }) {
  if (!public_id) return;
  try {
    await cloudinary.uploader.destroy(public_id, { resource_type });
  } catch (error) {
    // A cleanup failure must never undo a successful save or mask a failed one.
    console.warn("Cloudinary cleanup failed", { public_id, resource_type, code: error.http_code });
  }
}

function isUnconfirmedWrite(error) {
  return error.name?.startsWith("MongoNetwork") ||
    error.name === "MongoWriteConcernError" ||
    error.name === "MongoOperationTimeoutError" ||
    error.writeConcernError ||
    error.hasErrorLabel?.("RetryableWriteError");
}

// Formidable writes all multipart files to disk, even ones we reject or ignore.
async function removeTempFiles(files) {
  for (const file of Object.values(files ?? {}).flat()) {
    if (!file?.filepath) continue;
    try {
      await unlink(file.filepath);
    } catch (error) {
      if (error.code !== "ENOENT") console.warn("Temporary upload cleanup failed", { code: error.code });
    }
  }
}

async function uploadFiles(files, options) {
  const uploaded = [];
  try {
    for (const file of files ?? []) {
      uploaded.push(await cloudinary.uploader.upload(file.filepath, { ...options, overwrite: false }));
    }
    return uploaded;
  } catch (error) {
    // No insert has started yet, so earlier files in this batch are safe to remove.
    for (const asset of uploaded) await cleanupAsset(asset);
    throw error;
  }
}

// Keep the callback limited to the insert. A later response error must never
// remove files that a successfully created record now references.
async function createWithUploads(assets, create) {
  try {
    return await create();
  } catch (error) {
    if (assets.length && isUnconfirmedWrite(error)) {
      console.warn("Unconfirmed insert, retaining uploads", { ids: assets.map(asset => asset.public_id) });
    } else {
      for (const asset of assets) await cleanupAsset(asset);
    }
    throw error;
  }
}

async function saveWithReplacement(document, replacement, previous) {
  try {
    await document.save();
  } catch (error) {
    // A lost database acknowledgement can mean the new URL was already committed.
    if (isUnconfirmedWrite(error)) {
      console.warn("Unconfirmed media save, retaining both files", { public_id: replacement.public_id });
    } else if (!previous.some(asset => asset.public_id === replacement.public_id)) {
      await cleanupAsset(replacement);
    }
    throw error;
  }

  for (const asset of previous) {
    if (asset.public_id !== replacement.public_id) await cleanupAsset(asset);
  }
}

// Multer's Cloudinary storage returns the asset ID as filename and the URL as path.
async function saveImageChange(document, field, file) {
  if (!file) return document.save();
  const previous = storedAsset(document.public_id, document[field]);
  document[field] = file.path;
  document.public_id = file.filename;
  await saveWithReplacement(document, storedAsset(file.filename, file.path), [previous]);
}

module.exports = {
  storedAsset, legacyImageId, cleanupAsset, removeTempFiles, uploadFiles,
  createWithUploads, saveWithReplacement, saveImageChange,
};
