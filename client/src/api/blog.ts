import { apiClient } from "./client";
import type { ApiEnvelope } from "@/types";

export interface BlogSectionItem {
  id: string;
  heading: string;
  level: 2 | 3;
  paragraphs: string[];
}

export interface BlogPostRecord {
  _id?: string;
  slug: string;
  title: string;
  description: string;
  seoTitle?: string;
  metaDescription?: string;
  featuredImage?: string;
  featuredImageAlt?: string;
  category: string;
  tags?: string[];
  author: string;
  authorRole?: string;
  status: "draft" | "published";
  featured?: boolean;
  readingTime: string;
  sections: BlogSectionItem[];
  relatedCta: {
    label: string;
    to: string;
  };
  publishedAt: string | null;
  updatedAt?: string;
  createdAt?: string;
}

export interface BlogListResult {
  posts: BlogPostRecord[];
  categories: string[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export type BlogPostInput = Omit<BlogPostRecord, "_id" | "updatedAt" | "createdAt">;

export const blogApi = {
  async listPublished(params?: {
    category?: string;
    search?: string;
    featured?: boolean;
    page?: number;
    limit?: number;
  }): Promise<BlogListResult> {
    const res = await apiClient.get<ApiEnvelope<BlogListResult>>("/blog", { params });
    return res.data.data;
  },

  async getPublishedBySlug(slug: string): Promise<BlogPostRecord> {
    const res = await apiClient.get<ApiEnvelope<BlogPostRecord>>(`/blog/${encodeURIComponent(slug)}`);
    return res.data.data;
  },

  async listAdminPosts(): Promise<BlogPostRecord[]> {
    const res = await apiClient.get<ApiEnvelope<{ posts: BlogPostRecord[] }>>("/blog/admin/posts");
    return res.data.data.posts;
  },

  async createPost(input: BlogPostInput): Promise<BlogPostRecord> {
    const res = await apiClient.post<ApiEnvelope<BlogPostRecord>>("/blog/admin/posts", input);
    return res.data.data;
  },

  async updatePost(id: string, input: Partial<BlogPostInput>): Promise<BlogPostRecord> {
    const res = await apiClient.put<ApiEnvelope<BlogPostRecord>>(`/blog/admin/posts/${id}`, input);
    return res.data.data;
  },

  async deletePost(id: string): Promise<{ deletedId: string }> {
    const res = await apiClient.delete<ApiEnvelope<{ deletedId: string }>>(`/blog/admin/posts/${id}`);
    return res.data.data;
  },

  async fetchSitemapXml(): Promise<string> {
    const res = await apiClient.get<string>("/blog/sitemap.xml", { responseType: "text" });
    return typeof res.data === "string" ? res.data : String(res.data);
  },
};
