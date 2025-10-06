const User = require('../models/User.js');
const qdrantClient = require('../db/qdrantdb.js'); // your Qdrant client
const { generateFromLLM } = require('../services/groqApiService.js');

const COLLECTION_NAME = "resumes";

// Fetch points for this user from Qdrant
async function fetchUserResumeChunks(userId) {
  const response = await qdrantClient.scroll(COLLECTION_NAME, {
    filter: {
      must: [{ key: "userId", match: { value: userId } }]
    },
    limit: 1000,
  });

  return response.points.map(p => p.payload.text);
}

// Generic function to generate LLM output
async function generateLLMContent(userId, task) {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  const jobProfile = user.jobProfile || '';
  const resumeChunks = await fetchUserResumeChunks(userId);

  if (!resumeChunks || resumeChunks.length === 0) {
    throw new Error('No resume data found for this user');
  }

  const contextText = resumeChunks.join('\n') + `\nJob Profile: ${jobProfile}`;

  // Build prompt dynamically based on task
  let prompt;
  if (task === 'notes') {
    prompt = `Generate preparation notes based on the following context:\n${contextText}`;
  } else if (task === 'questions') {
    prompt = `Generate interview questions based on the following context:\n${contextText}`;
  } else {
    throw new Error('Invalid task type');
  }

  const result = await generateFromLLM(prompt);
  return result;
}

exports.generateNotes = async function (req, res, next) {
  const { userId } = req;

  if (!userId) return res.status(400).json({ message: 'userId is required' });

  try {
    const notes = await generateLLMContent(userId, 'notes');

    res.json({
      message: 'Preparation notes generated successfully',
      notes
    });
  } catch (error) {
    console.error('Error generating notes:', error);
    next(error);
  }
};

exports.generateQuestions = async function (req, res, next) {
  const { userId } = req;

  if (!userId) return res.status(400).json({ message: 'userId is required' });

  try {
    const questions = await generateLLMContent(userId, 'questions');

    res.json({
      message: 'Interview questions generated successfully',
      questions
    });
  } catch (error) {
    console.error('Error generating questions:', error);
    next(error);
  }
};
