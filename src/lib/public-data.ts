import { unstable_cache } from "next/cache";
import { asc, eq, inArray } from "drizzle-orm";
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
  type ProjectImage,
  type Skill,
} from "@/db/schema";

export type PublicProject = Project & {
  coverUrl: string | null;
};

export type PublicProjectDetail = Project & {
  images: Pick<ProjectImage, "id" | "url" | "sortOrder">[];
};

export type PublicExperience = Experience & {
  photos: Pick<ExperiencePhoto, "id" | "url" | "sortOrder">[];
};

async function loadProfile(): Promise<Profile | null> {
  const rows = await db.select().from(profile).limit(1);
  return rows[0] ?? null;
}

async function loadSkills(): Promise<Skill[]> {
  return db.select().from(skills).orderBy(asc(skills.sortOrder));
}

async function attachProjectCovers(projectRows: Project[]): Promise<PublicProject[]> {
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

async function loadFeaturedProjects(): Promise<PublicProject[]> {
  const projectRows = await db
    .select()
    .from(projects)
    .orderBy(asc(projects.sortOrder))
    .limit(6);

  return attachProjectCovers(projectRows);
}

async function loadAllProjects(): Promise<PublicProject[]> {
  const projectRows = await db.select().from(projects).orderBy(asc(projects.sortOrder));
  return attachProjectCovers(projectRows);
}

async function loadProjectBySlug(slug: string): Promise<PublicProjectDetail | null> {
  const rows = await db.select().from(projects).where(eq(projects.slug, slug)).limit(1);
  const project = rows[0];
  if (!project) {
    return null;
  }

  const images = await db
    .select({
      id: projectImages.id,
      url: projectImages.url,
      sortOrder: projectImages.sortOrder,
    })
    .from(projectImages)
    .where(eq(projectImages.projectId, project.id))
    .orderBy(asc(projectImages.sortOrder));

  return { ...project, images };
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

async function loadAllExperiences(): Promise<PublicExperience[]> {
  const [experienceRows, photoRows] = await Promise.all([
    db.select().from(experiences).orderBy(asc(experiences.sortOrder)),
    db
      .select({
        id: experiencePhotos.id,
        experienceId: experiencePhotos.experienceId,
        url: experiencePhotos.url,
        sortOrder: experiencePhotos.sortOrder,
      })
      .from(experiencePhotos)
      .orderBy(asc(experiencePhotos.sortOrder)),
  ]);

  const photosByExperienceId = new Map<string, PublicExperience["photos"]>();
  for (const photo of photoRows) {
    const current = photosByExperienceId.get(photo.experienceId) ?? [];
    current.push({
      id: photo.id,
      url: photo.url,
      sortOrder: photo.sortOrder,
    });
    photosByExperienceId.set(photo.experienceId, current);
  }

  return experienceRows.map((experience) => ({
    ...experience,
    photos: photosByExperienceId.get(experience.id) ?? [],
  }));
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

export const getPublicProjects = unstable_cache(loadAllProjects, ["public-projects"], {
  tags: ["projects"],
});

export async function getPublicProjectBySlug(slug: string) {
  return unstable_cache(
    async () => loadProjectBySlug(slug),
    ["public-project", slug],
    { tags: ["projects"] },
  )();
}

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

export const getPublicExperiences = unstable_cache(
  loadAllExperiences,
  ["public-experiences"],
  { tags: ["experiences", "gallery"] },
);
