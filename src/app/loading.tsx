export default function Loading() {
  return (
    <main
      className="flex min-h-screen items-center justify-center p-6"
      role="status"
      aria-live="polite"
    >
      <p className="text-muted-foreground text-sm">Memuat data...</p>
    </main>
  );
}
