"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { profile, projectImages, projects, skills } from "@/db/schema";
import {
  clearAdminSession,
  createAdminSession,
  requireAdminSession,
  verifyAdminPassword,
} from "@/lib/auth";
import { getProfile } from "@/lib/admin-data";
import { deleteImage, replaceImage, uploadImage } from "@/lib/blob";

export type ActionState = {
  error?: string;
  success?: string;
};

const profileSchema = z.object({
  nama: z.string().trim().min(1, "Display name is required"),
  role: z.string().trim().min(1, "Role is required"),
  intro: z.string().trim().min(1, "Short intro is required"),
  about: z.string().trim().min(1, "About Me is required"),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().trim().min(1, "Phone is required"),
  githubUrl: z.string().trim(),
  linkedinName: z.string().trim(),
  linkedinUrl: z.string().trim(),
});

function emptyToNull(value: string) {
  return value.length > 0 ? value : null;
}

function refreshProfile() {
  revalidateTag("profile", "max");
  revalidatePath("/admin");
}

function refreshSkills() {
  revalidateTag("skills", "max");
  revalidatePath("/admin");
}

function refreshProjects() {
  revalidateTag("projects", "max");
  revalidatePath("/admin/projects");
}

async function rewriteSkillOrder(ids: string[]) {
  for (const [index, id] of ids.entries()) {
    await db
      .update(skills)
      .set({ sortOrder: -1 - index, updatedAt: new Date() })
      .where(eq(skills.id, id));
  }

  for (const [index, id] of ids.entries()) {
    await db
      .update(skills)
      .set({ sortOrder: index, updatedAt: new Date() })
      .where(eq(skills.id, id));
  }
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const nextPath = String(formData.get("next") ?? "/admin");

  if (!email || !password) {
    return { error: "Invalid email or password." };
  }

  const currentProfile = await getProfile();
  const passwordOk = await verifyAdminPassword(password);
  const emailOk =
    !currentProfile || currentProfile.email.toLowerCase() === email.toLowerCase();

  if (!passwordOk || !emailOk) {
    return { error: "Invalid email or password." };
  }

  await createAdminSession();
  redirect(nextPath.startsWith("/admin") ? nextPath : "/admin");
}

export async function logoutAction() {
  await clearAdminSession();
  redirect("/admin/login");
}

export async function saveProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdminSession();

  const parsed = profileSchema.safeParse({
    nama: formData.get("nama"),
    role: formData.get("role"),
    intro: formData.get("intro"),
    about: formData.get("about"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    githubUrl: formData.get("githubUrl") ?? "",
    linkedinName: formData.get("linkedinName") ?? "",
    linkedinUrl: formData.get("linkedinUrl") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form fields." };
  }

  const current = await getProfile();
  const values = {
    nama: parsed.data.nama,
    role: parsed.data.role,
    intro: parsed.data.intro,
    about: parsed.data.about,
    email: parsed.data.email,
    phone: parsed.data.phone,
    githubUrl: emptyToNull(parsed.data.githubUrl),
    linkedinName: emptyToNull(parsed.data.linkedinName),
    linkedinUrl: emptyToNull(parsed.data.linkedinUrl),
    updatedAt: new Date(),
  };

  const skillIds = formData
    .getAll("skillIds")
    .map((value) => String(value).trim())
    .filter(Boolean);

  const existingSkills = await db.select({ id: skills.id }).from(skills);
  const existingIds = new Set(existingSkills.map((item) => item.id));

  if (
    skillIds.length !== existingSkills.length ||
    skillIds.some((id) => !existingIds.has(id))
  ) {
    return { error: "Skill order is out of date. Refresh and try again." };
  }

  if (current) {
    await db.update(profile).set(values).where(eq(profile.id, current.id));
  } else {
    await db.insert(profile).values(values);
  }

  await rewriteSkillOrder(skillIds);

  refreshProfile();
  refreshSkills();
  return { success: "Profile saved." };
}

export async function replaceProfilePhotoAction(formData: FormData) {
  await requireAdminSession();

  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Choose a photo to upload.");
  }

  const current = await getProfile();
  if (!current) {
    throw new Error("Save the profile before uploading a photo.");
  }

  const photoUrl = await replaceImage({
    file,
    folder: "profile",
    previousUrl: current.photoUrl,
  });

  await db
    .update(profile)
    .set({ photoUrl, updatedAt: new Date() })
    .where(eq(profile.id, current.id));

  refreshProfile();
}

export async function removeProfilePhotoAction() {
  await requireAdminSession();

  const current = await getProfile();
  if (!current) {
    return;
  }

  if (current.photoUrl) {
    await deleteImage(current.photoUrl);
  }

  await db
    .update(profile)
    .set({ photoUrl: null, updatedAt: new Date() })
    .where(eq(profile.id, current.id));

  refreshProfile();
}

export async function addSkillAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdminSession();

  const name = String(formData.get("name") ?? "").trim();
  const icon = formData.get("icon");

  if (!name) {
    return { error: "Skill name is required." };
  }

  if (!(icon instanceof File) || icon.size === 0) {
    return { error: "Upload a skill icon." };
  }

  const existing = await db.select().from(skills).orderBy(asc(skills.sortOrder));
  const iconUrl = await uploadImage(icon, "skills");

  await db.insert(skills).values({
    name,
    iconUrl,
    sortOrder: existing.length,
  });

  refreshSkills();
  return { success: "Skill added." };
}

export async function deleteSkillAction(skillId: string) {
  await requireAdminSession();

  const rows = await db.select().from(skills).where(eq(skills.id, skillId)).limit(1);
  const skill = rows[0];
  if (!skill) {
    return;
  }

  if (skill.iconUrl) {
    await deleteImage(skill.iconUrl);
  }

  await db.delete(skills).where(eq(skills.id, skillId));

  const remaining = await db.select().from(skills).orderBy(asc(skills.sortOrder));
  await rewriteSkillOrder(remaining.map((item) => item.id));
  refreshSkills();
}

async function rewriteProjectOrder(ids: string[]) {
  for (const [index, id] of ids.entries()) {
    await db
      .update(projects)
      .set({ sortOrder: -1 - index, updatedAt: new Date() })
      .where(eq(projects.id, id));
  }

  for (const [index, id] of ids.entries()) {
    await db
      .update(projects)
      .set({ sortOrder: index, updatedAt: new Date() })
      .where(eq(projects.id, id));
  }
}

export async function saveProjectOrderAction(ids: string[]): Promise<ActionState> {
  await requireAdminSession();

  const existing = await db.select({ id: projects.id }).from(projects);
  const existingIds = new Set(existing.map((item) => item.id));

  if (ids.length !== existing.length || ids.some((id) => !existingIds.has(id))) {
    return { error: "Project order is out of date. Refresh and try again." };
  }

  await rewriteProjectOrder(ids);
  refreshProjects();
  return { success: "Project order saved." };
}

export async function deleteProjectAction(projectId: string): Promise<ActionState> {
  await requireAdminSession();

  const rows = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  const project = rows[0];
  if (!project) {
    return { error: "Project not found." };
  }

  const images = await db
    .select()
    .from(projectImages)
    .where(eq(projectImages.projectId, projectId));

  for (const image of images) {
    await deleteImage(image.url);
  }

  await db.delete(projects).where(eq(projects.id, projectId));

  const remaining = await db.select().from(projects).orderBy(asc(projects.sortOrder));
  await rewriteProjectOrder(remaining.map((item) => item.id));
  refreshProjects();
  return { success: "Project deleted." };
}
