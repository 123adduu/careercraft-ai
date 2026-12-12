import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
      <section className="max-w-4xl text-center">
        <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-cyan-400">
          Your AI Placement Companion
        </p>

        <h1 className="text-5xl font-bold leading-tight md:text-7xl">
          Build a career that matches your
          <span className="text-cyan-400"> potential.</span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-300">
          CareerCraft AI analyses your resume, compares it with job
          descriptions, identifies missing skills and prepares you for
          interviews.
        </p>

        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            href="/analyze"
            className="rounded-xl bg-cyan-400 px-7 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300"
          >
            Analyse My Resume
          </Link>

          <Link
  href="/interview"
  className="rounded-xl border border-slate-600 px-7 py-3 font-semibold transition hover:border-cyan-400 hover:text-cyan-400"
>
  Practise Interview
</Link>
        </div>
      </section>
    </main>
  );
}