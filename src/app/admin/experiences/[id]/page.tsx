import { notFound, redirect } from "next/navigation";
import { ExperienceForm } from "@/components/admin/experience-form";
import { getAdminSession } from "@/lib/auth";
import { getAdminExperience } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminEditExperiencePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const { id } = await params;
  const experience = await getAdminExperience(id);

  if (!experience) {
    notFound();
  }

  return <ExperienceForm mode="edit" experience={experience} />;
}
