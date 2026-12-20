import { apiClient } from "@/api/client";

export interface CmsFeatureItem {
  id: string;
  title: string;
  description: string;
  to: string;
  cta: string;
}

export interface CmsStatItem {
  id: string;
  value: string;
  label: string;
  caption: string;
}

export interface CmsTestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
  company: string;
  avatarUrl: string;
}

export interface CmsHomepageData {
  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  primaryCtaText: string;
  primaryCtaLink: string;
  secondaryCtaText: string;
  secondaryCtaLink: string;
  proofSignals: string[];
  featuresHeading: string;
  featuresSubheading: string;
  features: CmsFeatureItem[];
  stats: CmsStatItem[];
  testimonials: CmsTestimonialItem[];
}

export interface CmsFaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  showOnLanding: boolean;
}

export type CmsRobotsDirective =
  | "index, follow"
  | "noindex, follow"
  | "index, nofollow"
  | "noindex, nofollow";

export interface CmsSeoEntry {
  path: string;
  pageName: string;
  title: string;
  description: string;
  canonicalUrl: string;
  ogImage: string;
  robots: CmsRobotsDirective;
  schemaEnabled: boolean;
  customJsonLd: string;
}

export interface CmsAnnouncementItem {
  id: string;
  message: string;
  ctaLabel: string;
  ctaUrl: string;
  variant: "info" | "success" | "warning";
  enabled: boolean;
  dismissible: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

export interface CmsSocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
}

export interface CmsContactData {
  companyName: string;
  tagline: string;
  supportEmail: string;
  location: string;
  responseTime: string;
  socialLinks: CmsSocialLink[];
}

export interface CmsSnapshot {
  homepage: CmsHomepageData;
  faqs: CmsFaqItem[];
  seo: CmsSeoEntry[];
  announcements: CmsAnnouncementItem[];
  contact: CmsContactData;
}

export interface PublicCmsResponse extends CmsSnapshot {
  version: number;
  publishedAt: string | null;
}

export interface AdminCmsResponse {
  draft: CmsSnapshot;
  published: CmsSnapshot;
  storage: {
    provider: "cloudinary" | "local";
  };
  meta: {
    version: number;
    hasUnpublishedChanges: boolean;
    publishedAt: string | null;
    updatedAt: string | null;
  };
}

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

export const contentApi = {
  async getPublicContent() {
    const res = await apiClient.get<ApiEnvelope<PublicCmsResponse>>("/content/public");
    return res.data.data;
  },

  async getAdminContent() {
    const res = await apiClient.get<ApiEnvelope<AdminCmsResponse>>("/admin/content");
    return res.data.data;
  },

  async saveDraftSection<K extends keyof CmsSnapshot>(section: K, payload: CmsSnapshot[K]) {
    const res = await apiClient.patch<ApiEnvelope<AdminCmsResponse>>("/admin/content/draft", {
      section,
      payload,
    });
    return res.data.data;
  },

  async saveFullDraft(payload: CmsSnapshot) {
    const res = await apiClient.patch<ApiEnvelope<AdminCmsResponse>>("/admin/content/draft", {
      section: "all",
      payload,
    });
    return res.data.data;
  },

  async publishDraft() {
    const res = await apiClient.post<ApiEnvelope<AdminCmsResponse>>("/admin/content/publish");
    return res.data.data;
  },

  async discardDraft() {
    const res = await apiClient.post<ApiEnvelope<AdminCmsResponse>>("/admin/content/reset-draft");
    return res.data.data;
  },

  async uploadImage(file: File, folder = "cms") {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("folder", folder);
    const res = await apiClient.post<ApiEnvelope<{ url: string; storage: string }>>(
      "/admin/content/upload-image",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return res.data.data;
  },

  async uploadBlogCover(file: File) {
    const formData = new FormData();
    formData.append("image", file);
    const res = await apiClient.post<ApiEnvelope<{ url: string; storage: string }>>(
      "/blog/admin/upload-cover",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return res.data.data;
  },
};
