import type { Metadata } from "next";
import { ExperiencesCatalog } from "@/components/public/experiences-catalog";
import { FadeIn } from "@/components/public/FadeIn";
import { PublicShell } from "@/components/public/public-shell";
import { getPublicExperiences } from "@/lib/public-data";
import { createPageMetadata } from "@/lib/site";

export const metadata: Metadata = createPageMetadata({
  title: "Experiences",
  description:
    "A journey through my professional growth, community involvement, and key milestones.",
  path: "/experiences",
});

export default async function ExperiencesPage() {
  const experiences = await getPublicExperiences();

  return (
    <PublicShell>
      <main className="mt-20 overflow-x-hidden px-5 py-10 sm:px-10 lg:px-20">
        <div className="flex flex-col gap-6">
          <FadeIn>
            <h1 className="text-3xl font-bold text-heading">Experiences</h1>
          </FadeIn>
          <FadeIn delay={0.1}>
            <p className="text-base text-body">
              A journey through my professional growth, community involvement, and key milestones.
            </p>
          </FadeIn>
          <ExperiencesCatalog experiences={experiences} />
        </div>
      </main>
    </PublicShell>
  );
}
