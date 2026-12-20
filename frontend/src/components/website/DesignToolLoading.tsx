export function DesignToolLoading({ title }: { title: string }) {
  return (
    <main className="flex min-h-[65vh] flex-col items-center justify-center gap-4 bg-soft-cream px-5 py-16 text-center" aria-busy="true">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-sand-beige border-t-coffee-brown motion-reduce:animate-none" aria-hidden="true" />
      <p role="status" className="text-sm text-deep-espresso/70">Opening {title}…</p>
    </main>
  );
}
