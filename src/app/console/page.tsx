import Link from "next/link";

export default function ConsolePlaceholderPage() {
  return (
    <main className="max-w-5xl mx-auto px-6 py-10 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Leash-it Mission Control</h1>
        <Link href="/" className="text-xs underline" style={{ color: "var(--secondary)" }}>
          Back to Home
        </Link>
      </div>
      <p className="text-sm" style={{ color: "var(--ink-2)" }}>
        Phase 1 foundation active — Layer 1 deterministic firewall and live
        npm/PyPI slopsquatting engine ready. Full Mission Control UI lands in
        Phase 4.
      </p>
    </main>
  );
}
