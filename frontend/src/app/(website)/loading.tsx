export default function Loading() {
  return (
    <main className="site-width min-h-[75vh] py-16" role="status">
      <span className="sr-only">Loading page…</span>
      <div aria-hidden="true" className="space-y-5 motion-safe:animate-pulse">
        <div className="h-10 w-2/3 max-w-md rounded bg-coffee-brown/10" />
        <div className="h-4 w-4/5 max-w-xl rounded bg-coffee-brown/10" />
        <div className="h-[42vh] rounded-2xl bg-coffee-brown/5" />
      </div>
    </main>
  );
}
