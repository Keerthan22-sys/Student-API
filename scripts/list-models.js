// Model IDs change over time, so never hard-code one from a tutorial.
// Run:  npm run ai:models
// Then paste one of the printed ids into GEMINI_MODEL in your .env file.

import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  console.error("No GEMINI_API_KEY in .env. Get a free key at https://aistudio.google.com/apikey");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

console.log("Models your key can use for generateContent:\n");

let shown = 0;
for await (const model of await ai.models.list()) {
  const actions = model.supportedActions ?? model.supportedGenerationMethods ?? [];
  if (actions.length && !actions.includes("generateContent")) continue;
  const id = String(model.name).replace(/^models\//, "");
  console.log(`  ${id.padEnd(42)} ${model.displayName ?? ""}`);
  shown++;
}

if (shown === 0) console.log("  (none returned - check that your key is active)");
console.log(`\nCurrent setting: GEMINI_MODEL=${process.env.GEMINI_MODEL || "(not set)"}`);
