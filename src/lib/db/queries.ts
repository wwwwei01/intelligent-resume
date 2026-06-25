import { db } from "./client";
import {
  candidates,
  educations,
  experiences,
  projects,
  skills,
  jobs,
  scores,
  type Candidate,
  type NewCandidate,
  type Job,
  type NewJob,
  type Score,
} from "./schema";
import { eq, desc, asc, and, sql, inArray } from "drizzle-orm";
import { v4 as uuidv4 } from "uuid";

// ==================== Security Utilities ====================

/** Escape special LIKE wildcards to prevent LIKE injection */
function escapeLikePattern(input: string): string {
  return input.replace(/[%_\\]/g, "\\$&");
}

/** Sanitize a string value to prevent XSS - strips HTML tags and dangerous characters */
export function sanitizeString(input: string): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/<[^>]*>/g, "") // Strip HTML tags
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;")
    .trim();
}

/** Validate and clamp page/limit parameters */
function validatePagination(params: { page?: number; limit?: number }) {
  const page = Math.max(1, Math.floor(Number(params.page) || 1));
  const limit = Math.min(100, Math.max(1, Math.floor(Number(params.limit) || 20)));
  return { page, limit };
}

/** Maximum length for search queries */
const MAX_SEARCH_LENGTH = 200;

// ==================== Candidate Queries ====================

