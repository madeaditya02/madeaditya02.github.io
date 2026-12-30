import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import {
  experiencePhotos,
  experiences,
  profile,
  projectImages,
  projects,
  skills,
} from "./schema";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set. Add it to .env.local before seeding.");
}

const db = drizzle(neon(databaseUrl));

const seedProfile = {
  nama: "Made Aditya",
  role: "Full Stack Developer",
  intro:
    "I build practical full-stack web apps and I'm currently a student exploring the world of machine learning. Let's create something interesting together!",
  about:
    "Hello, my name is I Made Aditya. I'm a 21-year-old student born and raised in Denpasar, Bali. Currently, I am an active Informatics student at Udayana University. I am deeply interested in programming, specifically focusing on full-stack web development and exploring the world of machine learning. My goal is to combine these skills to become a professional developer who builds smart, impactful digital solutions.",
  email: "imadeaditya4@gmail.com",
  phone: "+62 897-3891-362",
  githubUrl: "https://github.com/madeaditya02",
  linkedinName: "I Made Aditya",
  linkedinUrl: null,
  photoUrl: "/img/profile.webp",
};

const seedSkills = [
  { name: "Tailwind", iconUrl: "/img/skills/tailwind.webp", sortOrder: 0 },
  { name: "Bootstrap", iconUrl: "/img/skills/bootstrap.webp", sortOrder: 1 },
  { name: "NextJS", iconUrl: "/img/skills/nextjs.webp", sortOrder: 2 },
  { name: "NuxtJS", iconUrl: "/img/skills/nuxtjs.webp", sortOrder: 3 },
  { name: "Laravel", iconUrl: "/img/skills/laravel.webp", sortOrder: 4 },
  { name: "Express", iconUrl: "/img/skills/express.webp", sortOrder: 5 },
  { name: "Python", iconUrl: "/img/skills/python.webp", sortOrder: 6 },
];

const seedProjects = [
  {
    title: "Invention Udayana 2025",
    slug: "invention-udayana-2025",
    shortDescription:
      "Website project for Invention competitions organized by HIMAIF Udayana. Invention organizes three competitions in the field of IT, including Web Design, UI/UX, and Digital Poster.",
    techStack: ["Laravel", "Tailwind", "Alpine"],
    liveDemoUrl: null,
    githubUrl: null,
    sortOrder: 0,
    coverUrl: "/img/projects/invention.webp",
  },
  {
    title: "UPC 2025",
    slug: "upc-2025",
    shortDescription:
      "Website project for Udayana Physics Competition organized by HIMAFI Udayana.",
    techStack: ["Laravel", "Livewire", "Tailwind"],
    liveDemoUrl: null,
    githubUrl: null,
    sortOrder: 1,
    coverUrl: "/img/projects/upc.webp",
  },
  {
    title: "SIC Udayana Voting",
    slug: "sic-udayana-voting",
    shortDescription:
      "A website for web-based voting for the election of the SIC chairman for the 2026 period.",
    techStack: ["NuxtJS", "Express", "Tailwind"],
    liveDemoUrl: null,
    githubUrl: null,
    sortOrder: 2,
    coverUrl: "/img/projects/web-voting.webp",
  },
  {
    title: "Musma DPM FMIPA 2025",
    slug: "musma-dpm-fmipa-2025",
    shortDescription: "Website for the election of the chairperson of DPM FMIPA 2025.",
    techStack: ["Laravel", "Tailwind"],
    liveDemoUrl: "http://musmafmipa.dpmfmipaunud.com/",
    githubUrl: null,
    sortOrder: 3,
    coverUrl: "/img/projects/musma.webp",
  },
  {
    title: "SIC Website",
    slug: "sic-website",
    shortDescription:
      "A redevelopment of SIC Udayana's website. The project includes an admin dashboard for data and content management.",
    techStack: ["NextJS", "Tailwind"],
    liveDemoUrl: "https://sicudayana.com",
    githubUrl: null,
    sortOrder: 4,
    coverUrl: "/img/projects/web-sic.webp",
  },
  {
    title: "Info Gempa Indonesia",
    slug: "info-gempa-indonesia",
    shortDescription:
      "Website that displays information about earthquakes that occurred in Indonesia.",
    techStack: ["Vue", "Tailwind"],
    liveDemoUrl: "https://info-gempa-indonesia.vercel.app/",
    githubUrl: "https://github.com/madeaditya02/info-gempa",
    sortOrder: 5,
    coverUrl: "/img/projects/info-gempa-indonesia.webp",
  },
];

