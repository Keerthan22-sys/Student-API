// AI endpoints. Everything here runs on the SERVER so the API key never
// reaches the browser.
//
//   POST /api/ai/feedback/:id   study tips for one student
//   POST /api/ai/chat           chat about the class data
//   POST /api/ai/quiz           generate practice MCQs on a topic
//   GET  /api/ai/status         is AI configured? (used by the UI)

import { Router } from "express";
import Student from "../models/Student.js";
import {
  aiConfigured,
  describeAiError,
  generateJSON,
  generateText,
  MODEL,
} from "../lib/gemini.js";

const router = Router();

// Every AI route needs a key. Check once, here, instead of in each handler.
router.use((req, res, next) => {
  if (!aiConfigured() && req.path !== "/status") {
    return res.status(503).json({
      error:
        "AI is not configured on this server. Add GEMINI_API_KEY to your .env file and restart.",
    });
  }
  next();
});

// GET /api/ai/status - lets the frontend hide AI buttons when the key is absent
router.get("/status", (req, res) => {
  res.json({ configured: aiConfigured(), model: aiConfigured() ? MODEL : null });
});

// POST /api/ai/feedback/:id
router.post("/feedback/:id", async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ error: "Student not found" });

  // Data minimisation: the model needs the marks, not the student's identity.
  // We deliberately do NOT send name, USN or email to a third-party service.
  const prompt = `You are a supportive academic mentor for a ${student.course} student in semester ${student.semester}.
They scored ${student.marks} out of 100 in their internal assessment.
Give exactly 3 short, specific, encouraging study tips as a numbered list.
Maximum 80 words in total. No preamble, no sign-off.`;

  try {
    const feedback = await generateText(prompt, { temperature: 0.7 });
    res.json({ feedback, model: MODEL });
  } catch (err) {
    res.status(502).json({ error: describeAiError(err) });
  }
});

// POST /api/ai/chat   body: { messages: [{ role: "user"|"model", text: "..." }] }
router.post("/chat", async (req, res) => {
  const { messages } = req.body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages must be a non-empty array" });
  }

  // Give the model real context about the class, but only aggregate numbers.
  const [stats] = await Student.aggregate([
    {
      $group: {
        _id: null,
        count: { $sum: 1 },
        average: { $avg: "$marks" },
        highest: { $max: "$marks" },
        lowest: { $min: "$marks" },
        passed: { $sum: { $cond: [{ $gte: ["$marks", 40] }, 1, 0] } },
      },
    },
  ]);

  const context = stats
    ? `Class data: ${stats.count} students, average ${stats.average.toFixed(1)}, highest ${stats.highest}, lowest ${stats.lowest}, ${stats.passed} passed (pass mark 40).`
    : "There are no students in the database yet.";

  const history = messages
    .slice(-10) // keep the prompt small and the cost low
    .map((m) => `${m.role === "user" ? "Student" : "Assistant"}: ${m.text}`)
    .join("\n");

  const prompt = `You are a helpful assistant inside a college Student Record app.
${context}
Answer in 3 sentences or fewer. If the question needs data you were not given, say so plainly.

${history}
Assistant:`;

  try {
    const reply = await generateText(prompt, { temperature: 0.4 });
    res.json({ reply });
  } catch (err) {
    res.status(502).json({ error: describeAiError(err) });
  }
});

// POST /api/ai/quiz   body: { topic: "JavaScript arrays", count: 3 }
router.post("/quiz", async (req, res) => {
  const { topic, count = 3 } = req.body;
  if (!topic) return res.status(400).json({ error: "topic is required" });

  const n = Math.min(Math.max(Number(count) || 3, 1), 10);
  const prompt = `Write ${n} multiple-choice questions about "${topic}" for a first-year college student.
Return JSON: an array of objects with keys question (string), options (array of exactly 4 strings),
answerIndex (number 0-3) and explanation (string, max 25 words).
Return the array only.`;

  try {
    const data = await generateJSON(prompt, { temperature: 0.8 });

    // Never trust generated content blindly - validate the shape before sending it on.
    const questions = (Array.isArray(data) ? data : data.questions ?? []).filter(
      (q) =>
        q &&
        typeof q.question === "string" &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        Number.isInteger(q.answerIndex) &&
        q.answerIndex >= 0 &&
        q.answerIndex <= 3
    );

    if (questions.length === 0) {
      return res.status(502).json({ error: "The AI did not return usable questions. Try again." });
    }
    res.json({ topic, questions });
  } catch (err) {
    res.status(err.status || 502).json({ error: describeAiError(err) });
  }
});

export default router;
