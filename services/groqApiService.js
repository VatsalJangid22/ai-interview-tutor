const axios = require('axios');

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

/**
 * Call Groq LLM API with messages
 * @param {string} promptText - Full text prompt for LLM
 * @returns {Promise<string>} - Generated text from LLM
 */
async function generateFromLLM(promptText) {
  try {
    const promptMessage = {
      role: 'user',
      content: promptText
    };

    const response = await axios.post(
      GROQ_API_URL,
      {
        model: 'llama-3.3-70b-versatile',
        messages: [promptMessage],
        max_completion_tokens: 500
      },
      {
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const generatedText = response.data.choices[0].message.content;
    return generatedText;

  } catch (error) {
    console.error('Error calling Groq LLM:', error.response?.data || error.message);
    throw new Error('Failed to generate text from LLM');
  }
}

module.exports = { generateFromLLM };
