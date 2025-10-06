const express = require("express");
const multer = require("multer");
const authMiddleware = require("../middlewares/auth");
const User = require("../models/User");
const { createEmbedding } = require("../services/embeddingService");
const {cloudinary} = require("../services/cloudinaryService.js");
const streamifier = require("streamifier");

const router = express.Router();

// Use memory storage for multer
const storage = multer.memoryStorage();
const upload = multer({ storage });

// POST /upload/resume
router.post("/resume", authMiddleware, upload.single("resume"), async (req, res, next) => {
  try {
    const { jobProfile } = req.body;

    if (!req.file && !jobProfile) {
      return res.status(400).json({ message: "Resume file or job profile missing" });
    }

    let resumeUrl = null;

    // If a new PDF is uploaded
    if (req.file) {
      const uploadResult = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          { resource_type: "raw", folder: "resumes", public_id: Date.now().toString() },
          (error, result) => (error ? reject(error) : resolve(result))
        );
        streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
      });

      resumeUrl = uploadResult.secure_url;

      // Create embeddings from buffer
      try {
        await createEmbedding(req.file.buffer, req.userId);
      } catch (err) {
        console.error("Embedding creation failed:", err);
      }
    }

    // Update MongoDB with new resume (if uploaded) and/or job profile
    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      {
        ...(resumeUrl && { resumeFile: resumeUrl }),
        ...(jobProfile && { jobProfile }),
      },
      { new: true }
    );

    res.json({
      message: resumeUrl ? "Resume uploaded and profile updated" : "Profile updated",
      resumeFile: updatedUser.resumeFile,
      jobProfile: updatedUser.jobProfile,
    });
  } catch (err) {
    console.error("Error uploading resume or updating profile:", err);
    next(err);
  }
});


module.exports = router;