const seedExperiences = [
  {
    role: "Judge at Invention Web Design Competition",
    category: "Event",
    organization: "HIMAIF Udayana",
    startDate: "2026-10-01",
    endDate: "2026-10-01",
    isOngoing: false,
    description:
      "Evaluated web design submissions from high school and vocational students. Provided constructive feedback to help participants improve their design and front-end skills.",
    sortOrder: 0,
    photoUrl: "/img/experiences/experience_1.webp",
    galleryOrder: 1,
  },
  {
    role: "Speaker at SIC Guild 2026",
    category: "Event",
    organization: "SIC Udayana",
    startDate: "2026-02-01",
    endDate: "2026-04-01",
    isOngoing: false,
    description:
      "Provided training on website development, to participants who are functionaries of the SIC organization.",
    sortOrder: 1,
    photoUrl: "/img/experiences/experience_2.webp",
    galleryOrder: 2,
  },
  {
    role: "Lead of Engineering Division",
    category: "Organization",
    organization: "SIC Udayana",
    startDate: "2025-01-01",
    endDate: "2026-01-01",
    isOngoing: false,
    description:
      "Lead a team of 10 people in the division and manage projects developed by SIC.",
    sortOrder: 2,
    photoUrl: "/img/experiences/experience_3.webp",
    galleryOrder: 3,
  },
  {
    role: "Speaker at Optimus 2025",
    category: "Event",
    organization: "HIMAIF Udayana",
    startDate: "2025-10-01",
    endDate: "2025-10-01",
    isOngoing: false,
    description:
      "Explaining the basics of website development during a web training session as part of the orientation program for new students in the Informatics program.",
    sortOrder: 3,
    photoUrl: "/img/experiences/experience_4.webp",
    galleryOrder: 4,
  },
];

async function seed() {
  await db.delete(experiencePhotos);
  await db.delete(projectImages);
  await db.delete(experiences);
  await db.delete(projects);
  await db.delete(skills);
  await db.delete(profile);

  await db.insert(profile).values(seedProfile);
  await db.insert(skills).values(seedSkills);

  const insertedProjects = await db
    .insert(projects)
    .values(
      seedProjects.map((project) => ({
        title: project.title,
        slug: project.slug,
        shortDescription: project.shortDescription,
        content: project.shortDescription,
        techStack: project.techStack,
        liveDemoUrl: project.liveDemoUrl,
        githubUrl: project.githubUrl,
        sortOrder: project.sortOrder,
      })),
    )
    .returning({ id: projects.id, slug: projects.slug });

  const projectIdBySlug = new Map(insertedProjects.map((row) => [row.slug, row.id]));

  await db.insert(projectImages).values(
    seedProjects.map((project) => {
      const projectId = projectIdBySlug.get(project.slug);
      if (!projectId) {
        throw new Error(`Missing project id for slug ${project.slug}`);
      }
      return {
        projectId,
        url: project.coverUrl,
        sortOrder: 0,
      };
    }),
  );

  const insertedExperiences = await db
    .insert(experiences)
    .values(
      seedExperiences.map((experience) => ({
        role: experience.role,
        category: experience.category,
        organization: experience.organization,
        startDate: experience.startDate,
        endDate: experience.endDate,
        isOngoing: experience.isOngoing,
        description: experience.description,
        sortOrder: experience.sortOrder,
      })),
    )
    .returning({ id: experiences.id, sortOrder: experiences.sortOrder });

  const experienceIdByOrder = new Map(
    insertedExperiences.map((row) => [row.sortOrder, row.id]),
  );

  await db.insert(experiencePhotos).values(
    seedExperiences.map((experience) => {
      const experienceId = experienceIdByOrder.get(experience.sortOrder);
      if (!experienceId) {
        throw new Error(`Missing experience id for sort order ${experience.sortOrder}`);
      }
      return {
        experienceId,
        url: experience.photoUrl,
        sortOrder: 0,
        galleryOrder: experience.galleryOrder,
      };
    }),
  );

  console.log("Seed complete:");
  console.log(`- profile: 1`);
  console.log(`- skills: ${seedSkills.length}`);
  console.log(`- projects: ${seedProjects.length}`);
  console.log(`- project_images: ${seedProjects.length}`);
  console.log(`- experiences: ${seedExperiences.length}`);
  console.log(`- experience_photos: ${seedExperiences.length}`);
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
