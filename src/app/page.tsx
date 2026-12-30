import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FaFacebook, FaGithub, FaInstagram, FaLinkedin, FaPaperPlane } from "react-icons/fa6";
import { LuArrowDown, LuLayoutGrid, LuMail, LuPhone } from "react-icons/lu";
import { PublicShell } from "@/components/public/public-shell";
import { formatExperienceRange } from "@/lib/experience-dates";
import {
  getPublicFeaturedExperiences,
  getPublicFeaturedProjects,
  getPublicGalleryPhotos,
  getPublicProfile,
  getPublicSkills,
} from "@/lib/public-data";
import { createPageMetadata, SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  ...createPageMetadata({
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    path: "/",
    image: "/img/profile.webp",
  }),
  title: {
    absolute: SITE_NAME,
  },
};

const galleryLayouts = [
  "experience-photo relative z-0 aspect-[5/3] w-[80%] -rotate-4 overflow-hidden rounded-2xl border-4 border-white sm:w-1/4 lg:w-[80%]",
  "experience-photo relative z-[2] -mt-12 ml-auto aspect-square w-[60%] rotate-1 overflow-hidden rounded-2xl border-4 border-white sm:mt-0 sm:w-1/4 lg:-mt-12 lg:w-[60%]",
  "experience-photo relative z-[3] -mt-30 aspect-[5/3] w-[70%] -rotate-2 overflow-hidden rounded-2xl border-4 border-white sm:mt-0 sm:w-1/4 sm:rotate-4 lg:-mt-30 lg:w-[70%] lg:-rotate-2",
  "experience-photo relative z-[4] mx-auto -mt-12 aspect-[5/3] w-[70%] overflow-hidden rounded-2xl border-4 border-white sm:mt-0 sm:w-1/4 sm:-rotate-4 lg:-mt-12 lg:w-[70%] lg:rotate-0",
];

function splitDisplayName(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) {
    return { lead: name, accent: "" };
  }

  return {
    lead: parts.slice(0, -1).join(" "),
    accent: parts[parts.length - 1] ?? "",
  };
}