export async function createCandidate(data: Partial<NewCandidate>) {
  const id = uuidv4();
  const now = new Date();
  await db.insert(candidates).values({
    id,
    ...data,
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

export async function getCandidateById(id: string) {
  const candidate = await db.query.candidates.findFirst({
    where: eq(candidates.id, id),
    with: {
      educations: { orderBy: [asc(educations.order)] },
      experiences: { orderBy: [asc(experiences.order)] },
      projects: { orderBy: [asc(projects.order)] },
      skills: true,
      scores: {
        with: { job: true },
        orderBy: [desc(scores.createdAt)],
      },
    },
  });
  return candidate;
}

export async function getCandidates(params: {
  page?: number;
  limit?: number;
  status?: string;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  skill?: string;
}) {
  const validated = validatePagination({ page: params.page, limit: params.limit });
  const {
    status,
    sort = "createdAt",
    order = "desc",
    skill,
  } = params;

  // Sanitize and validate search input
  const search = params.search
    ? params.search.slice(0, MAX_SEARCH_LENGTH).trim()
    : undefined;

  const { page, limit } = validated;
  const offset = (page - 1) * limit;

  // Build conditions
  const conditions = [];
  if (status && status !== "all") {
    conditions.push(eq(candidates.status, status as any));
  }
  if (search) {
    const escaped = escapeLikePattern(search);
    conditions.push(
      sql`(${candidates.name} LIKE ${`%${escaped}%`} ESCAPE '\\' OR ${candidates.email} LIKE ${`%${escaped}%`} ESCAPE '\\' OR ${candidates.city} LIKE ${`%${escaped}%`} ESCAPE '\\')`
    );
  }
  if (skill) {
    const escapedSkill = escapeLikePattern(skill);
    conditions.push(
      sql`EXISTS (SELECT 1 FROM ${skills} s WHERE s.candidate_id = ${candidates.id} AND s.skills LIKE ${`%${escapedSkill}%`} ESCAPE '\\')`
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  // Get total count
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(candidates)
    .where(where);

  // Determine sort order
  let orderBy;
  if (sort === "overallScore") {
    // For score-based sorting, we use a subquery approach
    const scoreSubQuery = sql`(
      SELECT MAX(s.overall_score) FROM scores s WHERE s.candidate_id = ${candidates.id}
    )`;
    orderBy =
      order === "desc"
        ? sql`${scoreSubQuery} DESC NULLS LAST`
        : sql`${scoreSubQuery} ASC NULLS LAST`;
  } else {
    orderBy =
      order === "desc" ? desc(candidates.createdAt) : asc(candidates.createdAt);
  }

  // Get paginated results using raw SQL approach for proper sorting
  let results;
  if (sort === "overallScore") {
    // Use raw SQL for score-based sorting
    const rawResults = await db.all(sql`
      SELECT c.* FROM candidates c
      ${where ? sql`WHERE ${where}` : sql``}
      ORDER BY (
        SELECT MAX(s.overall_score) FROM scores s WHERE s.candidate_id = c.id
      ) ${order === "desc" ? sql`DESC NULLS LAST` : sql`ASC NULLS LAST`}
      LIMIT ${limit} OFFSET ${offset}
    `);

    // Fetch full relations for each candidate
    const candidateIds = rawResults.map((r: any) => r.id);
    if (candidateIds.length === 0) {
      return {
        data: [],
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      };
    }

    results = await db.query.candidates.findMany({
      where: inArray(candidates.id, candidateIds),
      with: {
        skills: true,
        scores: {
          with: { job: true },
        },
      },
    });

    // Maintain the sort order from raw SQL
    const orderMap = new Map(candidateIds.map((id: string, i: number) => [id, i]));
    results.sort(
      (a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0)
    );
  } else {
    results = await db.query.candidates.findMany({
      where,
      orderBy,
      limit,
      offset,
      with: {
        skills: true,
        scores: {
          with: { job: true },
        },
      },
    });
  }

  return {
    data: results,
    total: count,
    page,
    limit,
    totalPages: Math.ceil(count / limit),
  };
}

// Allowlisted fields for candidate updates - prevents mass assignment attacks
const CANDIDATE_UPDATE_ALLOWLIST = new Set(["name", "email", "phone", "city", "status"]);

export async function updateCandidate(id: string, data: Partial<Candidate>) {
  const filtered: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (CANDIDATE_UPDATE_ALLOWLIST.has(key)) {
      filtered[key] = value;
    }
  }
  if (Object.keys(filtered).length === 0) return;
  await db
    .update(candidates)
    .set({ ...filtered, updatedAt: new Date() })
    .where(eq(candidates.id, id));
}

export async function updateCandidateStatus(
  id: string,
  status: "pending" | "screening" | "interviewing" | "hired" | "rejected"
) {
  await db
    .update(candidates)
    .set({ status, updatedAt: new Date() })
    .where(eq(candidates.id, id));
}

export async function deleteCandidate(id: string) {
  await db.delete(candidates).where(eq(candidates.id, id));
}

// ==================== Education Queries ====================

export async function insertEducation(data: {
  candidateId: string;
  school: string;
  major: string;
  degree: string;
  graduationDate: string;
  order?: number;
}) {
  await db.insert(educations).values({
    id: uuidv4(),
    ...data,
  });
}

export async function deleteEducationsByCandidate(candidateId: string) {
  await db.delete(educations).where(eq(educations.candidateId, candidateId));
}

export async function replaceEducations(
  candidateId: string,
  data: Array<{
    school: string;
    major: string;
    degree: string;
    graduationDate: string;
  }>
) {
  await deleteEducationsByCandidate(candidateId);
  for (let i = 0; i < data.length; i++) {
    await insertEducation({ candidateId, ...data[i], order: i });
  }
}

// ==================== Experience Queries ====================

export async function insertExperience(data: {
  candidateId: string;
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  description: string;
  order?: number;
}) {
  await db.insert(experiences).values({
    id: uuidv4(),
    ...data,
  });
}

export async function deleteExperiencesByCandidate(candidateId: string) {
  await db.delete(experiences).where(eq(experiences.candidateId, candidateId));
}

export async function replaceExperiences(
  candidateId: string,
  data: Array<{
    company: string;
    position: string;
    startDate: string;
    endDate: string;
    description: string;
  }>
) {
  await deleteExperiencesByCandidate(candidateId);
  for (let i = 0; i < data.length; i++) {
    await insertExperience({ candidateId, ...data[i], order: i });
  }
}

// ==================== Project Queries ====================

export async function insertProject(data: {
  candidateId: string;
  name: string;
  techStack: string[];
  role: string;
  highlights: string;
  order?: number;
}) {
  await db.insert(projects).values({
    id: uuidv4(),
    ...data,
    techStack: JSON.stringify(data.techStack),
  });
}

export async function deleteProjectsByCandidate(candidateId: string) {
  await db.delete(projects).where(eq(projects.candidateId, candidateId));
}

export async function replaceProjects(
  candidateId: string,
  data: Array<{
    name: string;
    techStack: string[];
    role: string;
    highlights: string;
  }>
) {
  await deleteProjectsByCandidate(candidateId);
  for (let i = 0; i < data.length; i++) {
    await insertProject({ candidateId, ...data[i], order: i });
  }
}

// ==================== Skill Queries ====================

export async function insertSkills(candidateId: string, skillList: string[]) {
  await db.insert(skills).values({
    id: uuidv4(),
    candidateId,
    skills: JSON.stringify(skillList),
  });
}

export async function updateSkills(candidateId: string, skillList: string[]) {
  const existing = await db.query.skills.findFirst({
    where: eq(skills.candidateId, candidateId),
  });
  if (existing) {
    await db
      .update(skills)
      .set({ skills: JSON.stringify(skillList) })
      .where(eq(skills.candidateId, candidateId));
  } else {
    await insertSkills(candidateId, skillList);
  }
}

// ==================== Job Queries ====================

export async function createJob(data: { title: string; description?: string; requiredSkills?: string; preferredSkills?: string; isActive?: boolean }) {
  const id = uuidv4();
  await db.insert(jobs).values({
    id,
    title: data.title,
    description: data.description ?? "",
    requiredSkills: data.requiredSkills ?? "[]",
    preferredSkills: data.preferredSkills ?? "[]",
    isActive: data.isActive ?? true,
    createdAt: new Date(),
  });
  return id;
}

export async function getJobs() {
  return db.query.jobs.findMany({
    orderBy: [desc(jobs.createdAt)],
  });
}

export async function getJobById(id: string) {
  return db.query.jobs.findFirst({
    where: eq(jobs.id, id),
  });
}

// Allowlisted fields for job updates
const JOB_UPDATE_ALLOWLIST = new Set(["title", "description", "requiredSkills", "preferredSkills", "isActive"]);

export async function updateJob(id: string, data: Partial<Job>) {
  const filtered: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (JOB_UPDATE_ALLOWLIST.has(key)) {
      filtered[key] = value;
    }
  }
  if (Object.keys(filtered).length === 0) return;
  await db.update(jobs).set(filtered).where(eq(jobs.id, id));
}

export async function deleteJob(id: string) {
  await db.delete(jobs).where(eq(jobs.id, id));
}

// ==================== Score Queries ====================

export async function insertScore(data: {
  candidateId: string;
  jobId: string;
  overallScore: number;
  skillMatch: number;
  experienceMatch: number;
  educationMatch: number;
  aiComment: string;
}) {
  // Check if score already exists
  const existing = await db.query.scores.findFirst({
    where: and(
      eq(scores.candidateId, data.candidateId),
      eq(scores.jobId, data.jobId)
    ),
  });

  if (existing) {
    await db
      .update(scores)
      .set({
        overallScore: data.overallScore,
        skillMatch: data.skillMatch,
        experienceMatch: data.experienceMatch,
        educationMatch: data.educationMatch,
        aiComment: data.aiComment,
        createdAt: new Date(),
      })
      .where(eq(scores.id, existing.id));
    return existing.id;
  }

  const id = uuidv4();
  await db.insert(scores).values({
    id,
    ...data,
    createdAt: new Date(),
  });
  return id;
}

export async function getScoresByCandidate(candidateId: string) {
  return db.query.scores.findMany({
    where: eq(scores.candidateId, candidateId),
    with: { job: true },
    orderBy: [desc(scores.createdAt)],
  });
}

export async function getScoresByJob(jobId: string) {
  return db.query.scores.findMany({
    where: eq(scores.jobId, jobId),
    with: { candidate: true },
    orderBy: [desc(scores.overallScore)],
  });
}

export async function getCandidatesByIds(ids: string[]) {
  return db.query.candidates.findMany({
    where: inArray(candidates.id, ids),
    with: {
      educations: { orderBy: [asc(educations.order)] },
      experiences: { orderBy: [asc(experiences.order)] },
      projects: { orderBy: [asc(projects.order)] },
      skills: true,
    },
  });
}

// ==================== Compare Queries ====================

export async function getCandidatesForCompare(ids: string[]) {
  return db.query.candidates.findMany({
    where: inArray(candidates.id, ids),
    with: {
      educations: true,
      experiences: true,
      projects: true,
      skills: true,
      scores: {
        with: { job: true },
      },
    },
  });
}
