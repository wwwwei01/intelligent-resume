import { sqliteTable, text, integer, real, uniqueIndex } from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

// ==================== Candidates ====================
export const candidates = sqliteTable("candidates", {
  id: text("id").primaryKey(),
  name: text("name").default(""),
  email: text("email").default(""),
  phone: text("phone").default(""),
  city: text("city").default(""),
  status: text("status", {
    enum: ["pending", "screening", "interviewing", "hired", "rejected"],
  }).default("pending"),
  pdfPath: text("pdf_path").default(""),
  rawText: text("raw_text").default(""),
  createdAt: integer("created_at", { mode: "timestamp" }).default(new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(new Date()),
});

// ==================== Educations ====================
export const educations = sqliteTable("educations", {
  id: text("id").primaryKey(),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  school: text("school").default(""),
  major: text("major").default(""),
  degree: text("degree").default(""),
  graduationDate: text("graduation_date").default(""),
  order: integer("order").default(0),
});

// ==================== Experiences ====================
export const experiences = sqliteTable("experiences", {
  id: text("id").primaryKey(),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  company: text("company").default(""),
  position: text("position").default(""),
  startDate: text("start_date").default(""),
  endDate: text("end_date").default(""),
  description: text("description").default(""),
  order: integer("order").default(0),
});

// ==================== Projects ====================
export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  name: text("name").default(""),
  techStack: text("tech_stack").default("[]"), // JSON array
  role: text("role").default(""),
  highlights: text("highlights").default(""),
  order: integer("order").default(0),
});

// ==================== Skills ====================
export const skills = sqliteTable("skills", {
  id: text("id").primaryKey(),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  skills: text("skills").default("[]"), // JSON array
});

// ==================== Jobs ====================
export const jobs = sqliteTable("jobs", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").default(""),
  requiredSkills: text("required_skills").default("[]"), // JSON array
  preferredSkills: text("preferred_skills").default("[]"), // JSON array
  isActive: integer("is_active", { mode: "boolean" }).default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).default(new Date()),
});

// ==================== Scores ====================
export const scores = sqliteTable(
  "scores",
  {
    id: text("id").primaryKey(),
    candidateId: text("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "cascade" }),
    jobId: text("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    overallScore: real("overall_score").default(0),
    skillMatch: real("skill_match").default(0),
    experienceMatch: real("experience_match").default(0),
    educationMatch: real("education_match").default(0),
    aiComment: text("ai_comment").default(""),
    createdAt: integer("created_at", { mode: "timestamp" }).default(new Date()),
  },
  (table) => ({
    candidateJobIdx: uniqueIndex("candidate_job_idx").on(
      table.candidateId,
      table.jobId
    ),
  })
);

// ==================== Relations ====================
export const candidatesRelations = relations(candidates, ({ many }) => ({
  educations: many(educations),
  experiences: many(experiences),
  projects: many(projects),
  skills: many(skills),
  scores: many(scores),
}));

export const educationsRelations = relations(educations, ({ one }) => ({
  candidate: one(candidates, {
    fields: [educations.candidateId],
    references: [candidates.id],
  }),
}));

export const experiencesRelations = relations(experiences, ({ one }) => ({
  candidate: one(candidates, {
    fields: [experiences.candidateId],
    references: [candidates.id],
  }),
}));

export const projectsRelations = relations(projects, ({ one }) => ({
  candidate: one(candidates, {
    fields: [projects.candidateId],
    references: [candidates.id],
  }),
}));

export const skillsRelations = relations(skills, ({ one }) => ({
  candidate: one(candidates, {
    fields: [skills.candidateId],
    references: [candidates.id],
  }),
}));

export const jobsRelations = relations(jobs, ({ many }) => ({
  scores: many(scores),
}));

export const scoresRelations = relations(scores, ({ one }) => ({
  candidate: one(candidates, {
    fields: [scores.candidateId],
    references: [candidates.id],
  }),
  job: one(jobs, {
    fields: [scores.jobId],
    references: [jobs.id],
  }),
}));

// ==================== Type exports ====================
export type Candidate = typeof candidates.$inferSelect;
export type NewCandidate = typeof candidates.$inferInsert;
export type Education = typeof educations.$inferSelect;
export type Experience = typeof experiences.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Skill = typeof skills.$inferSelect;
export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;
export type Score = typeof scores.$inferSelect;
