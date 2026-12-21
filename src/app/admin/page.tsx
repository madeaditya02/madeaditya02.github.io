import { redirect } from "next/navigation";
import { ProfileEditor } from "@/components/admin/profile-editor";
import { getAdminSession } from "@/lib/auth";
import { getProfile, getSkills } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [profile, skills] = await Promise.all([getProfile(), getSkills()]);

  return <ProfileEditor profile={profile} skills={skills} />;
}
