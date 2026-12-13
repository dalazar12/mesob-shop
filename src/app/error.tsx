"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="my-4 text-stone-600">Check what you entered and try again.</p>
      <button onClick={reset} className="btn">Try again</button>
    </div>
  );
}
