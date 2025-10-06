// services/embeddingService.js
const qdrantClient = require("../db/qdrantdb.js");
const pdf = require("pdf-parse");
const { pipeline } = require("@xenova/transformers");

const CHUNK_SIZE = 500;      // characters per chunk
const CHUNK_OVERLAP = 50;    // overlap characters
const COLLECTION_NAME = "resumes";
const VECTOR_DIM = 384;       // embedding dimension

let embeddingPipeline = null;

// Initialize Hugging Face embedding pipeline
async function initEmbeddingPipeline() {
  if (!embeddingPipeline) {
    embeddingPipeline = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
  }
  return embeddingPipeline;
}

// Split text into overlapping chunks
function splitText(text) {
  const chunks = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + CHUNK_SIZE, text.length);
    chunks.push(text.slice(start, end));
    start += CHUNK_SIZE - CHUNK_OVERLAP;
  }
  return chunks;
}

// Ensure Qdrant collection and payload index exist
async function ensureCollectionAndIndex() {
  try {
    const collections = await qdrantClient.getCollections();
    const exists = collections.collections.some(c => c.name === COLLECTION_NAME);

    if (!exists) {
      await qdrantClient.createCollection(COLLECTION_NAME, {
        vectors: { size: VECTOR_DIM, distance: "Cosine" },
        on_disk_payload: true,
      });

      await qdrantClient.createPayloadIndex(COLLECTION_NAME, {
        field_name: "userId",
        field_schema: "keyword",
      });

      return true; // new collection created
    }

    // Ensure userId index exists for existing collection
    const info = await qdrantClient.getCollection(COLLECTION_NAME);
    if (!info.payload_schema?.userId) {
      await qdrantClient.createPayloadIndex(COLLECTION_NAME, {
        field_name: "userId",
        field_schema: "keyword",
      });
    }

    return false; // existing collection
  } catch (err) {
    console.error("❌ Error ensuring collection/index:", err);
    throw err;
  }
}

// Main function: create embeddings from buffer and store in Qdrant
async function createEmbedding(fileBuffer, userId) {
  try {
    if (!fileBuffer) throw new Error("File buffer is empty");
    if (!userId) throw new Error("userId is required");

    // 1️⃣ Ensure collection & index
    const isNewCollection = await ensureCollectionAndIndex();

    // 2️⃣ Extract text from PDF buffer
    const data = await pdf(fileBuffer);
    const text = data.text;
    if (!text || text.trim().length === 0) {
      throw new Error("No text extracted from PDF");
    }

    const chunks = splitText(text);

    // 3️⃣ Initialize embedding pipeline
    const embedder = await initEmbeddingPipeline();

    // 4️⃣ Delete old embeddings for user if not a new collection
    if (!isNewCollection) {
      try {
        await qdrantClient.delete(COLLECTION_NAME, {
          filter: { must: [{ key: "userId", match: { value: userId } }] },
        });
      } catch {
        console.log(`⚠️ No previous points to delete for user ${userId}`);
      }
    }

    // 5️⃣ Generate embeddings per chunk
    const points = [];
    const baseId = Date.now();

    for (let i = 0; i < chunks.length; i++) {
      const output = await embedder(chunks[i]);
      const tensor = output.data;
      const dims = output.dims;
      const tokenCount = dims[1];
      const dim = dims[2];

      // Average token embeddings to single vector
      const embedding = new Array(dim).fill(0);
      for (let t = 0; t < tokenCount; t++) {
        for (let d = 0; d < dim; d++) {
          embedding[d] += tensor[t * dim + d];
        }
      }
      for (let d = 0; d < dim; d++) embedding[d] /= tokenCount;

      points.push({
        id: baseId + i,
        vector: embedding,
        payload: { userId, text: chunks[i], chunkIndex: i },
      });
    }

    // 6️⃣ Upsert points to Qdrant
    await qdrantClient.upsert(COLLECTION_NAME, { points });
    console.log(`✅ Embeddings stored for user ${userId}`);
  } catch (err) {
    console.error("❌ Error creating embeddings:", err);
    throw err;
  }
}

module.exports = { createEmbedding };
