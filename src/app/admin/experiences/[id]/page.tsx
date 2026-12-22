import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";

export default async function AdminEditExperiencePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  await params;

  return (
    <main className="flex flex-col gap-4 p-4 sm:p-6 lg:p-10">
      <h1 className="text-[30px] font-bold leading-[1.25] text-heading">Edit experience</h1>
      <p className="text-[16px] leading-[1.6] text-body">
        The experience editor will be added in the next step.
      </p>
      <Link
        href="/admin/experiences"
        className="w-fit rounded-md border border-border bg-surface px-4 py-2 text-[14px] font-medium text-heading hover:bg-surface-tertiary"
      >
        Back to experiences
      </Link>
    </main>
  );
}
