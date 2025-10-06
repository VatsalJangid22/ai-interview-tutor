const User = require('../models/User.js');
const qdrantClient = require('../db/qdrantdb.js');
const { pipeline } = require("@xenova/transformers");
const { generateFromLLM } = require('../services/groqApiService.js');

const COLLECTION_NAME = "resumes";
let embeddingPipeline;

async function initEmbeddingPipeline() {
  if (!embeddingPipeline) {
    embeddingPipeline = await pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2"
    );
  }
  return embeddingPipeline;
}

// Fetch relevant chunks from Qdrant using query vector
async function fetchRelevantChunks(userId, query, topK = 5) {
  const embedder = await initEmbeddingPipeline();
  const output = await embedder(query);
  const tensor = output.data;
  const dims = output.dims;
  const tokenCount = dims[1];
  const dim = dims[2];
  const queryEmbedding = new Array(dim).fill(0);

  for (let t = 0; t < tokenCount; t++) {
    for (let d = 0; d < dim; d++) {
      queryEmbedding[d] += tensor[t * dim + d];
    }
  }
  for (let d = 0; d < dim; d++) queryEmbedding[d] /= tokenCount;

  const searchResult = await qdrantClient.search(COLLECTION_NAME, {
    vector: queryEmbedding,
    filter: { must: [{ key: "userId", match: { value: userId } }] },
    limit: topK
  });

  return searchResult.map(r => r.payload.text);
}

exports.chat = async function (req, res, next) {
  const { message } = req.body;
  const {userId} = req;
  if (!userId || !message) return res.status(400).json({ message: "userId and message are required" });

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const jobProfile = user.jobProfile || '';
    const resumeChunks = await fetchRelevantChunks(userId, message);

    if (resumeChunks.length === 0) {
      return res.status(404).json({ message: 'No resume data found for this user' });
    }

    const contextText = resumeChunks.join("\n") + `\nJob Profile: ${jobProfile}`;

    const prompt = `
You are an AI Interview Tutor.
Use the following context from the user's resume, job profile, notes, and questions to answer their query.

Context:
${contextText}

User Query:
${message}

Answer clearly, concisely, and as a helpful interview tutor.
`;

    const answer = await generateFromLLM(prompt);

    res.json({ answer, context: contextText });

  } catch (err) {
    console.error("Chat error:", err);
    next(err);
  }
};