export default async function HomePage() {
  const [profile, skills, projects, experiences, galleryPhotos] = await Promise.all([
    getPublicProfile(),
    getPublicSkills(),
    getPublicFeaturedProjects(),
    getPublicFeaturedExperiences(),
    getPublicGalleryPhotos(),
  ]);

  const displayName = profile?.nama ?? "Made Aditya";
  const { lead, accent } = splitDisplayName(displayName);

  return (
    <PublicShell>
      <main className="overflow-x-hidden">
        <section
          id="hero"
          className="hero mt-20 flex scroll-mt-20 flex-col-reverse gap-x-20 gap-y-6 px-5 pb-4 sm:flex-row sm:py-6 md:px-10 lg:px-24 lg:py-10"
        >
          <div className="w-full sm:w-8/12 lg:w-6/12">
            <h5 className="inline-block rounded-full bg-background-secondary px-3 py-1 text-body">
              <span className="inline-block origin-[70%_100%] waving-hand">👋</span>
              Hello, I&apos;m
            </h5>
            <h1 className="mt-2 text-3xl font-extrabold text-heading sm:text-4xl lg:mt-5 lg:text-6xl">
              {lead}
              {accent ? (
                <>
                  {" "}
                  <span className="text-primary">{accent}</span>
                </>
              ) : null}
            </h1>
            <h2 className="mt-1 text-2xl font-bold text-heading sm:text-3xl lg:mt-4 lg:text-5xl">
              {profile?.role ?? "Full Stack Developer"}
            </h2>
            <p className="mt-2 text-body lg:mt-4">{profile?.intro}</p>
            <div className="mt-3 flex gap-2 sm:gap-4 lg:mt-8">
              <a
                href="#about"
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-primary bg-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-hover active:bg-primary-active active:underline sm:px-4 sm:py-2 sm:text-base"
              >
                <span className="hidden sm:inline">Know More</span>
                About Me
                <LuArrowDown className="size-4" aria-hidden="true" />
              </a>
              <a
                href="#projects"
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dark px-3 py-1.5 text-sm font-medium hover:bg-background-tertiary active:underline sm:px-4 sm:py-2 sm:text-base"
              >
                View Projects
                <LuLayoutGrid className="size-6" aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="mx-auto w-6/12 sm:w-4/12 lg:w-6/12">
            {profile?.photoUrl ? (
              <Image
                src={profile.photoUrl}
                alt={displayName}
                width={320}
                height={320}
                priority
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px"
                className="photo-profile mx-auto h-auto w-80 max-w-full rounded-full border-4 border-white shadow-2xl"
              />
            ) : (
              <div className="mx-auto aspect-square w-80 max-w-full rounded-full border-4 border-white bg-background-tertiary shadow-2xl" />
            )}
          </div>
        </section>

        <div className="flex scroll-mt-20 flex-col gap-10 bg-background-secondary p-5 sm:flex-row sm:p-10 lg:px-20 lg:py-12">
          <section id="about" className="w-full scroll-mt-28 sm:w-1/2">
            <h2 className="text-2xl font-bold text-heading sm:text-3xl">About Me</h2>
            <p className="mt-4 text-sm text-body sm:text-base">{profile?.about}</p>
            <div className="mt-6 flex items-center gap-4 text-body">
              <span>Follow me on</span>
              <div className="flex gap-3">
                <a
                  href="https://instagram.com/mdadityaa02"
                  className="hover:text-primary"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                >
                  <FaInstagram className="size-7" aria-hidden="true" />
                </a>
                <a
                  href="https://www.facebook.com/i.m.aditya.146"
                  className="hover:text-primary"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                >
                  <FaFacebook className="size-7" aria-hidden="true" />
                </a>
                {profile?.githubUrl ? (
                  <a
                    href={profile.githubUrl}
                    className="hover:text-primary"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="GitHub"
                  >
                    <FaGithub className="size-7" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>
          </section>

          <section id="skills" className="grid w-full scroll-mt-28 grid-cols-12 gap-y-4 sm:w-1/2">
            <h2 className="col-span-12 text-2xl font-bold text-heading sm:text-3xl">My Skills</h2>
            {skills.map((skill) => (
              <article key={skill.id} className="col-span-4 text-center text-heading lg:col-span-3">
                <div className="mx-auto mb-2 flex size-20 items-center justify-center rounded-xl bg-white">
                  {skill.iconUrl ? (
                    <Image
                      src={skill.iconUrl}
                      alt={skill.name}
                      width={48}
                      height={48}
                      sizes="48px"
                      className="h-12 w-auto object-contain"
                    />
                  ) : null}
                </div>
                <p>{skill.name}</p>
              </article>
            ))}
          </section>
        </div>

        <section id="projects" className="scroll-mt-20 p-5 sm:p-10 lg:px-20 lg:py-12">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="text-2xl font-bold text-heading sm:text-3xl">Featured Projects</h2>
            <Link href="/projects" className="text-sm font-medium text-primary hover:underline">
              View all projects
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-12 gap-x-6 gap-y-5">
            {projects.map((project) => (
              <article
                key={project.id}
                className="col-span-12 flex flex-col justify-between rounded-xl border border-card-stroke p-4 sm:col-span-6 lg:col-span-4"
              >
                <Link href={`/projects/${project.slug}`} className="block">
                  {project.coverUrl ? (
                    <div className="relative h-40 w-full overflow-hidden rounded">
                      <Image
                        src={project.coverUrl}
                        alt={`${project.title} cover`}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover object-top"
                      />
                    </div>
                  ) : (
                    <div className="h-40 w-full rounded bg-background-tertiary" />
                  )}
                  <h3 className="mt-4 text-lg font-bold text-heading">{project.title}</h3>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {project.techStack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded bg-background-tertiary px-2 py-1 text-xs uppercase text-body"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                  <p className="my-3 text-sm text-body">{project.shortDescription}</p>
                </Link>
                {project.liveDemoUrl || project.githubUrl ? (
                  <div>
                    <hr className="text-card-stroke" />
                    <div className="mt-3 flex min-h-8 items-center justify-between text-sm text-heading">
                      {project.liveDemoUrl ? (
                        <a
                          href={project.liveDemoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 text-primary hover:underline"
                        >
                          Live Demo
                        </a>
                      ) : (
                        <span />
                      )}
                      {project.githubUrl ? (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-primary"
                          aria-label={`${project.title} GitHub`}
                        >
                          GitHub
                        </a>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </section>

        <section id="experiences" className="scroll-mt-20 bg-background-secondary p-5 sm:p-10 lg:px-20 lg:py-12">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-3xl font-bold text-heading">Experiences</h2>
              <p className="mt-2 text-sm text-body">
                A journey through my professional growth, community involvement, and key milestones.
              </p>
            </div>
            <Link href="/experiences" className="text-sm font-medium text-primary hover:underline">
              View all experiences
            </Link>
          </div>
          <div className="mt-8 flex flex-col gap-x-10 gap-y-5 lg:flex-row">
            <div className="grid w-full grid-cols-1 gap-4 lg:w-7/12">
              {experiences.map((experience) => (
                <article key={experience.id} className="rounded-xl bg-white p-6">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-bold text-heading">{experience.role}</h3>
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs uppercase text-primary">
                      {experience.category}
                    </span>
                  </div>
                  <div className="mt-1 flex items-start justify-between gap-2 text-sm font-medium">
                    <h5 className="text-primary">{experience.organization}</h5>
                    <h6 className="text-body">
                      {formatExperienceRange(
                        experience.startDate,
                        experience.endDate,
                        experience.isOngoing,
                      )}
                    </h6>
                  </div>
                  <p className="mt-2 text-body">{experience.description}</p>
                </article>
              ))}
            </div>
            <div className="relative mx-auto w-full items-center justify-center sm:flex lg:block lg:w-5/12">
              {galleryPhotos.map((photo, index) => (
                <div key={photo.id} className={galleryLayouts[index] ?? galleryLayouts[0]}>
                  <Image
                    src={photo.url}
                    alt={`Experience gallery photo ${index + 1}`}
                    fill
                    sizes="(max-width: 640px) 80vw, (max-width: 1024px) 25vw, 20vw"
                    className="rounded-2xl object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="contact"
          className="mx-6 my-12 grid scroll-mt-10 grid-cols-12 gap-y-4 rounded-2xl bg-background-secondary p-5 sm:p-8"
        >
          <div className="col-span-12 sm:col-span-6 lg:col-span-5">
            <h2 className="text-xl font-bold text-primary md:text-2xl">Let&apos;s Work Together!</h2>
            <p className="mt-2 text-body">
              I&apos;m currently available for internship, part-time, and freelance work. Let&apos;s
              build something great together.
            </p>
          </div>
          <div className="col-span-12 justify-self-start text-body sm:col-span-6 lg:col-span-4 lg:justify-self-center">
            {profile?.email ? (
              <p className="mt-3 first:mt-0">
                <a
                  href={`mailto:${profile.email}`}
                  className="inline-flex items-center gap-2 hover:text-primary"
                >
                  <LuMail className="size-4" aria-hidden="true" />
                  {profile.email}
                </a>
              </p>
            ) : null}
            {profile?.phone ? (
              <p className="mt-3 first:mt-0">
                <a
                  href={`tel:${profile.phone}`}
                  className="inline-flex items-center gap-2 hover:text-primary"
                >
                  <LuPhone className="size-4" aria-hidden="true" />
                  {profile.phone}
                </a>
              </p>
            ) : null}
            {profile?.linkedinName ? (
              <p className="mt-3 first:mt-0">
                {profile.linkedinUrl ? (
                  <a
                    href={profile.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 hover:text-primary"
                  >
                    <FaLinkedin className="size-4" aria-hidden="true" />
                    {profile.linkedinName}
                  </a>
                ) : (
                  profile.linkedinName
                )}
              </p>
            ) : null}
          </div>
          <div className="col-span-12 justify-self-center self-center lg:col-span-3">
            {profile?.email ? (
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-primary bg-primary px-4 py-2 font-medium text-white hover:bg-primary-hover active:bg-primary-active"
              >
                Contact Me
                <FaPaperPlane className="size-4" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
