"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function AnalyzePage() {
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!resumeFile) {
      setError("Please select your resume in PDF format.");
      return;
    }

    if (resumeFile.type !== "application/pdf") {
      setError("Only PDF resume files are allowed.");
      return;
    }

    if (resumeFile.size > 5 * 1024 * 1024) {
      setError("The PDF must be smaller than 5 MB.");
      return;
    }

    if (!jobDescription.trim()) {
      setError("Please enter the job description.");
      return;
    }

    setError("");
    setResult("");
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append("resume", resumeFile);
      formData.append("jobDescription", jobDescription);

      const response = await fetch(
        "/backend-api/analyze-pdf",
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Resume analysis failed.");
      }

      if (!response.body) {
        throw new Error("The server did not return a response.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();

        if (done) {
          break;
        }

        const textChunk = decoder.decode(value, { stream: true });
        setResult((previousResult) => previousResult + textChunk);
      }
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong. Please try again.";

      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="text-sm font-medium text-cyan-400 hover:text-cyan-300"
        >
          ← Back to Home
        </Link>

        <header className="mt-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
            AI Resume Analyser
          </p>

          <h1 className="mt-3 text-4xl font-bold md:text-5xl">
            Discover how well you match the job
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-slate-400">
            Upload your PDF resume and paste a job description to receive
            personalized placement guidance.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="mt-12 grid gap-6 lg:grid-cols-2"
        >
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <label htmlFor="resume" className="text-lg font-semibold">
              Upload your resume
            </label>

            <p className="mt-2 text-sm text-slate-400">
              Select a PDF resume smaller than 5 MB.
            </p>

            <input
              id="resume"
              type="file"
              accept="application/pdf,.pdf"
              onChange={(event) => {
                setResumeFile(event.target.files?.[0] || null);
                setError("");
              }}
              className="mt-6 block w-full cursor-pointer rounded-xl border border-dashed border-slate-600 bg-slate-950 p-5 text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-cyan-400 file:px-4 file:py-2 file:font-semibold file:text-slate-950 hover:border-cyan-400"
            />

            {resumeFile && (
              <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <p className="font-medium text-emerald-300">
                  PDF selected successfully
                </p>
                <p className="mt-1 break-all text-sm text-slate-300">
                  {resumeFile.name}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {(resumeFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <label htmlFor="jobDescription" className="text-lg font-semibold">
              Job description
            </label>

            <p className="mt-2 text-sm text-slate-400">
              Paste the complete job description below.
            </p>

            <textarea
              id="jobDescription"
              value={jobDescription}
              onChange={(event) => setJobDescription(event.target.value)}
              rows={14}
              placeholder="Example: We are looking for a software developer with knowledge of Java, React and SQL..."
              className="mt-6 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 p-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-cyan-400"
            />
          </section>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300 lg:col-span-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="rounded-xl bg-cyan-400 px-6 py-4 font-bold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-slate-600 lg:col-span-2"
          >
            {isLoading
              ? "CareerCraft AI is analysing your PDF..."
              : "Analyse My Resume"}
          </button>
        </form>

        {(result || isLoading) && (
          <section className="mt-10 rounded-2xl border border-cyan-400/30 bg-slate-900 p-6 md:p-8">
            <h2 className="text-2xl font-bold text-cyan-400">
              Your CareerCraft Analysis
            </h2>

            <div className="mt-6 whitespace-pre-wrap leading-8 text-slate-200">
              {result}

              {isLoading && (
                <span className="ml-1 inline-block animate-pulse text-cyan-400">
                  ▋
                </span>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}