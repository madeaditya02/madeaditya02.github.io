import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const profile = pgTable("profile", {
  id: uuid("id").defaultRandom().primaryKey(),
  nama: text("nama").notNull(),
  role: text("role").notNull(),
  intro: text("intro").notNull(),
  about: text("about").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  githubUrl: text("github_url"),
  linkedinName: text("linkedin_name"),
  linkedinUrl: text("linkedin_url"),
  photoUrl: text("photo_url"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const skills = pgTable(
  "skills",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    iconUrl: text("icon_url"),
    sortOrder: integer("sort_order").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("skills_sort_order_idx").on(table.sortOrder),
  ],
);

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    shortDescription: text("short_description").notNull(),
    content: text("content").notNull(),
    techStack: text("tech_stack").array().notNull().default([]),
    liveDemoUrl: text("live_demo_url"),
    githubUrl: text("github_url"),
    sortOrder: integer("sort_order").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("projects_slug_idx").on(table.slug),
    uniqueIndex("projects_sort_order_idx").on(table.sortOrder),
  ],
);

export const projectImages = pgTable(
  "project_images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    sortOrder: integer("sort_order").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("project_images_project_sort_idx").on(table.projectId, table.sortOrder),
    index("project_images_project_id_idx").on(table.projectId),
  ],
);

export const experiences = pgTable(
  "experiences",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    role: text("role").notNull(),
    category: text("category").notNull(),
    organization: text("organization").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    isOngoing: boolean("is_ongoing").notNull().default(false),
    description: text("description").notNull(),
    sortOrder: integer("sort_order").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("experiences_sort_order_idx").on(table.sortOrder)],
);

export const experiencePhotos = pgTable(
  "experience_photos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    experienceId: uuid("experience_id")
      .notNull()
      .references(() => experiences.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    sortOrder: integer("sort_order").notNull(),
    galleryOrder: integer("gallery_order").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("experience_photos_experience_sort_idx").on(
      table.experienceId,
      table.sortOrder,
    ),
    uniqueIndex("experience_photos_gallery_order_idx").on(table.galleryOrder),
    index("experience_photos_experience_id_idx").on(table.experienceId),
  ],
);

export type Profile = typeof profile.$inferSelect;
export type Skill = typeof skills.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type ProjectImage = typeof projectImages.$inferSelect;
export type Experience = typeof experiences.$inferSelect;
export type ExperiencePhoto = typeof experiencePhotos.$inferSelect;
