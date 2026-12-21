import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { profile, skills, type Profile, type Skill } from "@/db/schema";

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
