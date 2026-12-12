import { AI_REQUEST_TIMEOUT, apiClient } from "./client";
import type { ApiEnvelope, ParsedResumeData, Resume, ResumeCustomization, ResumeTemplate } from "@/types";

export const resumesApi = {
  async list(): Promise<Resume[]> {
    const res = await apiClient.get<ApiEnvelope<{ resumes: Resume[] }>>("/resumes");
    return res.data.data.resumes;
  },

  async upload(file: File, onProgress?: (percent: number) => void): Promise<Resume> {
    const form = new FormData();
    form.append("resume", file);
    const res = await apiClient.post<ApiEnvelope<{ resume: Resume }>>("/resumes", form, {
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      },
    });
    return res.data.data.resume;
  },

  async get(id: string): Promise<Resume> {
    const res = await apiClient.get<ApiEnvelope<{ resume: Resume }>>(`/resumes/${id}`);
    return res.data.data.resume;
  },

  async update(
    id: string,
    update: {
      parsedData?: Partial<ParsedResumeData>;
      template?: ResumeTemplate;
      fileName?: string;
      customization?: ResumeCustomization;
      versionSource?: "initial" | "manual" | "ai-optimization" | "ai-assist" | "restore";
      versionNote?: string;
    },
  ): Promise<Resume> {
    const res = await apiClient.patch<ApiEnvelope<{ resume: Resume }>>(`/resumes/${id}`, update);
    return res.data.data.resume;
  },

  /** AI-generate an optimized resume against an optional job description (saved as a new resume). */
  async generate(
    id: string,
    jdId?: string | null,
    options?: { targetTitle?: string; experienceLevel?: "fresher" | "junior" | "senior" },
  ): Promise<Resume> {
    const payload = {
      ...(jdId ? { jdId } : {}),
      ...(options?.targetTitle !== undefined ? { targetTitle: options.targetTitle } : {}),
      ...(options?.experienceLevel !== undefined ? { experienceLevel: options.experienceLevel } : {}),
    };
    const res = await apiClient.post<ApiEnvelope<{ resume: Resume }>>(
      `/resumes/${id}/tailored-variants`,
      payload,
      { timeout: AI_REQUEST_TIMEOUT },
    );
    return res.data.data.resume;
  },

  /** Wizard Workflow 1: generate a fresh resume from a job description (or target role when JD omitted). */
  async generateFromJd(input: {
    jdId?: string | null;
    targetTitle: string;
    experienceLevel: "fresher" | "junior" | "senior";
  }): Promise<Resume> {
    const payload = {
      ...(input.jdId ? { jdId: input.jdId } : {}),
      targetTitle: input.targetTitle,
      experienceLevel: input.experienceLevel,
    };
    const res = await apiClient.post<ApiEnvelope<{ resume: Resume }>>(
      "/resumes/from-job-description",
      payload,
      { timeout: AI_REQUEST_TIMEOUT },
    );
    return res.data.data.resume;
  },

  /** Scratch builder: create a fresh empty resume (name/email prefilled from the account). */
  async createBlank(template?: ResumeTemplate): Promise<Resume> {
    const res = await apiClient.post<ApiEnvelope<{ resume: Resume }>>("/resumes/templates/blank", { template });
    return res.data.data.resume;
  },

  /** Server-side Puppeteer PDF export matching the live React preview exactly */
  async exportPdf(
    id: string,
    density?: string,
    theme?: { accentColor?: string; fontSize?: string },
    atsMode = false,
  ): Promise<Blob> {
    const res = await apiClient.get(`/resumes/${id}/pdf`, {
      params: {
        density,
        theme: theme ? JSON.stringify(theme) : undefined,
        ...(atsMode ? { atsMode: "true" } : {}),
      },
      responseType: "blob",
    });
    return res.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/resumes/${id}`);
  },
};

