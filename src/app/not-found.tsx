import Link from "next/link";
import { PublicShell } from "@/components/public/public-shell";

export default function NotFound() {
  return (
    <PublicShell>
      <main className="mt-20 flex min-h-[60vh] flex-col items-center justify-center px-5 py-16 text-center">
        <p className="text-sm font-medium text-primary">404</p>
        <h1 className="mt-2 text-3xl font-bold text-heading">Page not found</h1>
        <p className="mt-3 max-w-md text-body">
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover"
        >
          Back to home
        </Link>
      </main>
    </PublicShell>
  );
}
