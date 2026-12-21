import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-semibold">404</h1>
      <p className="text-muted-foreground text-sm">Halaman tidak ditemukan.</p>
      <Link
        href="/login"
        className="rounded-md border px-4 py-2 text-sm font-medium"
      >
        Kembali ke halaman login
      </Link>
    </main>
  );
}
