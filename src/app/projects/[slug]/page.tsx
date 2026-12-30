import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaGithub } from "react-icons/fa6";
import { LuArrowLeft, LuExternalLink } from "react-icons/lu";
import { FadeIn } from "@/components/public/FadeIn";
import { ProjectImageCarousel } from "@/components/public/ProjectImageCarousel";
import { PublicShell } from "@/components/public/public-shell";
import { StaggerItem, StaggerList } from "@/components/public/StaggerList";
import { getPublicProjectBySlug } from "@/lib/public-data";
import { createPageMetadata } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublicProjectBySlug(slug);

  if (!project) {
    return { title: "Project not found" };
  }

  return createPageMetadata({
    title: project.title,
    description: project.shortDescription,
    path: `/projects/${project.slug}`,
    image: project.images[0]?.url ?? null,
  });
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getPublicProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const fullDescription =
    project.content.trim() && project.content.trim() !== project.shortDescription.trim()
      ? project.content
      : null;

  return (
    <PublicShell>
      <main className="mt-10 overflow-x-hidden px-5 py-10 sm:px-10 lg:mt-20 lg:px-20">
        <div className="flex w-full min-w-0 flex-col gap-6">
          <FadeIn>
            <Link
              href="/projects"
              className="inline-flex items-center gap-2.5 text-sm font-medium text-body hover:text-heading"
            >
              <LuArrowLeft className="size-5" aria-hidden="true" />
              Back to Projects
            </Link>
          </FadeIn>

          <FadeIn delay={0.05}>
            <h1 className="text-3xl font-bold break-words text-heading">{project.title}</h1>
          </FadeIn>
          <FadeIn delay={0.1}>
            <p className="text-base text-body">{project.shortDescription}</p>
          </FadeIn>

          {project.techStack.length > 0 ? (
            <StaggerList className="flex flex-wrap gap-2" stagger={0.05}>
              {project.techStack.map((tech) => (
                <StaggerItem key={tech} variant="scale">
                  <span className="rounded bg-background-tertiary px-2 py-1 text-xs font-semibold uppercase text-body">
                    {tech}
                  </span>
                </StaggerItem>
              ))}
            </StaggerList>
          ) : null}

          {project.liveDemoUrl || project.githubUrl ? (
            <FadeIn delay={0.15}>
              <div className="flex flex-wrap gap-3">
                {project.liveDemoUrl ? (
                  <a
                    href={project.liveDemoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover"
                  >
                    Live Demo
                    <LuExternalLink className="size-4" aria-hidden="true" />
                  </a>
                ) : null}
                {project.githubUrl ? (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-dark px-4 py-2 text-sm font-medium text-heading hover:bg-background-tertiary"
                  >
                    Repository
                    <FaGithub className="size-4" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </FadeIn>
          ) : null}

          <FadeIn variant="down" delay={0.2} className="mx-auto w-full sm:w-[80%] lg:w-[60%]">
            <ProjectImageCarousel images={project.images} title={project.title} />
          </FadeIn>

          {fullDescription ? (
            <div className="flex flex-col gap-3">
              <FadeIn>
                <h2 className="text-xl font-bold text-heading">About this project</h2>
              </FadeIn>
              <FadeIn delay={0.1}>
                <p className="whitespace-pre-wrap text-base text-body">{fullDescription}</p>
              </FadeIn>
            </div>
          ) : null}
        </div>
      </main>
    </PublicShell>
  );
}
