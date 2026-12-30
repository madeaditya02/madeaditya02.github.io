"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  experiencePhotos,
  experiences,
  profile,
  projectImages,
  projects,
  skills,
} from "@/db/schema";
import {
  clearAdminSession,
  createAdminSession,
  requireAdminSession,
  verifyAdminPassword,
} from "@/lib/auth";
import { getProfile } from "@/lib/admin-data";
import { parseExperienceDate } from "@/lib/experience-dates";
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

function refreshPublicCache(...tags: string[]) {
  for (const tag of tags) {
    updateTag(tag);
  }
  revalidatePath("/", "layout");
}

function refreshProfile() {
  refreshPublicCache("profile");
  revalidatePath("/admin");
}

function refreshSkills() {
  refreshPublicCache("skills");
  revalidatePath("/admin");
}

function refreshProjects() {
  refreshPublicCache("projects");
  revalidatePath("/admin/projects");
}

function refreshExperiences() {
  refreshPublicCache("experiences");
  revalidatePath("/admin/experiences");
}

function refreshGallery() {
  refreshPublicCache("gallery");
  revalidatePath("/admin/experiences");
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
  revalidatePath(`/admin/projects/${projectId}`);
  return { success: "Project deleted." };
}

const projectSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Project title is required"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens"),
  shortDescription: z.string().trim().min(1, "Short description is required"),
  content: z.string().trim().min(1, "Content / Case Study is required"),
  liveDemoUrl: z.string().trim(),
  githubUrl: z.string().trim(),
});

const imageManifestSchema = z.array(
  z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("existing"), url: z.string().min(1) }),
    z.object({ kind: z.literal("new"), key: z.string().min(1) }),
  ]),
);

function parseOptionalUrl(value: string, label: string) {
  if (!value) {
    return null;
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("invalid");
    }
    return value;
  } catch {
    throw new Error(`${label} must be a valid URL`);
  }
}

function parseTechStack(raw: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Tech stack is invalid.");
  }

  const result = z.array(z.string().trim().min(1)).safeParse(parsed);
  if (!result.success) {
    throw new Error("Tech stack is invalid.");
  }

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const item of result.data) {
    const key = item.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    unique.push(item);
  }
  return unique;
}

function parseImageManifest(raw: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Project images are invalid.");
  }

  const result = imageManifestSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error("Project images are invalid.");
  }
  return result.data;
}

async function replaceProjectImages(projectId: string, urls: string[]) {
  await db.delete(projectImages).where(eq(projectImages.projectId, projectId));

  if (urls.length === 0) {
    return;
  }

  await db.insert(projectImages).values(
    urls.map((url, index) => ({
      projectId,
      url,
      sortOrder: index,
    })),
  );
}

