"use client";

import Link from "next/link";

export default function Error({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-16 text-center">
      <p className="text-sm font-medium text-primary">Something went wrong</p>
      <h1 className="mt-2 text-3xl font-bold text-heading">Unable to load this page</h1>
      <p className="mt-3 max-w-md text-body">
        Please try again. If the problem continues, return to the home page.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-lg border border-dark px-4 py-2 text-sm font-medium text-heading hover:bg-background-tertiary"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
