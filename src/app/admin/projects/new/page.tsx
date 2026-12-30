import { redirect } from "next/navigation";
import { ProjectForm } from "@/components/admin/project-form";
import { getAdminSession } from "@/lib/auth";
import { getSkills } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminNewProjectPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const skills = await getSkills();

  return <ProjectForm mode="new" skillNames={skills.map((skill) => skill.name)} />;
}
