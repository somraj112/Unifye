const Comment = require("../models/Comment");
const Post = require("../models/Post");
const formidable = require("formidable");
const { IncomingForm } = formidable;
const cloudinary = require("../config/cloudinary");
const { storedAsset, cleanupAsset, saveWithReplacement } = require("../services/media.service");
const fs = require("fs");

exports.createPost = async (req, res) => {
  try {
    const form = new IncomingForm({ keepExtensions: true });

    form.parse(req, async (err, fields, files) => {
      try {
        if (err) {
          return res.status(400).json({
            msg: "Error parsing form data",
            err: err.message,
          });
        }

        const content = Array.isArray(fields.content)
          ? fields.content[0]
          : fields.content;

        if (!content || !content.trim()) {
          return res.status(400).json({
            msg: "Post content is required",
          });
        }

        let imageUrl = "";
        let public_id = "";

        if (files.image) {
          const imageFile = Array.isArray(files.image)
            ? files.image[0]
            : files.image;

          const uploadedImage = await cloudinary.uploader.upload(
            imageFile.filepath,
            { folder: "Unify/Posts", resource_type: "auto" }
          );

          imageUrl = uploadedImage.secure_url;
          public_id = uploadedImage.public_id;

          fs.unlinkSync(imageFile.filepath);
        }

        const post = await Post.create({
          content,
          imageUrl,
          public_id,
          authorId: req.user._id,
          collegeId: req.user.collegeId,
        });

        return res.status(201).json({
          msg: "Post created successfully",
          post,
        });
      } catch (innerErr) {
        console.error("CreatePost error:", innerErr);
        return res.status(500).json({
          msg: "Failed to create post",
          err: innerErr.message,
        });
      }
    });
  } catch (err) {
    return res.status(500).json({
      msg: "Server error",
      err: err.message,
    });
  }
};

function positiveInteger(value) {
  return typeof value === "string" && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
}

exports.getPosts = async (req, res) => {
  try {
    const { page = "1", limit = "10", cursor } = req.query ?? {};
    const useCursor = cursor !== undefined;
    if (!positiveInteger(page) || !positiveInteger(limit) || (useCursor && req.query.page !== undefined)) {
      return res.status(400).json({ msg: "Use positive page and limit values. Choose page or cursor." });
    }
    const size = Math.min(Number(limit), 50);
    const skip = (Number(page) - 1) * size;
    if (!Number.isSafeInteger(skip)) {
      return res.status(400).json({ msg: "Page is too large." });
    }

    // The app continues from a stable boundary, even if newer posts were
    // inserted or deleted. Numbered pages remain available to older clients.
    const filter = {};
    if (useCursor && cursor !== "") {
      const match = typeof cursor === "string" && /^(\d{1,15})\.([a-f0-9]{24})$/.exec(cursor);
      if (!match) return res.status(400).json({ msg: "Invalid feed cursor." });
      const createdAt = new Date(Number(match[1]));
      filter.$or = [
        { createdAt: { $lt: createdAt } },
        { createdAt, _id: { $lt: match[2] } },
      ];
    }
    const posts = await Post.find(filter)
      .select("-collegeId")
      .populate("authorId", "name avatarUrl department year")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(useCursor ? size + 1 : size)
      .lean();

    let nextCursor = null;
    if (posts.length > size) {
      posts.pop();
      const last = posts.at(-1);
      nextCursor = `${last.createdAt.getTime()}.${last._id}`;
    }
    if (posts.length) {
      const counts = await Comment.aggregate([
        { $match: { postId: { $in: posts.map(post => post._id) } } },
        { $group: { _id: "$postId", count: { $sum: 1 } } },
      ]);
      const byPost = new Map(counts.map(row => [String(row._id), row.count]));
      for (const post of posts) post.commentCount = byPost.get(String(post._id)) ?? 0;
    }

    res.status(200).json(useCursor ? { posts, nextCursor } : posts);
  } catch (err) {
    res.status(500).json({
      msg: "Error fetching posts",
      err: err.message,
    });
  }
};

exports.toggleLikePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user._id;

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({ msg: "Post not found" });
    }

    const isLiked = post.likes.includes(userId);

    if (isLiked) {
      post.likes.pull(userId);
    } else {
      post.likes.addToSet(userId);
    }

    await post.save();

    res.status(200).json({
      msg: isLiked ? "Post unliked" : "Post liked",
      liked: !isLiked,
      likesCount: post.likes.length,
    });
  } catch (err) {
    res.status(500).json({
      msg: "Error liking post",
      err: err.message,
    });
  }
};

exports.deletePost = async (req, res) => {
  try {
    const { postId } = req.params;

    // Only the request that removes the post gets its current media ID.
    const post = await Post.findOneAndDelete({ _id: postId, authorId: req.user._id });
    if (!post) {
      if (await Post.exists({ _id: postId })) {
        return res.status(403).json({ msg: "Not authorized to delete this post" });
      }
      return res.status(404).json({ msg: "Post not found" });
    }

    try {
      await Comment.deleteMany({ postId });
    } catch (error) {
      // The post is already gone. Keep the ID for a cleanup retry.
      console.warn("Post comment cleanup failed", { postId, code: error.code });
    }
    await cleanupAsset(storedAsset(post.public_id, post.imageUrl));

    res.status(200).json({
      msg: "Post deleted successfully",
    });
  } catch (err) {
    res.status(500).json({
      msg: "Error deleting post",
      err: err.message,
    });
  }
};

exports.updatePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({ msg: "Post not found" });
    }

    if (post.authorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ msg: "Not authorized to edit this post" });
    }

    const form = new IncomingForm({ keepExtensions: true });

    form.parse(req, async (err, fields, files) => {
      try {
        if (err) {
          return res.status(400).json({
            msg: "Error parsing form data",
            err: err.message,
          });
        }

        const content = Array.isArray(fields.content)
          ? fields.content[0]
          : fields.content;

        if (content !== undefined && content.trim()) {
           post.content = content.trim();
        }

        if (files.image) {
          const imageFile = Array.isArray(files.image)
            ? files.image[0]
            : files.image;

          const previous = storedAsset(post.public_id, post.imageUrl);
          try {
            const replacement = await cloudinary.uploader.upload(imageFile.filepath, {
              folder: "Unify/Posts",
              resource_type: "auto",
              overwrite: false,
            });
            post.imageUrl = replacement.secure_url;
            post.public_id = replacement.public_id;
            await saveWithReplacement(post, replacement, [previous]);
          } finally {
            await fs.promises.unlink(imageFile.filepath).catch(error => {
              console.warn("Temporary post upload cleanup failed", { code: error.code });
            });
          }
        } else {
          await post.save();
        }

        // Return populated post
        const updatedPost = await Post.findById(postId).populate("authorId", "name avatarUrl department year");

        return res.status(200).json({
          msg: "Post updated successfully",
          post: updatedPost,
        });
      } catch (innerErr) {
        console.error("UpdatePost error:", innerErr);
        return res.status(500).json({
          msg: "Failed to update post",
          err: innerErr.message,
        });
      }
    });
  } catch (err) {
    return res.status(500).json({
      msg: "Server error",
      err: err.message,
    });
  }
};
