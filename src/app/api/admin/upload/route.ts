import { requireAdminSession } from "@/lib/auth";
import { deleteImage, isBlobUrl, uploadImage } from "@/lib/blob";
import { db } from "@/db";
import { experiencePhotos, projectImages } from "@/db/schema";
import { eq } from "drizzle-orm";

const ALLOWED_FOLDERS = new Set(["experiences", "projects", "profile", "skills"]);

async function urlIsReferenced(url: string) {
  const [experiencePhoto, projectImage] = await Promise.all([
    db
      .select({ id: experiencePhotos.id })
      .from(experiencePhotos)
      .where(eq(experiencePhotos.url, url))
      .limit(1),
    db
      .select({ id: projectImages.id })
      .from(projectImages)
      .where(eq(projectImages.url, url))
      .limit(1),
  ]);

  return Boolean(experiencePhoto[0] || projectImage[0]);
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const folder = String(formData.get("folder") ?? "experiences");

  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "Choose a photo to upload." }, { status: 400 });
  }

  if (!ALLOWED_FOLDERS.has(folder)) {
    return Response.json({ error: "Invalid upload folder." }, { status: 400 });
  }

  try {
    const url = await uploadImage(file, folder);
    return Response.json({ url });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Could not upload photo." },
      { status: 400 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdminSession();
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { url?: string } | null;
  const url = body?.url?.trim() ?? "";

  if (!url || !isBlobUrl(url)) {
    return Response.json({ error: "Invalid photo URL." }, { status: 400 });
  }

  if (await urlIsReferenced(url)) {
    return Response.json({ ok: true });
  }

  await deleteImage(url);
  return Response.json({ ok: true });
}
