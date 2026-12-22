import Link from "next/link";
import { redirect } from "next/navigation";
import { LuArrowLeft } from "react-icons/lu";
import { LoginForm } from "@/components/admin/login-form";
import { getAdminSession } from "@/lib/auth";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  const params = await searchParams;
  const nextPath =
    params.next && params.next.startsWith("/admin") ? params.next : "/admin";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface-tertiary px-4">
      <section className="flex w-full max-w-[408px] flex-col gap-4 rounded-lg border border-border bg-surface p-8">
        <h1 className="text-center text-[24px] font-bold leading-[1.3] text-heading">
          Welcome Made Aditya
        </h1>
        <p className="text-center text-[14px] leading-[1.5] text-body">Portfolio Admin</p>
        <LoginForm nextPath={nextPath} />
      </section>
      <Link
        href="/"
        className="flex items-center justify-center gap-2.5 text-[14px] font-medium leading-[1.5] text-body hover:text-heading"
      >
        <LuArrowLeft className="size-5 text-[#545F73]" aria-hidden="true" />
        Back to portfolio
      </Link>
    </main>
  );
}