export async function saveProjectAction(formData: FormData): Promise<ActionState> {
  await requireAdminSession();

  const parsed = projectSchema.safeParse({
    id: String(formData.get("id") ?? "").trim() || undefined,
    title: formData.get("title"),
    slug: formData.get("slug"),
    shortDescription: formData.get("shortDescription"),
    content: formData.get("content"),
    liveDemoUrl: formData.get("liveDemoUrl") ?? "",
    githubUrl: formData.get("githubUrl") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form fields." };
  }

  let liveDemoUrl: string | null;
  let githubUrl: string | null;
  let techStack: string[];
  let imageManifest: z.infer<typeof imageManifestSchema>;

  try {
    liveDemoUrl = parseOptionalUrl(parsed.data.liveDemoUrl, "Live Demo URL");
    githubUrl = parseOptionalUrl(parsed.data.githubUrl, "GitHub Repository URL");
    techStack = parseTechStack(String(formData.get("techStack") ?? "[]"));
    imageManifest = parseImageManifest(String(formData.get("imageManifest") ?? "[]"));
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Check the form fields." };
  }

  const slugOwner = await db
    .select({ id: projects.id })
    .from(projects)
    .where(
      parsed.data.id
        ? and(eq(projects.slug, parsed.data.slug), ne(projects.id, parsed.data.id))
        : eq(projects.slug, parsed.data.slug),
    )
    .limit(1);

  if (slugOwner[0]) {
    return { error: "That slug is already used by another project." };
  }

  const values = {
    title: parsed.data.title,
    slug: parsed.data.slug,
    shortDescription: parsed.data.shortDescription,
    content: parsed.data.content,
    techStack,
    liveDemoUrl,
    githubUrl,
    updatedAt: new Date(),
  };

  if (parsed.data.id) {
    const existingRows = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parsed.data.id))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) {
      return { error: "Project not found." };
    }

    const currentImages = await db
      .select()
      .from(projectImages)
      .where(eq(projectImages.projectId, existing.id));
    const currentUrls = new Set(currentImages.map((image) => image.url));

    const nextUrls: string[] = [];
    for (const item of imageManifest) {
      if (item.kind === "existing") {
        if (!currentUrls.has(item.url)) {
          return { error: "Project images are out of date. Refresh and try again." };
        }
        nextUrls.push(item.url);
        continue;
      }

      const file = formData.get(`file:${item.key}`);
      if (!(file instanceof File) || file.size === 0) {
        return { error: "One of the new images is missing. Upload it again." };
      }

      try {
        nextUrls.push(await uploadImage(file, "projects"));
      } catch (error) {
        return {
          error: error instanceof Error ? error.message : "Could not upload images.",
        };
      }
    }

    await db.update(projects).set(values).where(eq(projects.id, existing.id));
    await replaceProjectImages(existing.id, nextUrls);

    const keptUrls = new Set(nextUrls);
    for (const image of currentImages) {
      if (!keptUrls.has(image.url)) {
        await deleteImage(image.url);
      }
    }

    refreshProjects();
    revalidatePath(`/admin/projects/${existing.id}`);
    return { success: "Project saved." };
  }

  const nextUrls: string[] = [];
  for (const item of imageManifest) {
    if (item.kind === "existing") {
      return { error: "Project images are invalid." };
    }

    const file = formData.get(`file:${item.key}`);
    if (!(file instanceof File) || file.size === 0) {
      return { error: "One of the new images is missing. Upload it again." };
    }

    try {
      nextUrls.push(await uploadImage(file, "projects"));
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : "Could not upload images.",
      };
    }
  }

  const existingProjects = await db.select({ id: projects.id }).from(projects);
  const [created] = await db
    .insert(projects)
    .values({
      ...values,
      sortOrder: existingProjects.length,
    })
    .returning({ id: projects.id });

  if (!created) {
    return { error: "Could not create the project." };
  }

  await replaceProjectImages(created.id, nextUrls);
  refreshProjects();
  redirect(`/admin/projects/${created.id}`);
}

async function rewriteExperienceOrder(ids: string[]) {
  for (const [index, id] of ids.entries()) {
    await db
      .update(experiences)
      .set({ sortOrder: -1 - index, updatedAt: new Date() })
      .where(eq(experiences.id, id));
  }

  for (const [index, id] of ids.entries()) {
    await db
      .update(experiences)
      .set({ sortOrder: index, updatedAt: new Date() })
      .where(eq(experiences.id, id));
  }
}

async function rewriteGalleryOrder(ids: string[]) {
  for (const [index, id] of ids.entries()) {
    await db
      .update(experiencePhotos)
      .set({ galleryOrder: -1 - index })
      .where(eq(experiencePhotos.id, id));
  }

  for (const [index, id] of ids.entries()) {
    await db
      .update(experiencePhotos)
      .set({ galleryOrder: index })
      .where(eq(experiencePhotos.id, id));
  }
}

export async function saveExperienceOrderAction(ids: string[]): Promise<ActionState> {
  await requireAdminSession();

  const existing = await db.select({ id: experiences.id }).from(experiences);
  const existingIds = new Set(existing.map((item) => item.id));

  if (ids.length !== existing.length || ids.some((id) => !existingIds.has(id))) {
    return { error: "Experience order is out of date. Refresh and try again." };
  }

  await rewriteExperienceOrder(ids);
  refreshExperiences();
  return { success: "Experience order saved." };
}

