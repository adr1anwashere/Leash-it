import Link from "next/link";

export default function HomePage() {
  return (
    <main className="max-w-4xl mx-auto px-6 py-16 space-y-6">
      <h1 className="text-4xl font-bold tracking-tight">
        Stop rogue AI coding agents before they run.
      </h1>
      <p className="text-base max-w-2xl" style={{ color: "var(--ink-2)" }}>
        Leash-it inspects shell commands, file edits, and package installs across
        parallel coding agents in under 5 ms at $0 runtime cost.
      </p>
      <div className="flex items-center gap-3 pt-2">
        <Link
          href="/console"
          className="px-4 py-2.5 rounded-lg text-sm font-semibold"
          style={{
            backgroundColor: "var(--secondary)",
            color: "var(--secondary-fg)",
          }}
        >
          Open Console
        </Link>
      </div>
    </main>
  );
}
