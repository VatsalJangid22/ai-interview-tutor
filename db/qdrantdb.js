const { QdrantClient } = require("@qdrant/js-client-rest");
const qdrantClient = new QdrantClient({
  url: process.env.QDRANTDB_URL,
  apiKey: process.env.QDRANTDB_API_KEY, // set in .env
});

module.exports = qdrantClient;
