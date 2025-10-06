const express = require("express");
const { chat } = require("../controllers/chatController.js");
const authMiddleware = require('../middlewares/auth');
const router = express.Router();

router.post("/chat",authMiddleware, chat);

module.exports = router;