export async function deleteExperienceAction(experienceId: string): Promise<ActionState> {
  await requireAdminSession();

  const rows = await db
    .select()
    .from(experiences)
    .where(eq(experiences.id, experienceId))
    .limit(1);
  const experience = rows[0];
  if (!experience) {
    return { error: "Experience not found." };
  }

  const photos = await db
    .select()
    .from(experiencePhotos)
    .where(eq(experiencePhotos.experienceId, experienceId));

  for (const photo of photos) {
    await deleteImage(photo.url);
  }

  await db.delete(experiences).where(eq(experiences.id, experienceId));

  const remainingExperiences = await db
    .select()
    .from(experiences)
    .orderBy(asc(experiences.sortOrder));
  await rewriteExperienceOrder(remainingExperiences.map((item) => item.id));

  const remainingPhotos = await db
    .select({ id: experiencePhotos.id })
    .from(experiencePhotos)
    .orderBy(asc(experiencePhotos.galleryOrder));
  await rewriteGalleryOrder(remainingPhotos.map((item) => item.id));

  refreshExperiences();
  refreshGallery();
  revalidatePath(`/admin/experiences/${experienceId}`);
  return { success: "Experience deleted." };
}

export async function saveGalleryOrderAction(ids: string[]): Promise<ActionState> {
  await requireAdminSession();

  const existing = await db.select({ id: experiencePhotos.id }).from(experiencePhotos);
  const existingIds = new Set(existing.map((item) => item.id));

  if (ids.length !== existing.length || ids.some((id) => !existingIds.has(id))) {
    return { error: "Gallery order is out of date. Refresh and try again." };
  }

  await rewriteGalleryOrder(ids);
  refreshGallery();
  return { success: "Gallery order saved." };
}

const EXPERIENCE_CATEGORIES = ["Event", "Organization", "Work", "Bootcamp"] as const;

const experienceSchema = z.object({
  id: z.string().uuid().optional(),
  role: z.string().trim().min(1, "Role / Title is required"),
  category: z
    .string()
    .refine(
      (value): value is (typeof EXPERIENCE_CATEGORIES)[number] =>
        EXPERIENCE_CATEGORIES.includes(value as (typeof EXPERIENCE_CATEGORIES)[number]),
      "Choose a category",
    ),
  organization: z.string().trim().min(1, "Organization is required"),
  startDate: z.string().trim().min(1, "Start Date is required"),
  endDate: z.string().trim(),
  isOngoing: z.boolean(),
  description: z.string().trim().min(1, "Description is required"),
});

const photoManifestSchema = z.array(
  z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("existing"), id: z.string().uuid(), url: z.string().min(1) }),
    z.object({ kind: z.literal("uploaded"), url: z.string().min(1) }),
  ]),
);


function parsePhotoManifest(raw: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Experience photos are invalid.");
  }

  const result = photoManifestSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error("Experience photos are invalid.");
  }
  return result.data;
}

async function nextGalleryOrder() {
  const rows = await db
    .select({ galleryOrder: experiencePhotos.galleryOrder })
    .from(experiencePhotos)
    .orderBy(desc(experiencePhotos.galleryOrder))
    .limit(1);

  return (rows[0]?.galleryOrder ?? -1) + 1;
}

async function replaceExperiencePhotos(
  experienceId: string,
  photos: { url: string; galleryOrder: number }[],
) {
  await db.delete(experiencePhotos).where(eq(experiencePhotos.experienceId, experienceId));

  if (photos.length === 0) {
    return;
  }

  await db.insert(experiencePhotos).values(
    photos.map((photo, index) => ({
      experienceId,
      url: photo.url,
      sortOrder: index,
      galleryOrder: photo.galleryOrder,
    })),
  );
}

