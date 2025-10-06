// routes/viewResume.js
const express = require("express");
const axios = require("axios");
const authMiddleware = require("../middlewares/auth");
const User = require("../models/User");

const router = express.Router();

// GET /resume
router.get("/viewresume", authMiddleware, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user?.resumeFile) return res.status(404).json({ message: "Resume not found" });

    const pdfUrl = user.resumeFile;

    // Fetch PDF as a stream from Cloudinary
    const response = await axios.get(pdfUrl, { responseType: "stream" });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "inline"); // display in browser

    response.data.pipe(res);
  } catch (err) {
    console.error("Error fetching resume:", err);
    next(err);
  }
});

module.exports = router;
