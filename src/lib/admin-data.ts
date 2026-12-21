import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  profile,
  projectImages,
  projects,
  skills,
  type Profile,
  type Project,
  type Skill,
} from "@/db/schema";

export type AdminProject = Project & {
  coverUrl: string | null;
};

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
