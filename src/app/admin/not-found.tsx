import Link from "next/link";

export default function AdminNotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-bold">Not found</h1>
      <p className="text-ink-muted">This page doesn’t exist, or you don’t have access to it.</p>
      <Link href="/" className="rounded-xl bg-navy px-5 py-3 font-semibold text-white">Back to the dashboard</Link>
    </main>
  );
}
