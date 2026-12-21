import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";

export default async function AdminExperiencesPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return (
    <main className="p-10">
      <h1 className="text-[30px] font-bold leading-[1.3] text-heading">Experiences</h1>
      <p className="mt-2 text-[16px] leading-[1.5] text-body">
        The experiences manager will be added in the next step.
      </p>
    </main>
  );
}
