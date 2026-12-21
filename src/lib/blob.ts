import { del, put } from "@vercel/blob";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

function getBlobToken() {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    throw new Error("BLOB_READ_WRITE_TOKEN is not set");
  }
  return token;
}

export function isBlobUrl(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

export async function uploadImage(file: File, folder: string) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Unsupported image type");
  }

  const extension = file.name.split(".").pop()?.toLowerCase() || "bin";
  const pathname = `${folder}/${crypto.randomUUID()}.${extension}`;

  const blob = await put(pathname, file, {
    access: "public",
    token: getBlobToken(),
    contentType: file.type,
  });

  return blob.url;
}

export async function deleteImage(url: string) {
  if (!isBlobUrl(url)) {
    return;
  }

  await del(url, { token: getBlobToken() });
}

export async function replaceImage(options: {
  file: File;
  folder: string;
  previousUrl?: string | null;
}) {
  const url = await uploadImage(options.file, options.folder);
  if (options.previousUrl) {
    await deleteImage(options.previousUrl);
  }
  return url;
}
