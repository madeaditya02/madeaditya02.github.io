import { asc, eq } from "drizzle-orm";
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

export type AdminProject = Project & {
  coverUrl: string | null;
};

export type AdminProjectEditor = Project & {
  images: Pick<ProjectImage, "id" | "url" | "sortOrder">[];
};

export type AdminExperience = Experience & {
  photoCount: number;
};

export type AdminGalleryPhoto = {
  id: string;
  url: string;
  galleryOrder: number;
  experienceId: string;
  experienceRole: string;
};

export type AdminExperienceEditor = Experience & {
  photos: Pick<ExperiencePhoto, "id" | "url" | "sortOrder" | "galleryOrder">[];
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string) {
  return UUID_PATTERN.test(value);
}

export async function getProfile(): Promise<Profile | null> {
  const rows = await db.select().from(profile).limit(1);
  return rows[0] ?? null;
}

export async function getSkills(): Promise<Skill[]> {
  return db.select().from(skills).orderBy(asc(skills.sortOrder));
}

export async function getProfileById(id: string) {
  const rows = await db.select().from(profile).where(eq(profile.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function getAdminProjects(): Promise<AdminProject[]> {
  const [projectRows, imageRows] = await Promise.all([
    db.select().from(projects).orderBy(asc(projects.sortOrder)),
    db.select().from(projectImages).orderBy(asc(projectImages.sortOrder)),
  ]);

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

export async function getAdminProject(id: string): Promise<AdminProjectEditor | null> {
  if (!isUuid(id)) {
    return null;
  }

  const rows = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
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
    .where(eq(projectImages.projectId, id))
    .orderBy(asc(projectImages.sortOrder));

  return { ...project, images };
}

export async function getAdminExperiences(): Promise<AdminExperience[]> {
  const [experienceRows, photoRows] = await Promise.all([
    db.select().from(experiences).orderBy(asc(experiences.sortOrder)),
    db.select({ experienceId: experiencePhotos.experienceId }).from(experiencePhotos),
  ]);

  const photoCountByExperienceId = new Map<string, number>();
  for (const photo of photoRows) {
    photoCountByExperienceId.set(
      photo.experienceId,
      (photoCountByExperienceId.get(photo.experienceId) ?? 0) + 1,
    );
  }

  return experienceRows.map((experience) => ({
    ...experience,
    photoCount: photoCountByExperienceId.get(experience.id) ?? 0,
  }));
}

export async function getAdminGalleryPhotos(): Promise<AdminGalleryPhoto[]> {
  const rows = await db
    .select({
      id: experiencePhotos.id,
      url: experiencePhotos.url,
      galleryOrder: experiencePhotos.galleryOrder,
      experienceId: experiencePhotos.experienceId,
      experienceRole: experiences.role,
    })
    .from(experiencePhotos)
    .innerJoin(experiences, eq(experiencePhotos.experienceId, experiences.id))
    .orderBy(asc(experiencePhotos.galleryOrder));

  return rows;
}

export async function getAdminExperience(
  id: string,
): Promise<AdminExperienceEditor | null> {
  if (!isUuid(id)) {
    return null;
  }

  const rows = await db.select().from(experiences).where(eq(experiences.id, id)).limit(1);
  const experience = rows[0];
  if (!experience) {
    return null;
  }

  const photos = await db
    .select({
      id: experiencePhotos.id,
      url: experiencePhotos.url,
      sortOrder: experiencePhotos.sortOrder,
      galleryOrder: experiencePhotos.galleryOrder,
    })
    .from(experiencePhotos)
    .where(eq(experiencePhotos.experienceId, id))
    .orderBy(asc(experiencePhotos.sortOrder));

  return { ...experience, photos };
}
