"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function InterviewPage() {
  const [jobRole, setJobRole] = useState("");
  const [skills, setSkills] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);

  async function readStream(
    response: Response,
    updateValue: (value: string) => void
  ) {
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "The request failed.");
    }

    if (!response.body) {
      throw new Error("The server did not return a response.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let completeText = "";

    while (true) {
      const { value, done } = await reader.read();

      if (done) {
        break;
      }

      completeText += decoder.decode(value, { stream: true });
      updateValue(completeText);
    }
  }

  async function generateQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!jobRole.trim()) {
      setError("Please enter your target job role.");
      return;
    }

    setError("");
    setQuestion("");
    setAnswer("");
    setFeedback("");
    setIsGenerating(true);

    try {
      const response = await fetch(
        "/backend-api/interview/question",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            jobRole,
            skills,
          }),
        }
      );

      await readStream(response, setQuestion);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to generate a question."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function evaluateAnswer() {
    if (!question.trim()) {
      setError("Generate an interview question first.");
      return;
    }

    if (!answer.trim()) {
      setError("Please type your answer.");
      return;
    }

    setError("");
    setFeedback("");
    setIsEvaluating(true);

    try {
      const response = await fetch(
        "/backend-api/interview/evaluate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            jobRole,
            question,
            answer,
          }),
        }
      );

      await readStream(response, setFeedback);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to evaluate your answer."
      );
    } finally {
      setIsEvaluating(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-10 text-white">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/"
          className="text-sm font-medium text-cyan-400 hover:text-cyan-300"
        >
          ← Back to Home
        </Link>

        <header className="mt-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
            AI Interview Practice
          </p>

          <h1 className="mt-3 text-4xl font-bold md:text-5xl">
            Practise, improve and interview with confidence
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-slate-400">
            Generate role-specific interview questions and receive personalized
            feedback on your answers.
          </p>
        </header>

        <form
          onSubmit={generateQuestion}
          className="mt-12 rounded-2xl border border-slate-800 bg-slate-900 p-6"
        >
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label htmlFor="jobRole" className="font-semibold">
                Target job role
              </label>

              <input
                id="jobRole"
                value={jobRole}
                onChange={(event) => setJobRole(event.target.value)}
                placeholder="Example: Software Developer Intern"
                className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 p-4 outline-none placeholder:text-slate-600 focus:border-cyan-400"
              />
            </div>

            <div>
              <label htmlFor="skills" className="font-semibold">
                Your skills
              </label>

              <input
                id="skills"
                value={skills}
                onChange={(event) => setSkills(event.target.value)}
                placeholder="Example: Java, SQL, React, Node.js"
                className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 p-4 outline-none placeholder:text-slate-600 focus:border-cyan-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isGenerating}
            className="mt-6 w-full rounded-xl bg-cyan-400 px-6 py-4 font-bold text-slate-950 transition hover:bg-cyan-300 disabled:bg-slate-600"
          >
            {isGenerating
              ? "Generating your question..."
              : "Generate Interview Question"}
          </button>
        </form>

        {error && (
          <div className="mt-6 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-red-300">
            {error}
          </div>
        )}

        {(question || isGenerating) && (
          <section className="mt-8 rounded-2xl border border-cyan-400/30 bg-slate-900 p-6">
            <h2 className="text-xl font-bold text-cyan-400">
              Interview Question
            </h2>

            <div className="mt-4 whitespace-pre-wrap leading-8 text-slate-200">
              {question}
              {isGenerating && (
                <span className="ml-1 animate-pulse text-cyan-400">▋</span>
              )}
            </div>

            {!isGenerating && question && (
              <>
                <label
                  htmlFor="answer"
                  className="mt-8 block text-lg font-semibold"
                >
                  Your answer
                </label>

                <textarea
                  id="answer"
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  rows={7}
                  placeholder="Type your interview answer here..."
                  className="mt-3 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 p-4 outline-none placeholder:text-slate-600 focus:border-cyan-400"
                />

                <button
                  type="button"
                  onClick={evaluateAnswer}
                  disabled={isEvaluating}
                  className="mt-5 w-full rounded-xl bg-emerald-400 px-6 py-4 font-bold text-slate-950 transition hover:bg-emerald-300 disabled:bg-slate-600"
                >
                  {isEvaluating
                    ? "Evaluating your answer..."
                    : "Evaluate My Answer"}
                </button>
              </>
            )}
          </section>
        )}

        {(feedback || isEvaluating) && (
          <section className="mt-8 rounded-2xl border border-emerald-400/30 bg-slate-900 p-6">
            <h2 className="text-xl font-bold text-emerald-400">
              AI Interview Feedback
            </h2>

            <div className="mt-4 whitespace-pre-wrap leading-8 text-slate-200">
              {feedback}
              {isEvaluating && (
                <span className="ml-1 animate-pulse text-emerald-400">▋</span>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}