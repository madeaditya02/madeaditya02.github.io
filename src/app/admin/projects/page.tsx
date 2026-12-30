import { redirect } from "next/navigation";
import { ProjectsManager } from "@/components/admin/projects-manager";
import { getAdminSession } from "@/lib/auth";
import { getAdminProjects } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const projects = await getAdminProjects();

  return <ProjectsManager projects={projects} />;
}
