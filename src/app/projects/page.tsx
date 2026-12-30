import type { Metadata } from "next";
import { FadeIn } from "@/components/public/FadeIn";
import { ProjectsCatalog } from "@/components/public/projects-catalog";
import { PublicShell } from "@/components/public/public-shell";
import { getPublicProjects } from "@/lib/public-data";
import { createPageMetadata } from "@/lib/site";

export const metadata: Metadata = createPageMetadata({
  title: "Projects",
  description: "Web applications, competition platforms, and full-stack projects I've built.",
  path: "/projects",
});

export default async function ProjectsPage() {
  const projects = await getPublicProjects();

  return (
    <PublicShell>
      <main className="mt-20 overflow-x-hidden px-5 py-10 sm:px-10 lg:px-20">
        <div className="flex flex-col gap-6">
          <FadeIn>
            <h1 className="text-3xl font-bold text-heading">Projects</h1>
          </FadeIn>
          <FadeIn delay={0.1}>
            <p className="text-base text-body">
              Web applications, competition platforms, and full-stack projects I&apos;ve built.
            </p>
          </FadeIn>
          <ProjectsCatalog projects={projects} />
        </div>
      </main>
    </PublicShell>
  );
}
