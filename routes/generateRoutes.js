const express = require('express');
const { generateNotes, generateQuestions } = require('../controllers/generateController.js');
const authMiddleware = require('../middlewares/auth');

const router = express.Router();

router.post('/notes',authMiddleware, generateNotes);
router.post('/questions',authMiddleware, generateQuestions);

module.exports = router;
