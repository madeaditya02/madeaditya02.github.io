import { redirect } from "next/navigation";
import { ExperienceForm } from "@/components/admin/experience-form";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminNewExperiencePage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return <ExperienceForm mode="new" />;
}
