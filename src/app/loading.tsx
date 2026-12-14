export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="grid animate-pulse grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-56 rounded-2xl bg-stone-500/20" />)}
    </div>
  );
}
