import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.BACKEND_PORT || 5000;
app.use(
  cors({
    origin: "http://localhost:3000",
  })
);

app.use(express.json({ limit: "2mb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    if (file.mimetype === "application/pdf") {
      callback(null, true);
    } else {
      callback(new Error("Only PDF files are allowed."));
    }
  },
});

function createAnalysisPrompt(jobDescription) {
  return `
You are CareerCraft AI, an expert placement assistant for engineering
students and fresh graduates.

Analyse the attached candidate resume against the following job description.

Your response must contain these sections:

1. Overall Match Score — provide a score out of 100.
2. Candidate Strengths — list the strongest matching qualifications.
3. Matching Skills — list skills present in both documents.
4. Missing Skills — list important job requirements absent from the resume.
5. Resume Improvements — give specific and honest improvements.
6. Suggested Resume Bullet Points — provide three improved bullet points.
7. Interview Preparation — provide five likely interview questions.
8. Seven-Day Preparation Plan — provide one actionable task for each day.

Do not invent qualifications or experience that are not present in the resume.
Keep the response professional, constructive and suitable for an entry-level
candidate.

JOB DESCRIPTION:
${jobDescription}
`;
}

function getGeminiClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is not configured.");
  }

  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });
}

function setStreamingHeaders(res) {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("X-Content-Type-Options", "nosniff");
}

app.get("/", (req, res) => {
  res.json({
    message: "CareerCraft AI backend is running",
    status: "success",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    service: "CareerCraft AI API",
  });
});

app.post("/api/analyze-pdf", upload.single("resume"), async (req, res) => {
  try {
    const jobDescription = req.body.jobDescription;

    if (!req.file) {
      return res.status(400).json({
        error: "Please upload a PDF resume.",
      });
    }

    if (!jobDescription?.trim()) {
      return res.status(400).json({
        error: "Please enter the job description.",
      });
    }

    const ai = getGeminiClient();
    const pdfBase64 = req.file.buffer.toString("base64");
    const prompt = createAnalysisPrompt(jobDescription);

    setStreamingHeaders(res);

    const stream = await ai.models.generateContentStream({
      model: "gemini-3.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: "application/pdf",
                data: pdfBase64,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      ],
    });

    for await (const chunk of stream) {
      if (chunk.text) {
        res.write(chunk.text);
      }
    }

    res.end();
  } catch (error) {
    console.error("PDF analysis error:", error);

    if (!res.headersSent) {
      res.status(500).json({
        error: error.message || "Unable to analyse the PDF.",
      });
    } else {
      res.end();
    }
  }
});
app.post("/api/interview/question", async (req, res) => {
  try {
    const { jobRole, skills } = req.body;

    if (!jobRole?.trim()) {
      return res.status(400).json({
        error: "Please enter a target job role.",
      });
    }

    const ai = getGeminiClient();

    const prompt = `
You are CareerCraft AI, a professional technical interviewer.

Generate exactly one interview question for an entry-level candidate.

Target job role: ${jobRole}
Candidate skills: ${skills || "Not provided"}

Requirements:
- Ask one clear and realistic interview question.
- Choose either a technical, behavioural or project-based question.
- Make it suitable for a student or fresh graduate.
- Do not provide the answer.
- Do not add introductory text.
`;

    setStreamingHeaders(res);

    const stream = await ai.models.generateContentStream({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    for await (const chunk of stream) {
      if (chunk.text) {
        res.write(chunk.text);
      }
    }

    res.end();
  } catch (error) {
    console.error("Question generation error:", error);

    if (!res.headersSent) {
      res.status(500).json({
        error: "Unable to generate an interview question.",
      });
    } else {
      res.end();
    }
  }
});

app.post("/api/interview/evaluate", async (req, res) => {
  try {
    const { jobRole, question, answer } = req.body;

    if (!question?.trim() || !answer?.trim()) {
      return res.status(400).json({
        error: "The interview question and answer are required.",
      });
    }

    const ai = getGeminiClient();

    const prompt = `
You are CareerCraft AI, an expert interview coach.

Evaluate the candidate's answer honestly and constructively.

Target job role:
${jobRole || "Entry-level role"}

Interview question:
${question}

Candidate answer:
${answer}

Return these sections:

1. Answer Score — give a score out of 10.
2. What Was Done Well — mention specific strengths.
3. What Could Be Improved — identify missing or unclear points.
4. Better Answer Structure — explain how to organize the response.
5. Example Improved Answer — provide a strong but realistic sample answer.
6. Final Interview Tip — provide one short actionable tip.

Do not claim that the candidate mentioned something that is absent from their
answer. Keep the feedback supportive and suitable for a student or fresher.
`;

    setStreamingHeaders(res);

    const stream = await ai.models.generateContentStream({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    for await (const chunk of stream) {
      if (chunk.text) {
        res.write(chunk.text);
      }
    }

    res.end();
  } catch (error) {
    console.error("Answer evaluation error:", error);

    if (!res.headersSent) {
      res.status(500).json({
        error: "Unable to evaluate the interview answer.",
      });
    } else {
      res.end();
    }
  }
});
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        error: "The PDF must be smaller than 5 MB.",
      });
    }

    return res.status(400).json({
      error: error.message,
    });
  }

  if (error) {
    return res.status(400).json({
      error: error.message,
    });
  }

  next();
});

app.listen(PORT, () => {
  console.log(`CareerCraft AI backend running on http://localhost:${PORT}`);
});