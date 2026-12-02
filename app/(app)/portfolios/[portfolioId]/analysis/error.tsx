"use client";

import { useEffect } from "react";

export default function PortfolioAnalysisError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Portfolio analysis failed", error);
  }, [error]);

  return (
    <div className="card mx-auto max-w-xl text-center">
      <h1 className="text-xl font-semibold">Unable to load portfolio analysis</h1>
      <p className="mt-2 text-sm text-slate-600">The analysis could not be calculated right now. Please try again.</p>
      <button className="button mt-5" onClick={reset} type="button">Try again</button>
    </div>
  );
}
