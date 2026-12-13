// One shared Gemini client for the whole API.
//
// Why does this live on the server and not in React?
// The API key is a secret. Anything in the browser can be read by anyone
// through DevTools, so the key stays here in .env and the frontend only ever
// calls our own /api/ai/* endpoints.

import { GoogleGenAI } from "@google/genai";

const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

let client = null;

/** True when a key is configured, so routes can fail politely instead of crashing. */
export function aiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

function getClient() {
  if (!client) {
    client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return client;
}

/**
 * Ask Gemini for plain text.
 * @param {string} prompt
 * @param {object} [config] extra generation config (temperature, responseMimeType, ...)
 * @returns {Promise<string>}
 */
export async function generateText(prompt, config = {}) {
  const response = await getClient().models.generateContent({
    model: MODEL,
    contents: prompt,
    config,
  });
  return (response.text ?? "").trim();
}

/**
 * Ask Gemini for JSON and parse it.
 * An LLM can still return something unexpected, so we always validate before use.
 */
export async function generateJSON(prompt, config = {}) {
  const raw = await generateText(prompt, {
    ...config,
    responseMimeType: "application/json",
  });
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error("The AI returned text that was not valid JSON.");
    err.status = 502;
    throw err;
  }
}

/** Turns an SDK error into a message that is safe and useful to show a student. */
export function describeAiError(err) {
  const msg = String(err?.message || err);
  if (/API[_ ]?key|API_KEY_INVALID|PERMISSION_DENIED|UNAUTHENTICATED/i.test(msg)) {
    return "The Gemini API key is missing or invalid. Check GEMINI_API_KEY in your .env file.";
  }
  if (/quota|RESOURCE_EXHAUSTED|rate|429/i.test(msg)) {
    return "Gemini rate limit reached. Wait a minute and try again.";
  }
  if (/not found|NOT_FOUND|is not supported|404/i.test(msg)) {
    return `The model "${MODEL}" is not available for your key. Run "npm run ai:models" and put a listed model id in GEMINI_MODEL.`;
  }
  if (/fetch failed|ENOTFOUND|ETIMEDOUT|network/i.test(msg)) {
    return "Could not reach the Gemini API. Check your internet connection.";
  }
  return "The AI service failed. Please try again.";
}

export { MODEL };
