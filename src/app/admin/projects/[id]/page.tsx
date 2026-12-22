import { notFound, redirect } from "next/navigation";
import { ProjectForm } from "@/components/admin/project-form";
import { getAdminSession } from "@/lib/auth";
import { getAdminProject, getSkills } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminEditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const { id } = await params;
  const [project, skills] = await Promise.all([getAdminProject(id), getSkills()]);

  if (!project) {
    notFound();
  }

  return (
    <ProjectForm
      mode="edit"
      project={project}
      skillNames={skills.map((skill) => skill.name)}
    />
  );
}
