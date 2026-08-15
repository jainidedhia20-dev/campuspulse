const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { GoogleGenAI } = require("@google/genai");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});


// =====================================================
// TEST ROUTE
// =====================================================

app.get("/", (req, res) => {
  res.json({
    message: "CampusPulse backend is running!",
  });
});


// =====================================================
// AI NOTICE EXTRACTION
// =====================================================

app.post("/api/extract", async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({
        error: "Notice text is required.",
      });
    }

    const prompt = `
You are CampusPulse, an AI assistant for college students.

Analyze this college notice.

Return ONLY valid JSON.

Use exactly this format:

{
  "title": "short title",
  "deadline": "YYYY-MM-DD",
  "category": "exam/event/scholarship/internship/other",
  "summary": "one line summary"
}

Rules:
- deadline must be YYYY-MM-DD.
- Choose the most important student action/deadline date.
- Do not include markdown.
- Do not include explanations outside JSON.

NOTICE:

${text}
`;

    const response =
      await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
      });

    let result = response.text.trim();

    result = result
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const extracted = JSON.parse(result);

    res.json(extracted);

  } catch (error) {

    console.error(
      "EXTRACTION ERROR:",
      error
    );

    res.status(500).json({
      error: "Failed to analyze the notice.",
      details: error.message,
    });
  }
});


// =====================================================
// AI CHAT ASSISTANT
// =====================================================

app.post("/api/chat", async (req, res) => {

  console.log("CHAT REQUEST RECEIVED");

  try {

    const {
      question,
      documents,
    } = req.body;


    if (!question || !question.trim()) {

      return res.status(400).json({
        error: "Question is required.",
      });

    }


    const savedDocuments =
      documents || [];


    if (savedDocuments.length === 0) {

      return res.json({

        answer:
          "You haven't added any college notices yet. Analyze a notice first and I'll be able to answer questions about it.",

      });

    }


    const context =
      savedDocuments
        .map(
          (doc, index) => {

            return `
DOCUMENT ${index + 1}

Title:
${doc.title || "Unknown"}

Category:
${doc.category || "Unknown"}

Deadline:
${doc.deadline || "Unknown"}

Summary:
${doc.summary || "No summary available"}

Original Notice:
${doc.originalText || "Not available"}
`;

          }
        )
        .join(
          "\n----------------------\n"
        );


    const prompt = `

You are CampusPulse AI Buddy.

You are helping a college student understand their saved college notices.

IMPORTANT RULES:

1. ONLY use information from the saved notices below.

2. NEVER invent information.

3. If the answer cannot be found, say:
"I couldn't find that information in your saved notices."

4. If the student asks for the nearest deadline, compare all available deadlines and identify the earliest upcoming one.

5. Keep your answer concise and easy for a student to understand.

6. Mention the notice title when useful.

SAVED COLLEGE NOTICES:

${context}

STUDENT QUESTION:

${question}

Answer the student's question now.

`;


    const response =
      await ai.models.generateContent({

        model:
          "gemini-3.6-flash",

        contents:
          prompt,

      });


    const answer =
      response.text ||
      "I couldn't find an answer in your saved notices.";


    res.json({

      answer:
        answer.trim(),

    });


  } catch (error) {

    console.error(
      "CHAT ERROR:",
      error
    );


    res.status(500).json({

      error:
        "Failed to answer your question.",

      details:
        error.message,

    });

  }

});


// =====================================================
// START SERVER
// =====================================================

const PORT = 5000;

app.listen(
  PORT,
  () => {

    console.log(
      `CampusPulse server running on http://localhost:${PORT}`
    );

  }
);