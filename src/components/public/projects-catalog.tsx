"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { PublicProject } from "@/lib/public-data";

export function ProjectsCatalog({ projects }: { projects: PublicProject[] }) {
  const [activeTech, setActiveTech] = useState("All");

  const techFilters = useMemo(() => {
    const unique = new Set<string>();
    for (const project of projects) {
      for (const tech of project.techStack) {
        unique.add(tech);
      }
    }
    return ["All", ...Array.from(unique)];
  }, [projects]);

  const visibleProjects =
    activeTech === "All"
      ? projects
      : projects.filter((project) => project.techStack.includes(activeTech));

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {techFilters.map((tech) => {
          const active = tech === activeTech;

          return (
            <button
              key={tech}
              type="button"
              onClick={() => setActiveTech(tech)}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
                active
                  ? "border-primary bg-background-secondary text-primary"
                  : "border-border bg-white text-body hover:border-primary hover:text-primary"
              }`}
            >
              {tech}
            </button>
          );
        })}
      </div>

      {visibleProjects.length === 0 ? (
        <p className="text-sm text-body">No projects match this filter.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProjects.map((project) => (
            <Link
              key={project.id}
              href={`/projects/${project.slug}`}
              className="flex flex-col gap-3 rounded-xl border border-card-stroke bg-white p-4 hover:border-primary"
            >
              {project.coverUrl ? (
                <img
                  src={project.coverUrl}
                  alt=""
                  className="h-[238px] w-full rounded-lg object-cover object-top"
                />
              ) : (
                <div className="h-[238px] w-full rounded-lg border border-border bg-background-tertiary" />
              )}
              <h2 className="text-xl font-bold text-heading">{project.title}</h2>
              <p className="text-sm text-body">{project.shortDescription}</p>
              <div className="flex flex-wrap gap-2">
                {project.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded bg-background-tertiary px-2 py-1 text-xs font-semibold uppercase text-body"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
