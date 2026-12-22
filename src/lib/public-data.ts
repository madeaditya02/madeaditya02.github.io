import { unstable_cache } from "next/cache";
import { asc, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  experiencePhotos,
  experiences,
  profile,
  projectImages,
  projects,
  skills,
  type Experience,
  type ExperiencePhoto,
  type Profile,
  type Project,
  type Skill,
} from "@/db/schema";

export type PublicProject = Project & {
  coverUrl: string | null;
};

async function loadProfile(): Promise<Profile | null> {
  const rows = await db.select().from(profile).limit(1);
  return rows[0] ?? null;
}

async function loadSkills(): Promise<Skill[]> {
  return db.select().from(skills).orderBy(asc(skills.sortOrder));
}

async function loadFeaturedProjects(): Promise<PublicProject[]> {
  const projectRows = await db
    .select()
    .from(projects)
    .orderBy(asc(projects.sortOrder))
    .limit(6);

  if (projectRows.length === 0) {
    return [];
  }

  const imageRows = await db
    .select()
    .from(projectImages)
    .where(
      inArray(
        projectImages.projectId,
        projectRows.map((project) => project.id),
      ),
    )
    .orderBy(asc(projectImages.sortOrder));

  const coverByProjectId = new Map<string, string>();
  for (const image of imageRows) {
    if (!coverByProjectId.has(image.projectId)) {
      coverByProjectId.set(image.projectId, image.url);
    }
  }

  return projectRows.map((project) => ({
    ...project,
    coverUrl: coverByProjectId.get(project.id) ?? null,
  }));
}

async function loadFeaturedExperiences(): Promise<Experience[]> {
  return db.select().from(experiences).orderBy(asc(experiences.sortOrder)).limit(4);
}

async function loadGalleryPhotos(): Promise<ExperiencePhoto[]> {
  return db
    .select()
    .from(experiencePhotos)
    .orderBy(asc(experiencePhotos.galleryOrder))
    .limit(4);
}

export const getPublicProfile = unstable_cache(loadProfile, ["public-profile"], {
  tags: ["profile"],
});

export const getPublicSkills = unstable_cache(loadSkills, ["public-skills"], {
  tags: ["skills"],
});

export const getPublicFeaturedProjects = unstable_cache(
  loadFeaturedProjects,
  ["public-featured-projects"],
  { tags: ["projects"] },
);

export const getPublicFeaturedExperiences = unstable_cache(
  loadFeaturedExperiences,
  ["public-featured-experiences"],
  { tags: ["experiences"] },
);

export const getPublicGalleryPhotos = unstable_cache(
  loadGalleryPhotos,
  ["public-gallery-photos"],
  { tags: ["gallery"] },
);
