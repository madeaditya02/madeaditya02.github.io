import { redirect } from "next/navigation";
import { ExperiencesManager } from "@/components/admin/experiences-manager";
import { getAdminSession } from "@/lib/auth";
import { getAdminExperiences, getAdminGalleryPhotos } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminExperiencesPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [experiences, galleryPhotos] = await Promise.all([
    getAdminExperiences(),
    getAdminGalleryPhotos(),
  ]);

  return <ExperiencesManager experiences={experiences} galleryPhotos={galleryPhotos} />;
}