export async function saveExperienceAction(formData: FormData): Promise<ActionState> {
  await requireAdminSession();

  const parsed = experienceSchema.safeParse({
    id: String(formData.get("id") ?? "").trim() || undefined,
    role: formData.get("role"),
    category: formData.get("category"),
    organization: formData.get("organization"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate") ?? "",
    isOngoing: String(formData.get("isOngoing") ?? "") === "true",
    description: formData.get("description"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form fields." };
  }

  const startDate = parseExperienceDate(parsed.data.startDate);
  if (!startDate) {
    return { error: "Start Date is invalid." };
  }

  let endDate: string | null = null;
  if (!parsed.data.isOngoing && parsed.data.endDate) {
    endDate = parseExperienceDate(parsed.data.endDate);
    if (!endDate) {
      return { error: "End Date is invalid." };
    }
    if (endDate < startDate) {
      return { error: "End Date must be after Start Date." };
    }
  } else if (!parsed.data.isOngoing) {
    endDate = startDate;
  }

  let photoManifest: z.infer<typeof photoManifestSchema>;
  try {
    photoManifest = parsePhotoManifest(String(formData.get("photoManifest") ?? "[]"));
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Experience photos are invalid." };
  }

  const values = {
    role: parsed.data.role,
    category: parsed.data.category,
    organization: parsed.data.organization,
    startDate,
    endDate,
    isOngoing: parsed.data.isOngoing,
    description: parsed.data.description,
    updatedAt: new Date(),
  };

  if (parsed.data.id) {
    const existingRows = await db
      .select()
      .from(experiences)
      .where(eq(experiences.id, parsed.data.id))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) {
      return { error: "Experience not found." };
    }

    const currentPhotos = await db
      .select()
      .from(experiencePhotos)
      .where(eq(experiencePhotos.experienceId, existing.id));
    const currentById = new Map(currentPhotos.map((photo) => [photo.id, photo]));

    const nextPhotos: { url: string; galleryOrder: number }[] = [];
    let galleryCursor = await nextGalleryOrder();

    for (const item of photoManifest) {
      if (item.kind === "existing") {
        const current = currentById.get(item.id);
        if (!current || current.url !== item.url) {
          return { error: "Experience photos are out of date. Refresh and try again." };
        }
        nextPhotos.push({ url: current.url, galleryOrder: current.galleryOrder });
        continue;
      }

      nextPhotos.push({ url: item.url, galleryOrder: galleryCursor });
      galleryCursor += 1;
    }

    await db.update(experiences).set(values).where(eq(experiences.id, existing.id));
    await replaceExperiencePhotos(existing.id, nextPhotos);

    const keptUrls = new Set(nextPhotos.map((photo) => photo.url));
    for (const photo of currentPhotos) {
      if (!keptUrls.has(photo.url)) {
        await deleteImage(photo.url);
      }
    }

    const remainingPhotos = await db
      .select({ id: experiencePhotos.id })
      .from(experiencePhotos)
      .orderBy(asc(experiencePhotos.galleryOrder));
    await rewriteGalleryOrder(remainingPhotos.map((photo) => photo.id));

    refreshExperiences();
    refreshGallery();
    redirect("/admin/experiences");
  }

  if (photoManifest.some((item) => item.kind === "existing")) {
    return { error: "Experience photos are invalid." };
  }

  const existingExperiences = await db.select({ id: experiences.id }).from(experiences);
  const [created] = await db
    .insert(experiences)
    .values({
      ...values,
      sortOrder: existingExperiences.length,
    })
    .returning({ id: experiences.id });

  if (!created) {
    return { error: "Could not create the experience." };
  }

  let galleryCursor = await nextGalleryOrder();
  const nextPhotos = photoManifest.map((item) => {
    const photo = { url: item.url, galleryOrder: galleryCursor };
    galleryCursor += 1;
    return photo;
  });

  try {
    await replaceExperiencePhotos(created.id, nextPhotos);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not save experience photos.",
    };
  }

  refreshExperiences();
  refreshGallery();
  redirect("/admin/experiences");
}
