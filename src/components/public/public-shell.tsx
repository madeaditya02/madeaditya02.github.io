import { MotionProvider } from "@/components/public/MotionProvider";
import { PublicFooter } from "@/components/public/public-footer";
import { PublicNavbar } from "@/components/public/public-navbar";
import { getPublicProfile } from "@/lib/public-data";

export async function PublicShell({ children }: { children: React.ReactNode }) {
  const profile = await getPublicProfile();
  const name = profile?.nama ?? "Made Aditya";

  return (
    <MotionProvider>
      <PublicNavbar name={name} />
      {children}
      <PublicFooter name={name} />
    </MotionProvider>
  );
}
