import { tool } from "ai";
import { z } from "zod";
import {
  insertEducation,
  insertExperience,
  insertProject,
  insertSkills,
  updateCandidate,
} from "@/lib/db/queries";

export function createParseTools(candidateId: string) {
  return {
    saveBasicInfo: tool({
      description: "保存候选人的基本信息",
      parameters: z.object({
        name: z.string().describe("候选人姓名"),
        email: z.string().describe("电子邮箱"),
        phone: z.string().describe("电话号码"),
        city: z.string().describe("所在城市"),
      }),
      execute: async (data) => {
        await updateCandidate(candidateId, {
          name: data.name,
          email: data.email,
          phone: data.phone,
          city: data.city,
        });
        return { success: true, type: "basicInfo", data };
      },
    }),

    saveEducation: tool({
      description: "保存候选人的教育背景",
      parameters: z.object({
        educations: z.array(
          z.object({
            school: z.string().describe("学校名称"),
            major: z.string().describe("专业"),
            degree: z.string().describe("学历（本科/硕士/博士等）"),
            graduationDate: z.string().describe("毕业时间（YYYY-MM格式）"),
          })
        ),
      }),
      execute: async (data) => {
        for (let i = 0; i < data.educations.length; i++) {
          const edu = data.educations[i];
          await insertEducation({
            candidateId,
            school: edu.school,
            major: edu.major,
            degree: edu.degree,
            graduationDate: edu.graduationDate,
            order: i,
          });
        }
        return {
          success: true,
          type: "education",
          count: data.educations.length,
        };
      },
    }),

    saveExperience: tool({
      description: "保存候选人的工作经历",
      parameters: z.object({
        experiences: z.array(
          z.object({
            company: z.string().describe("公司名称"),
            position: z.string().describe("职位"),
            startDate: z.string().describe("入职时间（YYYY-MM格式）"),
            endDate: z.string().describe("离职时间（YYYY-MM格式或'至今'）"),
            description: z.string().describe("工作内容摘要"),
          })
        ),
      }),
      execute: async (data) => {
        for (let i = 0; i < data.experiences.length; i++) {
          const exp = data.experiences[i];
          await insertExperience({
            candidateId,
            company: exp.company,
            position: exp.position,
            startDate: exp.startDate,
            endDate: exp.endDate,
            description: exp.description,
            order: i,
          });
        }
        return {
          success: true,
          type: "experience",
          count: data.experiences.length,
        };
      },
    }),

    saveSkills: tool({
      description: "保存候选人的技能标签",
      parameters: z.object({
        skills: z.array(z.string()).describe("技能标签数组"),
      }),
      execute: async (data) => {
        await insertSkills(candidateId, data.skills);
        return { success: true, type: "skills", count: data.skills.length };
      },
    }),

    saveProjects: tool({
      description: "保存候选人的项目经历",
      parameters: z.object({
        projects: z.array(
          z.object({
            name: z.string().describe("项目名称"),
            techStack: z.array(z.string()).describe("技术栈"),
            role: z.string().describe("个人职责"),
            highlights: z.string().describe("项目亮点"),
          })
        ),
      }),
      execute: async (data) => {
        for (let i = 0; i < data.projects.length; i++) {
          const proj = data.projects[i];
          await insertProject({
            candidateId,
            name: proj.name,
            techStack: proj.techStack,
            role: proj.role,
            highlights: proj.highlights,
            order: i,
          });
        }
        return {
          success: true,
          type: "projects",
          count: data.projects.length,
        };
      },
    }),
  };
}

export function createScoringTools(candidateId: string, jobId: string) {
  return {
    scoreCandidate: tool({
      description: "对候选人进行综合评分",
      parameters: z.object({
        skillMatch: z.number().min(0).max(100).describe("技能匹配度评分"),
        experienceMatch: z
          .number()
          .min(0)
          .max(100)
          .describe("经验相关性评分"),
        educationMatch: z
          .number()
          .min(0)
          .max(100)
          .describe("教育背景契合度评分"),
        overallScore: z.number().min(0).max(100).describe("综合匹配度评分"),
        aiComment: z.string().describe("AI评语，说明候选人的优势与不足"),
      }),
      execute: async (scores) => {
        const { insertScore } = await import("@/lib/db/queries");
        await insertScore({
          candidateId,
          jobId,
          ...scores,
        });
        return { success: true, type: "score", data: scores };
      },
    }),
  };
}
