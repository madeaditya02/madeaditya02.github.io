"use client";

import { useMemo, useState } from "react";
import { formatExperienceRange } from "@/lib/experience-dates";
import type { PublicExperience } from "@/lib/public-data";

const PREFERRED_CATEGORIES = ["Event", "Organization", "Work"];

export function ExperiencesCatalog({ experiences }: { experiences: PublicExperience[] }) {
  const [activeCategory, setActiveCategory] = useState("All");

  const categoryFilters = useMemo(() => {
    const unique = Array.from(new Set(experiences.map((experience) => experience.category)));
    const preferred = PREFERRED_CATEGORIES.filter((category) => unique.includes(category));
    const extras = unique.filter((category) => !PREFERRED_CATEGORIES.includes(category));
    return ["All", ...preferred, ...extras];
  }, [experiences]);

  const visibleExperiences =
    activeCategory === "All"
      ? experiences
      : experiences.filter((experience) => experience.category === activeCategory);

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {categoryFilters.map((category) => {
          const active = category === activeCategory;

          return (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
                active
                  ? "border-primary bg-background-secondary text-primary"
                  : "border-border bg-white text-body hover:border-primary hover:text-primary"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {visibleExperiences.length === 0 ? (
        <p className="text-sm text-body">No experiences match this filter.</p>
      ) : (
        <div className="flex w-full flex-col gap-6">
          {visibleExperiences.map((experience) => (
            <article
              key={experience.id}
              className="flex w-full min-w-0 flex-col gap-2 rounded-xl border border-card-stroke bg-white p-5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold break-words text-heading">{experience.role}</h2>
                <span className="rounded-full bg-background-secondary px-2 py-1 text-xs font-semibold text-primary">
                  {experience.category}
                </span>
              </div>
              <p className="text-sm font-medium break-words text-body">
                {experience.organization}
                {"  ·  "}
                {formatExperienceRange(
                  experience.startDate,
                  experience.endDate,
                  experience.isOngoing,
                )}
              </p>
              <p className="text-sm break-words text-body">{experience.description}</p>
              {experience.photos.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {experience.photos.map((photo) => (
                    <img
                      key={photo.id}
                      src={photo.url}
                      alt=""
                      className="w-20 h-16 rounded-lg border border-border object-cover"
                    />
                  ))}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
